"use client";

import * as React from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { VerifiedMark } from "@/components/student/verified-mark";

const COVERS = [
  "linear-gradient(118deg, #ff4500 0%, #ffb020 36%, #7c3aed 100%)",
  "linear-gradient(122deg, #18181b 0%, #c2410c 46%, #fdba74 100%)",
  "linear-gradient(128deg, #0f766e 0%, #38bdf8 48%, #fde68a 100%)",
  "linear-gradient(116deg, #1e1b4b 0%, #e11d48 54%, #fbbf24 100%)",
  "linear-gradient(124deg, #7c2d12 0%, #ff4500 42%, #f9a8d4 100%)",
];

export function coverFor(seed: string) {
  let hash = 0;
  const value = seed || "afteradmit";
  for (let i = 0; i < value.length; i++) hash = (hash * 33 + value.charCodeAt(i)) >>> 0;
  return COVERS[hash % COVERS.length];
}

export function ProfileCover({
  seed,
  name,
  subtitle,
  photo,
  initials,
  actions,
  verified,
}: {
  seed: string;
  name: string;
  subtitle?: string;
  photo?: string | null;
  initials: string;
  actions?: React.ReactNode;
  verified?: boolean;
}) {
  const cover = coverFor(seed);
  const portrait = (
    <Avatar className="size-[4.75rem] bg-white ring-4 ring-white sm:size-24">
      <AvatarImage src={photo || undefined} alt="" className="object-cover" />
      <AvatarFallback className="bg-ink text-[18px] text-white sm:text-[22px]">{initials}</AvatarFallback>
    </Avatar>
  );

  return (
    <div>
      <div className="relative h-40 overflow-hidden sm:h-44" style={{ background: cover }}>
        <div className="pointer-events-none absolute -left-8 -top-10 size-44 rounded-full bg-white/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 right-6 size-52 rounded-full bg-black/15 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_30%,rgba(255,255,255,0.38),transparent_40%)]" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 sm:hidden">{portrait}</div>
      </div>
      <div className="relative px-5 pb-5 sm:px-6">
        <div className="absolute -top-12 left-6 hidden sm:block">{portrait}</div>
        <div className="flex flex-col items-center gap-3 pt-4 text-center sm:min-h-[4.5rem] sm:flex-row sm:items-end sm:gap-4 sm:pl-[7.25rem] sm:pt-3 sm:text-left">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center justify-center gap-1 sm:justify-start">
              <div className="truncate text-[18px] font-semibold tracking-[-0.02em] text-ink">{name}</div>
              {verified ? <VerifiedMark className="size-4" /> : null}
            </div>
            {subtitle ? <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{subtitle}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 flex-wrap items-center justify-center gap-1.5">{actions}</div> : null}
        </div>
      </div>
    </div>
  );
}
