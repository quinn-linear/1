import assert from "node:assert/strict";
import test from "node:test";
import { question, quiz } from "./flags.js";
test("each round has three distinct choices and one matching country", () => {
  const countries = new Set();
  for (let r = 0; r < 256; r++) {
    const q = question(r);
    countries.add(q.flag[0]);
    assert.equal(new Set(q.options).size, 3);
    assert.equal(q.options[q.answer], q.flag[0]);
  }
  assert.equal(countries.size, 16);
});
test("lock one answer and reject late votes", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 16000 });
  const q = quiz();
  q.choose(q.state().answer);
  q.choose(q.state().answer);
  assert.equal(q.state().players[0].points, 1);
  t.mock.timers.tick(16000);
  assert.equal(q.state().choice, null);
  t.mock.timers.tick(12000);
  q.choose(0);
  assert.equal(q.state().choice, null);
});
