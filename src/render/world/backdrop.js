// Everything too far away to touch: the opposite shore with its lit houses and one green light, the city skyline, mist, motes, rain, lanterns, and (on the title) fireworks.
import { THREE, Builder, C, seeded } from '../kit.js';
import { noiseTextures } from './glsl.js';
import { instanced, setInst } from './ground.js';
import { WATER_Y } from './water.js';
import { lanterns } from './theme.js';

// ───────────────────────── The far shore ─────────────────────────
/** A fashionable house, seen from too far off to be fashionable to. Built facing +z. */
function estate(b, x, z, ry, w, floors, R) {
  const ca = Math.cos(ry), sa = Math.sin(ry), at = (lx, lz) => ({ x: x + lx * ca + lz * sa, z: z - lx * sa + lz * ca, ry });
  const wall = 0x4c5688, roof = 0x232c5c, h = 0.95;
  const block = (lx, ww, d, n, base) => {
    b.box('paint', ww, n * h, d, wall, { ...at(lx, 0), y: base + n * h / 2, top: 0x8a92bc }); b.box('paint', ww + 0.16, 0.12, d + 0.16, C.ivory, { ...at(lx, 0), y: base + n * h });
    b.cyl('paint', ww * 0.18, ww * 0.62, 0.8, roof, { ...at(lx, 0), y: base + n * h + 0.45, seg: 4, ry: ry + Math.PI / 4, sz: 0.8 });
    for (let f = 0; f < n; f++) for (let i = 0, k = Math.max(2, Math.round(ww / 0.62)); i < k; i++) if (R() > 0.22) b.box('glow', 0.2, 0.46, 0.04, R() > 0.85 ? C.moon : C.lamp, { ...at(lx + (i + 0.5) / k * ww - ww / 2, d / 2 + 0.02), y: base + f * h + 0.5, boost: 1.5 + R() * 1.4 });
  };
  block(0, w, 2.2, floors, 0.4); block(-w * 0.78, w * 0.6, 1.8, floors - 1, 0.4); block(w * 0.78, w * 0.6, 1.8, floors - 1, 0.4);
  for (let i = -2; i <= 2; i++) b.cyl('paint', 0.09, 0.11, floors * h, C.ivory, { ...at(i * w * 0.13, 1.35), y: 0.4 + floors * h / 2, seg: 6 });
  b.extrude('paint', [[-w * 0.33, 0], [w * 0.33, 0], [0, 0.7]], 0.5, C.ivory, { ...at(0, 1.3), y: 0.4 + floors * h });
}

/**
 * The opposite shore. side = +1 lies to the east (seen from West Egg: East Egg, with the green light), -1 to the west (seen from East Egg: Gatsby's house, every window lit).
 * The shore is built round x = 0 facing its own +z, then turned to face the bay.
 */
