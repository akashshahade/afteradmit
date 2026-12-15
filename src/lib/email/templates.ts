// Branded, email-safe HTML built from AfterAdmit design tokens (globals.css).
// ink #18181b · primary #ff4500 · primary-soft #fff1eb · muted #f4f4f5 · muted-foreground #6e6e76 · border #ececee

const FONT = "'Geist', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

function assetOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "https://afteradmit.vercel.app").replace(/\/$/, "");
}

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function confetti() {
  const bits: { color: string; w: number; h: number; radius: string; lift: number; gap: number; turn: number }[] = [
    { color: "#ff4500", w: 9, h: 9, radius: "50%", lift: 11, gap: 7, turn: 0 },
    { color: "#18181b", w: 5, h: 14, radius: "2px", lift: 2, gap: 8, turn: 18 },
    { color: "#f59e0b", w: 8, h: 8, radius: "50%", lift: 14, gap: 6, turn: 0 },
    { color: "#ff4500", w: 13, h: 5, radius: "2px", lift: 5, gap: 8, turn: -24 },
    { color: "#18181b", w: 7, h: 7, radius: "50%", lift: 0, gap: 7, turn: 0 },
    { color: "#fdba74", w: 4, h: 12, radius: "2px", lift: 8, gap: 8, turn: 32 },
    { color: "#ff4500", w: 10, h: 10, radius: "2px", lift: 13, gap: 7, turn: 18 },
    { color: "#18181b", w: 6, h: 6, radius: "50%", lift: 3, gap: 9, turn: 0 },
    { color: "#f59e0b", w: 5, h: 11, radius: "2px", lift: 10, gap: 6, turn: -16 },
    { color: "#ff4500", w: 8, h: 8, radius: "50%", lift: 1, gap: 0, turn: 0 },
  ];
  const cells = bits
    .map(
      (bit) => `<td valign="top" style="padding:0 ${bit.gap}px 0 0;font-size:0;line-height:0;">
        <table role="presentation" cellpadding="0" cellspacing="0">
          <tr><td height="${bit.lift}" style="height:${bit.lift}px;font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td bgcolor="${bit.color}" width="${bit.w}" height="${bit.h}" style="width:${bit.w}px;height:${bit.h}px;background:${bit.color};border-radius:${bit.radius};font-size:0;line-height:0;transform:rotate(${bit.turn}deg);">&nbsp;</td></tr>
        </table>
      </td>`,
    )
    .join("");
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:2px 0 18px 0;border-collapse:collapse;"><tr>${cells}</tr></table>`;
}

