import assert from "node:assert/strict";
import { test } from "node:test";
import { THEMES, WARP_GAP, WORLD_W, makeCourse, planetPos, wellRadius } from "./course.ts";
import { dayNumber, daySeed, isDayKey, localDayKey } from "./daily.ts";
import { EMPTY_DAY, emojiStrip, parseDayRecord, reachSector, recordRun, shareText, xIntentUrl } from "./share.ts";
import { SPEED, STEP, WARP_TIME, cloneGame, launch, newGame, step, type GameState } from "./sim.ts";
import { EMPTY_PROGRESS, chart, parseProgress, recordProgress } from "./progress.ts";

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
      const lap = (2 * Math.PI * p.capture) / (SPEED * p.spin);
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
      if ((probe.phase === "orbit" || probe.phase === "warp") && probe.hops > s.hops) {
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
    assert.equal(s.sector, 3, `${key} fell through three black holes`);
  }
});

test("each sector ends in a black hole and is built from its own bodies", () => {
  for (const key of DAYS) {
    const course = makeCourse(daySeed(key));
    const { planets, sectors } = course;
    assert.ok(sectors.length >= 5);
    for (const sec of sectors) {
      if (sec.hole < planets.length) assert.equal(planets[sec.hole].kind, "hole", `${key} sector ${sec.index} ends in a hole`);
      const end = Math.min(sec.hole, planets.length);
      for (let i = sec.from + 1; i < end; i++) {
        assert.equal(planets[i].sector, sec.index);
        assert.ok(THEMES[sec.theme].kinds.includes(planets[i].kind), `${key} planet ${i} fits its sector`);
      }
      if (sec.index > 0) assert.equal(planets[sec.from - 1].y - planets[sec.from].y, WARP_GAP);
    }
    assert.equal(planets.filter((p) => p.kind === "hole").length, sectors.filter((s) => s.hole < planets.length).length);
  }
});

test("falling into a black hole parks you in the next sector", () => {
  const s = autoplay(newGame(makeCourse(daySeed("2026-12-12"))), 12);
  assert.equal(s.phase, "warp");
  assert.equal(s.course.planets[s.planet].kind, "hole");
  const types: string[] = [];
  for (let i = 0; i < Math.ceil(WARP_TIME / STEP) + 2; i++) {
    step(s, STEP);
    types.push(...s.events.map((e) => e.type));
    s.events.length = 0;
  }
  assert.deepEqual(types, ["arrive"]);
  assert.equal(s.phase, "ready");
  assert.equal(s.planet, 13);
  assert.equal(s.hops, 13);
  assert.equal(s.sector, 1);
  assert.equal(s.record.length, 13);
  // Parked: no decay until you fling.
  for (let i = 0; i < 120 * 10; i++) step(s, STEP);
  assert.equal(s.phase, "ready");
});

