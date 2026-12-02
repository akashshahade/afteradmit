"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Ellipsis, Check, Copy, Store, UserPlus, Building2, CalendarDays, ArrowRight, ArrowLeft } from "lucide-react";

import { cn, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { FormSheet, type FormSheetConfig } from "@/components/shell/form-sheet";
import { type University } from "@/lib/ops-data";
import { loadAdminSchools, setSchoolArchived, upsertSchool, createSchoolBatch, type AdminSchool } from "@/lib/admin-live";
import { publicError } from "@/lib/error-text";

function schoolColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  const hex = (h & 0xffffff).toString(16).padStart(6, "0").slice(0, 6);
  return `#${hex}`;
}

function mapAdminSchool(s: AdminSchool): University & { inviteTotal: number; archived: boolean } {
  const short = s.short_name ?? s.name;
  return {
    id: s.name,
    name: s.full_name ?? s.name,
    short,
    domain: s.support_email?.split("@")[1] ?? s.support_email ?? "—",
    terms: s.batches ? [`${s.batches} batch${s.batches === 1 ? "" : "es"}`] : [],
    students: s.students,
    signedUp: s.joined,
    avgProgress: s.avg_progress ?? 0,
    status: s.archived_at ? "Onboarding" : s.students > 0 ? "Live" : "Onboarding",
    color: schoolColor(s.name),
    admins: s.admins ?? 0,
    logo: s.logo_url || undefined,
    inviteTotal: s.invited,
    archived: Boolean(s.archived_at),
  };
}

const steps = [
  { k: "school", l: "University", i: Building2 },
  { k: "term", l: "Intake term", i: CalendarDays },
  { k: "template", l: "Roadmap", i: Copy },
  { k: "providers", l: "Providers", i: Store },
  { k: "admins", l: "Admins", i: UserPlus },
];

