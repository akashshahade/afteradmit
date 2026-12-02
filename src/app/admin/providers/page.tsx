"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search, Ellipsis, Star, Check, X, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { FormSheet, type FormSheetConfig, type FormField } from "@/components/shell/form-sheet";
import { milestones, type Provider } from "@/lib/data";
import { loadProvidersAdmin, setProviderActive } from "@/lib/admin-live";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

function mapProviderRow(row: Record<string, unknown>): Provider {
  const name = String(row.name ?? "");
  return {
    id: String(row.id),
    name,
    category: String(row.category ?? "Loan") as Provider["category"],
    tagline: String(row.tagline ?? ""),
    description: String(row.description ?? ""),
    perk: row.perk ? String(row.perk) : undefined,
    code: row.code ? String(row.code) : undefined,
    initials: String(row.initials || name.slice(0, 2).toUpperCase()),
    color: String(row.color || "#18181B"),
    rating: Number(row.rating) || 0,
    reviews: Number(row.reviews) || 0,
    url: String(row.url || "#"),
    leads: Number(row.leads) || 0,
    active: !!row.active,
  };
}

function providerFields(p?: Provider): FormField[] {
  return [
    { name: "name", label: "Company name", defaultValue: p?.name, required: true, placeholder: "e.g. Northbridge Student Loans" },
    { name: "category", label: "Category", type: "select", defaultValue: p?.category ?? "Loan", options: ["Loan", "Housing", "Banking", "Insurance", "Remittance", "Phone", "Travel", "Moving", "Visa"] },
    { name: "tagline", label: "Tagline", defaultValue: p?.tagline, required: true },
    { name: "perk", label: "Student perk", defaultValue: p?.perk, placeholder: "e.g. 0.25% rate discount" },
    { name: "url", label: "Website", type: "url", defaultValue: p?.url && p.url !== "#" ? p.url : "", placeholder: "https://" },
    { name: "description", label: "Description", type: "textarea", defaultValue: p?.description },
  ];
}

