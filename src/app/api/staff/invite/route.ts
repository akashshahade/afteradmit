import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/resend";
import { staffInviteEmail } from "@/lib/email/templates";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    name?: string;
    role?: string;
    kind?: string;
    school?: string;
  } | null;
  if (!body?.email) return NextResponse.json({ error: "Email is required" }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const { data, error } = await supabase.rpc("invite_staff", {
    p_email: body.email,
    p_name: body.name ?? "",
    p_role_label: body.role ?? "Admin",
    p_kind: body.kind ?? "school",
    p_school: body.school ?? "",
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const invite = (Array.isArray(data) ? data[0] : data) as { token?: string; email?: string; school_name?: string | null; kind?: string } | null;
  if (!invite?.token) return NextResponse.json({ error: "Invite was not created" }, { status: 500 });

  const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
  const place = invite.kind === "platform" ? "AfterAdmit" : invite.school_name || "your school";
  const mail = staffInviteEmail({
    place,
    inviteUrl: `${origin}/staff/${invite.token}`,
  });
  const sent = await sendEmail({ to: body.email, subject: mail.subject, html: mail.html, text: mail.text });
  if (!sent.ok) return NextResponse.json({ error: sent.error, invited: true }, { status: 502 });
  return NextResponse.json({ ok: true });
}
