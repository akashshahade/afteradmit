"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight, CalendarDays, Check, Clock, Eye, EyeOff, MailCheck, ShieldCheck } from "lucide-react";

import { HandleField } from "@/components/account/handle-field";
import { Logo, LogoLoader } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { createClient } from "@/lib/supabase/client";
import { daysUntil, normalizeInviteKey, type InviteRecord } from "@/lib/invites";
import { isPasswordStrong, PASSWORD_RULES, passwordChecks, passwordScore } from "@/lib/password";
import { cn } from "@/lib/utils";
import { publicError } from "@/lib/error-text";

function InviteCodeEntry({ initial, problem }: { initial: string; problem: string | null }) {
  const router = useRouter();
  const [value, setValue] = React.useState(initial.length <= 12 ? initial : "");
  const [localError, setLocalError] = React.useState<string | null>(null);
  const message = localError || problem;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const key = normalizeInviteKey(value);
    if (key.length < 4) {
      setLocalError("Paste the invite code from your email, or the full invite link.");
      return;
    }
    setLocalError(null);
    router.replace(`/invite?token=${encodeURIComponent(key)}`);
  };

  return (
    <div className="min-h-screen bg-white">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
          <Logo size="sm" />
        </Link>
        <Link href="/login" className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
          Already have an account? <span className="text-foreground">Sign in</span>
        </Link>
      </header>
      <div className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Create your account</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Your university emails you a personal invite. Paste the invite code from that message, or paste the whole link.
        </p>
        <form className="mt-8 space-y-3" onSubmit={submit}>
          <div className="space-y-1.5">
            <Label htmlFor="invite-code">Invite code</Label>
            <Input
              id="invite-code"
              value={value}
              autoFocus
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              placeholder="ABCD-EFGH"
              className="h-11 font-mono tracking-wide"
              onChange={(event) => {
                setValue(event.target.value);
                if (localError) setLocalError(null);
              }}
            />
          </div>
          {message ? <p className="text-[13px] leading-relaxed text-primary">{message}</p> : null}
          <Button type="submit" variant="ink" className="h-11 w-full">
            Continue <ArrowRight className="size-4" />
          </Button>
        </form>
        <p className="mt-6 text-[13px] leading-relaxed text-muted-foreground">
          The code is in the congratulations email from your school. The button in that email still opens your account directly.
        </p>
        <p className="mt-3 text-[13px]">
          <Link href="/join" className="font-medium text-foreground hover:text-primary">
            My university isn&apos;t listed
          </Link>
        </p>
      </div>
    </div>
  );
}

