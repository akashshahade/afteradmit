"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

function sessionId() {
  const key = "aa-analytics-session";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const next = crypto.randomUUID();
  sessionStorage.setItem(key, next);
  return next;
}

export function AnalyticsBeacon() {
  const pathname = usePathname();

  React.useEffect(() => {
    if (!pathname || pathname.startsWith("/api")) return;
    if (navigator.webdriver) return;
    const params = new URLSearchParams(window.location.search);
    const payload = {
      session_id: sessionId(),
      path: pathname,
      event: "pageview",
      referrer: document.referrer,
      language: navigator.language,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      utm_source: params.get("utm_source") ?? "",
      utm_medium: params.get("utm_medium") ?? "",
      utm_campaign: params.get("utm_campaign") ?? "",
    };
    void fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  }, [pathname]);

  return null;
}
