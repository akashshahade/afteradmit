"use client";

import * as React from "react";
import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

export async function startProviderAuth(provider: "google" | "linkedin_oidc", redirectTo: string, mode: "sign-in" | "link" = "sign-in") {
  const supabase = createClient();
  const options = { redirectTo, skipBrowserRedirect: true as const };
  const { data, error } =
    mode === "link"
      ? await supabase.auth.linkIdentity({ provider, options })
      : await supabase.auth.signInWithOAuth({ provider, options });
  if (error) throw error;
  if (!data?.url) throw new Error("Could not start sign-in");

  let blocked: string | null = null;
  try {
    const probe = await fetch(data.url, { redirect: "manual" });
    if (probe.status >= 400) {
      const body = (await probe.json().catch(() => null)) as { msg?: string } | null;
      const label = provider === "google" ? "Google" : "LinkedIn";
      blocked = body?.msg?.includes("not enabled")
        ? `${label} sign-in is not turned on for this workspace yet.`
        : body?.msg || "Could not start sign-in";
    }
  } catch {
    blocked = null;
  }
  if (blocked) throw new Error(blocked);
  window.location.assign(data.url);
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7C21.6 18.8 23 15.8 23 12.3z" />
      <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.2-6.9-5.1H1.3v3c2 4 6 6.7 10.7 6.7z" />
      <path fill="#FBBC05" d="M5.1 14.3A7.2 7.2 0 0 1 4.7 12c0-.8.1-1.6.4-2.3V6.7H1.3A12 12 0 0 0 0 12c0 1.9.5 3.8 1.3 5.3l3.8-3z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.7 1.3 6.7l3.8 3C6.1 7 8.8 4.8 12 4.8z" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <rect width="24" height="24" rx="4" fill="#0A66C2" />
      <path fill="#fff" d="M6.7 9.6H4.4V19h2.3V9.6zM5.5 8.5a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM19.6 19h-2.3v-4.6c0-1.1 0-2.5-1.5-2.5s-1.8 1.2-1.8 2.4V19h-2.3V9.6h2.2v1.3h.1c.3-.6 1.1-1.3 2.3-1.3 2.4 0 2.9 1.6 2.9 3.7V19z" />
    </svg>
  );
}

/** Held until Google and LinkedIn are switched on in Supabase. The sign-in pipeline stays in startProviderAuth. */
export const OAUTH_SIGN_IN_ENABLED = false;

export function OAuthButtons({ nextPath }: { nextPath: string }) {
  const [busy, setBusy] = React.useState<string | null>(null);

  const start = async (provider: "google" | "linkedin_oidc") => {
    setBusy(provider);
    try {
      await startProviderAuth(provider, `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`);
    } catch (err) {
      toast.error(publicError(err, "Could not start sign-in"));
      setBusy(null);
    }
  };

  if (!OAUTH_SIGN_IN_ENABLED) return null;

  return (
    <div className="mt-4 grid grid-cols-2 gap-2">
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void start("google")}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-white text-[13px] font-medium hover:bg-[#fafafa] disabled:opacity-60"
      >
        <GoogleIcon /> {busy === "google" ? "Opening…" : "Google"}
      </button>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void start("linkedin_oidc")}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-white text-[13px] font-medium hover:bg-[#fafafa] disabled:opacity-60"
      >
        <LinkedInIcon /> {busy === "linkedin_oidc" ? "Opening…" : "LinkedIn"}
      </button>
    </div>
  );
}
