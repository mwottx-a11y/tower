// The gramophone in the hall and everything that goes bang on the lawn. See score.js (what is played), voices.js (on what), sfx.js (noises off).
//
//   const audio = createAudio(app);  audio.unlock() on a gesture;  audio.mood('night');  audio.handle(event);  audio.update(dt, s) each frame
//
// Music is written a bar at a time, just ahead of the needle, so a change of mood lands on a bar line.
import { Leader, chord } from './score.js';
import { Orchestra, hz } from './voices.js';
import { Noises } from './sfx.js';

const MOODS = ['title', 'day', 'night', 'boss', 'defeat', 'victory'];
const BOSSES = ['klipspringer', 'fouldust', 'wolfsheim', 'biloxi', 'tom'];
const loud = v => Math.max(0, Math.min(1, v)) ** 1.6;

/** Works on any BaseAudioContext, so the whole evening can be rendered offline and measured (dev/audio). */
export class Phonograph {
  constructor(ctx, { rnd = Math.random, crackle = true } = {}) {
    this.ctx = ctx; this.leader = new Leader(rnd); this.wantMood = 'title'; this.boss = 'klipspringer'; this.nextBar = 0; this.changes = []; this.playing = true; this.wishBoss = null;
    const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    // master, with a doorman
    this.master = G(0.9); const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 6; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.16;
    this.master.connect(lim).connect(ctx.destination);
    this.music = G(loud(0.6)); this.duck = G(1); this.sfx = G(loud(0.8)); this.music.connect(this.duck).connect(this.master); this.sfx.connect(this.master);
    // the horn of the gramophone: thin at both ends, warm in the middle, and not perfectly round
    this.band = G(1); const hp = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), sh = ctx.createWaveShaper(), wow = ctx.createDelay(0.05), glue = ctx.createDynamicsCompressor();
    hp.type = 'highpass'; hp.frequency.value = 62; hp.Q.value = 0.5; mid.type = 'peaking'; mid.frequency.value = 1500; mid.Q.value = 0.6; mid.gain.value = 2.5; lp.type = 'lowpass'; lp.frequency.value = 6400; lp.Q.value = 0.5;
    const curve = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 1.25) / Math.tanh(1.25); } sh.curve = curve;
    glue.threshold.value = -20; glue.ratio.value = 2.6; glue.attack.value = 0.012; glue.release.value = 0.22; glue.knee.value = 12;
    wow.delayTime.value = 0.012; const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.frequency.value = 0.55; o2.frequency.value = 5.1; o1.connect(G(0.00055)).connect(wow.delayTime); o2.connect(G(0.00002)).connect(wow.delayTime); o1.start(); o2.start();
    this.band.connect(hp).connect(mid).connect(glue).connect(sh).connect(lp).connect(wow); const level = G(1.15); wow.connect(level).connect(this.music);
    // a room with a high ceiling
    const n = ctx.sampleRate * 1.1 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let q = 0; for (let i = 0; i < n; i++) { q += ((Math.random() * 2 - 1) - q) * 0.32; d[i] = q * Math.exp(-i / (ctx.sampleRate * 0.23)) * (i < 200 ? i / 200 : 1); } }
    const room = ctx.createConvolver(); room.buffer = ir; this.band.connect(room).connect(G(0.3)).connect(hp);
    this.orch = new Orchestra(ctx, this.band); this.noise = new Noises(ctx, this.sfx); this.chores = this.orch.chores();
    if (crackle) this.surface();
    this.hum = this.loop([[220, 0.4], [220.5, 0.36], [329.5, 0.2], [441, 0.16], [660.5, 0.07], [1319, 0.03]], 2); this.hum.connect(this.sfx);
  }
  /** Dust in the groove. */
  surface() {
    const ctx = this.ctx, sr = 22050, n = sr * 7, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let lp = 0;
    for (let i = 0; i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.5; d[i] = lp * 0.02; }
    for (let k = 0; k < 95; k++) { const at = Math.random() * (n - 60) | 0, a = (Math.random() ** 3) * 0.9 + 0.06, s = Math.random() < 0.5 ? -1 : 1; for (let i = 0; i < 50; i++) d[at + i] += s * a * Math.exp(-i / 5) * Math.cos(i * 0.9); }
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; const g = ctx.createGain(); g.gain.value = 0.075; s.connect(g).connect(this.music); s.start();
  }
  /** A steady tone that loops without a seam (every partial makes whole turns in `secs`). Returns a gain, shut. */
  loop(parts, secs) {
    const ctx = this.ctx, sr = 22050, n = sr * secs, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (const [f, a] of parts) { const w = Math.PI * 2 * Math.round(f * secs) / secs / sr; for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i) * (0.85 + 0.15 * Math.sin(Math.PI * 2 * i / n * 3)); }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); s.start(); return g;
  }

  mood(name, now) { if (!MOODS.includes(name)) return; if (this.wantMood === name && !(name === 'boss' && this.leader.boss !== this.boss)) return; const slow = this.leader.mood === 'defeat'; this.wantMood = name; if (now || slow || name === 'defeat' || name === 'victory' || name === 'boss') this.hush(0.35); }
  /** Stop the band mid-phrase; it comes back in at the next bar. */
  hush(secs) { const g = this.band.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.0001, t + secs); const back = Math.max(this.nextBar, t + secs + 0.25); this.nextBar = back; g.setValueAtTime(0.0001, back - 0.02); g.linearRampToValueAtTime(1, back); }
  dip(to, secs, back = 0.8) { const g = this.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + 0.05); g.setValueAtTime(to, t + secs); g.linearRampToValueAtTime(1, t + secs + back); }

  /** Write everything that starts before `until` (seconds of context time). */
  schedule(until) {
    const L = this.leader; if (!this.playing) return;
    if (this.nextBar < this.ctx.currentTime) this.nextBar = this.ctx.currentTime + 0.12;       // the needle jumped: pick up from here
    let guard = 24;
    while (this.nextBar < until && guard--) {
      if (L.mood !== this.wantMood || (L.mood === 'boss' && L.boss !== this.boss)) L.call(this.wantMood, this.boss);
      const b = L.bar(), beat = 60 / b.bpm, t0 = this.nextBar;
      for (const x of b.notes) this.orch.play(x, t0 + x.t * beat, x.d * beat);
      for (const c of b.chords) this.changes.push({ t: t0 + c.at * beat, c: c.c });
      if (this.changes.length > 40) this.changes.splice(0, 20);
      this.nextBar = t0 + b.beats * beat; this.lastBar = b; if (this.onbar) this.onbar(b, t0);
    }
  }
  /** What the band is playing just now, so that the bells can agree with it. */
  chord() { const t = this.ctx.currentTime + 0.03; let c = null; for (const x of this.changes) if (x.t <= t) c = x.c; return c || (this.home = this.home || chord('F6')); }
  /** Chord tones climbing from midi `from`. */
  climb(from, n) { const c = this.chord(), out = []; for (let m = from; out.length < n; m++) if (c.tones.includes(m % 12)) out.push(m); return out; }
  chime(from, n, { inst = 'celeste', step = 0.07, v = 0.5, d = 0.6, down = false, at = 0 } = {}) { const t = this.ctx.currentTime + 0.01 + at; let ms = this.climb(from, n); if (down) ms = ms.reverse(); ms.forEach((m, i) => this.bell({ i: inst, m, v }, t + i * step, d)); }
  /** An instrument played on the noises-off bus. */
  bell(x, t, d) { const { b, q } = this.orch.buffer(x.i, x.m), s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = b; s.playbackRate.value = 2 ** ((x.m - q) / 12); g.gain.setValueAtTime(x.v * 0.5, t); g.gain.setTargetAtTime(0, t + d, 0.16); s.connect(g).connect(this.sfx); s.start(t); s.stop(t + d + 0.9); }
  /** The orchestra tower hits its downbeat: a brass chord in whatever key the band is in. */
  stab(pan, big) {
    const t = this.ctx.currentTime + 0.01, ctx = this.ctx, c = this.climb(57, big ? 5 : 4), lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.Q.value = 1; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(2300, t + 0.05); lp.frequency.setTargetAtTime(700, t + 0.08, 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.085, t + 0.025); g.gain.setTargetAtTime(0, t + 0.16, 0.07); let out = g; if (pan && ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = pan; g.connect(out); }
    for (const m of c) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m) * 0.97, t); o.frequency.linearRampToValueAtTime(hz(m), t + 0.04); o.connect(lp); o.start(t); o.stop(t + 0.7); } lp.connect(g); out.connect(this.sfx);
  }
  /** Each guest of honour is announced on the harpsichord, in his own key. */
  sting(key) {
    this.dip(0.25, 1.7, 0.6); const t = this.ctx.currentTime + 0.03, base = { klipspringer: 60, fouldust: 62, wolfsheim: 54, biloxi: 55, tom: 53 }[key] || 57;
    const tune = { klipspringer: [[0, 12], [0.1, 11], [0.2, 12], [0.3, 7], [0.4, 3], [0.62, 0]], fouldust: [[0, 7], [0.26, 6], [0.52, 5], [0.78, 3], [1.04, 0]], wolfsheim: [[0, 0], [0.16, 7], [0.3, 12], [0.7, 8], [0.95, 7]], biloxi: [[0, 0], [0.3, 5], [0.52, 5], [0.6, 5], [0.95, 3], [1.2, 2]], tom: [[0, 0], [0.14, 7], [0.28, 7], [0.42, 12], [0.7, 8], [0.98, 11]] }[key] || [[0, 0], [0.2, 3], [0.4, 6], [0.6, 9]];
    for (const [at, n] of tune) { this.bell({ i: 'harpsi', m: base + n, v: 0.6 }, t + at, 0.8); this.bell({ i: 'harpsi', m: base + n - 12, v: 0.5 }, t + at, 0.9); }
    const end = t + tune[tune.length - 1][0] + 0.32; for (const n of [0, 3, 6, 9, 12]) this.bell({ i: 'harpsi', m: base + n, v: 0.45 }, end + n * 0.006, 1.6); this.bell({ i: 'bass', m: base - 24 < 30 ? base - 12 : base - 24, v: 1.2 }, end, 1.4); this.noise.play('gong', { when: end, gain: 1.2 });
  }
}

