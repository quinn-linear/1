import test from "node:test";
import assert from "node:assert/strict";
import { peerLevels, syncMic } from "./voice.js";

test("the airlock silences existing calls, then restores only eligible mics", async () => {
  const self = { x: 0, y: 1.66, z: 0 };
  const nearby = { ...self, peer: "b", voice: true, z: 1 };
  const distant = { ...nearby, peer: "c", z: 12 };
  const levels = waiting => peerLevels("a", [nearby, distant], self, undefined, waiting);
  const sent = [], track = {};
  const link = { tx: { sender: { async replaceTrack(t) { sent.push(t); } } } };
  for (const waiting of [false, true, false]) {
    const calls = levels(waiting);
    assert.equal(calls.has("c"), false);
    link.level = calls.get("b");
    assert.equal(link.level, waiting ? 0 : 1);
    await syncMic(link, track, assert.fail);
  }
  assert.deepEqual(sent, [track, null, track]);
  await syncMic(link, null, assert.fail);
  assert.equal(sent.at(-1), null);
});
