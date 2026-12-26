// Deterministic randomness carried inside the state, so that the past can be repeated exactly.
export function rnd(s) {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const rand = (s, a, b) => a + (b - a) * rnd(s);
export const irand = (s, a, b) => Math.floor(rand(s, a, b + 1));
export const pick = (s, arr) => arr[Math.floor(rnd(s) * arr.length)];
/** Roughly normal, mean 0, sd 1. */
export const gauss = s => (rnd(s) + rnd(s) + rnd(s) + rnd(s) - 2) * 1.732;
