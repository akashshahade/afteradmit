"use client";

import * as React from "react";
import { Check, ChevronDown } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type AppOption = { value: string; label: string; prefix?: string; flag?: string };

function OptionMark({ option }: { option: AppOption }) {
  if (option.flag) {
    return (
      <img
        src={`https://flagcdn.com/20x15/${option.flag}.png`}
        alt=""
        width={20}
        height={15}
        className="h-[15px] w-5 shrink-0 rounded-[2px] object-cover"
      />
    );
  }
  if (option.prefix) return <span className="w-5 text-center text-[16px] leading-none">{option.prefix}</span>;
  return null;
}

export function AppSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Select",
  searchable = false,
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: AppOption[];
  placeholder?: string;
  searchable?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const selected = options.find((option) => option.value === value);
  const shown = query.trim()
    ? options.filter((option) => option.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          className="flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 text-left text-[13.5px] shadow-xs outline-none focus-visible:border-primary/60 focus-visible:ring-[3px] focus-visible:ring-primary/12"
        >
          <span className={cn("flex min-w-0 items-center gap-2", selected ? "text-foreground" : "text-subtle")}>
            {selected ? <OptionMark option={selected} /> : null}
            <span className="truncate">{selected?.label ?? placeholder}</span>
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="z-[80] w-[var(--radix-popover-trigger-width)] bg-white p-1 shadow-lg">
        {searchable ? (
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="mb-1 h-8 w-full rounded-md bg-muted/60 px-2.5 text-[13px] outline-none placeholder:text-subtle"
          />
        ) : null}
        <div className="max-h-64 overflow-y-auto">
          {shown.length === 0 ? (
            <div className="px-2 py-3 text-center text-[12.5px] text-muted-foreground">No matches</div>
          ) : (
            shown.map((option) => (
              <button
                key={option.value}
                type="button"
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] hover:bg-muted"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
              >
                <OptionMark option={option} />
                <span className="flex-1 truncate">{option.label}</span>
                {option.value === value ? <Check className="size-3.5 text-primary" /> : null}
              </button>
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
