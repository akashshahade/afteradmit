import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

function browserName(ua: string) {
  if (/Edg\//.test(ua)) return "Edge";
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return "Safari";
  if (/Firefox\//.test(ua)) return "Firefox";
  return "Other";
}

function systemName(ua: string) {
  if (/Windows/.test(ua)) return "Windows";
  if (/iPhone|iPad/.test(ua)) return "iOS";
  if (/Mac OS/.test(ua)) return "macOS";
  if (/Android/.test(ua)) return "Android";
  if (/Linux/.test(ua)) return "Linux";
  return "Other";
}

function deviceName(ua: string) {
  if (/iPad|Tablet/i.test(ua)) return "Tablet";
  if (/Mobi|Android/i.test(ua)) return "Mobile";
  return "Desktop";
}

function hostOf(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    session_id?: string;
    path?: string;
    event?: string;
    referrer?: string;
    language?: string;
    viewport?: string;
    utm_source?: string;
    utm_medium?: string;
    utm_campaign?: string;
  } | null;
  if (!body?.path) return new NextResponse(null, { status: 204 });

  const ua = request.headers.get("user-agent") ?? "";
  if (/bot|crawler|spider|headless|playwright|curl\//i.test(ua)) {
    return new NextResponse(null, { status: 204 });
  }
  const siteHost = new URL(request.url).hostname;
  const referrerHost = hostOf(body.referrer ?? "");
  const referrer = !referrerHost || referrerHost === siteHost ? "Direct" : referrerHost;

  const supabase = await createClient();
  await supabase.rpc("record_analytics_event", {
    payload: {
      session_id: body.session_id,
      path: body.path,
      event: body.event || "pageview",
      referrer,
      country: request.headers.get("x-vercel-ip-country") ?? "",
      region: request.headers.get("x-vercel-ip-country-region") ?? "",
      device: deviceName(ua),
      browser: browserName(ua),
      os: systemName(ua),
      language: body.language ?? "",
      viewport: body.viewport ?? "",
      utm_source: body.utm_source ?? "",
      utm_medium: body.utm_medium ?? "",
      utm_campaign: body.utm_campaign ?? "",
    },
  });

  return new NextResponse(null, { status: 204 });
}
