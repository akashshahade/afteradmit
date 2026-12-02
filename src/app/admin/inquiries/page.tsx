"use client";

import * as React from "react";
import { toast } from "sonner";
import { Archive, Check, Inbox, Mail } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { loadDemoInquiries, setDemoInquiryStatus, type DemoInquiry } from "@/lib/admin-live";
import { publicError } from "@/lib/error-text";

const topics: Record<DemoInquiry["topic"], string> = {
  university: "University demo",
  student: "Student",
  partner: "Partner",
  press: "Press",
};

function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function InquiriesPage() {
  const [rows, setRows] = React.useState<DemoInquiry[]>([]);
  const [filter, setFilter] = React.useState<"open" | "all">("open");
  const [active, setActive] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    void loadDemoInquiries().then((list) => {
      setRows(list);
      setActive((current) => current ?? list.find((row) => row.status === "new")?.id ?? list[0]?.id ?? null);
    });
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const visible = rows.filter((row) => (filter === "all" ? true : row.status !== "archived"));
  const selected = rows.find((row) => row.id === active) ?? visible[0] ?? null;
  const fresh = rows.filter((row) => row.status === "new").length;

  const setStatus = async (row: DemoInquiry, status: DemoInquiry["status"]) => {
    try {
      await setDemoInquiryStatus(row.id, status);
      setRows((current) => current.map((item) => (item.id === row.id ? { ...item, status } : item)));
      toast.success(status === "replied" ? "Marked replied" : status === "archived" ? "Archived" : "Moved back to new");
    } catch (err) {
      toast.error(publicError(err, "Could not update the request"));
    }
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Inbox"
        title="Demo requests"
        description="Messages from the public Let's talk form. Each one is also emailed to info@afteradmit.com."
        actions={
          <div className="flex rounded-full border bg-white p-1 text-[12.5px] font-medium">
            {(["open", "all"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={cn("rounded-full px-3 py-1", filter === key ? "bg-ink text-white" : "text-muted-foreground")}
              >
                {key === "open" ? `Open${fresh ? ` · ${fresh}` : ""}` : "All"}
              </button>
            ))}
          </div>
        }
      />

      {visible.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed py-16 text-center">
          <Inbox className="mx-auto size-6 text-muted-foreground" />
          <div className="mt-2 text-[14px] font-semibold">No requests yet</div>
          <p className="text-[13px] text-muted-foreground">Book a demo submissions will land here.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <ul className="overflow-hidden rounded-2xl border bg-white">
            {visible.map((row) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => setActive(row.id)}
                  className={cn("flex w-full flex-col gap-1 border-b px-4 py-3 text-left last:border-b-0", selected?.id === row.id && "bg-muted/60")}
                >
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[13.5px] font-semibold">{row.name}</span>
                    {row.status === "new" && <span className="size-1.5 rounded-full bg-primary" />}
                  </span>
                  <span className="truncate text-[12.5px] text-muted-foreground">{row.organization}</span>
                  <span className="text-[11.5px] text-subtle">{row.reference ? `${row.reference} · ` : ""}{topics[row.topic]} · {when(row.created_at)}</span>
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <article className="rounded-2xl border bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">{topics[selected.topic]}</div>
                  <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.03em]">{selected.name}</h2>
                  {selected.reference ? <p className="mt-1 font-mono text-[12.5px] text-muted-foreground">{selected.reference}</p> : null}
                  <p className="mt-1 text-[13.5px] text-muted-foreground">{selected.organization}{selected.detail ? ` · ${selected.detail}` : ""}</p>
                </div>
                <Badge variant="outline" className="capitalize">{selected.status}</Badge>
              </div>
              <a href={`mailto:${selected.email}`} className="mt-4 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ink underline-offset-4 hover:underline">
                <Mail className="size-3.5" /> {selected.email}
              </a>
              <p className="mt-5 whitespace-pre-line text-[14.5px] leading-relaxed text-[#27272a]">{selected.message}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Button size="sm" variant="ink" onClick={() => void setStatus(selected, "replied")}>
                  <Check className="size-4" /> Mark replied
                </Button>
                <Button size="sm" variant="outline" onClick={() => void setStatus(selected, "archived")}>
                  <Archive className="size-4" /> Archive
                </Button>
                {selected.status !== "new" && (
                  <Button size="sm" variant="ghost" onClick={() => void setStatus(selected, "new")}>
                    Mark new
                  </Button>
                )}
              </div>
            </article>
          )}
        </div>
      )}
    </PageContainer>
  );
}
