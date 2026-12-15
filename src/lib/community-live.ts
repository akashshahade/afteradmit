import type { Comment, Community, Member, Post } from "@/lib/community-data";
import { createClient } from "@/lib/supabase/client";

const COLORS = ["#0F766E", "#2563EB", "#B45309", "#7C3AED", "#DB2777", "#059669", "#DC2626"];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function memberFromProfile(row: {
  id: string;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string | null;
  program: string | null;
  home_city?: string | null;
  home_country?: string | null;
  hometown?: string | null;
  avatar_color?: string | null;
  avatar_url?: string | null;
  handle?: string | null;
  school_name?: string | null;
  requested_role?: string | null;
  role?: string | null;
}): Member {
  const name =
    row.full_name?.trim() ||
    `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() ||
    "Student";
  const color = row.avatar_color || COLORS[row.id.charCodeAt(0) % COLORS.length];
  const handle =
    row.handle ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .slice(0, 16) ||
    "student";
  return {
    id: row.id,
    name,
    handle,
    initials: initials(name) || "ST",
    color,
    program: row.program ?? "",
    from: row.hometown || row.home_city || row.home_country || "",
    photo: row.avatar_url ?? undefined,
    verified: row.role && row.role !== "student" ? false : Boolean(row.school_name) && row.requested_role !== "student",
  };
}

function relativeTime(iso: string) {
  const ageMs = Date.now() - new Date(iso).getTime();
  const hours = Math.max(1, Math.round(ageMs / 3_600_000));
  return hours < 24 ? `${hours}h` : `${Math.round(hours / 24)}d`;
}

function mapDbPost(row: {
  id: string;
  space_id: string;
  author_id: string;
  title: string;
  body: string | null;
  flair: string | null;
  flair_color: string | null;
  milestone_id: string | null;
  created_at: string;
  vote_score: number | null;
  pinned: boolean | null;
  locked?: boolean | null;
  image_url?: string | null;
  comment_count?: number | null;
  poll_options?: unknown;
  poll_votes?: Record<string, number> | null;
}): Post {
  const poll = pollFrom(row.poll_options, row.poll_votes);
  return {
    id: row.id,
    community: row.space_id,
    author: row.author_id,
    title: row.title,
    body: row.body ?? "",
    flair: row.flair ?? "Discussion",
    flairColor: row.flair_color ?? "#0F766E",
    milestone: row.milestone_id ?? undefined,
    votes: row.vote_score ?? 0,
    comments: row.comment_count ?? 0,
    time: relativeTime(row.created_at),
    pinned: !!row.pinned,
    locked: !!row.locked,
    imageUrl: row.image_url ?? undefined,
    poll,
  };
}

function pollFrom(options: unknown, votes: Record<string, number> | null | undefined): Post["poll"] {
  if (!Array.isArray(options) || options.length === 0) return undefined;
  const counts = new Array(options.length).fill(0);
  for (const value of Object.values(votes ?? {})) {
    if (typeof value === "number" && value >= 0 && value < counts.length) counts[value] += 1;
  }
  const total = counts.reduce((sum, count) => sum + count, 0);
  return {
    options: options.map((option, index) => ({
      label: typeof option === "string" ? option : String((option as { label?: string })?.label ?? `Option ${index + 1}`),
      votes: counts[index] ?? 0,
    })),
    total,
  };
}

export async function loadSpaces(): Promise<Community[]> {
  const supabase = createClient();
  const { data: spaces, error } = await supabase
    .from("community_spaces")
    .select("id, name, title, description, color, emoji, cover_url, avatar_url, rules, restricted")
    .order("name");

  if (error || !spaces?.length) return [];

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let joined = new Set<string>();
  if (user) {
    const { data: memberships } = await supabase
      .from("community_members")
      .select("space_id")
      .eq("user_id", user.id);
    joined = new Set((memberships ?? []).map((m) => m.space_id));
  }

  const counts = await Promise.all(
    spaces.map(async (s) => {
      const { count } = await supabase
        .from("community_members")
        .select("*", { count: "exact", head: true })
        .eq("space_id", s.id);
      return [s.id, count ?? 0] as const;
    }),
  );
  const countMap = Object.fromEntries(counts);

  return spaces.map((s) => {
    return {
      id: s.id,
      name: s.name,
      title: s.title ?? "",
      description: s.description ?? "",
      color: s.color || "#18181B",
      emoji: s.emoji || s.name.slice(0, 1) || "C",
      members: countMap[s.id] ?? 0,
      online: 0,
      joined: joined.has(s.id),
      rules: Array.isArray(s.rules) && s.rules.length ? s.rules.map(String) : ["Be kind", "No spam"],
      cover: s.cover_url || undefined,
      avatarUrl: s.avatar_url ?? undefined,
      restricted: !!s.restricted,
    } satisfies Community;
  });
}

export async function loadCommunityFeed(spaceId?: string): Promise<{
  posts: Post[];
  members: Record<string, Member>;
}> {
  const supabase = createClient();
  let q = supabase
    .from("community_posts")
    .select("id, space_id, author_id, title, body, flair, flair_color, milestone_id, created_at, vote_score, pinned, locked, image_url, poll_options, poll_votes")
    .is("removed_at", null)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (spaceId) q = q.eq("space_id", spaceId);

  const { data: rows, error } = await q;
  if (error) return { posts: [], members: {} };
  const filters = await supabase.rpc("my_feed_filters");
  const hidden = new Set<string>(((filters.data as { hidden?: string[] } | null)?.hidden ?? []).map(String));
  const muted = new Set<string>(((filters.data as { muted?: string[] } | null)?.muted ?? []).map(String));
  const visible = (rows ?? []).filter((row) => !hidden.has(row.id) && !muted.has(row.author_id));
  if (!visible.length) return { posts: [], members: {} };

  const postIds = visible.map((r) => r.id);
  const { data: commentRows } = await supabase
    .from("community_comments")
    .select("post_id")
    .in("post_id", postIds);
  const commentCounts: Record<string, number> = {};
  for (const c of commentRows ?? []) {
    commentCounts[c.post_id] = (commentCounts[c.post_id] ?? 0) + 1;
  }

  const authorIds = [...new Set(visible.map((r) => r.author_id))];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, program, home_city, home_country, avatar_color, avatar_url, handle, school_name, requested_role, role")
    .in("id", authorIds);

  const members: Record<string, Member> = {};
  for (const p of profiles ?? []) {
    members[p.id] = memberFromProfile(p);
  }
  for (const id of authorIds) {
    if (!members[id]) {
      members[id] = memberFromProfile({
        id,
        first_name: "Classmate",
        last_name: "",
        program: null,
        home_city: null,
        home_country: null,
      });
    }
  }

  return {
    posts: visible.map((r) => mapDbPost({ ...r, comment_count: commentCounts[r.id] ?? 0 })),
    members,
  };
}

export async function loadPost(postId: string): Promise<{
  post: Post | null;
  comments: Comment[];
  members: Record<string, Member>;
}> {
  const supabase = createClient();
  const { data: row } = await supabase
    .from("community_posts")
    .select("id, space_id, author_id, title, body, flair, flair_color, milestone_id, created_at, vote_score, pinned, locked, image_url, poll_options, poll_votes, removed_at")
    .eq("id", postId)
    .maybeSingle();

  if (!row || row.removed_at) return { post: null, comments: [], members: {} };

  const { data: commentRows } = await supabase
    .from("community_comments")
    .select("id, post_id, author_id, parent_id, body, vote_score, created_at, removed_at, edited_at")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });

  const authorIds = [...new Set([row.author_id, ...(commentRows ?? []).map((c) => c.author_id)])];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, program, home_city, home_country, avatar_color, avatar_url, handle, school_name, requested_role, role")
    .in("id", authorIds);

  const members: Record<string, Member> = {};
  for (const p of profiles ?? []) members[p.id] = memberFromProfile(p);

  const comments: Comment[] = (commentRows ?? [])
    .filter((c) => !c.parent_id)
    .map((c) => ({
      id: c.id,
      author: c.author_id,
      body: c.removed_at ? "" : c.body,
      time: relativeTime(c.created_at),
      votes: c.vote_score ?? 0,
      removed: !!c.removed_at,
      edited: !!c.edited_at,
      replies: (commentRows ?? [])
        .filter((r) => r.parent_id === c.id)
        .map((r) => ({
          id: r.id,
          author: r.author_id,
          body: r.removed_at ? "" : r.body,
          time: relativeTime(r.created_at),
          votes: r.vote_score ?? 0,
          removed: !!r.removed_at,
          edited: !!r.edited_at,
        })),
    }));

  return {
    post: mapDbPost({ ...row, comment_count: commentRows?.length ?? 0 }),
    comments,
    members,
  };
}

export async function addComment(postId: string, body: string, parentId?: string) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to comment");

  const { error } = await supabase.from("community_comments").insert({
    post_id: postId,
    author_id: user.id,
    body: body.trim(),
    parent_id: parentId ?? null,
  });
  if (error) throw error;
}

export async function voteOnPost(postId: string, delta: 1 | -1) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sign in to vote");

  const { data, error } = await supabase.rpc("vote_on_post", {
    p_post_id: postId,
    p_value: delta,
  });
  if (error) throw error;
  return typeof data === "number" ? data : undefined;
}

export type CommunityViewer = { id: string; admin: boolean; moderatorSpaces: string[] };

let viewerRequest: Promise<CommunityViewer | null> | null = null;

export async function loadViewer(): Promise<CommunityViewer | null> {
  viewerRequest ??= fetchViewer();
  return viewerRequest;
}

async function fetchViewer(): Promise<CommunityViewer | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const [{ data: profile }, { data: mods }] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase.from("community_members").select("space_id").eq("user_id", user.id).eq("role", "moderator"),
  ]);
  return {
    id: user.id,
    admin: profile?.role === "admin",
    moderatorSpaces: (mods ?? []).map((row) => row.space_id),
  };
}

export function canModerate(viewer: CommunityViewer | null, spaceId: string) {
  return !!viewer && (viewer.admin || viewer.moderatorSpaces.includes(spaceId));
}

export async function moderatePost(postId: string, patch: { pinned?: boolean; locked?: boolean; removed?: boolean }) {
  const supabase = createClient();
  const { error } = await supabase.rpc("moderate_post", {
    p_post_id: postId,
    p_pinned: patch.pinned ?? null,
    p_locked: patch.locked ?? null,
    p_removed: patch.removed ?? null,
  });
  if (error) throw error;
}

export async function updateOwnPost(postId: string, title: string, body: string) {
  const supabase = createClient();
  const { error } = await supabase.from("community_posts").update({ title, body }).eq("id", postId);
  if (error) throw error;
}

export async function deleteOwnPost(postId: string) {
  const supabase = createClient();
  const { error } = await supabase.from("community_posts").delete().eq("id", postId);
  if (error) throw error;
}

export async function updateOwnComment(commentId: string, body: string) {
  const supabase = createClient();
  const { error } = await supabase
    .from("community_comments")
    .update({ body, edited_at: new Date().toISOString() })
    .eq("id", commentId);
  if (error) throw error;
}

export async function deleteOwnComment(commentId: string) {
  const supabase = createClient();
  const { error } = await supabase.from("community_comments").delete().eq("id", commentId);
  if (error) throw error;
}

export async function setCommentRemoved(commentId: string, removed: boolean) {
  const supabase = createClient();
  const { error } = await supabase.rpc("moderate_comment", { p_comment_id: commentId, p_removed: removed });
  if (error) throw error;
}

export async function voteOnComment(commentId: string, value: 1 | -1) {
  const supabase = createClient();
  const { error } = await supabase.rpc("vote_on_comment", { p_comment_id: commentId, p_value: value });
  if (error) throw error;
}

export async function voteOnPoll(postId: string, option: number) {
  const supabase = createClient();
  const { error } = await supabase.rpc("vote_on_poll", { p_post_id: postId, p_option: option });
  if (error) throw error;
}

export async function setSpacePhoto(spaceId: string, kind: "cover" | "avatar", url: string) {
  const supabase = createClient();
  const patch = kind === "cover" ? { cover_url: url } : { avatar_url: url };
  const { error } = await supabase.from("community_spaces").update(patch).eq("id", spaceId);
  if (error) throw error;
}

export async function loadSpaceModerators(spaceId: string): Promise<Member[]> {
  const supabase = createClient();
  const { data: rows } = await supabase
    .from("community_members")
    .select("user_id")
    .eq("space_id", spaceId)
    .eq("role", "moderator");
  const ids = (rows ?? []).map((row) => row.user_id);
  if (!ids.length) return [];
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, program, home_city, home_country, avatar_color, avatar_url, handle, school_name, requested_role, role")
    .in("id", ids);
  return (profiles ?? []).map((profile) => ({
    ...memberFromProfile(profile),
    role: profile.role === "admin" ? "staff" : "mod",
  }));
}
