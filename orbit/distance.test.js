import test from "node:test";
import assert from "node:assert/strict";
import { musicGain, voiceGain } from "./distance.js";
test("proximity is smooth and bounded", () => {
  for (const [gain, end, max] of [
    [voiceGain, 9, 1],
    [(x) => musicGain({ x, z: 0 }), 16, 0.62],
  ]) {
    assert.equal(gain(0), max);
    assert.equal(gain(2), max);
    for (let x = 3; x <= end; x++) assert.ok(gain(x) < gain(x - 1));
    assert.equal(gain(end), 0);
    assert.equal(gain(100), 0);
  }
  assert.equal(musicGain({ x: 3, z: 4 }), musicGain({ x: -5, z: 0 }));
});
