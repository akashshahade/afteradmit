"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Eye, EyeOff, ShieldAlert } from "lucide-react";

import { SignInAccess, friendlyAuthError } from "@/components/auth/forgot-password-button";
import { AuthPortalLinks, rememberThisDevice } from "@/components/auth/auth-portal-links";
import { AuthSignInExtra, AuthSignInIntro, AuthSplit } from "@/components/auth/auth-split";
import { LogoLoader } from "@/components/brand/logo";
import { AppSelect } from "@/components/ui/app-select";
import { AuthEmailField, emailProblem } from "@/components/auth/auth-email-field";
import { PasswordChecklist } from "@/components/auth/password-checklist";
import { RequestNumber, requestReference } from "@/components/auth/request-number";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { isPasswordStrong } from "@/lib/password";
import { hasPortalAccess, type Profile } from "@/lib/auth-profile";

const PARTNER_CATEGORIES = [
  "Banking & Forex",
  "Education Loans",
  "Student Housing",
  "Mobile / SIM",
  "Health Insurance",
  "Flights & Travel",
  "Tax & Legal",
  "Other",
];

type StatusView =
  | { kind: "pending"; org: string; email: string; reference?: string | null }
  | { kind: "rejected"; org: string; email: string; reason?: string | null };

function PartnerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/partner";
  const startCreate = searchParams.get("mode") === "create";

  const [mode, setMode] = React.useState<"signin" | "create">(startCreate ? "create" : "signin");
  const [step, setStep] = React.useState<1 | 2>(1);

  // Step 1
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [agreeTerms, setAgreeTerms] = React.useState(true);
  const [show, setShow] = React.useState(false);
  const [remember, setRemember] = React.useState(true);

  // Step 2
  const [orgName, setOrgName] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [category, setCategory] = React.useState(PARTNER_CATEGORIES[0]);
  const [targetRegions, setTargetRegions] = React.useState("");
  const [description, setDescription] = React.useState("");

  const [loading, setLoading] = React.useState(false);
  const [statusView, setStatusView] = React.useState<StatusView | null>(null);

  const goPartner = () => {
    router.replace(nextPath.startsWith("/partner") ? nextPath : "/partner");
    router.refresh();
  };

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = emailProblem(email);
    if (problem || !password) {
      setEmailError(problem);
      if (!password && !problem) toast.error("Enter your password");
      return;
    }
    setEmailError(null);
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      rememberThisDevice(remember);

      const { data: profile, error: profileError } = await supabase.rpc("get_my_profile");
      if (profileError) throw profileError;
      const row = (Array.isArray(profile) ? profile[0] : profile) as Profile | null;

      if (!hasPortalAccess(row, "partner")) {
        await supabase.auth.signOut();
        if (row?.requested_role === "partner" && row.approval_status === "pending") {
          setStatusView({
            kind: "pending",
            org: row.requested_org_name || "your company",
            email: row.email,
            reference: requestReference(row),
          });
          return;
        }
        if (row?.requested_role === "partner" && row.approval_status === "rejected") {
          setStatusView({
            kind: "rejected",
            org: row.requested_org_name || "your company",
            email: row.email,
            reason: row.rejection_reason,
          });
          return;
        }
        throw new Error("This account does not have approved partner access.");
      }

      goPartner();
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not sign in"));
    } finally {
      setLoading(false);
    }
  };

  const nextStep = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = emailProblem(email);
    if (!firstName.trim() || !lastName.trim() || !jobTitle.trim() || problem || !password) {
      setEmailError(problem);
      if (!problem) toast.error("Complete all required fields");
      return;
    }
    setEmailError(null);
    if (!isPasswordStrong(password)) {
      toast.error("Please meet all password requirements");
      return;
    }
    if (!agreeTerms) {
      toast.error("Please accept the Terms and Privacy Policy");
      return;
    }
    setStep(2);
  };

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !website.trim()) {
      toast.error("Enter your company name and website");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/partner/login`,
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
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
          setStatusView({ kind: "pending", org: orgName.trim(), email: email.trim() });
          toast.success("Partner application submitted", {
            description: "Confirm your email, then wait for AfterAdmit approval.",
          });
          return;
        }
      }

      const normalizedWebsite = website.trim().startsWith("http")
        ? website.trim()
        : `https://${website.trim()}`;

      const { data: registered, error: regError } = await supabase.rpc("register_partner", {
        p_first_name: firstName.trim(),
        p_last_name: lastName.trim(),
        p_org_name: orgName.trim(),
        p_contact_email: email.trim(),
        p_details: {
          job_title: jobTitle.trim(),
          website: normalizedWebsite,
          category,
          target_regions: targetRegions.trim() || null,
          description: description.trim() || null,
        },
      });
      if (regError) throw regError;
      const registeredRow = (Array.isArray(registered) ? registered[0] : registered) as Profile | null;

      await fetch("/api/access-requests/notify", { method: "POST" }).catch(() => {});
      await supabase.auth.signOut();
      setStatusView({
        kind: "pending",
        org: orgName.trim(),
        email: email.trim(),
        reference: requestReference(registeredRow),
      });
      toast.success("Partner request submitted for approval");
    } catch (err) {
      toast.error(friendlyAuthError(err, "Could not submit request"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplit
      image="/partner_login.avif"
      imageAlt="Partner workspace"
      eyebrow="Partners"
      headline={
        <>
          Reach students
          <br />
          <span className="text-white/60">at the right moment.</span>
        </>
      }
      description="List services for admitted students, and follow each lead."
      headerAction={
        <Link href="/login" className="font-medium text-foreground hover:text-primary">
          Student sign in
        </Link>
      }
    >
          {statusView?.kind === "pending" ? (
            <div className="space-y-4 rounded-2xl border p-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[12px] font-medium text-primary">
                <Clock className="size-3.5" /> Pending review
              </div>
              <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-ink">
                Partner application received
              </h1>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                We received the partner application for{" "}
                <span className="font-medium text-foreground">{statusView.org}</span>. Our team vets every
                marketplace provider before listings go live to students.
              </p>
              <RequestNumber value={statusView.reference} />
              <div className="space-y-2 rounded-xl bg-muted/50 p-3.5 text-[12.5px] text-muted-foreground">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                  <span>Confirm your email at <strong className="text-foreground">{statusView.email}</strong> if prompted.</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
                  <span>We&apos;ll notify you by email as soon as your workspace is approved.</span>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setStatusView(null);
                  setMode("signin");
                  setStep(1);
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : statusView?.kind === "rejected" ? (
            <div className="space-y-4 rounded-2xl border p-6">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-foreground">
                <ShieldAlert className="size-3.5 text-primary" /> Not approved
              </div>
              <h1 className="text-[22px] font-semibold tracking-[-0.03em] text-ink">
                Partner application was not approved
              </h1>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                Your request for <span className="font-medium text-foreground">{statusView.org}</span> was not approved at this time.
                {statusView.reason ? (
                  <>
                    <br />
                    <span className="mt-2 block text-foreground">Note: {statusView.reason}</span>
                  </>
                ) : null}
              </p>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => {
                  setStatusView(null);
                  setMode("signin");
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : mode === "signin" ? (
            <>
              <AuthSignInIntro title="Partner sign in" subtitle="Sign in to manage listings, leads, and billing." />

              <form className="mt-6 space-y-3.5" noValidate onSubmit={signIn}>
                <AuthEmailField
                  label="Work email"
                  value={email}
                  error={emailError}
                  placeholder="you@company.com"
                  onChange={(value) => {
                    setEmail(value);
                    if (emailError) setEmailError(null);
                  }}
                />
                <SignInAccess
                  email={email}
                  portal="partner"
                  password={password}
                  onPasswordChange={setPassword}
                  remember={remember}
                  onRememberChange={setRemember}
                  loading={loading}
                />
              </form>

              <AuthSignInExtra>
                New here?{" "}
                <button
                  type="button"
                  className="font-medium text-foreground hover:text-primary"
                  onClick={() => {
                    setMode("create");
                    setStep(1);
                  }}
                >
                  Apply to list
                </button>
              </AuthSignInExtra>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between text-[12px] font-medium text-muted-foreground">
                <span>Step {step} of 2</span>
                <span>{step === 1 ? "Your account" : "Company & offer"}</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <div className="h-1 rounded-full bg-ink" />
                <div className={`h-1 rounded-full ${step === 2 ? "bg-ink" : "bg-border"}`} />
              </div>

              <h1 className="mt-5 text-[24px] font-semibold tracking-[-0.03em] text-ink">
                {step === 1 ? "Apply as a partner" : "Tell us about your company"}
              </h1>
              <p className="mt-1 text-[13.5px] text-muted-foreground">
                {step === 1
                  ? "Set up your contact login first."
                  : "We review every partner before listings appear in the student marketplace."}
              </p>

              {step === 1 ? (
                <form className="mt-5 space-y-3.5" noValidate onSubmit={nextStep}>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="first">First name</Label>
                      <Input id="first" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="h-10" required />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="last">Last name</Label>
                      <Input id="last" value={lastName} onChange={(e) => setLastName(e.target.value)} className="h-10" required />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="title">Your role / title</Label>
                    <Input
                      id="title"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      placeholder="e.g. Partnerships Lead"
                      className="h-10"
                      required
                    />
                  </div>
                  <AuthEmailField
                    label="Work email"
                    value={email}
                    error={emailError}
                    placeholder="you@company.com"
                    onChange={(value) => {
                      setEmail(value);
                      if (emailError) setEmailError(null);
                    }}
                  />
                  <div className="space-y-1.5">
                    <Label htmlFor="password">Create password</Label>
                    <div className="relative">
                      <Input
                        id="password"
                        type={show ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Strong password"
                        className="h-10 pr-10"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShow((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-subtle hover:text-foreground"
                        aria-label={show ? "Hide password" : "Show password"}
                      >
                        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    <PasswordChecklist password={password} />
                  </div>
                  <label className="flex items-start gap-2.5 pt-1 text-[12px] text-muted-foreground">
                    <Checkbox
                      checked={agreeTerms}
                      onCheckedChange={(v) => setAgreeTerms(Boolean(v))}
                      className="mt-0.5"
                    />
                    <span>
                      I agree to the{" "}
                      <Link href="/legal/terms" className="font-medium text-foreground underline">
                        Terms
                      </Link>{" "}
                      and{" "}
                      <Link href="/legal/privacy" className="font-medium text-foreground underline">
                        Privacy Policy
                      </Link>
                      .
                    </span>
                  </label>
                  <Button type="submit" variant="ink" size="lg" className="w-full">
                    Continue to company details <ArrowRight className="size-4" />
                  </Button>
                </form>
              ) : (
                <form className="mt-5 space-y-3.5" onSubmit={submitRequest}>
                  <div className="space-y-1.5">
                    <Label htmlFor="org">Company name</Label>
                    <Input
                      id="org"
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Westwood Commons"
                      className="h-10"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="website">Company website</Label>
                    <Input
                      id="website"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://company.com"
                      className="h-10"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cat">Primary category</Label>
                    <AppSelect
                      id="cat"
                      value={category}
                      onChange={setCategory}
                      options={PARTNER_CATEGORIES.map((item) => ({ value: item, label: item }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="regions">Target countries / campuses</Label>
                    <Input
                      id="regions"
                      value={targetRegions}
                      onChange={(e) => setTargetRegions(e.target.value)}
                      placeholder="e.g. US, UK, Canada"
                      className="h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="desc">What do you offer admitted students?</Label>
                    <Input
                      id="desc"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Short summary of your student offer"
                      className="h-10"
                    />
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)} disabled={loading}>
                      <ArrowLeft className="size-4" /> Back
                    </Button>
                    <Button type="submit" variant="ink" size="lg" className="flex-1" disabled={loading}>
                      {loading ? "Submitting…" : "Submit application"}
                      {!loading && <ArrowRight className="size-4" />}
                    </Button>
                  </div>
                </form>
              )}

              <p className="mt-5 text-center text-[12.5px] text-muted-foreground">
                Already approved?{" "}
                <button
                  type="button"
                  className="font-medium text-foreground hover:text-primary"
                  onClick={() => {
                    setMode("signin");
                    setStep(1);
                  }}
                >
                  Sign in
                </button>
              </p>
            </>
          )}
          <AuthPortalLinks />
    </AuthSplit>
  );
}

export default function PartnerLoginPage() {
  return (
    <React.Suspense
      fallback={
        <LogoLoader fill />
      }
    >
      <PartnerLoginForm />
    </React.Suspense>
  );
}