function detailBox(rows: { label: string; value: string }[]) {
  const valid = rows.filter((r) => r.value.trim());
  if (!valid.length) return "";
  const items = valid
    .map(
      (r, idx) => `<tr>
        <td style="padding:${idx === 0 ? "12px 16px 6px 16px" : idx === valid.length - 1 ? "6px 16px 12px 16px" : "6px 16px"};font-family:${FONT};font-size:13px;line-height:19px;color:#6e6e76;width:120px;vertical-align:top;">${esc(r.label)}</td>
        <td style="padding:${idx === 0 ? "12px 16px 6px 16px" : idx === valid.length - 1 ? "6px 16px 12px 16px" : "6px 16px"};font-family:${FONT};font-size:13.5px;line-height:19px;font-weight:600;color:#18181b;vertical-align:top;">${esc(r.value)}</td>
      </tr>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0 4px 0;background:#fafafa;border:1px solid #ececee;border-radius:12px;">
    ${items}
  </table>`;
}

function layout(opts: {
  preheader: string;
  eyebrow: string;
  heading: string;
  body: string;
  cta?: { label: string; url: string };
  footnote?: string;
}) {
  const logoUrl = `${assetOrigin()}/afteradmit-logo.png`;
  const cta = opts.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 6px 0;">
        <tr><td style="border-radius:10px;background:#18181b;">
          <a href="${esc(opts.cta.url)}" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:14.5px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;letter-spacing:-0.01em;">${esc(opts.cta.label)} &rarr;</a>
        </td></tr>
      </table>
      <p style="margin:14px 0 0 0;font-family:${FONT};font-size:12px;line-height:18px;color:#6e6e76;word-break:break-all;">Or copy and paste this link into your browser:<br/><a href="${esc(opts.cta.url)}" style="color:#ff4500;text-decoration:none;">${esc(opts.cta.url)}</a></p>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>${esc(opts.heading)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com"/>
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap" rel="stylesheet"/>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap');
    body, table, td, p, h1, a { font-family: ${FONT} !important; }
  </style>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;-webkit-font-smoothing:antialiased;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${esc(opts.preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:36px 14px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #ececee;border-radius:16px;overflow:hidden;">
        <!-- Subtle brand top accent -->
        <!-- Header with official AfterAdmit logo mark + wordmark -->
        <tr><td style="padding:28px 32px 20px 32px;border-bottom:1px solid #f4f4f5;">
          <img src="${esc(logoUrl)}" width="168" height="32" alt="AfterAdmit" style="display:block;width:168px;height:32px;border:0;"/>
        </td></tr>

        <!-- Body -->
        <tr><td style="padding:28px 32px 32px 32px;font-family:${FONT};color:#121214;">
          <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:#fff1eb;color:#ff4500;font-family:${FONT};font-size:11.5px;font-weight:600;letter-spacing:0.03em;text-transform:uppercase;">${esc(opts.eyebrow)}</div>
          <h1 style="margin:14px 0 12px 0;font-family:${FONT};font-size:24px;line-height:30px;font-weight:600;letter-spacing:-0.03em;color:#18181b;">${esc(opts.heading)}</h1>
          ${opts.body}
          ${cta}
          ${opts.footnote ? `<p style="margin:24px 0 0 0;padding-top:16px;border-top:1px solid #f4f4f5;font-family:${FONT};font-size:12.5px;line-height:19px;color:#6e6e76;">${opts.footnote}</p>` : ""}
        </td></tr>
      </table>

      <!-- Footer -->
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin-top:16px;">
        <tr><td align="center" style="font-family:${FONT};font-size:12px;line-height:18px;color:#6e6e76;">
          © 2026 AfterAdmit, Inc. &middot; From admit to arrival.<br/>
          This message was sent automatically by AfterAdmit. Please do not reply to this email.<br/>
          Need a person? Write to <a href="mailto:info@afteradmit.com" style="color:#18181b;text-decoration:underline;">info@afteradmit.com</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function inviteEmail(input: {
  firstName: string;
  schoolName: string;
  program?: string | null;
  intake?: string | null;
  inviteUrl: string;
  inviteCode?: string | null;
  expiresAt?: string | null;
}) {
  const first = input.firstName.trim() || "there";
  const school = input.schoolName.trim() || "Your university";
  const expires = input.expiresAt
    ? new Date(input.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
    : null;

  const details = detailBox([
    { label: "University", value: school },
    { label: "Program", value: input.program?.trim() || "" },
    { label: "Intake", value: input.intake?.trim() || "" },
    { label: "Invite code", value: input.inviteCode?.trim() || "" },
  ]);

  const body = `
    ${confetti()}
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;"><strong>Congratulations — you got in.</strong> ${esc(school)} has admitted you, and your place on AfterAdmit is ready.</p>
    <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">From here you get a personal pre-arrival roadmap with deadlines, visa &amp; housing guidance, vetted providers, and your incoming classmates.</p>
    ${details}
  `;

  const footnote = [
    input.inviteCode?.trim()
      ? `Your invite code is ${esc(input.inviteCode.trim())}. If the button does not open, go to afteradmit.vercel.app/invite and paste the code.`
      : "",
    expires
      ? `This personal invite expires on ${esc(expires)}. If you didn't expect this email, you can safely ignore it.`
      : "If you didn't expect this email, you can safely ignore it.",
  ]
    .filter(Boolean)
    .join(" ");

  const html = layout({
    preheader: `Congratulations — ${school} admitted you`,
    eyebrow: "You're in",
    heading: `Congratulations, ${first}`,
    body,
    cta: { label: "Claim your place", url: input.inviteUrl },
    footnote,
  });

  const text = [
    `Hi ${first},`,
    "",
    `Congratulations — you got in. ${school} has admitted you, and your place on AfterAdmit is ready.`,
    "Your pre-arrival roadmap, deadlines, visa and housing guidance, and classmates are waiting.",
    input.program ? `Program: ${input.program}` : "",
    input.intake ? `Intake: ${input.intake}` : "",
    "",
    `Claim your place: ${input.inviteUrl}`,
    input.inviteCode?.trim() ? `Invite code: ${input.inviteCode.trim()}` : "",
    input.inviteCode?.trim() ? "Or open afteradmit.vercel.app/invite and paste that code." : "",
    expires ? `This invite link expires on ${expires}.` : "",
    "",
    "This message was sent automatically. Please do not reply. Questions: info@afteradmit.com",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    subject: `Congratulations — you're in at ${school}`,
    html,
    text,
  };
}

export function accessDecisionEmail(input: {
  firstName?: string | null;
  roleLabel: string;
  orgName: string;
  approved: boolean;
  reason?: string | null;
  loginUrl: string;
  reference?: string | null;
}) {
  const first = (input.firstName ?? "").trim() || "there";
  const org = input.orgName.trim() || "your organization";

  if (input.approved && input.roleLabel === "Student") {
    const arn = input.reference?.trim() || "";
    const details = detailBox([
      { label: "ARN", value: arn },
      { label: "University", value: org },
      { label: "Account", value: "Student" },
    ]);
    const body = `
      ${confetti()}
      <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
      <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;"><strong>Congratulations — you're approved.</strong> Welcome to AfterAdmit. Your account for ${esc(org)} is open.</p>
      <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">Sign in to confirm your plan, then answer a few questions. Your roadmap and the student community will be waiting.</p>
      ${details}
    `;
    const html = layout({
      preheader: `Welcome to AfterAdmit — your account is approved`,
      eyebrow: "You're in",
      heading: `Congratulations, ${first}`,
      body,
      cta: { label: "Sign in", url: input.loginUrl },
      footnote: "Questions go to info@afteradmit.com. This mailbox is not monitored.",
    });
    const text = [
      `Hi ${first},`,
      "",
      `Congratulations — you're approved. Welcome to AfterAdmit. Your account for ${org} is open.`,
      arn ? `ARN: ${arn}` : "",
      "Sign in to confirm your plan, then set up your roadmap and join the community.",
      "",
      `Sign in: ${input.loginUrl}`,
      "",
      "Questions: info@afteradmit.com. Please do not reply to this email.",
    ]
      .filter(Boolean)
      .join("\n");
    return { subject: `Congratulations — welcome to AfterAdmit`, html, text };
  }

  if (input.approved) {
    const arn = input.reference?.trim() || "";
    const details = detailBox([
      { label: "ARN", value: arn },
      { label: "Organization", value: org },
      { label: "Workspace", value: input.roleLabel },
    ]);
    const body = `
      ${confetti()}
      <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
      <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;"><strong>Welcome aboard.</strong> ${esc(org)} is approved, and your workspace is open.</p>
      <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">This is the good part. Sign in, add the programs you offer, create the first class, and invite your students. They join from the email you send. No extra approval from us.</p>
      ${details}
    `;
    const html = layout({
      preheader: `${org} is live on AfterAdmit`,
      eyebrow: "You're in",
      heading: "Welcome aboard",
      body,
      cta: { label: "Open your workspace", url: input.loginUrl },
      footnote: "Questions go to info@afteradmit.com. This mailbox is not monitored.",
    });
    const text = [
      `Hi ${first},`,
      "",
      `Welcome aboard. ${org} is approved, and your ${input.roleLabel} workspace is open.`,
      arn ? `ARN: ${arn}` : "",
      "Sign in, add your programs, create the first class, and invite your students.",
      "",
      `Open your workspace: ${input.loginUrl}`,
      "",
      "Questions: info@afteradmit.com. Please do not reply to this email.",
    ]
      .filter(Boolean)
      .join("\n");
    return { subject: `Welcome aboard — ${org} is live on AfterAdmit`, html, text };
  }

  const details = detailBox([
    { label: "Organization", value: org },
    { label: "Requested", value: input.roleLabel },
    { label: "Status", value: "Not approved" },
  ]);
  const reasonBlock = input.reason?.trim()
    ? `<p style="margin:16px 0 0 0;font-family:${FONT};font-size:14px;line-height:22px;color:#3f3f46;"><strong>Note from our team:</strong> ${esc(input.reason.trim())}</p>`
    : "";
  const body = `
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
    <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">We reviewed your <strong>${esc(input.roleLabel)}</strong> request for <strong>${esc(org)}</strong> and could not approve it at this time.</p>
    ${details}
    ${reasonBlock}
  `;
  const html = layout({
    preheader: "Update on your AfterAdmit access request",
    eyebrow: "Access Update",
    heading: "Update on your access request",
    body,
    footnote: "If you believe this was a mistake, reply directly to this email from your institutional work address and our team will re-review.",
  });
  const text = [
    `Hi ${first},`,
    "",
    `We could not approve your ${input.roleLabel} access request for ${org} at this time.`,
    input.reason?.trim() ? `Note: ${input.reason.trim()}` : "",
    "",
    "Reply to this email or write to info@afteradmit.com if you have questions.",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject: "Update on your AfterAdmit access request", html, text };
}

export function accessRequestReceivedEmail(input: {
  firstName?: string | null;
  roleLabel: string;
  orgName: string;
  reference?: string | null;
}) {
  const first = (input.firstName ?? "").trim() || "there";
  const org = input.orgName.trim() || "your organization";

  const student = input.roleLabel === "Student";
  const arn = input.reference?.trim() || "";
  const arnBlock = arn
    ? `<p style="margin:16px 0 0 0;font-family:${FONT};font-size:12px;line-height:18px;letter-spacing:0.06em;text-transform:uppercase;color:#6e6e76;">Your ARN</p>
       <p style="margin:2px 0 0 0;font-family:${FONT};font-size:22px;line-height:28px;font-weight:600;letter-spacing:0.04em;color:#18181b;">${esc(arn)}</p>
       <p style="margin:4px 0 0 0;font-family:${FONT};font-size:13px;line-height:20px;color:#6e6e76;">Keep this number. AfterAdmit uses the same ARN to track your request.</p>`
    : "";
  const details = detailBox(
    student
      ? [
          { label: "ARN", value: arn },
          { label: "University", value: org },
          { label: "Account", value: "Student" },
          { label: "Status", value: "Submitted" },
        ]
      : [
          { label: "ARN", value: arn },
          { label: "Organization", value: org },
          { label: "Workspace", value: input.roleLabel },
          { label: "Status", value: "Pending verification" },
        ],
  );

  const body = student
    ? `
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
    <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">Your request is submitted. We received your AfterAdmit account request for <strong>${esc(org)}</strong>, and our team will review it.</p>
    ${arnBlock}
    ${details}
  `
    : `
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
    <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">We received your onboarding request for <strong>${esc(org)}</strong>. To protect admitted students, our team verifies every organization manually before granting access.</p>
    ${arnBlock}
    ${details}
  `;

  const html = layout({
    preheader: student
      ? `Your AfterAdmit request for ${org} is submitted`
      : `We received your AfterAdmit ${input.roleLabel.toLowerCase()} request`,
    eyebrow: "Request Received",
    heading: student ? "Your request is submitted" : "We're reviewing your request",
    body,
    footnote: student
      ? "You'll receive an email as soon as your account is approved."
      : "You'll receive an email with a direct sign-in link as soon as your workspace is approved.",
  });

  const text = student
    ? [
        `Hi ${first},`,
        "",
        `Your request is submitted. We received your AfterAdmit account request for ${org}.`,
        input.reference?.trim() ? `Your ARN is ${input.reference.trim()}. AfterAdmit uses this number to track the request.` : "",
        "We'll email you as soon as your account is approved.",
        "",
        "Questions: info@afteradmit.com. Please do not reply to this email.",
      ].join("\n")
    : [
        `Hi ${first},`,
        "",
        `We received your ${input.roleLabel} access request for ${org} on AfterAdmit.`,
        input.reference?.trim() ? `Your ARN is ${input.reference.trim()}. AfterAdmit uses this number to track the request.` : "",
        "To protect admitted students, our team verifies every organization manually. We'll email you as soon as your workspace is approved.",
        "",
        "Questions: info@afteradmit.com. Please do not reply to this email.",
      ].join("\n");

  return {
    subject: `We received your AfterAdmit request for ${org}`,
    html,
    text,
  };
}

export function studentWelcomeEmail(input: {
  firstName?: string | null;
  schoolName: string;
  appUrl: string;
}) {
  const first = (input.firstName ?? "").trim() || "there";
  const school = input.schoolName.trim() || "your university";
  const body = `
    ${confetti()}
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Hi ${esc(first)},</p>
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;"><strong>Congratulations — you're onboard.</strong> Welcome to AfterAdmit.</p>
    <p style="margin:0 0 6px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">Your roadmap for ${esc(school)} is ready, and the student community is open. Deadlines, housing, visas, and classmates now live in one place.</p>
    ${detailBox([
      { label: "University", value: school },
      { label: "Next", value: "Open your roadmap" },
    ])}
  `;
  const html = layout({
    preheader: "Congratulations — welcome to AfterAdmit",
    eyebrow: "You're in",
    heading: "Welcome to AfterAdmit",
    body,
    cta: { label: "Open your roadmap", url: input.appUrl },
    footnote: "Questions go to info@afteradmit.com. This mailbox is not monitored.",
  });
  const text = [
    `Hi ${first},`,
    "",
    "Congratulations — you're onboard. Welcome to AfterAdmit.",
    `Your roadmap for ${school} is ready, and the student community is open.`,
    "",
    `Open your roadmap: ${input.appUrl}`,
    "",
    "Questions: info@afteradmit.com. Please do not reply to this email.",
  ].join("\n");
  return { subject: "Congratulations — welcome to AfterAdmit", html, text };
}

const TOPIC_LABEL: Record<string, string> = {
  university: "University demo",
  student: "Student",
  partner: "Partner",
  press: "Press",
};

export function inquiryConfirmationEmail(input: { name: string; reference: string; topic: string }) {
  const kind = TOPIC_LABEL[input.topic] ?? "Inquiry";
  const first = input.name.trim().split(/\s+/)[0] || "there";
  const body = `
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">Thanks, ${esc(first)}. We have your ${esc(kind.toLowerCase())} message.</p>
    <p style="margin:0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">Your enquiry number is <strong style="color:#18181b;">${esc(input.reference)}</strong>. Our team will connect with you shortly. Keep this number if you write to us again.</p>
    ${detailBox([
      { label: "Enquiry", value: input.reference },
      { label: "Support", value: "info@afteradmit.com" },
    ])}
  `;
  return {
    subject: `We received your message — ${input.reference}`,
    html: layout({
      preheader: `Our team will connect with you shortly. Your enquiry number is ${input.reference}.`,
      eyebrow: "AfterAdmit",
      heading: "We've got your message",
      body,
      footnote: "Questions go to info@afteradmit.com. Please include your enquiry number.",
    }),
    text: [
      `Thanks, ${first}. We have your message.`,
      "",
      `Enquiry number: ${input.reference}`,
      "Our team will connect with you shortly.",
      "",
      "Support: info@afteradmit.com",
    ].join("\n"),
  };
}

export function demoInquiryEmail(input: {
  topic: string;
  name: string;
  email: string;
  organization: string;
  detail?: string | null;
  message: string;
  adminUrl: string;
  reference: string;
}) {
  const kind = TOPIC_LABEL[input.topic] ?? "Inquiry";
  const details = detailBox([
    { label: "Enquiry", value: input.reference },
    { label: "From", value: input.name },
    { label: "Email", value: input.email },
    { label: "Organization", value: input.organization },
    { label: "Detail", value: input.detail ?? "" },
    { label: "Topic", value: kind },
  ]);
  const body = `
    <p style="margin:0 0 12px 0;font-family:${FONT};font-size:15px;line-height:24px;color:#121214;">A new ${esc(kind.toLowerCase())} request is waiting.</p>
    <p style="margin:0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">${esc(input.message)}</p>
    ${details}
  `;
  return {
    subject: `${input.reference} — ${kind} — ${input.organization}`,
    html: layout({
      preheader: `${input.name} from ${input.organization} sent a message.`,
      eyebrow: "AfterAdmit",
      heading: "New conversation request",
      body,
      cta: { label: "Open in admin", url: input.adminUrl },
      footnote: "Reply goes to the person who wrote in. This notice was sent automatically.",
    }),
    text: [
      `${input.reference}`,
      `${kind} from ${input.name} <${input.email}>`,
      input.organization,
      input.detail ?? "",
      "",
      input.message,
      "",
      `Open in admin: ${input.adminUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

export function staffInviteEmail(input: { place: string; inviteUrl: string }) {
  const body = `<p style="margin:0;font-family:${FONT};font-size:15px;line-height:24px;color:#3f3f46;">You've been invited to ${esc(input.place)} on AfterAdmit. Accept the invite to set your password and open the workspace.</p>`;
  return {
    subject: `You're invited to ${input.place}`,
    html: layout({
      preheader: `Join ${input.place} on AfterAdmit`,
      eyebrow: "Invitation",
      heading: `Join ${input.place}`,
      body,
      cta: { label: "Accept invite", url: input.inviteUrl },
      footnote: "This message was sent automatically by AfterAdmit. Please do not reply to this email.",
    }),
    text: `You're invited to ${input.place} on AfterAdmit.\n\nAccept: ${input.inviteUrl}\n\nPlease do not reply to this email.`,
  };
}
