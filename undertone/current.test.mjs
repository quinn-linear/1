import { course, medal, routes } from "./current.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("steering eases in, settles quickly and keeps a bounded wake per swim", () => {
  const s = course(0);
  s.step(1, 0);
  assert.ok(s.vx > 0 && s.vx < 0.5);
  for (let i = 0; i < 18; i++) s.step(1, 0);
  assert.ok(s.vx > 0.9);
  const x = s.x;
  for (let i = 0; i < 80; i++) s.step(0, 0);
  assert.ok(s.x > x && s.x - x < 1);
  assert.ok(s.wake.length <= 40);
  assert.equal(course(0).wake.length, 0);
});
for (const [i, name] of routes.entries())
  test(name + " rewards steering, not idling", () => {
    for (const steer of [false, true]) {
      const s = course(i);
      for (let j = 0; j < 1800 && !s.done; j++) {
        const g = s.gates[s.passed];
        s.step(steer && g ? g.x - s.x : 0, steer && g ? g.y - s.y : 0);
      }
      assert.ok(s.done);
      assert.equal(s.won, steer);
      assert.equal(medal(s), steer ? 3 : 0);
      assert.ok(s.time <= s.limit + 0.017);
    }
  });
