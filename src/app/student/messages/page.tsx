"use client";

import * as React from "react";
import { toast } from "sonner";
import { Search, Send, Ellipsis, PenSquare, ArrowLeft, UserPlus } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { UserAvatar } from "@/components/community/post-card";
import { VerifiedMark } from "@/components/student/verified-mark";
import { useStudent } from "@/components/student/store";
import { createClient } from "@/lib/supabase/client";
import {
  classmateToMember,
  listClassmates,
  loadConversations,
  markConversationRead,
  sendDirectMessage,
  startConversation,
  type Classmate,
  type LiveConversation,
} from "@/lib/messages-live";
import { publicError } from "@/lib/error-text";

export default function MessagesPage() {
  const { profile } = useStudent();
  const [convos, setConvos] = React.useState<LiveConversation[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const [q, setQ] = React.useState("");
  const [mobileChat, setMobileChat] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [classmates, setClassmates] = React.useState<Classmate[]>([]);
  const endRef = React.useRef<HTMLDivElement>(null);
  const me = profile?.id;

  const refresh = React.useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const list = await loadConversations(user.id);
      setConvos(list);
      setActiveId((cur) => cur ?? list[0]?.id ?? null);
    } catch {
      setConvos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const active = convos.find((c) => c.id === activeId) ?? null;
  const other = active ? classmateToMember(active.other) : null;

  React.useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [activeId, active?.messages.length]);

  const send = async () => {
    if (!draft.trim() || !activeId) return;
    const body = draft.trim();
    setDraft("");
    try {
      const msg = await sendDirectMessage(activeId, body);
      setConvos((cs) =>
        cs.map((c) =>
          c.id === activeId
            ? { ...c, last: body, time: "now", messages: [...c.messages, msg] }
            : c,
        ),
      );
    } catch (e) {
      toast.error(publicError(e, "Could not send"));
      setDraft(body);
    }
  };

  const openPicker = async () => {
    setPickerOpen(true);
    try {
      setClassmates(await listClassmates());
    } catch {
      setClassmates([]);
    }
  };

  const startWith = async (c: Classmate) => {
    try {
      const id = await startConversation(c.id);
      setPickerOpen(false);
      await refresh();
      setActiveId(id);
      setMobileChat(true);
    } catch (e) {
      toast.error(publicError(e, "Could not start chat"));
    }
  };

  const filtered = convos.filter((c) =>
    classmateToMember(c.other).name.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="flex h-[calc(100dvh-56px-64px-env(safe-area-inset-bottom))] lg:h-[calc(100dvh-56px)]">
      <div className={cn("flex w-full shrink-0 flex-col border-r bg-white md:max-w-[340px]", mobileChat && "max-md:hidden")}>
        <div className="flex items-center justify-between px-4 pb-3 pt-5">
          <h1 className="text-[18px] font-semibold tracking-tight">Messages</h1>
          <Button variant="ghost" size="icon-sm" aria-label="New message" onClick={() => void openPicker()}>
            <PenSquare className="size-4" />
          </Button>
        </div>
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search classmates" className="h-8 pl-8 text-[13px]" />
          </div>
        </div>
        <ul className="flex-1 overflow-y-auto px-2">
          {loading && <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">Loading…</li>}
          {!loading && filtered.length === 0 && (
            <li className="px-3 py-10 text-center">
              <div className="text-[13.5px] font-medium">No conversations yet</div>
              <p className="mt-1 text-[12.5px] text-muted-foreground">Message a classmate about housing, visas, or meetup plans.</p>
              <Button className="mt-4 rounded-full" size="sm" onClick={() => void openPicker()}>
                <UserPlus className="size-4" /> New message
              </Button>
            </li>
          )}
          {filtered.map((c) => {
            const m = classmateToMember(c.other);
            const on = c.id === activeId;
            return (
              <li key={c.id}>
                <button
                  onClick={() => {
                    setActiveId(c.id);
                    setMobileChat(true);
                    setConvos((cs) => cs.map((x) => (x.id === c.id ? { ...x, unread: 0 } : x)));
                    void markConversationRead(c.id);
                  }}
                  className={cn("flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors", on ? "bg-muted" : "hover:bg-[#fafafa]")}
                >
                  <UserAvatar member={m} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className={cn("flex min-w-0 items-center gap-1 text-[13.5px]", c.unread ? "font-semibold" : "font-medium")}>
                        <span className="truncate">{m.name}</span>
                        {m.verified ? <VerifiedMark /> : null}
                      </span>
                      <span className="shrink-0 text-[11px] text-subtle">{c.time}</span>
                    </div>
                    <span className={cn("truncate text-[12.5px]", c.unread ? "font-medium text-foreground" : "text-muted-foreground")}>{c.last}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className={cn("flex min-w-0 flex-1 flex-col bg-white", !mobileChat && "max-md:hidden")}>
        {!active || !other ? (
          <div className="grid flex-1 place-items-center px-6 text-center">
            <div>
              <div className="text-[15px] font-semibold">Your inbox</div>
              <p className="mt-1 max-w-sm text-[13px] text-muted-foreground">Pick a conversation or start a new one with someone in your class.</p>
              <Button className="mt-4 rounded-full" onClick={() => void openPicker()}>
                <PenSquare className="size-4" /> New message
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex h-16 shrink-0 items-center gap-2 border-b px-3 sm:gap-3 sm:px-5">
              <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setMobileChat(false)} aria-label="Back to conversations">
                <ArrowLeft className="size-4" />
              </Button>
              <UserAvatar member={other} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1 text-[14px] font-semibold">{other.name}{other.verified ? <VerifiedMark /> : null}</div>
                <div className="text-[12px] text-muted-foreground">
                  {other.program}
                  {other.from ? ` · ${other.from}` : ""}
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="More">
                    <Ellipsis className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={() => {
                      void (async () => {
                        const supabase = createClient();
                        const { error } = await supabase.rpc("create_my_request", {
                          p_subject: `Report a conversation with ${other.name}`,
                          p_body: `Please review my messages with ${other.name}.`,
                        });
                        if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                        else toast.success("Report sent", { description: "It is in Support requests." });
                      })();
                    }}
                  >
                    Report
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-6">
              {active.messages.length === 0 && (
                <div className="rounded-xl border border-dashed px-4 py-8 text-center text-[13px] text-muted-foreground">
                  Say hi — share housing tips, ask about visas, or plan a meetup.
                </div>
              )}
              {active.messages.map((msg) => {
                const mine = msg.sender_id === me;
                return (
                  <div key={msg.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                    <div
                      className={cn(
                        "max-w-[80%] rounded-2xl px-3.5 py-2 text-[13.5px] leading-relaxed",
                        mine ? "bg-ink text-white" : "bg-muted text-foreground",
                      )}
                    >
                      {msg.body}
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <div className="shrink-0 border-t p-3 sm:p-4">
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <Input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${other.name.split(" ")[0]}…`}
                  className="min-h-10 flex-1"
                />
                <Button type="submit" size="icon" disabled={!draft.trim()} aria-label="Send">
                  <Send className="size-4" />
                </Button>
              </form>
            </div>
          </>
        )}
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>New message</DialogTitle>
            <DialogDescription>Start a chat with someone in your admitted class.</DialogDescription>
          </DialogHeader>
          <svg viewBox="0 0 280 88" className="h-[72px] w-full" aria-hidden>
            <g fill="none" stroke="#18181b" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <rect x="28" y="18" width="92" height="48" rx="14" />
              <path d="M48 66 L42 78 L62 66" />
              <circle cx="58" cy="42" r="2" fill="#18181b" stroke="none" />
              <circle cx="74" cy="42" r="2" fill="#18181b" stroke="none" />
              <circle cx="90" cy="42" r="2" fill="#ff4500" stroke="none" />
              <rect x="150" y="22" width="100" height="46" rx="14" />
              <path d="M214 68 L232 78 L220 68" />
              <path d="M168 40 H220 M168 50 H204" />
            </g>
          </svg>
          <ul className="max-h-[320px] space-y-1 overflow-y-auto">
            {classmates.length === 0 && (
              <li className="px-2 py-6 text-center text-[13.5px] leading-relaxed text-muted-foreground">
                No other classmates have joined yet. When they accept their invite, they show up here.
              </li>
            )}
            {classmates.map((c) => {
              const m = classmateToMember(c);
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void startWith(c)}
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-muted"
                  >
                    <UserAvatar member={m} size={36} />
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-medium">{m.name}</div>
                      <div className="truncate text-[12px] text-muted-foreground">
                        {m.program}
                        {m.from ? ` · ${m.from}` : ""}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </div>
  );
}
