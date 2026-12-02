import { NextResponse } from "next/server";

import { demoInquiryEmail, inquiryConfirmationEmail } from "@/lib/email/templates";
import { sendEmail } from "@/lib/email/resend";
import { createClient } from "@/lib/supabase/server";

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://afteradmit.vercel.app").replace(/\/$/, "");

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    topic?: string;
    name?: string;
    email?: string;
    organization?: string;
    detail?: string;
    message?: string;
  } | null;
  if (!body) return NextResponse.json({ error: "Missing message" }, { status: 400 });

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_demo_inquiry", {
    p_topic: body.topic ?? "",
    p_name: body.name ?? "",
    p_email: body.email ?? "",
    p_organization: body.organization ?? "",
    p_detail: body.detail ?? "",
    p_message: body.message ?? "",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const saved = (data ?? {}) as { id?: string; reference?: string };
  const reference = saved.reference ?? "";

  await supabase.rpc("record_analytics_event", {
    payload: {
      session_id: "server",
      path: "/contact",
      event: "demo_request",
      country: request.headers.get("x-vercel-ip-country") ?? "",
    },
  });

  const requestor = body.email?.trim() ?? "";
  const confirmation = inquiryConfirmationEmail({
    name: body.name ?? "",
    reference,
    topic: body.topic ?? "university",
  });
  const mail = demoInquiryEmail({
    topic: body.topic ?? "university",
    name: body.name ?? "",
    email: requestor,
    organization: body.organization ?? "",
    detail: body.detail,
    message: body.message ?? "",
    adminUrl: `${SITE}/admin/leads`,
    reference,
  });
  const [confirmed, sent] = await Promise.all([
    requestor
      ? sendEmail({
          to: requestor,
          subject: confirmation.subject,
          html: confirmation.html,
          text: confirmation.text,
          replyTo: "info@afteradmit.com",
        })
      : Promise.resolve({ ok: false as const, error: "Missing email" }),
    sendEmail({
      to: "info@afteradmit.com",
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      replyTo: requestor || undefined,
    }),
  ]);

  return NextResponse.json({ ok: true, id: saved.id ?? null, reference, mailed: sent.ok, confirmed: confirmed.ok });
}
