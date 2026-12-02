"use client";

import * as React from "react";
import { Check } from "lucide-react";

import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Lookup = {
  normalized: string;
  available: boolean;
  reason: string | null;
  suggestions: string[];
};

export function HandleField({
  id = "username",
  value,
  onChange,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [lookup, setLookup] = React.useState<Lookup | null>(null);

  React.useEffect(() => {
    const trimmed = value.trim();
    if (trimmed.length < 3) {
      setLookup(null);
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("lookup_handle", { p_handle: trimmed });
        if (error || !data) return;
        const row = data as Lookup;
        setLookup({
          normalized: row.normalized,
          available: Boolean(row.available),
          reason: row.reason,
          suggestions: Array.isArray(row.suggestions) ? row.suggestions : [],
        });
      })();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    <div>
      <div className="flex items-center rounded-lg border shadow-xs focus-within:border-primary/60 focus-within:ring-[3px] focus-within:ring-primary/12">
        <span className="pl-3 text-[13.5px] text-subtle">@</span>
        <input
          id={id}
          value={value}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => onChange(event.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ""))}
          className="h-9 flex-1 bg-transparent pr-3 text-[13.5px] outline-none"
          placeholder="akash"
        />
      </div>
      {value.trim().length > 0 && value.trim().length < 3 && (
        <p className="mt-1.5 text-[12px] text-muted-foreground">Use at least 3 letters or numbers.</p>
      )}
      {lookup && value.trim().length >= 3 && (
        <div className="mt-1.5">
          <p className={cn("text-[12px]", lookup.available ? "text-success" : "text-destructive")}>
            {lookup.available ? `@${lookup.normalized} is available` : lookup.reason || "That username is taken"}
          </p>
          {!lookup.available && lookup.suggestions.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {lookup.suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => onChange(name)}
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[12px] hover:bg-muted"
                >
                  <Check className="size-3 text-success" /> @{name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
