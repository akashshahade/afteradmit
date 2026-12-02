"use client";

import * as React from "react";
import { toast } from "sonner";
import { Check, Layers, Pencil, Plus, Star, X } from "lucide-react";

import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-field";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/client";
import { batchSaveError, errorText } from "@/lib/error-text";
import {
  BATCH_STATUS_LABEL,
  type AdmissionBatch,
  type BatchStatus,
} from "@/lib/university-batches";

type FormState = {
  id?: string;
  name: string;
  program: string;
  status: BatchStatus;
  is_active: boolean;
  program_start: string;
  orientation_date: string;
  deposit_deadline: string;
  housing_deadline: string;
  health_form_deadline: string;
  insurance_waiver_deadline: string;
};

const emptyForm = (program = ""): FormState => ({
  name: "",
  program,
  status: "open",
  is_active: false,
  program_start: "",
  orientation_date: "",
  deposit_deadline: "",
  housing_deadline: "",
  health_form_deadline: "",
  insurance_waiver_deadline: "",
});

function fromBatch(b: AdmissionBatch): FormState {
  return {
    id: b.id,
    name: b.name,
    program: b.program,
    status: b.status,
    is_active: b.is_active,
    program_start: b.program_start ?? "",
    orientation_date: b.orientation_date ?? "",
    deposit_deadline: b.deposit_deadline ?? "",
    housing_deadline: b.housing_deadline ?? "",
    health_form_deadline: b.health_form_deadline ?? "",
    insurance_waiver_deadline: b.insurance_waiver_deadline ?? "",
  };
}

type SchoolProgram = { id: string; name: string };

