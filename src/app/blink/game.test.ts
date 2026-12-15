import test from "node:test";
import assert from "node:assert/strict";
import { daily, deck, limit, run, categories } from "./game.ts";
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

test("category decks reproduce their own daily and shuffled challenges", () => {
  for (const category of categories.slice(1)) {
    const cards = run(43, category);
    assert.equal(new Set(cards.map((c) => c.answer)).size, 20);
    assert.deepEqual(cards, run(43, category));
    assert.notDeepEqual(cards, run(44, category));
    assert.equal(daily("2026-12-12", category).length, 20);
    for (const card of cards) {
      assert.equal(new Set(card.choices).size, 4);
      assert.ok(card.choices.includes(card.answer));
      assert.ok(card.clues.every(Boolean));
    }
  }
});

import { advance, empty } from "./progress.ts";
test("stars survive midnight, daily bonus pays once and crowns never duplicate", () => {
  let p = empty;
  for (let i = 0; i < 11; i++) p = advance(p, "2026-12-15", "Christmas", false);
  assert.equal(p.stars, 16);
  p = advance(p, "2026-12-16", "Christmas", true);
  assert.equal(p.today, 1);
  assert.equal(p.stars, 17);
  assert.deepEqual(advance(p, p.day, "Christmas", true).crowns, ["Christmas"]);
});
