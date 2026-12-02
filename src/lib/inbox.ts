"use client";

import * as React from "react";

import type { ShellNotification } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/client";

function when(iso: string) {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.max(1, Math.round(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

export function useInbox() {
  const [items, setItems] = React.useState<ShellNotification[]>([]);
  const [unreadMessages, setUnreadMessages] = React.useState(0);

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const [{ data: notes }, { data: unread }] = await Promise.all([
      supabase.rpc("list_my_notifications"),
      supabase.rpc("unread_message_count"),
    ]);
    const rows = (notes ?? []) as { id: string; title: string; body: string; created_at: string; read_at: string | null }[];
    setItems(
      rows.length
        ? rows.map((row) => ({
            id: row.id,
            title: row.title,
            body: row.body,
            time: when(row.created_at),
            unread: !row.read_at,
          }))
        : [{ id: "clear", title: "You're all caught up", body: "New messages and replies will show up here.", time: "now", unread: false }],
    );
    setUnreadMessages(Number(unread ?? 0));
  }, []);

  React.useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), 20000);
    return () => window.clearInterval(timer);
  }, [load]);

  return { items, unreadMessages, reload: load };
}