function NewUniversitySheet({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onCreated: () => void;
}) {
  const [step, setStep] = React.useState(0);
  const [admins, setAdmins] = React.useState([""]);
  const [universityName, setUniversityName] = React.useState("");
  const [domain, setDomain] = React.useState("");
  const [intlContact, setIntlContact] = React.useState("");
  const [termName, setTermName] = React.useState("");
  const [program, setProgram] = React.useState("Full-Time MBA");
  const [programStart, setProgramStart] = React.useState("");
  const [orientation, setOrientation] = React.useState("");
  const [deposit, setDeposit] = React.useState("");
  const [housing, setHousing] = React.useState("");
  const [insurance, setInsurance] = React.useState("");
  const [health, setHealth] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const handleOpenChange = (o: boolean) => {
    if (!o) {
      setStep(0);
      setUniversityName("");
      setDomain("");
      setIntlContact("");
    }
    onOpenChange(o);
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="sm:max-w-[560px]">
        <SheetHeader>
          <SheetTitle>Onboard a new university</SheetTitle>
          <SheetDescription>Set up the school before any student is invited.</SheetDescription>
        </SheetHeader>
        <div className="flex items-center gap-1 border-b px-6 py-3">
          {steps.map((s, i) => (
            <React.Fragment key={s.k}>
              <button onClick={() => setStep(i)} className={cn("flex items-center gap-1.5 rounded-full px-2 py-1 text-[12px] font-medium", i === step ? "bg-ink text-white" : i < step ? "text-foreground" : "text-subtle")}>
                <span className={cn("flex size-4 items-center justify-center rounded-full text-[10px]", i < step ? "bg-primary text-white" : i === step ? "bg-white/20" : "border")}>
                  {i < step ? <Check className="size-2.5" strokeWidth={3} /> : i + 1}
                </span>
                <span className="hidden sm:inline">{s.l}</span>
              </button>
              {i < steps.length - 1 && <span className="h-px flex-1 bg-border" />}
            </React.Fragment>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 0 && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label>University name</Label>
                <Input placeholder="e.g. Lakeside Institute of Technology" value={universityName} onChange={(e) => setUniversityName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Email domain</Label>
                <Input placeholder="lakeside.edu" value={domain} onChange={(e) => setDomain(e.target.value)} />
                <p className="text-[12px] text-muted-foreground">This becomes the school&apos;s internal key. Add a logo later from the university page.</p>
              </div>
              <div className="space-y-1.5">
                <Label>International office contact</Label>
                <Input placeholder="intl.office@lakeside.edu" value={intlContact} onChange={(e) => setIntlContact(e.target.value)} type="email" />
              </div>
            </div>
          )}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Term name</Label>
                  <Input value={termName} onChange={(e) => setTermName(e.target.value)} placeholder="Fall 2027" />
                </div>
                <div className="space-y-1.5">
                  <Label>Program</Label>
                  <Input value={program} onChange={(e) => setProgram(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Program start</Label>
                  <Input type="date" value={programStart} onChange={(e) => setProgramStart(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Orientation</Label>
                  <Input type="date" value={orientation} onChange={(e) => setOrientation(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Deposit deadline</Label>
                  <Input type="date" value={deposit} onChange={(e) => setDeposit(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Housing deadline</Label>
                  <Input type="date" value={housing} onChange={(e) => setHousing(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Insurance waiver deadline</Label>
                  <Input type="date" value={insurance} onChange={(e) => setInsurance(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Health form deadline</Label>
                  <Input type="date" value={health} onChange={(e) => setHealth(e.target.value)} />
                </div>
              </div>
              <p className="text-[12px] text-muted-foreground">Leave this blank to create the school without an intake. A program start is required before dates are saved.</p>
            </div>
          )}
          {step === 2 && (
            <div className="rounded-xl border p-4">
              <div className="text-[13.5px] font-semibold">AfterAdmit roadmap</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                This school uses the live AfterAdmit roadmap. Students see those stages, dated from the intake you set. Wording is edited from Roadmap, and a template push updates every school.
              </p>
            </div>
          )}
          {step === 3 && (
            <div className="rounded-xl border p-4">
              <div className="text-[13.5px] font-semibold">Shared marketplace</div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                Providers are shared across AfterAdmit. Add or edit them on the Providers page. There isn&apos;t a separate provider list to attach to this school.
              </p>
            </div>
          )}
          {step === 4 && (
            <div className="space-y-3">
              {admins.map((e, i) => (
                <div key={i} className="flex gap-2">
                  <Input
                    type="email"
                    placeholder="admin@university.edu"
                    value={e}
                    onChange={(ev) => setAdmins((a) => a.map((x, j) => (j === i ? ev.target.value : x)))}
                  />
                  <Button variant="outline" size="icon" aria-label="Remove" disabled={admins.length === 1} onClick={() => setAdmins((a) => a.filter((_, j) => j !== i))}>
                    ×
                  </Button>
                </div>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setAdmins((a) => [...a, ""])}>
                <Plus className="size-4" /> Add another
              </Button>
              <p className="text-[12px] text-muted-foreground">University admins can edit dates and school-specific text, invite students, and see aggregate progress only.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t px-6 py-4">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ArrowLeft className="size-4" /> Back
          </Button>
          {step < steps.length - 1 ? (
            <Button variant="ink" onClick={() => setStep((s) => s + 1)}>
              Continue <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button
              disabled={!universityName.trim() || saving}
              onClick={() => {
                void (async () => {
                  setSaving(true);
                  try {
                    const anyTerm = [termName, programStart, orientation, deposit, housing, insurance, health].some((value) => value.trim());
                    if (anyTerm && !programStart) throw new Error("Add a program start before saving the intake");
                    const schoolKey = domain.trim().toLowerCase() || universityName.trim().toLowerCase().replace(/\s+/g, "-");
                    const short = universityName.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || schoolKey.slice(0, 4).toUpperCase() || "SCH";
                    await upsertSchool({
                      name: schoolKey,
                      full_name: universityName.trim(),
                      short_name: short,
                      support_email: intlContact.trim() || null,
                    });
                    const emails = admins.map((email) => email.trim()).filter(Boolean);
                    const failed: string[] = [];
                    for (const email of emails) {
                      const res = await fetch("/api/staff/invite", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, kind: "school", school: schoolKey, role: "Admin" }),
                      });
                      if (!res.ok) {
                        const json = (await res.json().catch(() => ({}))) as { error?: string };
                        failed.push(json.error || email);
                      }
                    }
                    if (programStart) {
                      await createSchoolBatch(schoolKey, {
                        name: termName.trim() || "Intake",
                        program: program.trim() || "Full-Time MBA",
                        program_start: programStart,
                        orientation_date: orientation,
                        deposit_deadline: deposit,
                        housing_deadline: housing,
                        insurance_waiver_deadline: insurance,
                        health_form_deadline: health,
                      });
                    }
                    handleOpenChange(false);
                    onCreated();
                    toast.success("University created", {
                      description: failed.length
                        ? `School saved. ${failed.length} admin invite${failed.length === 1 ? "" : "s"} could not be sent.`
                        : emails.length
                          ? "School saved and admin invites sent."
                          : "School record saved.",
                    });
                  } catch (e) {
                    toast.error(publicError(e, "Could not create university"));
                  } finally {
                    setSaving(false);
                  }
                })();
              }}
            >
              Create university
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function UniversitiesInner() {
  const params = useSearchParams();
  const router = useRouter();
  const [open, setOpen] = React.useState(params.get("new") === "1");
  const [form, setForm] = React.useState<FormSheetConfig | null>(null);
  const [q, setQ] = React.useState("");
  const [universities, setUniversities] = React.useState<(University & { inviteTotal: number; archived: boolean })[]>([]);

  const reloadSchools = React.useCallback(() => {
    void loadAdminSchools().then((rows) => setUniversities(rows.map(mapAdminSchool)));
  }, []);

  React.useEffect(() => {
    reloadSchools();
  }, [reloadSchools]);

  const list = universities.filter((u) => !u.archived && u.name.toLowerCase().includes(q.toLowerCase()));
  const archivedList = universities.filter((u) => u.archived && u.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Content"
        title="Universities"
        description="Each university gets its own branded roadmap, deadlines, contacts, and providers."
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="size-4" /> Add university
          </Button>
        }
      />

      <div className="mt-6 overflow-hidden rounded-2xl border bg-white">
        <div className="flex items-center gap-3 border-b px-5 py-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search universities" className="h-8 pl-8 text-[13px]" />
          </div>
          <span className="ml-auto text-[12px] text-muted-foreground">{list.length} universities</span>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>University</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Terms</TableHead>
              <TableHead>Students</TableHead>
              <TableHead className="w-[180px]">Activation</TableHead>
              <TableHead>Avg. progress</TableHead>
              <TableHead>Admins</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((u) => {
              const act = u.inviteTotal ? Math.round((u.signedUp / u.inviteTotal) * 100) : u.students ? Math.round((u.signedUp / u.students) * 100) : 0;
              return (
                <TableRow key={u.id} className="cursor-pointer" onClick={() => router.push(`/admin/universities/${encodeURIComponent(u.id)}`)}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-lg text-[11px] font-bold text-white" style={{ background: u.color }}>
                        {u.short.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        {u.logo ? <Image src={u.logo} alt={u.name} width={100} height={19} className="h-[15px] w-auto" /> : <div className="font-medium">{u.short}</div>}
                        <div className="text-[12px] text-muted-foreground">{u.domain}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.status === "Live" ? "success" : u.status === "Onboarding" ? "warning" : "secondary"}>
                      <span className={cn("size-1.5 rounded-full", u.status === "Live" ? "bg-success" : u.status === "Onboarding" ? "bg-warning" : "bg-subtle")} />
                      {u.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{u.terms.join(", ") || "—"}</TableCell>
                  <TableCell className="tabular">{formatNumber(u.students)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <Progress value={act} className="h-1.5 w-24" />
                      <span className="tabular text-[12px] text-muted-foreground">{act}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="tabular">{u.avgProgress}%</TableCell>
                  <TableCell className="tabular">{u.admins}</TableCell>
                  <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-xs" aria-label="Actions">
                          <Ellipsis className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => router.push(`/admin/universities/${encodeURIComponent(u.id)}`)}>Edit details</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push(`/admin/universities/${encodeURIComponent(u.id)}#terms`)}>Manage terms</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push("/admin/providers")}>Marketplace providers</DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            setForm({
                              title: `Invite admins · ${u.short}`,
                              description: "University admins see aggregate progress only.",
                              submitLabel: "Send invite",
                              success: "Admin invite sent",
                              fields: [
                                { name: "email", label: "Email", type: "email", required: true, placeholder: `name@${u.domain}` },
                                { name: "role", label: "Role", type: "select", options: ["Admin"] },
                              ],
                              onSubmit: async (values) => {
                                const res = await fetch("/api/staff/invite", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ email: values.email, kind: "school", school: u.id, role: "Admin" }),
                                });
                                const json = (await res.json()) as { error?: string };
                                if (!res.ok) throw new Error(json.error || "Could not send the invite");
                              },
                            })
                          }
                        >
                          Invite admins
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push("/admin/invites")}>Invite students</DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() => {
                            void import("@/lib/supabase/client").then(async ({ createClient }) => {
                              const { error } = await createClient().rpc("push_catalog_to_schools");
                              if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                              else toast.success("Roadmap text updated for every school");
                            });
                          }}
                        >
                          Push template update
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onSelect={() => {
                            void setSchoolArchived(u.id, true)
                              .then(() => {
                                toast.success(`${u.short} archived`, {
                                  description: "Hidden from active lists. Records stay available below.",
                                });
                                reloadSchools();
                              })
                              .catch((err) => toast.error(publicError(err, "Could not archive")));
                          }}
                        >
                          Archive
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {archivedList.length > 0 && (
        <div className="mt-8">
          <h2 className="text-[15px] font-semibold">Archived ({archivedList.length})</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            Delisted schools stay on record. Students and invites are kept, but the school is not treated as active.
          </p>
          <div className="mt-3 divide-y rounded-xl border">
            {archivedList.map((u) => (
              <div key={u.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[13.5px]">
                <button type="button" className="min-w-0 text-left" onClick={() => router.push(`/admin/universities/${encodeURIComponent(u.id)}`)}>
                  <div className="font-medium">{u.short}</div>
                  <div className="text-[12.5px] text-muted-foreground">{u.name}</div>
                </button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void setSchoolArchived(u.id, false)
                      .then(() => {
                        toast.success(`${u.short} restored`);
                        reloadSchools();
                      })
                      .catch((err) => toast.error(publicError(err, "Could not restore")));
                  }}
                >
                  Restore
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
      <NewUniversitySheet open={open} onOpenChange={setOpen} onCreated={reloadSchools} />
      <FormSheet config={form} onClose={() => setForm(null)} />
    </PageContainer>
  );
}

export default function UniversitiesPage() {
  return (
    <React.Suspense>
      <UniversitiesInner />
    </React.Suspense>
  );
}
