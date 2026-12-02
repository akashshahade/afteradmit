export function errorText(error: unknown, fallback: string) {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  return fallback;
}

export function batchSaveError(error: unknown) {
  const raw = errorText(error, "Could not save batch");
  const code = error && typeof error === "object" && "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  if (code === "23505" || /already exists|duplicate key/i.test(raw)) {
    return "A batch with this cohort name and program already exists.";
  }
  if (/invalid input syntax for type date/i.test(raw)) {
    return "One of the dates is not a real calendar date. Open each date and pick it again.";
  }
  if (/No university is linked/i.test(raw)) {
    return "This account is not linked to a university, so the batch cannot be saved.";
  }
  if (/Not authenticated/i.test(raw)) {
    return "Your session expired. Sign in again, then save the batch.";
  }
  if (/Not authorized/i.test(raw)) {
    return "This account is not allowed to create batches for this university.";
  }
  if (/Program name is required/i.test(raw)) return "Add a program name before saving the batch.";
  if (raw === "Could not save batch") {
    return "Could not save batch. Cohort name, program, and program start are required.";
  }
  return raw;
}
