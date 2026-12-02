"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

export function SignOutEverywhere({ loginHref = "/login" }: { loginHref?: string }) {
  const [checked, setChecked] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const signOutAll = async () => {
    if (!checked) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
      localStorage.setItem("aa-remember", "0");
      sessionStorage.removeItem("aa-session");
      window.location.assign(loginHref);
    } catch (err) {
      toast.error(publicError(err, "Could not sign out"));
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border bg-white">
      <div className="border-b px-6 py-4">
        <div className="text-[14.5px] font-semibold">Sessions</div>
        <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">
          Sign out of every browser and device using this account, including the one you are on now.
        </p>
      </div>
      <div className="space-y-4 px-6 py-5">
        <label className="flex items-start gap-2.5 text-[13.5px]">
          <Checkbox checked={checked} onCheckedChange={(value) => setChecked(value === true)} className="mt-0.5" />
          <span>Sign out of all devices</span>
        </label>
        <Button variant="outline" size="sm" disabled={!checked || busy} onClick={() => void signOutAll()}>
          {busy ? "Signing out…" : "Sign out everywhere"}
        </Button>
      </div>
    </section>
  );
}

export function loginHrefForRole(role: string | null | undefined) {
  if (role === "admin") return "/admin/login";
  if (role === "university_admin") return "/university/login";
  if (role === "partner") return "/partner/login";
  return "/login";
}
