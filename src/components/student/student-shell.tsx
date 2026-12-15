"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { House, Route, MessagesSquare, Mail, Store, PenSquare, LayoutGrid, LifeBuoy } from "lucide-react";

import { AppShell, type NavIcon, type NavSection } from "@/components/shell/app-shell";
import { WorkspaceSkeleton } from "@/components/shell/workspace-skeleton";
import { SpaceIcon } from "@/components/community/space-icon";
import { Button } from "@/components/ui/button";
import { StudentStoreProvider, useStudent } from "@/components/student/store";
import { StageConfetti } from "@/components/student/stage-confetti";
import { displayName, initials, isInvitedStudent } from "@/lib/auth-profile";
import { createClient } from "@/lib/supabase/client";
import { loadSpaces } from "@/lib/community-live";
import type { Community } from "@/lib/community-data";
import { useInbox } from "@/lib/inbox";

function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready, profile, stats, programDates } = useStudent();
  const [joinedIds, setJoinedIds] = React.useState<string[]>([]);
  const [spaces, setSpaces] = React.useState<Community[]>([]);
  const { items: notifications, unreadMessages } = useInbox();

  React.useEffect(() => {
    if (!ready) return;
    if (profile && !profile.all_portals && !profile.onboarding_completed_at) {
      router.replace("/onboarding");
    }
  }, [ready, profile, router]);

  React.useEffect(() => {
    (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: memberships } = await supabase
        .from("community_members")
        .select("space_id")
        .eq("user_id", user.id);
      if (memberships?.length) {
        setJoinedIds(memberships.map((m) => m.space_id));
      }

      const { data: convos } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", user.id);
      void convos;
    })();
  }, [ready]);

  React.useEffect(() => {
    void loadSpaces().then(setSpaces);
  }, []);

  if (!ready) {
    return <WorkspaceSkeleton label="Loading your student workspace…" />;
  }

  const joined = spaces.filter((c) => joinedIds.includes(c.id) || c.joined);

  const sections: NavSection[] = [
    {
      items: [
        { label: "Home", href: "/student", icon: House, exact: true },
        { label: "Roadmap", href: "/student/roadmap", icon: Route, badge: `${stats.done}/${stats.total}` },
        { label: "Community", href: "/student/community", icon: MessagesSquare },
        { label: "Messages", href: "/student/messages", icon: Mail, badge: unreadMessages || undefined },
        { label: "Marketplace", href: "/student/marketplace", icon: Store },
        { label: "Help & support", href: "/student/help", icon: LifeBuoy },
      ],
    },
    {
      label: "Your spaces",
      items: [
        ...joined.map((c) => ({
          label: c.name,
          href: `/student/community/c/${c.id}`,
          icon: (() => {
            const Icon: NavIcon = () => <SpaceIcon community={c} size={18} />;
            return Icon;
          })(),
        })),
        { label: "Browse all spaces", href: "/student/community/spaces", icon: LayoutGrid },
      ],
    },
  ];

  const name = profile ? displayName(profile) : "Student";
  const email = profile?.email ?? "";
  const home = profile?.home_city || profile?.home_country || "Student";

  const header = (
    <Link href="/student/profile" className="block rounded-xl border p-3 transition-colors hover:bg-[#fcfcfc]">
      <div className="truncate text-[13px] font-semibold tracking-tight text-ink">{profile?.school_name || "Your university"}</div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
        <span className="truncate">{programDates?.program || profile?.program || "Program not set"}</span>
        <span className="shrink-0 font-medium text-foreground">{programDates?.batch_name || profile?.intake || "No batch"}</span>
      </div>
    </Link>
  );

  return (
    <AppShell
      role="student"
      sections={sections}
      header={header}
      user={{
        name,
        email,
        verified: isInvitedStudent(profile),
        initials: profile ? initials(profile) : "ST",
        color: profile?.avatar_color || "#FF4500",
        avatarUrl: profile?.avatar_url,
        subtitle: `${profile?.program || "MBA"} · ${home}`,
      }}
      notifications={notifications}
      profileHref="/student/profile"
      mobileNav={[
        { label: "Home", href: "/student", icon: House, exact: true },
        { label: "Roadmap", href: "/student/roadmap", icon: Route },
        { label: "Community", href: "/student/community", icon: MessagesSquare },
        { label: "Messages", href: "/student/messages", icon: Mail, badge: unreadMessages || undefined },
        { label: "Market", href: "/student/marketplace", icon: Store },
      ]}
      topAction={
        <Button asChild size="sm" variant="ghost" className="hidden text-muted-foreground hover:text-foreground sm:inline-flex">
          <Link href="/student/community/submit">
            <PenSquare className="size-4" /> Create post
          </Link>
        </Button>
      }
    >
      <StageConfetti />
      {children}
    </AppShell>
  );
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  return (
    <StudentStoreProvider>
      <Shell>{children}</Shell>
    </StudentStoreProvider>
  );
}
