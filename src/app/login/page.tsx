"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { SignInAccess, friendlyAuthError } from "@/components/auth/forgot-password-button";
import { AuthPortalLinks, rememberThisDevice } from "@/components/auth/auth-portal-links";
import { AuthSignInExtra, AuthSignInIntro, AuthSplit } from "@/components/auth/auth-split";
import { AuthEmailField, emailProblem } from "@/components/auth/auth-email-field";
import { LogoLoader } from "@/components/brand/logo";
import { hasPortalAccess } from "@/lib/auth-profile";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/student";

  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);

  const submit = async (e: React.FormEvent) => {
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

      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: profile } = user
        ? await supabase.from("profiles").select("role, onboarding_completed_at, all_portals").eq("id", user.id).maybeSingle()
        : { data: null };

      let destination = nextPath;
      if (hasPortalAccess(profile, "student") && profile?.role !== "student") {
        destination = nextPath.startsWith("/student") || nextPath.startsWith("/onboarding") ? nextPath : "/student";
      } else if (profile?.role === "university_admin") {
        destination = nextPath.startsWith("/university") ? nextPath : "/university";
      } else if (profile?.role === "admin") {
        destination = nextPath.startsWith("/admin") ? nextPath : "/admin";
      } else if (profile?.role === "partner") {
        destination = nextPath.startsWith("/partner") ? nextPath : "/partner";
      } else if (!profile?.onboarding_completed_at) {
        destination = "/onboarding";
      } else if (!nextPath.startsWith("/student") && !nextPath.startsWith("/onboarding")) {
        destination = "/student";
      }

      router.replace(destination);
      router.refresh();
    } catch (err) {
      toast.error(friendlyAuthError(err, "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplit
      image="/login1.avif"
      imageAlt="Admitted students on campus"
      eyebrow="Students"
      headline={
        <>
          From admit to arrival,
          <br />
          <span className="text-white/60">one clear path.</span>
        </>
      }
      description="Your roadmap, deadlines, and classmates in one place."
      headerAction={
        <>
          <span className="hidden sm:inline">New here? </span>
          <Link href="/invite" className="font-medium text-foreground hover:text-primary">
            Create account
          </Link>
        </>
      }
    >
          <AuthSignInIntro title="Welcome back" subtitle="Sign in with the email from your university invite." />

          <form className="mt-6 space-y-3.5" noValidate onSubmit={submit}>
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
            <SignInAccess
              email={email}
              portal="student"
              password={password}
              onPasswordChange={setPassword}
              remember={remember}
              onRememberChange={setRemember}
              loading={loading}
            />
          </form>

          <AuthSignInExtra />
          <AuthPortalLinks />
    </AuthSplit>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense
      fallback={
        <LogoLoader fill />
      }
    >
      <LoginForm />
    </React.Suspense>
  );
}
