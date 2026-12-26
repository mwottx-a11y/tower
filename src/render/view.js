// The view: one renderer, one scene, one little stage by moonlight. See docs/CONTRACT.md section 6.
//
//   world/theme.js     palettes per chapter, blue hour and night        world/ground.js   terrain, road decal, ash heaps, pools, pier
//   world/sky.js       dome, moon, stars, environment map               world/water.js    the Sound
//   world/backdrop.js  far shore, skyline, mist, motes, lanterns        world/trees.js    topiary
//   world/camera.js    framing, pan/zoom/turn, the title film           world/post.js     bloom, miniature blur, grade
//   world/overlay.js   ghost, grid, rings, link lines                   world/entities.js models kept in step with the state
import { THREE } from './kit.js';
import { getMap } from '../sim/map.js';
import { createState } from '../sim/state.js';
import { statRow } from '../data/structures.js';
import * as combat from '../sim/combat.js';
import * as props from './models/props.js';
import { makeStructure } from './models/structures.js';
import { makeEnemy, makeHero } from './models/enemies.js';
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
const LEVELS = {
  high: { dpr: 2, samples: 4, bloom: true, soft: true, shadow: 2048, every: 1, ppt: 60 },
  medium: { dpr: 1.35, samples: 4, bloom: true, soft: false, shadow: 1024, every: 2, ppt: 48 },
  low: { dpr: 1, samples: 2, bloom: false, soft: false, shadow: 0, every: 1, ppt: 36 },
  dire: { dpr: 0.75, samples: 0, bloom: false, soft: false, shadow: 0, every: 1, ppt: 36 },
};
const ORDER = ['high', 'medium', 'low', 'dire'], MAXL = 10;
const MIRROR = { westegg: [26.1, 8.4, 1.55], plaza: [10.75, 9.0, 0.7], eastegg: [0.7, 13.1, 1.5] };       // where on the water the moon likes to be seen, and how wide
const smooth = k => k * k * (3 - 2 * k), clamp01 = k => (k < 0 ? 0 : k > 1 ? 1 : k);

