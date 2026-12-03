"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bell, CreditCard, Landmark, Layers, LifeBuoy, Lock, Plug, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/client";
import type { SchoolSettings } from "@/lib/university-batches";
import { getSchoolContract } from "@/lib/billing";
import { AccountCard } from "@/components/account/account-card";
import { ConnectedAccounts } from "@/components/account/connected-accounts";
import { DataControls } from "@/components/account/data-controls";
import { NotificationPrefs } from "@/components/account/notification-prefs";
import { LiveRequests } from "@/components/support/live-requests";
import { RoadmapEditor, SchoolTeam } from "@/components/university/school-tools";
import { uploadCommunityImage } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { publicError } from "@/lib/error-text";

const UNI_TABS = [
  { label: "Account", icon: UserRound },
  { label: "School", icon: Landmark },
  { label: "Notifications", icon: Bell },
  { label: "Billing", icon: CreditCard },
  { label: "Privacy & data", icon: Lock },
  { label: "Connected accounts", icon: Plug },
  { label: "Support", icon: LifeBuoy },
] as const;
const UNI_NOTIFICATIONS = [
  { key: "uni_joins", title: "Student joins", description: "When an admitted student accepts an invite" },
  { key: "uni_deadlines", title: "Batch deadlines", description: "Reminders before a cohort date you set" },
  { key: "uni_support", title: "Support replies", description: "When AfterAdmit replies to a request from this account" },
];

