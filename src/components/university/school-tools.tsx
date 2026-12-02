"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { milestones, stages } from "@/lib/data";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

type CatalogRow = { milestone_id: string; title: string | null; enabled: boolean };

export function SchoolTeam() {
  const [email, setEmail] = React.useState("");
  const [rows, setRows] = React.useState<{ id: string; email: string; status: string }[]>([]);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    const { data } = await createClient().rpc("list_my_staff");
    setRows((data ?? []) as { id: string; email: string; status: string }[]);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          void fetch("/api/staff/invite", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, kind: "school", role: "Admin" }),
          })
            .then(async (res) => {
              const json = (await res.json()) as { error?: string };
              if (!res.ok) throw new Error(json.error || "Could not send the invite");
              toast.success("Invite sent");
              setEmail("");
              await load();
            })
            .catch((err: unknown) => toast.error(publicError(err, "Could not send the invite")))
            .finally(() => setBusy(false));
        }}
      >
        <Input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required placeholder="colleague@school.edu" className="h-9" />
        <Button type="submit" size="sm" disabled={busy}>
          Invite admin
        </Button>
      </form>
      <ul className="divide-y text-[13px]">
        {rows.map((row) => (
          <li key={row.id} className="flex items-center justify-between py-2">
            <span>{row.email}</span>
            <span className="text-muted-foreground capitalize">{row.status}</span>
          </li>
        ))}
        {rows.length === 0 && <li className="py-2 text-muted-foreground">No other admins invited yet.</li>}
      </ul>
    </div>
  );
}

export function RoadmapEditor() {
  const [rows, setRows] = React.useState(() => milestones.map((milestone) => ({ id: milestone.id, stage: milestone.stage, title: milestone.title, enabled: true })));
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    void createClient()
      .rpc("list_catalog")
      .then(({ data }) => {
        const saved = new Map(((data ?? []) as CatalogRow[]).map((row) => [row.milestone_id, row]));
        setRows((current) =>
          current.map((row) => {
            const match = saved.get(row.id);
            return match ? { ...row, title: match.title || row.title, enabled: match.enabled } : row;
          }),
        );
      });
  }, []);

  const save = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      for (const row of rows) {
        const { error } = await supabase.rpc("save_catalog_milestone", {
          payload: { milestone_id: row.id, title: row.title, enabled: row.enabled },
        });
        if (error) throw error;
      }
      toast.success("Roadmap saved for your school");
    } catch (err) {
      toast.error(publicError(err, "Could not save the roadmap"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      {stages.map((stage) => (
        <div key={stage.id}>
          <div className="text-[12px] font-medium uppercase tracking-wide text-muted-foreground">{stage.name}</div>
          <ul className="mt-1 divide-y">
            {rows
              .filter((row) => row.stage === stage.id)
              .map((row) => (
                <li key={row.id} className="flex items-center gap-3 py-2">
                  <Input
                    value={row.title}
                    onChange={(event) => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, title: event.target.value } : item)))}
                    className="h-8"
                  />
                  <Switch checked={row.enabled} onCheckedChange={(enabled) => setRows((current) => current.map((item) => (item.id === row.id ? { ...item, enabled } : item)))} />
                </li>
              ))}
          </ul>
        </div>
      ))}
      <Button size="sm" variant="ink" disabled={busy} onClick={() => void save()}>
        Save roadmap
      </Button>
    </div>
  );
}
