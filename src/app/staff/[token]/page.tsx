"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";

import { Logo, LogoLoader } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

type Invite = { email: string; name: string; role_label: string; kind: string; school_name: string | null; status: string };

export default function StaffInvitePage() {
  return (
    <React.Suspense fallback={<LogoLoader fill />}>
      <StaffInviteForm />
    </React.Suspense>
  );
}

function StaffInviteForm() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const [invite, setInvite] = React.useState<Invite | null>(null);
  const [missing, setMissing] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_staff_invite", { p_token: params.token });
      const row = (Array.isArray(data) ? data[0] : data) as Invite | null;
      if (error || !row || row.status !== "pending") setMissing(true);
      else setInvite(row);
    })();
  }, [params.token]);

  const accept = async () => {
    const supabase = createClient();
    const { error } = await supabase.rpc("accept_staff_invite", { p_token: params.token });
    if (error) throw error;
    router.replace(invite?.kind === "platform" ? "/admin" : "/university");
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!invite) return;
    if (password.length < 8) {
      toast.error("Use at least 8 characters");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: session } = await supabase.auth.getUser();
      if (!session.user) {
        const { data, error } = await supabase.auth.signUp({ email: invite.email, password });
        if (error) throw error;
        if (!data.session) {
          toast.success("Check your email to confirm, then open this invite again");
          return;
        }
      }
      await accept();
      toast.success("You're in");
    } catch (err) {
      toast.error(publicError(err, "Could not accept the invite"));
    } finally {
      setBusy(false);
    }
  };

  if (!invite && !missing) return <LogoLoader fill />;
  if (missing || !invite) {
    return (
      <div className="grid min-h-dvh place-items-center bg-white px-6">
        <p className="text-[14px] text-muted-foreground">This invite is no longer valid.</p>
      </div>
    );
  }

  const place = invite.kind === "platform" ? "AfterAdmit" : invite.school_name || "the school";

  return (
    <div className="grid min-h-dvh place-items-center bg-[#fafafa] px-4">
      <form onSubmit={(event) => void submit(event)} className="w-full max-w-md rounded-2xl border bg-white p-6">
        <Logo size="sm" />
        <h1 className="mt-6 text-[22px] font-semibold tracking-tight">Join {place}</h1>
        <p className="mt-1 text-[13.5px] text-muted-foreground">
          {invite.role_label} access for {invite.email}.
        </p>
        <div className="mt-5 space-y-1.5">
          <Label htmlFor="password">Choose a password</Label>
          <Input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-10" />
        </div>
        <Button type="submit" variant="ink" className="mt-4 w-full" disabled={busy}>
          {busy ? "Joining…" : "Accept invite"}
        </Button>
      </form>
    </div>
  );
}
