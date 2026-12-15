// Smoke-test every lesson without a browser: build all steps, render every
// frame, and check the contract (titles, labels, quiz answers in range).
// Run with: node tests/lessons.test.mjs
import assert from "node:assert/strict";
globalThis.document = { documentElement: { dataset: { theme: "light" } } };
const { LESSONS, TRACKS } = await import("../src/lessons/index.js");

let frames = 0;
for (const l of LESSONS) {
  const steps = l.build(structuredClone(l.params || {}));
  assert.ok(steps.length >= 4, `${l.id}: too few steps`);
  for (const s of steps) {
    assert.ok(s.title, `${l.id}: step without title`);
    const html = l.render(s, l.params || {});
    assert.ok(typeof html === "string" && html.length > 100, `${l.id}: empty render`);
    assert.ok(!/NaN|undefined/.test(html), `${l.id}: NaN/undefined in "${s.title}"`);
    frames++;
  }
  assert.ok(l.quiz.length >= 3, `${l.id}: needs 3 quiz questions`);
  for (const q of l.quiz) assert.ok(q.answer >= 0 && q.answer < q.options.length, `${l.id}: bad quiz answer`);
  assert.equal(l.learn.length, l.learnAt.length, `${l.id}: learn/learnAt mismatch`);
}
console.log(`lessons: ${LESSONS.length} lessons in ${TRACKS.length} tracks, ${frames} frames rendered — all OK`);