export default function UniversityBatchesPage() {
  const [batches, setBatches] = React.useState<AdmissionBatch[]>([]);
  const [programs, setPrograms] = React.useState<SchoolProgram[]>([]);
  const [programDraft, setProgramDraft] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState<FormState>(emptyForm);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const [{ data, error }, programsResult] = await Promise.all([
        supabase.rpc("list_school_batches"),
        supabase.rpc("list_school_programs"),
      ]);
      if (error) throw error;
      setBatches((data as AdmissionBatch[]) ?? []);
      if (!programsResult.error) setPrograms((programsResult.data as SchoolProgram[]) ?? []);
    } catch (e) {
      toast.error(errorText(e, "Could not load batches"));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    if (!form.name.trim() || !form.program.trim() || !form.program_start) {
      toast.error("Name, program, and program start date are required");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const { error: programError } = await supabase.rpc("add_school_program", { p_name: form.program.trim() });
      if (programError) throw programError;
      const { error } = await supabase.rpc("upsert_admission_batch", {
        payload: {
          id: form.id ?? null,
          name: form.name.trim(),
          program: form.program.trim(),
          status: form.status,
          is_active: form.is_active,
          program_start: form.program_start,
          orientation_date: form.orientation_date || null,
          deposit_deadline: form.deposit_deadline || null,
          housing_deadline: form.housing_deadline || null,
          health_form_deadline: form.health_form_deadline || null,
          insurance_waiver_deadline: form.insurance_waiver_deadline || null,
        },
      });
      if (error) throw error;
      toast.success(form.id ? "Batch updated" : "Batch created");
      setOpen(false);
      setForm(emptyForm(programs[0]?.name ?? form.program.trim()));
      await load();
    } catch (e) {
      toast.error(batchSaveError(e));
    } finally {
      setSaving(false);
    }
  };

  const addProgram = async () => {
    const name = programDraft.trim();
    if (!name) return;
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("add_school_program", { p_name: name });
      if (error) throw error;
      setProgramDraft("");
      toast.success("Program added");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not add program");
    }
  };

  const removeProgram = async (id: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("remove_school_program", { p_id: id });
      if (error) throw error;
      toast.success("Program removed");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove program");
    }
  };

  const setActive = async (id: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_active_batch", { p_batch_id: id });
      if (error) throw error;
      toast.success("Active batch updated");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not set active batch");
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Admissions"
        title="Batches"
        description="Define cohorts with a program start date. Invites and student countdowns follow the batch you assign."
        actions={
          <Button
            size="sm"
            variant="ink"
            onClick={() => {
              setForm(emptyForm(programs[0]?.name ?? ""));
              setOpen(true);
            }}
          >
            <Plus className="size-4" /> New batch
          </Button>
        }
      />

      <Card className="mt-6">
        <CardHeader className="border-b">
          <CardTitle>Programs</CardTitle>
          <CardDescription>
            Add every program this university offers. Students choose from this list when they join, and each batch uses one of these names.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 p-6">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              value={programDraft}
              onChange={(event) => setProgramDraft(event.target.value)}
              placeholder="Master of Engineering"
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void addProgram();
                }
              }}
            />
            <Button variant="ink" onClick={() => void addProgram()} disabled={!programDraft.trim()}>
              <Plus className="size-4" /> Add program
            </Button>
          </div>
          {programs.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No programs yet. Students will not see a program list until you add one.</p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {programs.map((program) => (
                <li key={program.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13.5px]">
                  <span>{program.name}</span>
                  <button
                    type="button"
                    className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={`Remove ${program.name}`}
                    onClick={() => void removeProgram(program.id)}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-4">
        {loading && (
          <Card>
            <CardContent className="py-10 text-center text-[13px] text-muted-foreground">Loading batches…</CardContent>
          </Card>
        )}
        {!loading && batches.length === 0 && !open && (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <Layers className="size-8 text-muted-foreground" />
              <div className="text-[14px] font-semibold">No batches yet</div>
              <p className="max-w-sm text-[13px] text-muted-foreground">
                Create a Fall / Spring cohort with a program start date so students know when classes begin.
              </p>
              <Button
                variant="ink"
                onClick={() => {
                  setForm(emptyForm(programs[0]?.name ?? ""));
                  setOpen(true);
                }}
              >
                <Plus className="size-4" /> Create first batch
              </Button>
            </CardContent>
          </Card>
        )}

        {batches.map((b) => (
            <Card
              key={b.id}
              className="overflow-hidden border-[#e8e8ec] shadow-sm"
            >
            <CardHeader className="flex flex-row items-start justify-between gap-4 border-b">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-[16px]">
                    {b.name} · {b.program}
                  </CardTitle>
                  {b.is_active && (
                    <Badge variant="secondary" className="gap-1">
                      <Star className="size-3 fill-current" /> Active
                    </Badge>
                  )}
                  <Badge variant="outline">{BATCH_STATUS_LABEL[b.status]}</Badge>
                </div>
                <CardDescription className="mt-1">
                  Program starts {formatDate(b.program_start)}
                  {b.orientation_date ? ` · Orientation ${formatDate(b.orientation_date)}` : ""}
                </CardDescription>
              </div>
              <div className="flex shrink-0 gap-2">
                {!b.is_active && (
                  <Button size="xs" variant="outline" onClick={() => void setActive(b.id)}>
                    <Check className="size-3.5" /> Make active
                  </Button>
                )}
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    setForm(fromBatch(b));
                    setOpen(true);
                  }}
                >
                  <Pencil className="size-3.5" /> Edit
                </Button>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 pt-4 sm:grid-cols-4">
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Invited</div>
                <div className="mt-1 text-[20px] font-semibold tabular">{b.invite_count ?? 0}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Joined</div>
                <div className="mt-1 text-[20px] font-semibold tabular">{b.joined_count ?? 0}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Housing deadline</div>
                <div className="mt-1 text-[13.5px] font-medium">
                  {b.housing_deadline ? formatDate(b.housing_deadline) : "—"}
                </div>
              </div>
              <div>
                <div className="text-[11.5px] font-medium uppercase tracking-wide text-subtle">Deposit deadline</div>
                <div className="mt-1 text-[13.5px] font-medium">
                  {b.deposit_deadline ? formatDate(b.deposit_deadline) : "—"}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {open && (
        <Card className="mt-6">
          <CardHeader className="border-b">
            <CardTitle>{form.id ? "Edit batch" : "New batch"}</CardTitle>
            <CardDescription>
              Program start drives the student countdown. Other deadlines help you track admissions readiness.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 p-6 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="batch-name">Cohort name</Label>
              <Input
                id="batch-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Fall 2028"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="batch-program">Program</Label>
              {programs.length > 0 ? (
                <Select value={form.program} onValueChange={(value) => setForm((f) => ({ ...f, program: value }))}>
                  <SelectTrigger id="batch-program">
                    <SelectValue placeholder="Choose a program" />
                  </SelectTrigger>
                  <SelectContent>
                    {(form.program && !programs.some((program) => program.name === form.program)
                      ? [form.program, ...programs.map((program) => program.name)]
                      : programs.map((program) => program.name)
                    ).map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id="batch-program"
                  value={form.program}
                  placeholder="Add a program above, or type one here"
                  onChange={(e) => setForm((f) => ({ ...f, program: e.target.value }))}
                />
              )}
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as BatchStatus }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(BATCH_STATUS_LABEL) as BatchStatus[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {BATCH_STATUS_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="program-start">Program start</Label>
              <DateField
                id="program-start"
                value={form.program_start}
                onChange={(value) => setForm((f) => ({ ...f, program_start: value }))}
              />
            </div>
            {(
              [
                ["orientation_date", "Orientation"],
                ["deposit_deadline", "Deposit deadline"],
                ["housing_deadline", "Housing deadline"],
                ["health_form_deadline", "Health forms"],
                ["insurance_waiver_deadline", "Insurance waiver"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={key}>{label}</Label>
                <DateField id={key} value={form[key]} onChange={(value) => setForm((f) => ({ ...f, [key]: value }))} />
              </div>
            ))}
            <label className="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="size-4 rounded border"
              />
              Set as the active batch for new invites
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button variant="ink" disabled={saving} onClick={() => void save()}>
                {saving ? "Saving…" : "Save batch"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </PageContainer>
  );
}
