"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ChevronRight } from "lucide-react";

import { formatDate, formatNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { LogoLoader } from "@/components/brand/logo";
import { PageContainer } from "@/components/shell/app-shell";
import {
  createSchoolBatch,
  loadAdminSchoolDetail,
  setSchoolArchived,
  upsertSchool,
  type AdminSchoolDetail,
} from "@/lib/admin-live";

function SchoolPage() {
  const params = useParams<{ school: string }>();
  const schoolKey = decodeURIComponent(params.school);
  const [detail, setDetail] = React.useState<AdminSchoolDetail | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [full, setFull] = React.useState("");
  const [short, setShort] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [termName, setTermName] = React.useState("");
  const [program, setProgram] = React.useState("Full-Time MBA");
  const [programStart, setProgramStart] = React.useState("");
  const [orientation, setOrientation] = React.useState("");
  const [deposit, setDeposit] = React.useState("");
  const [housing, setHousing] = React.useState("");
  const [insurance, setInsurance] = React.useState("");
  const [health, setHealth] = React.useState("");
  const [adminEmail, setAdminEmail] = React.useState("");
  const [inviting, setInviting] = React.useState(false);

  const load = React.useCallback(() => {
    setError(null);
    void loadAdminSchoolDetail(schoolKey)
      .then((row) => {
        setDetail(row);
        setFull(row.school.full_name ?? row.school.name);
        setShort(row.school.short_name ?? row.school.name);
        setEmail(row.school.support_email ?? "");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load this university"));
  }, [schoolKey]);

  React.useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <PageContainer>
        <p className="text-[14px] text-muted-foreground">{error}</p>
        <Button asChild variant="outline" size="sm" className="mt-4">
          <Link href="/admin/universities">Back to universities</Link>
        </Button>
      </PageContainer>
    );
  }

  if (!detail) return <LogoLoader className="min-h-[40vh]" />;

  const school = detail.school;
  const archived = Boolean(school.archived_at);
  const activation = detail.invited ? Math.round((detail.joined / detail.invited) * 100) : 0;
  const stats = [
    { label: "Students", value: formatNumber(detail.students) },
    { label: "Invited", value: formatNumber(detail.invited) },
    { label: "Joined", value: `${activation}%` },
    { label: "Avg. progress", value: `${detail.avg_progress}%` },
  ];

  return (
    <PageContainer>
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        <Link href="/admin/universities" className="hover:text-foreground">
          Universities
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="font-medium text-foreground">{short || school.name}</span>
      </nav>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">{full || school.name}</h1>
            <Badge variant={archived ? "secondary" : detail.students > 0 ? "success" : "warning"}>{archived ? "Archived" : detail.students > 0 ? "Live" : "Onboarding"}</Badge>
          </div>
          <p className="mt-1 text-[13.5px] text-muted-foreground">{school.support_email || "No office email yet"} · {school.name}</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void setSchoolArchived(school.name, !archived)
              .then(() => {
                toast.success(archived ? "University restored" : "University archived");
                load();
              })
              .catch((err) => toast.error(err instanceof Error ? err.message : "Could not update the school"));
          }}
        >
          {archived ? "Restore" : "Archive"}
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((item) => (
          <div key={item.label} className="rounded-2xl border bg-white px-4 py-3">
            <div className="text-[12px] text-muted-foreground">{item.label}</div>
            <div className="mt-1 text-[22px] font-semibold tracking-[-0.03em] text-ink">{item.value}</div>
          </div>
        ))}
      </div>

      <section className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="text-[15px] font-semibold">Details</h2>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_0.7fr_1.2fr_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            if (!full.trim() || !short.trim()) {
              toast.error("Name and short name are required");
              return;
            }
            setSaving(true);
            void upsertSchool({
              name: school.name,
              full_name: full.trim(),
              short_name: short.trim(),
              support_email: email.trim() || null,
            })
              .then(() => {
                toast.success("University updated");
                load();
              })
              .catch((err) => toast.error(err instanceof Error ? err.message : "Could not update university"))
              .finally(() => setSaving(false));
          }}
        >
          <div className="space-y-1.5">
            <Label>University name</Label>
            <Input value={full} onChange={(event) => setFull(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Short name</Label>
            <Input value={short} onChange={(event) => setShort(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Office email</Label>
            <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <Button type="submit" variant="ink" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </form>
      </section>

      <section id="terms" className="mt-6 rounded-2xl border bg-white p-5">
        <h2 className="text-[15px] font-semibold">Intakes</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">Dates here are the ones students see on their roadmap.</p>
        {detail.batches.length ? (
          <ul className="mt-4 divide-y rounded-xl border">
            {detail.batches.map((batch) => (
              <li key={batch.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-[13.5px]">
                <div>
                  <div className="font-medium">
                    {batch.name} · {batch.program}
                  </div>
                  <div className="text-[12.5px] text-muted-foreground">
                    Starts {formatDate(batch.program_start)} · {formatNumber(batch.students)} students
                    {batch.is_active ? " · Active" : ""}
                  </div>
                </div>
                <Badge variant="secondary">{batch.status}</Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-[13px] text-muted-foreground">No intakes yet.</p>
        )}
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!programStart) {
              toast.error("Program start is required");
              return;
            }
            setSaving(true);
            void createSchoolBatch(school.name, {
              name: termName.trim() || "Intake",
              program: program.trim() || "Full-Time MBA",
              program_start: programStart,
              orientation_date: orientation,
              deposit_deadline: deposit,
              housing_deadline: housing,
              insurance_waiver_deadline: insurance,
              health_form_deadline: health,
            })
              .then(() => {
                toast.success("Intake saved");
                setTermName("");
                setProgramStart("");
                setOrientation("");
                setDeposit("");
                setHousing("");
                setInsurance("");
                setHealth("");
                load();
              })
              .catch((err) => toast.error(err instanceof Error ? err.message : "Could not save the intake"))
              .finally(() => setSaving(false));
          }}
        >
          <div className="space-y-1.5">
            <Label>Term name</Label>
            <Input value={termName} onChange={(event) => setTermName(event.target.value)} placeholder="Fall 2027" />
          </div>
          <div className="space-y-1.5">
            <Label>Program</Label>
            <Input value={program} onChange={(event) => setProgram(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Program start</Label>
            <Input type="date" value={programStart} onChange={(event) => setProgramStart(event.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Orientation</Label>
            <Input type="date" value={orientation} onChange={(event) => setOrientation(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Deposit deadline</Label>
            <Input type="date" value={deposit} onChange={(event) => setDeposit(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Housing deadline</Label>
            <Input type="date" value={housing} onChange={(event) => setHousing(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Insurance waiver</Label>
            <Input type="date" value={insurance} onChange={(event) => setInsurance(event.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Health forms</Label>
            <Input type="date" value={health} onChange={(event) => setHealth(event.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" variant="ink" size="sm" disabled={saving}>
              Add intake
            </Button>
          </div>
        </form>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5">
          <h2 className="text-[15px] font-semibold">University admins</h2>
          <ul className="mt-3 divide-y">
            {detail.admins.map((person) => (
              <li key={person.id} className="py-2.5 text-[13.5px]">
                <div className="font-medium">{person.name || person.email}</div>
                <div className="text-[12.5px] text-muted-foreground">{person.email}</div>
              </li>
            ))}
            {detail.pending_admins.map((person) => (
              <li key={person.id} className="py-2.5 text-[13.5px]">
                <div className="font-medium">{person.email}</div>
                <div className="text-[12.5px] text-muted-foreground">Invite {person.status || "pending"}</div>
              </li>
            ))}
            {!detail.admins.length && !detail.pending_admins.length ? <li className="py-2.5 text-[13px] text-muted-foreground">No admins yet.</li> : null}
          </ul>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!adminEmail.trim()) return;
              setInviting(true);
              void fetch("/api/staff/invite", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: adminEmail.trim(), kind: "school", school: school.name, role: "Admin" }),
              })
                .then(async (res) => {
                  const json = (await res.json().catch(() => ({}))) as { error?: string };
                  if (!res.ok) throw new Error(json.error || "Could not send the invite");
                  toast.success("Admin invite sent");
                  setAdminEmail("");
                  load();
                })
                .catch((err) => toast.error(err instanceof Error ? err.message : "Could not send the invite"))
                .finally(() => setInviting(false));
            }}
          >
            <Input type="email" required value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="name@university.edu" />
            <Button type="submit" variant="ink" disabled={inviting}>
              Invite
            </Button>
          </form>
        </div>

        <div className="rounded-2xl border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Recent student invites</h2>
            <Button asChild variant="ghost" size="sm">
              <Link href="/admin/invites">Invite students</Link>
            </Button>
          </div>
          {detail.invites.length ? (
            <ul className="mt-3 divide-y">
              {detail.invites.map((invite) => (
                <li key={`${invite.email}-${invite.created_at}`} className="flex items-center justify-between gap-3 py-2.5 text-[13.5px]">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{[invite.first_name, invite.last_name].filter(Boolean).join(" ") || invite.email}</div>
                    <div className="truncate text-[12.5px] text-muted-foreground">
                      {invite.email}
                      {invite.intake ? ` · ${invite.intake}` : ""}
                    </div>
                  </div>
                  <Badge variant="secondary">{invite.status}</Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[13px] text-muted-foreground">No student invites for this school yet.</p>
          )}
        </div>
      </section>
    </PageContainer>
  );
}

export default function UniversityDetailPage() {
  return (
    <React.Suspense fallback={<LogoLoader className="min-h-[40vh]" />}>
      <SchoolPage />
    </React.Suspense>
  );
}