export default function ProvidersPage() {
  const router = useRouter();
  const [form, setForm] = React.useState<FormSheetConfig | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [q, setQ] = React.useState("");
  const [tab, setTab] = React.useState("all");
  const [providers, setProviders] = React.useState<Provider[]>([]);
  const [reviewRows, setReviewRows] = React.useState<{ id: string; name: string; description: string | null; price_label: string | null; partner_name: string | null }[]>([]);

  const reload = React.useCallback(() => {
    void loadProvidersAdmin()
      .then((rows) => setProviders(rows.map((row) => mapProviderRow(row as Record<string, unknown>))))
      .catch((e) => toast.error(publicError(e, "Could not load providers")));
    void createClient()
      .rpc("list_listings_in_review")
      .then(({ data }) => setReviewRows((data ?? []) as typeof reviewRows));
  }, []);

  React.useEffect(() => {
    reload();
  }, [reload]);

  const saveProvider = async (values: Record<string, string>, id?: string) => {
    const { error } = await createClient().rpc("upsert_provider_admin", {
      payload: { id, name: values.name, category: values.category, tagline: values.tagline, perk: values.perk, url: values.url, description: values.description },
    });
    if (error) throw new Error(error.message);
    reload();
  };

  const list = providers.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()) && (tab === "all" || p.category === tab));

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Content"
        title="Provider directory"
        description="Vetted partners shown on milestones. Students leave AfterAdmit to complete anything with a provider."
        actions={
          <Button
            size="sm"
            onClick={() =>
              setForm({
                title: "Add provider",
                description: "New providers go live after they're placed on at least one milestone.",
                submitLabel: "Add provider",
                success: "Provider added",
                successDescription: "Draft saved — place it on a milestone to go live.",
                fields: providerFields(),
                onSubmit: (values) => saveProvider(values),
              })
            }
          >
            <Plus className="size-4" /> Add provider
          </Button>
        }
      />

      {reviewRows.map((row) => (
        <div key={row.id} className="mt-6 flex flex-col gap-4 rounded-2xl border border-primary/25 bg-primary-soft/50 p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold">
              {row.name} <Badge variant="warning" className="gap-1"><Clock /> In review</Badge>
            </div>
            <div className="text-[12.5px] text-muted-foreground">{row.partner_name || "Partner"}{row.price_label ? ` · ${row.price_label}` : ""}{row.description ? ` · ${row.description}` : ""}</div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              void createClient().rpc("set_listing_review", { p_id: row.id, p_status: "rejected" }).then(({ error }) => {
                if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                else {
                  toast("Listing rejected");
                  reload();
                }
              });
            }}
          >
            <X className="size-4" /> Reject
          </Button>
          <Button
            size="sm"
            onClick={() => {
              void createClient().rpc("set_listing_review", { p_id: row.id, p_status: "live" }).then(({ error }) => {
                if (error) toast.error(publicError(error, "Something went wrong. Please try again."));
                else {
                  toast.success("Listing approved");
                  reload();
                }
              });
            }}
          >
            <Check className="size-4" /> Approve
          </Button>
        </div>
      ))}

      <div className="mt-6 overflow-hidden rounded-2xl border bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
          <Tabs value={tab} onValueChange={setTab} className="max-w-full overflow-x-auto scrollbar-none">
            <TabsList className="h-8">
              {["all", "Loan", "Housing", "Banking", "Insurance", "Travel"].map((c) => (
                <TabsTrigger key={c} value={c} className="text-[12.5px] capitalize">
                  {c}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          <div className="relative w-full sm:ml-auto sm:w-64">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search providers" className="h-8 pl-8 text-[13px]" />
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Provider</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Placements</TableHead>
              <TableHead>Rating</TableHead>
              <TableHead>Leads (30d)</TableHead>
              <TableHead>Tracking</TableHead>
              <TableHead>Active</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-[13px] text-muted-foreground">
                  No providers yet.
                </TableCell>
              </TableRow>
            )}
            {list.map((p) => {
              const placements = milestones.filter((m) => m.providers?.includes(p.id)).length;
              return (
                <React.Fragment key={p.id}>
                <TableRow className="cursor-pointer" onClick={() => setOpenId((current) => (current === p.id ? null : p.id))}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 items-center justify-center rounded-lg text-[11px] font-bold text-white" style={{ background: p.color }}>
                        {p.initials}
                      </span>
                      <div>
                        <div className="font-medium">{p.name}</div>
                        <div className="max-w-[260px] truncate text-[12px] text-muted-foreground">{p.tagline}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{p.category}</Badge>
                  </TableCell>
                  <TableCell className="tabular">{placements} milestones</TableCell>
                  <TableCell>
                    <span className="flex items-center gap-1">
                      <Star className="size-3.5 fill-[#f5a524] text-[#f5a524]" /> {p.rating}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="tabular w-8 font-medium">{p.leads}</span>
                      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                        <span className="block h-full rounded-full bg-primary" style={{ width: `${(p.leads / 318) * 100}%` }} />
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-[11.5px] text-muted-foreground">ref=aa_{p.id}</TableCell>
                  <TableCell onClick={(event) => event.stopPropagation()}>
                    <Switch
                      checked={p.active}
                      onCheckedChange={(v) => {
                        void (async () => {
                          try {
                            await setProviderActive(p.id, v);
                            setProviders((xs) => xs.map((x) => (x.id === p.id ? { ...x, active: v } : x)));
                            toast.success(v ? `${p.name} activated` : `${p.name} deactivated`);
                          } catch (e) {
                            toast.error(publicError(e, "Could not update provider"));
                          }
                        })();
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-right" onClick={(event) => event.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-xs" aria-label="Actions">
                          <Ellipsis className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onSelect={() =>
                            setForm({ title: `Edit ${p.name}`, success: "Provider updated", successDescription: p.name, fields: providerFields(p), onSubmit: (values) => saveProvider(values, p.id) })
                          }
                        >
                          Edit provider
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push("/admin/roadmap")}>Manage placements</DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => router.push("/admin/leads")}>View leads</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => {
                            void setProviderActive(p.id, false)
                              .then(() => {
                                setProviders((xs) => xs.map((x) => (x.id === p.id ? { ...x, active: false } : x)));
                                toast.success(`${p.name} deactivated`);
                              })
                              .catch((err) => toast.error(publicError(err, "Could not deactivate")));
                          }}
                        >
                          Deactivate
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
                {openId === p.id ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={8} className="bg-muted/30 px-5 py-4">
                      <div className="grid gap-4 sm:grid-cols-4">
                        <div>
                          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Category</div>
                          <div className="mt-1 text-[13.5px]">{p.category}</div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Placements</div>
                          <div className="mt-1 text-[13.5px]">{placements} milestones</div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Tracking</div>
                          <div className="mt-1 font-mono text-[12.5px]">{p.code || `ref=aa_${p.id}`}</div>
                        </div>
                        <div>
                          <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Status</div>
                          <div className="mt-1 text-[13.5px]">{p.active ? "Active" : "Inactive"}</div>
                        </div>
                      </div>
                      <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">{p.description || p.tagline}</p>
                      {p.url && p.url !== "#" ? (
                        <a href={p.url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-[13px] font-medium text-primary hover:underline">
                          {p.url}
                        </a>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ) : null}
                </React.Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className={cn("mt-3 text-[12px] text-muted-foreground")}>Provider links use outbound URLs with tracking parameters, so every click is attributed to a milestone and school.</p>
      <FormSheet config={form} onClose={() => setForm(null)} />
    </PageContainer>
  );
}