test("a run can pick up from a sector reached earlier", () => {
  const course = makeCourse(daySeed("2026-12-12"));
  const sec = course.sectors[2];
  const s = newGame(course, 2);
  assert.equal(s.phase, "ready");
  assert.equal(s.planet, sec.from);
  assert.equal(s.hops, sec.from);
  assert.equal(s.sector, 2);
  assert.equal(s.from, 2);
  assert.deepEqual(s.record, []);
  const played = autoplay(s, sec.from + 5);
  assert.equal(played.hops, sec.from + 5);
  assert.equal(played.record.length, 5, "only hops played this run are recorded");
  assert.equal(newGame(course, 99).sector, course.sectors.length - 1);

  let day = reachSector(EMPTY_DAY, 2);
  assert.equal(day.reached, 2);
  assert.equal(reachSector(day, 1), day);
  day = recordRun(day, { hops: 40, stars: 1, bullseyes: 0, record: [], sector: 3, from: 2 }).day;
  assert.equal(day.reached, 3);
  assert.deepEqual(parseDayRecord(JSON.stringify(day)), day);
  assert.equal(parseDayRecord(JSON.stringify({ tries: 1, best: { hops: 30, stars: 0, bullseyes: 0, record: [], sector: 1 } })).reached, 1);
  assert.match(shareText(12, { hops: 40, stars: 1, bullseyes: 0, record: [], sector: 3, from: 2 }, 3, ""), /^SLING #12 — 40 hops \(from sector 3\)\n/);
});

test("pulsar wells breathe between full and narrow", () => {
  const p = makeCourse(daySeed("2026-12-12")).planets.find((q) => q.kind === "pulsar")!;
  assert.ok(p);
  const sizes = Array.from({ length: 200 }, (_, i) => wellRadius(p, i * 0.02));
  assert.ok(Math.max(...sizes) <= p.capture + 1e-9);
  assert.ok(Math.min(...sizes) < p.capture * 0.75);
  assert.ok(Math.min(...sizes) > p.r + 12, "even at its narrowest there is room to orbit");
});

test("the atlas charts each body once and keeps the deepest run", () => {
  let p = chart(EMPTY_PROGRESS, "pulsar")!;
  p = chart(p, "globe")!;
  assert.deepEqual(p.charted, ["globe", "pulsar"]);
  assert.equal(chart(p, "pulsar"), null);
  let r = recordProgress(p, { hops: 20, sector: 1 });
  assert.equal(r.deeper, true);
  r = recordProgress(r.progress, { hops: 8, sector: 0 });
  assert.equal(r.deeper, false);
  assert.deepEqual(r.progress, { charted: ["globe", "pulsar"], deepestHops: 20, deepestSector: 1, totalHops: 28 });
  assert.deepEqual(parseProgress(JSON.stringify(r.progress)), r.progress);
  assert.deepEqual(parseProgress(JSON.stringify({ charted: ["nope", "hole"], deepestHops: -3 })), { ...EMPTY_PROGRESS, charted: ["hole"] });
  assert.deepEqual(parseProgress("{"), EMPTY_PROGRESS);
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
  const run = { hops: 23, stars: 5, bullseyes: 2, record: Array.from({ length: 23 }, (_, i) => i % 7 === 0), sector: 1, from: 0 };
  const text = shareText(12, run, 7, "https://example.com/sling");
  assert.match(text, /^SLING #12 — 23 hops\n/);
  assert.ok(text.includes("+11"));
  assert.ok(text.includes("7 tries"));
  assert.ok(text.includes("\u{1F573}\uFE0F 1"));
  assert.ok(!shareText(12, { ...run, sector: 0 }, 7, "").includes("\u{1F573}"));
  assert.ok([...text].length < 200);
  assert.equal(emojiStrip([]), "\u{1F4A5}");
  assert.ok(xIntentUrl(text).startsWith("https://x.com/intent/post?text=SLING%20%2312"));
});

test("the daily best keeps the better run and counts every try", () => {
  const a = { hops: 4, stars: 1, bullseyes: 0, record: [false, false, false, true], sector: 0, from: 0 };
  const b = { hops: 4, stars: 2, bullseyes: 0, record: [false, false, false, false], sector: 0, from: 0 };
  let r = recordRun(EMPTY_DAY, { hops: 0, stars: 0, bullseyes: 0, record: [], sector: 0, from: 0 });
  assert.equal(r.newBest, false);
  r = recordRun(r.day, a);
  assert.equal(r.newBest, true);
  r = recordRun(r.day, b);
  assert.equal(r.newBest, true);
  r = recordRun(r.day, a);
  assert.equal(r.newBest, false);
  assert.deepEqual(r.day, { best: b, tries: 4, reached: 0 });
  assert.deepEqual(parseDayRecord(JSON.stringify(r.day)), r.day);
  assert.deepEqual(parseDayRecord("{nope"), EMPTY_DAY);
  assert.deepEqual(parseDayRecord(JSON.stringify({ tries: 3, best: { hops: "x" } })), { best: null, tries: 3, reached: 0 });
});
