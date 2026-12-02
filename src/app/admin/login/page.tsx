"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { SignInAccess, friendlyAuthError } from "@/components/auth/forgot-password-button";
import { AuthPortalLinks, rememberThisDevice } from "@/components/auth/auth-portal-links";
import { AuthSignInExtra, AuthSignInIntro, AuthSplit } from "@/components/auth/auth-split";
import { AuthEmailField, emailProblem } from "@/components/auth/auth-email-field";
import { createClient } from "@/lib/supabase/client";
import { LogoLoader } from "@/components/brand/logo";
import { hasPortalAccess, type Profile } from "@/lib/auth-profile";

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [loading, setLoading] = React.useState(false);

  const goAdmin = () => {
    router.replace(nextPath.startsWith("/admin") ? nextPath : "/admin");
    router.refresh();
  };

  const ensureAdmin = async (supabase: ReturnType<typeof createClient>) => {
    const { data: profile, error: profileError } = await supabase.rpc("get_my_profile");
    if (profileError) throw profileError;
    const row = (Array.isArray(profile) ? profile[0] : profile) as Profile | null;
    if (!hasPortalAccess(row, "admin")) {
      await supabase.auth.signOut();
      throw new Error("This account is not a platform admin");
    }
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
      await ensureAdmin(supabase);
      goAdmin();
    } catch (err) {
      toast.error(friendlyAuthError(err, "Something went wrong"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplit
      image="/admin_login.avif"
      imageAlt="AfterAdmit operations"
      eyebrow="Operations"
      headline={
        <>
          Run AfterAdmit
          <br />
          <span className="text-white/60">across every school.</span>
        </>
      }
      description="Schools, invites, partners, and support in one workspace."
      headerAction={
        <Link href="/login" className="font-medium text-foreground hover:text-primary">
          Student sign in
        </Link>
      }
    >
          <AuthSignInIntro title="Admin sign in" subtitle="Sign in to the AfterAdmit operations console." />

          <form className="mt-6 space-y-3.5" noValidate onSubmit={signIn}>
            <AuthEmailField
              label="Work email"
              value={email}
              error={emailError}
              placeholder="ops@afteradmit.com"
              onChange={(value) => {
                setEmail(value);
                if (emailError) setEmailError(null);
              }}
            />
            <SignInAccess
              email={email}
              portal="admin"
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

export default function AdminLoginPage() {
  return (
    <React.Suspense
      fallback={
        <LogoLoader fill />
      }
    >
      <AdminLoginForm />
    </React.Suspense>
  );
}
