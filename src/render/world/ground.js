// The land: one terrain mesh per chapter with procedural lawn/ash/paving, the painted decal on top, plus the special tiles
// (ash heaps, reflecting pools), and the landing stage where a road leaves the water.
import { THREE, Builder, C, mats, seeded, lightPool } from '../kit.js';
import { LIGHTS_GLSL, noiseTextures, stretchedGrid, vnoise } from './glsl.js';
import { paintGround, DECAL } from './paint.js';

const smooth = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export function createGround(shared, map, T, shore, lights, ppt) {
  const group = new THREE.Group(), owned = [], tex = noiseTextures(), decal = paintGround(map, T, ppt);
  const inland = map.theme !== 'plaza' && shore.any;
  // ── terrain. Dead flat on and near the board; it slopes under the water, and rolls away into hills or dunes far off.
  const geo = stretchedGrid(-150, 180, -150, 160, 0.5, -10, map.w + 10, -10, map.h + 10), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), out = Math.max(-x, x - map.w, -z, z - map.h, 0), sd = shore.any ? shore.at(x, z) : -9;
    let y = shore.any ? -0.95 * smooth(-0.42, 1.5, sd) : 0;
    const roll = smooth(9, 26, out) * (map.theme === 'ashes' ? 1 : 0.55) * (shore.any ? smooth(-1, -8, sd) : 1);
    if (roll > 0) { const r = map.theme === 'ashes' ? Math.pow(1 - Math.abs(vnoise(x * 0.07 + 3, z * 0.1) * 2 - 1), 1.6) * 5.5 : vnoise(x * 0.06, z * 0.06) * 3; y += r * roll; }
    pos.setY(i, y);
  }
  geo.computeVertexNormals(); if (shore.any && inland) drain(geo, shore);
  const col = h => new THREE.Color(h), u = {
    uDecal: { value: decal.color }, uMask: { value: decal.mask }, uDRect: { value: new THREE.Vector4(DECAL.x, DECAL.z, DECAL.w, DECAL.h) }, uNoise: { value: tex.noise }, uRipple: { value: tex.ripple },
    uShore: { value: shore.tex || tex.noise }, uRect: { value: new THREE.Vector4(...shore.rect) }, uTime: shared.uTime, uA: { value: col(T.ground[0]) }, uB: { value: col(T.ground[1]) }, uSand: { value: col(T.sand) },
    uStripe: { value: new THREE.Vector3(...T.stripe) }, uBoard: { value: new THREE.Vector2(map.w, map.h) }, uLight: shared.uLight, uLightCol: shared.uLightCol, uNight: shared.uNight,
  };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0, envMapIntensity: 0.35 });
  mat.defines = { ...mat.defines, NL: Math.max(1, lights.length), STYLE: T.style, SHORE: shore.any ? 1 : 0, SANDW: map.theme === 'plaza' ? '-.05' : '.50' };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      varying vec3 vWP; uniform sampler2D uDecal, uMask, uNoise, uRipple, uShore; uniform vec4 uDRect, uRect; uniform vec3 uA, uB, uSand, uStripe; uniform vec2 uBoard; uniform float uTime, uNight; ${LIGHTS_GLSL}
      float gWet, gRoad, gEmber; vec3 gBase;`)
      .replace('#include <map_fragment>', /* glsl */`
      vec2 W = vWP.xz; vec4 n1 = texture2D(uNoise, W * .031), n2 = texture2D(uNoise, W * .17), n3 = texture2D(uNoise, W * .93);
      vec2 dU = (W - uDRect.xy) / uDRect.zw; vec4 dc = vec4(0.), mk = vec4(0.);
      if (dU.x > 0. && dU.y > 0. && dU.x < 1. && dU.y < 1.) { dc = texture2D(uDecal, dU); mk = texture2D(uMask, dU); }
      gRoad = mk.r; gEmber = mk.g;
      vec3 g; float w2 = fwidth(W.x) + fwidth(W.y);
      #if STYLE == 0
        // mown lawn: broad diagonal passes of the roller
        float st = dot(W, uStripe.xy) * uStripe.z * .5, s = abs(fract(st) - .5) * 2., aa = w2 * .5;
        g = mix(uA, uB, smoothstep(.5 - aa - .04, .5 + aa + .04, s));
        g *= .80 + .40 * n1.r; g *= .88 + .26 * n2.g; g = mix(g, g * vec3(1.18, 1.10, .74), smoothstep(.55, .85, n1.g) * .5);
      #elif STYLE == 1
        // ash: wind ripples over soft drifts
        float bend = n1.r * 7. + n2.r * .8, rip = sin((dot(W, uStripe.xy) * 5.2 + bend * 3.2)) * .5 + .5;
        g = mix(uB, uA, rip * .55 + .3 * n2.r); g *= .72 + .55 * n1.g; g = mix(g, g * vec3(1.12, .92, .86), smoothstep(.5, .8, n1.a));
      #elif STYLE == 2
        // paving: big flags in a running bond, each a slightly different grey
        vec2 q = W * vec2(1.5, 2.); q.x += step(1., mod(floor(q.y + .5), 2.)) * .5; vec2 cell = floor(q + .5), f = abs(fract(q + .5) - .5);
        float id = fract(sin(dot(cell, vec2(12.9, 78.2))) * 4375.5), j = max(smoothstep(.5 - .02 - w2, .5, f.x), smoothstep(.5 - .04 - w2 * 2., .5, f.y));
        g = mix(uA, uB, id) * (.72 + .5 * n1.r) * (.86 + .3 * n2.g); g *= mix(1., .70, j); g = mix(g, g * vec3(1.16, .98, .84), smoothstep(.45, .7, n1.a) * .7);
      #else
        // Georgian lawn: a checkerboard two tiles to the square, cut every morning
        vec2 q = W * .5 + .25; float cx = step(.5, fract(q.x)), cy = step(.5, fract(q.y)); g = mix(uA, uB, abs(cx - cy));
        g *= .84 + .32 * n1.r; g *= .92 + .16 * n2.g;
      #endif
      g *= .93 + .14 * n3.b;
      #if STYLE != 1
        g *= mix(vec3(1.62, 1.26, .84), vec3(1.), uNight);                     // the last of the sun is still in the grass
      #endif
      #if SHORE == 1
        float sd = texture2D(uShore, (W - uRect.xy) / uRect.zw).r;
        float sand = smoothstep(-.40 - SANDW, -SANDW, sd + (n2.g - .5) * .5), wetS = smoothstep(-.40, -.12, sd + (n2.r - .5) * .16);
        g = mix(g, uSand * (.80 + .3 * n3.g) * (.9 + .2 * n2.r), sand); g *= mix(1., .55, wetS);
      #endif
      vec2 ov = max(-W - .5, W - uBoard + .5); float off = max(max(ov.x, ov.y), 0.);
      g = mix(g, dc.rgb, dc.a);
      g *= mix(1., .62, smoothstep(.0, 7., off));                               // the board is the stage; its surroundings are the wings
      gBase = g; gWet = mk.b;
      #if STYLE == 2
        gWet = max(gWet * mix(.55, 1., smoothstep(.38, .6, n2.r)), smoothstep(.62, .68, texture2D(uNoise, W * .075 + .4).g + (n2.r - .5) * .25) * .9);
        g *= mix(1., .62, gWet);
      #endif
      diffuseColor.rgb *= g;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness, .16, gWet);
        #if SHORE == 1
          roughnessFactor = mix(roughnessFactor, .35, smoothstep(-.40, -.12, sd));
        #endif`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec2 r1 = texture2D(uRipple, W * .21).rg - .5, r2 = texture2D(uRipple, W * 1.1).rg - .5; vec2 sl = (r1 * .5 + r2 * .55) * mix(1., .28, gWet) * mix(.55, .3, gRoad);
          #if STYLE == 1
            sl += uStripe.xy * cos(dot(W, uStripe.xy) * 5.2 + (n1.r * 7. + n2.r * .8) * 3.2) * .22 * (1. - gRoad);
          #endif
          normal = normalize(normal + (viewMatrix * vec4(-sl.x, 0., -sl.y, 0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        { vec3 V = normalize(cameraPosition - vWP);
          totalEmissiveRadiance += gBase * lightSpill(vWP) * 1.35;
          #if STYLE == 2
            // light smears toward the viewer, as it does on any wet street: the ripple is stretched along the line of sight
            vec2 vd = normalize(vec2(viewMatrix[0][2], viewMatrix[2][2])), vs = vec2(-vd.y, vd.x), q = vec2(dot(W, vs) * 1.1, dot(W, vd) * .16);
            vec2 r = texture2D(uRipple, q * .55 + uTime * .0015).rg - .5, r3 = texture2D(uRipple, q * 1.9).rg - .5, ws = vd * (r.x * .75 + r3.x * .3) + vs * (r.y * .05 + r3.y * .03); vec3 wn = normalize(vec3(-ws.x, 1., -ws.y));
            totalEmissiveRadiance += wetGlints(vWP, wn, V, 90.) * gWet * .5;
          #endif
          float em = gEmber * (.35 + .65 * smoothstep(.35, .7, texture2D(uNoise, W * .6 + uTime * vec2(.013, .009)).r)); totalEmissiveRadiance += vec3(2.6, .62, .12) * em * em; }`);
  };
  const land = new THREE.Mesh(geo, mat); land.receiveShadow = true; land.name = 'land'; land.frustumCulled = false; land.renderOrder = 50; group.add(land);      // the dearest shader on the stage goes last, under whatever already stands on it
  owned.push(geo, mat, decal.color, decal.mask);

  const heaps = ashHeaps(map); if (heaps) group.add(heaps.group);
  const pools = reflectingPools(shared, map); if (pools) { group.add(pools.group); owned.push(pools.mat); }
  if (inland) { const p = pier(map); if (p) group.add(p); }
  if (map.theme === 'plaza') group.add(pondRim(shore));
  if (map.theme === 'ashes') {
    const b = new Builder(); for (const z of [-3.42, -2.78]) b.box('metal', 48, 0.05, 0.05, 0x9a94a0, { x: 14, y: 0.05, z }); group.add(b.build({ cast: false }));
  }
  let sig = -1;
  return {
    group, decal,
    /** Hide a heap under a dredge; put a plinth under whatever stands in a pool. */
    occupy(s) {
      let k = s.structs.length * 4096 + s.nextId; if (k === sig) return; sig = k;
      const taken = new Set(); for (const st of s.structs) if (st.kind !== 'hq') for (let y = st.y; y < st.y + st.size; y++) for (let x = st.x; x < st.x + st.size; x++) taken.add(y * map.w + x);
      heaps && heaps.set(taken); pools && pools.set(taken);
    },
    dispose() { for (const o of owned) o.dispose(); clearOut(group); },
  };
}

/** The sea is opaque a little way out from the shore: take away the bed nobody will ever see, and with it the cost of lighting it. */
function drain(geo, shore) {
  const ix = geo.index.array, p = geo.attributes.position, keep = [];
  for (let c = 0; c < ix.length; c += 6) {                                           // two triangles to a cell: a, below, right, right, below, opposite
    const x0 = p.getX(ix[c]), z0 = p.getZ(ix[c]), x1 = p.getX(ix[c + 5]), z1 = p.getZ(ix[c + 5]), n = Math.min(24, Math.max(1, Math.ceil(Math.max(x1 - x0, z1 - z0)))); let deep = true;
    for (let j = 0; j <= n && deep; j++) for (let i = 0; i <= n; i++) if (shore.at(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * j / n) < 1.9) { deep = false; break; }
    if (!deep) for (let k = 0; k < 6; k++) keep.push(ix[c + k]);
  }
  geo.setIndex(keep);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
/** Dispose every geometry below g, except the one quad all light pools share. */
export function clearOut(g) { g.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && o.geometry !== lightPool.geo) o.geometry.dispose(); }); }
/** Turn a Builder into one InstancedMesh per channel. */
export function instanced(b, n, { cast = true, material } = {}) {
  const g = b.build({ cast }), out = [];
  for (const m of g.children) { const im = new THREE.InstancedMesh(m.geometry, material && m.name === 'paint' ? material : m.material, n); im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow; im.name = m.name; im.frustumCulled = false; out.push(im); }
  return out;
}
export function setInst(list, i, x, y, z, ry, s, sy = s) { _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_y, ry), _s.set(s, sy, s)); for (const im of list) im.setMatrixAt(i, _m); }

function ashHeaps(map) {
  const tiles = []; for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'ash') tiles.push([x, y]);
  if (!tiles.length) return null;
  const b = new Builder(), R = seeded(31);
  // three slumped cones, a half-buried spade, and coals
  for (const [x, z, r, h] of [[-0.08, -0.08, 0.36, 0.44], [0.22, 0.1, 0.25, 0.25], [-0.2, 0.22, 0.2, 0.17]]) {
    const g = new THREE.ConeGeometry(r, h, 9, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.8 + R() * 0.4; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    b.add('paint', g, 0x2c2630, { x, z, y: h / 2 - 0.02, top: 0x9a9096 });
  }
  b.cyl('paint', 0.012, 0.012, 0.4, C.wood, { x: 0.07, z: 0.18, y: 0.2, rz: -0.45, seg: 5 }); b.box('metal', 0.09, 0.02, 0.05, C.ashDark, { x: 0.155, z: 0.18, y: 0.39, rz: -0.45 });
  for (let i = 0; i < 13; i++) { const a = R() * 6.28, r = 0.12 + R() * 0.24; b.ball('glow', 0.016 + R() * 0.018, R() > 0.4 ? 0xff6a24 : 0xffa040, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.04 + Math.max(0, 0.36 - r) * 0.8, seg: 5, boost: 2.6 }); }
  const list = instanced(b, tiles.length), group = new THREE.Group(); group.add(...list);
  const rot = tiles.map(() => [R() * 6.28, 0.85 + R() * 0.3]);
  const set = taken => { tiles.forEach(([x, y], i) => setInst(list, i, x, 0, y, rot[i][0], taken.has(y * map.w + x) ? 0 : rot[i][1])); for (const l of list) l.instanceMatrix.needsUpdate = true; };
  set(new Set()); return { group, set };
}

function reflectingPools(shared, map) {
  const seen = new Set(), rects = [], tiles = [];
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'pool') {
    tiles.push([x, y]); if (seen.has(y * map.w + x)) continue;
    let w = 1, h = 1; while (x + w < map.w && map.tiles[y][x + w] === 'pool') w++; while (y + h < map.h && map.tiles[y + h][x] === 'pool') h++;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) seen.add((y + j) * map.w + x + i);
    rects.push({ x: x + (w - 1) / 2, z: y + (h - 1) / 2, w, h });
  }
  if (!rects.length) return null;
  const group = new THREE.Group(), b = new Builder();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uNoise: { value: noiseTextures().noise }, uRipple: { value: noiseTextures().ripple }, uTime: shared.uTime, uMoonPhase: shared.uMoonPhase, uMoonCol: shared.uMoonCol, uFull: shared.uFull, uMid: shared.uMid, uZen: shared.uZen, uHor: shared.uHor },
    vertexShader: 'varying vec2 vU; varying vec3 vP; attribute vec2 half2; varying vec2 vH; void main() { vU = uv; vH = half2; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`varying vec2 vU, vH; varying vec3 vP; uniform float uTime, uFull; uniform vec3 uMid, uZen, uHor; uniform sampler2D uRipple, uNoise; uniform vec3 uMoonCol; uniform float uMoonPhase;
      void main() {
        vec2 a = texture2D(uRipple, vP.xz * .22 + uTime * vec2(.012, .008)).rg - .5, b = texture2D(uRipple, vP.xz * .6 - uTime * vec2(.017, -.012)).rg - .5, s = a * .10 + b * .06;
        vec2 p = vU + s; vec3 V = normalize(cameraPosition - vP);
        vec3 c = mix(uZen, uMid, .5 + .5 * p.y / vH.y) * 1.25 + vec3(.01, .05, .07);
        // the moon sits in the middle of every pool, tonight's phase, whichever way you look
        float R = min(vH.x, vH.y) * .56; vec2 q = (p + V.xz * vec2(-.18, -.18)) / R; float m = length(q);
        float a1 = 1. - smoothstep(.96, 1.04, m); vec3 n = vec3(q.x, -q.y, sqrt(max(0., 1. - min(1., m * m)))); float ph = uMoonPhase * 6.2831853;
        float lit = smoothstep(-.06, .22, dot(n, vec3(sin(ph), 0., -cos(ph)))), ma = texture2D(uNoise, vec2(q.x, -q.y) * .20 + vec2(.62, .17)).r;
        c += uMoonCol * a1 * (lit * mix(.6, 1.05, smoothstep(.36, .62, ma)) * .78 + .05); c += uMoonCol * uFull * exp(-max(m - 1., 0.) * 2.4) * .30 * (1. - a1);
        vec2 e = vH - abs(vU); float ed = min(e.x, e.y); c += vec3(.30, .95, .86) * exp(-ed * 9.) * (.42 + .12 * sin(uTime * 1.3 + vP.x));
        c += vec3(.8, .95, 1.) * smoothstep(.30, .36, length(b)) * .12;
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const r of rects) {
    const hw = r.w / 2 - 0.13, hh = r.h / 2 - 0.13, g = new THREE.PlaneGeometry(hw * 2, hh * 2).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, hf = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i), p.getZ(i)); hf[i * 2] = hw; hf[i * 2 + 1] = hh; }
    g.setAttribute('half2', new THREE.BufferAttribute(hf, 2));
    const m = new THREE.Mesh(g, mat); m.position.set(r.x, 0.022, r.z); m.name = 'mirror'; group.add(m);
    // marble rim in two steps with a brass bead, opal lamps at the corners
    for (const [w, h, t, y, c] of [[hw + 0.12, hh + 0.12, 0.12, 0.035, C.stone], [hw + 0.045, hh + 0.045, 0.06, 0.075, C.ivory]]) {
      b.box('paint', w * 2 + t * 0.5, y * 2, t, c, { x: r.x, y: y / 1, z: r.z - h }); b.box('paint', w * 2 + t * 0.5, y * 2, t, c, { x: r.x, y, z: r.z + h });
      b.box('paint', t, y * 2, h * 2, c, { x: r.x - w, y, z: r.z }); b.box('paint', t, y * 2, h * 2, c, { x: r.x + w, y, z: r.z });
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = r.x + sx * (hw + 0.09), z = r.z + sz * (hh + 0.09);
      b.cyl('paint', 0.075, 0.1, 0.2, C.ivory, { x, y: 0.1, z, seg: 8 }); b.cyl('metal', 0.055, 0.085, 0.05, C.brass, { x, y: 0.22, z, seg: 8 }); b.ball('glow', 0.062, C.shine, { x, y: 0.29, z, seg: 10, boost: 1.5 });
    }
    const pl = lightPool(C.shine, Math.max(r.w, r.h) * 0.95, 0.16); pl.position.set(r.x, 0.03, r.z); group.add(pl);
  }
  group.add(b.build({ cast: false }));
  const pad = new Builder(); pad.cyl('paint', 0.44, 0.47, 0.07, C.stone, { y: 0.0, seg: 24 }); pad.cyl('metal', 0.405, 0.405, 0.012, C.brass, { y: 0.037, seg: 24 }); pad.cyl('paint', 0.385, 0.385, 0.014, C.ivory, { y: 0.038, seg: 24 });
  const pads = instanced(pad, tiles.length, { cast: false }); group.add(...pads);
  const set = taken => { tiles.forEach(([x, y], i) => setInst(pads, i, x, 0, y, 0, taken.has(y * map.w + x) ? 1 : 0)); for (const l of pads) l.instanceMatrix.needsUpdate = true; };
  set(new Set()); return { group, set, mat };
}

