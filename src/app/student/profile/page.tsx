"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  UserRound,
  Route,
  ShieldCheck,
  Bell,
  CreditCard,
  Lock,
  Plug,
  Check,
  Download,
  Trash2,
  Sparkles,
  Laptop,
  Smartphone,
  Camera,
  Receipt,
  KeyRound,
  LifeBuoy,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageContainer } from "@/components/shell/app-shell";
import { FormSheet, type FormSheetConfig } from "@/components/shell/form-sheet";
import { downloadFile } from "@/lib/download";
import { LiveRequests } from "@/components/support/live-requests";
import { COUNTRIES } from "@/lib/countries";
import { useStudent } from "@/components/student/store";
import { createClient } from "@/lib/supabase/client";
import { displayName, initials } from "@/lib/auth-profile";
import { AvatarAdjustDialog } from "@/components/account/avatar-adjust";
import { ProfileCover } from "@/components/account/profile-cover";
import { initialsAvatar } from "@/lib/avatar";
import { uploadAvatar } from "@/lib/storage";
import { HandleField } from "@/components/account/handle-field";
import { ConnectedAccounts } from "@/components/account/connected-accounts";
import { NotificationPrefs } from "@/components/account/notification-prefs";
import { DataControls } from "@/components/account/data-controls";
import { SignOutEverywhere } from "@/components/account/sign-out-everywhere";
import { publishProfile } from "@/lib/profile-sync";
import {
  formatMoney,
  getMySubscription,
  listMyInvoices,
  listPlans,
  type BillingInvoice,
  type BillingPlan,
  type BillingSubscription,
} from "@/lib/billing";
import {
  reconcileOnboarding,
  progressPayload,
  type OnboardingAnswers,
} from "@/lib/student-progress";
import { publicError } from "@/lib/error-text";

const tabs = [
  { k: "profile", l: "Profile", i: UserRound },
  { k: "journey", l: "Journey answers", i: Route },
  { k: "account", l: "Account & security", i: Lock },
  { k: "notifications", l: "Notifications", i: Bell },
  { k: "billing", l: "Plan & billing", i: CreditCard },
  { k: "privacy", l: "Privacy & data", i: ShieldCheck },
  { k: "connections", l: "Connected accounts", i: Plug },
  { k: "support", l: "Support requests", i: LifeBuoy },
] as const;

type Tab = (typeof tabs)[number]["k"];

function Section({ title, description, children, action }: { title: string; description?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-white">
      <div className="flex items-start justify-between gap-4 border-b px-4 py-4 sm:px-6">
        <div>
          <h2 className="text-[14.5px] font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-0.5 text-[12.5px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      <div className="px-4 py-5 sm:px-6">{children}</div>
    </section>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-2 py-3 first:pt-0 last:pb-0 md:grid-cols-[220px_1fr] md:gap-6">
      <div>
        <div className="text-[13px] font-medium">{label}</div>
        {hint && <div className="mt-0.5 text-[12px] text-muted-foreground">{hint}</div>}
      </div>
      <div>{children}</div>
    </div>
  );
}

function ToggleRow({ title, desc, defaultChecked = true }: { title: string; desc: string; defaultChecked?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-6 py-3.5 first:pt-0 last:pb-0">
      <div>
        <div className="text-[13px] font-medium">{title}</div>
        <div className="text-[12px] text-muted-foreground">{desc}</div>
      </div>
      <Switch defaultChecked={defaultChecked} />
    </div>
  );
}