function InviteBody() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";

  const [invite, setInvite] = React.useState<InviteRecord | null>(null);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [loadingInvite, setLoadingInvite] = React.useState(Boolean(token));

  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [handle, setHandle] = React.useState("");
  const [terms, setTerms] = React.useState(true);
  const [privacy, setPrivacy] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [sessionEmail, setSessionEmail] = React.useState<string | null>(null);
  const [onboardingDone, setOnboardingDone] = React.useState(false);
  const [accountReady, setAccountReady] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;

    let cancelled = false;
    (async () => {
      setLoadingInvite(true);
      setInvite(null);
      setLoadError(null);
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_invite_by_token", {
          invite_token: token,
        });
        if (error) throw error;
        const row = (Array.isArray(data) ? data[0] : data) as InviteRecord | undefined;
        if (!row) {
          if (!cancelled) setLoadError("That code doesn't match an invite. Check the email from your school, or paste the full link.");
          return;
        }
        if (row.status !== "pending") {
          if (!cancelled) {
            const { data: userData } = await supabase.auth.getUser();
            const email = userData.user?.email?.toLowerCase() ?? null;
            if (row.status === "accepted" && email && email === row.email.toLowerCase()) {
              const { data: profile } = await supabase
                .from("profiles")
                .select("onboarding_completed_at")
                .eq("id", userData.user!.id)
                .maybeSingle();
              setInvite(row);
              setSessionEmail(email);
              setOnboardingDone(Boolean(profile?.onboarding_completed_at));
              setAccountReady(true);
              setLoadError(null);
              return;
            }
            setLoadError(
              row.status === "accepted"
                ? "This invite was already used. Sign in with that email instead."
                : "This invite has expired. Ask your school to resend it.",
            );
            setInvite(row);
          }
          return;
        }
        if (!cancelled) {
          setInvite(row);
          setFirstName(row.first_name || "");
          setLastName(row.last_name || "");
          const suggested = `${row.first_name || ""}${row.last_name || ""}`.toLowerCase().replace(/[^a-z0-9]/g, "");
          setHandle(suggested.slice(0, 16));
          setLoadError(null);
          const { data: userData } = await supabase.auth.getUser();
          const email = userData.user?.email?.toLowerCase() ?? null;
          setSessionEmail(email);
          if (userData.user && email === row.email.toLowerCase()) {
            await supabase.rpc("accept_invite", {
              invite_token: token,
              p_first_name: row.first_name || "",
              p_last_name: row.last_name || "",
            });
            const { data: profile } = await supabase
              .from("profiles")
              .select("onboarding_completed_at, handle")
              .eq("id", userData.user.id)
              .maybeSingle();
            setOnboardingDone(Boolean(profile?.onboarding_completed_at));
            if (profile?.handle) setHandle(profile.handle);
            setAccountReady(true);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof Error
              ? err.message
              : err && typeof err === "object" && "message" in err && typeof (err as { message: unknown }).message === "string"
                ? (err as { message: string }).message
                : "Could not load invite";
          setLoadError(msg);
        }
      } finally {
        if (!cancelled) setLoadingInvite(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite || invite.status !== "pending") return;
    if (!terms || !privacy) {
      toast.error("Accept the terms and privacy policy");
      return;
    }
    if (!isPasswordStrong(password)) {
      toast.error("Choose a stronger password", {
        description: "Use 8+ characters with upper, lower, number, and a symbol.",
      });
      return;
    }
    const username = handle.trim().toLowerCase();
    if (username.length < 3) {
      toast.error("Choose a username with at least 3 characters");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: invite.email,
        password,
        options: {
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            invite_token: token,
          },
        },
      });
      if (error) throw error;

      if (!data.session) {
        // Fallback if project still requires email confirmation
        toast.success("Check your email to confirm", {
          description: "Then sign in to continue onboarding.",
        });
        router.replace("/login");
        return;
      }

      const { error: acceptError } = await supabase.rpc("accept_invite", {
        invite_token: token,
        p_first_name: firstName.trim(),
        p_last_name: lastName.trim(),
      });
      if (acceptError) throw acceptError;

      const { data: userData } = await supabase.auth.getUser();
      if (userData.user) {
        const { error: handleError } = await supabase
          .from("profiles")
          .update({ handle: username, updated_at: new Date().toISOString() })
          .eq("id", userData.user.id);
        if (handleError) throw new Error("That username was just taken. Pick another.");
      }

      setAccountReady(true);
      setSessionEmail(invite.email.toLowerCase());
      toast.success("Account created");
    } catch (err) {
      toast.error(publicError(err, "Could not create account"));
    } finally {
      setSubmitting(false);
    }
  };

  const signOutAndStay = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setSessionEmail(null);
    setAccountReady(false);
    setOnboardingDone(false);
  };

  if (loadingInvite) {
    return <LogoLoader fill />;
  }

  if (!invite) {
    return <InviteCodeEntry initial={token} problem={loadError} />;
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-white">
        <header className="flex h-16 items-center justify-between border-b px-6">
          <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
            <Logo size="sm" />
          </Link>
          <Link href="/login" className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
            Already have an account? <span className="text-foreground">Sign in</span>
          </Link>
        </header>
        <div className="mx-auto max-w-md px-6 py-20 text-center">
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">
            {invite.status === "accepted" ? "This invite was already used" : "This invite has expired"}
          </h1>
          <p className="mt-3 text-[14px] text-muted-foreground">{loadError}</p>
          <Button asChild variant="ink" className="mt-8">
            <Link href="/login">Go to sign in</Link>
          </Button>
        </div>
      </div>
    );
  }

  const sameAccount = sessionEmail === invite.email.toLowerCase();
  if (sessionEmail && !sameAccount) {
    return (
      <div className="min-h-screen bg-white">
        <header className="flex h-16 items-center border-b px-6">
          <Logo size="sm" />
        </header>
        <div className="mx-auto max-w-md px-6 py-20 text-center">
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">This invite is for a different email</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
            You are signed in as {sessionEmail}. This invite is for {invite.email}. Sign out, then create the account for the invited email.
          </p>
          <Button variant="ink" className="mt-8" onClick={() => void signOutAndStay()}>
            Sign out and create the invited account
          </Button>
        </div>
      </div>
    );
  }

  if (accountReady && sameAccount) {
    return (
      <div className="min-h-screen bg-white">
        <header className="flex h-16 items-center border-b px-6">
          <Logo size="sm" />
        </header>
        <div className="mx-auto max-w-md px-6 py-20 text-center">
          <h1 className="text-[24px] font-semibold tracking-tight text-ink">Your account is ready</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">
            {onboardingDone
              ? `${invite.email} already has an AfterAdmit account for ${invite.school_name}.`
              : `Account created for ${invite.email}. Next, answer a few questions so your roadmap matches ${invite.school_name}.`}
          </p>
          <Button asChild variant="ink" className="mt-8">
            <Link href={onboardingDone ? "/student" : "/onboarding"}>
              {onboardingDone ? "Open your workspace" : "Set up your path"}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const expiresIn = daysUntil(invite.expires_at);
  const programStart = invite.program_start
    ? new Date(invite.program_start + "T00:00:00").toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "TBD";

  return (
    <div className="flex min-h-dvh flex-col bg-white lg:h-dvh lg:overflow-hidden">
      <header className="flex h-12 shrink-0 items-center justify-between border-b px-5 sm:px-6">
        <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
          <Logo size="sm" />
        </Link>
        <Link href="/login" className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
          Already have an account? <span className="text-foreground">Sign in</span>
        </Link>
      </header>

      <div className="mx-auto grid w-full max-w-[1040px] flex-1 content-center gap-8 px-5 py-6 sm:px-6 md:grid-cols-[1fr_380px] md:gap-10 md:py-8 lg:items-center lg:overflow-hidden">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-3 rounded-xl border px-3 py-2 text-[13px] font-semibold">
            {invite.school_short || invite.school_name}
          </div>
          <h1 className="mt-4 text-[28px] font-semibold leading-[1.12] tracking-[-0.035em] text-ink sm:text-[32px]">
            Congratulations{invite.first_name ? `, ${invite.first_name}` : ""}.
            <br />
            <span className="text-primary">Welcome to {invite.school_short}.</span>
          </h1>
          <p className="mt-2.5 max-w-[460px] text-[13.5px] leading-relaxed text-muted-foreground">
            {invite.school_name} partnered with AfterAdmit to guide you from admit to arrival — deadlines, forms, and decisions in one place.
          </p>

          <dl className="mt-5 grid max-w-[460px] gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2">
            {[
              { icon: CalendarDays, k: "Intake", v: `${invite.program} · ${invite.intake}` },
              { icon: Clock, k: "Program starts", v: programStart },
              { icon: MailCheck, k: "Invited as", v: invite.email },
              { icon: ShieldCheck, k: "Invite expires", v: expiresIn ? `in ${expiresIn} days` : "soon" },
            ].map((r) => (
              <div key={r.k} className="bg-white px-3.5 py-2.5">
                <dt className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
                  <r.icon className="size-3.5" /> {r.k}
                </dt>
                <dd className="mt-0.5 truncate text-[13px] font-medium">{r.v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-2xl border p-5 shadow-sm">
          <h2 className="text-[16px] font-semibold tracking-tight">Create your account</h2>
          <p className="mt-0.5 text-[12.5px] text-muted-foreground">This comes before the setup questions. Use the email your school invited.</p>

          <form className="mt-4 space-y-3" onSubmit={submit}>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label htmlFor="fn">First name</Label>
                <Input id="fn" className="h-9" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ln">Last name</Label>
                <Input id="ln" className="h-9" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="em">Email</Label>
              <Input id="em" className="h-9 bg-muted/50 text-muted-foreground" value={invite.email} readOnly />
              <p className="text-[11px] text-subtle">Verified against your university invite.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="username">Username</Label>
              <HandleField id="username" value={handle} onChange={setHandle} />
              <p className="text-[11px] text-subtle">Classmates see this. You can change it later in Profile.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="pw">Password</Label>
              <div className="relative">
                <Input
                  id="pw"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="h-9 pr-10"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-subtle hover:text-foreground"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              <div className="flex gap-1 pt-1">
                {[1, 2, 3, 4, 5].map((i) => {
                  const score = passwordScore(password);
                  return (
                    <span
                      key={i}
                      className={cn(
                        "h-1 flex-1 rounded-full transition-colors",
                        score >= i ? (score >= 5 ? "bg-success" : score >= 3 ? "bg-primary" : "bg-warning") : "bg-muted",
                      )}
                    />
                  );
                })}
              </div>
              <ul className="mt-2 space-y-1">
                {PASSWORD_RULES.map((rule) => {
                  const ok = passwordChecks(password)[rule.key];
                  return (
                    <li
                      key={rule.key}
                      className={cn(
                        "flex items-center gap-1.5 text-[11.5px]",
                        ok ? "text-success" : "text-muted-foreground",
                      )}
                    >
                      <Check className={cn("size-3", ok ? "opacity-100" : "opacity-30")} strokeWidth={3} />
                      {rule.label}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="space-y-2 pt-0.5">
              <label className="flex items-start gap-2 text-[12px] leading-snug text-muted-foreground">
                <Checkbox checked={terms} onCheckedChange={(v) => setTerms(!!v)} className="mt-px" />
                <span>
                  I agree to the{" "}
                  <a className="font-medium text-foreground underline-offset-2 hover:underline" href="/legal/terms" target="_blank" rel="noopener noreferrer">
                    Terms of Service
                  </a>
                </span>
              </label>
              <label className="flex items-start gap-2 text-[12px] leading-snug text-muted-foreground">
                <Checkbox checked={privacy} onCheckedChange={(v) => setPrivacy(!!v)} className="mt-px" />
                <span>
                  I consent to the{" "}
                  <a className="font-medium text-foreground underline-offset-2 hover:underline" href="/legal/privacy" target="_blank" rel="noopener noreferrer">
                    Privacy Policy
                  </a>
                  . My school only sees aggregate progress.
                </span>
              </label>
            </div>
            <Button
              type="submit"
              variant="ink"
              size="lg"
              className="w-full"
              disabled={!terms || !privacy || submitting || !isPasswordStrong(password)}
            >
              {submitting ? "Creating account…" : "Create account"}
              {!submitting && <ArrowRight className="size-4" />}
            </Button>
          </form>
        </div>
      </div>
      <footer className="flex h-12 shrink-0 items-center justify-between border-t px-5 text-[12px] text-muted-foreground sm:px-6">
        <span>© 2026 AfterAdmit, Inc.</span>
        <div className="flex gap-4">
          <Link href="/help" className="hover:text-foreground">Help</Link>
          <Link href="/legal/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/legal/terms" className="hover:text-foreground">Terms</Link>
        </div>
      </footer>
    </div>
  );
}

export default function InvitePage() {
  return (
    <React.Suspense
      fallback={
        <LogoLoader fill />
      }
    >
      <InviteBody />
    </React.Suspense>
  );
}
