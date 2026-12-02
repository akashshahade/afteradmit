export function requestReference(row: { application_details?: { reference?: string | null } | null } | null | undefined) {
  const value = row?.application_details?.reference?.trim();
  return value || null;
}

export function RequestNumber({ value }: { value?: string | null }) {
  if (!value) return null;
  return (
    <div className="rounded-xl border bg-white px-3.5 py-3">
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">ARN</div>
      <div className="mt-1 font-mono text-[16px] font-semibold tracking-[0.04em] text-ink">{value}</div>
      <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
        Keep this number. AfterAdmit uses the same ARN to track your request.
      </p>
    </div>
  );
}
