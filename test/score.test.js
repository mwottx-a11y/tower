// The band plays the right notes: written tunes agree with their changes, and so does whatever the bandleader makes up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TUNES, Leader, chord } from '../src/audio/score.js';

test('every bar of every tune is full, and its strong notes belong to the chord', () => {
  for (const [name, t] of Object.entries(TUNES)) for (const [part, P] of Object.entries(t.parts)) P.mel.forEach((mel, i) => {
    assert.ok(Math.abs(mel.len - t.beats) < 1e-6, `${name} ${part} bar ${i + 1} has ${mel.len} beats`);
    const cs = P.ch[i].map(c => chord(c));
    for (const x of mel) { const c = cs.length > 1 && x.t >= t.beats / 2 ? cs[1] : cs[0]; if (x.d >= 1) assert.ok(c.tones.includes(x.m % 12), `${name} ${part} bar ${i + 1} beat ${x.t}: ${x.m % 12} over ${c.sym}`); }
  });
});
test('the leader keeps time, stays in range, and seldom leaves the chord', () => {
  let q = 1922; const rnd = () => ((q = (q * 16807) % 2147483647) / 2147483647), L = new Leader(rnd);
  for (const [mood, boss] of [['title'], ['day'], ['night'], ['boss', 'klipspringer'], ['boss', 'fouldust'], ['boss', 'wolfsheim'], ['boss', 'biloxi'], ['boss', 'tom'], ['defeat'], ['victory']]) {
    L.call(mood, boss); let n = 0, out = 0;
    for (let i = 0; i < 260; i++) {
      L.want = (i % 90) / 90; const b = L.bar();
      assert.ok(b.bpm > 50 && b.bpm < 230);
      for (const x of b.notes) {
        assert.ok(x.t >= 0 && x.t < b.beats && x.d > 0 && x.d <= b.beats + 0.01 && x.v > 0 && x.v <= 1, JSON.stringify(x));
        if (x.m === undefined) continue;
        assert.ok(Number.isInteger(x.m) && x.m >= 28 && x.m <= 101, JSON.stringify(x));
        let c = b.chords[0].c; for (const k of b.chords) if (x.t >= k.at - 0.02) c = k.c; n++; if (!c.tones.includes(x.m % 12)) out++;
      }
    }
    assert.ok(out / n < 0.08, `${mood} ${boss || ''}: ${(100 * out / n).toFixed(1)}% outside the chord`);
  }
});
