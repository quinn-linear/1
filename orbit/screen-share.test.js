import test from "node:test";
import assert from "node:assert/strict";
import { audience, inTheatre } from "./screen-share.js";

const seat = { x: -26, y: 3, z: -14, voice: true };
test("only linked peers in the same cinema and within intercom range qualify", () => {
  const viewers = [seat, { ...seat, x: -35 }, { ...seat, z: -6 },
    { ...seat, x: -20 }, { ...seat, voice: false }, { ...seat, x: -56 }];
  assert.deepEqual(audience(seat, viewers), [seat]);
  assert.deepEqual(audience({ ...seat, x: -20 }, viewers), []);
  assert.equal(inTheatre({ x: -36, z: -11 }), true);
  assert.equal(inTheatre({ x: -56, z: -11 }), false);
});
