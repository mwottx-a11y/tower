// Noises off. Each effect is drawn once, by hand, into a short buffer the first time it is wanted; `RULES` says how often and how loud.
const SR = 32000, TAU = Math.PI * 2;
let seed = 1922; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), N = () => R() * 2 - 1;

/** A strip of tape to draw on. Times in seconds, pitches in hertz, `dec` is the time constant of the decay. */
class Tape {
  constructor(secs) { this.a = new Float32Array(Math.ceil(secs * SR)); }
  each(t0, dur, fn) { const i0 = Math.max(0, Math.floor(t0 * SR)), n = Math.min(this.a.length - i0, Math.floor(dur * SR)); for (let i = 0; i < n; i++) this.a[i0 + i] += fn(i / SR, i / n); return this; }
  /** f: hertz, or [from, to] (glides with time constant `gl`), or a function of seconds. shape: 0 sine … 1 buzzy. */
  tone(t0, f, amp, dec, { dur = dec * 6, att = 0.001, gl = dec, buzz = 0, vib = 0, vibHz = 6, hold = 0 } = {}) {
    let ph = R(); const at = typeof f === 'function' ? f : Array.isArray(f) ? t => f[1] + (f[0] - f[1]) * Math.exp(-t / gl) : () => f;
    return this.each(t0, dur, (t, k) => { ph += at(t) * (1 + vib * Math.sin(TAU * vibHz * t)) / SR; const s = Math.sin(TAU * ph), v = buzz ? Math.tanh(s * (1 + buzz * 6)) * (1 - buzz * 0.3) : s; return v * amp * Math.min(1, t / att) * (t < hold ? 1 : Math.exp(-(t - hold) / dec)) * Math.min(1, (1 - k) * 12); });
  }
  /** Noise through a state-variable band-pass at `f` (hertz, [from, to] or function). q: 0.1 narrow … 1 broad. */
  hiss(t0, f, amp, dec, { dur = dec * 6, att = 0.001, gl = dec, q = 0.7, gate, hold = 0 } = {}) {
    const at = typeof f === 'function' ? f : Array.isArray(f) ? t => f[1] + (f[0] - f[1]) * Math.exp(-t / gl) : () => f; let lo = 0, bp = 0;
    return this.each(t0, dur, (t, k) => { const c = 2 * Math.sin(Math.PI * Math.min(5200, at(t)) / SR), x = N(); lo += c * bp; const hi = x - lo - q * bp; bp += c * hi; return bp * amp * (gate ? gate(t) : 1) * Math.min(1, t / att) * (t < hold ? 1 : Math.exp(-(t - hold) / dec)) * Math.min(1, (1 - k) * 12); });
  }
  bell(t0, f, amp, dec, set = [[1, 1], [2.76, 0.5], [5.4, 0.25], [8.9, 0.1]]) { for (const [k, a] of set) if (f * k < 14000) this.tone(t0, f * k, amp * a, dec / (0.6 + k * 0.4), { dur: dec * 4 / (0.6 + k * 0.4) }); return this; }
  wood(t0, f, amp, dec = 0.02) { return this.tone(t0, f, amp, dec).tone(t0, f * 2.4, amp * 0.45, dec * 0.6).hiss(t0, f * 3, amp * 0.5, 0.004); }
  crackle(t0, dur, n, amp, f = 4200) { for (let i = 0; i < n; i++) { const u = R(), t = t0 + u * u * dur; this.hiss(t, f * (0.6 + R() * 0.7), amp * (0.4 + R() * 0.8) * (1 - u * 0.7), 0.0035, { q: 0.5 }); } return this; }
  wet(delay = 0.061, fb = 0.36, mix = 0.4) { const d = Math.floor(delay * SR), d2 = Math.floor(delay * 1.37 * SR), a = this.a, w = new Float32Array(a.length); for (let i = 0; i < a.length; i++) w[i] = a[i] + fb * ((w[i - d] || 0) + (w[i - d2] || 0)) * 0.72; for (let i = 0; i < a.length; i++) a[i] += (w[i] - a[i]) * mix; return this; }
  reverse() { this.a.reverse(); return this; }
}
const T = s => new Tape(s);

