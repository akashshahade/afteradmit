"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChevronDown, Mail, Send } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { LiveRequests } from "@/components/support/live-requests";
import { milestones } from "@/lib/data";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

type Role = "student" | "admin" | "partner" | "university";
type Faq = { q: string; a: string };

const faqs: Record<Role, Faq[]> = {
  student: [
    { q: "How is my roadmap personalized?", a: "It follows the answers you gave at setup and the dates your university put on your batch. Change the answers in Profile, under Journey answers. Steps you already finished stay finished." },
    { q: "Can my university see my progress?", a: "They see how the class is doing overall. They do not see each milestone, your posts, your messages, or which partners you opened." },
    { q: "What happens when I open a partner?", a: "Their site opens in a new tab. AfterAdmit does not buy anything for you, and your contact details stay here unless you type them on the partner's site." },
    { q: "A milestone does not apply to me.", a: "Open that milestone and mark it not applicable. You can turn it back on later." },
  ],
  admin: [
    { q: "How do I add a university?", a: "Open Universities and add the school. Dates and programs are managed by that university after they are approved." },
    { q: "Do template updates erase student progress?", a: "No. Completed milestones stay completed." },
    { q: "Who can see one student's activity?", a: "University admins see invite and join totals. Individual roadmaps stay with the student." },
  ],
  partner: [
    { q: "Why is a listing in review?", a: "New listings are checked before students can see them." },
    { q: "Can I see who clicked?", a: "No. A click is recorded without the student's name." },
  ],
  university: [
    { q: "How do I invite students?", a: "Open Invite students, add the class, and share each personal link." },
    { q: "Can I see one student's roadmap?", a: "You see who was invited and who joined. The checklist itself stays with the student." },
    { q: "Where do program names come from?", a: "You add them on Batches. Students choose from that list when they join." },
  ],
};

const supportEmail = "info@afteradmit.com";

function FaqItem({ faq }: { faq: Faq }) {
  const [open, setOpen] = React.useState(false);
  return (
    <li className="border-b last:border-0">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex w-full items-center gap-3 py-3 text-left text-[13.5px] font-medium">
        <span className="flex-1">{faq.q}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <p className="pb-3 pr-8 text-[13px] leading-relaxed text-muted-foreground">{faq.a}</p>}
    </li>
  );
}

export function HelpCenter({ role }: { role: Role }) {
  const [query, setQuery] = React.useState("");
  const [topic, setTopic] = React.useState("Idea or suggestion");
  const [message, setMessage] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const list = faqs[role].filter((item) => `${item.q} ${item.a}`.toLowerCase().includes(query.trim().toLowerCase()));
  const contacts = role === "student" ? Array.from(new Map(milestones.map((item) => [item.contact.name, item.contact])).values()).slice(0, 4) : [];

  const send = async () => {
    const body = message.trim();
    if (body.length < 5) return;
    setSending(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("create_my_request", {
        p_subject: topic,
        p_body: body,
      });
      if (error) throw error;
      setMessage("");
      toast.success("Message sent", { description: "It is listed with your requests." });
    } catch (err) {
      toast.error(publicError(err, "Could not send"));
    } finally {
      setSending(false);
    }
  };

  return (
    <PageContainer className="max-w-[760px]">
      <PageHeader eyebrow="Help" title="Help & support" description="Answers, your requests, and a way to write to AfterAdmit." />

      <div className="relative mt-6">
        <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search help" className="h-10" />
      </div>

      <section className="mt-8">
        <h2 className="text-[13px] font-semibold">Your requests</h2>
        <div className="mt-3 rounded-2xl border bg-white px-5 py-4">
          <LiveRequests />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-[13px] font-semibold">Contact</h2>
        <a href={`mailto:${supportEmail}`} className="mt-3 flex items-center gap-3 rounded-2xl border bg-white px-4 py-3 hover:bg-muted/40">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary">
            <Mail className="size-4" />
          </span>
          <span>
            <span className="block text-[13.5px] font-medium">Email {supportEmail}</span>
            <span className="block text-[12.5px] text-muted-foreground">Mon–Fri, 8am–8pm PT. This opens your email app.</span>
          </span>
        </a>
      </section>

      <section className="mt-8">
        <h2 className="text-[13px] font-semibold">Frequently asked</h2>
        <ul className="mt-3 rounded-2xl border bg-white px-4">
          {list.length ? list.map((item) => <FaqItem key={item.q} faq={item} />) : <li className="py-6 text-center text-[13px] text-muted-foreground">No answers for that search.</li>}
        </ul>
      </section>

      {contacts.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold">School contacts</h2>
          <ul className="mt-3 divide-y rounded-2xl border bg-white">
            {contacts.map((contact) => (
              <li key={contact.name} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13.5px] font-medium">{contact.name}</div>
                  <div className="truncate text-[12px] text-muted-foreground">{contact.role}</div>
                </div>
                <Button asChild variant="outline" size="xs">
                  <a href={`mailto:${contact.email}`}>Email</a>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="help-feedback" className="mt-8">
        <h2 className="text-[13px] font-semibold">Write to AfterAdmit</h2>
        <div className="mt-3 space-y-3 rounded-2xl border bg-white p-4">
          <Select value={topic} onValueChange={setTopic}>
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Idea or suggestion">Idea or suggestion</SelectItem>
              <SelectItem value="Something is not working">Something is not working</SelectItem>
              <SelectItem value="Wrong or outdated information">Wrong or outdated information</SelectItem>
              <SelectItem value="Something else">Something else</SelectItem>
            </SelectContent>
          </Select>
          <Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="What do you need?" className="min-h-24" />
          <div className="flex justify-end">
            <Button size="sm" variant="ink" disabled={sending || message.trim().length < 5} onClick={() => void send()}>
              <Send className="size-3.5" /> {sending ? "Sending…" : "Send"}
            </Button>
          </div>
        </div>
      </section>
    </PageContainer>
  );
}
