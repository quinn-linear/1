import test from "node:test";
import assert from "node:assert/strict";
import cfg from "../../orbit/lights-out.json" with { type: "json" };
import { advance, idle, type Pilot, type Round, type Command } from "./orbit-lights.ts";
import { illuminated } from "./orbit-beam.ts";

const pilot = (peer: string, x = cfg.rally.x, z = cfg.rally.z): Pilot => ({
  peer, x, y: cfg.eyeHeight, z, yaw: Math.PI, pitch: 0, lamp: true, seen: 0,
});
const team = [pilot("a"), pilot("b"), pilot("c")];
const seekers = [pilot("a", 0, cfg.airlock.z), pilot("b", 0, -3.5), pilot("c", -11, 0)];
function step(g: Round, time: number, actor = "a", command?: Command, people = team) {
  return advance(g, people.map(p => ({ ...p, seen: time })), time, actor, command, undefined, () => 0);
}
function lobby() {
  return step(step(step(idle(), 0, "a", "start"), 1, "b", "join"), 2, "c", "join");
}
const start = cfg.lobbyMs + cfg.hideMs;
const seek = () => step(step(lobby(), cfg.lobbyMs), start, "c", undefined, seekers);

test("only nearby pilots can opt in, with a minimum and a cap", () => {
  const empty = idle();
  assert.equal(step(empty, 0, "a", "start", [pilot("a", 0, 19)]), empty);
  const g = step(empty, 0, "a", "start");
  assert.equal(step(g, 10, "c", "join", [...team.slice(0, 2), pilot("c", 5, -8)]), g);
  const two = step(g, 1, "b", "join");
  assert.equal(step(two, cfg.lobbyMs, "c", "join").outcome, "Not enough players");
  const all = [pilot("a"), ...Array.from({length: cfg.maxPlayers}, (_,i) => pilot(String(i)))];
  const full = all.slice(1).reduce((s,p) => step(s, 10, p.peer, "join", all), g);
  assert.equal(full.members.length, cfg.maxPlayers);
});
test("deadlines, spectators, and replay without a consecutive seeker", () => {
  const hidden = step(lobby(), cfg.lobbyMs);
  assert.equal(hidden.phase, "hide");
  assert.equal(hidden.seeker, "a");
  assert.equal(hidden.ends, start);
  const active = step(hidden, start + 50, "d", "join", [...team, pilot("d")]);
  assert.equal(active.phase, "seek");
  assert.equal(active.ends, start + cfg.seekMs);
  assert.deepEqual(active.members, ["a", "b", "c"]);
  const results = step(active, active.ends);
  assert.equal(results.phase, "results");
  assert.equal(results.ends, active.ends + cfg.resultsMs);
  const standby = step(results, results.ends);
  assert.equal(standby.phase, "idle");
  assert.equal(step(standby, results.ends, "d", "again", [...team,pilot("d")]), standby);
  const again = step(standby, results.ends, "a", "again", seekers);
  const filled = step(step(again, results.ends, "b", "join"), results.ends, "c", "join");
  assert.equal(step(filled, again.ends).seeker, "b");
});
test("losing a hider keeps the timer; losing the seeker restarts Hide", () => {
  const g = seek();
  const fewer = step(g, start + 1, "b", "leave", seekers);
  assert.equal(fewer.phase, "seek");
  assert.equal(fewer.ends, g.ends);
  assert.deepEqual(fewer.members, ["a", "c"]);
  const t = start + cfg.disconnectMs + 1;
  const fresh = advance(g, seekers.map(p => ({...p, seen: p.peer === "a" ? start : t})), t, "b");
  assert.equal(fresh.phase, "hide");
  assert.equal(fresh.ends, t + cfg.hideMs);
  assert.notEqual(fresh.seeker, "a");
  assert.deepEqual(fresh.caught, []);
});
test("flashlight requires angle, depth, range, an open doorway and clear furniture", () => {
  const [a,b] = seekers;
  assert.ok(illuminated(a,b));
  for (const change of [{lamp:false},{yaw:0},{pitch:1}]) assert.ok(!illuminated({...a,...change}, b));
  assert.ok(!illuminated(a, {...b, z: a.z + cfg.catchRange + 1}));
  const east = (z: number) => ({...pilot("a", 5.5, z), yaw: Math.PI / 2});
  assert.ok(illuminated(east(0), pilot("b", 8.5, 0)));
  assert.ok(!illuminated(east(5), pilot("b", 8.5, 5)));
  assert.ok(!illuminated(pilot("a", 4.8, -5), pilot("b", 4.8, -1)));
});
test("a broken beam, moved hider or long gap resets progress; only sustained aim catches", () => {
  let g = step(seek(), start, "a", undefined, seekers);
  assert.equal(g.lock?.target, "b");
  const lost = seekers.map(p => p.peer === "b" ? {...p,x:3} : p);
  g = step(g, start + 200, "b", undefined, lost);
  assert.equal(g.lock, undefined);
  g = step(g, start + 300, "a", undefined, seekers);
  g = step(g, start + 450, "a", undefined, seekers.map(p => ({...p,lamp:false})));
  assert.equal(g.lock, undefined);
  g = step(g, start + 500, "a", undefined, seekers);
  const t = start + 500 + cfg.maxSampleGapMs + 1;
  g = step(g, t, "a", undefined, seekers);
  assert.equal(g.lock?.since, t);
  for (let dt = 100; dt < cfg.catchMs; dt += 100) g = step(g, t + dt, "a", undefined, seekers);
  assert.deepEqual(g.caught, []);
  g = step(g, t + cfg.catchMs, "a", undefined, seekers);
  assert.deepEqual(g.caught, ["b"]);
  const last = [...seekers.slice(0,2), pilot("c", 0, -3.2)];
  for (let dt = 0; dt <= cfg.catchMs; dt += 100) g = step(g, t + cfg.catchMs + 100 + dt, "a", undefined, last);
  assert.equal(g.outcome, "Everyone caught");
  assert.equal(g.lock, undefined);
});
