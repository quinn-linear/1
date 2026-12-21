import test from "node:test";
import assert from "node:assert/strict";
import { roomTone } from "./soundscape.js";

test("ambience fills main rooms only while there is no music or ride", () => {
  for (const [x, z] of [[0, 0], [14, 12], [-26, 14], [-14, -14]]) {
    assert.equal(roomTone({ x, z }, false, false), true);
    assert.equal(roomTone({ x, z }, true, false), false);
    assert.equal(roomTone({ x, z }, false, true), false);
  }
  for (const [x, z] of [[25, -14], [-26, -14], [-56, -5], [0, -27], [28, 12]])
    assert.equal(roomTone({ x, z }, false, false), false);
});
