"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LayoutDashboard, Layers, LifeBuoy, Settings, UserPlus } from "lucide-react";

import { AppShell, type NavSection } from "@/components/shell/app-shell";
import { WorkspaceSkeleton } from "@/components/shell/workspace-skeleton";
import { createClient } from "@/lib/supabase/client";
import { displayName, hasPortalAccess, initials, type Profile } from "@/lib/auth-profile";
import { PROFILE_EVENT, rememberProfile, type ProfileSyncDetail } from "@/lib/profile-sync";
import { useInbox } from "@/lib/inbox";

const sections: NavSection[] = [
  {
    items: [
      { label: "Overview", href: "/university", icon: LayoutDashboard, exact: true },
      { label: "Batches", href: "/university/batches", icon: Layers },
      { label: "Invite students", href: "/university/invites", icon: UserPlus },
      { label: "Settings", href: "/university/settings", icon: Settings },
      { label: "Help & support", href: "/university/help", icon: LifeBuoy },
    ],
  },
];

export function UniversityShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [ready, setReady] = React.useState(false);
  const { items: notifications } = useInbox();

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

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_my_profile");
        if (error) throw error;
        const row = (Array.isArray(data) ? data[0] : data) as Profile | null;
        if (cancelled) return;
        if (!hasPortalAccess(row, "university_admin")) {
          if (row?.role && !row.all_portals) await supabase.auth.signOut();
          router.replace("/university/login");
          return;
        }
        setProfile(row);
        setReady(true);
      } catch {
        if (!cancelled) router.replace("/university/login");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!ready || !profile) {
    return <WorkspaceSkeleton label="Loading university workspace…" />;
  }

  rememberProfile(profile);
  const name = displayName(profile);
  const email = profile.email;
  const school = profile.school_name ?? "Your university";

  return (
    <AppShell
      role="university"
      sections={sections}
      header={
        <div className="rounded-xl border p-3">
          <div className="text-[12.5px] font-semibold">{school}</div>
          <div className="mt-1 text-[11.5px] text-muted-foreground">University admin</div>
        </div>
      }
      user={{
        name,
        email,
        initials: initials(profile),
        color: "#18181B",
        avatarUrl: profile.avatar_url,
        subtitle: school,
      }}
      notifications={notifications}
      profileHref="/university/profile"
    >
      {children}
    </AppShell>
  );
}
