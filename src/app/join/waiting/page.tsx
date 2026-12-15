"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Clock, ShieldAlert } from "lucide-react";

import { RequestNumber, requestReference } from "@/components/auth/request-number";
import { Logo, LogoLoader } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/auth-profile";

export default function JoinWaitingPage() {
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const supabase = createClient();
    void supabase.rpc("get_my_profile").then(({ data }) => {
      setProfile((Array.isArray(data) ? data[0] : data) as Profile | null);
      setLoading(false);
    });
  }, []);

  if (loading) return <LogoLoader fill />;

  const rejected = profile?.approval_status === "rejected";
  const university = profile?.requested_org_name || profile?.school_name || "your university";

  return (
    <div className="min-h-screen bg-white">
      <header className="flex h-16 items-center justify-between border-b px-6">
        <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
          <Logo size="sm" />
        </Link>
        <Link href="/login" className="text-[13px] font-medium text-muted-foreground hover:text-foreground">
          Sign in
        </Link>
      </header>
      <div className="mx-auto max-w-md space-y-4 px-6 py-16">
        {rejected ? (
          <>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[12px] font-medium text-foreground">
              <ShieldAlert className="size-3.5 text-primary" /> Not approved
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">This request was not approved</h1>
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              The account request for <span className="font-medium text-foreground">{university}</span> was not approved at this time.
              {profile?.rejection_reason ? (
                <>
                  <br />
                  <span className="mt-2 block text-foreground">Note: {profile.rejection_reason}</span>
                </>
              ) : null}
            </p>
          </>
        ) : (
          <>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[12px] font-medium text-primary">
              <Clock className="size-3.5" /> In review
            </div>
            <h1 className="text-[24px] font-semibold tracking-tight text-ink">We&apos;re reviewing your request</h1>
            <p className="text-[14px] leading-relaxed text-muted-foreground">
              Your account for <span className="font-medium text-foreground">{university}</span> is with AfterAdmit.
              We&apos;ll email you when it&apos;s approved. Then you can open your roadmap and community.
            </p>
            <RequestNumber value={requestReference(profile)} />
            <div className="flex items-start gap-2 rounded-xl bg-muted/50 p-3.5 text-[12.5px] text-muted-foreground">
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" />
              <span>Use the same email to sign in after the approval message arrives.</span>
            </div>
          </>
        )}
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    </div>
  );
}