function ProfileTab() {
  const { profile, refresh } = useStudent();
  const [photo, setPhoto] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [adjustFile, setAdjustFile] = React.useState<File | null>(null);
  const [firstName, setFirstName] = React.useState(profile?.first_name ?? "");
  const [lastName, setLastName] = React.useState(profile?.last_name ?? "");
  const [handle, setHandle] = React.useState(profile?.handle ?? "");
  const [bio, setBio] = React.useState(profile?.bio ?? "");
  const [hometown, setHometown] = React.useState(profile?.home_city ?? "");
  const [industry, setIndustry] = React.useState(profile?.industry ?? "consulting");
  const [linkedin, setLinkedin] = React.useState(profile?.linkedin ?? "");
  const [saving, setSaving] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!profile) return;
    setFirstName(profile.first_name ?? "");
    setLastName(profile.last_name ?? "");
    setHandle(profile.handle ?? "");
    setBio(profile.bio ?? "");
    setHometown(profile.home_city ?? "");
    setIndustry(profile.industry ?? "consulting");
    setLinkedin(profile.linkedin ?? "");
    setPhoto(profile.avatar_url ?? null);
  }, [profile]);

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          handle: handle.trim() || null,
          bio: bio.trim() || null,
          home_city: hometown.trim() || null,
          industry,
          linkedin: linkedin.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);
      if (error) throw error;
      publishProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      await refresh();
      toast.success("Profile saved");
    } catch (e) {
      toast.error(publicError(e, "Could not save"));
    } finally {
      setSaving(false);
    }
  };

  const color = profile?.avatar_color || "#FF4500";
  const av = profile ? initials(profile) : "ST";

  return (
    <div className="space-y-5">
      <Section title="Public profile" description="Visible to classmates in the community.">
        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={photo || initialsAvatar(profile ? displayName(profile) : "Student")} alt="Your profile photo" className="object-cover" />
            <AvatarFallback className="text-[20px] text-white" style={{ background: color }}>
              {av}
            </AvatarFallback>
          </Avatar>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
              <Camera className="size-4" /> {uploading ? "Uploading…" : photo ? "Change photo" : "Upload photo"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              disabled={!photo || uploading}
              onClick={() => {
                void (async () => {
                  if (!profile) return;
                  try {
                    const supabase = createClient();
                    await supabase.from("profiles").update({ avatar_url: null }).eq("id", profile.id);
                    setPhoto(null);
                    publishProfile({ avatarUrl: null });
                    await refresh();
                    toast.success("Photo removed");
                  } catch (e) {
                    toast.error(publicError(e, "Could not remove photo"));
                  }
                })();
              }}
            >
              Remove
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/avif"
              className="hidden"
              onChange={(e) => {
                const next = e.target.files?.[0];
                e.target.value = "";
                if (!next || !next.type.startsWith("image/")) {
                  if (next) toast.error("Choose a PNG, JPG, or WebP photo");
                  return;
                }
                setAdjustFile(next);
              }}
            />
            <AvatarAdjustDialog
              file={adjustFile}
              onClose={() => setAdjustFile(null)}
              onSave={async (next) => {
                setUploading(true);
                try {
                  const url = await uploadAvatar(next);
                  setPhoto(url);
                  publishProfile({ avatarUrl: url });
                  await refresh();
                  toast.success("Photo uploaded");
                } finally {
                  setUploading(false);
                }
              }}
            />
          </div>
        </div>
        <Separator className="my-5" />
        <div className="space-y-1 divide-y">
          <Row label="First name">
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} className="max-w-sm" />
          </Row>
          <Row label="Last name">
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} className="max-w-sm" />
          </Row>
          <Row label="Username" hint="Classmates see this. It has to be unique.">
            <div className="max-w-sm">
              <HandleField value={handle} onChange={setHandle} />
            </div>
          </Row>
          <Row label="Bio">
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} className="max-w-xl" placeholder="Where you're from, what you did, what you're looking for…" />
          </Row>
          <Row label="Hometown">
            <Input value={hometown} onChange={(e) => setHometown(e.target.value)} className="max-w-sm" />
          </Row>
          <Row label="Pre-MBA industry">
            <Select value={industry} onValueChange={setIndustry}>
              <SelectTrigger className="w-full max-w-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consulting">Consulting</SelectItem>
                <SelectItem value="tech">Technology</SelectItem>
                <SelectItem value="finance">Finance</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="LinkedIn">
            <Input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className="max-w-sm" placeholder="linkedin.com/in/…" />
          </Row>
        </div>
      </Section>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          Cancel
        </Button>
        <Button variant="ink" size="sm" disabled={saving} onClick={() => void save()}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}

