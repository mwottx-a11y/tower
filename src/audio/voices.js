// Instruments. The struck and plucked ones are computed once into short buffers (a few milliseconds each, on first use);
// the blown ones are live oscillators, because a trumpet that cannot bend is a doorbell.

/** Filters need not be re-cut forty-four thousand times a second. */
const lazy = p => { try { p.automationRate = 'k-rate'; } catch { /* older engines */ } };
const TAU = Math.PI * 2, hz = m => 440 * 2 ** ((m - 69) / 12);
const SR = 22050;                       // this is 1922: nothing above eleven kilohertz has been invented

/** Additive note: partials [[ratio, amp, decaySeconds]…]. Recurrence oscillators, so it is cheap. */
function additive(f0, parts, secs, { attack = 0.002, noise = 0, noiseT = 0.01, detune = 0 } = {}) {
  const n = Math.floor(secs * SR), out = new Float32Array(n);
  for (const [k, amp, dec] of parts) for (const dt of detune ? [-detune, detune] : [0]) {
    const f = f0 * k * (1 + dt); if (f > SR * 0.45) continue;
    const w = TAU * f / SR, c = 2 * Math.cos(w), g = Math.exp(-1 / (dec * SR)), ph = k * 1.7 + dt * 900; let a = Math.sin(ph), b = Math.sin(ph - w), e = amp * (detune ? 0.5 : 1);
    for (let i = 0; i < n; i++) { out[i] += a * e; const x = c * a - b; b = a; a = x; e *= g; }
  }
  const at = Math.max(1, attack * SR), tail = Math.min(n, 0.05 * SR); let lp = 0;
  for (let i = 0; i < n; i++) { if (noise) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; out[i] += lp * noise * Math.exp(-i / (noiseT * SR)); } if (i < at) out[i] *= i / at; if (i > n - tail) out[i] *= (n - i) / tail; }
  return out;
}
/** Karplus-Strong string. */
function pluck(f0, secs, damp, bright, sr = SR) {
  const n = Math.floor(secs * sr), out = new Float32Array(n), P = sr / f0 - 0.5, N = Math.floor(P), fr = P - N, d = new Float32Array(N + 1); let lp = 0;
  for (let i = 0; i < d.length; i++) { const x = Math.random() * 2 - 1; lp += (x - lp) * bright; d[i] = lp; }
  let p = 0, y1 = 0; const L = d.length;
  for (let i = 0; i < n; i++) { const a = d[p], b = d[(p + 1) % L], y = a + (b - a) * (1 - fr); out[i] = a; const v = damp * (0.5 * y + 0.5 * y1); y1 = y; d[p] = v; p = (p + 1) % L; }
  const tail = Math.min(n, 0.03 * sr); for (let i = 0; i < tail; i++) out[n - 1 - i] *= i / tail;
  return out;
}
const normal = (a, peak) => { let m = 1e-6; for (const x of a) m = Math.max(m, Math.abs(x)); const g = peak / m; for (let i = 0; i < a.length; i++) a[i] *= g; return a; };
function noiseHit(secs, dec, lo, hi, attack = 0.001) {   // band-limited by two one-pole filters
  const n = Math.floor(secs * SR), out = new Float32Array(n), kh = 1 - Math.exp(-TAU * hi / SR), kl = 1 - Math.exp(-TAU * lo / SR); let a = 0, b = 0;
  for (let i = 0; i < n; i++) { a += ((Math.random() * 2 - 1) - a) * kh; b += (a - b) * kl; const t = i / SR; out[i] = (a - b) * Math.min(1, t / attack) * Math.exp(-t / dec); }
  return out;
}
function metal(secs, dec, base) { const parts = [1, 1.483, 1.932, 2.546, 2.63, 3.9, 4.21, 5.4].map((k, i) => [k, 0.5 / (1 + i * 0.2), dec * (1 - i * 0.07)]); const a = additive(base, parts, secs), h = noiseHit(secs, dec, 3500, 9500); for (let i = 0; i < a.length; i++) a[i] = a[i] * 0.35 + (h[i] || 0) * 1.3; return a; }

