export interface RunSummary {
  hops: number;
  stars: number;
  bullseyes: number;
  /** One entry per planet reached, true for a bullseye. */
  record: boolean[];
  /** Deepest sector reached: how many black holes you fell through. */
  sector: number;
  /** Sector the run started from (0 unless it picked up from a checkpoint). */
  from: number;
}

export interface DayRecord {
  best: RunSummary | null;
  tries: number;
  /** Deepest sector reached today: runs can start from any sector up to it. */
  reached: number;
}

export const EMPTY_DAY: DayRecord = { best: null, tries: 0, reached: 0 };

/** Unlocks today's checkpoint for a sector the moment you arrive in it. */
export function reachSector(day: DayRecord, sector: number): DayRecord {
  return sector > day.reached ? { ...day, reached: sector } : day;
}

/** Better run: more hops, then more stars, then more bullseyes. */
export function isBetter(a: RunSummary, b: RunSummary | null): boolean {
  if (!b) return true;
  if (a.hops !== b.hops) return a.hops > b.hops;
  if (a.stars !== b.stars) return a.stars > b.stars;
  return a.bullseyes > b.bullseyes;
}

export function recordRun(day: DayRecord, run: RunSummary): { day: DayRecord; newBest: boolean } {
  const newBest = isBetter(run, day.best) && run.hops > 0;
  return { day: { best: newBest ? run : day.best, tries: day.tries + 1, reached: Math.max(day.reached, run.sector) }, newBest };
}

const MAX_STRIP = 12;

/** One emoji per hop: a target for a bullseye, a planet otherwise, then a burst for the fall. */
export function emojiStrip(record: boolean[]): string {
  const marks = record.map((b) => (b ? "\u{1F3AF}" : "\u{1FA90}"));
  const shown = marks.length > MAX_STRIP ? marks.slice(0, MAX_STRIP).join("") + `+${marks.length - MAX_STRIP}` : marks.join("");
  return shown + "\u{1F4A5}";
}

export function shareText(dayNo: number, run: RunSummary, tries: number, url: string): string {
  const lines = [
    `SLING #${dayNo} \u2014 ${run.hops} ${run.hops === 1 ? "hop" : "hops"}${run.from > 0 ? ` (from sector ${run.from + 1})` : ""}`,
    emojiStrip(run.record),
    `\u2B50 ${run.stars}  \u{1F3AF} ${run.bullseyes}${run.sector > 0 ? `  \u{1F573}\uFE0F ${run.sector}` : ""}  \u00B7  ${tries} ${tries === 1 ? "try" : "tries"}`,
  ];
  if (url) lines.push(url);
  return lines.join("\n");
}

export function xIntentUrl(text: string): string {
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}`;
}

export function parseDayRecord(raw: string | null): DayRecord {
  if (!raw) return EMPTY_DAY;
  try {
    const v = JSON.parse(raw) as Partial<DayRecord>;
    const tries = typeof v.tries === "number" && v.tries >= 0 ? Math.floor(v.tries) : 0;
    const b = v.best as Partial<RunSummary> | null | undefined;
    const best =
      b && typeof b.hops === "number" && typeof b.stars === "number" && typeof b.bullseyes === "number" && Array.isArray(b.record)
        ? {
            hops: b.hops,
            stars: b.stars,
            bullseyes: b.bullseyes,
            record: b.record.map(Boolean),
            sector: typeof b.sector === "number" ? b.sector : 0,
            from: typeof b.from === "number" ? b.from : 0,
          }
        : null;
    const reached = Math.max(typeof v.reached === "number" && v.reached >= 0 ? Math.floor(v.reached) : 0, best?.sector ?? 0);
    return { best, tries, reached };
  } catch {
    return EMPTY_DAY;
  }
}
