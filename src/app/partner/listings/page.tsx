"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Plus, Ellipsis, Pencil, Pause, Play, Copy, Trash2, Upload, Route, Eye, MousePointerClick, Percent, Gift } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { type Listing } from "@/lib/ops-data";
import {
  listPartnerListings,
  upsertPartnerListing,
  setPartnerListingActive,
  deletePartnerListing,
  type PartnerListing,
} from "@/lib/partner-live";

function formatUpdated(iso: string) {
  const d = Math.round((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  return `${d}d ago`;
}

type ListingTab = "all" | "live" | "review" | "paused";

const TAB_STATUS: Record<Exclude<ListingTab, "all">, Listing["status"]> = {
  live: "Live",
  review: "In review",
  paused: "Paused",
};

function matchesTab(status: Listing["status"], tab: ListingTab) {
  if (tab === "all") return true;
  return status === TAB_STATUS[tab];
}

const PLACEMENT_LABELS: Record<string, string> = {
  m19: "Housing type decided",
  m20: "Roommates confirmed",
  m21: "Lease signed",
  m29: "Arrival plan made",
  m33: "Moved in",
};

function placementLabel(value: string) {
  return PLACEMENT_LABELS[value] ?? value;
}

function placementId(value: string) {
  return Object.entries(PLACEMENT_LABELS).find(([, label]) => label === value)?.[0] ?? value;
}

function partnerListingToListing(row: PartnerListing | Record<string, unknown>): Listing {
  const r = row as PartnerListing;
  const status =
    r.review_status === "draft"
      ? "Draft"
      : r.review_status === "in_review" || r.review_status === "rejected"
        ? "In review"
        : r.review_status === "paused" || !r.active
          ? "Paused"
          : "Live";
  const placements = Array.isArray(r.placements) ? r.placements.map((item) => placementLabel(String(item))) : [];
  const photos = Array.isArray(r.photos) ? r.photos.map(String) : [];
  return {
    id: String(r.id),
    title: String(r.name ?? "Listing"),
    type: String(r.category ?? "Service"),
    price: r.price_label || "—",
    status,
    placements,
    schools: [`${Number(r.placement_students ?? 0)} students`],
    clicks: Number(r.leads ?? 0),
    ctr: 0,
    perk: r.perk ?? undefined,
    updated: r.updated_at ? formatUpdated(String(r.updated_at)) : "—",
    students: Number(r.placement_students ?? 0),
    description: r.description ?? "",
    url: r.url ?? "",
    photos,
  };
}

const placementOptions = Object.values(PLACEMENT_LABELS);

function PhotoPicker({ onFiles }: { onFiles: (files: File[]) => void }) {
  const [photos, setPhotos] = React.useState<string[]>([]);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const created = React.useRef<string[]>([]);

  React.useEffect(() => () => created.current.forEach((p) => URL.revokeObjectURL(p)), []);

  return (
    <div className="grid grid-cols-4 gap-2">
      {photos.map((src, i) => (
        <div key={src} className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
          {/* eslint-disable-next-line @next/next/no-img-element -- local object URL preview */}
          <img src={src} alt={`Listing photo ${i + 1}`} className="size-full object-cover" />
          <button
            type="button"
            aria-label="Remove photo"
            onClick={() => setPhotos((p) => p.filter((x) => x !== src))}
            className="absolute right-1 top-1 flex size-5 items-center justify-center rounded-full bg-black/60 text-[11px] text-white opacity-0 transition-opacity group-hover:opacity-100"
          >
            ×
          </button>
        </div>
      ))}
      {photos.length === 0 &&
        [0, 1, 2].map((i) => <div key={i} className="aspect-square rounded-lg bg-gradient-to-br from-[#f4f4f5] to-[#e4e4e7]" />)}
      {photos.length < 8 && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed text-[11px] text-muted-foreground hover:bg-[#fafafa]"
        >
          <Upload className="mb-1 size-4" /> Add
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []).filter((f) => f.type.startsWith("image/"));
          const urls = files.map((f) => URL.createObjectURL(f));
          created.current.push(...urls);
          setPhotos((p) => [...p, ...urls].slice(0, 8));
          onFiles(files);
          e.target.value = "";
        }}
      />
    </div>
  );
}

function ListingSheet({ open, onOpenChange, listing, onSave }: { open: boolean; onOpenChange: (o: boolean) => void; listing: Listing | null; onSave: (l: Partial<Listing> & { photoFiles?: File[]; draft?: boolean }) => Promise<void> }) {
  const [title, setTitle] = React.useState(listing?.title ?? "");
  const [kind, setKind] = React.useState(listing?.type ?? "Shared suite");
  const [price, setPrice] = React.useState(listing?.price && listing.price !== "—" ? listing.price : "");
  const [description, setDescription] = React.useState(listing?.description ?? "");
  const [perk, setPerk] = React.useState(listing?.perk ?? "");
  const [url, setUrl] = React.useState(listing?.url ?? "");
  const [placements, setPlacements] = React.useState<string[]>(listing?.placements ?? []);
  const [saving, setSaving] = React.useState<"review" | "draft" | null>(null);
  const files = React.useRef<File[]>([]);
  const typeOptions = Array.from(new Set([kind, "Shared suite", "Studio", "Short stay", "Sublet", "1-bed apartment", "Housing", "Service"].filter(Boolean)));
  const handleOpenChange = (o: boolean) => {
    if (!o) setTitle(listing?.title ?? "");
    onOpenChange(o);
  };
  const submit = async (draft: boolean) => {
    setSaving(draft ? "draft" : "review");
    try {
      await onSave({ title, type: kind, price, description, perk, url, placements, photoFiles: files.current, draft });
      handleOpenChange(false);
    } catch {
      /* the parent reports the error */
    } finally {
      setSaving(null);
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent className="sm:max-w-[560px]">
        <SheetHeader>
          <SheetTitle>{listing ? "Edit listing" : "New listing"}</SheetTitle>
          <SheetDescription>New listings and edits are reviewed by AfterAdmit before going live (usually within 1 business day).</SheetDescription>
        </SheetHeader>
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6">
          <div className="space-y-1.5">
            <Label>Listing title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Furnished 2-bed suite · Gayley Ave" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={kind} onValueChange={setKind}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {typeOptions.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Price</Label>
              <Input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="$1,500 / mo" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea placeholder="What's included, distance to campus, lease terms…" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-24" />
          </div>
          <div className="space-y-1.5">
            <Label>Photos</Label>
            <PhotoPicker onFiles={(next) => { files.current = [...files.current, ...next].slice(0, 8); }} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex items-center gap-1.5">
              <Gift className="size-3.5 text-primary" /> Student perk (optional)
            </Label>
            <Input value={perk} onChange={(e) => setPerk(e.target.value)} placeholder="e.g. No application fee" />
          </div>
          <div className="space-y-1.5">
            <Label>Destination URL</Label>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
            <p className="font-mono text-[11.5px] text-muted-foreground">→ …/gayley?ref=afteradmit&amp;m=&#123;milestone&#125;&amp;s=&#123;school&#125;</p>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Route className="size-3.5" /> Requested placements
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {placementOptions.map((p) => (
                <label key={p} className="flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px] hover:bg-[#fafafa]">
                  <Checkbox
                    checked={placements.includes(p)}
                    onCheckedChange={(checked) => setPlacements((current) => (checked ? [...current, p] : current.filter((item) => item !== p)))}
                  /> {p}
                </label>
              ))}
            </div>
            <p className="text-[12px] text-muted-foreground">AfterAdmit decides final placement per university.</p>
          </div>
        </div>
        <div className="flex justify-between gap-2 border-t px-6 py-4">
          <Button variant="ghost" disabled={!title.trim() || saving !== null} onClick={() => void submit(true)}>
            {saving === "draft" ? "Saving…" : "Save draft"}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={!title.trim() || saving !== null} onClick={() => void submit(false)}>
              {saving === "review" ? "Submitting…" : "Submit for review"}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function ListingsInner() {
  const params = useSearchParams();
  const [items, setItems] = React.useState<Listing[]>([]);
  const [tab, setTab] = React.useState<ListingTab>("all");
  const [sheet, setSheet] = React.useState(params.get("new") === "1");
  const [editing, setEditing] = React.useState<Listing | null>(null);
  const [deleting, setDeleting] = React.useState<Listing | null>(null);
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    try {
      const rows = await listPartnerListings();
      setItems(rows.map(partnerListingToListing));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load listings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refresh();
  }, [refresh]);

  const list = items.filter((l) => matchesTab(l.status, tab));

  const update = (id: string, patch: Partial<Listing>) => setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  const countForTab = (t: ListingTab) => (t === "all" ? items.length : items.filter((x) => matchesTab(x.status, t)).length);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Manage"
        title="Listings"
        description="Services you offer to admitted students. Each listing can appear on relevant roadmap milestones and in the marketplace."
        actions={
          <Button
            size="sm"
            onClick={() => {
              setEditing(null);
              setSheet(true);
            }}
          >
            <Plus className="size-4" /> New listing
          </Button>
        }
      />

      <Tabs value={tab} onValueChange={(v) => setTab(v as ListingTab)} className="mt-6">
        <TabsList>
          {(
            [
              ["all", "All"],
              ["live", "Live"],
              ["review", "In review"],
              ["paused", "Paused"],
            ] as const
          ).map(([value, label]) => (
            <TabsTrigger key={value} value={value}>
              {label}
              <span className="tabular ml-1 text-subtle">{countForTab(value)}</span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {loading && (
          <div className="col-span-full py-12 text-center text-[13px] text-muted-foreground">Loading listings…</div>
        )}
        {!loading && list.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed py-16 text-center text-[13px] text-muted-foreground">
            No listings in this view yet.
          </div>
        )}
        {list.map((l) => (
          <div key={l.id} className="group flex flex-col overflow-hidden rounded-2xl border bg-white transition-shadow hover:shadow-md">
            <div className="relative h-36 bg-gradient-to-br from-[#f4f4f5] via-[#ececee] to-[#e4e4e7]">
              <svg viewBox="0 0 400 144" className="absolute inset-0 size-full opacity-60" preserveAspectRatio="xMidYMid slice">
                <rect x="40" y="40" width="120" height="104" fill="#fff" />
                <rect x="60" y="60" width="30" height="30" fill="#e4e4e7" />
                <rect x="110" y="60" width="30" height="30" fill="#e4e4e7" />
                <rect x="180" y="20" width="160" height="124" fill="#fafafa" />
                {[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={196 + c * 36} y={36 + r * 34} width="22" height="22" fill="#e4e4e7" />))}
              </svg>
              <div className="absolute left-3 top-3">
                <Badge variant={l.status === "Live" ? "success" : l.status === "In review" ? "warning" : "secondary"} className="bg-white shadow-sm">
                  <span className={cn("size-1.5 rounded-full", l.status === "Live" ? "bg-success" : l.status === "In review" ? "bg-warning" : "bg-subtle")} />
                  {l.status}
                </Badge>
              </div>
              <div className="absolute right-2 top-2">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon-xs" className="bg-white" aria-label="Listing actions">
                      <Ellipsis className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(l);
                        setSheet(true);
                      }}
                    >
                      <Pencil /> Edit
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => toast("Opening student preview")}>
                      <Eye /> Preview as student
                    </DropdownMenuItem>
                    {l.status === "Live" ? (
                      <DropdownMenuItem
                        onSelect={() => {
                          void (async () => {
                            try {
                              await setPartnerListingActive(l.id, false);
                              update(l.id, { status: "Paused" });
                              toast("Listing paused");
                            } catch (e) {
                              toast.error(e instanceof Error ? e.message : "Could not pause listing");
                            }
                          })();
                        }}
                      >
                        <Pause /> Pause
                      </DropdownMenuItem>
                    ) : l.status === "Paused" ? (
                      <DropdownMenuItem
                        onSelect={() => {
                          void (async () => {
                            try {
                              await setPartnerListingActive(l.id, true);
                              update(l.id, { status: "Live" });
                              toast.success("Listing resumed");
                            } catch (e) {
                              toast.error(e instanceof Error ? e.message : "Could not resume listing");
                            }
                          })();
                        }}
                      >
                        <Play /> Resume
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem
                      onSelect={() => {
                        void (async () => {
                          try {
                            const saved = await upsertPartnerListing({
                              name: `${l.title} (copy)`,
                              category: l.type,
                              description: l.description,
                              perk: l.perk,
                              url: l.url,
                              price_label: l.price === "—" ? "" : l.price,
                              placements: l.placements.map(placementId),
                              photos: l.photos ?? [],
                              review_status: "draft",
                            });
                            setItems((xs) => [partnerListingToListing(saved), ...xs]);
                            toast.success("Listing duplicated as a draft");
                          } catch (e) {
                            toast.error(e instanceof Error ? e.message : "Could not duplicate listing");
                          }
                        })();
                      }}
                    >
                      <Copy /> Duplicate
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(l)}>
                      <Trash2 /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[14.5px] font-semibold">{l.title}</div>
                  <div className="mt-0.5 text-[12.5px] text-muted-foreground">
                    {l.type} · {l.price}
                  </div>
                </div>
              </div>
              {l.perk && (
                <div className="mt-3 w-fit rounded-md bg-primary-soft px-2 py-1 text-[11.5px] font-medium text-primary">
                  <Gift className="mr-1 inline size-3" />
                  {l.perk}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {l.placements.map((p) => (
                  <Badge key={p} variant="outline" className="gap-1 font-normal">
                    <Route /> {p}
                  </Badge>
                ))}
              </div>
              <div className="mt-auto grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border pt-0 [&>*]:bg-white" style={{ marginTop: 16 }}>
                <div className="p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <MousePointerClick className="size-3" /> Leads
                  </div>
                  <div className="tabular text-[14px] font-semibold">{l.clicks}</div>
                </div>
                <div className="p-2.5">
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                    <Percent className="size-3" /> CTR
                  </div>
                  <div className="tabular text-[14px] font-semibold">{l.ctr}%</div>
                </div>
                <div className="p-2.5">
                  <div className="text-[11px] text-muted-foreground">Students</div>
                  <div className="tabular text-[14px] font-semibold">{l.students ?? 0}</div>
                </div>
              </div>
              <div className="mt-3 text-[11.5px] text-subtle">Updated {l.updated}</div>
            </div>
          </div>
        ))}
      </div>

      <ListingSheet
        key={editing?.id ?? "new"}
        open={sheet}
        onOpenChange={setSheet}
        listing={editing}
        onSave={async ({ title, type, price, description, perk, url, placements, photoFiles, draft }) => {
          try {
            const { uploadCommunityImage } = await import("@/lib/storage");
            const photos = [...(editing?.photos ?? [])];
            for (const file of photoFiles ?? []) photos.push(await uploadCommunityImage(file));
            const placementIds = (placements ?? []).map(placementId);
            const saved = await upsertPartnerListing({
              id: editing?.id,
              name: title,
              category: type || editing?.type || "Housing",
              description,
              perk,
              url,
              price_label: price,
              placements: placementIds,
              photos,
              review_status: draft ? "draft" : "in_review",
            });
            const mapped = partnerListingToListing(saved);
            if (editing) {
              update(editing.id, mapped);
            } else {
              setItems((xs) => [mapped, ...xs]);
            }
            toast.success(draft ? "Draft saved" : "Submitted for review", {
              description: draft ? "It stays off the marketplace until you submit it." : "AfterAdmit will review within 1 business day.",
            });
          } catch (e) {
            toast.error(e instanceof Error ? e.message : "Could not save listing");
            throw e;
          }
        }}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed from every milestone and the marketplace. Historical lead data is kept for billing.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (!deleting) return;
                void (async () => {
                  try {
                    await deletePartnerListing(deleting.id);
                    setItems((xs) => xs.filter((x) => x.id !== deleting.id));
                    toast("Listing deleted");
                    setDeleting(null);
                  } catch (e) {
                    toast.error(e instanceof Error ? e.message : "Could not delete listing");
                  }
                })();
              }}
            >
              Delete listing
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}

export default function ListingsPage() {
  return (
    <React.Suspense>
      <ListingsInner />
    </React.Suspense>
  );
}