/** Where a road runs over water: a planked landing stage with lamps, wide enough for the uninvited. */
function pier(map) {
  const b = new Builder(), R = seeded(8); let any = false; const pools = [];
  for (const p of map.paths) for (const s of p.seg) for (let k = 0; k <= s.len; k++) {
    const x = s.x + s.dx * k, z = s.y + s.dy * k; if (map.under[z][x] !== 'water') continue;
    any = true; const along = s.dx !== 0;
    for (let i = 0; i < 6; i++) { const o = (i - 2.5) / 6, c = [0x8a5f48, 0x7a5140, 0x9a6d52, 0x6e4a3e][(R() * 4) | 0]; b.box('paint', along ? 0.15 : 1.02, 0.05, along ? 1.02 : 0.15, c, { x: x + (along ? o : 0), z: z + (along ? 0 : o), y: -0.015 + R() * 0.008 }); }
    for (const q of [-0.5, 0.5]) { b.box('paint', along ? 1 : 0.07, 0.07, along ? 0.07 : 1, C.ivory, { x: x + (along ? 0 : q), z: z + (along ? q : 0), y: 0.02 }); b.cyl('paint', 0.06, 0.07, 0.95, 0x4c3440, { x: x + (along ? 0.3 : q), z: z + (along ? q : 0.3), y: -0.4, seg: 7 }); }
    const end = k === 0 && p.seg[0] === s;
    if (k % 2 === 0) for (const q of end ? [-0.5, 0.5] : [k % 4 ? -0.5 : 0.5]) {
      const lx = x + (along ? 0 : q), lz = z + (along ? q : 0);
      b.cyl('paint', 0.03, 0.045, 0.62, C.ivory, { x: lx, y: 0.31, z: lz, seg: 7 }); b.cyl('metal', 0.075, 0.03, 0.05, C.brass, { x: lx, y: 0.63, z: lz, seg: 8 }); b.ball('glow', 0.085, C.lamp, { x: lx, y: 0.71, z: lz, seg: 10, boost: 1.9 }); b.cone('metal', 0.07, 0.07, C.brass, { x: lx, y: 0.815, z: lz, seg: 8 });
      pools.push([lx, lz]);
    }
    if (end) { b.box('paint', 0.5, 0.05, 1.5, 0x8a5f48, { x: x - s.dx * 0.72, z, y: -0.02 }); b.box('paint', 0.08, 0.1, 1.56, C.ivory, { x: x - s.dx * 0.98, z, y: 0.0 }); }
  }
  if (!any) return null;
  const g = b.build(); for (const [x, z] of pools) { const l = lightPool(C.lamp, 1.1, 0.42); l.position.set(x, 0.045, z); g.add(l); }
  return g;
}

/** Cut stone round the Plaza pond: march the shoreline and lay a kerb along it. */
function pondRim(shore) {
  const b = new Builder(), cx = 12, cz = 8, n = 46;
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2; let r = 0.5; while (r < 6 && shore.at(cx + Math.cos(a) * r, cz + Math.sin(a) * r) > -0.12) r += 0.05;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, a2 = (i + 1) / n * Math.PI * 2; let r2 = 0.5; while (r2 < 6 && shore.at(cx + Math.cos(a2) * r2, cz + Math.sin(a2) * r2) > -0.12) r2 += 0.05;
    const x2 = cx + Math.cos(a2) * r2, z2 = cz + Math.sin(a2) * r2, len = Math.hypot(x2 - x, z2 - z), ry = -Math.atan2(z2 - z, x2 - x);
    b.box('paint', len * 1.04, 0.16, 0.2, i % 2 ? C.stone : C.ivory, { x: (x + x2) / 2, z: (z + z2) / 2, y: 0.02, ry }); b.box('metal', len * 1.02, 0.02, 0.05, C.brass, { x: (x + x2) / 2, z: (z + z2) / 2, y: 0.105, ry });
  }
  return b.build({ cast: false });
}
