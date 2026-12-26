// The view: one renderer, one scene, one little stage by moonlight. See docs/CONTRACT.md section 6.
//
//   world/theme.js     palettes per chapter, blue hour and night        world/ground.js   terrain, road decal, ash heaps, pools, pier
//   world/sky.js       dome, moon, stars, environment map               world/water.js    the Sound
//   world/backdrop.js  far shore, skyline, mist, motes, lanterns        world/trees.js    topiary
//   world/camera.js    framing, pan/zoom/turn, the title film           world/post.js     bloom, miniature blur, grade
//   world/overlay.js   ghost, grid, rings, link lines                   world/entities.js models kept in step with the state
import { THREE, untangle } from './kit.js';
import { getMap } from '../sim/map.js';
import { createState } from '../sim/state.js';
import { statRow, STRUCTS } from '../data/structures.js';
import * as combat from '../sim/combat.js';
import * as props from './models/props.js';
import { makeStructure, prepare } from './models/structures.js';
import { makeEnemy, makeHero } from './models/enemies.js';
import { ghostMaterial } from './models/enemies/rig.js';
import { createFX } from './fx.js';
import { THEMES, themeLights } from './world/theme.js';
import { shoreField } from './world/glsl.js';
import { createSky, bakeEnvironment } from './world/sky.js';
import { createWater } from './world/water.js';
import { createGround, clearOut } from './world/ground.js';
import { createTrees } from './world/trees.js';
import { farShore, skyline, createMist, createMotes, createLanterns, createFireworks, greenHalo } from './world/backdrop.js';
import { createPost } from './world/post.js';
import { createCamera, createFilm } from './world/camera.js';
import { createOverlay } from './world/overlay.js';
import { createEntities } from './world/entities.js';

const { makeHQ, dress } = props;
/**
 * What each level spends. dpr and px both cap the resolution (px: total pixels, so a big window does not cost more than a small laptop can pay);
 * bloom is the divisor of its first pass; every: shadows are redrawn each nth frame.
 */
const LEVELS = {
  high: { dpr: 2, px: 4.4e6, samples: 4, bloom: 2, soft: true, shadow: 2048, every: 1, ppt: 60 },
  medium: { dpr: 1.4, px: 2.1e6, samples: 4, bloom: 2, soft: false, shadow: 1024, every: 2, ppt: 48 },
  low: { dpr: 1.15, px: 1.15e6, samples: 2, bloom: 4, soft: false, shadow: 0, every: 1, ppt: 36 },
  dire: { dpr: 0.8, px: 0.5e6, samples: 0, bloom: 4, soft: false, shadow: 0, every: 1, ppt: 36 },
};
const ORDER = ['high', 'medium', 'low', 'dire'], MAXL = 10;
/** Held in the hand: memory is shared with everybody else's telephone and the browser shuts greedy pages without a word. A tablet at `high` would otherwise want 250 MB for its targets alone. */
const HANDHELD = matchMedia('(pointer: coarse)').matches, POCKET = { px: 3e6, samples: 2 };
/** A first guess for `auto`, so that a modest machine need not stammer through the overture to prove it is modest. */
function guess(gl) {
  let name = ''; try { const x = gl.getExtension('WEBGL_debug_renderer_info'); name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { /* it would rather not say */ }
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)) return 'dire';
  if (/adreno.{0,8}\b[1-5]\d\d\b|adreno.{0,8}\b6[01]\d\b|mali-(t|4|g3|g5)|powervr|videocore|tegra/i.test(name)) return 'low';
  if ((HANDHELD && Math.min(screen.width, screen.height) < 900) || /intel.*\b(hd|uhd|gma)\b/i.test(name)) return 'medium';
  return 'high';
}
const MIRROR = { westegg: [26.1, 8.4, 1.55], plaza: [10.75, 9.0, 0.7], eastegg: [0.7, 13.1, 1.5] };       // where on the water the moon likes to be seen, and how wide
const smooth = k => k * k * (3 - 2 * k), clamp01 = k => (k < 0 ? 0 : k > 1 ? 1 : k);

