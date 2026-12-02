"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { initialsAvatar } from "@/lib/avatar";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { FormSheet, type FormSheetConfig } from "@/components/shell/form-sheet";
import { LogoLoader } from "@/components/brand/logo";
import { createClient } from "@/lib/supabase/client";
import { displayName, initials, type Profile } from "@/lib/auth-profile";
import { AccountCard } from "@/components/account/account-card";
import { publicError } from "@/lib/error-text";

export default function AdminSettings() {
  const [loading, setLoading] = React.useState(true);
  const [members, setMembers] = React.useState<{ n: string; e: string; r: string; i: string; c: string }[]>([]);
  const [defaults, setDefaults] = React.useState({ invite_expiry_days: "30", lead_counting: "on_click", reminder_days: "7 and 1", schools_can_author_milestones: false });
  const [form, setForm] = React.useState<FormSheetConfig | null>(null);

  React.useEffect(() => {
    void (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_my_profile");
        if (error) throw error;
        const row = (Array.isArray(data) ? data[0] : data) as Profile | null;
        if (row) {
          const { data: staff } = await supabase.rpc("list_my_staff");
          const invited = ((staff ?? []) as { email: string; name: string; role_label: string; status: string }[]).map((person) => ({
            n: person.name || person.email,
            e: person.email,
            r: person.status === "accepted" ? person.role_label : `${person.role_label} · ${person.status}`,
            i: (person.name || person.email).slice(0, 2).toUpperCase(),
            c: "#0EA5E9",
          }));
          setMembers([{ n: displayName(row), e: row.email, r: "Owner", i: initials(row), c: "#18181B" }, ...invited]);
        }
        const { data: settings } = await supabase.rpc("get_platform_settings");
        if (settings && typeof settings === "object") {
          const saved = settings as Record<string, unknown>;
          setDefaults({
            invite_expiry_days: String(saved.invite_expiry_days ?? 30),
            lead_counting: String(saved.lead_counting ?? "on_click").replaceAll('"', ""),
            reminder_days: Array.isArray(saved.reminder_days) ? (saved.reminder_days as number[]).join(" and ") : "7 and 1",
            schools_can_author_milestones: saved.schools_can_author_milestones === true,
          });
        }
      } catch (e) {
        toast.error(publicError(e, "Could not load profile"));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <LogoLoader className="min-h-[70vh]" />;

  return (
    <PageContainer className="max-w-[920px]">
      <PageHeader eyebrow="Workspace" title="Settings" description="Your account, team, and platform defaults." />

      <div className="mt-7">
        <AccountCard />
      </div>

      <section className="mt-5 rounded-2xl border bg-white">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <div className="text-[14.5px] font-semibold">Team</div>
          <Button
            size="xs"
            variant="ink"
            onClick={() =>
              setForm({
                title: "Invite a teammate",
                description: "They'll get an email to join the AfterAdmit workspace.",
                submitLabel: "Send invite",
                success: "Invite sent",
                fields: [
                  { name: "name", label: "Name", required: true },
                  { name: "email", label: "Work email", type: "email", required: true, placeholder: "name@afteradmit.com" },
                  { name: "role", label: "Role", type: "select", options: ["Content editor", "Partnerships", "Moderator", "Analyst"] },
                ],
                onSubmit: async (v) => {
                  const res = await fetch("/api/staff/invite", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: v.email, name: v.name, role: v.role || "Admin", kind: "platform" }),
                  });
                  const json = (await res.json()) as { error?: string };
                  if (!res.ok) throw new Error(json.error || "Could not send the invite");
                  setMembers((m) => [...m, { n: v.name, e: v.email, r: `${v.role || "Admin"} · pending`, i: v.name.slice(0, 2).toUpperCase(), c: "#0EA5E9" }]);
                },
              })
            }
          >
            <Plus className="size-3.5" /> Invite
          </Button>
        </div>
        <ul className="divide-y">
          {members.map((t) => (
            <li key={t.e} className="flex items-center gap-3 px-6 py-3">
              <Avatar>
                <AvatarImage src={initialsAvatar(t.n || t.e)} alt="" />
                <AvatarFallback className="text-white" style={{ background: t.c }}>
                  {t.i}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="text-[13px] font-medium">{t.n}</div>
                <div className="text-[12px] text-muted-foreground">{t.e}</div>
              </div>
              <Badge variant={t.r === "Owner" ? "ink" : "outline"}>{t.r}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-5 rounded-2xl border bg-white">
        <div className="border-b px-6 py-4 text-[14.5px] font-semibold">Platform defaults</div>
        <div className="divide-y px-6">
          <label className="flex items-center justify-between gap-4 py-4">
            <div>
              <div className="text-[13px] font-medium">Invite link expiry</div>
              <div className="text-[12px] text-muted-foreground">Days before a student invite expires</div>
            </div>
            <Input value={defaults.invite_expiry_days} onChange={(event) => setDefaults((current) => ({ ...current, invite_expiry_days: event.target.value }))} className="h-8 w-28" />
          </label>
          <div className="flex items-center justify-between py-4">
            <div>
              <div className="text-[13px] font-medium">Allow universities to write their own milestones</div>
              <div className="text-[12px] text-muted-foreground">Otherwise they can edit and hide the AfterAdmit milestones</div>
            </div>
            <Switch checked={defaults.schools_can_author_milestones} onCheckedChange={(checked) => setDefaults((current) => ({ ...current, schools_can_author_milestones: checked }))} />
          </div>
          <div className="flex justify-end py-4">
            <Button
              size="sm"
              onClick={() => {
                void (async () => {
                  const { error } = await createClient().rpc("save_platform_settings", {
                    payload: {
                      invite_expiry_days: Number(defaults.invite_expiry_days) || 30,
                      lead_counting: defaults.lead_counting,
                      schools_can_author_milestones: defaults.schools_can_author_milestones,
                    },
                  });
                  if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                  else toast.success("Platform defaults saved");
                })();
              }}
            >
              Save defaults
            </Button>
          </div>
        </div>
      </section>

      <FormSheet config={form} onClose={() => setForm(null)} />
    </PageContainer>
  );
}