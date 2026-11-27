export const MORA_FREE_ACCESS_DAYS = 7;
export const MORA_FREE_ACCESS_MS = MORA_FREE_ACCESS_DAYS * 24 * 60 * 60 * 1000;
const TRIAL_STORAGE_KEY = "mora-free-access";

export type MoraTrial = { displayName: string; startedAt: string };

export function isMoraFreeAccessActive(startedAt: string, now = Date.now()) {
  const start = Date.parse(startedAt);
  return Number.isFinite(start) && now >= start && now < start + MORA_FREE_ACCESS_MS;
}

export function moraFreeDaysRemaining(startedAt: string, now = Date.now()) {
  const start = Date.parse(startedAt);
  if (!Number.isFinite(start) || now >= start + MORA_FREE_ACCESS_MS) return 0;
  return Math.max(0, Math.ceil((start + MORA_FREE_ACCESS_MS - now) / (24 * 60 * 60 * 1000)));
}

export function readMoraTrial(): MoraTrial | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(TRIAL_STORAGE_KEY);
    if (!stored) return null;
    const value: unknown = JSON.parse(stored);
    if (!value || typeof value !== "object") return null;
    if (!("displayName" in value) || typeof value.displayName !== "string") return null;
    if (!("startedAt" in value) || typeof value.startedAt !== "string") return null;
    if (!value.displayName.trim() || !Number.isFinite(Date.parse(value.startedAt))) return null;
    return { displayName: value.displayName.trim(), startedAt: value.startedAt };
  } catch {
    return null;
  }
}

export function saveMoraTrial(trial: MoraTrial) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TRIAL_STORAGE_KEY, JSON.stringify(trial));
  } catch {
    // Trial enforcement also uses the authenticated account creation time.
  }
}