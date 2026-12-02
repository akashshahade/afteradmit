"use client";

import * as React from "react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

export function NotificationPrefs({
  items,
}: {
  items: { key: string; title: string; description: string; defaultOn?: boolean }[];
}) {
  const [prefs, setPrefs] = React.useState<Record<string, boolean>>({});
  const [ready, setReady] = React.useState(false);
  const signature = items.map((item) => item.key).join("|");

  React.useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) return;
      const { data } = await supabase.from("profiles").select("notification_prefs").eq("id", userData.user.id).maybeSingle();
      const stored = (data?.notification_prefs ?? {}) as Record<string, boolean>;
      const next: Record<string, boolean> = {};
      for (const item of items) {
        const fallback = item.defaultOn !== false;
        next[item.key] = typeof stored[item.key] === "boolean" ? stored[item.key] : fallback;
      }
      setPrefs(next);
      setReady(true);
    })();
    // signature covers the keys the caller asked to show
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  const toggle = async (key: string, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    try {
      const supabase = createClient();
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error("Sign in first");
      const { data } = await supabase.from("profiles").select("notification_prefs").eq("id", userData.user.id).maybeSingle();
      const current = (data?.notification_prefs ?? {}) as Record<string, unknown>;
      const { error } = await supabase
        .from("profiles")
        .update({ notification_prefs: { ...current, [key]: value }, updated_at: new Date().toISOString() })
        .eq("id", userData.user.id);
      if (error) throw error;
    } catch (err) {
      setPrefs(prefs);
      toast.error(publicError(err, "Could not save"));
    }
  };

  return (
    <div className="divide-y">
      {items.map((item) => (
        <div key={item.key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
          <div>
            <div className="text-[13.5px] font-medium">{item.title}</div>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">{item.description}</p>
          </div>
          <Switch checked={ready && prefs[item.key] === true} disabled={!ready} onCheckedChange={(value) => void toggle(item.key, value)} />
        </div>
      ))}
    </div>
  );
}
