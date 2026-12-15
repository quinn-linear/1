import { course, medal, routes } from "./current.mjs";
import test from "node:test";
import assert from "node:assert/strict";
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