function JourneyTab() {
  const { profile, refresh, milestones } = useStudent();
  const [country, setCountry] = React.useState(profile?.home_country ?? "India");
  const [visa, setVisa] = React.useState(profile?.visa_type ?? "F-1");
  const [housing, setHousing] = React.useState(profile?.housing ?? "Off-campus");
  const [dependents, setDependents] = React.useState(profile?.dependents ? "Yes" : "No");
  const [funding, setFunding] = React.useState<string[]>(profile?.funding ?? []);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!profile) return;
    setCountry(profile.home_country ?? "India");
    setVisa(profile.visa_type ?? "F-1");
    setHousing(profile.housing ?? "Off-campus");
    setDependents(profile.dependents ? "Yes" : "No");
    setFunding(profile.funding ?? []);
  }, [profile]);

  const persistJourney = async (next: {
    country: string;
    visa: string;
    housing: string;
    dependents: string;
    funding: string[];
  }) => {
    if (!profile) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const answers: OnboardingAnswers = {
        program: profile.program ?? "Full-Time MBA",
        country: next.country,
        visa: next.visa,
        funding: next.funding,
        dependents: next.dependents === "Yes",
        housing: next.housing,
        offerAccepted: !!profile.offer_accepted,
      };
      const { error } = await supabase
        .from("profiles")
        .update({
          home_country: next.country,
          visa_type: next.visa,
          housing: next.housing,
          dependents: next.dependents === "Yes",
          funding: next.funding,
          updated_at: new Date().toISOString(),
        })
        .eq("id", profile.id);
      if (error) throw error;

      const list = reconcileOnboarding(milestones, answers);
      const rows = progressPayload(list).map((r) => ({
        user_id: profile.id,
        milestone_id: r.milestone_id,
        status: r.status,
        completed_at: r.completed_at,
        tasks: r.tasks,
        updated_at: new Date().toISOString(),
      }));
      await supabase.from("milestone_progress").upsert(rows, { onConflict: "user_id,milestone_id" });
      await refresh();
      toast.success("Roadmap updated", { description: "Milestones were added or hidden to match." });
    } catch (e) {
      toast.error(publicError(e, "Could not update journey"));
    } finally {
      setSaving(false);
    }
  };

  const toggleFunding = (label: string) => {
    const next = funding.includes(label) ? funding.filter((f) => f !== label) : [...funding, label];
    setFunding(next);
    void persistJourney({ country, visa, housing, dependents, funding: next });
  };

  return (
    <div className="space-y-5">
      <Section title="Journey answers" description="These personalize your roadmap. Completed milestones are kept when you change an answer.">
        <div className="space-y-1 divide-y">
          <Row label="University">
            <div className="flex items-center gap-2 text-[13.5px]">
              {profile?.school_name || "Not set yet"}{" "}
              {profile?.requested_role === "student" ? null : <Badge variant="secondary">Managed by school</Badge>}
            </div>
          </Row>
          <Row label="Program & term">
            <div className="text-[13.5px]">
              {[profile?.program, profile?.intake].filter(Boolean).join(" · ") || "Not set yet"}
            </div>
          </Row>
          {(
            [
              ["Home country", country, setCountry, [...COUNTRIES] as string[]],
              ["Visa type", visa, setVisa, ["F-1", "J-1", "Domestic"]],
              ["Housing preference", housing, setHousing, ["Off-campus", "On-campus", "Not sure yet"]],
              ["Bringing dependents", dependents, setDependents, ["No", "Yes"]],
            ] as const
          ).map(([label, value, setter, opts]) => (
            <Row key={label} label={label}>
              <Select
                value={value}
                disabled={saving}
                onValueChange={(v) => {
                  setter(v);
                  const payload = { country, visa, housing, dependents, funding };
                  if (label === "Home country") payload.country = v;
                  if (label === "Visa type") payload.visa = v;
                  if (label === "Housing preference") payload.housing = v;
                  if (label === "Bringing dependents") payload.dependents = v;
                  void persistJourney(payload);
                }}
              >
                <SelectTrigger className="w-full max-w-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {opts.map((o) => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Row>
          ))}
          <Row label="Funding sources" hint="Select all that apply">
            <div className="flex flex-wrap gap-1.5">
              {["Scholarship", "Loan", "Sponsor / employer", "Self-funded"].map((f) => {
                const on = funding.some((x) => x.toLowerCase().includes(f.split(" ")[0].toLowerCase()) || x === f);
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={saving}
                    onClick={() => toggleFunding(f)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-[12.5px] font-medium transition-colors",
                      on ? "border-ink bg-ink text-white" : "hover:bg-muted",
                    )}
                  >
                    {f}
                  </button>
                );
              })}
            </div>
          </Row>
        </div>
      </Section>
    </div>
  );
}

