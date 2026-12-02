"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Plus, Users, ShieldCheck, Home, Globe, Sparkles, MapPin } from "lucide-react";

import { cn, compactNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CommunityIcon } from "@/components/community/post-card";
import { type Community, type Post } from "@/lib/community-data";
import { loadSpaces } from "@/lib/community-live";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

export type Sort = "best" | "hot" | "new" | "top";

function ageInHours(t: string) {
  if (t === "just now") return 0;
  const n = parseInt(t);
  if (t.endsWith("h")) return n;
  if (t.endsWith("d")) return n * 24;
  if (t.endsWith("w")) return n * 168;
  return 0;
}

export function sortPosts(list: Post[], sort: Sort) {
  const sorted = [...list];
  if (sort === "new") sorted.sort((a, b) => ageInHours(a.time) - ageInHours(b.time));
  else if (sort === "top") sorted.sort((a, b) => b.votes - a.votes);
  else if (sort === "hot") sorted.sort((a, b) => b.votes / (ageInHours(b.time) + 2) - a.votes / (ageInHours(a.time) + 2));
  else sorted.sort((a, b) => b.votes + b.comments * 3 - (a.votes + a.comments * 3));
  return sorted.sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
}

export function SortBar({ sort, onChange }: { sort: Sort; onChange: (s: Sort) => void }) {
  const items: { k: Sort; l: string }[] = [
    { k: "best", l: "For you" },
    { k: "new", l: "Latest" },
    { k: "hot", l: "Trending" },
    { k: "top", l: "Most helpful" },
  ];
  return (
    <div className="flex items-center gap-5 border-b">
      {items.map((it) => (
        <button
          key={it.k}
          onClick={() => onChange(it.k)}
          className={cn(
            "relative h-10 text-[13px] font-medium transition-colors",
            sort === it.k ? "text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:bg-ink" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {it.l}
        </button>
      ))}
    </div>
  );
}

const prompts = [
  { l: "Find roommates", i: Users },
  { l: "Visa question", i: Globe },
  { l: "Housing tip", i: Home },
  { l: "Plan a meetup", i: MapPin },
];

export function CreatePostBar({ community }: { community?: string }) {
  const href = `/student/community/submit${community ? `?c=${community}` : ""}`;
  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-muted text-[12px] font-semibold text-muted-foreground">You</span>
        <Link href={href} className="flex h-10 flex-1 items-center rounded-xl bg-muted/70 px-4 text-[13.5px] text-muted-foreground transition-colors hover:bg-muted">
          Ask your class anything…
        </Link>
        <Button asChild variant="ink" size="sm" className="hidden sm:inline-flex">
          <Link href={href}>Post</Link>
        </Button>
      </div>
      {!community && (
        <div className="mt-3 flex gap-1.5 overflow-x-auto scrollbar-none sm:flex-wrap sm:pl-12">
          {prompts.map((p) => (
            <Link
              key={p.l}
              href="/student/community/submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium text-muted-foreground transition-colors hover:border-[#d4d4d8] hover:text-foreground"
            >
              <p.i className="size-3.5" /> {p.l}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function JoinButton({ community, size = "sm" }: { community: Community; size?: "sm" | "xs" }) {
  const [joined, setJoined] = React.useState(community.joined);
  return (
    <Button
      size={size}
      variant={joined ? "outline" : "ink"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const next = !joined;
        setJoined(next);
        void (async () => {
          try {
            const supabase = createClient();
            const {
              data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Sign in to join spaces");
            const query = supabase.from("community_members");
            const { error } = next
              ? await query.upsert({ user_id: user.id, space_id: community.id })
              : await query.delete().eq("user_id", user.id).eq("space_id", community.id);
            if (error) throw error;
            toast(next ? `Joined ${community.name}` : `Left ${community.name}`);
          } catch (err) {
            setJoined(!next);
            toast.error(publicError(err, "Could not update membership"));
          }
        })();
      }}
    >
      {joined ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
      {joined ? "Joined" : "Join"}
    </Button>
  );
}

export function SpaceFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [spaces, setSpaces] = React.useState<Community[]>([]);
  React.useEffect(() => {
    void loadSpaces().then(setSpaces);
  }, []);
  return (
    <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
      <button
        onClick={() => onChange("all")}
        className={cn(
          "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition-colors",
          value === "all" ? "border-ink bg-ink text-white" : "bg-white text-muted-foreground hover:border-[#d4d4d8] hover:text-foreground",
        )}
      >
        <Sparkles className="size-3.5" /> All spaces
      </button>
      {spaces.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.id)}
          className={cn(
            "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border py-0 pl-1 pr-3 text-[12.5px] font-medium transition-colors",
            value === c.id ? "border-ink bg-ink text-white" : "bg-white text-muted-foreground hover:border-[#d4d4d8] hover:text-foreground",
          )}
        >
          <CommunityIcon id={c.id} name={c.name} size={22} />
          {c.name}
        </button>
      ))}
    </div>
  );
}

export function RightRail() {
  const [spaces, setSpaces] = React.useState<Community[]>([]);
  React.useEffect(() => {
    void loadSpaces().then(setSpaces);
  }, []);
  return (
    <aside className="hidden space-y-4 lg:block">
      <div className="rounded-2xl border bg-white p-2">
        <div className="flex items-center justify-between px-3 pb-1 pt-2.5">
          <span className="text-[13px] font-semibold">Spaces</span>
          <Link href="/student/community/spaces" className="text-[12px] font-medium text-muted-foreground hover:text-foreground">
            See all {spaces.length}
          </Link>
        </div>
        {spaces.length ? (
          <ul>
            {spaces.map((c) => (
              <li key={c.id}>
                <Link href={`/student/community/c/${c.id}`} className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[#fafafa]">
                  <CommunityIcon id={c.id} name={c.name} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium">{c.name}</div>
                    <div className="text-[11.5px] text-muted-foreground">{compactNumber(c.members)} members</div>
                  </div>
                  {c.joined ? <Check className="size-4 text-subtle" /> : <span className="text-[12px] font-medium text-primary">Join</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-4 text-[12.5px] text-muted-foreground">No spaces yet.</p>
        )}
      </div>

      <div className="flex gap-2.5 rounded-2xl border bg-white p-4 text-[12px] leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" />
        <span>Only admitted students can see Spaces. Your university can&apos;t read posts or messages.</span>
      </div>
    </aside>
  );
}