export function createView(canvas, app) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: HANDHELD ? 'default' : 'high-performance', stencil: false, depth: false });      // only the finished picture is ever drawn on the page itself, and it has no depth
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;       // post.js does the developing
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = false;      // asking after errors makes the driver finish compiling there and then
  const maxTex = renderer.capabilities.maxTextureSize;

  const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x14285a, 40, 160); scene.environment = bakeEnvironment(renderer);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1), key = new THREE.DirectionalLight(0xffffff, 3), rim = new THREE.DirectionalLight(0xffffff, 1);
  key.castShadow = true; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.035; key.shadow.radius = 3; const sc = key.shadow.camera; sc.left = sc.bottom = -18; sc.right = sc.top = 18; sc.near = 5; sc.far = 90;
  scene.add(hemi, key, key.target, rim, rim.target);

  // Uniforms every world shader shares by reference; written once a frame.
  const C3 = () => ({ value: new THREE.Color() }), num = v => ({ value: v }), dir = () => ({ value: new THREE.Vector3(0, 0.3, -1).normalize() });
  const shared = {
    uTime: num(0), uDpr: num(1), uPx: num(800), uNight: num(0), uMoonPhase: num(0.5), uMoonCol: { value: new THREE.Color(0.92, 0.97, 1.12) }, uFull: num(1),
    uSkyMoonDir: dir(), uSkyMoonR: num(0.115), uWaterMoonDir: dir(), uWaterMoonR: num(0.05), uZen: C3(), uMid: C3(), uHor: C3(), uGlow: C3(), uGlowI: num(0.4), uStars: num(1), uCloud: C3(),
    uDeep: C3(), uShallow: C3(), uMist: C3(), uMistI: num(0.5), uFarMist: num(160), uGreen: { value: new THREE.Vector4(23, 34, 1, 1) },
    uLight: { value: Array.from({ length: MAXL }, () => new THREE.Vector4(0, -99, 0, 0)) }, uLightCol: { value: Array.from({ length: MAXL }, () => new THREE.Color()) },
  };
  const post = createPost(renderer, HANDHELD), sky = createSky(shared); scene.add(sky.group);

  // How much of the screen the board must not hide under. The HUD measures itself; before it exists (or if it will not say) use sensible margins.
  let insets = null;
  const getInsets = (w, h) => {
    if (insets) return insets;
    const d = w < 620 ? { t: 84, b: Math.min(190, h * 0.24), l: 6, r: 6 } : { t: 64, b: Math.min(118, h * 0.17), l: 14, r: 14 };
    try { const q = app.hud && app.hud.insets && app.hud.insets(); if (q && q.top > 20) { d.t = Math.min(h * 0.3, q.top + 6); if (q.bottom > 20) d.b = Math.min(h * 0.4, q.bottom + 6); d.l += q.left || 0; d.r += q.right || 0; } } catch { /* margins it is */ }
    return d;
  };
  const rig = createCamera(getInsets), camera = rig.cam;
  const overlay = createOverlay(shared, makeStructure); scene.add(overlay.group);
  const ents = createEntities(scene, getMap('westegg')); scene.onBeforeRender = (r, sc, cam) => ents.troupe.muster(cam, key.castShadow && r.shadowMap.needsUpdate);

  let W = 1, H = 1, dpr = 1, want = 'high', level = 'high', world = null, film = null, showcase = null, onTitle = false, dusk = 0, time = 0, frames = 0, hurt = 0, warp = 0, bliss = 0, gone = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)'); let calm = still.matches; still.addEventListener && still.addEventListener('change', e => { calm = e.matches; });
  let selected = null, rangeAt = 0, rangeId = null, rangeV = 0;

  // ───────────────────────── Building and striking the set ─────────────────────────
  const pal = {}; const NUMS = ['keyI', 'rimI', 'hemiI', 'env', 'exposure', 'glowI', 'stars', 'mistI', 'sat'], COLS = ['key', 'rim', 'hemiSky', 'hemiGround', 'fog', 'cloud', 'mist'];
  function palette(T) {
    const read = o => { const r = {}; for (const c of COLS) r[c] = new THREE.Color(o[c]); for (const n of NUMS) r[n] = o[n]; r.sky = o.sky.map(c => new THREE.Color(c)); r.water = o.water.map(c => new THREE.Color(c)); return r; };
    pal.day = read(T.day); pal.night = read(T.night);
  }
  /** Free everything a chapter owned. Materials from the kit and module-level caches stay. */
  function strike() {
    if (!world) return; const w = world; world = null;
    for (const g of w.groups) scene.remove(g);
    for (const g of [w.hq, w.dressing]) { const d = g.userData.dispose; if (d) { try { d(); } catch { /* gone is gone */ } } clearOut(g); }
    w.ground.dispose(); w.trees.dispose(); w.shore.dispose();
    for (const m of w.mats) m.dispose(); for (const g of w.loose) clearOut(g);
  }
  const attempt = (f, what) => { try { return f() || new THREE.Group(); } catch (e) { console.warn('view:', what, e); return new THREE.Group(); } };
  function build(chapter) {
    if (world && world.key === chapter) return world;
    strike(); const map = getMap(chapter), T = THEMES[map.theme] || THEMES.westegg; palette(T);
    const lights = themeLights(map).slice(0, MAXL);
    shared.uLight.value.forEach((v, i) => { const l = lights[i]; if (l) { v.set(l.x, l.y, l.z, l.i); shared.uLightCol.value[i].set(l.color); } else { v.set(0, -99, 0, 0); } });
    const shore = shoreField(map), ground = createGround(shared, map, T, shore, lights, Math.min(LEVELS[level].ppt, Math.floor(maxTex / 48))), trees = createTrees(shared, map, T, shore, (props.keepOut && props.keepOut(map)) || []);
    const w = (world = { key: chapter, map, T, shore, ground, trees, lights, groups: [ground.group, trees.group], mats: [], loose: [], ticks: [] });
    const put = (g, mats = []) => { scene.add(g); w.groups.push(g); w.loose.push(g); w.mats.push(...mats); };
    scene.add(ground.group, trees.group);
    if (HANDHELD) { const t = ground.decal.color, c = t.image; t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; }      // the painter's own copy is 17 MB, and nobody looks at it again: if the context is lost the ground is painted afresh
    if (shore.any) { const q = createWater(shared, lights, shore, map, T.sand); w.water = q; put(q.mesh, [q.mat]); }
    const far = farShore(shared, map, T); if (far) { put(far.group, far.mats); w.beacon = far.beacon; if (far.halo) { put(far.halo, [far.halo.material]); w.halo = far.halo; } }
    const line = skyline(shared, map); if (line) put(line.group, line.mats);
    const mist = createMist(shared, map); put(mist.mesh, [mist.mat]);
    const motes = createMotes(shared, map, T); put(motes.group, motes.mats);
    const lan = createLanterns(shared, map); if (lan) { put(lan.group); w.lanterns = lan; }
    if (w.water) w.water.mat.uniforms.uGreenZ.value = map.theme === 'eastegg' ? map.hq.y + (map.hq.h - 1) / 2 : w.beacon ? w.beacon.z : 7;
    w.hq = attempt(() => makeHQ(map.hq.model, map), 'HQ'); w.hq.position.set(map.hq.x + (map.hq.w - 1) / 2, 0, map.hq.y + (map.hq.h - 1) / 2);
    w.dressing = attempt(() => dress(map, map.theme), 'dressing'); scene.add(w.hq, w.dressing); w.groups.push(w.hq, w.dressing);
    w.hqH = Math.min(5, Math.max(1.5, new THREE.Box3().setFromObject(w.hq).max.y || 2));
    for (const g of w.groups) untangle(g); ents.setMap(map); overlay.load(map); renderer.shadowMap.needsUpdate = true;
    return w;
  }

  // ───────────────────────── Quality ─────────────────────────
  function applyLevel(l) {
    level = l; const q = LEVELS[l];
    key.castShadow = q.shadow > 0; if (q.shadow && key.shadow.mapSize.x !== q.shadow) { key.shadow.mapSize.set(q.shadow, q.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
    resize(true); renderer.shadowMap.needsUpdate = true; if (want === 'auto') note();
  }
  /** What `auto` has learned about this machine is kept with the profile for a week, so that the second evening starts where the first one settled. */
  const note = () => { const st = app.profile && app.profile.settings; if (st && !thrift) st.auto = { level, ceiling, at: Date.now() }; };
  /** Turning the shadows off changes every lit shader on the stage. Have the new ones compiled in the wings before anybody is asked to wear them. */
  let changing = 0, pending = null, thrift = false;
  function change(l) {
    changing++; pending = null; if ((LEVELS[l].shadow > 0) === key.castShadow || !world) { applyLevel(l); return; }
    const n = changing, set = world, was = key.castShadow; pending = l; key.castShadow = !was; const ready = compile(); key.castShadow = was;
    ready.then(() => { if (n !== changing) return; if (world !== set) { change(l); return; } pending = null; applyLevel(l); hush(); });      // the set was struck meanwhile: the new one has not been measured for it
  }
  /**
   * three's own compileAsync asks a material for its program for as long as it takes, and throws, unsettled for ever, if the material is disposed of in between
   * (leave a chapter while it is being dressed). Ours lets go of anything that has gone home, and gives up after eight seconds rather than never.
   */
  function compile() {
    let cast; try { cast = renderer.compile(scene, camera); } catch (e) { console.warn('view: compile', e); return Promise.resolve(); }
    const until = performance.now() + 8000;
    return new Promise(done => { const ask = () => { if (!renderer.getContext().isContextLost()) for (const m of cast) { const p = renderer.properties.get(m).currentProgram; if (!p || !p.program || p.isReady()) cast.delete(m); } else cast.clear(); if (cast.size && performance.now() < until) setTimeout(ask, 16); else done(); }; setTimeout(ask, 10); });
  }

  /**
   * auto. Frame gaps are judged a window at a time (a second or so, less when things are very bad), ignoring the worst tenth, which are hitches and not a verdict.
   * Two poor windows cost a level; one dreadful window is enough. We never go up again while anybody is watching: that waits for the dark between scenes, and is tried once.
   * `pace` is how often the browser calls us when we draw nothing at all. If it is slow by itself (battery saver, a 30 Hz panel) then slow is not our fault.
   * `due` is how often we have been asked to draw (main.js spares the battery): gaps are judged against that, as if it were a sixtieth. A picture asked for now and then proves nothing either way.
   * A telephone grows hot by degrees: going down is possible at any hour, and an old verdict (`start`) is forgotten once a level has proved easy, so that it cannot excuse a new strain.
   */
  const SIXTIETH = 1000 / 60, gaps = []; let span = 0, bad = 0, good = 0, futile = 0, start = null, pace = 16.7, idle = [], deaf = 0, rests = 0, ceiling = 0;
  const hush = (ms = 450) => { gaps.length = 0; span = 0; bad = 0; deaf = ms; rests = 3; };
  let dueWas = 0;
  function watch(ms, due) {
    if (curtain) { if (ms > 3 && ms < 120) idle.push(ms); return; }
    if (due !== dueWas) { dueWas = due; gaps.length = 0; span = 0; rests = Math.max(rests, 2); }
    if (want !== 'auto' || document.hidden || ms > 1500 || due > 40) { gaps.length = 0; span = 0; return; }
    if (deaf > 0 || rests > 0) { deaf -= ms; rests--; return; }                        // a moment to catch its breath after any change
    gaps.push(ms * SIXTIETH / due); span += ms; if (!(gaps.length >= 48 || (span > 1100 && gaps.length >= 6))) return;
    gaps.sort((a, b) => a - b); const n = Math.max(1, Math.ceil(gaps.length * 0.9)); let avg = 0; for (let i = 0; i < n; i++) avg += gaps[i]; avg /= n; gaps.length = 0; span = 0;
    if (avg < pace * 0.8) pace = Math.max(SIXTIETH, avg);
    if (avg < Math.max(21, pace * 1.3)) { if (due < 20) good++; if (start && avg < start.avg * 0.9) { start = null; futile = 0; } bad = 0; return; }
    good = 0; bad += avg > 45 ? 2 : 1; if (bad < 2) return; bad = 0;
    if (start && Math.abs(avg - start.avg) < start.avg * 0.07 && avg < 38) { if (++futile >= 2) { pace = avg; const back = start.level; start = null; futile = 0; change(back); return; } }      // two levels down and nothing to show for it: something else sets the tempo
    else { start = { level, avg }; futile = 0; }
    const i = ORDER.indexOf(level); if (i >= ORDER.length - 1) return; ceiling = i + 1; change(avg > 90 ? ORDER[Math.max(i + 1, 2)] : ORDER[i + 1]); hush();
  }
  /** Between scenes: if this level has been easy and the one above has never failed, try it. */
  function promote() { if (pending) { const l = pending; pending = null; changing++; applyLevel(l); hush(); return; } if (want !== 'auto') return; const i = ORDER.indexOf(level); if (i > ceiling && good >= 6 && level !== 'dire') { good = 0; applyLevel(ORDER[i - 1]); } hush(); }

  /**
   * One of everybody stands in the wings (unseen, forty feet under the stage) while the shaders are compiled, in parallel where the driver can.
   * The curtain stays down meanwhile: the page remains lively, and nothing is compiled for the first time mid-battle.
   */
  let warm = null, warmed = false, curtain = null;
  function rehearse() {
    if (!warmed) {
      warmed = true; warm = { left: 3, cast: [], ghost: null };
      const stand = (g, i) => { g.position.set(i, -40, 0); g.updateMatrixWorld(true); return g; };
      try { for (const k of ['still', 'moonbeam', 'champagne']) warm.cast.push(stand(makeStructure(k, 1, null), warm.cast.length)); warm.cast.push(stand(makeEnemy('crasher'), 4), stand(makeHero(), 5)); for (const g of warm.cast) ents.troupe.adopt(g); const d = (warm.ghost = stand(makeEnemy('drowned'), 6)); d.traverse(o => { if (o.isMesh) o.material = ghostMaterial(); }); scene.add(d); } catch (e) { console.warn('view: rehearsal', e); }
    }
    const c = (curtain = { at: performance.now(), drawn: false }), up = () => { if (curtain === c) { curtain = null; if (idle.length >= 8) { idle.sort((a, b) => a - b); const p = idle[idle.length >> 2]; pace = p > 29 ? Math.min(40, p) : Math.min(16.7, p); } idle = []; lastNow = 0; hush(2600); } };      // the wardrobe and the portraits are still being finished in the first seconds: no verdicts yet
    c.up = up; compile().then(up);
  }
  function dismiss() {
    if (!warm || --warm.left > 0) return; const all = warm.ghost ? [...warm.cast, warm.ghost] : warm.cast; warm = null;
    for (const g of all) { ents.troupe.dismiss(g); scene.remove(g); const d = g.userData.dispose; if (d) try { d(); } catch { /* fine */ } }
  }

  /** In idle moments, cut the patterns for everything this chapter can build, so that no first purchase and no upgrade costs a frame. */
  let sewing = 0;
  function tailor(chapter) {
    const me = ++sewing, jobs = []; const keys = Object.keys(STRUCTS); for (const [l, b] of [[1, null], [2, null], [3, 'a'], [3, 'b']]) for (const k of keys) if (STRUCTS[k].lv && (!b || STRUCTS[k].kind === 'tower' || b === 'a')) jobs.push([k, l, b]);
    const idly = globalThis.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 2500 }) : f => setTimeout(f, 120); void chapter;
    const next = () => { if (me !== sewing || !jobs.length) return; const j = jobs.shift(); try { prepare(...j); } catch { /* it will complain when it is wanted */ } idly(next); }; idly(next);
  }

  let fresh = false;      // the canvas has been wiped, and wants drawing on at the next opportunity
  function resize(force) {
    const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(r.width || window.innerWidth)), h = Math.max(1, Math.round(r.height || window.innerHeight));
    if (!force && w === W && h === H) return; W = w; H = h; const q = LEVELS[level], real = window.devicePixelRatio || 1;
    const cap = Math.min(2, w * h < 4.5e5 && real > 2 ? q.dpr * 1.35 : q.dpr);      // a small dense screen is held close and has few pixels to paint
    dpr = Math.min(cap < 1 ? cap : Math.min(cap, Math.max(1, real)), Math.sqrt((HANDHELD ? Math.min(q.px, POCKET.px) : q.px) / (w * h))); if (dpr > 0.97 && dpr < 1.03) dpr = 1;
    post.config({ bloom: q.bloom, soft: q.soft, samples: dpr >= 1.7 || HANDHELD ? Math.min(POCKET.samples, q.samples) : q.samples });         // where pixels are that small, two samples look like four
    const cw = Math.floor(w * dpr), ch = Math.floor(h * dpr); if (canvas.width !== cw || canvas.height !== ch) { renderer.setPixelRatio(1); renderer.setSize(cw, ch, false); fresh = true; }      /* setting a canvas to the size it has wipes it all the same */ post.size(w * dpr, h * dpr); rig.size(w, h);
    shared.uDpr.value = dpr; shared.uPx.value = h * dpr / (2 * Math.tan(rig.cam.fov * Math.PI / 360));
  }

  // ───────────────────────── Light ─────────────────────────
  const mixC = (out, a, b, k) => out.copy(a).lerp(b, k), mixN = (a, b, k) => a + (b - a) * k, DAYKEY = new THREE.Vector3(-0.78, 0.60, 0.34).normalize(), NIGHTKEY = new THREE.Vector3(-0.46, 0.80, 0.34).normalize(), Y = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function light(s, real, shot) {
    const goal = !s ? 1 : s.phase === 'night' || s.phase === 'lost' ? 1 : 0; dusk += Math.max(-real / 2.6, Math.min(real / 2.6, goal - dusk)); const k = smooth(clamp01(dusk)), a = pal.day, b = pal.night, map = world.map;
    const moon = s ? s.moon : 4, full = (1 - Math.cos(moon / 8 * Math.PI * 2)) / 2; shared.uMoonPhase.value = moon / 8; shared.uFull.value = mixN(0.4, 0.35 + 0.65 * full, k); shared.uNight.value = k;
    mixC(key.color, a.key, b.key, k); key.intensity = mixN(a.keyI, b.keyI * (0.82 + 0.26 * full), k); mixC(rim.color, a.rim, b.rim, k); rim.intensity = mixN(a.rimI, b.rimI, k);
    mixC(hemi.color, a.hemiSky, b.hemiSky, k); mixC(hemi.groundColor, a.hemiGround, b.hemiGround, k); hemi.intensity = mixN(a.hemiI, b.hemiI, k); scene.environmentIntensity = mixN(a.env, b.env, k);
    mixC(scene.fog.color, a.fog, b.fog, k); for (const [u, i] of SKYU) mixC(shared[u].value, a.sky[i], b.sky[i], k); mixC(shared.uDeep.value, a.water[0], b.water[0], k); mixC(shared.uShallow.value, a.water[1], b.water[1], k);
    mixC(shared.uCloud.value, a.cloud, b.cloud, k); mixC(shared.uMist.value, a.mist, b.mist, k); shared.uGlowI.value = mixN(a.glowI, b.glowI, k); shared.uStars.value = mixN(a.stars, b.stars, k); shared.uMistI.value = mixN(a.mistI, b.mistI, k) * (shot ? 0.6 : 1); if (shot) shared.uMoonCol.value.setRGB(1.12, 1.0, 0.80); else shared.uMoonCol.value.setRGB(0.95, 0.97, 1.06);
    // the lamp turns with the board, so a tall screen is lit from the same side as a wide one
    const yaw = shot ? 0 : rig.home.yaw, cx = (map.w - 1) / 2, cz = (map.h - 1) / 2; tmp.copy(DAYKEY).lerp(NIGHTKEY, k).normalize();
    if (shot) tmp.set(shot.moon[0] * 0.8, 0.55, shot.moon[2] * 0.8 + 0.2).normalize(); else tmp.applyAxisAngle(Y, yaw);
    key.target.position.set(cx, 0, cz); key.position.set(cx, 0, cz).addScaledVector(tmp, 45); rim.target.position.set(cx, 0, cz); tmp.set(0.35, 0.42, -0.9).applyAxisAngle(Y, yaw); rim.position.set(cx, 0, cz).addScaledVector(tmp, 30);
    // the green light breathes: slow in, slower out. If the Dream is lost it goes out
    const lost = s && s.phase === 'lost'; gone += ((lost ? 1 : 0) - gone) * (1 - Math.exp(-real * 1.2)); const pulse = (0.62 + 0.38 * Math.pow(0.5 + 0.5 * Math.sin(time * 1.15), 1.6)) * (1 - gone);
    const g = shared.uGreen.value; if (map.theme === 'eastegg') g.set(9, 2, pulse * 1.1, pulse); else if (shot) g.set(6, 46, pulse * 1.3, pulse); else g.set(22.5, 36, pulse * mixN(0.8, 1.5, k), pulse);
    const U = post.U; U.exposure.value = mixN(a.exposure, b.exposure, k); U.sat.value = mixN(a.sat, b.sat, k) * (1 - 0.62 * gone); U.vig.value = shot ? 1.1 : 0.9 + gone * 0.8;
  }
  const SKYU = [['uZen', 0], ['uMid', 1], ['uHor', 2], ['uGlow', 3]];

  /** Where the moon hangs. In play it is placed so that its reflection falls on a chosen stretch of water, tonight's phase and all. */
  function hangMoon(shot, dist) {
    if (shot) { shared.uSkyMoonDir.value.set(...shot.moon).normalize(); shared.uSkyMoonR.value = shot.moonR; shared.uWaterMoonDir.value.copy(shared.uSkyMoonDir.value); shared.uWaterMoonR.value = shot.moonR; return; }
    const yaw = rig.home.yaw; shared.uSkyMoonDir.value.set(0.28, 0.27, -1).applyAxisAngle(Y, yaw).normalize(); shared.uSkyMoonR.value = 0.12;
    const m = MIRROR[world.map.theme]; if (!m) { shared.uWaterMoonDir.value.copy(shared.uSkyMoonDir.value); return; }
    tmp.set(m[0], -0.14, m[1]).sub(camera.position); const d = tmp.length(); tmp.normalize(); tmp.y = Math.abs(tmp.y); shared.uWaterMoonDir.value.copy(tmp); shared.uWaterMoonR.value = m[2] / d;
  }

  const rangeOf = st => {   // resolved range (perks, modifiers), refreshed four times a second
    if (st.id !== rangeId || time - rangeAt > 0.25 || time < rangeAt) { rangeId = st.id; rangeAt = time; const row = statRow(st) || {}; rangeV = row.range || 0; try { const q = combat.towerStats && combat.towerStats(app.s, st); if (q && Number.isFinite(q.range)) rangeV = q.range; } catch { /* the printed figure will do */ } }
    return rangeV;
  };

  // ───────────────────────── Public ─────────────────────────
  const view = {
    load(s) {
      const same = world && world.key === s.chapter && !onTitle; ents.clear(); if (fx) fx.clear(); build(s.chapter); onTitle = false; if (world.fireworks) world.fireworks.mesh.visible = false;
      dusk = s.phase === 'night' ? 1 : 0; gone = 0; hurt = warp = bliss = 0; post.U.fade.value = same ? 0 : 1; overlay.ghost(null); overlay.aim(null); view.select(null);
      rig.play(world.map, same || calm ? 0 : 4.2); promote(); resize(true); if (!same) rehearse(); tailor(s.chapter);
    },
    title() {
      ents.clear(); if (fx) fx.clear(); build('westegg'); onTitle = true; showcase = createState({ chapter: 'westegg' }); showcase.party = 3; showcase.phase = 'night'; showcase.moon = 4; showcase.hero = null; showcase.structs = showcase.structs.slice(0, 1);
      if (!world.fireworks) { const f = (world.fireworks = createFireworks(shared)); scene.add(f.mesh); world.groups.push(f.mesh); world.loose.push(f.mesh); world.mats.push(...f.mats); } world.fireworks.mesh.visible = true;
      film = createFilm(camera, world.map, world.beacon); rig.film(); dusk = 1; gone = 0; overlay.ghost(null); overlay.aim(null); view.select(null); post.U.fade.value = 1; promote(); rehearse(); tailor('westegg');
    },
    /** dt: game-paced seconds (0 when paused). real: wall-clock seconds, for water, sky and camera. due: ms between the frames we are asked for, when that is not a sixtieth. */
    frame(dt, alpha = 1, real, due = SIXTIETH) {
      real = real === undefined ? dt : real; const t0 = performance.now(); frames++; watch(lastNow ? t0 - lastNow : 16, due); lastNow = t0;
      if (!world || lost) return;
      if (curtain) {       // house lights down, orchestra tuning
        if (!curtain.drawn) { curtain.drawn = true; renderer.setRenderTarget(null); renderer.setClearColor(0x040b18, 1); renderer.clear(); renderer.setClearColor(0, 1); }
        if (t0 - curtain.at < 6000) return; curtain.up();
      }
      real = Math.min(0.1, Math.max(0, real)); dt = Math.min(0.1, Math.max(0, dt)); time += real; shared.uTime.value = time;
      if (frames % 30 === 0) resize();
      const s = onTitle ? null : app.s; if (!s && !onTitle) return; const st = app.profile && app.profile.settings; rig.shaking = !calm && (!st || st.shake !== false);
      let shot = null; const U = post.U;
      if (onTitle) { const q = film.step(real); shot = q.shot; U.fade.value = Math.max(q.fade, U.fade.value - real * 0.7); if (world.fireworks) world.fireworks.update(real, world.map.hq.x + 5, world.map.hq.y - 4, 16, 8.5); }
      else { rig.update(dt, real); drift = stood.distanceToSquared(camera.position); stood.copy(camera.position); U.fade.value = Math.max(0, U.fade.value - real * 1.3); }
      const dist = onTitle ? 30 : rig.dist, near = onTitle ? 26 : dist * 1.12, far = onTitle ? 230 : dist * 1.12 + 78; scene.fog.near = near; scene.fog.far = far; shared.uFarMist.value = onTitle ? 150 : dist * 2.6 + 30;
      shared.uPx.value = H * dpr / (2 * Math.tan(camera.fov * Math.PI / 360)); light(s, real, shot); hangMoon(shot, dist);
      const w = world, face = s || showcase;
      if (w.lanterns) w.lanterns.update(time);
      for (const g of [w.hq, w.dressing]) { const f = g.userData.anim; if (f) { try { f(real, time, face); } catch (e) { if (!w.sulk) { w.sulk = true; console.warn('view: set anim', e); } } } }
      if (s) {
        ents.sync(s, dt, alpha, time); w.ground.occupy(s);
        const tool = app.ui && app.ui.tool; overlay.update(real, s, tool && tool.build ? tool.build : null, rangeOf);
        if (fx) { fx.sync(s, alpha, dt); fx.update(dt, s); }
      } else { overlay.update(real, null, null, rangeOf); if (fx) fx.update(real, showcase); }
      hurt = Math.max(0, hurt - real * 1.4); warp = Math.max(0, warp - real * 1.15); bliss = Math.max(0, bliss - real * 0.9);
      U.hurt.value = hurt * hurt * (calm ? 0.35 : 1); U.warp.value = calm ? 0 : smooth(warp); U.bliss.value = bliss * bliss * (calm ? 0.4 : 1); U.bloom.value = onTitle ? 0.34 : 0.27; U.soft.value = onTitle ? 0.25 : rig.introing ? 0.5 : 0.85; U.band.value.set(onTitle ? 0.1 : 0.17, onTitle ? 0.08 : 0.2);
      const q = LEVELS[level], lull = s && s.phase === 'day' && !rig.introing ? 3 : 1; if (q.shadow && frames % Math.max(q.every, lull) === 0) renderer.shadowMap.needsUpdate = true;      // by day only Mr. Gatsby moves
      fresh = false; renderer.info.reset(); post.render(scene, camera, time); if (warm) dismiss();
    },
    handle(e) {
      if (e.e === 'death') ents.slay(e.id); else if (e.e === 'rewind') { ents.rewound(); warp = 1; } else if (e.e === 'leak') { hurt = Math.min(1, hurt + 0.45 + 0.12 * (e.n || 1)); rig.shake(0.22 + 0.06 * Math.min(6, e.n || 1)); }
      else if (e.e === 'boss') { rig.shake(0.75); hurt = Math.max(hurt, 0.6); } else if (e.e === 'dawn' || e.e === 'won') bliss = 1; else if (e.e === 'herodown') hurt = Math.max(hurt, 0.6); else if (e.e === 'ability' && e.key === 'light') bliss = Math.max(bliss, 0.7);
      if (fx) fx.handle(e, app.s);
    },
    pick(clientX, clientY) {
      if (!world || onTitle) return null; const r = canvas.getBoundingClientRect(), p = rig.ground(clientX - r.left, clientY - r.top, tmp); if (!p) return null;
      const s = app.s, x = p.x, y = p.z, tile = { x: Math.round(x), y: Math.round(y) }, ray = rig.ray.ray; let struct = null, enemy = null, best = 1e9;
      if (s) {
        for (const st of s.structs) {   // the solid thing under the pointer, not merely the ground behind it
          const hq = st.kind === 'hq', g = hq ? null : ents.struct(st.id), h = hq ? world.hqH * 0.7 : ((g && g.userData.height) || 1.2) * 0.92, a = (st.size || st.w) / 2 - 0.1, b = (st.size || st.h) / 2 - 0.1;
          box.min.set(st.cx - a, 0, st.cy - b); box.max.set(st.cx + a, h, st.cy + b); if (ray.intersectBox(box, tmp2)) { const d = tmp2.distanceToSquared(ray.origin); if (d < best) { best = d; struct = st.id; } }
        }
        let near = 0.42; for (const [id, f] of ents.foes) { tmp2.set(f.x, (f.g.userData.height || 0.9) * 0.55 + (f.g.userData.fly || 0), f.y); const d = ray.distanceToPoint(tmp2); if (d < near) { near = d; enemy = id; } }
      }
      return { x, y, tile, struct, enemy };
    },
    ghost(g) { overlay.ghost(g); }, select(id) { selected = id === undefined ? null : id; overlay.select(selected); }, aim(a) { overlay.aim(a); },
    project(x, y, h = 0) { const o = rig.project(x, y, h, {}), r = canvas.getBoundingClientRect(); o.x += r.left; o.y += r.top; return o; },
    cam: { pan: rig.pan, zoom: rig.zoom, rotate: rig.rotate, focus: rig.focus, reset: rig.reset, settle: rig.settle, move: rig.move, hold: rig.hold, lean: rig.lean, leave: rig.leave, stay: rig.stay, get tile() { return rig.tile; }, get closeness() { return rig.closeness; } },
    resize() { resize(true); },
    /** Has anything on the lawn just now that would be the worse for being drawn at half the rate? */
    get restless() { const h = app.s && app.s.hero; return fresh || rig.introing || drift > 1e-4 || post.U.fade.value > 0 || !!(h && h.moving); },
    get lost() { return lost; }, get fresh() { return fresh; },
    quality(q) { want = LEVELS[q] || q === 'auto' ? q : 'auto'; start = null; good = futile = ceiling = 0; hush(); changing++; pending = null; thrift = !!(app.profile && app.profile.settings && app.profile.settings.battery);
      const spare = l => { if (!thrift) return l; const i = Math.max(ORDER.indexOf(l), Math.min(ORDER.indexOf(l) + 1, 2)); ceiling = Math.max(ceiling, i); return ORDER[i]; };      // saving the battery: one level plainer than you asked for, though never dire on that account
      if (want !== 'auto') { applyLevel(spare(want)); return; } const st = app.profile && app.profile.settings, m = st && st.auto, known = m && LEVELS[m.level] && Date.now() - m.at < 6048e5; if (known) ceiling = m.ceiling | 0; applyLevel(spare(known ? m.level : guess(renderer.getContext()))); },
    shake(n) { rig.shake(n); },
    // ── extras, for neighbours
    /** Tell the camera how much of the screen the HUD covers: {t,r,b,l} in css px. */
    insets(o, turn) { insets = o; rig.refit(!turn); },
    get greenLight() { return world && (world.beacon || (world.map.theme === 'eastegg' ? { x: world.map.hq.x + 1, y: 2.4, z: world.map.hq.y + 1 } : null)); },
    structObject: ents.struct, enemyObject: ents.enemy, heroObject: ents.hero, hqObject: () => (world ? world.hq : null),
    get film() { return film; }, get troupe() { return ents.troupe; }, get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; }, get level() { return level; }, get curtain() { return !!curtain; }, get dist() { return rig.dist; }, get calm() { return calm; },
    get stats() { const i = renderer.info; return { level, dpr, calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; },
  };
  let lastNow = 0, lost = false, drift = 0; const box = new THREE.Box3(), stood = new THREE.Vector3();
  let fx = null; try { fx = createFX(scene, view); } catch (e) { console.warn('view: fx', e); }

  // A telephone may take the stage away while it is in a pocket, and give back an empty one. Nothing is drawn (and main.js runs no clock) until it does.
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; const k = world && world.key; if (!k) return; strike(); scene.environment = bakeEnvironment(renderer); applyLevel(level); if (onTitle) view.title(); else { build(k); rehearse(); } hush(2600); });
  applyLevel('high');
  return view;
}