export default function UniversitySettingsPage() {
  const [settings, setSettings] = React.useState<SchoolSettings | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [shortName, setShortName] = React.useState("");
  const [timezone, setTimezone] = React.useState("America/Los_Angeles");
  const [supportEmail, setSupportEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [secondaryEmail, setSecondaryEmail] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [contract, setContract] = React.useState<{
    plan_id: string | null;
    seats: number;
    status: string;
    billing_plans?: { name?: string; features?: string[] } | null;
  } | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [tab, setTab] = React.useState<(typeof UNI_TABS)[number]["label"]>("Account");

  React.useEffect(() => {
    void (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_school_settings");
        if (error) throw error;
        const row = (Array.isArray(data) ? data[0] : data) as SchoolSettings | null;
        setSettings(row);
        if (row) {
          setFullName(row.full_name ?? "");
          setShortName(row.short_name ?? "");
          setTimezone(row.timezone ?? "America/Los_Angeles");
          setSupportEmail(row.support_email ?? "");
          setPhone(row.phone ?? "");
          setSecondaryEmail(row.secondary_email ?? "");
          setLogoUrl(row.logo_url ?? "");
          try {
            const c = await getSchoolContract();
            setContract(c as typeof contract);
          } catch {
            setContract(null);
          }
        }
      } catch (e) {
        toast.error(publicError(e, "Could not load settings"));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("update_school_settings", {
        payload: {
          full_name: fullName.trim(),
          short_name: shortName.trim(),
          timezone: timezone.trim(),
          support_email: supportEmail.trim() || null,
          phone: phone.trim() || null,
          secondary_email: secondaryEmail.trim() || null,
          logo_url: logoUrl.trim() || null,
        },
      });
      if (error) throw error;
      const row = (Array.isArray(data) ? data[0] : data) as SchoolSettings;
      setSettings(row);
      toast.success("School settings saved");
    } catch (e) {
      toast.error(publicError(e, "Could not save settings"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer className="max-w-[1080px]">
      <PageHeader
        eyebrow="University"
        title="Settings"
        description="School-wide display settings. Cohort start dates and deadlines live on Batches."
      />

      <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-start">
      <nav aria-label="Settings sections" className="flex w-full shrink-0 flex-col gap-0.5 sm:sticky sm:top-16 sm:z-20 sm:max-h-[calc(100dvh-5.5rem)] sm:w-[210px] sm:self-start sm:overflow-y-auto">
        {UNI_TABS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setTab(item.label)}
            aria-current={tab === item.label ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg px-3 text-left text-[13px] font-medium",
              tab === item.label ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
            )}
          >
            <item.icon className={cn("size-4", tab === item.label && "text-primary")} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="min-w-0 flex-1">

      <div hidden={tab !== "Account"}>
        <AccountCard />
      </div>

      {tab === "Notifications" && (
        <Card className="mt-4">
          <CardHeader className="border-b">
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Saved on this admin account.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <NotificationPrefs items={UNI_NOTIFICATIONS} />
          </CardContent>
        </Card>
      )}

      {tab === "Privacy & data" && (
        <Card className="mt-4">
          <CardHeader className="border-b">
            <CardTitle>Your data</CardTitle>
            <CardDescription>Download this admin profile, or ask AfterAdmit to delete the login.</CardDescription>
          </CardHeader>
          <CardContent className="pt-5">
            <DataControls schoolLabel={fullName || undefined} />
          </CardContent>
        </Card>
      )}

      {tab === "Connected accounts" && (
        <div className="mt-4">
          <ConnectedAccounts />
        </div>
      )}

      {tab === "Support" && (
        <Card className="mt-4">
          <CardHeader className="border-b">
            <CardTitle>Support requests</CardTitle>
            <CardDescription>Questions from this university account.</CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <LiveRequests />
          </CardContent>
        </Card>
      )}

      {tab === "School" && (
      <>
      <Card className="mt-4">
        <CardHeader className="border-b">
          <CardTitle>School profile</CardTitle>
          <CardDescription>
            {loading ? "Loading…" : settings?.name ? `Internal key: ${settings.name}` : "No school linked"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-5">
          <div className="space-y-2">
            <Label htmlFor="full-name">Full name</Label>
            <Input
              id="full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={loading}
              placeholder="UCLA Anderson School of Management"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="short-name">Short name</Label>
            <Input
              id="short-name"
              value={shortName}
              onChange={(e) => setShortName(e.target.value)}
              disabled={loading}
              placeholder="Anderson"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              disabled={loading}
              placeholder="America/Los_Angeles"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="support-email">Support email</Label>
            <Input
              id="support-email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              disabled={loading}
              placeholder="admissions@school.edu"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">Phone</Label>
            <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} disabled={loading} placeholder="+1 310 555 0100" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="secondary-email">Secondary email</Label>
            <Input id="secondary-email" type="email" value={secondaryEmail} onChange={(e) => setSecondaryEmail(e.target.value)} disabled={loading} placeholder="office@school.edu" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="logo">School logo</Label>
            {logoUrl && <img src={logoUrl} alt="" className="h-8 w-auto" />}
            <Input
              id="logo"
              type="file"
              accept="image/*"
              disabled={loading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void uploadCommunityImage(file).then(setLogoUrl).catch((err: unknown) => toast.error(publicError(err, "Could not upload the logo")));
              }}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              disabled={loading || saving}
              onClick={() => {
                void (async () => {
                  const supabase = createClient();
                  const { error } = await supabase.rpc("update_school_settings", { payload: { pause: settings?.paused_at ? "false" : "true" } });
                  if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                  else {
                    toast.success(settings?.paused_at ? "School resumed" : "School paused");
                    setSettings((current) => (current ? { ...current, paused_at: current.paused_at ? null : new Date().toISOString() } : current));
                  }
                })();
              }}
            >
              {settings?.paused_at ? "Resume school" : "Pause school"}
            </Button>
            <Button
              variant="outline"
              className="border-destructive/30 text-destructive"
              disabled={loading || saving}
              onClick={() => {
                void (async () => {
                  const supabase = createClient();
                  const { error } = await supabase.rpc("update_school_settings", { payload: { archive: "true" } });
                  if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                  else toast.success("School archived");
                })();
              }}
            >
              Archive school
            </Button>
            <Button variant="ink" disabled={loading || saving} onClick={() => void save()}>
              {saving ? "Saving…" : "Save settings"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="border-b">
          <CardTitle>Another admin</CardTitle>
          <CardDescription>They get the same university workspace after they accept the email.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <SchoolTeam />
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="border-b">
          <CardTitle>Roadmap catalog</CardTitle>
          <CardDescription>Titles and visibility for your students. Dates still come from the batch.</CardDescription>
        </CardHeader>
        <CardContent className="pt-5">
          <RoadmapEditor />
        </CardContent>
      </Card>

      <Card className="mt-4">
        <CardHeader className="flex flex-row items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-muted">
            <Layers className="size-5" />
          </div>
          <div>
            <CardTitle className="text-[15px]">Program start & deadlines</CardTitle>
            <CardDescription>
              Manage Fall / Spring cohorts, program start dates, and admissions deadlines in Batches.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Button asChild variant="outline" size="sm">
            <Link href="/university/batches">Open batches</Link>
          </Button>
        </CardContent>
      </Card>
      </>
      )}

      {tab === "Billing" && (
      <Card className="mt-4">
        <CardHeader>
          <CardTitle>School contract</CardTitle>
          <CardDescription>The contract is stored here. Paying it opens card checkout when payments are turned on.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-[13.5px]">
          {loading && <p className="text-muted-foreground">Loading…</p>}
          {!loading && !contract && <p className="text-muted-foreground">No contract on file.</p>}
          {contract && (
            <>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Plan</span>
                <span className="font-medium">{contract.billing_plans?.name || contract.plan_id || "—"}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Seats</span>
                <span className="font-medium tabular">{contract.seats}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Status</span>
                <span className="font-medium capitalize">{contract.status}</span>
              </div>
              {contract.plan_id && (
                <Button
                  className="mt-3"
                  size="sm"
                  onClick={() => {
                    void fetch("/api/billing/checkout", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ planId: contract.plan_id }),
                    }).then(async (res) => {
                      const json = (await res.json()) as { url?: string; error?: string };
                      if (!res.ok || !json.url) {
                        toast.error(publicError(json.error, "Could not start checkout"));
                        return;
                      }
                      window.location.href = json.url;
                    });
                  }}
                >
                  Pay contract
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>
      )}
      </div>
      </div>
    </PageContainer>
  );
}
