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
test("two players build all four steps and only the summit can start or stop snow", () => {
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
  assert.ok(!atSwitch(t, foot));
  const summit = { ...foot, y: 5.66 };
  assert.ok(atSwitch(t, summit));
  t = apply(t, "switch", 0, "a", summit);
  assert.equal(t.snow, true);
  assert.equal(apply(t, "switch", 0, "b", summit).snow, false);
});
