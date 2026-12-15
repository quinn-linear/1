import type { Category } from "./game";
export const gates: Partial<Record<Category, number>> = { Food: 5, Sports: 20 };
export const dailyGoal = 10;
export type Progress = {
  stars: number;
  day: string;
  today: number;
  crowns: Category[];
};
export const empty: Progress = { stars: 0, day: "", today: 0, crowns: [] };
export function advance(
  previous: Progress,
  day: string,
  category: Category,
  cleared: boolean,
) {
  const today = (previous.day === day ? previous.today : 0) + 1;
  return {
    day,
    today,
    stars: previous.stars + 1 + (today === dailyGoal ? 5 : 0),
    crowns:
      cleared && !previous.crowns.includes(category)
        ? [...previous.crowns, category]
        : previous.crowns,
  };
}
const key = "doubletake:rewards:v1";
export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(key) || "null");
    if (
      p &&
      Number.isSafeInteger(p.stars) &&
      p.stars >= 0 &&
      Number.isSafeInteger(p.today) &&
      Array.isArray(p.crowns)
    )
      return p;
  } catch {}
  return empty;
}
export function saveProgress(p: Progress) {
  try {
    localStorage.setItem(key, JSON.stringify(p));
  } catch {
    /* Continue with in-memory progress when storage is blocked. */
  }
}
