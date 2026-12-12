/** Vibration patterns (ms on, ms off, ...) for each game moment. Short and distinct so they read without looking. */
export const HAPTICS = {
  /** Any tap on the playfield, felt the instant your finger lands. */
  tap: [9],
  /** Buttons on the result card. */
  button: [6],
  capture: [14],
  bullseye: [16, 40, 30],
  star: [6, 30, 6],
  /** The orbit is running out: one nudge, then a double. */
  warn1: [10],
  warn2: [10, 60, 10],
  crash: [70, 40, 120],
  drift: [40, 60, 40],
  newBest: [20, 60, 20, 60, 45],
  /** Pulled into a black hole: a rumble that tightens. */
  warp: [40, 50, 30, 40, 20, 30, 12],
  /** A new body charted in the atlas. */
  chart: [8, 50, 8, 50, 18],
} as const satisfies Record<string, readonly number[]>;

export type HapticName = keyof typeof HAPTICS;

/** Decay fractions at which the orbit warns you. */
export const WARN_AT = [0.68, 0.84] as const;

/** How many warnings a decay fraction has passed (0, 1 or 2). */
export function warnStage(decay: number): number {
  return WARN_AT.filter((t) => decay >= t).length;
}

export interface Haptics {
  enabled: boolean;
  readonly supported: boolean;
  play(name: HapticName): void;
}

export function createHaptics(enabled: boolean): Haptics {
  const supported = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";
  return {
    enabled,
    supported,
    play(name) {
      if (!this.enabled || !supported) return;
      try {
        navigator.vibrate([...HAPTICS[name]]);
      } catch {
        // Blocked before the first tap, or not allowed here.
      }
    },
  };
}
