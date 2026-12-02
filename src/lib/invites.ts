export type InviteRecord = {
  token: string;
  email: string;
  first_name: string;
  last_name: string;
  school_name: string;
  school_short: string;
  program: string;
  intake: string;
  program_start: string | null;
  status: string;
  expires_at: string;
};

export function inviteLinkPath(token: string) {
  return `/invite?token=${encodeURIComponent(token)}`;
}

/** Accept a pasted code (ABCD-EFGH) or a full invite link. */
export function normalizeInviteKey(raw: string) {
  const text = raw.trim();
  if (!text) return "";
  try {
    const url = new URL(text);
    const token = url.searchParams.get("token")?.trim();
    if (token) return token;
  } catch {
    const match = text.match(/[?&]token=([^&\s]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  }
  return text.replace(/\s+/g, "").toUpperCase();
}

export function daysUntil(iso: string) {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { first_name: "", last_name: "" };
  if (parts.length === 1) return { first_name: parts[0], last_name: "" };
  return { first_name: parts[0], last_name: parts.slice(1).join(" ") };
}
