"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Camera, Lock } from "lucide-react";

import { compactNumber } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { LogoLoader } from "@/components/brand/logo";
import { createClient } from "@/lib/supabase/client";
import { PostCard, RoleBadge, UserAvatar } from "@/components/community/post-card";
import { SpaceIcon } from "@/components/community/space-icon";
import { CreatePostBar, JoinButton, SortBar, sortPosts, type Sort } from "@/components/community/feed";
import type { Community, Member, Post } from "@/lib/community-data";
import { canModerate, loadCommunityFeed, loadSpaceModerators, loadSpaces, loadViewer, setSpacePhoto, type CommunityViewer } from "@/lib/community-live";
import { uploadCommunityImage } from "@/lib/storage";
import { publicError } from "@/lib/error-text";

function SpaceAvatar({ community }: { community: Community }) {
  return (
    <span className="block rounded-full shadow-md ring-4 ring-white">
      <SpaceIcon community={community} size={88} shape="circle" />
    </span>
  );
}

export function CommunityView({ id }: { id: string }) {
  const [community, setCommunity] = React.useState<Community | null | undefined>(undefined);
  const [posts, setPosts] = React.useState<Post[]>([]);
  const [members, setMembers] = React.useState<Record<string, Member>>({});
  const [mods, setMods] = React.useState<Member[]>([]);
  const [viewer, setViewer] = React.useState<CommunityViewer | null>(null);
  const [sort, setSort] = React.useState<Sort>("best");
  const [modOpen, setModOpen] = React.useState(false);
  const [modBody, setModBody] = React.useState("");
  const [sendingMod, setSendingMod] = React.useState(false);
  const [uploading, setUploading] = React.useState<"cover" | "avatar" | null>(null);
  const coverInput = React.useRef<HTMLInputElement>(null);
  const avatarInput = React.useRef<HTMLInputElement>(null);

  const reload = React.useCallback(async () => {
    const [spaces, feed, moderators, who] = await Promise.all([
      loadSpaces(),
      loadCommunityFeed(id),
      loadSpaceModerators(id),
      loadViewer(),
    ]);
    const found = spaces.find((space) => space.id === id) ?? null;
    setCommunity(found);
    setPosts(feed.posts);
    setMembers(feed.members);
    setMods(moderators);
    setViewer(who);
  }, [id]);

  React.useEffect(() => {
    void reload();
  }, [reload]);

  if (community === undefined) {
    return <LogoLoader className="min-h-[40vh]" />;
  }
  if (!community) notFound();

  const list = sortPosts(posts, sort);
  const isMod = canModerate(viewer, community.id);
  const faces = Object.values(members).slice(0, 4);

  const changePhoto = async (kind: "cover" | "avatar", file: File | undefined) => {
    if (!file) return;
    setUploading(kind);
    try {
      const url = await uploadCommunityImage(file);
      await setSpacePhoto(community.id, kind, url);
      setCommunity((current) =>
        current
          ? kind === "cover"
            ? { ...current, cover: url }
            : { ...current, avatarUrl: url, logo: undefined }
          : current,
      );
      toast.success(kind === "cover" ? "Cover updated" : "Space photo updated");
    } catch (err) {
      toast.error(publicError(err, "Could not update the photo"));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 py-8 md:px-8">
      <Link href="/student/community/spaces" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> All spaces
      </Link>

      <div className="mt-4 overflow-hidden rounded-2xl border bg-white">
        <div className="relative h-32 sm:h-44 md:h-52">
          {community.cover ? (
            community.cover.startsWith("/") ? (
              <Image src={community.cover} alt={`${community.name} cover`} fill sizes="(min-width: 1120px) 1120px, 100vw" loading="eager" className="object-cover object-[center_55%]" />
            ) : (
              <img src={community.cover} alt="" className="absolute inset-0 size-full object-cover object-[center_55%]" />
            )
          ) : (
            <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${community.color}, ${community.color}b3)` }} />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
          {isMod && (
            <>
              <input ref={coverInput} type="file" accept="image/*" className="hidden" onChange={(event) => void changePhoto("cover", event.target.files?.[0])} />
              <Button type="button" size="xs" variant="secondary" className="absolute bottom-3 right-3" disabled={uploading !== null} onClick={() => coverInput.current?.click()}>
                <Camera className="size-3.5" /> {uploading === "cover" ? "Uploading…" : "Cover"}
              </Button>
            </>
          )}
        </div>

        <div className="px-5 pb-6 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="relative -mt-10 sm:-mt-12">
              <SpaceAvatar community={community} />
              {isMod && (
                <>
                  <input ref={avatarInput} type="file" accept="image/*" className="hidden" onChange={(event) => void changePhoto("avatar", event.target.files?.[0])} />
                  <button
                    type="button"
                    aria-label="Replace space photo"
                    disabled={uploading !== null}
                    onClick={() => avatarInput.current?.click()}
                    className="absolute bottom-1 right-1 flex size-7 items-center justify-center rounded-full bg-white text-ink shadow-sm ring-1 ring-black/10"
                  >
                    <Camera className="size-3.5" />
                  </button>
                </>
              )}
            </div>
            <div className="flex items-center gap-2 pt-4">
              <JoinButton community={community} />
            </div>
          </div>

          <div className="mt-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-ink">{community.name}</h1>
              {community.restricted && (
                <span className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <Lock className="size-3" /> School only
                </span>
              )}
            </div>
            <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">{community.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
              {faces.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="flex -space-x-1.5">
                    {faces.map((member) => (
                      <UserAvatar key={member.id} member={member} size={22} compact className="ring-2 ring-white" />
                    ))}
                  </div>
                </div>
              )}
              <span className="font-medium">{compactNumber(community.members)} members</span>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <CalendarDays className="size-3.5" /> {list.length} posts
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <CreatePostBar community={community.id} />
          <SortBar sort={sort} onChange={setSort} />
          <div className="space-y-3">
            {list.map((post) => (
              <PostCard key={post.id} post={post} showCommunity={false} membersOverride={members} />
            ))}
            {list.length === 0 && (
              <div className="rounded-2xl border border-dashed py-16 text-center">
                <div className="text-[14px] font-semibold">No posts yet</div>
                <p className="mt-1 text-[13px] text-muted-foreground">Be the first to start a conversation.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[13px] font-semibold">Guidelines</div>
            <ol className="mt-3 space-y-2.5">
              {community.rules.map((rule, index) => (
                <li key={rule} className="flex gap-3 text-[13px] leading-snug">
                  <span className="tabular flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-[11px] font-semibold text-muted-foreground">{index + 1}</span>
                  {rule}
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-2xl border bg-white p-4">
            <div className="text-[13px] font-semibold">Moderators</div>
            {mods.length === 0 ? (
              <p className="mt-3 text-[13px] leading-relaxed text-muted-foreground">AfterAdmit moderates this space until a moderator is assigned.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {mods.map((member) => (
                  <li key={member.id} className="flex items-center gap-2.5">
                    <UserAvatar member={member} size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[13px] font-medium">
                        {member.name}
                        {member.id === viewer?.id && <span className="text-[11.5px] font-normal text-muted-foreground">(you)</span>}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">{member.program || member.handle}</div>
                    </div>
                    <RoleBadge member={member} />
                  </li>
                ))}
              </ul>
            )}
            <Button variant="outline" size="xs" className="mt-4 w-full" onClick={() => setModOpen(true)}>
              Message moderators
            </Button>
          </div>
        </aside>
      </div>
      <Dialog open={modOpen} onOpenChange={setModOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Message moderators</DialogTitle>
            <DialogDescription>This goes to the AfterAdmit team for {community.name}. Write what you need them to look at.</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              const body = modBody.trim();
              if (body.length < 5) return;
              void (async () => {
                setSendingMod(true);
                try {
                  const supabase = createClient();
                  const { error } = await supabase.rpc("create_my_request", {
                    p_subject: `Moderators: ${community.name}`,
                    p_body: body,
                  });
                  if (error) throw error;
                  setModBody("");
                  setModOpen(false);
                  toast.success("Message sent", { description: "You can follow it under Support requests." });
                } catch (err) {
                  toast.error(publicError(err, "Could not send"));
                } finally {
                  setSendingMod(false);
                }
              })();
            }}
          >
            <Textarea value={modBody} onChange={(event) => setModBody(event.target.value)} required rows={5} maxLength={2000} placeholder="What should moderators know?" />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="ink" disabled={sendingMod || modBody.trim().length < 5}>
                {sendingMod ? "Sending…" : "Send"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
