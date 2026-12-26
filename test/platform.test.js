// The pacer: how often a held telephone is asked to draw. The sim never sees any of this; it only sees seconds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPacer } from '../src/platform.js';

/** Frames drawn per second, and the gaps between them in beats, once the pacer has got the measure of the screen. */
function watch(hz, fps, { jitter = 0, seconds = 4 } = {}) {
  const p = createPacer(); let t = 1000, seed = 7; const at = [], beat = () => { t += 1000 / hz; seed = seed * 16807 % 2147483647; return p.beat(t + (seed / 2147483647 - 0.5) * jitter, fps); };
  for (let i = 0; i < hz; i++) beat(); for (let i = 0; i < hz * seconds; i++) if (beat()) at.push(i);
  return { rate: at.length / seconds, gaps: [...new Set(at.slice(1).map((b, i) => b - at[i]))].sort() };
}

test('sixty is sixty on any screen, and even where the screen divides', () => {
  assert.deepEqual(watch(60, 60), { rate: 60, gaps: [1] });
  assert.deepEqual(watch(120, 60), { rate: 60, gaps: [2] });
  assert.ok(Math.abs(watch(90, 60).rate - 60) <= 0.5); assert.ok(Math.abs(watch(144, 60).rate - 60) <= 0.5);
});
test('a screen that is nearly sixty never drops a beat, nor does one that trembles', () => {
  for (const hz of [59.94, 60.1, 61]) assert.deepEqual(watch(hz, 60).gaps, [1]);
  assert.deepEqual(watch(60, 60, { jitter: 3 }).gaps, [1]); assert.deepEqual(watch(120, 60, { jitter: 1.5 }).gaps, [2]);
});
test('thirty is every other beat, and a slow screen is not made slower', () => {
  assert.deepEqual(watch(60, 30), { rate: 30, gaps: [2] }); assert.deepEqual(watch(30, 60).gaps, [1]); assert.deepEqual(watch(30, 30).gaps, [1]);
});
test('uncapped means every beat, and a nudge is seen on the next one', () => {
  assert.deepEqual(watch(144, 0), { rate: 144, gaps: [1] });
  const p = createPacer(); let t = 0; for (let i = 0; i < 200; i++) p.beat(t += 1000 / 60, 12);
  while (p.beat(t += 1000 / 60, 12)); p.nudge(); assert.equal(p.beat(t += 1000 / 60, 12), true);
});
test('after a long frame the next beat is drawn', () => {
  const p = createPacer(); let t = 0; for (let i = 0; i < 200; i++) p.beat(t += 1000 / 120, 60);
  assert.equal(p.beat(t += 50, 60), true);
});
