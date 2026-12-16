import test from "node:test";
import assert from "node:assert/strict";
import { musicGain, voiceGain } from "./distance.js";
test("proximity is smooth and bounded", () => {
  for (const [gain, end, max, floor] of [
    [voiceGain, 9, 1, 0],
    [(x) => musicGain({ x, z: 0 }), 16, 0.62, 0.093],
  ]) {
    assert.equal(gain(0), max);
    assert.equal(gain(2), max);
    for (let x = 3; x <= end; x++) assert.ok(gain(x) < gain(x - 1));
    assert.equal(gain(end), floor);
    assert.equal(gain(100), floor);
  }
  assert.equal(musicGain({ x: 3, z: 4 }), musicGain({ x: -5, z: 0 }));
});

test("only the library and cinema silence music", () => {
  for (const x of [-26, 26]) {
    assert.equal(musicGain({ x, z: -14 }), 0);
    assert.equal(musicGain({ x, z: -7 }), 0.093);
    assert.equal(musicGain({ x, z: 14 }), 0.093);
  }
  assert.equal(musicGain({ x: 25.55, z: -15.35 }), 0);
  assert.equal(musicGain({ x: 14, z: 12 }), 0.093);
});