const DRAW = {
  // ── the staff ──
  cork: () => T(0.32).tone(0, [1500, 300], 0.9, 0.022, { gl: 0.009 }).hiss(0, 1500, 1.1, 0.012).hiss(0.012, 5000, 0.16, 0.07),
  jeroboam: () => T(0.5).tone(0, [820, 150], 1, 0.045, { gl: 0.016 }).hiss(0, 900, 1.2, 0.025).hiss(0.02, 5000, 0.2, 0.12),
  key: () => T(0.16).hiss(0, 3400, 1.5, 0.006, { q: 0.4 }).tone(0, 1750, 0.35, 0.007).tone(0, [300, 170], 0.8, 0.022).hiss(0.021, 2400, 0.7, 0.007, { q: 0.4 }).tone(0.021, 960, 0.16, 0.01),
  carriage: () => { const t = T(1.1).bell(0, 2349, 0.7, 0.32); for (let i = 0; i < 13; i++) t.hiss(0.14 + i * 0.019, 2600 + i * 60, 0.55, 0.004, { q: 0.4 }); return t.tone(0.4, [260, 140], 0.7, 0.03).hiss(0.4, 1500, 0.8, 0.012); },
  golf: () => T(0.62).hiss(0, 2600, 1.6, 0.006).wood(0, 700, 1, 0.026).tone(0, [230, 120], 0.6, 0.03).hiss(0.02, [3400, 700], 0.34, 0.14, { gl: 0.12, q: 0.35 }),
  cup: () => T(0.7).wood(0, 520, 0.8, 0.03).wood(0.09, 640, 0.6, 0.026).wood(0.15, 590, 0.35, 0.02).bell(0.24, 1568, 0.45, 0.22),
  zap: () => { let g = 0; return T(0.5).hiss(0, [5200, 2200], 1.7, 0.075, { q: 0.6, gate: () => ((g = R() < 0.05 ? R() * 1.2 : g * 0.996)) + 0.12 }).tone(0, t => 118 + 60 * Math.sin(t * 190), 0.42, 0.07, { buzz: 0.9 }).tone(0, [3800, 700], 0.28, 0.03, { buzz: 0.5 }).crackle(0.06, 0.3, 14, 0.5); },
  cloth: () => T(0.36).hiss(0, t => 500 + 2300 * Math.sin(Math.min(1, t / 0.16) * Math.PI), 1, 0.07, { att: 0.035, q: 0.4 }).tone(0, [190, 120], 0.35, 0.03),
  flump: () => T(0.4).tone(0, [150, 70], 0.8, 0.05).hiss(0, [900, 300], 1.1, 0.055, { att: 0.006, q: 0.8 }),
  mortar: () => T(0.75).tone(0, [210, 52], 1.1, 0.075, { gl: 0.03 }).hiss(0, [1200, 300], 1.1, 0.05).tone(0.05, t => 760 + 1500 * t, 0.075, 0.2, { att: 0.06, vib: 0.01, vibHz: 18 }),
  firework: () => T(1.25).tone(0, [130, 40], 1.2, 0.12, { gl: 0.05 }).hiss(0, [1700, 320], 1.3, 0.11, { q: 0.8 }).crackle(0.1, 0.95, 62, 0.75, 4600).bell(0.05, 2093, 0.07, 0.3).wet(0.083, 0.3, 0.35),
  firework2: () => T(1.35).tone(0, [105, 36], 1.2, 0.15, { gl: 0.06 }).hiss(0, [1300, 260], 1.3, 0.13, { q: 0.8 }).crackle(0.22, 1, 80, 0.62, 5200).wet(0.097, 0.32, 0.35),
  glare: () => T(0.5).tone(0, 1244, 0.3, 0.1, { att: 0.03 }).tone(0, 1251, 0.3, 0.1, { att: 0.03 }).tone(0, 2489, 0.12, 0.06, { att: 0.03 }),
  smite: () => T(1.5).tone(0, [2600, 180], 0.7, 0.18, { gl: 0.09, buzz: 0.35 }).hiss(0, [5200, 500], 1, 0.14, { gl: 0.1 }).tone(0.1, [120, 38], 1.2, 0.2).bell(0.02, 523, 0.3, 0.5).wet(),
  engine: () => { const t = T(1.7); t.tone(0, x => 46 + 34 * Math.min(1, x * 1.4), 0.55, 0.5, { buzz: 1, att: 0.05, hold: 0.8, dur: 1.65 }).hiss(0, 420, 0.5, 0.4, { gate: x => 0.5 + 0.5 * Math.sin(TAU * (17 + 12 * x) * x), hold: 0.7, dur: 1.6 }); return t.tone(0.12, x => 210 + 250 * Math.sin(Math.min(1, x / 0.42) * Math.PI), 0.42, 0.06, { buzz: 0.8, att: 0.015, hold: 0.42, dur: 0.7 }); },
  // ── the guests ──
  puff: () => T(0.42).hiss(0, [2000, 420], 1.1, 0.07, { att: 0.005, q: 0.7 }).tone(0, [340, 120], 0.3, 0.04),
  ashpuff: () => T(0.5).hiss(0, [1100, 260], 1.4, 0.09, { att: 0.008, q: 0.8 }).crackle(0.02, 0.2, 9, 0.3, 2200),
  yelp: () => T(0.4).tone(0, t => 560 + 520 * Math.sin(Math.min(1, t / 0.13) * Math.PI), 0.7, 0.035, { buzz: 0.25, att: 0.01, hold: 0.09, dur: 0.24 }).hiss(0.08, [1500, 400], 0.8, 0.05),
  squeak: () => T(0.26).tone(0, t => 3000 + 1300 * Math.sin(Math.min(1, t / 0.05) * Math.PI), 0.4, 0.012, { hold: 0.04, dur: 0.1 }).tone(0.08, [4000, 2600], 0.3, 0.02).hiss(0.05, 1500, 0.4, 0.03),
  money: () => T(0.8).tone(0, [180, 90], 0.6, 0.07).hiss(0, [1500, 350], 0.8, 0.06).bell(0.05, 2793, 0.25, 0.13).bell(0.11, 3322, 0.2, 0.12).bell(0.16, 2489, 0.2, 0.15).bell(0.24, 3729, 0.13, 0.1),
  hatpop: () => T(0.3).tone(0, [600, 210], 0.7, 0.03).hiss(0.01, 1800, 0.6, 0.03),
  crash: () => T(1).hiss(0, [2500, 500], 1.3, 0.09).tone(0, [150, 50], 1, 0.1).bell(0.02, 830, 0.4, 0.16, [[1, 1], [1.7, 0.8], [2.9, 0.6], [4.3, 0.4]]).wood(0.13, 380, 0.7, 0.04).wood(0.24, 300, 0.45, 0.04),
  downfall: () => T(3).tone(0, [140, 30], 1.4, 0.4, { gl: 0.15 }).hiss(0, [2400, 160], 1.5, 0.35, { gl: 0.25, q: 0.9 }).crackle(0.2, 1.8, 60, 0.5, 3000).bell(0.03, 196, 0.5, 1).bell(0.05, 233, 0.4, 0.9).bell(0.35, 1568, 0.1, 0.5).wet(0.11, 0.38, 0.45),
  smash: () => { const t = T(1.25).tone(0, [110, 44], 1.2, 0.12).hiss(0, 4600, 1, 0.03); for (let i = 0; i < 16; i++) t.bell(R() * R() * 0.5, 2100 + R() * 3600, 0.17, 0.05 + R() * 0.08, [[1, 1], [1.83, 0.6]]); return t; },
  flutter: () => T(1.2).hiss(0, 1500, 1.3, 0.35, { att: 0.05, q: 0.6, gate: t => Math.max(0, Math.sin(TAU * (19 + 5 * t) * t)) ** 2, hold: 0.3, dur: 1.15 }).tone(0.12, [4200, 3000], 0.16, 0.03).tone(0.4, [3700, 4600], 0.14, 0.03).tone(0.63, [4400, 3100], 0.1, 0.03),
  howl: () => { const f = t => 262 + 330 * Math.min(1, t / 0.5) ** 0.7 - 150 * Math.max(0, t - 1.35); return T(2.5).tone(0, f, 0.75, 0.25, { att: 0.12, hold: 1.5, dur: 2.3, vib: 0.012, vibHz: 5.4, buzz: 0.06 }).tone(0, t => 2 * f(t), 0.24, 0.22, { att: 0.2, hold: 1.4, dur: 2.2, vib: 0.012, vibHz: 5.4 }).tone(0, t => 3 * f(t), 0.09, 0.2, { att: 0.3, hold: 1.2, dur: 2, vib: 0.012, vibHz: 5.4 }).hiss(0, 900, 0.1, 0.3, { att: 0.2, hold: 1.3, dur: 2.2 }).wet(0.13, 0.42, 0.55); },
  lullaby: () => { const t = T(2.4); [1318, 1244, 1318, 988, 1174, 1046, 880, 659].forEach((f, i) => t.tone(i * 0.16, f, 0.34, 0.24, { vib: 0.006, vibHz: 4 }).tone(i * 0.16, f * 1.012, 0.2, 0.2).tone(i * 0.16, f / 2, 0.16, 0.2)); return t.wet(0.17, 0.45, 0.55); },
  knocks: () => { const t = T(1.5); [0, 0.24, 0.42, 0.5].forEach((x, i) => t.tone(x, [180, 84], 1, 0.05).wood(x, 260 - i * 14, 0.7, 0.03).hiss(x, 700, 0.8, 0.02)); return t.tone(0.75, x => 240 + 160 * x + 20 * Math.sin(x * 60), 0.12, 0.2, { buzz: 0.8, att: 0.08, hold: 0.25, dur: 0.6 }).wet(0.05, 0.25, 0.3); },
  dustfall: () => T(0.9).hiss(0, [700, 200], 1.5, 0.2, { att: 0.05, q: 0.9 }).crackle(0.05, 0.6, 22, 0.3, 1700),
  padlock: () => T(0.55).bell(0, 930, 0.6, 0.05, [[1, 1], [1.51, 0.8], [2.3, 0.7], [3.4, 0.4]]).tone(0, [240, 110], 1, 0.045).hiss(0, 2600, 0.9, 0.008).bell(0.11, 1500, 0.5, 0.035, [[1, 1], [1.6, 0.7]]).hiss(0.11, 3000, 0.8, 0.006).tone(0.11, 150, 0.7, 0.03),
  horn: () => T(1).tone(0, 185, 0.4, 0.06, { buzz: 0.7, att: 0.03, hold: 0.34, dur: 0.6 }).tone(0, 220, 0.34, 0.06, { buzz: 0.7, att: 0.03, hold: 0.34, dur: 0.6 }).tone(0.46, 174, 0.4, 0.09, { buzz: 0.7, att: 0.03, hold: 0.28, dur: 0.54 }).wet(0.09, 0.3, 0.4),
  // ── Mr. Gatsby ──
  revolver: () => T(0.4).hiss(0, 2000, 1.6, 0.018).tone(0, [420, 90], 0.9, 0.04, { gl: 0.015 }).bell(0.012, 3136, 0.16, 0.12),
  ouch: () => T(1.1).tone(0, [330, 311], 0.4, 0.07, { buzz: 0.5, att: 0.03, hold: 0.26, dur: 0.45, vib: 0.012 }).tone(0.42, [294, 220], 0.44, 0.12, { buzz: 0.5, att: 0.03, hold: 0.34, dur: 0.65, gl: 0.3, vib: 0.02 }).wet(),
  silk: () => { const t = T(1.1); for (let i = 0; i < 6; i++) t.hiss(i * 0.085, x => 700 + 380 * i + 2200 * Math.sin(Math.min(1, x / 0.17) * Math.PI), 0.8, 0.07, { att: 0.03, q: 0.35 }); return t; },
  beacon: () => { const t = T(4.6); for (const [f, a] of [[110, 0.5], [110.6, 0.4], [220.3, 0.34], [330, 0.2], [440.9, 0.16], [554.4, 0.1], [880.5, 0.06], [1318, 0.03]]) t.tone(0, f, a, 0.32, { att: 0.3, hold: 3.6, dur: 4.6 }); return t.hiss(0, x => 900 + 2600 * Math.min(1, x), 0.12, 0.4, { att: 0.3, hold: 3.2, dur: 4.5, q: 0.25 }).tone(0, [220, 1760], 0.12, 0.2, { gl: 0.25, dur: 1.1 }); },
  rewind: () => { const t = T(1.5); let p = 0; t.each(0, 1.25, (x, k) => { const sp = 0.3 + 3.2 * Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.8; p += sp / SR; const w = Math.floor(p * 9), note = [523, 392, 659, 440, 784, 330, 587, 494][w % 8], ph = p * 9 - w; return (Math.sin(TAU * note * 1.5 * p) + 0.5 * Math.sin(TAU * note * 3.01 * p)) * 0.32 * ph ** 1.6 * Math.min(1, k * 14, (1 - k) * 9); }); return t.hiss(0, x => 500 + 4200 * Math.sin(Math.min(1, x / 1.25) * Math.PI), 0.55, 0.05, { att: 0.05, hold: 1.1, dur: 1.3, q: 0.4 }).tone(1.27, [240, 100], 1, 0.03).hiss(1.27, 1900, 1, 0.01); },
  // ── the works ──
  tink: () => T(0.3).bell(0, 2637, 0.4, 0.06),
  drip: () => T(0.22).tone(0, t => 380 + 3600 * t, 0.7, 0.028, { att: 0.004 }).tone(0.05, t => 620 + 4600 * t, 0.3, 0.016),
  shovel: () => T(0.3).hiss(0, [2600, 800], 0.9, 0.05, { att: 0.012, q: 0.5 }).bell(0, 1300, 0.08, 0.04),
  clink: () => T(0.5).bell(0, 3136, 0.45, 0.1, [[1, 1], [2.32, 0.5]]).bell(0.055, 3951, 0.34, 0.1, [[1, 1], [2.32, 0.4]]),
  anvil: () => T(0.7).bell(0, 1760, 0.55, 0.14, [[1, 1], [1.58, 0.7], [2.81, 0.5], [4.1, 0.3]]).hiss(0, 3000, 0.7, 0.006),
  thwip: () => T(0.24).hiss(0, [700, 4200], 1, 0.032, { att: 0.006, gl: 0.04, q: 0.3 }).tone(0, [300, 900], 0.25, 0.02, { gl: 0.03 }),
  register: () => { const t = T(1); for (let i = 0; i < 5; i++) t.hiss(i * 0.017, 2300, 0.7, 0.004, { q: 0.4 }); return t.tone(0.075, [200, 110], 0.7, 0.03).bell(0.09, 2637, 0.55, 0.26).bell(0.1, 3136, 0.4, 0.22).hiss(0.2, 1300, 0.45, 0.02); },
  coins: () => T(0.55).bell(0, 1976, 0.4, 0.08).bell(0.065, 2637, 0.45, 0.16),
  slump: () => T(1).tone(0, t => 330 - 170 * Math.min(1, t / 0.5), 0.45, 0.08, { buzz: 0.4, att: 0.02, hold: 0.45, dur: 0.75 }).hiss(0.45, 1200, 0.8, 0.05).tone(0.5, [130, 60], 0.9, 0.06),
  thumb: () => T(0.3).wood(0, 880, 0.55, 0.012).hiss(0.03, [2200, 500], 0.8, 0.04, { att: 0.01, q: 0.4 }),
  hammer: () => { const t = T(0.8); [0, 0.11, 0.22].forEach((x, i) => t.wood(x, 760 + i * 60, 0.7, 0.018).bell(x, 2200, 0.12, 0.03)); return t.tone(0.34, [170, 70], 1.1, 0.07).hiss(0.34, 800, 0.9, 0.03); },
  ratchet: () => { const t = T(0.5); for (let i = 0; i < 7; i++) t.hiss(i * 0.032, 2000 + i * 200, 0.6, 0.004, { q: 0.35 }).tone(i * 0.032, 500 + i * 60, 0.25, 0.006); return t.tone(0.24, [220, 120], 0.7, 0.03); },
  tumble: () => { const t = T(1); for (let i = 0; i < 8; i++) t.wood(R() * 0.42, 220 + R() * 320, 0.5, 0.03); return t.hiss(0, [900, 260], 1, 0.14, { q: 0.9 }).bell(0.5, 2637, 0.3, 0.14).bell(0.57, 3136, 0.26, 0.14); },
  // ── the hours ──
  gong: () => T(3).bell(0, 98, 0.9, 0.9, [[1, 1], [1.52, 0.6], [2.09, 0.6], [2.93, 0.4], [4.2, 0.25], [5.8, 0.14]]).hiss(0, 700, 0.3, 0.2, { att: 0.02 }).wet(),
  belfry: () => { const t = T(4.2), S = [[0.5, 0.5], [1, 1], [1.19, 0.6], [1.5, 0.5], [2, 0.6], [2.74, 0.3], [4, 0.14]]; t.bell(0, 392, 0.55, 0.9, S).bell(1.1, 392, 0.45, 0.9, S); for (let i = 0; i < 9; i++) { const x = 0.7 + i * 0.3 + R() * 0.1, f = 3100 + R() * 900; t.tone(x, q => f + 900 * Math.sin(q * 95), 0.05, 0.03, { att: 0.01, hold: 0.05, dur: 0.16 }); } return t.wet(0.12, 0.3, 0.35); },
  // ── fingers ──
  tick: () => T(0.08).wood(0, 1500, 0.5, 0.008), tock: () => T(0.1).wood(0, 980, 0.5, 0.012), tip: () => T(0.05).wood(0, 2300, 0.22, 0.005), bonk: () => T(0.24).wood(0, 300, 0.8, 0.035).tone(0, [220, 150], 0.5, 0.04),
  softkey: () => T(0.07).hiss(0, 2700, 0.5, 0.005, { q: 0.4 }).tone(0, 240, 0.3, 0.01),
  leaf: () => T(0.34).hiss(0, t => 2200 + 2300 * Math.sin(t * 15), 0.7, 0.07, { att: 0.03, q: 0.35, gate: () => 0.6 + R() * 0.4 }), swish: () => T(0.4).hiss(0, [900, 3600], 0.6, 0.08, { att: 0.03, gl: 0.12, q: 0.3 }).bell(0.05, 1568, 0.14, 0.2), swoosh: () => T(0.3).hiss(0, [3200, 700], 0.6, 0.06, { att: 0.02, gl: 0.1, q: 0.3 }),
  spin: () => { let g = 0; return T(1.1).hiss(0, 1600, 0.9, 0.05, { att: 0.05, q: 0.4, hold: 0.62, dur: 0.72, gate: t => { g += (8 + 14 * (1 - t / 0.72)) / SR; return 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * g)); } }).tone(0.72, [150, 80], 0.8, 0.04).hiss(0.72, 1300, 1, 0.03); },
  stamp: () => T(0.4).tone(0, [170, 70], 1.1, 0.05).hiss(0, 900, 1, 0.018).hiss(0.1, 2600, 0.3, 0.05, { att: 0.03 }), book: () => T(0.4).hiss(0, 1500, 0.5, 0.05, { att: 0.03, q: 0.4 }).tone(0.1, [190, 110], 0.8, 0.04).wood(0.1, 420, 0.3, 0.02),
  drape: () => T(1.5).hiss(0, t => 500 + 900 * Math.min(1, t), 0.8, 0.25, { att: 0.25, hold: 0.6, dur: 1.45, q: 0.7, gate: t => 0.7 + 0.3 * Math.sin(t * 40) }).tone(0.55, [92, 80], 0.8, 0.3, { att: 0.01 }),
  tape: () => { const t = T(0.5); for (let i = 0; i < 9; i++) t.hiss(i * 0.034 + R() * 0.008, 2900, 0.55, 0.004, { q: 0.35 }); return t.bell(0.33, 2093, 0.25, 0.1); },
};
/** [level, shortest gap between two of them in seconds, how many at once, how much the pitch may wander] */
export const RULES = {
  cork: [0.3, 0.045, 4, 0.16], jeroboam: [0.4, 0.09, 3, 0.1], key: [0.2, 0.055, 3, 0.08], carriage: [0.3, 2.6, 1, 0.02], golf: [0.44, 0.1, 3, 0.08], cup: [0.6, 0.4, 1, 0.03], zap: [0.32, 0.12, 3, 0.16], cloth: [0.36, 0.12, 3, 0.15], flump: [0.36, 0.1, 3, 0.15], mortar: [0.42, 0.1, 3, 0.1], firework: [0.46, 0.09, 4, 0.18], firework2: [0.46, 0.09, 4, 0.18], glare: [0.12, 1.2, 1, 0.05],
  smite: [0.5, 0.5, 2, 0.04], engine: [0.3, 0.8, 2, 0.05], puff: [0.22, 0.07, 4, 0.25], ashpuff: [0.28, 0.08, 4, 0.2], yelp: [0.26, 0.15, 3, 0.2], squeak: [0.22, 0.12, 3, 0.2], money: [0.38, 0.12, 3, 0.1], hatpop: [0.3, 0.12, 2, 0.15], crash: [0.5, 0.2, 2, 0.1], downfall: [0.9, 1, 1, 0], smash: [0.62, 0.22, 2, 0.1], flutter: [0.6, 0.8, 1, 0.05], howl: [0.36, 1.5, 1, 0.05], lullaby: [0.5, 1.5, 1, 0], knocks: [0.6, 0.8, 1, 0.03], dustfall: [0.55, 0.4, 1, 0.1], padlock: [0.62, 0.25, 2, 0.06], horn: [0.2, 1.6, 1, 0.06],
  revolver: [0.24, 0.08, 2, 0.08], ouch: [0.3, 2, 1, 0], silk: [0.6, 0.5, 1, 0.05], beacon: [0.36, 0.8, 2, 0], rewind: [0.8, 0.8, 1, 0],
  tink: [0.05, 0.2, 2, 0.15], drip: [0.12, 0.16, 2, 0.2], shovel: [0.07, 0.25, 1, 0.15], clink: [0.13, 0.2, 2, 0.1], anvil: [0.13, 0.25, 2, 0.06], thwip: [0.075, 0.15, 2, 0.2], register: [0.2, 0.5, 2, 0.03], coins: [0.24, 0.1, 2, 0.04], slump: [0.36, 1, 1, 0], thumb: [0.5, 0.05, 3, 0.1], hammer: [0.62, 0.1, 2, 0.06], ratchet: [0.5, 0.1, 2, 0.04], tumble: [0.6, 0.15, 2, 0.06], gong: [0.55, 2, 1, 0], belfry: [0.46, 3, 1, 0],
  tick: [0.4, 0.03, 2, 0.04], tock: [0.4, 0.03, 2, 0.04], tip: [0.12, 0.05, 2, 0.08], bonk: [0.5, 0.15, 1, 0.03], softkey: [0.13, 0.045, 2, 0.12], leaf: [0.4, 0.08, 2, 0.1], swish: [0.4, 0.1, 1, 0.04], swoosh: [0.35, 0.1, 1, 0.04], spin: [0.6, 0.5, 1, 0], stamp: [0.6, 0.1, 1, 0.03], book: [0.5, 0.06, 2, 0.08], drape: [0.42, 1, 1, 0], tape: [0.4, 0.2, 1, 0.04],
};
export const EFFECTS = Object.keys(RULES);

