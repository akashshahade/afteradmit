import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/resend";
import { studentWelcomeEmail } from "@/lib/email/templates";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const { data, error } = await supabase.rpc("claim_student_welcome");
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = (Array.isArray(data) ? data[0] : data) as {
    email?: string;
    first_name?: string | null;
    school_name?: string | null;
    requested_org_name?: string | null;
  } | null;

  if (!row?.email) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
  const template = studentWelcomeEmail({
    firstName: row.first_name,
    schoolName: row.school_name || row.requested_org_name || "your university",
    appUrl: `${siteUrl}/student`,
  });

  const mail = await sendEmail({
    to: row.email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (!mail.ok) {
    await supabase.rpc("release_student_welcome");
    return NextResponse.json({ ok: false, error: mail.error }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
