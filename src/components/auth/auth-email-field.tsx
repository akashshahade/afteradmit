"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function emailProblem(value: string) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  if (!email.includes("@")) return `Include an @ in the email address. “${email}” is missing one.`;
  const [local, domain, extra] = email.split("@");
  if (extra !== undefined || !local || !domain || !domain.includes(".") || domain.startsWith(".") || domain.endsWith(".")) {
    return "Enter a full email address, like name@university.edu.";
  }
  return null;
}

export function AuthEmailField({
  id = "email",
  label,
  value,
  onChange,
  error,
  placeholder,
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  placeholder: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="text"
        inputMode="email"
        autoComplete="email"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        className={cn("h-10", error && "border-primary ring-2 ring-primary/15")}
      />
      {error ? (
        <p role="alert" className="rounded-lg border border-[#ffd7cc] bg-primary-soft px-3 py-2 text-[12.5px] leading-snug text-primary">
          {error}
        </p>
      ) : null}
    </div>
  );
}
