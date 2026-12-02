"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

type Row = { id: string; subject: string; body: string; status: string; created_at: string };

export function LiveRequests() {
  const [rows, setRows] = React.useState<Row[]>([]);
  const [open, setOpen] = React.useState(false);
  const [sending, setSending] = React.useState(false);

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.rpc("list_my_requests");
    if (error) return;
    setRows((data as Row[]) ?? []);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button size="sm" variant="ink" onClick={() => setOpen((value) => !value)}>
          {open ? "Close" : "New request"}
        </Button>
      </div>
      {open && (
        <form
          className="mb-4 space-y-3 rounded-xl border p-4"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void (async () => {
              setSending(true);
              try {
                const supabase = createClient();
                const { error } = await supabase.rpc("create_my_request", {
                  p_subject: String(data.get("subject") ?? ""),
                  p_body: String(data.get("body") ?? ""),
                });
                if (error) throw error;
                setOpen(false);
                toast.success("Request sent");
                await load();
              } catch (err) {
                toast.error(publicError(err, "Could not send"));
              } finally {
                setSending(false);
              }
            })();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="live-subject">Subject</Label>
            <Input id="live-subject" name="subject" required maxLength={140} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="live-body">Details</Label>
            <Textarea id="live-body" name="body" required rows={4} maxLength={4000} />
          </div>
          <Button type="submit" size="sm" variant="ink" disabled={sending}>
            {sending ? "Sending…" : "Send request"}
          </Button>
        </form>
      )}
      {rows.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-muted-foreground">No requests yet.</p>
      ) : (
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.id} className="py-3">
              <div className="flex items-baseline justify-between gap-3">
                <div className="text-[13.5px] font-medium">{row.subject}</div>
                <span className="shrink-0 text-[11.5px] capitalize text-muted-foreground">{row.status}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[12.5px] text-muted-foreground">{row.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