/** A quiet stand-in for machines with nothing to play it on. */
const MUTE = { unlock() {}, handle() {}, update() {}, setMusic() {}, setSfx() {}, mood() {}, ui() {} };

export function createAudio(app) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return MUTE;
  let heard = 0, deaf = 0, ph = null, dead = false, mood = 'title', boss = 'klipspringer', music = 0.6, sfx = 0.8, slow = 0.05, last = 0, tidy = 0, beams = 0, quiet = 0;
  const safe = f => (...a) => { if (dead) return undefined; try { return f(...a); } catch (e) { if (!safe.told) { safe.told = true; console.warn('The band has stopped:', e); } return undefined; } };
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  const set = (p, v) => ph && p.setTargetAtTime(v, ph.ctx.currentTime, 0.04);

  function unlock() {
    if (!ph) {
      try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* most have none */ }      // a guest in the player's pocket: mind the silent switch, and play under his own music, not over it
      let ctx; try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { dead = true; return; } }
      ph = new Phonograph(ctx); ph.music.gain.value = loud(music); ph.sfx.gain.value = loud(sfx); ph.boss = boss; ph.wantMood = mood; ph.nextBar = ctx.currentTime + 0.35;
    }
    if (hidden()) return;
    // After a telephone call the state may be 'interrupted', or claim to be 'running' while the needle stands still. Either way a touch sets it going again.
    if (ph.ctx.state === 'running' && deaf > 1.5) { deaf = 0; ph.ctx.suspend().then(() => ph.ctx.resume()).catch(() => {}); return; }
    if (ph.ctx.state !== 'running' && ph.ctx.state !== 'closed') { const p = ph.ctx.resume(); if (p && p.catch) p.catch(() => {}); }
  }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!ph) return; try { deaf = 0; const p = hidden() ? ph.ctx.suspend() : ph.ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch { /* closed */ } });

  // Some telephones only believe a finger that has been lifted.
  if (typeof document !== 'undefined') for (const k of ['pointerup', 'touchend', 'click']) document.addEventListener(k, () => { if (!dead && !(ph && ph.ctx.state === 'running' && deaf <= 1.5)) unlock(); }, { capture: true, passive: true });

  // ── where on the picture did that happen? ──
  const spot = (x, y) => {
    let pan = 0, gain = 1;
    try { const q = x !== undefined && app.view && app.view.project && app.view.project(x, y, 0); if (q) { const w = innerWidth || 1, h = innerHeight || 1; pan = (q.x / w * 2 - 1) * 0.6; const off = Math.max(0, -q.x / w, q.x / w - 1, -q.y / h, q.y / h - 1); gain = q.behind ? 0.4 : 1 / (1 + off * 2.5); if (!Number.isFinite(pan + gain)) { pan = 0; gain = 1; } } } catch { /* no picture */ }
    return { pan, gain };
  };
  const struct = id => { const s = app.s; return s && s.structs.find(q => q.id === id); };
  const byId = id => { const st = struct(id); return st ? spot(st.cx, st.cy) : {}; };
  let taps = 0;
  const SHOT = { champagne: e => (e.branch === 'a' ? 'jeroboam' : 'cork'), typewriter: () => 'key', jordan: () => 'golf', haberdasher: () => 'cloth', fireworks: () => 'mortar', hero: () => 'revolver', eyes: () => 'glare' };
  const FALL = { crasher: 'puff', flapper: 'puff', ashman: 'ashpuff', drowned: 'ashpuff', wolf: 'yelp', bat: 'squeak', oldmoney: 'money', dowager: 'money', broker: 'money', agent: 'hatpop', polo: 'crash', hearse: 'crash' };
  const MADE = { moonlight: 'tink', ash: 'shovel', shine: 'drip', cocktail: 'clink', silver: 'anvil' };
  const P = (n, o) => ph.noise.play(n, o);
  // The Grand Finale is eight shells in a second or so. The sixth to land in that time brings the crown down on top of it, once.
  let salvo = [], crowned = -9; const lastOfAll = () => { const t = ph.ctx.currentTime; salvo = salvo.filter(u => t - u < 1.1); salvo.push(t); if (salvo.length < 6 || t - crowned < 2) return false; crowned = t; return true; };
  const ON = {
    shot(e) { const n = (SHOT[e.kind] || SHOT.champagne)(e); if (P(n, spot(e.x, e.y)) && n === 'key' && ++taps % 28 === 0) P('carriage', { ...spot(e.x, e.y), when: ph.ctx.currentTime + 0.12 }); },
    boom(e) { const o = spot(e.x, e.y); if (e.kind === 'fireworks' && e.branch === 'a' && lastOfAll()) P('firework', { ...o, when: ph.ctx.currentTime + 0.18, gain: o.gain * 1.5, rate: 0.62 }); if (e.kind === 'fireworks') P(Math.random() < 0.5 ? 'firework' : 'firework2', { ...o, gain: o.gain * (e.r > 1.55 ? 1.15 : 1) }); else if (e.kind === 'haberdasher') P('flump', o); else P('jeroboam', { ...o, gain: o.gain * 0.7, rate: 0.8 }); },
    chain(e) { const p = e.pts && e.pts[0]; P('zap', p ? spot(p[0], p[1]) : {}); },
    aura(e) { if (ph.ctx.currentTime - (ON.t || -9) < 0.5) return; ON.t = ph.ctx.currentTime; ph.stab(spot(e.x, e.y).pan, true); },
    smite(e) { P('smite', spot(e.x, e.y)); }, car(e) { P('engine', e.x === undefined ? {} : spot(e.x, e.y)); }, execute(e) { P('cup', spot(e.x, e.y)); }, again(e) { P('golf', { ...byId(e.id), gain: 0.6, rate: 1.12 }); },
    hit(e) { if (e.crit) P('tink', { ...spot(e.x, e.y), gain: 3.4, rate: 1.2 }); },
    spawn(e) { if (e.key === 'hearse') P('horn', spot(e.x, e.y)); else if (e.key === 'bat') P('squeak', { ...spot(e.x, e.y), gain: 0.5 }); else if (e.key === 'polo') P('yelp', { ...spot(e.x, e.y), gain: 0.5, rate: 0.6 }); },
    death(e) {
      // A principal goes out in time with fx/bosses.js: half a second of indrawn breath, the fall, then the money and the neighbours' fireworks.
      if (e.boss) {
        const o = spot(e.x, e.y), at = t => ({ ...o, when: ph.ctx.currentTime + t }); P('glare', { ...o, gain: 2.2, rate: 0.6 }); P('downfall', at(0.5)); P('firework2', { ...at(0.95), rate: 0.85 }); P('firework', at(1.4)); P('firework2', at(1.8)); P('coins', at(1.15)); P('coins', { ...at(1.6), rate: 1.12 });
        if (e.key === 'tom') P('beacon', at(1.2)); ph.dip(0.25, 1.9, 1.4); quiet = 0;
      } else P(FALL[e.key] || 'puff', spot(e.x, e.y));
    },
    leak() { P('smash'); ph.dip(0.62, 0.35, 0.5); }, bats(e) { P('flutter', spot(e.x, e.y)); }, howl(e) { P('howl', spot(e.x, e.y)); ph.dip(0.5, 1.3); }, song(e) { P('lullaby', spot(e.x, e.y)); }, boxes(e) { P('knocks', spot(e.x, e.y)); }, shed(e) { P('dustfall', spot(e.x, e.y)); },
    padlock(e) { P('padlock', byId(e.id)); }, reveal() { P('glare', { gain: 1.2, rate: 1.5 }); }, herodown() { P('ouch'); }, heroup() { ph.chime(72, 4, { v: 0.4 }); },
    ability(e) { const o = spot(e.x, e.y); if (e.key === 'smile') { ph.chime(64, 8, { step: 0.045, v: 0.55, d: 0.9 }); } else if (e.key === 'shirts') P('silk', o); else if (e.key === 'light') { P('beacon', o); ph.dip(0.55, 3.2, 0.8); } },
    rewind() { P('rewind'); ph.dip(0.04, 1.15, 0.5); }, made(e) { P(MADE[e.good] || 'tink', byId(e.id)); }, sent() { P('thwip'); }, sale(e) { const o = spot(e.x, e.y); P('register', { ...o, gain: o.gain * Math.min(1.5, 0.7 + (e.cash || 0) / 40) }); }, drink() { P('clink'); },
    cash(e) { if (e.n > 0 && e.why !== 'coins') P('coins'); else if (e.why === 'coins') P('coins', { gain: 0.6, rate: 1.2 }); }, margin() { P('slump'); }, press(e) { P('thumb', byId(e.id)); },
    built(e) { P('hammer', byId(e.id)); }, upgraded(e) { P('ratchet', byId(e.id)); ph.chime(72, 4, { step: 0.08, v: 0.5, at: 0.22 }); }, sold(e) { P('tumble', spot(e.x, e.y)); },
    dusk() { P('gong'); }, dawn() { P('belfry'); ph.dip(0.4, 1.6, 1.4); }, boss(e) { if (BOSSES.includes(e.key)) { boss = ph.boss = e.key; } ph.sting(e.key); },
    toast(e) { if (e.tone === 'bad') P('bonk'); else if (e.tone === 'good') ph.chime(76, 2, { v: 0.32 }); }, unlock() { P('tape'); ph.chime(69, 5, { step: 0.09, v: 0.42, at: 0.3 }); }, lost() { P('downfall', { rate: 0.8 }); }, won() { P('firework', { when: ph.ctx.currentTime + 0.4 }); },
  };
  const UI = {
    hover: () => P('tip'), select: () => P('tick'), click: () => P('tick'), back: () => P('tock'), close: () => P('swoosh'), open: () => P('swish'), page: () => P('leaf'), type: () => P('softkey'), stamp: () => P('stamp'), error: () => P('bonk'), trade: () => P('tape'), upgrade: () => {}, book: () => P('book'), paper: () => P('spin'), curtain: () => P('drape'),
    buy: () => { P('stamp'); ph.chime(67, 6, { step: 0.07, v: 0.5, at: 0.1 }); }, start: () => { P('gong', { gain: 0.5, rate: 1.5 }); ph.chime(60, 7, { step: 0.05, v: 0.6, d: 0.9 }); }, rewind: () => ON.rewind(), star1: () => ph.chime(67, 3, { v: 0.6, step: 0.04 }), star2: () => ph.chime(71, 3, { v: 0.65, step: 0.04 }), star3: () => { ph.chime(76, 5, { v: 0.7, step: 0.045 }); P('firework', { gain: 0.6 }); }, none: () => {},
  };

  function changeMood(name) { if (!MOODS.includes(name)) return; mood = name; quiet = 0; if (ph) { ph.boss = boss; ph.mood(name); } }
  function update(dt, s) {
    if (!ph || ph.ctx.state !== 'running') return;
    if (ph.ctx.currentTime !== heard) { heard = ph.ctx.currentTime; deaf = 0; } else deaf += dt;
    const now = performance.now() / 1000, gap = last ? Math.min(1.5, now - last) : 0; last = now; slow = Math.max(gap, slow * 0.995);     // how far ahead to write depends on how often we are called
    if (ph.chores.length && gap < 0.06) { const [k, m] = ph.chores.shift(); ph.orch.buffer(k, m); }
    if (s) {
      const n = s.enemies ? s.enemies.length : 0, frail = s.dreamMax ? 1 - s.dream / s.dreamMax : 0;
      ph.leader.want = mood === 'night' ? Math.min(1, 0.2 + s.party * 0.09 + Math.min(0.62, n / 38) + frail * 0.15) : mood === 'boss' ? 0.85 : mood === 'victory' ? 0.8 : 0.3;
      if ((tidy += dt) > 0.4) {
        tidy = 0;
        if (mood === 'boss' && s.phase === 'night') { quiet = s.enemies.some(e => e.boss) ? 0 : quiet + 0.4; if (quiet > 2.4) changeMood('night'); }       // he is dead, or has not happened yet
        let b = 0; if (s.phase === 'night' && !(app.screens && app.screens.open)) for (const st of s.structs) if (st.key === 'moonbeam' && st.target !== null && st.target !== undefined) b++;
        if (app.ui && app.ui.speed === 0) b = 0;
        if (b !== beams) { beams = b; ph.hum.gain.setTargetAtTime(Math.min(0.085, 0.026 * Math.sqrt(b)), ph.ctx.currentTime, 0.25); }
      }
    } else { ph.leader.want = 0.3; if (beams) { beams = 0; ph.hum.gain.setTargetAtTime(0, ph.ctx.currentTime, 0.2); } }
    ph.schedule(ph.ctx.currentTime + Math.max(0.5, Math.min(2, slow * 3)));
  }
  return {
    unlock: safe(unlock), mood: safe(changeMood), update: safe(update),
    handle: safe(e => { if (!e) return; if (e.e === 'boss' && BOSSES.includes(e.key)) boss = e.key; if (ph && ph.ctx.state === 'running' && ON[e.e]) ON[e.e](e); }),
    ui: safe(n => { if (ph && ph.ctx.state === 'running') (UI[n] || UI.click)(); }),
    setMusic: safe(v => { music = v; if (ph) set(ph.music.gain, loud(v)); }), setSfx: safe(v => { sfx = v; if (ph) set(ph.sfx.gain, loud(v)); }),
  };
}
