import settings from "../orbit/lights-out.json" with { type: "json" };
import { question } from "../orbit/flags.js";
// Run only against an empty local server backed by a test Redis database.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
const origin = "http://127.0.0.1:" + (process.env.PORT || 3456);
const keys = Array.from({ length: settings.maxPlayers + 1 }, () => randomBytes(16).toString("hex"));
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
  assert.equal(accepted.length, settings.maxPlayers, joins.map((r) => r.status).join(","));
  assert.ok(waiting);
  const states = await Promise.all(
    accepted.map(async (k) => (await sync(k)).json()),
  );
  assert.equal(new Set(states.map((s) => s.slot)).size, settings.maxPlayers);
  for (const s of states) {
    assert.equal(s.players.length, settings.maxPlayers - 1);
    assert.ok(s.players.every((p) => !p.key && p.slot !== s.slot));
  }
  await sync(accepted[0], { x: 7, air: true });
  const view = await (await sync(accepted[1])).json();
  assert.ok(view.players.some((p) => p.x === 7 && p.air));
  const read = async (key, fields) => (await sync(key, fields)).json();
  const seat = { x: -26, z: -14 };
  const screen = (key, action, revision, index) =>
    read(key, { ...seat, film: { action, revision, index } });
  assert.equal((await sync(accepted[0], { ...seat, film: { action: "play", revision: 0, index: 99 } })).status, 400);
  const outside = await read(accepted[0], { film: { action: "play", revision: 0, index: 0 } });
  assert.deepEqual(outside.film, { revision: 0 });
  const start = await screen(accepted[0], "play", 0, 0);
  assert.equal(start.film.start, start.ms);
  assert.equal(start.film.index, 0);
  assert.deepEqual((await screen(accepted[1], "play", 0, 1)).film, start.film);
  const pause = await screen(accepted[1], "pause", start.film.revision);
  assert.equal(pause.film.offset, pause.ms - start.ms);
  assert.equal(pause.film.start, undefined);
  const resume = await screen(accepted[0], "resume", pause.film.revision);
  assert.equal(resume.film.offset, pause.film.offset);
  assert.equal(resume.film.start, resume.ms);
  await sync(accepted[7], { leave: true });
  assert.deepEqual((await read(waiting, seat)).film, resume.film);
  await sync(waiting, { leave: true });
  await read(accepted[7]);
  const stopped = await screen(accepted[1], "stop", resume.film.revision);
  assert.equal(stopped.film.index, undefined);
  assert.deepEqual((await read(accepted[0])).film, stopped.film);
  console.log("Screen 01 range, stale command, pause, resume, late join and stop passed");
  const share = await read(accepted[0], { ...seat, voice: true, presenting: true,
    film: { action: "share", revision: stopped.film.revision } });
  assert.equal(share.film.owner, share.peer);
  const busy = await screen(accepted[1], "play", share.film.revision, 1);
  assert.equal(busy.film.owner, share.peer);
  const host = { ...seat, voice: true, presenting: true };
  const far = { x: -38, z: -20, voice: true };
  const viewer = await read(accepted[1], far);
  const signal = (to) => ({ to, type: "offer", nonce: "0123456789abcdef", sdp: "test" });
  await read(accepted[0], { ...host, signal: signal(viewer.peer) });
  assert.equal((await read(accepted[1], far)).messages[0]?.from, share.peer);
  await read(accepted[1], { ...far, signal: signal(share.peer) });
  assert.equal((await read(accepted[0], host)).messages[0]?.from, viewer.peer);
  await read(accepted[1], { ...far, z: -6, signal: signal(share.peer) });
  assert.deepEqual((await read(accepted[0], host)).messages, []);
  assert.equal((await read(accepted[0], { ...seat, presenting: false })).film.owner, undefined);
  const arcade = { x: 0, z: -27 };
  const { ms } = await read(accepted[0], arcade);
  if (ms % 16000 > 10000)
    await new Promise((resolve) => setTimeout(resolve, 16100 - (ms % 16000)));
  const round = Math.floor((await read(accepted[1], arcade)).ms / 16000),
    choice = question(round).answer;
  const cast = (key, n) =>
    read(key, { ...arcade, guess: { round, choice: n } });
  await Promise.all([
    cast(accepted[0], choice),
    cast(accepted[1], (choice + 1) % 3),
  ]);
  assert.equal((await cast(accepted[1], choice)).me.points, 0);
  const check = await cast(accepted[0], choice);
  assert.equal(check.me.points, 1);
  assert.equal(check.me.voted, round);
  const observer = await read(accepted[2], arcade);
  assert.equal(
    observer.players.find((p) => p.slot === states[0].slot).points,
    1,
  );
  assert.equal(
    (await read(accepted[2], { guess: { round, choice } })).me.points,
    0,
  );
  console.log("Flag answer locks, range and shared scoreboard passed");
  assert.equal((await read(accepted[0], { x: 18, dj: "start" })).party, 0);
  const starts = await Promise.all(
    accepted.slice(0, 2).map((k) => read(k, { z: -3.65, dj: "start" })),
  );
  assert.ok(starts[0].party > 0);
  assert.equal(starts[0].party, starts[1].party);
  await sync(accepted[0], { leave: true });
  const late = await read(waiting);
  assert.equal(late.slot, states[0].slot);
  assert.equal(late.party, starts[0].party);
  assert.ok(late.ms >= late.party);
  await read(waiting, { z: -3.65, dj: "stop" });
  assert.equal((await read(accepted[1])).party, 0);
  const startGame = await read(waiting, { ...settings.rally, lights: { action: "start", revision: 0 } });
  assert.equal(startGame.lights.phase, "lobby");
  assert.deepEqual(startGame.lights.members, [late.peer]);
  assert.deepEqual(startGame.lights.caught, []);
  const join = { action: "join", revision: startGame.lights.revision };
  const joined = await read(accepted[1], { ...settings.rally, lights: join });
  assert.equal(joined.lights.members.length, 2);
  const stale = await read(accepted[2], { ...settings.rally, lights: join });
  assert.deepEqual(stale.lights.members, joined.lights.members);
  const fresh = await read(accepted[2], { ...settings.rally, lights: { ...join, revision: stale.lights.revision } });
  assert.equal(fresh.lights.members.length, 3);
  await sync(accepted[2], { leave: true });
  assert.equal((await read(waiting)).lights.members.length, 2);
  await read(waiting, { z: -3.65, dj: "start" });
  await Promise.all(keys.map((k) => sync(k, { leave: true })));
  assert.equal((await read(waiting)).party, 0);
  console.log(
    "DJ range, simultaneous starts, late join, stop and reset passed",
  );
  console.log(
    "Concurrent admission, snapshots, jumping, full room and seat reuse passed",
  );
} finally {
  await Promise.all(keys.map((k) => sync(k, { leave: true })));
}
