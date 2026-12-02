"use client";

import * as React from "react";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { displayName, initials, type Profile } from "@/lib/auth-profile";
import { initialsAvatar } from "@/lib/avatar";
import { uploadAvatar } from "@/lib/storage";
import { publishProfile } from "@/lib/profile-sync";
import { TwoFactorCard } from "@/components/account/two-factor";
import { SignOutEverywhere, loginHrefForRole } from "@/components/account/sign-out-everywhere";
import { publicError } from "@/lib/error-text";

export function AccountCard() {
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [photo, setPhoto] = React.useState<string | null>(null);
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  React.useEffect(() => {
    void (async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("get_my_profile");
      if (error) {
        toast.error(publicError(error, "Something went wrong. Please try again."));
        return;
      }
      const row = (Array.isArray(data) ? data[0] : data) as Profile | null;
      setProfile(row);
      setFirstName(row?.first_name ?? "");
      setLastName(row?.last_name ?? "");
      setPhoto(row?.avatar_url ?? null);
    })();
  }, []);

  const saveName = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({ first_name: firstName.trim(), last_name: lastName.trim(), updated_at: new Date().toISOString() })
        .eq("id", profile.id);
      if (error) throw error;
      publishProfile({ firstName: firstName.trim(), lastName: lastName.trim() });
      toast.success("Name saved");
    } catch (err) {
      toast.error(publicError(err, "Could not save name"));
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async () => {
    if (password.length < 8) {
      toast.error("Use at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirm("");
      toast.success("Password updated");
    } catch (err) {
      toast.error(publicError(err, "Could not update password"));
    } finally {
      setSaving(false);
    }
  };

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(file);
      setPhoto(url);
      publishProfile({ avatarUrl: url });
      toast.success("Photo updated");
    } catch (err) {
      toast.error(publicError(err, "Could not upload photo"));
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async () => {
    if (!profile) return;
    setUploading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").update({ avatar_url: null, updated_at: new Date().toISOString() }).eq("id", profile.id);
      if (error) throw error;
      setPhoto(null);
      publishProfile({ avatarUrl: null });
      toast.success("Photo removed");
    } catch (err) {
      toast.error(publicError(err, "Could not remove photo"));
    } finally {
      setUploading(false);
    }
  };

  const shownName = `${firstName} ${lastName}`.trim() || (profile ? displayName(profile) : "Your name");

  return (
    <>
    <section className="overflow-hidden rounded-2xl border bg-white">
      <div className="border-b px-6 py-4">
        <h2 className="text-[14.5px] font-semibold tracking-tight">Your account</h2>
        <p className="mt-0.5 text-[12.5px] text-muted-foreground">This is the name and login for your AfterAdmit workspace.</p>
      </div>

      <div className="flex flex-col gap-4 px-6 py-5 sm:flex-row sm:items-center">
        <Avatar className="size-16">
          <AvatarImage
            src={photo || initialsAvatar(profile ? displayName(profile) : "AfterAdmit")}
            alt=""
            className="object-cover"
          />
          <AvatarFallback className="bg-ink text-[15px] text-white">{profile ? initials(profile) : "—"}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold tracking-tight text-ink">{shownName}</div>
          <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">{profile?.email ?? "Signed-in email"}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <Label htmlFor="account-photo" className="inline-flex h-8 cursor-pointer items-center rounded-lg border px-3 text-[13px] font-medium hover:bg-muted">
            {uploading ? "Uploading…" : photo ? "Change photo" : "Upload photo"}
          </Label>
          {photo ? (
            <button
              type="button"
              className="inline-flex h-8 items-center rounded-lg px-2.5 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground"
              disabled={uploading}
              onClick={() => void removePhoto()}
            >
              Remove
            </button>
          ) : null}
          <input
            id="account-photo"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(event) => {
              void onPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      <div className="border-t px-6 py-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-[13px] font-medium">Name</div>
            <p className="mt-0.5 text-[12px] text-muted-foreground">Shown in the sidebar and on anything you publish.</p>
          </div>
          <Button variant="ink" size="sm" className="shrink-0" disabled={saving || !profile} onClick={() => void saveName()}>
            Save name
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="account-first">First name</Label>
            <Input id="account-first" value={firstName} onChange={(event) => setFirstName(event.target.value)} autoComplete="given-name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="account-last">Last name</Label>
            <Input id="account-last" value={lastName} onChange={(event) => setLastName(event.target.value)} autoComplete="family-name" />
          </div>
        </div>
      </div>

      <div className="border-t px-6 py-5">
        <div className="mb-4">
          <div className="text-[13px] font-medium">Password</div>
          <p className="mt-0.5 text-[12px] text-muted-foreground">At least 8 characters. The eye shows what you typed.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField id="account-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" />
          <PasswordField id="account-confirm" label="Confirm password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
        </div>
        <div className="mt-4 flex justify-end">
          <Button variant="outline" size="sm" disabled={saving || !password} onClick={() => void savePassword()}>
            Change password
          </Button>
        </div>
      </div>
    </section>
    <TwoFactorCard />
    <div className="mt-5">
      <SignOutEverywhere loginHref={loginHrefForRole(profile?.role)} />
    </div>
    </>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          className="pr-10"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}
