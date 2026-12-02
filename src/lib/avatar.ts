/** Stable DiceBear initials portrait. The same seed always returns the same picture. */
export function initialsAvatar(seed: string) {
  const value = seed.trim() || "AfterAdmit";
  return `https://api.dicebear.com/11.x/initials/svg?seed=${encodeURIComponent(value)}`;
}
