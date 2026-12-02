"use client";

import * as React from "react";
import { toast } from "sonner";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Eye, Globe2, MousePointerClick, Users } from "lucide-react";

import { cn } from "@/lib/utils";
import { ChartTooltip, KpiCard } from "@/components/charts/chart-bits";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageContainer, PageHeader } from "@/components/shell/app-shell";
import { createClient } from "@/lib/supabase/client";
import { publicError } from "@/lib/error-text";

type Point = { label: string; views: number; visitors: number };
type Report = {
  days: number;
  visitors: number;
  pageviews: number;
  events: number;
  prev_visitors: number;
  prev_pageviews: number;
  series: Point[];
  pages: { path: string; views: number; visitors: number }[];
  referrers: { source: string; views: number }[];
  countries: { country: string; views: number }[];
  devices: { device: string; views: number }[];
  browsers: { browser: string; views: number }[];
  systems: { os: string; views: number }[];
  roles: { role: string; views: number }[];
  named: { event: string; views: number }[];
  campaigns: { source: string; medium: string; campaign: string; views: number }[];
  languages: { language: string; views: number }[];
  recent: { occurred_at: string; path: string; event: string; country: string; device: string; browser: string; role: string }[];
};

const ranges = [
  { id: 1, label: "24 hours" },
  { id: 7, label: "7 days" },
  { id: 30, label: "30 days" },
  { id: 90, label: "90 days" },
] as const;

const regionNames = typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;

