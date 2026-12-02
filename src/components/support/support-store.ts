"use client";

import * as React from "react";

export type TicketStatus = "Open" | "Pending" | "Resolved";
export type TicketPriority = "Low" | "Normal" | "High" | "Urgent";
export type TicketOwner = "student" | "partner" | "admin";

export type Message = { from: "requester" | "agent"; name: string; body: string; time: string };

export type Ticket = {
  id: string;
  subject: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  requester: { name: string; email: string; initials: string; color: string; org: string; kind: "Student" | "Partner" | "University" };
  owner?: TicketOwner;
  assignee: string;
  updated: string;
  messages: Message[];
};

export const categories = ["Roadmap & milestones", "Account & billing", "Community", "Marketplace & partners", "Technical issue", "Something else"];

const sayali = { name: "Sayali Dhale", email: "sayali.dhale@afteradmit.com", initials: "SD", color: "#FF4500", org: "UCLA Anderson", kind: "Student" as const };

let tickets: Ticket[] = [];

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const snapshot = () => tickets;

export function useTickets() {
  return React.useSyncExternalStore(subscribe, snapshot, snapshot);
}

let next = 1053;

export function createTicket(input: { subject: string; category: string; body: string; owner: TicketOwner }) {
  const requester =
    input.owner === "partner"
      ? { name: "Northbridge Student Loans", email: "partners@northbridge.com", initials: "NB", color: "#1D4ED8", org: "Northbridge", kind: "Partner" as const }
      : input.owner === "admin"
        ? { name: "AfterAdmit Admin", email: "info@afteradmit.com", initials: "AA", color: "#18181B", org: "AfterAdmit", kind: "University" as const }
        : sayali;
  const ticket: Ticket = {
    id: `AA-${next++}`,
    subject: input.subject,
    category: input.category,
    status: "Open",
    priority: "Normal",
    requester,
    owner: input.owner,
    assignee: "Unassigned",
    updated: "Just now",
    messages: [{ from: "requester", name: requester.name, body: input.body, time: "Just now" }],
  };
  tickets = [ticket, ...tickets];
  emit();
  return ticket;
}

export function updateTicket(id: string, patch: Partial<Pick<Ticket, "status" | "priority" | "assignee">>) {
  tickets = tickets.map((t) => (t.id === id ? { ...t, ...patch, updated: "Just now" } : t));
  emit();
}

export function replyAsRequester(id: string, body: string) {
  tickets = tickets.map((t) =>
    t.id === id ? { ...t, status: "Open", updated: "Just now", messages: [...t.messages, { from: "requester", name: t.requester.name, body, time: "Just now" }] } : t,
  );
  emit();
}

export function replyToTicket(id: string, body: string, resolve = false) {
  tickets = tickets.map((t) =>
    t.id === id
      ? { ...t, status: resolve ? "Resolved" : "Pending", updated: "Just now", messages: [...t.messages, { from: "agent", name: "You", body, time: "Just now" }] }
      : t,
  );
  emit();
}
