"use client";

import * as React from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const WELCOME_MS = 2 * 24 * 60 * 60 * 1000;

export function useWelcomeBanner(storageKey: string, options?: { always?: boolean }) {
  const always = options?.always ?? false;
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (always) {
      setOpen(true);
      return;
    }
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) {
        localStorage.setItem(storageKey, JSON.stringify({ firstSeen: Date.now() }));
        setOpen(true);
        return;
      }
      const saved = JSON.parse(raw) as { firstSeen?: number; dismissed?: boolean };
      if (saved.dismissed) return;
      if (!saved.firstSeen || Date.now() - saved.firstSeen < WELCOME_MS) setOpen(true);
    } catch {
      setOpen(false);
    }
  }, [always, storageKey]);

  const close = React.useCallback(() => {
    if (!always) {
      try {
        const raw = localStorage.getItem(storageKey);
        const saved = raw ? (JSON.parse(raw) as { firstSeen?: number }) : {};
        localStorage.setItem(
          storageKey,
          JSON.stringify({ firstSeen: saved.firstSeen ?? Date.now(), dismissed: true }),
        );
      } catch {
        /* private mode */
      }
    }
    setOpen(false);
  }, [always, storageKey]);

  return { open, close };
}

export function WelcomeBanner({
  eyebrow,
  title,
  lines,
  action,
  onClose,
  image,
  imageAlt,
}: {
  eyebrow: string;
  title: string;
  lines: string[];
  action?: React.ReactNode;
  onClose: () => void;
  image: string;
  imageAlt: string;
}) {
  return (
    <Card className="relative mt-6 overflow-hidden border-[#ececee] bg-white">
      <div className="pointer-events-none absolute inset-0 hidden sm:block" aria-hidden>
        <img src={image} alt="" className="absolute inset-y-0 right-0 h-full w-[78%] object-cover object-[center_42%]" />
        <div className="absolute inset-0 bg-gradient-to-r from-white from-[8%] via-white/90 via-[34%] to-white/10" />
      </div>
      <CardContent className="relative p-5 sm:p-6 sm:pr-16">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 z-10 flex size-7 items-center justify-center rounded-full bg-white/95 text-muted-foreground shadow-sm ring-1 ring-black/5 hover:text-foreground"
          aria-label="Dismiss welcome"
        >
          <X className="size-4" />
        </button>
        <div className="max-w-[560px]">
          <div className="text-[12px] font-semibold uppercase tracking-[0.08em] text-primary">{eyebrow}</div>
          <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.03em]">{title}</h2>
          <ol className="mt-3 space-y-1.5 text-[13.5px] text-muted-foreground">
            {lines.map((line, index) => (
              <li key={line}>
                {index + 1}. {line}
              </li>
            ))}
          </ol>
          {action ? <div className="mt-4 flex flex-wrap gap-2">{action}</div> : null}
        </div>
        <span className="sr-only">{imageAlt}</span>
      </CardContent>
    </Card>
  );
}

export function DismissButton({ onClick }: { onClick: () => void }) {
  return (
    <Button size="sm" variant="outline" onClick={onClick}>
      Got it
    </Button>
  );
}