function AccountTab() {
  const { profile } = useStudent();
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const savePassword = async () => {
    if (password.length < 8) {
      toast.error("Use at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      toast.success("Password updated");
    } catch (err) {
      toast.error(publicError(err, "Could not update password"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Section title="Email">
        <div className="space-y-1 divide-y">
          <Row label="Sign-in email">
            <div className="flex max-w-md items-center gap-2">
              <Input defaultValue={profile?.email ?? ""} readOnly />
              <Badge variant="success">Verified</Badge>
            </div>
          </Row>
        </div>
      </Section>
      <Section title="Password" description="This changes the password for your AfterAdmit login.">
        <div className="grid max-w-md gap-3">
          <div className="space-y-1.5">
            <Label>New password</Label>
            <Input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Confirm password</Label>
            <Input type="password" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
          </div>
          <Button variant="outline" size="sm" className="w-fit" disabled={saving || !password} onClick={() => void savePassword()}>
            {saving ? "Saving…" : "Update password"}
          </Button>
        </div>
      </Section>
      <SignOutEverywhere loginHref="/login" />
    </div>
  );
}

const STUDENT_NOTIFICATIONS = [
  { key: "digest", title: "Weekly digest", description: "Your progress and the next 3 actions, every Monday" },
  { key: "deadlines", title: "Deadline reminders", description: "7 days and 1 day before a milestone is due" },
  { key: "overdue", title: "Overdue nudges", description: "When a milestone passes its due date" },
  { key: "replies", title: "Community replies", description: "When someone replies to your posts or comments" },
  { key: "messages", title: "Direct messages", description: "When a classmate messages you" },
  { key: "offers", title: "Partner offers", description: "New perks from vetted providers", defaultOn: false },
];

function NotificationsTab() {
  const { profile } = useStudent();
  return (
    <div className="space-y-5">
      <Section title="Email" description={`Saved to your account. Mail is sent by AfterAdmit${profile?.school_name ? ` for ${profile.school_name}` : ""}.`}>
        <NotificationPrefs items={STUDENT_NOTIFICATIONS} />
      </Section>
      <Section title="Delivery">
        <div className="divide-y">
          <Row label="Digest day">
            <Select defaultValue="mon">
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mon">Monday</SelectItem>
                <SelectItem value="wed">Wednesday</SelectItem>
                <SelectItem value="fri">Friday</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label="Timezone">
            <Select defaultValue="ist">
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ist">India Standard Time (GMT+5:30)</SelectItem>
                <SelectItem value="pt">Pacific Time (GMT−7)</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </div>
      </Section>
    </div>
  );
}

function BillingTab() {
  const { profile } = useStudent();
  const [plans, setPlans] = React.useState<BillingPlan[]>([]);
  const [sub, setSub] = React.useState<BillingSubscription | null>(null);
  const [invoices, setInvoices] = React.useState<BillingInvoice[]>([]);
  const [busy, setBusy] = React.useState<string | null>(null);

  const reload = React.useCallback(async () => {
    const [p, s, inv] = await Promise.all([listPlans("student"), getMySubscription(), listMyInvoices()]);
    setPlans(p);
    setSub(s);
    setInvoices(inv);
  }, []);

  React.useEffect(() => {
    void reload().catch(() => undefined);
  }, [reload]);

  const currentPlanId = sub?.status === "pending_checkout" ? sub.plan_id : sub?.plan_id || "student_free";

  return (
    <div className="space-y-5">
      <Section title="Your plan" description="Your school covers Free. A paid plan opens card checkout.">
        {sub?.status === "pending_checkout" && (
          <div className="mb-3 rounded-xl border border-primary/20 bg-primary-soft/50 px-4 py-3 text-[12.5px] text-muted-foreground">
            Checkout pending for <span className="font-medium text-foreground">{sub.plan_id}</span> — no charge yet. We&apos;ll email you when payments go live.
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {plans.map((p) => {
            const on = currentPlanId === p.id && sub?.status !== "pending_checkout";
            const pending = sub?.status === "pending_checkout" && sub.plan_id === p.id;
            const popular = p.id === "student_concierge";
            return (
              <div key={p.id} className={cn("relative flex flex-col rounded-xl border p-4", on && "border-ink ring-1 ring-ink", popular && !on && "border-primary/40")}>
                {popular && (
                  <Badge variant="solid" className="absolute -top-2.5 right-3">
                    <Sparkles /> Popular
                  </Badge>
                )}
                <div className="text-[13px] font-semibold">{p.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="tabular text-[26px] font-semibold tracking-tight">{formatMoney(p.amount_cents, p.currency)}</span>
                  <span className="text-[12px] text-muted-foreground">
                    {p.amount_cents === 0 ? "Included by your school" : `per ${p.interval}`}
                  </span>
                </div>
                <ul className="mt-3 space-y-1.5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-[12.5px]">
                      <Check className="size-3.5 text-primary" strokeWidth={2.5} /> {f}
                    </li>
                  ))}
                </ul>
                <Button
                  className="mt-4"
                  size="sm"
                  variant={on ? "outline" : popular ? "default" : "ink"}
                  disabled={on || pending || busy === p.id}
                  onClick={() => {
                    if (p.amount_cents === 0) {
                      toast.message("You are already on Free");
                      return;
                    }
                    void (async () => {
                      setBusy(p.id);
                      try {
                        const res = await fetch("/api/billing/checkout", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ planId: p.id }),
                        });
                        const json = (await res.json()) as { url?: string; error?: string };
                        if (!res.ok || !json.url) throw new Error(json.error || "Could not start checkout");
                        window.location.href = json.url;
                      } catch (e) {
                        toast.error(publicError(e, "Could not start checkout"));
                      } finally {
                        setBusy(null);
                      }
                    })();
                  }}
                >
                  {on ? "Current plan" : pending ? "Pending checkout" : busy === p.id ? "Starting…" : `Choose ${p.name}`}
                </Button>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Payment method" description="Card capture will connect when a payment provider is enabled. Pipeline is ready.">
        <div className="rounded-xl border border-dashed p-4 text-[13px] text-muted-foreground">
          Card checkout opens when payments are turned on for this workspace.
        </div>
      </Section>

      <Section title="Billing details">
        <div className="grid max-w-xl gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Billing name</Label>
            <Input defaultValue={profile ? displayName(profile) : ""} readOnly />
          </div>
          <div className="space-y-1.5">
            <Label>Billing email</Label>
            <Input defaultValue={profile?.email ?? ""} readOnly />
          </div>
        </div>
      </Section>

      <Section title="Invoices" description="Receipts appear here after payments go live.">
        <div className="-mx-4 -my-5 sm:-mx-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                    No invoices yet
                  </TableCell>
                </TableRow>
              )}
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableCell className="font-mono text-[12px]">{inv.id.slice(0, 8)}</TableCell>
                  <TableCell>{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>{inv.description || "Subscription"}</TableCell>
                  <TableCell className="tabular font-medium">{formatMoney(inv.amount_cents, inv.currency)}</TableCell>
                  <TableCell>
                    <Badge variant={inv.status === "paid" ? "success" : "secondary"}>{inv.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Download receipt ${inv.id}`}
                      onClick={() => {
                        downloadFile(
                          `AfterAdmit-receipt-${inv.id.slice(0, 8)}.txt`,
                          [
                            `AfterAdmit, Inc. — Receipt ${inv.id}`,
                            `Date: ${new Date(inv.created_at).toLocaleDateString()}`,
                            `Billed to: ${profile ? displayName(profile) : ""} (${profile?.email ?? ""})`,
                            `Item: ${inv.description || "Subscription"}`,
                            `Amount: ${formatMoney(inv.amount_cents, inv.currency)}`,
                            `Status: ${inv.status}`,
                          ].join("\n"),
                          "text/plain;charset=utf-8",
                        );
                        toast.success("Receipt downloaded");
                      }}
                    >
                      <Receipt className="size-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>
    </div>
  );
}

const PRIVACY_TOGGLES = [
  { key: "directory", title: "Show my profile in the class directory", description: "Classmates can find you by name and hometown" },
  { key: "dms", title: "Allow direct messages", description: "From admitted students in your school" },
  { key: "progress", title: "Show my roadmap progress to classmates", description: "Only your overall percent, never individual milestones", defaultOn: false },
];

function PrivacyTab() {
  const { profile } = useStudent();
  return (
    <div className="space-y-5">
      <Section title="Who sees what">
        <NotificationPrefs items={PRIVACY_TOGGLES} />
        <div className="mt-5 rounded-xl bg-muted/60 p-4 text-[12.5px] leading-relaxed text-muted-foreground">
          <div className="mb-1 flex items-center gap-1.5 font-semibold text-foreground">
            <ShieldCheck className="size-4 text-success" /> Our promises
          </div>
          {profile?.school_name || "Your university"} sees only aggregate progress across the class — never your individual milestones or which providers you clicked. We never share your contact details with providers, and we never store passport, visa, or SEVIS numbers.
        </div>
      </Section>
      <Section title="Your data" description="Download what we store, or ask us to delete the account.">
        <DataControls schoolLabel={profile?.school_name || undefined} />
      </Section>
    </div>
  );
}

function ConnectionsTab() {
  return <ConnectedAccounts />;
}

function ProfileInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { profile } = useStudent();
  const tab = (tabs.find((t) => t.k === params.get("tab"))?.k ?? "profile") as Tab;
  const name = profile ? displayName(profile) : "Student";
  const handle = profile?.handle ? `@${profile.handle}` : "@student";
  const av = profile ? initials(profile) : "ST";

  return (
    <PageContainer className="max-w-[1100px]">
      <div className="overflow-hidden rounded-2xl border bg-white">
        <ProfileCover
          seed={profile?.id || "student"}
          name={name}
          subtitle={[handle, profile?.school_name, profile?.program, profile?.intake].filter(Boolean).join(" · ")}
          photo={profile?.avatar_url || initialsAvatar(name)}
          initials={av}
        />
      </div>

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
        <nav aria-label="Profile sections" className="flex w-full shrink-0 flex-col gap-0.5 sm:sticky sm:top-16 sm:z-20 sm:max-h-[calc(100dvh-5.5rem)] sm:w-[210px] sm:self-start sm:overflow-y-auto">
          {tabs.map((t) => (
            <button
              key={t.k}
              onClick={() => router.replace(`/student/profile?tab=${t.k}`, { scroll: false })}
              className={cn(
                "flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium transition-colors",
                tab === t.k ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              <t.i className={cn("size-4", tab === t.k && "text-primary")} /> {t.l}
            </button>
          ))}
        </nav>
        <div key={tab} className="min-w-0 animate-in fade-in-0 duration-200">
          {tab === "profile" && <ProfileTab />}
          {tab === "journey" && <JourneyTab />}
          {tab === "account" && <AccountTab />}
          {tab === "notifications" && <NotificationsTab />}
          {tab === "billing" && <BillingTab />}
          {tab === "privacy" && <PrivacyTab />}
          {tab === "connections" && <ConnectionsTab />}
          {tab === "support" && (
            <Section title="Support requests" description="Questions you've sent, including space ideas and moderator messages.">
              <LiveRequests />
            </Section>
          )}
        </div>
      </div>
    </PageContainer>
  );
}

export default function ProfilePage() {
  return (
    <React.Suspense>
      <ProfileInner />
    </React.Suspense>
  );
}
