"use client";

import * as React from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";

type Factor = { id: string; status: string; factor_type: string };

export function TwoFactorCard() {
  const [factors, setFactors] = React.useState<Factor[]>([]);
  const [enroll, setEnroll] = React.useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return;
    setFactors((data?.totp ?? []) as Factor[]);
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  const verified = factors.find((factor) => factor.status === "verified");

  const start = async () => {
    setBusy(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "AfterAdmit" });
      if (error) throw error;
      setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start two-factor setup");
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!enroll) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const challenge = await supabase.auth.mfa.challenge({ factorId: enroll.id });
      if (challenge.error) throw challenge.error;
      const verifiedCode = await supabase.auth.mfa.verify({
        factorId: enroll.id,
        challengeId: challenge.data.id,
        code: code.trim(),
      });
      if (verifiedCode.error) throw verifiedCode.error;
      setEnroll(null);
      setCode("");
      toast.success("Two-factor sign-in is on");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "That code did not match");
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    if (!verified) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.unenroll({ factorId: verified.id });
      if (error) throw error;
      toast.success("Two-factor sign-in is off");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not turn off two-factor");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-5 rounded-2xl border bg-white">
      <div className="border-b px-6 py-4">
        <div className="text-[14.5px] font-semibold">Two-factor sign-in</div>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">An authenticator app code, asked after your password.</p>
      </div>
      <div className="space-y-3 px-6 py-4">
        {verified && !enroll && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-[13px]">On for this account.</p>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void turnOff()}>
              Turn off
            </Button>
          </div>
        )}
        {!verified && !enroll && (
          <Button variant="ink" size="sm" disabled={busy} onClick={() => void start()}>
            Set up authenticator
          </Button>
        )}
        {enroll && (
          <div className="space-y-3">
            <img src={enroll.qr} alt="Authenticator QR code" className="size-40 rounded-lg border bg-white" />
            <p className="font-mono text-[12px] text-muted-foreground">{enroll.secret}</p>
            <div className="flex max-w-sm gap-2">
              <Input value={code} onChange={(event) => setCode(event.target.value)} inputMode="numeric" placeholder="6-digit code" className="h-9" />
              <Button size="sm" disabled={busy || code.trim().length < 6} onClick={() => void confirm()}>
                Confirm
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
