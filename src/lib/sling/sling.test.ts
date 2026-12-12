import assert from "node:assert/strict";
import { test } from "node:test";
import { WORLD_W, makeCourse, planetPos } from "./course.ts";
import { dayNumber, daySeed, isDayKey, localDayKey } from "./daily.ts";
import { EMPTY_DAY, emojiStrip, parseDayRecord, recordRun, shareText, xIntentUrl } from "./share.ts";
import { SPEED, STEP, cloneGame, launch, newGame, step, type GameState } from "./sim.ts";

const DAYS = ["2026-12-01", "2026-12-12", "2027-01-01", "2027-03-15", "2027-07-04"];

test("each day has its own number and a stable course", () => {
  assert.equal(dayNumber("2026-12-01"), 1);
  assert.equal(dayNumber("2026-12-12"), 12);
  assert.equal(dayNumber("2027-01-01"), 32);
  assert.equal(localDayKey(new Date(2026, 11, 5, 23, 59)), "2026-12-05");
  assert.ok(isDayKey("2026-12-05") && !isDayKey("2026-12-5"));
  assert.deepEqual(makeCourse(daySeed("2026-12-12")), makeCourse(daySeed("2026-12-12")));
  assert.notDeepEqual(makeCourse(daySeed("2026-12-12")).planets[3], makeCourse(daySeed("2026-12-13")).planets[3]);
});

test("planets stay on the board, wells never overlap and each orbit outlasts a lap", () => {
  for (const key of DAYS) {
    const { planets } = makeCourse(daySeed(key));
    for (let i = 0; i < planets.length; i++) {
      const p = planets[i];
      assert.ok(p.x - p.swayAmp - p.capture >= 0 && p.x + p.swayAmp + p.capture <= WORLD_W, `${key} planet ${i}'s well is on the board`);
      assert.ok(p.capture > p.r + 20, `${key} planet ${i} has a well`);
      const lap = (2 * Math.PI * p.capture) / SPEED;
      assert.ok(p.decay > lap, `${key} planet ${i} decays after a full lap`);
      if (i > 0) {
        const q = planets[i - 1];
        const gap = Math.abs(q.y - p.y);
        assert.ok(gap > p.capture + q.capture, `${key} wells ${i - 1}/${i} apart`);
      }
    }
  }
});

/** Flings the moment a simulated fling would land on a new planet. */
function autoplay(s: GameState, maxHops: number): GameState {
  let guard = 0;
  while (s.phase !== "dead" && s.hops < maxHops && guard++ < 2_000_000) {
    if (s.phase === "ready" || s.phase === "orbit") {
      const probe = cloneGame(s);
      launch(probe);
      while (probe.phase === "flight") step(probe, STEP);
      if (probe.phase === "orbit" && probe.hops > s.hops) {
        launch(s);
        continue;
      }
    }
    step(s, STEP);
    s.events.length = 0;
  }
  return s;
}

test("every daily course is beatable 60 planets deep", () => {
  for (const key of DAYS) {
    const s = autoplay(newGame(makeCourse(daySeed(key))), 60);
    assert.equal(s.phase === "dead" ? `died at ${s.hops} (${s.cause})` : "ok", "ok", key);
    assert.equal(s.record.length, s.hops);
  }
});

test("waiting too long crashes, flinging into space drifts away", () => {
  const course = makeCourse(daySeed("2026-12-12"));
  const ready = newGame(course);
  for (let i = 0; i < 120 * 20; i++) step(ready, STEP);
  assert.equal(ready.phase, "ready", "the first planet waits for you");

  const s = autoplay(newGame(course), 1);
  assert.equal(s.phase, "orbit");
  let n = 0;
  while (s.phase === "orbit" && n++ < 120 * 10) step(s, STEP);
  assert.equal(s.cause, "crash");

  const drift = newGame(course);
  drift.angle = 0; // flings straight down, away from the course
  launch(drift);
  while (drift.phase === "flight") step(drift, STEP);
  assert.equal(drift.cause, "drift");
  assert.deepEqual(drift.events.map((e) => e.type), ["launch", "dead"]);
});

test("swaying planets move sideways only", () => {
  const { planets } = makeCourse(daySeed("2027-03-15"));
  const p = planets.find((q) => q.swayAmp > 0)!;
  assert.ok(p);
  assert.equal(planetPos(p, 1.3).y, p.y);
  assert.ok(Math.abs(planetPos(p, 1.3).x - p.x) <= p.swayAmp + 1e-9);
});

test("share text is short, spoiler-free and only prefills a post", () => {
  const run = { hops: 23, stars: 5, bullseyes: 2, record: Array.from({ length: 23 }, (_, i) => i % 7 === 0) };
  const text = shareText(12, run, 7, "https://example.com/sling");
  assert.match(text, /^SLING #12 — 23 hops\n/);
  assert.ok(text.includes("+11"));
  assert.ok(text.includes("7 tries"));
  assert.ok([...text].length < 200);
  assert.equal(emojiStrip([]), "\u{1F4A5}");
  assert.ok(xIntentUrl(text).startsWith("https://x.com/intent/post?text=SLING%20%2312"));
});

test("the daily best keeps the better run and counts every try", () => {
  const a = { hops: 4, stars: 1, bullseyes: 0, record: [false, false, false, true] };
  const b = { hops: 4, stars: 2, bullseyes: 0, record: [false, false, false, false] };
  let r = recordRun(EMPTY_DAY, { hops: 0, stars: 0, bullseyes: 0, record: [] });
  assert.equal(r.newBest, false);
  r = recordRun(r.day, a);
  assert.equal(r.newBest, true);
  r = recordRun(r.day, b);
  assert.equal(r.newBest, true);
  r = recordRun(r.day, a);
  assert.equal(r.newBest, false);
  assert.deepEqual(r.day, { best: b, tries: 4 });
  assert.deepEqual(parseDayRecord(JSON.stringify(r.day)), r.day);
  assert.deepEqual(parseDayRecord("{nope"), EMPTY_DAY);
  assert.deepEqual(parseDayRecord(JSON.stringify({ tries: 3, best: { hops: "x" } })), { best: null, tries: 3 });
});
