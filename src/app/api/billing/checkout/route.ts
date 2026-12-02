import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { planId?: string; audience?: string } | null;
  const planId = body?.planId?.trim();
  if (!planId) return NextResponse.json({ error: "Choose a plan" }, { status: 400 });

  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) {
    return NextResponse.json(
      { error: "Card payments are not turned on for this workspace yet." },
      { status: 503 },
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data: plan, error } = await supabase.from("billing_plans").select("id,name,amount_cents,currency,interval,audience").eq("id", planId).maybeSingle();
  if (error || !plan) return NextResponse.json({ error: "Unknown plan" }, { status: 404 });
  if (!plan.amount_cents) return NextResponse.json({ error: "This plan has no charge" }, { status: 400 });

  const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
  const params = new URLSearchParams({
    mode: "subscription",
    success_url: `${origin}/student/profile?checkout=success`,
    cancel_url: `${origin}/student/profile?checkout=cancel`,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": String(plan.currency || "usd"),
    "line_items[0][price_data][unit_amount]": String(plan.amount_cents),
    "line_items[0][price_data][recurring][interval]": plan.interval === "year" ? "year" : "month",
    "line_items[0][price_data][product_data][name]": String(plan.name),
    client_reference_id: user.id,
    "metadata[plan_id]": plan.id,
    "metadata[user_id]": user.id,
  });
  if (user.email) params.set("customer_email", user.email);

  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const json = (await res.json()) as { url?: string; error?: { message?: string } };
  if (!res.ok || !json.url) {
    return NextResponse.json({ error: json.error?.message || "Stripe did not start checkout" }, { status: 502 });
  }
  return NextResponse.json({ url: json.url });
}
