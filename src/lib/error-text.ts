function rawErrorText(error: unknown) {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  return "";
}

const INTERNAL_ERROR =
  /database error|querying schema|schema cache|postgres|pgrst|syntax error|violates |duplicate key|null value in column|permission denied|jwt|json web token|\bat \S+\(|relation "|column "|does not exist|next_public_|supabase_|invalid input syntax|password authentication failed|row-level security|row level security|could not choose the best candidate|operator does not exist|infinite recursion|unexpected token|typeerror:|referenceerror:|failed to fetch|networkerror|network request failed|load failed/i;

export function isInternalError(message: string) {
  return INTERNAL_ERROR.test(message);
}

export function publicError(error: unknown, fallback = "Something went wrong. Please try again.") {
  const raw = rawErrorText(error);
  if (!raw || isInternalError(raw)) return fallback;
  return raw;
}

export function errorText(error: unknown, fallback: string) {
  return publicError(error, fallback);
}

export function batchSaveError(error: unknown) {
  const raw = rawErrorText(error) || "Could not save batch";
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
  return publicError(raw, "Could not save batch. Please try again.");
}
