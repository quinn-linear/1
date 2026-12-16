import test from "node:test";
import assert from "node:assert/strict";
import { course } from "./current.mjs";

test("reverse and recrossing never award a second boost", () => {
  const s = course(0);
  while (!s.hits && !s.done) s.step(0, 0);
  for (let i = 0; i < 75; i++) s.step(0, 0, -1);
  assert.ok(s.travel < 0 && s.z < s.gates[0].z);
  for (let i = 0; i < 60; i++) s.step(0, 0, 1);
  assert.ok(s.z > s.gates[0].z);
  assert.equal(s.hits, 1);
});

test("pitch and yaw steer, roll rotates the local strafe axis", () => {
  const s = course(0);
  s.pitch = 0.25;
  s.yaw = -0.3;
  s.step(0, 0);
  assert.ok(s.y > 0 && s.x < 0);
  const banked = course(0);
  for (let i = 0; i < 36; i++) banked.step(0, 0, 0, 1);
  banked.step(1, 0);
  assert.ok(banked.y < 0 && Math.abs(banked.x) < 0.01);
});
