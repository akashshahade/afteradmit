"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function toIso(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: startOffset }, () => null);
  for (let day = 1; day <= days; day++) cells.push(new Date(year, month, day));
  while (cells.length < 42) cells.push(null);
  return cells;
}

export function DateField({
  id,
  value,
  onChange,
  placeholder = "Select a date",
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const selected = parseIso(value);
  const [open, setOpen] = React.useState(false);
  const [cursor, setCursor] = React.useState(() => selected ?? new Date());
  const [view, setView] = React.useState<"days" | "months" | "years">("days");

  React.useEffect(() => {
    if (selected) setCursor(selected);
  }, [value]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const cells = monthGrid(year, month);
  const yearStart = year - (year % 12);
  const years = Array.from({ length: 12 }, (_, index) => yearStart + index);
  const label = selected
    ? selected.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : placeholder;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setView("days");
      }}
    >
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          className={cn("h-10 w-full justify-start font-normal", !selected && "text-muted-foreground")}
        >
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[280px] p-3">
        <div className="mb-2 flex items-center justify-between">
          <button
            type="button"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => {
              if (view === "years") setCursor(new Date(year - 12, month, 1));
              else if (view === "months") setCursor(new Date(year - 1, month, 1));
              else setCursor(new Date(year, month - 1, 1));
            }}
            aria-label={view === "days" ? "Previous month" : "Previous years"}
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1 text-[13px] font-semibold">
            <button
              type="button"
              className="rounded-md px-1.5 py-0.5 hover:bg-muted"
              onClick={() => setView(view === "months" ? "days" : "months")}
            >
              {MONTHS[month]}
            </button>
            <button
              type="button"
              className="rounded-md px-1.5 py-0.5 hover:bg-muted"
              onClick={() => setView(view === "years" ? "days" : "years")}
            >
              {view === "years" ? `${yearStart} – ${yearStart + 11}` : year}
            </button>
          </div>
          <button
            type="button"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            onClick={() => {
              if (view === "years") setCursor(new Date(year + 12, month, 1));
              else if (view === "months") setCursor(new Date(year + 1, month, 1));
              else setCursor(new Date(year, month + 1, 1));
            }}
            aria-label={view === "days" ? "Next month" : "Next years"}
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {view === "months" && (
          <div className="grid h-[248px] grid-cols-3 content-center gap-1">
            {MONTHS.map((name, index) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  setCursor(new Date(year, index, 1));
                  setView("days");
                }}
                className={cn(
                  "h-9 rounded-md text-[13px] hover:bg-muted",
                  index === month && "bg-ink font-semibold text-white hover:bg-ink",
                )}
              >
                {name}
              </button>
            ))}
          </div>
        )}

        {view === "years" && (
          <div className="grid h-[248px] grid-cols-3 content-center gap-1">
            {years.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => {
                  setCursor(new Date(item, month, 1));
                  setView("months");
                }}
                className={cn(
                  "h-9 rounded-md text-[13px] hover:bg-muted",
                  item === year && "bg-ink font-semibold text-white hover:bg-ink",
                )}
              >
                {item}
              </button>
            ))}
          </div>
        )}

        {view === "days" && (
          <div className="h-[248px]">
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted-foreground">
              {WEEKDAYS.map((day) => (
                <div key={day} className="py-1">
                  {day}
                </div>
              ))}
            </div>
            <div className="mt-1 grid grid-cols-7 gap-1">
              {cells.map((date, index) => {
                if (!date) return <div key={`empty-${index}`} className="h-8" />;
                const iso = toIso(date);
                const active = iso === value;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    className={cn(
                      "h-8 rounded-md text-[12.5px] hover:bg-muted",
                      active && "bg-ink font-semibold text-white hover:bg-ink",
                    )}
                  >
                    {date.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-2 flex justify-between border-t pt-2">
          <button type="button" className="text-[12px] text-muted-foreground hover:text-foreground" onClick={() => onChange("")}>
            Clear
          </button>
          <button
            type="button"
            className="text-[12px] font-medium text-primary"
            onClick={() => {
              const today = new Date();
              onChange(toIso(today));
              setCursor(today);
              setOpen(false);
            }}
          >
            Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