export function createView(canvas, app) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;       // post.js does the developing
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.info.autoReset = false;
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
  const post = createPost(renderer), sky = createSky(shared); scene.add(sky.group);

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
  const ents = createEntities(scene, getMap('westegg'));

  let W = 1, H = 1, dpr = 1, want = 'auto', level = 'high', world = null, film = null, showcase = null, onTitle = false, dusk = 0, time = 0, frames = 0, hurt = 0, warp = 0, bliss = 0, gone = 0;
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
    ents.setMap(map); overlay.load(map); renderer.shadowMap.needsUpdate = true;
    return w;
  }

  // ───────────────────────── Quality ─────────────────────────
  function applyLevel(l) {
    level = l; const q = LEVELS[l]; dpr = Math.min(q.dpr, Math.max(q.dpr < 1 ? q.dpr : 1, window.devicePixelRatio || 1)); if (q.dpr < 1) dpr = q.dpr;
    key.castShadow = q.shadow > 0; if (q.shadow && key.shadow.mapSize.x !== q.shadow) { key.shadow.mapSize.set(q.shadow, q.shadow); if (key.shadow.map) { key.shadow.map.dispose(); key.shadow.map = null; } }
    post.config({ bloom: q.bloom, soft: q.soft, samples: q.samples }); resize(true); renderer.shadowMap.needsUpdate = true;
  }
  let slow = 0, seen = 0, sum = 0, before = null, capped = false;
  /**
   * auto: a second or so of poor frames costs us a level. We do not creep back up; flicker between looks is worse than either.
   * One exception: if dropping a level bought nothing, the browser is pacing us (battery saver runs at 30), so we put the good lamps back and stop looking.
   */
  function watch(ms) {
    if (want !== 'auto' || capped || document.hidden || ms > 900) { sum = seen = 0; return; }
    sum += ms; if (++seen < (sum > 1500 ? 6 : 45)) return; const avg = sum / seen; sum = seen = 0; if (frames < 40) return;
    slow = avg > 24 ? slow + (avg > 70 ? 3 : 1) : Math.max(0, slow - 1); if (slow < 3) return; slow = 0;
    if (before && avg < 38 && avg > before.avg * 0.93) { capped = true; applyLevel(before.level); return; }
    const i = ORDER.indexOf(level); if (i < ORDER.length - 1) { if (!before || avg < before.avg * 0.93) before = { level, avg }; applyLevel(avg > 90 ? ORDER[Math.max(i + 1, 2)] : ORDER[i + 1]); }
  }

  /** The first dark frame of the evening is spent on stage with one of everybody, so that no shader is compiled mid-battle. */
  let warm = null, warmed = false;
  function rehearse() {
    if (warmed) return; warmed = true; warm = new THREE.Group(); warm.position.set(13, 0, 9); let i = 0;
    for (const f of [() => makeStructure('still', 1, null), () => makeStructure('moonbeam', 1, null), () => makeEnemy('crasher'), () => makeEnemy('drowned'), () => makeHero()]) try { const g = f(); g.position.x = i++; warm.add(g); } catch { /* understudies are optional */ }
    warm.userData.left = 2; scene.add(warm);
  }
  function dismiss() { if (!warm || --warm.userData.left > 0) return; for (const g of warm.children) { const d = g.userData.dispose; if (d) try { d(); } catch { /* fine */ } } scene.remove(warm); warm = null; }

  function resize(force) {
    const r = canvas.getBoundingClientRect(), w = Math.max(1, Math.round(r.width || window.innerWidth)), h = Math.max(1, Math.round(r.height || window.innerHeight));
    if (!force && w === W && h === H) return; W = w; H = h;
    renderer.setPixelRatio(1); renderer.setSize(Math.floor(w * dpr), Math.floor(h * dpr), false); post.size(w * dpr, h * dpr); rig.size(w, h);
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
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; rig.play(world.map, same || calm ? 0 : 4.2); resize(true); sum = seen = slow = 0; rehearse();
    },
    title() {
      ents.clear(); if (fx) fx.clear(); build('westegg'); onTitle = true; showcase = createState({ chapter: 'westegg' }); showcase.party = 3; showcase.phase = 'night'; showcase.moon = 4; showcase.hero = null; showcase.structs = showcase.structs.slice(0, 1);
      if (!world.fireworks) { const f = (world.fireworks = createFireworks(shared)); scene.add(f.mesh); world.groups.push(f.mesh); world.loose.push(f.mesh); world.mats.push(...f.mats); } world.fireworks.mesh.visible = true;
      film = createFilm(camera, world.map, world.beacon); rig.film(); dusk = 1; gone = 0; overlay.ghost(null); overlay.aim(null); view.select(null); post.U.fade.value = 1; sum = seen = slow = 0; rehearse();
    },
    /** dt: game-paced seconds (0 when paused). real: wall-clock seconds, for water, sky and camera. */
    frame(dt, alpha = 1, real) {
      real = real === undefined ? dt : real; const t0 = performance.now(); frames++; watch(lastNow ? t0 - lastNow : 16); lastNow = t0;
      if (!world) return; real = Math.min(0.1, Math.max(0, real)); dt = Math.min(0.1, Math.max(0, dt)); time += real; shared.uTime.value = time;
      if (frames % 30 === 0) resize();
      const s = onTitle ? null : app.s; if (!s && !onTitle) return; const st = app.profile && app.profile.settings; rig.shaking = !st || st.shake !== false;
      let shot = null; const U = post.U;
      if (onTitle) { const q = film.step(real); shot = q.shot; U.fade.value = Math.max(q.fade, U.fade.value - real * 0.7); if (world.fireworks) world.fireworks.update(real, world.map.hq.x + 5, world.map.hq.y - 4, 16, 8.5); }
      else { rig.update(dt, real); U.fade.value = Math.max(0, U.fade.value - real * 1.3); }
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
      U.hurt.value = hurt * hurt; U.warp.value = smooth(warp); U.bliss.value = bliss * bliss; U.bloom.value = onTitle ? 0.34 : 0.27; U.soft.value = onTitle ? 0.25 : rig.introing ? 0.5 : 0.85; U.band.value.set(onTitle ? 0.1 : 0.17, onTitle ? 0.08 : 0.2);
      const q = LEVELS[level]; if (q.shadow && frames % q.every === 0) renderer.shadowMap.needsUpdate = true;
      renderer.info.reset(); post.render(scene, camera, time); if (warm) dismiss();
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
    cam: { pan: rig.pan, zoom: rig.zoom, rotate: rig.rotate, focus: rig.focus, reset: rig.reset, settle: rig.settle },
    resize() { resize(true); },
    quality(q) { want = LEVELS[q] || q === 'auto' ? q : 'auto'; slow = seen = sum = 0; before = null; capped = false; applyLevel(want === 'auto' ? 'high' : want); },
    shake(n) { rig.shake(n); },
    // ── extras, for neighbours
    /** Tell the camera how much of the screen the HUD covers: {t,r,b,l} in css px. */
    insets(o) { insets = o; rig.refit(); },
    get greenLight() { return world && (world.beacon || (world.map.theme === 'eastegg' ? { x: world.map.hq.x + 1, y: 2.4, z: world.map.hq.y + 1 } : null)); },
    structObject: ents.struct, enemyObject: ents.enemy, heroObject: ents.hero, hqObject: () => (world ? world.hq : null),
    get film() { return film; }, get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; }, get level() { return level; }, get dist() { return rig.dist; },
    get stats() { const i = renderer.info; return { level, dpr, calls: i.render.calls, tris: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; },
  };
  let lastNow = 0; const box = new THREE.Box3();
  let fx = null; try { fx = createFX(scene, view); } catch (e) { console.warn('view: fx', e); }

  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => { const k = world && world.key; if (!k) return; strike(); scene.environment = bakeEnvironment(renderer); applyLevel(level); if (onTitle) view.title(); else { build(k); } });
  applyLevel('high');
  return view;
}
