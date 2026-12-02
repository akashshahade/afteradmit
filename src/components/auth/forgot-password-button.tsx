"use client";

import * as React from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";

export function friendlyAuthError(err: unknown, fallback = "Something went wrong") {
  const msg = err instanceof Error ? err.message : "";
  if (!msg || msg.includes("NEXT_PUBLIC_") || msg.includes("SUPABASE")) {
    return "Service temporarily unavailable. Please try again shortly.";
  }
  return msg || fallback;
}

type Portal = "student" | "university" | "partner" | "admin";
type RecoveryKind = "link" | "reset";

function portalHome(portal: Portal) {
  if (portal === "student") return "/student";
  if (portal === "university") return "/university";
  return `/${portal}`;
}

export function SignInAccess({
  email,
  portal,
  password,
  onPasswordChange,
  remember,
  onRememberChange,
  loading,
}: {
  email: string;
  portal: Portal;
  password: string;
  onPasswordChange: (value: string) => void;
  remember: boolean;
  onRememberChange: (value: boolean) => void;
  loading: boolean;
}) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const modeRef = React.useRef<"password" | "recover" | "sent">("password");
  const [mode, setMode] = React.useState<"password" | "recover" | "sent">("password");
  const [show, setShow] = React.useState(false);
  const [sending, setSending] = React.useState<RecoveryKind | null>(null);
  const [sent, setSent] = React.useState<RecoveryKind | null>(null);

  const setAccessMode = (next: "password" | "recover" | "sent") => {
    modeRef.current = next;
    setMode(next);
  };

  React.useEffect(() => {
    const form = rootRef.current?.closest("form");
    if (!form) return;
    const blockSignIn = (event: Event) => {
      if (modeRef.current === "password") return;
      event.preventDefault();
      event.stopPropagation();
    };
    form.addEventListener("submit", blockSignIn, true);
    return () => form.removeEventListener("submit", blockSignIn, true);
  }, []);

  const send = async (kind: RecoveryKind) => {
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error("Enter your email address first");
      return;
    }
    setSending(kind);
    try {
      const supabase = createClient();
      if (kind === "link") {
        const { error } = await supabase.auth.signInWithOtp({
          email: trimmed,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(portalHome(portal))}`,
          },
        });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            `/reset-password?from=${portal}`,
          )}`,
        });
        if (error) throw error;
      }
      setSent(kind);
      setAccessMode("sent");
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not send email"));
    } finally {
      setSending(null);
    }
  };

  const backToSignIn = () => {
    setSent(null);
    setAccessMode("password");
  };

  if (mode !== "password") {
    const address = email.trim();
    return (
      <div ref={rootRef} className="space-y-3">
        {mode === "sent" && sent ? (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-3.5 py-3">
            <svg viewBox="0 0 48 48" className="size-11 shrink-0" aria-hidden>
              <rect x="4" y="10" width="40" height="28" rx="6" fill="#fff1eb" stroke="#ff4500" strokeWidth="1.5" />
              <path d="M8 16l16 11 16-11" fill="none" stroke="#ff4500" strokeWidth="1.5" strokeLinejoin="round" />
              <circle cx="36" cy="32" r="7" fill="#18181b" />
              <path d="M33.2 32.1l1.8 1.8 3.8-4" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div>
              <div className="text-[13px] font-semibold text-ink">Check your inbox</div>
              <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                {sent === "link" ? "Sign-in link sent." : "Reset link sent."} Check spam if it is not there.
              </p>
            </div>
          </div>
        ) : (
          <>
            <p className="text-[12.5px] text-muted-foreground">
              {address ? "We'll email this address." : "Enter your email above first."}
            </p>
            <Button
              type="button"
              variant="ink"
              size="lg"
              className="w-full"
              disabled={!!sending}
              onClick={() => void send("link")}
            >
              {sending === "link" ? "Sending…" : "Email me a sign-in link"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full"
              disabled={!!sending}
              onClick={() => void send("reset")}
            >
              {sending === "reset" ? "Sending…" : "Reset my password"}
            </Button>
          </>
        )}
        <button
          type="button"
          onClick={backToSignIn}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="space-y-3.5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor={`${portal}-password`}>Password</Label>
          <button
            type="button"
            onClick={() => setAccessMode("recover")}
            className="text-[12px] font-medium text-muted-foreground hover:text-primary"
          >
            Forgot password?
          </button>
        </div>
        <div className="relative">
          <Input
            id={`${portal}-password`}
            type={show ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            placeholder="Your password"
            className="h-10 pr-10"
            required
            minLength={6}
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-subtle hover:text-foreground"
            aria-label={show ? "Hide password" : "Show password"}
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </div>
      <label className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => onRememberChange(e.target.checked)}
          className="size-3.5 rounded border"
        />
        Keep me signed in on this device
      </label>
      <Button type="submit" variant="ink" size="lg" className="w-full" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
        {!loading && <ArrowRight className="size-4" />}
      </Button>
    </div>
  );
}
