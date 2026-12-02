export const PROFILE_EVENT = "aa-profile";

export type ProfileSyncDetail = {
  avatarUrl?: string | null;
  firstName?: string;
  lastName?: string;
};

export function publishProfile(detail: ProfileSyncDetail) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(PROFILE_EVENT, { detail }));
}
