"use client";

import * as React from "react";
import Link from "next/link";
import { notFound, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Lock, MessageSquare, Pin, Route, Share, ArrowUpRight } from "lucide-react";
import { ShareMenu } from "@/components/community/share-menu";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { VotePill } from "@/components/community/vote";
import { ContentMenu } from "@/components/community/content-menu";
import { Flair, Poll, RoleBadge, SpaceChip, UserAvatar } from "@/components/community/post-card";
import { VerifiedMark } from "@/components/student/verified-mark";
import { CommentComposer, CommentThread } from "@/components/community/comment-thread";
import { JoinButton } from "@/components/community/feed";
import { SpaceIcon } from "@/components/community/space-icon";
import type { Comment, Community, Member, Post } from "@/lib/community-data";
import {
  addComment,
  canModerate,
  deleteOwnComment,
  deleteOwnPost,
  loadPost,
  loadSpaces,
  loadViewer,
  moderatePost,
  setCommentRemoved,
  updateOwnComment,
  updateOwnPost,
  type CommunityViewer,
} from "@/lib/community-live";
import { milestones } from "@/lib/data";
import { LogoLoader } from "@/components/brand/logo";
import { publicError } from "@/lib/error-text";

function PostDetail({ id }: { id: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [post, setPost] = React.useState<Post | null | undefined>(undefined);
  const [community, setCommunity] = React.useState<Community | null>(null);
  const [members, setMembers] = React.useState<Record<string, Member>>({});
  const [viewer, setViewer] = React.useState<CommunityViewer | null>(null);
  const [editing, setEditing] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [thread, setThread] = React.useState<Comment[]>([]);
  const [pinned, setPinned] = React.useState(false);
  const [locked, setLocked] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [loaded, spaces, who] = await Promise.all([loadPost(id), loadSpaces(), loadViewer()]);
      if (cancelled) return;
      setViewer(who);
      setMembers(loaded.members);
      setThread(loaded.comments);
      setPost(loaded.post);
      if (loaded.post) {
        setTitle(loaded.post.title);
        setBody(loaded.post.body);
        setPinned(!!loaded.post.pinned);
        setLocked(!!loaded.post.locked);
        setCommunity(spaces.find((space) => space.id === loaded.post?.community) ?? null);
        if (params.get("edit") === "1" && who?.id === loaded.post.author) setEditing(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, params]);

  if (post === undefined) {
    return <LogoLoader className="min-h-[40vh]" />;
  }
  if (!post) notFound();

  const author = members[post.author] ?? {
    id: post.author,
    name: "Classmate",
    handle: "classmate",
    initials: "CL",
    color: "#18181B",
    program: "",
    from: "",
  };
  const isOwn = viewer?.id === post.author;
  const isMod = canModerate(viewer, post.community);
  const ms = post.milestone ? milestones.find((item) => item.id === post.milestone) : undefined;

  const reply = async (parentId: string, text: string) => {
    await addComment(post.id, text, parentId === post.id ? undefined : parentId);
    const fresh = await loadPost(post.id);
    setThread(fresh.comments);
    setMembers((current) => ({ ...current, ...fresh.members }));
    toast.success(parentId === post.id ? "Comment posted" : "Reply posted");
  };

  return (
    <div className="mx-auto grid w-full max-w-[1120px] grid-cols-1 gap-6 px-4 py-8 md:px-8 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="icon-sm" onClick={() => router.back()} aria-label="Back">
            <ArrowLeft className="size-4" />
          </Button>
          <SpaceChip id={post.community} name={community?.name} />
          <span className="text-[12px] text-subtle">· {post.time} ago</span>
          <div className="ml-auto flex items-center gap-2">
            {pinned && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11.5px] font-medium">
                <Pin className="size-3" /> Pinned
              </span>
            )}
            {locked && (
              <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-warning">
                <Lock className="size-3.5" /> Locked
              </span>
            )}
            <ContentMenu
              kind="post"
              isOwn={isOwn}
              isMod={isMod}
              author={author.name}
              postId={post.id}
              authorId={post.author}
              spaceId={post.community}
              actions={{
                pinned,
                locked,
                onEdit: () => setEditing(true),
                onDelete: () => {
                  void deleteOwnPost(post.id).then(
                    () => {
                      toast("Post deleted");
                      router.push("/student/community");
                    },
                    (err) => toast.error(publicError(err, "Could not delete the post")),
                  );
                },
                onRemove: () => {
                  void moderatePost(post.id, { removed: true }).then(
                    () => {
                      toast("Post removed by moderator");
                      router.push(`/student/community/c/${post.community}`);
                    },
                    (err) => toast.error(publicError(err, "Could not remove the post")),
                  );
                },
                onPin: () => {
                  const next = !pinned;
                  setPinned(next);
                  void moderatePost(post.id, { pinned: next }).catch((err) => {
                    setPinned(!next);
                    toast.error(publicError(err, "Could not pin the post"));
                  });
                },
                onLock: () => {
                  const next = !locked;
                  setLocked(next);
                  void moderatePost(post.id, { locked: next }).catch((err) => {
                    setLocked(!next);
                    toast.error(publicError(err, "Could not lock replies"));
                  });
                },
              }}
            />
          </div>
        </div>

        {editing ? (
          <div className="mt-5 space-y-3">
            <Input value={title} onChange={(event) => setTitle(event.target.value)} className="h-11 text-[15px] font-semibold" />
            <Textarea value={body} onChange={(event) => setBody(event.target.value)} className="min-h-40 text-[14px]" />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setTitle(post.title); setBody(post.body); setEditing(false); }}>
                Cancel
              </Button>
              <Button
                variant="ink"
                size="sm"
                onClick={() => {
                  void updateOwnPost(post.id, title.trim(), body.trim()).then(
                    () => {
                      setPost({ ...post, title: title.trim(), body: body.trim() });
                      setEditing(false);
                      toast.success("Post updated");
                    },
                    (err) => toast.error(publicError(err, "Could not update the post")),
                  );
                }}
              >
                Save changes
              </Button>
            </div>
          </div>
        ) : (
          <>
            <h1 className="mt-5 text-[24px] font-semibold leading-tight tracking-[-0.025em] text-ink">{title}</h1>
            <div className="mt-4 flex items-center gap-3">
              <UserAvatar member={author} size={36} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                  {author.name} {author.verified ? <VerifiedMark /> : null} <RoleBadge member={author} />
                </div>
                <div className="text-[12px] text-muted-foreground">
                  {[author.program, author.from].filter(Boolean).join(" · ") || author.handle}
                </div>
              </div>
            </div>
            <p className="mt-5 whitespace-pre-line text-[14.5px] leading-[1.7] text-[#27272a]">{body}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Flair label={post.flair} color={post.flairColor} />
            </div>
          </>
        )}

        {post.imageUrl && <img src={post.imageUrl} alt="" className="mt-4 max-h-96 w-full rounded-xl object-cover" />}
        {post.poll && <Poll poll={post.poll} postId={post.id} />}

        {ms && (
          <Link href={`/student/roadmap?m=${ms.id}`} className="mt-4 flex items-center gap-3 rounded-xl border p-3 transition-colors hover:border-[#d4d4d8]">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <Route className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11.5px] text-muted-foreground">Linked milestone</div>
              <div className="truncate text-[13px] font-medium">{ms.title}</div>
            </div>
            <ArrowUpRight className="size-4 text-subtle" />
          </Link>
        )}

        <div className="mt-5 flex items-center gap-2 border-y py-3">
          <VotePill initial={post.votes} postId={post.id} />
          <span className="inline-flex h-8 items-center gap-1.5 px-2.5 text-[12.5px] font-medium text-muted-foreground">
            <MessageSquare className="size-4" strokeWidth={1.8} />
            <span className="tabular">{thread.length} replies</span>
          </span>
          <ShareMenu title={post.title} path={`/student/community/${post.id}`}>
            <button className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:bg-muted">
              <Share className="size-4" strokeWidth={1.8} /> Share
            </button>
          </ShareMenu>
        </div>

        <div className="mt-6">
          {locked ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-warning/20 bg-warning-soft/60 px-4 py-3 text-[13px]">
              <Lock className="size-4 text-warning" /> Replies are locked by a moderator.
            </div>
          ) : (
            <CommentComposer onSubmit={(value) => void reply(post.id, value)} />
          )}
        </div>

        <div className="mt-5 pb-10">
          <CommentThread
            comments={thread}
            opId={post.author}
            locked={locked}
            isMod={isMod}
            members={members}
            viewerId={viewer?.id}
            onReply={(parentId, value) => reply(parentId, value)}
            onEdit={async (commentId, value) => updateOwnComment(commentId, value)}
            onDelete={async (commentId) => deleteOwnComment(commentId)}
            onRemove={async (commentId) => setCommentRemoved(commentId, true)}
          />
        </div>
      </div>

      <aside className="hidden space-y-4 lg:block">
        {community && (
          <div className="relative overflow-hidden rounded-2xl border bg-white p-4">
            <div className="absolute inset-x-0 top-0 h-1" style={{ background: community.color }} />
            <div>
              <div className="flex items-center justify-between">
                <SpaceIcon community={community} size={40} />
                <JoinButton community={community} size="xs" />
              </div>
              <div className="mt-2 text-[14px] font-semibold">{community.name}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{community.description}</p>
              <div className="mt-3 text-[12px]">
                <div className="tabular font-semibold">{community.members}</div>
                <div className="text-muted-foreground">Members</div>
              </div>
            </div>
          </div>
        )}

        <div className="rounded-2xl border bg-white p-4">
          <div className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-subtle">About the author</div>
          <div className="mt-3 flex items-center gap-3">
            <UserAvatar member={author} size={40} />
            <div>
              <div className="flex items-center gap-1 text-[13.5px] font-semibold">{author.name}{author.verified ? <VerifiedMark /> : null}</div>
              <div className="text-[12px] text-muted-foreground">{[author.program, author.from].filter(Boolean).join(" · ") || author.handle}</div>
            </div>
          </div>
          {!isOwn && (
            <Button asChild variant="outline" size="xs" className="mt-3 w-full">
              <Link href={`/student/messages?to=${author.id}`}>Send message</Link>
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}

export function PostView({ postId }: { postId: string }) {
  return (
    <React.Suspense>
      <PostDetail id={postId} />
    </React.Suspense>
  );
}
