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
  const [submitted, setSubmitted] = React.useState<{ email: string; university: string; reference: string | null } | null>(null);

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
      if (error) throw error;

      if (!data.session) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setSubmitted({ email: email.trim(), university: university.trim(), reference: null });
          toast.success("Request submitted", {
            description: "Confirm your email, then sign in. AfterAdmit will review the request.",
          });
          return;
        }
      }

      const { data: registered, error: regError } = await supabase.rpc("register_independent_student", {
        p_first_name: firstName.trim(),
        p_last_name: lastName.trim(),
        p_school_name: university.trim(),
        p_details: { program: program.trim() || null },
      });
      if (regError) throw regError;

      const registeredRow = (Array.isArray(registered) ? registered[0] : registered) as Profile | null;
      await fetch("/api/access-requests/notify", { method: "POST" }).catch(() => {});
      await supabase.auth.signOut();
      setSubmitted({
        email: email.trim(),
        university: university.trim(),
        reference: requestReference(registeredRow),
      });
      toast.success("Request submitted");
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not submit request"));
    } finally {
      setSubmitting(false);
    }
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
                  {submitted.reference
                    ? "A confirmation email is on its way with the same request number."
                    : "Confirm your email if asked, then sign in. The request is filed when you sign in."}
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
              <Button type="submit" variant="ink" className="h-11 w-full" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit request"} {!submitting && <ArrowRight className="size-4" />}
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
    </div>
  );
}