export function farShore(shared, map, T) {
  const side = map.theme === 'westegg' ? 1 : map.theme === 'eastegg' ? -1 : 0; if (!side) return null;
  const g = new THREE.Group(), b = new Builder(), R = seeded(11), N = 96;
  // the land: a long low profile, higher behind
  const P = [], I = [], K = [], c1 = new THREE.Color(0x16384a), c2 = new THREE.Color(T.sand).multiplyScalar(0.55), rows = [[2.6, -0.5], [1.2, 0.12], [0, 0.4], [-6, 0.7], [-16, 2.6], [-40, 5]];
  for (let i = 0; i <= N; i++) { const x = (i / N - 0.5) * 210, wob = Math.sin(x * 0.09) * 2.2 + Math.sin(x * 0.23 + 1) * 1; rows.forEach(([z, y], r) => { P.push(x, y * (r > 3 ? 0.6 + 0.5 * Math.sin(x * 0.05 + r) + 0.3 : 1), z + wob * (r < 4 ? 1 : 0.4)); const c = r < 2 ? c2 : c1; K.push(c.r, c.g, c.b); if (i < N && r < rows.length - 1) { const a = i * rows.length + r; I.push(a, a + rows.length, a + 1, a + 1, a + rows.length, a + rows.length + 1); } }); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); lg.setIndex(I); lg.computeVertexNormals();
  const lm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }); g.add(new THREE.Mesh(lg, lm));
  const wob = x => Math.sin(x * 0.09) * 2.2 + Math.sin(x * 0.23 + 1) * 1;
  for (const [x, w, f] of side > 0 ? [[-62, 3.4, 2], [-46, 4.2, 3], [-29, 3.2, 2], [-14, 5.2, 3], [6.5, 6.4, 3], [24, 3.6, 2], [38, 5, 3], [55, 3.6, 2], [70, 4.4, 3]] : [[-52, 2.6, 2], [-34, 3, 2], [-16, 2.4, 1], [4, 8, 4], [26, 2.6, 2], [44, 3.2, 2], [62, 2.4, 1]]) estate(b, x, wob(x) - 5.4, (R() - 0.5) * 0.3, w, f, R);
  // shore lamps, a few of the coloured kind
  for (let i = 0; i < 34; i++) { const x = (i - 17) * 5.4 + R() * 2; b.ball('glow', 0.1, R() > 0.75 ? [C.coral, C.lavender, C.shine][(R() * 3) | 0] : C.lamp, { x, y: 1.1, z: wob(x) - 0.6, seg: 6, boost: 2 }); }
  const trees = new Builder(); trees.cone('paint', 0.8, 3.4, 0x0f2f3c, { y: 1.7, seg: 6, top: 0x24525a }); const tl = instanced(trees, 130, { cast: false });
  for (let i = 0; i < 130; i++) { const x = (R() - 0.5) * 190; setInst(tl, i, x, 0.5, wob(x) - 3 - R() * 12, 0, 0.6 + R() * 0.8, 0.5 + R() * 0.8); } g.add(...tl);
  let beacon = null;
  if (side > 0) {
    // Daisy's dock
    const dx = 0, dz = wob(0) + 1; for (let i = 0; i < 9; i++) { b.box('paint', 1.3, 0.1, 0.92, i % 2 ? 0x7a6a78 : 0x6a5a6c, { x: dx, y: 0.32, z: dz + i }); for (const s of [-0.55, 0.55]) if (i % 2 === 0) b.cyl('paint', 0.07, 0.09, 1.1, 0x3a3048, { x: dx + s, y: -0.1, z: dz + i, seg: 6 }); }
    const ez = dz + 8.2; b.cyl('paint', 0.34, 0.44, 0.3, C.ivory, { x: dx, y: 0.5, z: ez, seg: 8 }); b.cyl('paint', 0.1, 0.16, 1.5, C.ivory, { x: dx, y: 1.35, z: ez, seg: 8 }); b.cyl('metal', 0.26, 0.16, 0.1, C.brass, { x: dx, y: 2.12, z: ez, seg: 10 });
    for (let i = 0; i < 6; i++) b.cyl('metal', 0.018, 0.018, 0.5, C.brass, { x: dx + Math.cos(i * 1.047) * 0.21, y: 2.4, z: ez + Math.sin(i * 1.047) * 0.21, seg: 4 }); b.cone('metal', 0.32, 0.3, C.brass, { x: dx, y: 2.8, z: ez, seg: 10 }); b.ball('metal', 0.06, C.gold, { x: dx, y: 2.99, z: ez, seg: 6 });
    b.ball('glow', 0.17, C.green, { x: dx, y: 2.4, z: ez, seg: 12, boost: 3.4 }); beacon = new THREE.Vector3(dx, 2.4, ez);
  }
  g.add(b.build({ cast: false }));
  const gx = side > 0 ? 62 : -36; g.position.set(gx, WATER_Y + 0.05, 8); g.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; g.updateMatrixWorld(true);
  let halo = null; if (beacon) { beacon.applyMatrix4(g.matrixWorld); halo = greenHalo(shared, 9); halo.position.copy(beacon); }
  return { group: g, halo, beacon, mats: [lm] };
}

/** The green light's glow: a pulsing, faintly starred billboard. Shared by the beacon across the bay and the dock in East Egg. */
export function greenHalo(shared, size) {
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uSize: { value: size }, uGreen: shared.uGreen },
    vertexShader: 'varying vec2 vU; uniform float uSize; void main() { vU = uv * 2. - 1.; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * uSize; p.z += .6; gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying vec2 vU; uniform vec4 uGreen; void main() { float r = length(vU), a = exp(-r * 5.5) * 1.1 + exp(-r * 24.) * 3.; vec2 q = abs(vU);
      a += exp(-q.y * 60.) * exp(-q.x * 5.) * .7 + exp(-q.x * 60.) * exp(-q.y * 6.) * .4; a *= smoothstep(1., .55, r) * uGreen.w; gl_FragColor = vec4(vec3(.09, 1., .42) * a, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); q.renderOrder = 6; q.frustumCulled = false; return q;
}

