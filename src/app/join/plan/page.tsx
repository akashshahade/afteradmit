"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";

import { Logo, LogoLoader } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";
import type { Profile } from "@/lib/auth-profile";

export default function JoinPlanPage() {
  const router = useRouter();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    const supabase = createClient();
    void supabase.rpc("get_my_profile").then(({ data }) => {
      setProfile((Array.isArray(data) ? data[0] : data) as Profile | null);
      setLoading(false);
    });
  }, []);

  const confirm = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("confirm_test_student_plan");
      if (error) throw error;
      toast.success("Plan confirmed");
      router.replace("/onboarding");
    } catch (err) {
      toast.error(publicError(err, "Could not confirm the plan"));
      setBusy(false);
    }
  };

  if (loading) return <LogoLoader fill />;

  const university = profile?.school_name || profile?.requested_org_name || "your university";

  return (
    <div className="min-h-screen bg-white">
      <header className="flex h-16 items-center border-b px-6">
        <Link href="/" aria-label="AfterAdmit home" className="rounded-md">
          <Logo size="sm" />
        </Link>
      </header>
      <div className="mx-auto max-w-md px-6 py-16">
        <h1 className="text-[24px] font-semibold tracking-tight text-ink">Confirm your plan</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
          Your account for <span className="font-medium text-foreground">{university}</span> is approved.
          This testing checkout does not charge a card. It opens the roadmap and community.
        </p>
        <div className="mt-8 rounded-2xl border p-5">
          <div className="text-[12px] font-medium uppercase tracking-[0.06em] text-muted-foreground">Student plan</div>
          <div className="mt-2 text-[18px] font-semibold tracking-tight text-ink">Roadmap and community</div>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
            Test payment only. No card, no charge, and the same product an approved student uses.
          </p>
          <Button variant="ink" className="mt-5 h-11 w-full" disabled={busy} onClick={() => void confirm()}>
            {busy ? "Confirming…" : "Confirm plan"} {!busy && <ArrowRight className="size-4" />}
          </Button>
        </div>
      </div>
    </div>
  );
}
