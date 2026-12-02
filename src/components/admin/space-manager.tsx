"use client";

import * as React from "react";
import { toast } from "sonner";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { uploadCommunityImage } from "@/lib/storage";
import type { AdminSpace, SpaceModerator } from "@/lib/admin-live";

const colors = ["#18181B", "#FF4500", "#2563EB", "#15803D", "#DB2777", "#7C3AED"];

export function SpaceManager({
  space,
  open,
  onClose,
  onSaved,
}: {
  space: AdminSpace | null;
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [color, setColor] = React.useState(colors[0]);
  const [restricted, setRestricted] = React.useState(false);
  const [partners, setPartners] = React.useState(false);
  const [cover, setCover] = React.useState<string | null>(null);
  const [avatar, setAvatar] = React.useState<string | null>(null);
  const [mods, setMods] = React.useState<SpaceModerator[]>([]);
  const [query, setQuery] = React.useState("");
  const [hits, setHits] = React.useState<SpaceModerator[]>([]);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setName(space?.name ?? "");
    setTitle(space?.title ?? "");
    setDescription(space?.description ?? "");
    setColor(space?.color || colors[0]);
    setRestricted(!!space?.restricted);
    setPartners(!!space?.partners_can_post);
    setCover(space?.cover_url ?? null);
    setAvatar(space?.avatar_url ?? null);
    setMods(space?.moderators ?? []);
    setQuery("");
    setHits([]);
  }, [open, space]);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      return;
    }
    const timer = window.setTimeout(() => {
      void (async () => {
        const supabase = createClient();
        const { data } = await supabase.rpc("search_people", { p_query: q });
        setHits((data ?? []) as SpaceModerator[]);
      })();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query]);

  const upload = async (kind: "cover" | "avatar", file: File | undefined) => {
    if (!file) return;
    if (!space) {
      toast.error("Save the space first, then add photos");
      return;
    }
    try {
      const url = await uploadCommunityImage(file);
      const supabase = createClient();
      const { error } = await supabase
        .from("community_spaces")
        .update(kind === "cover" ? { cover_url: url } : { avatar_url: url })
        .eq("id", space.id);
      if (error) throw error;
      if (kind === "cover") setCover(url);
      else setAvatar(url);
      toast.success(kind === "cover" ? "Cover updated" : "Space photo updated");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not upload");
    }
  };

  const toggleMod = async (person: SpaceModerator, on: boolean) => {
    if (!space) {
      toast.error("Save the space first, then assign moderators");
      return;
    }
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("set_space_moderator", {
        p_space_id: space.id,
        p_user_id: person.id,
        p_moderator: on,
      });
      if (error) throw error;
      setMods((current) => (on ? [...current.filter((item) => item.id !== person.id), person] : current.filter((item) => item.id !== person.id)));
      toast.success(on ? `${person.name || person.email} can moderate` : "Moderator removed");
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update moderators");
    }
  };

  const save = async () => {
    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.rpc("upsert_community_space", {
        payload: {
          id: space?.id,
          name: name.trim(),
          title: title.trim(),
          description: description.trim(),
          color,
          restricted,
          partners_can_post: partners,
          rules: space?.rules ?? ["Be kind", "No spam"],
        },
      });
      if (error) throw error;
      toast.success(space ? "Space updated" : "Space created");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the space");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{space ? space.name : "New space"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="space-name">Name</Label>
            <Input id="space-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Fall admits from India" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="space-title">Short title</Label>
            <Input id="space-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Your incoming class" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="space-about">Description</Label>
            <Textarea id="space-about" value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
          </div>
          <div>
            <div className="text-[12.5px] font-medium">Color</div>
            <div className="mt-2 flex gap-2">
              {colors.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={swatch}
                  onClick={() => setColor(swatch)}
                  className="size-7 rounded-full ring-offset-2"
                  style={{ background: swatch, boxShadow: color === swatch ? "0 0 0 2px white, 0 0 0 4px #18181b" : undefined }}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between rounded-xl border px-3 py-2.5">
            <div className="text-[13px] font-medium">School only</div>
            <Switch checked={restricted} onCheckedChange={setRestricted} />
          </div>
          <div className="flex items-center justify-between rounded-xl border px-3 py-2.5">
            <div className="text-[13px] font-medium">Partners can post</div>
            <Switch checked={partners} onCheckedChange={setPartners} />
          </div>

          {space && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block overflow-hidden rounded-xl border">
                  <div className="h-20 bg-muted" style={cover ? { backgroundImage: `url(${cover})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined} />
                  <span className="block px-3 py-2 text-[12.5px] font-medium">Replace cover</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => void upload("cover", event.target.files?.[0])} />
                </label>
                <label className="block overflow-hidden rounded-xl border">
                  <div className="flex h-20 items-center justify-center bg-muted">
                    {avatar ? <img src={avatar} alt="" className="size-14 rounded-full object-cover" /> : <span className="text-[12px] text-muted-foreground">No photo</span>}
                  </div>
                  <span className="block px-3 py-2 text-[12.5px] font-medium">Replace profile photo</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => void upload("avatar", event.target.files?.[0])} />
                </label>
              </div>

              <div>
                <div className="text-[13px] font-semibold">Moderators</div>
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, handle, or email" className="mt-2" />
                {hits.length > 0 && (
                  <ul className="mt-2 overflow-hidden rounded-xl border">
                    {hits.map((person) => (
                      <li key={person.id} className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0">
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[13px] font-medium">{person.name || person.handle || person.email}</div>
                          <div className="truncate text-[12px] text-muted-foreground">{person.email}</div>
                        </div>
                        <Button type="button" size="xs" variant="outline" onClick={() => void toggleMod(person, true)}>
                          Add
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <ul className="mt-3 space-y-2">
                  {mods.map((person) => (
                    <li key={person.id} className="flex items-center gap-2 text-[13px]">
                      <span className="min-w-0 flex-1 truncate">{person.name || person.email}</span>
                      <button type="button" aria-label="Remove moderator" onClick={() => void toggleMod(person, false)} className="text-muted-foreground hover:text-foreground">
                        <X className="size-3.5" />
                      </button>
                    </li>
                  ))}
                  {mods.length === 0 && <li className="text-[12.5px] text-muted-foreground">No moderators yet. AfterAdmit admin can still manage this space.</li>}
                </ul>
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" variant="ink" disabled={saving || name.trim().length < 2} onClick={() => void save()}>
            {saving ? "Saving…" : space ? "Save space" : "Create space"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
