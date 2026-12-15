import test from "node:test";
import assert from "node:assert/strict";
import { reef, duration, habitats, radius } from "./reef.mjs";
test("portrait and landscape ripples hit equally far in every direction", () => {
  for (const [width, height] of [
    [378, 719],
    [832, 296],
    [600, 600],
  ]) {
    const r = reef("rings");
    r.ringScale = Math.sqrt(height / width);
    const pixels = (radius * Math.sqrt(width * height)) / 600;
    r.animals.length = 0;
    for (const angle of [0, Math.PI / 2, Math.PI / 4])
      for (const delta of [-1, 1]) {
        const dx = ((pixels + delta) * Math.cos(angle) * 600) / width,
          dy = ((pixels + delta) * Math.sin(angle) * 600) / height;
        assert.equal(r.inRange(dx, dy, radius), delta < 0);
        r.animals.push({
          type: 3,
          x: 300 + dx,
          y: 300 + dy,
          phase: 0,
          speed: 0,
        });
      }
    r.drop(300, 300);
    for (let i = 0; i < 20; i++) r.step();
    assert.deepEqual(
      r.animals.map((a) => !!a.until),
      [true, false, true, false, true, false],
    );
  }
});
test("each habitat introduces a species and can be cleared within the clock", () => {
  for (const [i, h] of habitats.entries()) {
    const r = reef("expedition:" + i, i);
    assert.deepEqual(
      [...new Set(r.animals.map((a) => a.type))].sort(),
      Array.from({ length: i + 3 }, (_, j) => j),
    );
    for (let t = 0; t < duration + 301 && !r.done; t++) {
      if (t % 250 === 0) r.drop(300, 300);
      r.step();
    }
    assert.ok(r.done && r.score >= h.goal, h.name);
  }
  assert.ok(reef("2026-12-12").animals.every((a) => a.type < 3));
});
function play(seed, delay = 0) {
  const r = reef(seed);
  for (let t = 0; t < duration + 600 && !r.done; t++) {
    if (t % 180 === delay) r.drop(300, 300);
    r.step();
  }
  return r;
}
test("same inputs replay; date and timing matter", () => {
  const a = play("2026-12-12");
  assert.deepEqual(a.hits, play("2026-12-12").hits);
  assert.notDeepEqual(a.animals, play("2026-12-13").animals);
  assert.notEqual(a.score, play("2026-12-12", 60).score);
  assert.equal(a.drops.length, 5);
  assert.ok(a.done);
  assert.ok(a.depth > 1);
  assert.equal(a.drop(1, 2), false);
});
test("a final cascade can rescue a dive exactly once", () => {
  const r = reef("2026-12-12");
  for (let i = 0; i < 5; i++) assert.ok(r.drop(300, 540));
  assert.equal(r.canDrop, false);
  while (r.waves.length && r.t < 500) {
    r.step();
    assert.equal(r.bonus, r.depth >= 8);
  }
  assert.ok(r.depth > 8);
  assert.equal(r.remaining, 1);
  assert.equal(r.done, false);
  assert.ok(r.drop(300, 300));
  assert.equal(r.drop(300, 300), false);
  while (!r.done && r.t < duration + 301) r.step();
  assert.ok(r.done);
  assert.equal(r.remaining, 0);
});
test("a short chain leaves the normal five-drop limit", () => {
  const r = reef("short");
  r.animals.length = 1;
  for (let i = 0; i < 5; i++) r.drop(r.animals[0].px, r.animals[0].py);
  for (let i = 0; i < 100; i++) r.step();
  assert.equal(r.bonus, false);
  assert.ok(r.done);
  assert.equal(r.remaining, 0);
});
test("final drop resolves beyond the deadline", () => {
  const r = reef("night");
  while (r.t < duration - 1) r.step();
  r.drop(r.animals[0].px, r.animals[0].py);
  r.step();
  assert.equal(r.drop(0, 0), false);
  while (!r.done && r.t < duration + 600) r.step();
  assert.ok(r.done && r.score > 0);
});