const MAKE = {
  piano: { step: 3, peak: 0.8, make(m) {
    const f = hz(m), B = 0.00035 * 2 ** ((m - 60) / 9), T = Math.min(2.4, 2.1 * 2 ** (-(m - 48) / 22)), parts = [];
    for (let k = 1; k <= 14; k++) parts.push([k * Math.sqrt(1 + B * k * k), (Math.abs(Math.sin(Math.PI * k / 7.3)) + 0.12) * Math.exp(-k * (0.16 + (m - 40) * 0.0045)), T / (1 + 0.33 * k) * 0.55]);
    return additive(f, parts, Math.min(2, T + 0.3), { attack: 0.0025, noise: 0.5, noiseT: 0.007, detune: 0.0011 });      // two strings, and not quite the same note
  } },
  bass: { step: 3, peak: 0.85, make(m) {   // a tuba: round, with a puff at the front
    const f = hz(m), a = additive(f, [[1, 1, 0.9], [2, 0.72, 0.6], [3, 0.42, 0.42], [4, 0.24, 0.3], [5, 0.15, 0.2], [6, 0.09, 0.13], [7, 0.05, 0.1]], 1.7, { attack: 0.016, noise: 0.12, noiseT: 0.02 }); return a;
  } },
  banjo: { step: 4, peak: 0.7, make(m) { const a = pluck(hz(m), 0.5, 0.972, 0.8); let b = 0; for (let i = 0; i < a.length; i++) { b += (a[i] - b) * 0.09; a[i] = (a[i] - b) * Math.exp(-i / (0.13 * SR)); } return a; } },
  harpsi: { step: 4, peak: 0.75, make(m) { const f = hz(m), p = []; for (let k = 1; k <= 22; k++) p.push([k * (1 + 0.00004 * k * k), (Math.abs(Math.sin(Math.PI * k * 0.13)) + 0.2) / k ** 0.5, 1.1 / (1 + 0.12 * k)]); return additive(f, p, 1.8, { attack: 0.0008, noise: 0.7, noiseT: 0.004 }); } },
  celeste: { step: 4, peak: 0.6, make(m) { return additive(hz(m), [[1, 1, 0.8], [2, 0.12, 0.4], [3.99, 0.34, 0.16], [6.7, 0.1, 0.05]], 2, { attack: 0.0015 }); } },
};
const DRUMS = {
  kick: () => { const n = 0.32 * SR | 0, o = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const t = i / SR; ph += TAU * (50 + 62 * Math.exp(-t / 0.028)) / SR; o[i] = Math.sin(ph) * Math.exp(-t / 0.095) * Math.min(1, t / 0.002); } return normal(o, 0.72); },
  brush: () => { const a = noiseHit(0.26, 0.075, 900, 6500, 0.012), b = noiseHit(0.26, 0.02, 1800, 8000); for (let i = 0; i < a.length; i++) a[i] += b[i] * 0.8; return normal(a, 0.85); },
  tap: () => normal(noiseHit(0.1, 0.028, 2200, 8000, 0.002), 0.65),
  wood: () => normal(additive(910, [[1, 1, 0.022], [2.42, 0.5, 0.012], [4.1, 0.2, 0.007]], 0.14, { attack: 0.0005, noise: 0.4, noiseT: 0.003 }), 0.7),
  wood2: () => normal(additive(1240, [[1, 1, 0.018], [2.42, 0.45, 0.01], [4.1, 0.2, 0.006]], 0.12, { attack: 0.0005, noise: 0.4, noiseT: 0.003 }), 0.65),
  cowbell: () => normal(additive(562, [[1, 1, 0.09], [1.504, 0.8, 0.08], [3, 0.35, 0.04], [4.51, 0.3, 0.03], [6.1, 0.14, 0.02]], 0.35, { attack: 0.0006 }), 0.6),
  cymbal: () => normal(metal(0.55, 0.13, 431), 0.6),
  crash: () => normal(metal(1.6, 0.5, 397), 0.7),
  thud: () => { const a = noiseHit(0.3, 0.035, 60, 900), b = additive(112, [[1, 1, 0.09], [1.62, 0.5, 0.05], [2.9, 0.4, 0.025]], 0.3, { attack: 0.001 }); for (let i = 0; i < a.length; i++) a[i] = a[i] * 1.4 + b[i] * 0.6; return normal(a, 0.9); },
};

/** Where everybody sits, and how loud they are allowed to be. */
const DESK = { piano: [-0.22, 0.66], bass: [0.04, 0.34], banjo: [0.4, 0.44], celeste: [0.24, 0.42], harpsi: [0, 0.5], trumpet: [-0.1, 0.5], clarinet: [0.28, 0.5], trombone: [-0.38, 0.42], drums: [0.12, 0.5] };