export class Noises {
  constructor(ctx, out) { this.ctx = ctx; this.out = out; this.buf = {}; this.last = {}; this.live = {}; this.busy = 0; this.at = 0; }
  buffer(name) {
    if (!this.buf[name]) {
      const a = DRAW[name]().a; let m = 1e-4; for (const x of a) m = Math.max(m, Math.abs(x)); const g = 0.95 / m, n = Math.min(200, a.length); for (let i = 0; i < a.length; i++) a[i] *= g; for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n;
      const b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); this.buf[name] = b;
    }
    return this.buf[name];
  }
  /** Play an effect. o: pan -1..1, gain ×, rate ×, when. Returns false if it was politely dropped. */
  play(name, { pan = 0, gain = 1, rate = 1, when = 0 } = {}) {
    const [lv, gap, max, vary] = RULES[name] || RULES.tick, ctx = this.ctx, now = ctx.currentTime, t = Math.max(now, when);
    if (this.last[name] !== undefined && t - this.last[name] < gap) return false;
    const live = (this.live[name] = (this.live[name] || []).filter(e => e > now)); if (live.length >= max) return false;
    // a crowd of small noises gets quieter as it grows
    this.busy *= Math.exp(-(now - this.at) / 0.35); this.at = now; const crowd = 1 / (1 + this.busy * 0.07); this.busy++;
    this.last[name] = t; const s = ctx.createBufferSource(), g = ctx.createGain(), k = rate * 2 ** ((Math.random() * 2 - 1) * vary * 0.75);
    s.buffer = this.buffer(name); s.playbackRate.value = k; g.gain.value = lv * gain * (lv > 0.55 ? Math.sqrt(crowd) : crowd); s.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan)); g.connect(p).connect(this.out); } else g.connect(this.out);
    const dur = s.buffer.duration / k; s.start(t); live.push(t + dur * 0.7); return true;
  }
}
export { SR as SFX_RATE };
