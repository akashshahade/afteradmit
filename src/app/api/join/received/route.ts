import { NextResponse } from "next/server";

import { sendEmail } from "@/lib/email/resend";
import { accessRequestReceivedEmail } from "@/lib/email/templates";

function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

export async function POST(request: Request) {
  let body: {
    email?: unknown;
    firstName?: unknown;
    university?: unknown;
    reference?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const email = clean(body.email, 200);
  const firstName = clean(body.firstName, 80);
  const university = clean(body.university, 160);
  const reference = clean(body.reference, 40);

  if (!email.includes("@") || !email.split("@")[1]?.includes(".") || !firstName || !university) {
    return NextResponse.json({ error: "Name, email, and university are required" }, { status: 400 });
  }

  const template = accessRequestReceivedEmail({
    firstName,
    roleLabel: "Student",
    orgName: university,
    reference: reference || null,
  });

  const mail = await sendEmail({
    to: email,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });

  if (!mail.ok) {
    return NextResponse.json({ error: "Could not send the confirmation email" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
