"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Clock, Eye, EyeOff } from "lucide-react";

import { friendlyAuthError } from "@/components/auth/forgot-password-button";
import { AuthEmailField, emailProblem } from "@/components/auth/auth-email-field";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { RequestNumber, requestReference } from "@/components/auth/request-number";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isPasswordStrong } from "@/lib/password";
import type { Profile } from "@/lib/auth-profile";

export default function JoinPage() {
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [university, setUniversity] = React.useState("");
  const [program, setProgram] = React.useState("");
  const [terms, setTerms] = React.useState(false);
  const [privacy, setPrivacy] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState<{ email: string; university: string; reference: string | null; mailed: boolean } | null>(null);
  const ready = terms && privacy;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = emailProblem(email);
    if (!firstName.trim() || !lastName.trim() || !university.trim() || problem || !password) {
      setEmailError(problem);
      if (!problem) toast.error("Complete all required fields");
      return;
    }
    setEmailError(null);
    if (!isPasswordStrong(password)) {
      toast.error("Please meet all password requirements");
      return;
    }
    if (!terms || !privacy) {
      toast.error("Accept the terms and privacy policy");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/login`,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            unlisted_school: university.trim(),
            unlisted_program: program.trim() || null,
          },
        },
      });
      const already =
        !!error && /already registered|already exists|user_already_exists/i.test(`${error.message} ${(error as { code?: string }).code ?? ""}`);
      if (error && !already) throw error;

      let session = data?.session ?? null;
      if (!session) {
        const { data: signedIn } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        session = signedIn.session;
      }

      const details = { program: program.trim() || null };
      const { data: registered, error: regError } = session
        ? await supabase.rpc("register_independent_student", {
            p_first_name: firstName.trim(),
            p_last_name: lastName.trim(),
            p_school_name: university.trim(),
            p_details: details,
          })
        : await supabase.rpc("register_unlisted_student_by_email", {
            p_email: email.trim(),
            p_first_name: firstName.trim(),
            p_last_name: lastName.trim(),
            p_school_name: university.trim(),
            p_details: details,
          });
      if (regError) {
        const missing = /does not exist|schema cache|register_unlisted_student_by_email|register_independent_student/i.test(regError.message);
        if (!missing) throw regError;
        const mailRes = await fetch("/api/join/received", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            firstName: firstName.trim(),
            university: university.trim(),
          }),
        });
        if (session) await supabase.auth.signOut();
        setSubmitted({
          email: email.trim(),
          university: university.trim(),
          reference: null,
          mailed: mailRes.ok,
        });
        toast.success("Request submitted", {
          description: mailRes.ok
            ? "We emailed you to confirm we received it."
            : "Saved, but the confirmation email could not be sent.",
        });
        return;
      }

      const registeredRow = (Array.isArray(registered) ? registered[0] : registered) as Profile | null;
      const reference = requestReference(registeredRow);
      const mailRes = session
        ? await fetch("/api/access-requests/notify", { method: "POST" })
        : await fetch("/api/join/received", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: email.trim(),
              firstName: firstName.trim(),
              university: university.trim(),
              reference,
            }),
          });
      if (session) await supabase.auth.signOut();

      setSubmitted({
        email: email.trim(),
        university: university.trim(),
        reference,
        mailed: mailRes.ok,
      });
      toast.success("Request submitted", {
        description: mailRes.ok
          ? "We emailed you to confirm we received it."
          : "Saved, but the confirmation email could not be sent.",
      });
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not submit request"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
          <Logo size="sm" />
        </Link>
        <Link href="/login" className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
          Already have an account? <span className="text-foreground">Sign in</span>
        </Link>
      </header>
      <div className="mx-auto w-full max-w-md flex-1 px-6 py-16">
        {submitted ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[12px] font-medium text-primary">
              <Clock className="size-3.5" /> Request submitted
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">We&apos;re reviewing your request</h1>
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              AfterAdmit has your account request for <span className="font-medium text-foreground">{submitted.university}</span>.
              We&apos;ll email <span className="font-medium text-foreground">{submitted.email}</span> when it&apos;s approved.
            </p>
            <RequestNumber value={submitted.reference} />
            <div className="space-y-2 rounded-xl bg-muted/50 p-3.5 text-[12.5px] text-muted-foreground">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                <span>
                  {submitted.mailed
                    ? "We emailed you to confirm we received your application."
                    : "Your request is saved. The confirmation email could not be sent — check spam, or write to info@afteradmit.com."}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                <span>After approval, sign in to open your roadmap and community.</span>
              </div>
            </div>
            <Button asChild variant="outline" className="w-full">
              <Link href="/login">Back to sign in</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">Create your account</h1>
            <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
              Add your university. AfterAdmit reviews the request, then your roadmap and community open.
            </p>
            <form className="mt-8 space-y-3" noValidate onSubmit={submit}>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="first">First name</Label>
                  <Input id="first" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-11" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="last">Last name</Label>
                  <Input id="last" value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-11" required />
                </div>
              </div>
              <AuthEmailField
                label="Email"
                value={email}
                error={emailError}
                placeholder="you@university.edu"
                onChange={(value) => {
                  setEmail(value);
                  if (emailError) setEmailError(null);
                }}
              />
              <div className="space-y-1.5">
                <Label htmlFor="university">University</Label>
                <Input
                  id="university"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Type your university"
                  className="h-11"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="program">Program <span className="font-normal text-muted-foreground">(optional)</span></Label>
                <Input
                  id="program"
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  placeholder="e.g. MBA, Fall '27"
                  className="h-11"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="h-11 pr-10"
                    required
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
                <PasswordChecklist password={password} />
              </div>
              <div className="space-y-2 pt-1">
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
                  </span>
                </label>
              </div>
              <Button type="submit" variant="ink" className="h-11 w-full" disabled={!ready || submitting}>
                {submitting ? "Submitting…" : "Submit request"} {ready && !submitting && <ArrowRight className="size-4" />}
              </Button>
            </form>
            <p className="mt-6 text-[13px] text-muted-foreground">
              Have an invite code?{" "}
              <Link href="/invite" className="font-medium text-foreground hover:text-primary">
                Use it here
              </Link>
            </p>
          </>
        )}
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
