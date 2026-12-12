import test from "node:test";
import assert from "node:assert/strict";
import { edition, score, total, position } from "./game.ts";
test("same UTC challenge until midnight", () => {
  const day = edition(new Date("2026-12-13T01:00:00+02:00"));
  assert.deepEqual(day, edition(new Date("2026-12-12T00:00Z")));
  assert.notEqual(day.seed, edition(new Date("2026-12-13T00:00Z")).seed);
  const speeds = [0, 1, 2].map((i) => Math.abs(position(400, i, day.seed)));
  assert.ok(speeds[0] > speeds[1] && speeds[1] > speeds[2]);
});
test("symmetric scoring rewards center and averages all three inks", () => {
  assert.equal(score(-0.25), score(0.25));
  assert.equal(score(0.02), 100);
  assert.equal(score(1), 0);
  assert.equal(total([0, 0, -1]), 67);
});
