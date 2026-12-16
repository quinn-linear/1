import { course, medal, routes } from "./current.mjs";
import test from "node:test";
import assert from "node:assert/strict";
test("each route leaves a quarter second to react and still reach gold", () => {
  for (let i = 0; i < routes.length; i++) {
    const s = course(i);
    assert.equal(s.required, 6 + i);
    let target = 0,
      delay = 0;
    for (let tick = 0; tick < 1800 && !s.done; tick++) {
      if (s.passed !== target) {
        target = s.passed;
        delay = 15;
      }
      const g = s.gates[target];
      if (delay-- > 0 || !g) s.step(0, 0);
      else s.step(g.x - s.x, g.y - s.y);
    }
    assert.equal(medal(s), 3, routes[i]);
    assert.ok(s.speed > 36);
  }
});
test("urchins only slow once on contact and never take a ring", () => {
  for (const offset of [0, 2.21]) {
    const s = course(2),
      a = s.hazards[0];
    s.z = a.z - 0.05;
    s.passed = 7;
    s.x = a.x + offset;
    s.y = a.y;
    s.speed = 40;
    s.hits = 7;
    s.step(0, 0);
    assert.equal(s.slow > 0, offset === 0);
    assert.equal(s.hits, 7);
    const v = s.speed;
    s.step(0, 0);
    assert.ok(s.speed > v - 0.1);
  }
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => course(i).hazards.length),
    [0, 0, 1, 2],
  );
});
