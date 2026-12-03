"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { LayoutDashboard, Store, MousePointerClick, CreditCard, Building, Plus, LifeBuoy } from "lucide-react";

import { AppShell, type NavSection } from "@/components/shell/app-shell";
import { WorkspaceSkeleton } from "@/components/shell/workspace-skeleton";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { displayName, hasPortalAccess, initials, type Profile } from "@/lib/auth-profile";
import { PROFILE_EVENT, rememberProfile, type ProfileSyncDetail } from "@/lib/profile-sync";
import { useInbox } from "@/lib/inbox";
import { publicError } from "@/lib/error-text";

const sections: NavSection[] = [
  { items: [{ label: "Overview", href: "/partner", icon: LayoutDashboard, exact: true }] },
  {
    label: "Manage",
    items: [
      { label: "Listings", href: "/partner/listings", icon: Store },
      { label: "Leads", href: "/partner/leads", icon: MousePointerClick },
      { label: "Billing", href: "/partner/billing", icon: CreditCard },
    ],
  },
  { label: "Company", items: [
      { label: "Company profile", href: "/partner/settings", icon: Building },
      { label: "Help & support", href: "/partner/help", icon: LifeBuoy },
    ] },
];

export function PartnerShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [orgName, setOrgName] = React.useState("Partner");
  const [ready, setReady] = React.useState(false);
  const { items: notifications } = useInbox();

  React.useEffect(() => {
    void (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_my_profile");
        if (error) throw error;
        const row = (Array.isArray(data) ? data[0] : data) as Profile | null;
        if (!row || !hasPortalAccess(row, "partner")) {
          await supabase.auth.signOut();
          toast.error("Partner access required");
          router.replace("/login");
          return;
        }
        setProfile(row);
        if (row.partner_org_id) {
          const { data: org } = await supabase
            .from("partner_orgs")
            .select("name")
            .eq("id", row.partner_org_id)
            .maybeSingle();
          if (org?.name) setOrgName(org.name);
        }
      } catch (e) {
        toast.error(publicError(e, "Could not load partner session"));
        router.replace("/login");
      } finally {
        setReady(true);
      }
    })();
  }, [router]);

  React.useEffect(() => {
    const onProfile = (event: Event) => {
      const detail = (event as CustomEvent<ProfileSyncDetail>).detail;
      setProfile((current) =>
        current
          ? {
              ...current,
              avatar_url: detail.avatarUrl === undefined ? current.avatar_url : detail.avatarUrl,
              first_name: detail.firstName ?? current.first_name,
              last_name: detail.lastName ?? current.last_name,
            }
          : current,
      );
    };
    window.addEventListener(PROFILE_EVENT, onProfile);
    return () => window.removeEventListener(PROFILE_EVENT, onProfile);
  }, []);

  if (!ready || !profile) {
    return <WorkspaceSkeleton label="Loading partner workspace…" />;
  }

  rememberProfile(profile);

  return (
    <AppShell
      role="partner"
      sections={sections}
      header={
        <div className="flex items-center gap-2.5 rounded-xl border p-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-ink text-[11px] font-bold text-white">
            {orgName.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-semibold">{orgName}</div>
            <div className="text-[11.5px] text-muted-foreground">Verified partner</div>
          </div>
        </div>
      }
      user={{
        name: displayName(profile),
        email: profile.email,
        initials: initials(profile),
        color: profile.avatar_color || "#FF4500",
        avatarUrl: profile.avatar_url,
        subtitle: "Partner",
      }}
      notifications={notifications}
      profileHref="/partner/settings"
      billingHref="/partner/billing"
      topAction={
        <Button asChild size="sm" className="hidden sm:inline-flex">
          <Link href="/partner/listings?new=1">
            <Plus className="size-4" /> New listing
          </Link>
        </Button>
      }
    >
      {children}
    </AppShell>
  );
}
