import assert from "node:assert/strict";
import { test } from "node:test";
import { HAPTICS, WARN_AT, createHaptics, warnStage } from "./haptics.ts";

test("haptic patterns are short, valid and distinct", () => {
  const seen = new Set<string>();
  for (const [name, pattern] of Object.entries(HAPTICS)) {
    assert.ok(pattern.length % 2 === 1, `${name} starts and ends on a pulse`);
    assert.ok(pattern.every((ms) => Number.isInteger(ms) && ms > 0 && ms <= 150), `${name} steps`);
    assert.ok(pattern.reduce((a, b) => a + b, 0) <= 250, `${name} stays brief`);
    seen.add(pattern.join(","));
  }
  assert.ok(HAPTICS.tap[0] <= 12, "the tap is a tick, not a buzz");
  assert.equal(seen.size, Object.keys(HAPTICS).length);
});

test("the orbit warns twice as it decays", () => {
  assert.equal(warnStage(0), 0);
  assert.equal(warnStage(WARN_AT[0] - 0.01), 0);
  assert.equal(warnStage(WARN_AT[0]), 1);
  assert.equal(warnStage(WARN_AT[1]), 2);
  assert.equal(warnStage(1), 2);
});

test("haptics stay silent where vibration is missing or turned off", () => {
  const calls: number[][] = [];
  const nav = globalThis.navigator as unknown as { vibrate?: unknown };
  const before = nav?.vibrate;
  Object.defineProperty(globalThis.navigator, "vibrate", { value: (p: number[]) => (calls.push(p), true), configurable: true, writable: true });
  try {
    const h = createHaptics(true);
    h.play("bullseye");
    h.enabled = false;
    h.play("crash");
    assert.deepEqual(calls, [[16, 40, 30]]);
  } finally {
    Object.defineProperty(globalThis.navigator, "vibrate", { value: before, configurable: true, writable: true });
  }
  const none = createHaptics(true);
  assert.equal(none.supported, false);
  none.play("tap");
});