function countryName(code: string) {
  if (!code || code === "Unknown" || code === "—") return code || "Unknown";
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

function roleName(role: string) {
  if (role === "university_admin") return "University";
  if (role === "student") return "Student";
  if (role === "partner") return "Partner";
  if (role === "admin") return "Admin";
  return role || "Visitor";
}

function eventName(event: string) {
  return event.replaceAll("_", " ");
}

function change(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

function when(iso: string) {
  const date = new Date(iso);
  return date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function RankList({ rows, labelKey }: { rows: { views: number; [key: string]: string | number }[]; labelKey: string }) {
  const max = Math.max(...rows.map((row) => Number(row.views)), 1);
  if (!rows.length) return <p className="py-8 text-center text-[13px] text-muted-foreground">Nothing in this range yet.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const label = String(row[labelKey]);
        return (
          <li key={label}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="truncate font-medium">{labelKey === "country" ? countryName(label) : labelKey === "role" ? roleName(label) : label}</span>
              <span className="tabular shrink-0 text-muted-foreground">{row.views}</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-ink" style={{ width: `${Math.max(6, (Number(row.views) / max) * 100)}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function AnalyticsPage() {
  const [days, setDays] = React.useState<(typeof ranges)[number]["id"]>(7);
  const [report, setReport] = React.useState<Report | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void (async () => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("admin_analytics", { p_days: days });
      if (cancelled) return;
      if (error) {
        toast.error(publicError(error, "Something went wrong. Please try again."));
        setReport(null);
      } else {
        setReport(data as Report);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [days]);

  const rangeLabel = ranges.find((range) => range.id === days)?.label.toLowerCase();

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Insights"
        title="Analytics"
        description="Visits, audience, and product events across the public site and every workspace. Only AfterAdmit admins can open this."
        actions={
          <div className="flex rounded-full border bg-white p-1 text-[12.5px] font-medium">
            {ranges.map((range) => (
              <button
                key={range.id}
                type="button"
                onClick={() => setDays(range.id)}
                className={cn("rounded-full px-3 py-1", days === range.id ? "bg-ink text-white" : "text-muted-foreground")}
              >
                {range.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Visitors" value={loading ? "—" : String(report?.visitors ?? 0)} delta={report ? change(report.visitors, report.prev_visitors) : undefined} hint={`vs prior ${rangeLabel}`} icon={Users} spark={report?.series.map((point) => point.visitors)} />
        <KpiCard label="Page views" value={loading ? "—" : String(report?.pageviews ?? 0)} delta={report ? change(report.pageviews, report.prev_pageviews) : undefined} hint={`vs prior ${rangeLabel}`} icon={Eye} spark={report?.series.map((point) => point.views)} />
        <KpiCard label="Pages / visitor" value={!report?.visitors ? "—" : (report.pageviews / report.visitors).toFixed(1)} hint="in this range" icon={MousePointerClick} />
        <KpiCard label="Product events" value={loading ? "—" : String(report?.events ?? 0)} hint="demos and other actions" icon={Globe2} />
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Traffic</CardTitle>
          <CardDescription>{days === 1 ? "Hour by hour" : "Day by day"}</CardDescription>
        </CardHeader>
        <CardContent className="pl-1 pr-5 pt-2">
          <div className="mb-2 flex items-center gap-4 px-4 text-[12px] text-muted-foreground">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-primary" /> Page views</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-ink" /> Visitors</span>
          </div>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={report?.series.length ? report.series : [{ label: "—", views: 0, visitors: 0 }]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="aaViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF4500" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#FF4500" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="#f0f0f2" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#a1a1aa" }} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#a1a1aa" }} width={32} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "#e4e4e7" }} />
                <Area type="monotone" dataKey="views" name="Page views" stroke="#FF4500" strokeWidth={2} fill="url(#aaViews)" />
                <Area type="monotone" dataKey="visitors" name="Visitors" stroke="#18181B" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pages</CardTitle>
            <CardDescription>Where people spend the visit</CardDescription>
          </CardHeader>
          <CardContent>
            <RankList rows={(report?.pages ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="path" />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Referrers</CardTitle>
            <CardDescription>Sites that sent the visit</CardDescription>
          </CardHeader>
          <CardContent>
            <RankList rows={(report?.referrers ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="source" />
          </CardContent>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardHeader><CardTitle>Countries</CardTitle></CardHeader>
          <CardContent><RankList rows={(report?.countries ?? []).filter((row) => row.country && row.country !== "Unknown").map((row) => ({ ...row, views: Number(row.views) }))} labelKey="country" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Devices</CardTitle></CardHeader>
          <CardContent><RankList rows={(report?.devices ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="device" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Browsers</CardTitle></CardHeader>
          <CardContent><RankList rows={(report?.browsers ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="browser" /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Systems</CardTitle></CardHeader>
          <CardContent><RankList rows={(report?.systems ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="os" /></CardContent>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Audience</CardTitle>
            <CardDescription>Signed-in role, or a visitor</CardDescription>
          </CardHeader>
          <CardContent><RankList rows={(report?.roles ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="role" /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Languages</CardTitle>
            <CardDescription>Browser language</CardDescription>
          </CardHeader>
          <CardContent><RankList rows={(report?.languages ?? []).map((row) => ({ ...row, views: Number(row.views) }))} labelKey="language" /></CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Campaigns</CardTitle>
            <CardDescription>utm tags on the landing URL</CardDescription>
          </CardHeader>
          <CardContent>
            <RankList
              rows={(report?.campaigns ?? []).map((row) => ({
                views: Number(row.views),
                label: [row.source, row.medium, row.campaign].filter(Boolean).join(" · "),
              }))}
              labelKey="label"
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Product events</CardTitle>
          <CardDescription>Actions beyond a page view, including demo requests</CardDescription>
        </CardHeader>
        <CardContent>
          {(report?.named ?? []).length === 0 ? (
            <p className="py-6 text-center text-[13px] text-muted-foreground">No product events in this range.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {report?.named.map((item) => (
                <span key={item.event} className="rounded-full border px-3 py-1.5 text-[13px]">
                  <span className="capitalize">{eventName(item.event)}</span>
                  <span className="tabular ml-2 font-semibold">{item.views}</span>
                </span>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mt-5">
        <CardHeader>
          <CardTitle>Latest activity</CardTitle>
          <CardDescription>The most recent visits. Names and email addresses are not stored here.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13px]">
              <thead className="text-[11.5px] uppercase tracking-[0.06em] text-subtle">
                <tr className="border-y">
                  <th className="px-5 py-2 font-medium">When</th>
                  <th className="px-3 py-2 font-medium">Path</th>
                  <th className="px-3 py-2 font-medium">Event</th>
                  <th className="px-3 py-2 font-medium">Country</th>
                  <th className="px-3 py-2 font-medium">Device</th>
                  <th className="px-3 py-2 font-medium">Browser</th>
                  <th className="px-5 py-2 font-medium">Audience</th>
                </tr>
              </thead>
              <tbody>
                {(report?.recent ?? []).map((row, index) => (
                  <tr key={`${row.occurred_at}-${index}`} className="border-b last:border-b-0">
                    <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{when(row.occurred_at)}</td>
                    <td className="px-3 py-3 font-medium">{row.path}</td>
                    <td className="px-3 py-3 capitalize text-muted-foreground">{eventName(row.event)}</td>
                    <td className="px-3 py-3">{countryName(row.country)}</td>
                    <td className="px-3 py-3">{row.device}</td>
                    <td className="px-3 py-3">{row.browser}</td>
                    <td className="px-5 py-3">{roleName(row.role)}</td>
                  </tr>
                ))}
                {!loading && !(report?.recent ?? []).length && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-muted-foreground">
                      Visits will show up as people use the site.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </PageContainer>
  );
}
