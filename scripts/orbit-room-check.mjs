// Run only against an empty local server backed by a test Redis database.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const origin = "http://127.0.0.1:" + (process.env.PORT || 3456);
const keys = Array.from({ length: 9 }, () => randomBytes(16).toString("hex"));
function sync(key, fields = {}) {
  return fetch(origin + "/api/orbit", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify({
      key,
      name: "Pilot",
      x: 0,
      y: 1.66,
      z: -5,
      yaw: 0,
      air: false,
      ...fields,
    }),
  });
}
try {
  assert.equal((await sync(keys[0], { x: null })).status, 400);
  const joins = await Promise.all(keys.map((k) => sync(k)));
  const accepted = keys.filter((k, i) => joins[i].ok);
  const waiting = keys[joins.findIndex((r) => r.status === 409)];
  assert.equal(accepted.length, 8, joins.map((r) => r.status).join(","));
  assert.ok(waiting);
  const states = await Promise.all(
    accepted.map(async (k) => (await sync(k)).json()),
  );
  assert.equal(new Set(states.map((s) => s.slot)).size, 8);
  for (const s of states) {
    assert.equal(s.players.length, 7);
    assert.ok(s.players.every((p) => !p.key && p.slot !== s.slot));
  }
  await sync(accepted[0], { x: 7, air: true });
  const view = await (await sync(accepted[1])).json();
  assert.ok(view.players.some((p) => p.x === 7 && p.air));
  await sync(accepted[0], { leave: true });
  assert.equal((await (await sync(waiting)).json()).slot, states[0].slot);
  console.log(
    "Concurrent admission, snapshots, jumping, full room and seat reuse passed",
  );
} finally {
  await Promise.all(keys.map((k) => sync(k, { leave: true })));
}
