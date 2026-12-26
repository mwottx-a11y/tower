// The band's book: tunes, and a bandleader who decides who plays what. Pure music, no sound: everything here is numbers, and testable in node.
//
// Tunes are written in C (or A minor) and transposed. A bar of melody is "pitch:beats" tokens, r for a rest. Two chords in a bar are joined by "/".
// Leader.bar() returns the next bar:  { beats, bpm, swing, chords:[{at, c}], notes:[{i, t, d, m, v, …}] }  with t and d in beats, already swung.
// All the tunes are original; the changes are the common property of 1922.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = {
  '6': [[0, 4, 7, 9], [0, 2, 4, 5, 7, 9, 11]], '7': [[0, 4, 7, 10], [0, 2, 4, 5, 7, 9, 10]], M7: [[0, 4, 7, 11], [0, 2, 4, 5, 7, 9, 11]], '': [[0, 4, 7], [0, 2, 4, 5, 7, 9, 11]],
  m6: [[0, 3, 7, 9], [0, 2, 3, 5, 7, 9, 11]], m7: [[0, 3, 7, 10], [0, 2, 3, 5, 7, 9, 10]], m: [[0, 3, 7], [0, 2, 3, 5, 7, 8, 10]], o7: [[0, 3, 6, 9], [0, 2, 3, 5, 6, 8, 9, 11]],
};
export function chord(sym, shift = 0) {
  const m = /^([A-G])([#b]?)(.*)$/.exec(sym), q = QUAL[m[3]]; if (!q) throw new Error('No such chord: ' + sym);
  const root = (PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift + 24) % 12;
  return { sym, root, q: m[3], tones: q[0].map(x => (root + x) % 12), scale: q[1].map(x => (root + x) % 12), minor: m[3][0] === 'm', third: (root + q[0][1]) % 12, fifth: (root + q[0][2]) % 12, top: (root + (q[0][3] === undefined ? 0 : q[0][3])) % 12 };
}
export function pitch(tok) { const m = /^([A-G])([#b]?)(\d)$/.exec(tok); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
const bars = str => str.split('|').map(b => b.trim());
/** "E5:1 r:.5 …" -> [{t, d, m}] */
export function line(str) { let t = 0; const out = []; for (const k of str.split(/\s+/)) { if (!k) continue; const [p, d] = k.split(':'); if (p !== 'r') out.push({ t, d: +d, m: pitch(p) }); t += +d; } return Object.assign(out, { len: t }); }

const T = (name, o) => {
  const parts = {};
  for (const k in o.parts) { const [ch, mel] = o.parts[k]; parts[k] = { ch: bars(ch).map(b => b.split('/')), mel: bars(mel).map(line) }; if (parts[k].ch.length !== parts[k].mel.length) throw new Error(name + ' ' + k); }
  return { name, beats: 4, ...o, parts };
};

export const TUNES = {
  // ── the title: a waltz for somebody across the water, and the same thing with a pulse ──
  waltz: T('The Green Light Waltz', {
    beats: 3, bpm: 98, swing: 0.5, keys: [5, 3], form: ['A', 'A2', 'B', 'A2'], parts: {
      A: ['C6|C6|A7|A7|Dm7|G7|C6|G7', 'E5:2 G5:1|E5:2 C5:1|E5:2 C#5:1|A4:2 r:1|F5:2 A5:1|F5:2 D5:1|E5:3|D5:1 B4:1 G4:1'],
      A2: ['C6|C6|A7|A7|Dm7|G7|C6|C6', 'E5:2 G5:1|E5:2 C5:1|E5:2 C#5:1|G5:2 E5:1|F5:1 A4:1 D5:1|B4:2 D5:1|C5:3|C5:1 r:2'],
      B: ['F6|Fm6|C6|A7|D7|D7|Dm7|G7', 'A5:2 C6:1|Ab5:2 F5:1|G5:2 E5:1|C#5:1 E5:1 G5:1|F#5:2 A5:1|F#5:1 D5:1 A4:1|F5:2 D5:1|B4:1 D5:1 F5:1'] } }),
  dock: T('Minute and Far Away', {
    bpm: 84, swing: 0.6, keys: [3, 0], form: ['A', 'A2', 'B', 'A2'], parts: {
      A: ['C6|E7|Am7|C7|F6|Fm6|C6/A7|Dm7/G7', 'G4:1 E5:2 D5:.5 C5:.5|D5:1.5 B4:.5 G#4:2|C5:1 A4:.5 B4:.5 C5:1 E5:1|Bb4:3 r:1|A4:1 C5:1 F5:1.5 E5:.5|D5:1 C5:.5 Ab4:.5 F4:2|E5:1.5 D5:.5 C#5:1 E5:1|D5:1 A4:1 B4:1 r:1'],
      A2: ['C6|E7|Am7|C7|F6|Fm6|C6/G7|C6', 'G4:1 E5:2 D5:.5 C5:.5|D5:1.5 B4:.5 G#4:2|C5:1 A4:.5 B4:.5 C5:1 E5:1|G5:3 r:1|A5:1 F5:1 C5:1.5 A4:.5|Ab4:1 C5:1 D5:1 F5:1|E5:1 G4:1 B4:1 D5:1|C5:3 r:1'],
      B: ['Dm7|G7|C6|A7|D7|D7|Dm7|G7', 'F5:1.5 E5:.5 D5:1 A4:1|B4:3 r:1|G5:1.5 E5:.5 C5:1 A4:1|C#5:3 r:1|F#5:1.5 E5:.5 D5:1 A4:1|C5:2 A4:1 F#4:1|A4:1 D5:1 F5:1.5 D5:.5|B4:1 G4:1 D5:1 r:1'] } }),

  // ── by day: the morning after, unhurried ──
  morning: T('The Morning After', {
    bpm: 104, swing: 0.62, keys: [3, -2, 5], form: ['A', 'A', 'B', 'A'], parts: {
      A: ['C6|Am7|Dm7|G7|Em7|A7|Dm7/G7|C6', 'E5:2.5 D5:.5 C5:.5 G4:.5|A4:3 r:1|F5:2.5 E5:.5 D5:.5 A4:.5|B4:3 r:1|G5:1.5 E5:.5 B4:1 D5:1|C#5:2 E5:1 r:1|F5:1 A4:1 B4:1 D5:1|C5:3 r:1'],
      B: ['F6|Fm6|C6|A7|D7|D7|Dm7|G7', 'A5:1.5 F5:.5 C5:1 D5:1|Ab5:1.5 F5:.5 D5:2|G5:1.5 E5:.5 C5:1 A4:1|C#5:2 E5:1 G5:1|F#5:2.5 E5:.5 D5:1|A4:1 D5:1 F#5:1 r:1|F5:2.5 E5:.5 D5:1|B4:1 D5:1 G5:1 r:1'] } }),
  hydrangeas: T('Something in the Hydrangeas', {
    bpm: 112, swing: 0.62, keys: [-4, 1, 0], form: ['A', 'A', 'B', 'A'], parts: {
      A: ['C6/C#o7|Dm7/G7|C6/C#o7|Dm7/G7|C7|F6/Fm6|C6/G7|C6', 'G4:1 C5:1 E5:1 C#5:1|D5:1 F5:1 D5:2|E5:1 G5:1 E5:1 Bb4:1|A4:1 D5:1 B4:1 r:1|C5:.5 E5:.5 G5:1 Bb5:2|A5:1.5 F5:.5 Ab5:1.5 F5:.5|E5:1 C5:1 D5:1 B4:1|C5:3 r:1'],
      B: ['E7|E7|A7|A7|D7|D7|G7|G7', 'r:1 G#4:1 B4:1 E5:1|D5:3 r:1|r:1 A4:1 C#5:1 E5:1|G5:3 r:1|r:1 A4:1 D5:1 F#5:1|A5:3 r:1|r:1 B4:1 D5:1 F5:1|G5:1 F5:1 D5:1 r:1'] } }),
  finger: T('Finger-Bowl Blues', {
    bpm: 92, swing: 0.64, keys: [5, -2, 3], form: ['A'], blues: true, parts: {
      A: ['C7|F7|C7|C7|F7|F#o7|C7|A7|D7|G7|C7/A7|D7/G7', 'r:.5 G4:.5 Bb4:.5 C5:.5 E5:2|Eb5:1 C5:.5 A4:.5 C5:2|r:.5 G4:.5 Bb4:.5 C5:.5 E5:1 G5:1|E5:1 C5:3|r:.5 A4:.5 C5:.5 D5:.5 Eb5:1 F5:1|Eb5:1.5 C5:.5 A4:2|r:.5 G4:.5 C5:.5 D5:.5 E5:2|C#5:1.5 E5:.5 G5:2|F#5:1 D5:.5 E5:.5 F#5:1 A5:1|F5:1.5 D5:.5 B4:2|C5:2 E5:1 C#5:1|D5:1 A4:1 B4:1 r:1'] } }),

  // ── by night ──
  stomp: T('West Egg Stomp', {
    bpm: 184, swing: 0.6, keys: [-2, 3, 5], form: ['A', 'A2', 'B', 'A2'], parts: {
      A: ['C6|A7|D7|G7|C6|A7|D7/G7|C6/G7', 'r:.5 G4:.5 C5:.5 D5:.5 E5:1 G5:1|E5:1.5 C#5:1.5 r:1|r:.5 A4:.5 D5:.5 E5:.5 F#5:1 A5:1|F5:1.5 D5:.5 B4:1 r:1|r:.5 G4:.5 C5:.5 D5:.5 E5:1 G5:1|A5:1.5 G5:.5 E5:1 C#5:1|D5:1 F#5:.5 A5:.5 G5:.5 F5:.5 D5:.5 B4:.5|C5:2 r:2'],
      A2: ['C6|A7|D7|G7|C6|A7|D7/G7|C6', 'r:.5 G4:.5 C5:.5 D5:.5 E5:1 G5:1|E5:1.5 C#5:1.5 r:1|r:.5 A4:.5 D5:.5 E5:.5 F#5:1 A5:1|F5:1.5 D5:.5 B4:1 r:1|r:.5 G4:.5 C5:.5 D5:.5 E5:1 G5:1|A5:1.5 G5:.5 E5:1 C#5:1|A5:1 F#5:1 G5:.5 D5:.5 B4:1|C5:1.5 G4:.5 C5:1 r:1'],
      B: ['E7|E7|A7|A7|D7|D7|G7|G7', 'G#5:1.5 E5:2.5|r:.5 B4:.5 E5:.5 F#5:.5 G#5:1 B5:1|G5:1.5 E5:2.5|r:.5 C#5:.5 E5:.5 F#5:.5 G5:1 A5:1|F#5:1.5 D5:2.5|r:.5 A4:.5 D5:.5 E5:.5 F#5:1 A5:1|F5:1.5 D5:.5 B4:1 D5:1|G5:1 A5:.5 B5:.5 G5:1 r:1'] } }),
  knees: T('Terrible Knees', {
    bpm: 196, swing: 0.58, keys: [-4, 0, 1], form: ['A', 'A2', 'B', 'A2'], charleston: true, parts: {
      A: ['C6|E7|A7|A7|D7|G7|C6/A7|D7/G7', 'C5:1.5 E5:1.5 C5:.5 D5:.5|E5:1.5 G#5:1.5 E5:.5 F#5:.5|G5:1.5 E5:1 A5:.5 G5:.5 E5:.5|C#5:2 r:2|F#5:1.5 A5:1.5 F#5:.5 E5:.5|D5:1.5 F5:1 B4:.5 D5:.5 F5:.5|E5:1 G5:1 E5:1 C#5:1|D5:1 A4:1 B4:1 D5:1'],
      A2: ['C6|E7|A7|A7|D7|G7|C6|C6', 'C5:1.5 E5:1.5 C5:.5 D5:.5|E5:1.5 G#5:1.5 E5:.5 F#5:.5|G5:1.5 E5:1 A5:.5 G5:.5 E5:.5|C#5:2 r:2|F#5:1.5 A5:1.5 F#5:.5 E5:.5|D5:1.5 F5:1 B4:.5 D5:.5 F5:.5|E5:1 G5:.5 E5:.5 C5:2|r:4'],
      B: ['F6|F#o7|C6|A7|D7|D7|G7|G7', 'A5:1 A5:.5 F5:.5 A5:1 C6:1|A5:1.5 F#5:.5 Eb5:2|G5:1 G5:.5 E5:.5 G5:1 A5:1|G5:1.5 E5:.5 C#5:2|r:.5 D5:.5 F#5:.5 A5:.5 C6:1 A5:1|F#5:1.5 D5:.5 A4:2|r:.5 G4:.5 B4:.5 D5:.5 F5:1 D5:1|G5:1 F5:1 D5:1 B4:1'] } }),
  lawful: T('Volstead Shuffle', {
    bpm: 172, swing: 0.63, keys: [5, -2, 0], form: ['A'], blues: true, parts: {
      A: ['C7|F7|C7|C7|F7|F#o7|C7|A7|D7|G7|C7/A7|D7/G7', 'r:.5 G4:.5 Bb4:.5 C5:.5 D#5:.5 E5:.5 G5:1|Eb5:1 C5:.5 A4:.5 C5:1 r:1|r:.5 G4:.5 Bb4:.5 C5:.5 D#5:.5 E5:.5 G5:1|Bb5:1.5 G5:.5 E5:1 r:1|r:.5 A4:.5 C5:.5 D5:.5 Eb5:1 F5:1|Eb5:1.5 C5:.5 A4:1 r:1|r:.5 G4:.5 C5:.5 D5:.5 E5:1 G5:1|E5:1.5 G5:.5 C#5:1 r:1|D5:.5 E5:.5 F#5:.5 A5:.5 C6:1 A5:1|B5:.5 A5:.5 G5:.5 F5:.5 D5:1 B4:1|C5:1 E5:1 C#5:1 E5:1|D5:1 A4:1 B4:1 r:1'] } }),
  crypt: T('The Late Mr. Becker', {
    bpm: 178, swing: 0.59, keys: [-2, 3, 0], form: ['A', 'A2', 'B', 'A2'], parts: {
      A: ['Am6|Am6|E7|E7|E7|E7|Am6|E7', 'A4:1 C5:.5 E5:.5 F#5:1 E5:1|C5:1.5 A4:.5 E5:2|G#4:1 B4:.5 D5:.5 E5:1 D5:1|B4:1.5 G#4:.5 B4:2|r:.5 E5:.5 D#5:.5 E5:.5 G#5:1 B5:1|B5:.5 A5:.5 G#5:.5 F#5:.5 E5:1 D5:1|C5:1 A4:.5 C5:.5 E5:1 A5:1|G#5:1 E5:1 D5:1 B4:1'],
      A2: ['Am6|Am6|E7|E7|E7|E7|Am6|Am6', 'A4:1 C5:.5 E5:.5 F#5:1 E5:1|C5:1.5 A4:.5 E5:2|G#4:1 B4:.5 D5:.5 E5:1 D5:1|B4:1.5 G#4:.5 B4:2|r:.5 E5:.5 D#5:.5 E5:.5 G#5:1 B5:1|B5:.5 A5:.5 G#5:.5 F#5:.5 E5:1 D5:1|C5:1 E5:1 A5:1 E5:1|A4:2 r:2'],
      B: ['Dm6|Dm6|Am6|Am6|B7|B7|E7|E7', 'F5:1.5 A5:.5 F5:1 D5:1|B4:.5 D5:.5 F5:.5 A5:.5 B5:2|E5:1.5 A5:.5 E5:1 C5:1|A4:.5 C5:.5 E5:.5 F#5:.5 A5:2|D#5:1 F#5:.5 A5:.5 B5:1 A5:1|F#5:1.5 D#5:.5 B4:2|r:.5 B4:.5 E5:.5 F#5:.5 G#5:1 B5:1|B5:1 G#5:1 E5:1 D5:1'] } }),

  // ── guests of honour. Each in his own key ──
  klipspringer: T('He Was in the Walls', {
    bpm: 188, swing: 0.54, keys: [3], form: ['A', 'A', 'B', 'A'], lead: 'piano', parts: {
      A: ['Am6|Am6|F7|E7|Am6|Dm6|E7|Am6', 'A5:.5 G#5:.5 A5:.5 E5:.5 C5:1 r:1|C5:.5 B4:.5 C5:.5 E5:.5 A4:1 r:1|A5:.5 G#5:.5 A5:.5 F5:.5 C5:1 Eb5:1|B4:.5 D5:.5 G#5:.5 B5:.5 E5:1 r:1|A5:.5 G#5:.5 A5:.5 E5:.5 C5:1 E5:1|F5:.5 E5:.5 F5:.5 D5:.5 A4:1 D5:1|G#5:.5 F#5:.5 G#5:.5 E5:.5 D5:1 B4:1|A4:2 r:2'],
      B: ['Dm6|Dm6|Am6|Am6|B7|B7|E7|E7', 'D5:1 F5:.5 A5:.5 r:1 A5:1|F5:1 D5:1 A4:2|C5:1 E5:.5 A5:.5 r:1 A5:1|E5:1 C5:1 A4:2|D#5:1 F#5:.5 B5:.5 r:1 B5:1|A5:1 F#5:1 D#5:2|E5:1 G#5:.5 B5:.5 r:1 B5:1|G#5:1 E5:1 D5:1 B4:1'] } }),
  fouldust: T('The Foul Dust', {
    bpm: 168, swing: 0.55, keys: [5], form: ['A', 'A', 'B', 'A'], lead: 'trombone', parts: {
      A: ['Am6|G#o7|C7|F#o7|F7|E7|Am6|E7', 'E5:3 r:1|D5:3 r:1|C5:2 Bb4:2|Eb5:2 C5:2|C5:1.5 A4:.5 Eb5:2|D5:1 B4:1 G#4:2|A4:3 r:1|E5:1 D5:1 B4:1 G#4:1'],
      B: ['Dm6|Dm6|Am6|Am6|B7|B7|E7|E7', 'A4:1.5 F5:2.5|D5:1 F5:1 A5:2|A4:1.5 E5:2.5|C5:1 E5:1 A5:2|B4:1.5 F#5:2.5|D#5:1 F#5:1 A5:2|G#5:1.5 E5:.5 B4:2|E5:1 D5:1 B4:1 G#4:1'] } }),
  wolfsheim: T('Finest Specimens', {
    bpm: 186, swing: 0.62, keys: [-3], form: ['A', 'A', 'B', 'A'], lead: 'trumpet', parts: {
      A: ['Am6|Am6|Dm6|Am6|F7|E7|Am6|E7', 'A4:1 E5:.5 A5:2.5|F#5:1 E5:1 C5:2|A4:1 F5:.5 A5:2.5|E5:1 C5:1 A4:2|A5:1 F5:.5 Eb5:2.5|D5:1 B4:.5 G#4:2.5|A4:1 C5:.5 E5:1.5 C5:1|B4:1 D5:1 G#4:1 r:1'],
      B: ['A7|A7|Dm6|Dm6|B7|B7|E7|E7', 'E5:.5 G5:.5 E5:.5 C#5:.5 A4:2|r:.5 A4:.5 C#5:.5 E5:.5 G5:2|F5:.5 A5:.5 F5:.5 D5:.5 A4:2|r:.5 A4:.5 D5:.5 F5:.5 A5:2|F#5:.5 A5:.5 F#5:.5 D#5:.5 B4:2|r:.5 B4:.5 D#5:.5 F#5:.5 A5:2|G#5:1 B5:1 G#5:1 E5:1|D5:1 B4:1 G#4:1 r:1'] } }),
  biloxi: T('He Made Boxes', {
    bpm: 172, swing: 0.55, keys: [-2], form: ['A', 'A', 'B', 'A'], lead: 'trombone', hammers: true, parts: {
      A: ['Am6|E7/Am6|Am6/Dm6|E7|Am6|F7|E7|Am6', 'E4:1 A4:.75 A4:.25 A4:2|E4:1 B4:.75 G#4:.25 A4:2|E4:1 A4:1 D5:1 F5:1|E5:1 D5:1 B4:1 G#4:1|A4:.5 C5:.5 E5:1.5 E5:.5 C5:1|Eb5:1.5 C5:.5 A4:1 F5:1|E5:.5 D5:.5 B4:1.5 B4:.5 G#4:1|A4:2 r:2'],
      B: ['Dm6|Dm6|Am6|Am6|F7|F7|E7|E7', 'F5:1 A5:.75 A5:.25 A5:2|F5:1 D5:1 A4:2|E5:1 A5:.75 A5:.25 A5:2|E5:1 C5:1 A4:2|A5:1 C6:.75 A5:.25 F5:2|Eb5:1 C5:1 A4:2|B4:1 D5:1 E5:1 G#5:1|B5:1 G#5:1 E5:1 r:1'] } }),
  tom: T('The Oldest Thing on Long Island', {
    bpm: 192, swing: 0.6, keys: [-4], form: ['A', 'A', 'B', 'A'], lead: 'trumpet', gallop: true, parts: {
      A: ['Am6|F7|Dm6|E7|Am6|F7|Dm6/E7|Am6', 'A4:1 E5:.5 E5:.5 A5:1 E5:1|F5:1 C5:.5 C5:.5 A5:1 Eb5:1|D5:1 A4:.5 A4:.5 F5:1 D5:1|E5:1 B4:.5 B4:.5 G#5:1 B5:1|C6:1.5 A5:.5 E5:1 C5:1|A5:1.5 F5:.5 Eb5:1 C5:1|F5:1 D5:1 E5:1 G#4:1|A4:2 r:2'],
      B: ['Dm6|Dm6|Am6|Am6|B7|B7|E7|E7', 'A5:2 F5:1 D5:1|B4:1 D5:1 F5:2|A5:2 E5:1 C5:1|A4:1 C5:1 E5:2|A5:2 F#5:1 D#5:1|B4:1 D#5:1 F#5:2|G#5:1 E5:.5 E5:.5 B5:1 G#5:1|E5:1 D5:1 B4:1 r:1'] } }),

  // ── endings ──
  defeat: T('The Light Goes Out', {
    bpm: 66, swing: 0.56, keys: [0], form: ['A', 'B'], parts: {
      A: ['Am6|Dm6|Am6/F7|E7|Am6|Dm6|E7|Am6', 'E5:1.5 D5:.5 C5:1 A4:1|F5:1.5 E5:.5 D5:2|C5:1 E5:1 A4:1 C5:1|B4:3 r:1|E5:1.5 D5:.5 C5:1 A4:1|D5:1.5 B4:.5 A4:1 F4:1|G#4:1 B4:1 E4:1 G#4:1|A4:3 r:1'],
      B: ['F6|C6|Dm7/G7|C6|F6|C6|B7|E7', 'A4:1 C5:1 F5:2|E5:1.5 D5:.5 C5:2|D5:1 A4:1 B4:1 D5:1|C5:3 r:1|A5:1.5 F5:.5 C5:2|G5:1.5 E5:.5 C5:2|D#5:1 F#5:1 B4:2|G#4:1 B4:1 E4:1 r:1'] } }),
};
TUNES.victory = { ...TUNES.knees, name: 'Terrible Knees (Everybody)', bpm: 204, keys: [-2, 0] };

const BOOK = { title: ['waltz', 'dock'], day: ['morning', 'hydrangeas', 'finger', 'dock'], night: ['stomp', 'knees', 'lawful', 'crypt'], defeat: ['defeat'], victory: ['victory', 'stomp'] };

// ───────────────────────── The bandleader ─────────────────────────
/** Swing: the off-beat arrives late. */
const swung = (t, s) => { const b = Math.floor(t + 1e-6), f = t - b; return b + (f <= 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s)); };
const HOT = ['x-xxx-x.xxx-....', '.xxxxxx-x--x----', 'x--x--x-x-x-....', '.x.xx-xxx---..xx', 'xxx-xxx-xxxxx-..', 'x-x-.xx--xx-x-..', '..xxxxxxx-xxx---', 'x--xx--x-x-x-...', '.xx-.xx-xxxxx---', 'xxxxx---.xx-x-..'];
const COOL = ['x---..xxx-----..', '..x-x---......xx', 'x--x----........', 'x-x-x---....x-x-', '....x-xxx-----..', 'x-----x-x---....'];
const WALTZ = ['x---x-x-----', 'x-x-x-x-----', 'x-----x-x---', '..x-x-x-----'];
const near = (pcs, from, lo, hi, dir = 0) => { let best = null, bd = 1e9; for (let m = lo; m <= hi; m++) { if (!pcs.includes(m % 12)) continue; const d = Math.abs(m - from) + (dir && Math.sign(m - from) !== dir ? 4 : 0) + (m === from ? 1.5 : 0); if (d < bd) { bd = d; best = m; } } return best === null ? from : best; };

export class Leader {
  /** rnd: () => 0..1. */
  constructor(rnd = Math.random) {
    this.rnd = rnd; this.mood = 'title'; this.boss = 'klipspringer'; this.energy = 0.3; this.want = 0.3;
    this.last = {}; this.bassAt = 40; this.voice = 57; this.soloAt = { trumpet: 67, clarinet: 74, piano: 76, trombone: 55, celeste: 79 };
    this.count = 0; this.call('title');
  }
  pick(a) { return a[Math.floor(this.rnd() * a.length) % a.length]; }
  /** Start a mood from the top, at the next bar. */
  call(mood, boss) {
    this.mood = mood; if (boss) this.boss = boss;
    this.next(true);
  }
  next(first) {
    const book = this.mood === 'boss' ? [TUNES[this.boss] ? this.boss : 'tom'] : BOOK[this.mood] || BOOK.day;
    let i = this.last[this.mood] === undefined ? (this.mood === 'title' || this.mood === 'defeat' || this.mood === 'victory' ? 0 : Math.floor(this.rnd() * book.length)) : (this.last[this.mood] + 1) % book.length;
    this.last[this.mood] = i;
    this.tune = TUNES[book[i]]; this.shift = this.pick(this.tune.keys); this.chorus = 0; this.sec = 0; this.barI = 0; this.fresh = !!first; this.intro = first && this.mood !== 'defeat' ? 1 : 0;
    this.choruses = this.tune.blues ? 4 : this.mood === 'boss' ? 99 : this.mood === 'defeat' ? 2 : 2 + (this.mood === 'night' ? 1 : 0);
    this.high = Math.max(...Object.values(this.tune.parts).flatMap(p => p.mel.flat().map(x => x.m))) + this.shift;
    this.plan();
  }
  /** Who has the tune this time round. */
  plan() {
    const k = this.chorus, E = this.energy, M = this.mood, t = this.tune, p = (this.p = { lead: 'piano', how: 'head', obbl: null, piano: 'stride', dyn: 1, sparse: false });
    if (M === 'title') Object.assign(p, [{ lead: 'piano', piano: 'soft' }, { lead: 'clarinet', piano: 'soft' }, { lead: 'celeste', piano: 'soft' }][k % 3], { dyn: 0.82 });
    else if (M === 'day') Object.assign(p, this.pick(k ? [{ lead: 'piano', how: 'solo' }, { lead: 'clarinet' }, { lead: 'trumpet' }, { lead: 'celeste' }, { lead: 'clarinet', how: 'solo' }] : [{ lead: 'piano' }, { lead: 'trumpet' }]), { piano: this.pick(['soft', 'soft', 'comp']), sparse: true, dyn: 0.7 });
    else if (M === 'night') {
      const hot = E > 0.42;
      if (k === 0) Object.assign(p, { lead: hot ? 'trumpet' : 'piano', obbl: 'clarinet' });
      else if (k === this.choruses - 1) Object.assign(p, { lead: 'trumpet', how: hot ? 'shout' : 'head', obbl: 'clarinet', piano: 'comp' });
      else Object.assign(p, this.pick([{ lead: 'clarinet', how: 'solo' }, { lead: 'trumpet', how: 'solo' }, { lead: 'piano', how: 'solo' }, { lead: 'trombone', how: 'head', obbl: 'clarinet' }]));
      p.dyn = 0.84 + 0.14 * E;
    } else if (M === 'boss') Object.assign(p, k % 3 === 1 ? { lead: 'clarinet', how: 'solo' } : { lead: t.lead, obbl: k % 3 ? 'trumpet' : 'clarinet' }, { dyn: 0.98 });
    else if (M === 'defeat') Object.assign(p, { lead: k ? 'clarinet' : 'piano', piano: 'soft', sparse: true, dyn: 0.62 });
    else if (M === 'victory') Object.assign(p, { lead: 'trumpet', how: k === 1 ? 'shout' : 'head', obbl: 'clarinet', piano: k ? 'comp' : 'stride' });
    if (p.obbl === p.lead) p.obbl = null;
    this.solo = [];
  }
  bar() {
    const t = this.tune, n = t.beats;
    this.energy += Math.max(-0.1, Math.min(0.14, this.want - this.energy));
    if (this.intro) { this.intro = 0; return this.introBar(); }
    const part = t.parts[t.form[this.sec]], bi = this.barI, cs = part.ch[bi].map(c => chord(c, this.shift));
    const chords = cs.map((c, i) => ({ at: (i * n) / cs.length, c })), at = b => (cs.length > 1 && b >= n / 2 ? cs[1] : cs[0]);
    const nextC = this.peek(), end = bi === part.ch.length - 1, lastSec = this.sec === t.form.length - 1;
    const c = { n, at, nextC, bi, end, close: end && lastSec, top: bi === 0 && this.sec === 0, notes: [], part };
    const stop = this.mood === 'night' && n === 4 && this.sec === 1 && this.chorus > 0 && (bi === 6 || bi === 7) && !t.blues;   // stop-time: the rhythm section gets out of the way
    c.mel = this.melody(c, part);
    this.rhythm(c, stop); this.leadVoice(c); this.others(c, stop);
    const bpm = t.bpm * (this.mood === 'night' ? 0.95 + 0.09 * this.energy : 1), out = this.finish(c.notes, bpm, chords, n);
    // turn the page
    this.count++;
    if (++this.barI >= part.ch.length) { this.barI = 0; if (++this.sec >= t.form.length) { this.sec = 0; if (++this.chorus >= this.choruses) this.next(false); else this.plan(); } }
    return out;
  }
  finish(notes, bpm, chords, beats, swing = this.tune.swing) {
    for (const x of notes) { const a = swung(x.t, swing), b = swung(x.t + x.d, swing); x.t = Math.max(0, a + (this.rnd() - 0.5) * 0.012); x.d = Math.max(0.05, b - a); x.v = Math.min(1, x.v * (0.93 + this.rnd() * 0.14)); }
    return { beats, bpm, swing, chords, notes, tune: this.tune.name, mood: this.mood, energy: this.energy };
  }
  peek() {
    const t = this.tune; let s = this.sec, b = this.barI + 1;
    if (b >= t.parts[t.form[s]].ch.length) { b = 0; s = (s + 1) % t.form.length; }
    return chord(t.parts[t.form[s]].ch[b][0], this.shift);
  }
  /** One bar to announce a change of heart: a roll-off on the drums, or a dominant from the piano. */
  introBar() {
    const t = this.tune, n = t.beats, home = chord(t.parts[t.form[0]].ch[0][0], this.shift), V = { ...chord('G7', this.shift + (home.minor ? 9 : 0)) }, N = [];
    const dyn = this.mood === 'night' || this.mood === 'boss' || this.mood === 'victory' ? 0.9 : 0.5;
    if (dyn > 0.6) { [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.25, 3.5, 3.75].forEach((x, i) => N.push({ i: i % 2 ? 'wood2' : 'wood', t: x, d: 0.2, v: 0.4 + i * 0.045 })); N.push({ i: 'cymbal', t: 3, d: 0.5, v: 0.5 }); }
    const b = near([V.root], 40, 31, 45); N.push({ i: 'bass', t: 0, d: 1, m: b, v: 0.75 * dyn }, { i: 'bass', t: n - 1, d: 0.8, m: b + 1 === home.root ? b : near([V.third], b, 30, 48), v: 0.75 * dyn });
    [0, 1, 2].forEach(x => { if (x < n) for (const m of this.stack(V, 60, 3)) N.push({ i: 'piano', t: x + (x ? 0 : 0.5), d: 0.4, m, v: 0.42 * dyn }); });
    return this.finish(N, t.bpm, [{ at: 0, c: V }], n, t.swing);
  }
  /** A rootless hand's-breadth of chord near `from`. */
  stack(c, from, k = 3) { const out = [], pcs = [c.third, c.top === c.root ? c.fifth : c.top, c.fifth, c.root]; let m = from; const use = pcs.slice(0, k); for (let p = from - 5; out.length < k && p < from + 12; p++) if (use.includes(p % 12)) { out.push(p); m = p; } return out; }

  // ── the tune ──
  melody(c, part) {
    const p = this.p;
    if (p.how === 'solo') return this.improvise(c, part);
    let mel = part.mel[c.bi].map(x => ({ ...x, m: x.m + this.shift }));
    if (p.how === 'shout') {   // the whole front line on the beat before it is due
      const a = c.at(0), b = c.at(2), fig = c.bi % 2 ? [[0, 1], [1.5, 0.5], [2.5, 1]] : [[0.5, 0.5], [1.5, 1.4]];
      mel = fig.map(([t, d]) => ({ t, d, m: near((t < 2 ? a : b).tones, 72 + this.shift * 0.4 + (c.bi % 4) * 1.5, 65, 80) }));
    }
    if (c.close && p.how === 'head' && this.mood === 'night') mel = mel.filter(x => x.t < 2.5);
    return mel;
  }
  /** Two bars at a time: a rhythm from the drawer, chord tones on the anchors, and steps that lead into them. */
  improvise(c, part) {
    const eighths = c.n * 2, phrase = c.bi % 2, who = this.p.lead, [lo, hi] = { trumpet: [60, 80], clarinet: [66, 88], piano: [65, 89], trombone: [48, 66], celeste: [72, 92] }[who];
    if (!phrase || !this.solo.length) {
      const rh = this.pick(c.n === 3 ? WALTZ : this.p.sparse ? COOL : HOT), on = [];
      for (let i = 0; i < rh.length; i++) if (rh[i] === 'x') { let d = 1; while (rh[i + d] === '-') d++; on.push({ t: i / 2, d: d / 2 }); }
      const bar2 = part.ch[Math.min(c.bi + 1, part.ch.length - 1)].map(x => chord(x, this.shift)), ch = t => (t < c.n ? c.at(t) : bar2.length > 1 && t - c.n >= c.n / 2 ? bar2[1] : bar2[0]);
      let at = this.soloAt[who], dir = at > (lo + hi) / 2 ? -1 : 1;
      const anchor = x => Number.isInteger(x.t) || x.d >= 0.75;
      on.forEach((x, i) => { if (!anchor(x)) return; if (this.rnd() < 0.34) dir = -dir; if (at > hi - 4) dir = -1; if (at < lo + 4) dir = 1; at = near(ch(x.t).tones, at + dir * (2 + Math.floor(this.rnd() * 3)), lo, hi, dir); x.m = at; });
      for (let i = on.length - 1; i >= 0; i--) {
        const x = on[i]; if (x.m !== undefined) continue;
        const nx = on[i + 1], soon = nx && nx.t - x.t <= 0.5 && nx.m !== undefined, k = ch(x.t);
        if (!soon) { x.m = near(k.tones, nx && nx.m ? nx.m : at, lo, hi); continue; }
        let pv = null; for (let j = i - 1; j >= 0; j--) if (on[j].m !== undefined) { pv = on[j].m; break; }
        const side = pv === null || pv === nx.m ? (this.rnd() < 0.7 ? -1 : 1) : Math.sign(pv - nx.m);
        x.m = side < 0 && this.rnd() < 0.3 ? nx.m - 1 : near(k.scale, nx.m + side * 1.6, nx.m - 3, nx.m + 3); if (x.m === nx.m) x.m += side; x.pass = true;
      }
      this.soloAt[who] = at; this.solo = on;
    }
    return this.solo.filter(x => (phrase ? x.t >= c.n - 1e-6 : x.t < c.n - 1e-6)).map(x => ({ ...x, t: x.t - (phrase ? c.n : 0), d: Math.min(x.d, eighths / 2 - (x.t - (phrase ? c.n : 0))) }));
  }
  leadVoice(c) {
    const p = this.p, N = c.notes, dyn = p.dyn, who = p.lead, mel = c.mel;
    // the whole tune moves by octaves to suit the instrument, never a note at a time
    let oct = 0; if (p.how === 'head') { const hi = { trombone: 69, trumpet: 84, clarinet: 90, piano: 92, celeste: 99 }[who]; while (this.high + oct > hi) oct -= 12; if (who === 'celeste' && this.high + 12 <= hi) oct = 12; }
    for (let i = 0; i < mel.length; i++) {
      const x = mel[i], nx = mel[i + 1], m = x.m + oct;
      const acc = Number.isInteger(x.t) && x.t % 2 === 0 ? 0.07 : 0, long = x.d >= 1;
      const o = { i: who, t: x.t, d: x.d * (long ? 0.92 : who === 'piano' ? 0.9 : 0.8), m, v: (0.66 + acc) * dyn, lead: true };
      if (who !== 'piano' && who !== 'celeste') { o.vib = long; if (long && !x.pass && this.rnd() < 0.3) o.slide = -1.5; if (nx && nx.t - x.t - x.d < 0.01) o.legato = true; }
      N.push(o);
      if (who === 'piano') {
        if (long && this.mood !== 'day' && m + 12 <= 94) N.push({ ...o, m: m + 12, v: o.v * 0.5 });
        else if (long) N.push({ ...o, m: near(c.at(x.t).tones, m - 4, m - 9, m - 3), v: o.v * 0.6 });
      } else if (p.how === 'shout') { N.push({ ...o, i: 'clarinet', m: near(c.at(x.t).tones, m + 5, m + 3, m + 9), v: o.v * 0.6 }); if (this.energy > 0.55) N.push({ ...o, i: 'trombone', m: near(c.at(x.t).tones, m - 12, m - 15, m - 8), v: o.v * 0.7 }); }
    }
  }

  // ── the floor under it ──
  rhythm(c, stop) {
    const { n, at, nextC } = c, N = c.notes, p = this.p, E = this.energy, M = this.mood, dyn = p.dyn, hot = M === 'night' || M === 'boss' || M === 'victory';
    const a = at(0), b = at(n / 2), low = (pc, from) => near([pc], from, 30, 49);
    const bass = (t, d, m, v) => { N.push({ i: 'bass', t, d, m, v: v * dyn }); this.bassAt = m; };
    const v0 = M === 'day' ? 0.6 : M === 'title' || M === 'defeat' ? 0.5 : 0.8;
    // bass
    const r0 = low(a.root, 38);
    if (n === 3) { bass(0, 2.6, c.bi % 2 && a.root === chordRoot(c.part.ch[c.bi - 1], this.shift) ? low(a.fifth, 38) : r0, v0); }
    else if (stop) bass(0, 0.6, r0, 0.9);
    else if (hot && (M === 'boss' ? this.chorus % 2 === 1 || c.bi % 4 > 1 : E > 0.62 && this.chorus > 0)) {   // walking
      const goal = low(nextC.root, r0), one = r0, three = b !== a ? low(b.root, r0) : low(a.fifth, r0), two = near(b !== a ? [a.third, a.fifth] : [a.third], (one + three) / 2, 30, 52), four = goal === three ? near(b.scale, goal + 2, 30, 52) : goal + (three > goal ? 1 : -1);
      [one, two, three, four].forEach((m, i) => bass(i, 0.86, m, 0.76 + (i % 2 ? 0 : 0.08)));
    } else {
      bass(0, hot ? 0.8 : 1.5, r0, v0 + 0.06); const f = b !== a ? low(b.root, r0) : near([a.fifth], r0 - 4, 30, 47); bass(2, hot ? 0.8 : 1.4, f, v0);
      if (hot && (c.end || this.rnd() < 0.22)) { const g = low(nextC.root, f); if (g !== f) bass(3, 0.7, g + (f > g ? 1 : -1), v0 - 0.08); }
    }
    // piano
    const vo = c => { const s = this.stack(c, this.voice, 3); return s; }, put = (t, d, ms, v, i = 'piano') => ms.forEach((m, j) => N.push({ i, t: t + (i === 'banjo' ? j * 0.012 : 0), d, m, v: v * dyn }));
    const g = M === 'title' || M === 'defeat' ? 0.3 : M === 'day' ? 0.3 : 0.37, leads = p.lead === 'piano';
    if (n === 3) { put(1, 0.7, vo(a), g); put(2, 0.7, vo(a), g * 0.85); }
    else if (stop) put(0, 0.35, vo(a), g + 0.2);
    else if (p.piano === 'stride') { put(1, 0.42, vo(a), g); put(3, 0.42, vo(b), g); if (leads || E > 0.5) { N.push({ i: 'piano', t: 0, d: 0.7, m: r0 + 12, v: 0.34 * dyn }, { i: 'piano', t: 2, d: 0.7, m: this.bassAt + 12 > 60 ? this.bassAt : this.bassAt + 12, v: 0.3 * dyn }); } }
    else if (p.piano === 'comp') { const f = this.pick([[0, 1.5], [0.5, 2.5], [1, 2.5], [1.5, 3]]); for (const t of f) put(t, 0.4, vo(at(t)).map(m => m + (leads ? 0 : 12)), g * 0.95); if (!leads) put(3, 0.4, vo(b), g * 0.6); }
    else { put(1, 0.9, vo(a), g * 0.86); if (b !== a || this.rnd() < 0.6) put(3, 0.8, vo(b), g * 0.76); }
    // banjo: four to the bar when it is hot
    if (n === 4 && !stop && (M === 'boss' || M === 'victory' || (M === 'night' && E > 0.26))) for (let i = 0; i < 4; i++) put(i, 0.3, this.stack(at(i), 62, 4), i % 2 ? 0.44 : 0.24, 'banjo');
    // drums
    const d = (i, t, v) => N.push({ i, t, d: 0.2, v: v * dyn });
    if (M === 'defeat') return;
    if (n === 3) { d('brush', 1, 0.24); d('brush', 2, 0.2); if (c.bi % 4 === 3) d('tap', 2.5, 0.16); return; }
    if (stop) { d('kick', 0, 0.8); d('cymbal', 0, 0.42); if (c.bi === 7) { d('wood', 2, 0.5); d('wood2', 2.5, 0.45); d('wood', 3, 0.55); } return; }
    const soft = hot ? 1 : 0.62;
    d('kick', 0, 0.62 * soft); d('kick', 2, 0.52 * soft); d('brush', 1, 0.5 * soft); d('brush', 3, 0.54 * soft);
    if (hot || c.bi % 2) { d('tap', 1.5, 0.24 * soft); d('tap', 3.5, 0.28 * soft); d('tap', 0, 0.2 * soft); d('tap', 2, 0.2 * soft); }
    if (hot && E > 0.34) (this.tune.charleston ? [[0, 'wood'], [1.5, 'wood2']] : c.bi % 2 ? [[0, 'wood'], [0.5, 'wood2'], [1.5, 'wood'], [2.5, 'wood2'], [3, 'wood']] : [[1, 'wood'], [2.5, 'wood2'], [3, 'wood']]).forEach(([t, i]) => d(i, t, 0.34));
    if (this.tune.hammers) [[0, 'thud'], [1, 'thud'], [1.75, 'thud'], [2, 'thud']].forEach(([t, i]) => c.bi % 4 < 2 && d(i, t, 0.6));
    if (this.tune.gallop) for (let i = 0; i < 4; i++) { d('wood', i + 0.5, 0.26); d('wood2', i + 0.75, 0.22); d('wood', i, 0.32); }
    if (hot && c.top) d('cymbal', 0, 0.5); if (hot && c.end) { d('cowbell', 2.5, 0.3); d('cymbal', 3, 0.42 + 0.2 * E); }
    if (M === 'victory' || E > 0.8) d('cymbal', 1, 0.14);
  }

  // ── and the people who will not be left out ──
  others(c, stop) {
    const p = this.p, N = c.notes, E = this.energy, dyn = p.dyn; if (stop || c.n === 3) { if (this.mood === 'title' && this.chorus > 0 && c.bi % 4 === 3 && p.lead !== 'celeste') N.push({ i: 'celeste', t: 2, d: 1, m: near(c.at(2).tones, 84, 79, 91), v: 0.3 }); return; }
    const hot = this.mood === 'night' || this.mood === 'boss' || this.mood === 'victory';
    if (p.obbl === 'clarinet' && hot && E > 0.46) {
      // fill the holes in the tune with running chords, up and over
      const busy = t => c.mel.some(x => x.t < t + 1.9 && x.t >= t - 0.01 && x.d < 1) || false;
      for (const h of [0, 2]) {
        if (busy(h)) { if (h === 0 || c.at(2) !== c.at(0)) N.push({ i: 'clarinet', t: h, d: 1.7, m: near([c.at(h).third, c.at(h).top], this.soloAt.clarinet, 72, 84), v: 0.3 * dyn, vib: true }); continue; }
        let m = this.soloAt.clarinet, up = m < 78 ? 1 : -1;
        for (let i = 0; i < 4; i++) { m = near(c.at(h + i / 2).tones, m + up * 3, 69, 88, up); if (m > 85) up = -1; if (m < 72) up = 1; N.push({ i: 'clarinet', t: h + i / 2, d: 0.42, m, v: (0.36 + (i ? 0 : 0.05)) * dyn, legato: i < 3 }); }
        this.soloAt.clarinet = m;
      }
    }
    if (p.obbl === 'trumpet' && hot) for (const t of [1.5, 3.5]) if (!c.mel.some(x => Math.abs(x.t - t) < 0.3)) N.push({ i: 'trumpet', t, d: 0.35, m: near([c.at(t).third, c.at(t).top], 70, 63, 77), v: 0.4 * dyn });
    if (hot && p.lead !== 'trombone' && p.how !== 'shout' && (E > 0.66 || this.mood !== 'night')) {   // tailgate
      const a = c.at(0), m = near([a.third, a.top, a.root], 55, 48, 62); N.push({ i: 'trombone', t: c.bi % 2 ? 0 : 0.02, d: c.bi % 2 ? 1.7 : 2.6, m, v: 0.44 * dyn, slide: c.bi % 2 ? -3 : 0, vib: true });
      if (c.bi % 2) N.push({ i: 'trombone', t: 3, d: 0.9, m: near(c.at(3).tones, m - 3, 46, 62), v: 0.4 * dyn, slide: 2 });
    }
    if (this.mood === 'day' && p.lead !== 'celeste' && c.bi % 4 === 3 && this.rnd() < 0.5) { const m = near(c.at(2).tones, 84, 79, 91); N.push({ i: 'celeste', t: 2, d: 0.5, m, v: 0.26 }, { i: 'celeste', t: 2.5, d: 0.5, m: near(c.at(2).tones, m + 4, m + 1, 95), v: 0.22 }, { i: 'celeste', t: 3, d: 1, m: near(c.at(2).tones, m + 9, m + 5, 98), v: 0.22 }); }
  }
}
const chordRoot = (syms, shift) => chord(syms[syms.length - 1], shift).root;
