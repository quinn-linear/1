import assert from "node:assert/strict";
import test from "node:test";
import { reef, radius } from "./reef.mjs";
import { course, caveAt } from "./current.mjs";
function advance(r, t) {
  while (!r.done && r.t < t) r.step();
}
test("sonar chains once per pass without spending a drop", () => {
  for (const aspect of [0.6, 1, 1.5]) {
    const r = reef("pod");
    r.ringScale = aspect;
    assert.equal(r.dolphin, null);
    r.drop(1, 1);
    for (const tick of [285, 945]) {
      advance(r, tick);
      const d = r.dolphin;
      assert.equal(r.dolphinAt(d.x + 73 * aspect, d.y), null);
      const n = r.hits.length;
      assert.ok(r.sonar(r.dolphinAt(d.x, d.y)));
      assert.equal(r.sonar(d), false);
      assert.equal(r.dolphin, null);
      assert.ok(r.waves.at(-1).reach > radius * 2);
      advance(r, tick + 80);
      assert.ok(r.hits.length > n);
      assert.equal(r.drops.length, 1);
    }
    assert.equal(r.sonarCount, 2);
    advance(r, 1501);
    assert.equal(r.dolphin, null);
  }
});
test("Echo is a temporary one-drop upgrade, not a permanent boost", () => {
  const r = reef("echo");
  r.animals.length = 0;
  for (let i = 0; i < 4; i++)
    r.animals.push({ x: 100 + i * 62, y: 100, type: 3, phase: 0, speed: 0 });
  r.drop(40, 100);
  advance(r, 75);
  assert.ok(r.echo);
  assert.equal(r.dropReach, radius * 1.5);
  r.drop(400, 400);
  assert.equal(r.echoCount, 1);
  assert.equal(r.dropReach, radius);
  assert.equal(r.waves.at(-1).reach, radius * 1.5);
  const a = reef("echo");
  a.echoUntil = 105;
  advance(a, 105);
  assert.equal(a.echo, false);
});
test("caves penalize a scrape once and later currents pull in opposite directions", () => {
  assert.deepEqual(
    [0, 1, 2, 3].map((i) => course(i).caves.length),
    [0, 1, 2, 3],
  );
  const s = course(1),
    c = s.caves[0];
  s.z = c.a.z + 5;
  s.passed = 4;
  s.speed = 40;
  s.x = 14;
  s.y = -11;
  s.step(0, 0);
  assert.equal(s.scrapes, 1);
  assert.ok(s.speed < 26);
  s.step(0, 0);
  assert.equal(s.scrapes, 1);
  assert.equal(caveAt(c, c.b.z).radius, c.radius);
  for (const i of [2, 3]) {
    const r = course(i);
    r.z = r.tide.start + 1;
    r.passed = 4;
    r.step(0, 0);
    assert.equal(Math.sign(r.x), i === 2 ? 1 : -1);
  }
});