export class Orchestra {
  constructor(ctx, out) {
    this.ctx = ctx; this.buf = {}; this.desk = {};
    for (const k in DESK) { const g = ctx.createGain(); g.gain.value = DESK[k][1]; let last = g; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = DESK[k][0]; g.connect(p); last = p; } last.connect(out); this.desk[k] = g; }
    const re = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), im = new Float32Array([0, 1, 0.05, 0.52, 0.07, 0.3, 0.09, 0.13, 0.05, 0.07]);
    this.reed = ctx.createPeriodicWave(re, im);
  }
  buffer(kind, m) {
    const M = MAKE[kind], q = M ? Math.round(m / M.step) * M.step : 0, key = kind + q;
    if (!this.buf[key]) { const a = M ? normal(M.make(q), M.peak) : DRUMS[kind](), b = this.ctx.createBuffer(1, a.length, SR); b.copyToChannel(a, 0); this.buf[key] = { b, q }; }
    return this.buf[key];
  }
  /** Things worth having ready before the downbeat. Returns a list of small jobs. */
  chores() { const j = []; for (let m = 30; m <= 51; m += 3) j.push(['bass', m]); for (let m = 42; m <= 96; m += 3) j.push(['piano', m]); for (let m = 56; m <= 68; m += 4) j.push(['banjo', m]); for (const d in DRUMS) j.push([d, 0]); for (let m = 72; m <= 96; m += 4) j.push(['celeste', m]); return j; }
  /** Play one note. x: {i, m, v}; t absolute seconds; d seconds. */
  play(x, t, d) {
    const f = this[x.i]; if (f) return f.call(this, x, t, d);
    const ctx = this.ctx, drum = !MAKE[x.i], { b, q } = this.buffer(x.i, x.m), s = ctx.createBufferSource(), g = ctx.createGain(), v = x.v * (drum ? 0.85 : 1);
    s.buffer = b; if (!drum) s.playbackRate.value = 2 ** ((x.m - q) / 12); else s.playbackRate.value = 0.97 + Math.random() * 0.06;
    g.gain.setValueAtTime(v * v * 1.1 + v * 0.2, t); s.connect(g); let head = g;
    if (x.i === 'piano') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 750 + 4700 * v; g.connect(lp); head = lp; }
    head.connect(this.desk[drum ? 'drums' : x.i]);
    s.start(t); let end = t + b.duration / s.playbackRate.value;
    if (!drum && x.i !== 'celeste' && x.i !== 'harpsi') { const rel = x.i === 'bass' ? 0.07 : 0.09; g.gain.setValueAtTime(v * v * 1.1 + v * 0.2, t + d); g.gain.setTargetAtTime(0, t + d, rel / 2.2); end = Math.min(end, t + d + rel * 3); }
    s.stop(end + 0.01);
  }
  /** The common breath of the wind section. */
  blow(x, t, d, o) {
    const ctx = this.ctx, f = hz(x.m), osc = ctx.createOscillator(), g = ctx.createGain(), v = x.v * o.level, end = t + d + o.rel * 5;
    if (o.wave) osc.setPeriodicWave(o.wave); else osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(f * 2 ** ((x.slide || o.scoop) / 12), t); osc.frequency.exponentialRampToValueAtTime(f, t + (x.slide ? Math.min(0.13, d * 0.5) : 0.03));
    let lfo = null;
    if (x.vib && d > 0.3) { lfo = ctx.createOscillator(); const lg = ctx.createGain(); lfo.frequency.value = o.vibHz + Math.random() * 0.5; lg.gain.setValueAtTime(0, t + 0.14); lg.gain.linearRampToValueAtTime(f * o.vib, t + 0.14 + Math.min(0.4, d * 0.6)); lfo.connect(lg).connect(osc.frequency); lfo.start(t); lfo.stop(end); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + o.att * (x.legato ? 0.7 : 1)); g.gain.setTargetAtTime(v * o.sus, t + o.att, 0.09); g.gain.setTargetAtTime(0, t + d, o.rel);
    osc.start(t); osc.stop(end);
    return { osc, g, end };
  }
  trumpet(x, t, d) {   // cup mute, and a plunger on the long ones
    const { osc, g } = this.blow(x, t, d, { level: 0.62, att: 0.022, rel: 0.028, sus: 0.72, scoop: -0.35, vib: 0.0055, vibHz: 5.6 }), ctx = this.ctx, bp = ctx.createBiquadFilter(), pk = ctx.createBiquadFilter();
    lazy(bp.frequency); bp.type = 'bandpass'; bp.Q.value = 0.75; pk.type = 'peaking'; pk.frequency.value = 2700; pk.gain.value = 5; pk.Q.value = 1.4;
    const open = 1150 + 1100 * x.v; if (x.vib && d > 0.45) { bp.frequency.setValueAtTime(620, t); bp.frequency.linearRampToValueAtTime(open * 1.25, t + 0.12); bp.frequency.linearRampToValueAtTime(open * 0.75, t + d); } else { bp.frequency.setValueAtTime(open * 1.2, t); bp.frequency.setTargetAtTime(open * 0.85, t + 0.02, 0.06); }
    osc.connect(bp).connect(pk).connect(g).connect(this.desk.trumpet);
  }
  clarinet(x, t, d) {
    const { osc, g } = this.blow(x, t, d, { wave: this.reed, level: 0.36, att: 0.03, rel: 0.035, sus: 0.85, scoop: -0.12, vib: 0.0036, vibHz: 5 }), lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.4; lp.frequency.value = Math.min(6000, hz(x.m) * 2.2 + 1500 * x.v); osc.connect(lp).connect(g).connect(this.desk.clarinet);
  }
  trombone(x, t, d) {
    const { osc, g } = this.blow(x, t, d, { level: 0.6, att: 0.045, rel: 0.05, sus: 0.8, scoop: -0.5, vib: 0.005, vibHz: 4.8 }), lp = this.ctx.createBiquadFilter();
    lazy(lp.frequency); lp.type = 'lowpass'; lp.Q.value = 1.1; lp.frequency.setValueAtTime(380, t); lp.frequency.linearRampToValueAtTime(700 + 1100 * x.v, t + 0.07); lp.frequency.setTargetAtTime(560 + 500 * x.v, t + 0.1, 0.18); osc.connect(lp).connect(g).connect(this.desk.trombone);
  }
}
export { additive, pluck, noiseHit, normal, hz, SR };
