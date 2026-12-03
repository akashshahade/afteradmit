import type { Profile } from "@/lib/auth-profile";

export const PROFILE_EVENT = "aa-profile";

let remembered: Profile | null = null;

/** Last profile the signed-in shell already loaded, so account screens can paint it immediately. */
export function rememberProfile(profile: Profile | null) {
  remembered = profile;
}

export function rememberedProfile() {
  return remembered;
}

export type ProfileSyncDetail = {
  avatarUrl?: string | null;
  firstName?: string;
  lastName?: string;
};

export function publishProfile(detail: ProfileSyncDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail }));
}