// ───────────────────────── The skyline ─────────────────────────
/** New York, as instanced setbacks with lit windows, standing well back from the board. */
export function skyline(shared, map) {
  if (map.theme !== 'city' && map.theme !== 'plaza') return null;
  const R = seeded(42), list = [], near = 15;
  for (let i = 0; i < 420 && list.length < 230; i++) {
    const x = -34 + R() * (map.w + 68), z = -40 + R() * (map.h + 62), out = Math.max(-x, x - map.w + 1, -z, z - map.h + 1); if (out < near || (z > map.h && out < 14)) continue;
    const w = 1.6 + R() * 2.2, h = (2.5 + R() * R() * 10) * (z > map.h ? 0.45 : 1) * Math.min(1, 0.45 + (out - near) * 0.08);
    if (list.some(q => q.t === 0 && Math.abs(q.x - x) < (q.w + w) * 0.62 && Math.abs(q.z - z) < (q.w + w) * 0.62)) continue;
    list.push({ x, z, w, h, y: 0, t: 0 }); if (h > 4) { list.push({ x, z, w: w * 0.72, h: h * 0.34, y: h, t: 1 }); if (h > 6) list.push({ x, z, w: w * 0.4, h: h * 0.22, y: h * 1.34, t: 1 }); }
  }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0.05, color: 0x4a4c82 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vNn; varying float vSeed;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vL = position * sc; vNn = normal; vSeed = fract(instanceMatrix[3].x * 7.31 + instanceMatrix[3].z * 3.7);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; varying vec3 vNn; varying float vSeed;').replace('#include <emissivemap_fragment>', `
      if (abs(vNn.y) < .5) { float u = abs(vNn.x) > .5 ? vL.z : vL.x; vec2 q = vec2(u / .30 + 50.5, vL.y / .42), c = floor(q), f = fract(q); float r = fract(sin(dot(c, vec2(12.98, 78.2)) + vSeed * 91.) * 43758.5);
        float on = step(.60, r) * step(.24, f.x) * step(f.x, .76) * step(.22, f.y) * step(f.y, .80); vec3 wc = mix(vec3(1., .66, .28), vec3(.55, .74, 1.), step(.93, r)); totalEmissiveRadiance += wc * on * (.35 + 1.0 * fract(r * 17.)); diffuseColor.rgb *= .8 + .35 * step(.5, fract(q.x * .5)); }`);
  };
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, list.length), m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach((q, i) => { m.makeScale(q.w, q.h, q.w); m.setPosition(q.x, q.y, q.z); im.setMatrixAt(i, m); c.setHSL(0.62 + R() * 0.12, 0.3, 0.5 + R() * 0.3); im.setColorAt(i, c); });
  im.frustumCulled = false; const group = new THREE.Group(); group.add(im); return { group, mats: [mat] };
}

// ───────────────────────── Haze ─────────────────────────
/** Two sheets of drifting ground mist, thin over the board and thick beyond it. */
export function createMist(shared, map) {
  const tex = noiseTextures(), mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uNoise: { value: tex.noise }, uTime: shared.uTime, uMist: shared.uMist, uMistI: shared.uMistI, uBoard: { value: new THREE.Vector2(map.w, map.h) }, uFar: shared.uFarMist },
    vertexShader: 'varying vec3 vP; varying float vD; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vP = w.xyz; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: /* glsl */`varying vec3 vP; varying float vD; uniform sampler2D uNoise; uniform float uTime, uMistI, uFar; uniform vec3 uMist; uniform vec2 uBoard;
      void main() {
        vec2 W = vP.xz + vP.y * 7.; float n = texture2D(uNoise, W * .017 + uTime * vec2(.0022, .0009)).r, n2 = texture2D(uNoise, W * .047 - uTime * vec2(.0018, -.0026)).g;
        vec2 o = max(-vP.xz - .5, vP.xz - uBoard + .5); float out1 = max(o.x, o.y);
        float edge = smoothstep(-1.5, 11., out1), k = smoothstep(.38, .82, n * .7 + n2 * .42);
        float a = k * mix(.035, .62, edge) * uMistI; a *= smoothstep(1.5, 9., vD) * (1. - smoothstep(uFar * .6, uFar, vD));
        gl_FragColor = vec4(uMist * .62, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(190, 170).rotateX(-Math.PI / 2), mat, 2), m = new THREE.Matrix4();
  im.setMatrixAt(0, m.setPosition(map.w / 2, 0.55, map.h / 2)); im.setMatrixAt(1, m.setPosition(map.w / 2, 1.5, map.h / 2)); im.frustumCulled = false; im.renderOrder = 3; im.name = 'mist';
  return { mesh: im, mat };
}

// ───────────────────────── Small living things ─────────────────────────
export function createMotes(shared, map, T) {
  const M = T.motes, R = seeded(5), n = M.n, group = new THREE.Group(), rain = M.kind === 'rain';
  const count = rain ? n * 2 : n, pos = new Float32Array(count * 3), dat = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    if (rain && i % 2) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = pos[i * 3 - 3 + k]; for (let k = 0; k < 3; k++) dat[i * 4 + k] = dat[i * 4 - 4 + k]; dat[i * 4 + 3] = 1; continue; }
    pos[i * 3] = -6 + R() * (map.w + 12); pos[i * 3 + 1] = rain ? R() * 9 : 0.25 + R() * 1.1; pos[i * 3 + 2] = -5 + R() * (map.h + 10); dat[i * 4] = R() * 6.28; dat[i * 4 + 1] = 0.5 + R(); dat[i * 4 + 2] = R(); dat[i * 4 + 3] = 0;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 4));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: shared.uTime, uPx: shared.uPx, uCol: { value: new THREE.Color(M.color) }, uNight: shared.uNight },
    vertexShader: /* glsl */`attribute vec4 dat; varying float vA; uniform float uTime, uPx, uNight;
      void main() { vec3 p = position;
      ${rain ? 'float h = mod(p.y - uTime * (9. + dat.y * 4.), 9.); p.y = h + dat.w * .42; p.x += p.y * .10; vA = (.10 + .16 * dat.z) * smoothstep(0., .6, h) * (1. - dat.w * .8);'
      : M.kind === 'ember' ? 'float k = fract(uTime * .05 * dat.y + dat.z); p.y = k * 3.4; p.x += sin(uTime * .5 + dat.x) * .5 + k * 2.2; p.z += cos(uTime * .4 + dat.x * 2.) * .5; vA = smoothstep(0., .1, k) * smoothstep(1., .5, k) * (.5 + .5 * sin(uTime * 7. * dat.y + dat.x)) * 1.2;'
      : 'p.x += sin(uTime * .31 * dat.y + dat.x) * 1.5; p.z += cos(uTime * .27 * dat.y + dat.x * 1.7) * 1.3; p.y += sin(uTime * .7 + dat.x) * .22; vA = pow(max(0., sin(uTime * (.7 + dat.z) + dat.x * 3.)), 3.) * mix(.55, 1.25, uNight);'}
        vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(2., uPx * ${M.kind === 'ember' ? '.10' : '.17'} * dat.y / -v.z); }`,
    fragmentShader: /* glsl */`varying float vA; uniform vec3 uCol; void main() { ${rain ? 'float a = 1.;' : 'float r = length(gl_PointCoord * 2. - 1.); float a = exp(-r * r * 9.) * 2.2 + exp(-r * r * 2.6) * .30; a *= smoothstep(1., .7, r);'} gl_FragColor = vec4(uCol * a * vA, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const pts = rain ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 5; group.add(pts);
  return { group, mats: [mat], geos: [g] };
}

/** Paper lanterns afloat on the water: shell, paper and flame, three or four draws for the lot. Their reflections come from the theme's light list. */
export function createLanterns(shared, map) {
  const L = lanterns(map); if (!L.length) return null;
  const cols = [C.coral, C.lavender, C.orange, 0xff8fb8, C.shine, C.coral, C.lavender, C.orange, C.apple, 0xff8fb8, C.lamp, C.coral], group = new THREE.Group();
  const b = new Builder(); b.cyl('paint', 0.24, 0.2, 0.05, C.wood, { y: 0.02, seg: 10 }); b.ball('glow', 0.06, 0xfff0c8, { y: 0.22, seg: 6, boost: 1.4 }); b.cyl('metal', 0.075, 0.075, 0.03, C.brass, { y: 0.41, seg: 10 }); b.cyl('metal', 0.075, 0.075, 0.03, C.brass, { y: 0.06, seg: 10 });
  const paper = new Builder(); paper.lathe('glow', [[0.07, 0.05], [0.17, 0.12], [0.2, 0.22], [0.17, 0.33], [0.07, 0.4]], 0xffffff, { seg: 10 });
  const shades = instanced(paper, L.length, { cast: false }), all = [...instanced(b, L.length, { cast: false }), ...shades], tint = new THREE.Color(), o = new THREE.Object3D();
  L.forEach((p, i) => { for (const m of shades) m.setColorAt(i, tint.set(cols[i % cols.length])); }); group.add(...all);
  return { group, update(t) {
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; o.position.set(p.x + Math.sin(t * 0.23 + i * 2.1) * 0.22, WATER_Y + Math.sin(t * 0.9 + i * 1.9) * 0.025, p.z + Math.cos(t * 0.19 + i * 1.3) * 0.22); o.rotation.set(Math.sin(t * 0.8 + i) * 0.06, i + t * 0.05, Math.cos(t * 0.7 + i * 2) * 0.06); o.updateMatrix();
      for (const m of all) m.setMatrixAt(i, o.matrix);
    }
    for (const m of all) m.instanceMatrix.needsUpdate = true;
  } };
}

/** Fireworks over the bay for the title: six bursts of sparks on one draw call, all in the shader. */
export function createFireworks(shared) {
  const B = 7, S = 170, LAG = 5, n = B * S * LAG, dir = new Float32Array(n * 3), dat = new Float32Array(n * 3), R = seeded(4);
  for (let j = 0, i = 0; j < B * S; j++) { // every spark drags four fading copies of itself
    const y = R() * 2 - 1, a = R() * 6.283, r = Math.sqrt(1 - y * y), k = j % 4 ? 0.8 + R() * 0.2 : 0.42 + R() * 0.1, seed = R();
    for (let l = 0; l < LAG; l++, i++) { dir[i * 3] = Math.cos(a) * r * k; dir[i * 3 + 1] = y * k; dir[i * 3 + 2] = Math.sin(a) * r * k; dat[i * 3] = (j / S) | 0; dat[i * 3 + 1] = seed; dat[i * 3 + 2] = l; }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(dir, 3)); g.setAttribute('dat', new THREE.BufferAttribute(dat, 3));
  const at = Array.from({ length: B }, () => new THREE.Vector4(0, -50, 0, 9)), col = Array.from({ length: B }, () => new THREE.Color());
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uAt: { value: at }, uCol: { value: col }, uPx: shared.uPx }, defines: { B },
    vertexShader: `attribute vec3 dat; uniform vec4 uAt[B]; uniform vec3 uCol[B]; uniform float uPx; varying vec3 vC; void main() { int i = int(dat.x + .5); vec4 q = uAt[i]; float t = q.w; vec3 p = q.xyz; float s = 4.6, born = step(0., t); t = mix(t, max(0., t - dat.z * .055 * (1. + t * .5)), born);
      if (t < 0.) { p.y += t * 7.; p += vec3(0., -dat.y * .8, 0.); vC = vec3(1., .62, .28) * (1. - dat.y) * .07 * step(-1.1, t); }
      else { float k = 1. - exp(-t * 2.6); p += position * s * k; p.y -= t * t * .55; float f = pow(max(0., 1. - q.w / 2.7), 1.3) * (1. - dat.z * .19); vC = mix(vec3(1.), uCol[i], smoothstep(0., .25, t)) * f * (.55 + .6 * step(.4, fract(dat.y * 7. + t * (4. + dat.y * 5.)))) * 2.6; }
      vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(1.6, uPx * (.20 - dat.z * .022) / -v.z); }`,
    fragmentShader: `varying vec3 vC; void main() { float r = length(gl_PointCoord * 2. - 1.); gl_FragColor = vec4(vC * exp(-r * r * 4.) * smoothstep(1., .8, r), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 4; pts.name = 'fireworks';
  const pal = [0xff7f66, 0xb79cff, 0xffd36b, 0x3dffa2, 0xff9fc0, 0x8ff0e0]; let next = 1, seq = 0;
  return {
    mesh: pts, geos: [g], mats: [mat],
    /** Bursts over (cx, cz) within r. */
    update(dt, cx, cz, r, h) {
      next -= dt; for (const q of at) q.w += dt;
      if (next <= 0) { const i = seq++ % B; at[i].set(cx + (R() - 0.5) * r, h + R() * 4, cz + (R() - 0.5) * r * 1.6, -1.05); col[i].set(pal[(R() * pal.length) | 0]); next = R() > 0.6 ? 0.3 : 1.0 + R() * 1.4; }
    },
  };
}
