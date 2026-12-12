import { hashString } from "./rng.ts";

/** Day #1 of the daily challenge. */
const EPOCH_UTC = Date.UTC(2026, 11, 1);
const DAY_MS = 86_400_000;

/** The player's local calendar day, `YYYY-MM-DD`; a new course unlocks at local midnight. */
export function localDayKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isDayKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** Sequential challenge number for a day key (#1 is Dec 1, 2026). */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - EPOCH_UTC) / DAY_MS) + 1;
}

export function daySeed(key: string): number {
  return hashString(`sling/${key}`);
}
