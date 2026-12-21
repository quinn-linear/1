import assert from "node:assert/strict";
import test from "node:test";
import {
  startTower,
  moveTower,
  corner,
  floorAt,
  atSwitch,
  heightAt,
  target,
  type Move,
  type Tower,
} from "./orbit-tower.ts";
const player = { x: 25.5, y: 1.66, z: -14 };
function apply(
  t: Tower,
  kind: Move["kind"],
  index: number,
  peer = "a",
  p = player,
) {
  const next = moveTower(t, { kind, index, revision: t.revision }, peer, p);
  assert.ok(next, `${kind} ${index}`);
  return next;
}
test("all 13 cubes start loose and the three extras can fill the snowflake", () => {
  const initial = startTower();
  assert.equal(initial.blocks.length, 13);
  assert.equal(new Set(initial.blocks.map((b) => b.cell)).size, 13);
  assert.equal(heightAt(initial, target), 0);
  for (const [i, block] of initial.blocks.entries()) {
    assert.equal(block.level, 1);
    const held = apply(initial, "take", i);
    assert.equal(heightAt(apply(held, "place", target), target), 1);
  }
  let tower = initial;
  for (const i of [10, 11, 12])
    tower = apply(apply(tower, "take", i), "place", target);
  assert.equal(heightAt(tower, target), 3);
});

test("only one player can hold a cube, and only the top block can move", () => {
  const initial = startTower(),
    held = apply(initial, "take", 0);
  assert.equal(
    moveTower(held, { kind: "take", index: 0, revision: 0 }, "b", player),
    null,
  );
  assert.equal(
    moveTower(held, { kind: "take", index: 0, revision: 1 }, "b", player),
    null,
  );
  assert.equal(
    moveTower(held, { kind: "take", index: 2, revision: 1 }, "a", player),
    null,
  );
  const placed = apply(held, "place", 9);
  assert.equal(heightAt(placed, 9), 2);
  assert.equal(
    moveTower(placed, { kind: "take", index: 7, revision: 2 }, "b", player),
    null,
  );
  assert.equal(
    moveTower(placed, { kind: "take", index: 0, revision: 2 }, "b", player, [
      { ...corner(9), y: 3.66 },
    ]),
    null,
  );
  assert.deepEqual(apply(held, "return", 0).blocks, initial.blocks);
});
test("a jump from three cubes can hit the switch, but a low or wide jump misses", () => {
  let t = startTower();
  for (const i of [0, 1, 2]) t = apply(apply(t, "take", i), "place", target);
  const jump = { ...corner(target), y: 5.84 };
  const move = { kind: "switch", index: 0, revision: t.revision } as const;
  for (const miss of [
    { ...jump, y: 4.66 },
    { ...jump, y: 4.86 },
    { ...jump, x: jump.x + 1 },
  ]) {
    assert.equal(moveTower(t, move, "a", miss), null);
  }
  const hit = apply(t, "switch", 0, "a", { ...jump, x: jump.x + 0.65 });
  assert.equal(hit.snow, true);
  assert.equal(moveTower(hit, move, "a", jump), null);
  assert.equal(apply(hit, "switch", 0, "b", jump).snow, false);
});
test("two players can still use the switch while standing on the fourth step", () => {
  let t = startTower();
  const foot = { ...corner(target), y: 1.66 };
  assert.equal(
    moveTower(t, { kind: "switch", index: 0, revision: 0 }, "a", foot),
    null,
  );
  for (const [i, cell] of [
    [0, 6],
    [1, 6],
    [2, 6],
    [3, 6],
    [4, 10],
    [5, 10],
    [9, 9],
  ]) {
    const peer = i % 2 ? "a" : "b";
    t = apply(apply(t, "take", i, peer), "place", cell, peer);
  }
  for (const [n, cell] of [8, 9, 10, 6].entries())
    assert.equal(floorAt(t, { ...corner(cell), y: 0 }), n + 1);
  assert.ok(!atSwitch(foot));
  const summit = { ...foot, y: 5.66 };
  assert.ok(atSwitch(summit));
  t = apply(t, "switch", 0, "a", summit);
  assert.equal(t.snow, true);
  assert.equal(apply(t, "switch", 0, "b", summit).snow, false);
});
