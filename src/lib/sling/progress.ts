import { BODY_KINDS, type BodyKind } from "./course.ts";

/** What a player has done across every day: the atlas of bodies they have landed on, and their deepest run. */
export interface Progress {
  /** Body kinds landed on at least once, in atlas order. */
  charted: BodyKind[];
  deepestHops: number;
  deepestSector: number;
  totalHops: number;
}

export const EMPTY_PROGRESS: Progress = { charted: [], deepestHops: 0, deepestSector: 0, totalHops: 0 };

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);

export function parseProgress(raw: string | null): Progress {
  if (!raw) return EMPTY_PROGRESS;
  try {
    const v = JSON.parse(raw) as Partial<Progress>;
    const seen = Array.isArray(v.charted) ? v.charted : [];
    return {
      charted: BODY_KINDS.filter((k) => seen.includes(k)),
      deepestHops: num(v.deepestHops),
      deepestSector: num(v.deepestSector),
      totalHops: num(v.totalHops),
    };
  } catch {
    return EMPTY_PROGRESS;
  }
}

/** Adds a body to the atlas. Returns null if it was already charted. */
export function chart(p: Progress, kind: BodyKind): Progress | null {
  if (p.charted.includes(kind)) return null;
  const seen = [...p.charted, kind];
  return { ...p, charted: BODY_KINDS.filter((k) => seen.includes(k)) };
}

/** Folds a finished run in. `deeper` is true when it went further than any run before. */
export function recordProgress(p: Progress, run: { hops: number; sector: number }): { progress: Progress; deeper: boolean } {
  const deeper = run.hops > p.deepestHops;
  return {
    progress: {
      ...p,
      deepestHops: Math.max(p.deepestHops, run.hops),
      deepestSector: Math.max(p.deepestSector, run.sector),
      totalHops: p.totalHops + run.hops,
    },
    deeper,
  };
}
