import test from "node:test";
import assert from "node:assert/strict";
import { daily, deck, limit, run } from "./game.ts";
test("each run deals every answer once, among four distinct choices", () => {
  const cards = run(1234);
  assert.equal(new Set(cards.map((c) => c.answer)).size, deck.length);
  for (const c of cards) {
    assert.equal(new Set(c.choices).size, 4);
    assert.ok(c.choices.includes(c.answer));
    assert.ok(c.clues.every(Boolean));
  }
});
test("UTC deck replays exactly and changes tomorrow", () => {
  const a = daily("2026-12-12");
  assert.equal(a.length, 20);
  assert.deepEqual(a, daily("2026-12-12"));
  assert.notDeepEqual(a, daily("2026-12-13"));
  assert.notDeepEqual(run(6), run(7));
});
test("clock tightens but stays readable", () => {
  assert.ok(limit(0) > limit(4));
  assert.equal(limit(60), 1700);
});
