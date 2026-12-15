export type AppRole = "student" | "university_admin" | "admin" | "partner";

export type Profile = {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: AppRole;
  school_name: string | null;
  program: string | null;
  intake: string | null;
  onboarding_completed_at?: string | null;
  home_country?: string | null;
  home_city?: string | null;
  visa_type?: string | null;
  funding?: string[] | null;
  dependents?: boolean | null;
  housing?: string | null;
  offer_accepted?: boolean | null;
  avatar_color?: string | null;
  avatar_url?: string | null;
  handle?: string | null;
  bio?: string | null;
  linkedin?: string | null;
  industry?: string | null;
  batch_id?: string | null;
  partner_org_id?: string | null;
  notification_prefs?: Record<string, unknown> | null;
  all_portals?: boolean | null;
  approval_status?: "pending" | "approved" | "rejected" | null;
  requested_role?: "university_admin" | "partner" | "student" | null;
  requested_org_name?: string | null;
  rejection_reason?: string | null;
  application_details?: {
    reference?: string | null;
    program?: string | null;
    plan_status?: string | null;
    welcome_sent?: string | null;
  } | null;
};

/** A student who signed up because their university is not on AfterAdmit yet. */
export function isUnlistedStudent(
  profile: { requested_role?: string | null } | null | undefined,
) {
  return profile?.requested_role === "student";
}

/** A student whose school invited them. Unlisted signups get no mark. */
export function isInvitedStudent(
  profile: { role?: string | null; requested_role?: string | null; school_name?: string | null } | null | undefined,
) {
  if (!profile || profile.role !== "student") return false;
  if (!profile.school_name) return false;
  return profile.requested_role !== "student";
}

export function unlistedPlanActive(
  profile: { application_details?: { plan_status?: string | null } | null; all_portals?: boolean | null } | null | undefined,
) {
  if (profile?.all_portals) return true;
  return profile?.application_details?.plan_status === "active";
}

/** Where an unlisted student should land: review, test checkout, setup, or the app. */
export function unlistedStudentPath(
  profile: Pick<Profile, "approval_status" | "requested_role" | "application_details" | "onboarding_completed_at" | "all_portals"> | null | undefined,
) {
  if (!isUnlistedStudent(profile)) return null;
  if (profile?.approval_status !== "approved") return "/join/waiting";
  if (!unlistedPlanActive(profile)) return "/join/plan";
  if (!profile?.all_portals && !profile?.onboarding_completed_at) return "/onboarding";
  return "/student";
}

export function hasPortalAccess(
  profile: { role?: AppRole | null; all_portals?: boolean | null } | null | undefined,
  portal: AppRole,
) {
  if (!profile) return false;
  if (profile.all_portals) return true;
  return profile.role === portal;
}

const DEMO_ACCOUNTS = new Set([
  "adam.brooks@afteradmit.com",
  "morgan.ellis@afteradmit.com",
  "sam.parker@afteradmit.com",
]);

export function isDemoAccount(email?: string | null) {
  return !!email && DEMO_ACCOUNTS.has(email.trim().toLowerCase());
}

export function displayName(profile: Pick<Profile, "first_name" | "last_name" | "email">) {
  const name = `${profile.first_name} ${profile.last_name}`.trim();
  return name || profile.email;
}

export function initials(profile: Pick<Profile, "first_name" | "last_name" | "email">) {
  const a = profile.first_name?.[0];
  const b = profile.last_name?.[0];
  if (a && b) return `${a}${b}`.toUpperCase();
  return profile.email.slice(0, 2).toUpperCase();
}
