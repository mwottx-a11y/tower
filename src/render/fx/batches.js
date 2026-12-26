// Immediate-mode instanced batches: begin(), add(...) as often as you like, end(). Rewritten every frame, one draw call each.
import * as THREE from 'three';
import { atlas, ATLAS_GLSL } from './atlas.js';
import { quadGeometry, PREMUL } from './particles.js';

class Batch {
  constructor(cap, attrs, geo, mat, order, name) {
    this.cap = cap; this.n = 0; this.stride = attrs.length * 4;
    this.buf = new THREE.InstancedInterleavedBuffer(new Float32Array(cap * this.stride), this.stride); this.buf.setUsage(THREE.DynamicDrawUsage);
    attrs.forEach((a, i) => geo.setAttribute(a, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    geo.instanceCount = 0; this.geo = geo; this.mat = mat;
    this.mesh = new THREE.Mesh(geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.name = name; this.mesh.visible = false;
  }
  begin() { this.n = 0; }
  /** Next free slot's offset, or -1 when full. */
  slot() { return this.n < this.cap ? this.n++ * this.stride : -1; }
  end() {
    this.mesh.visible = this.n > 0; this.geo.instanceCount = this.n;
    if (this.n) { this.buf.clearUpdateRanges(); this.buf.addUpdateRange(0, this.n * this.stride); this.buf.needsUpdate = true; }
  }
}

// ───────────────────────────── billboards: beads, halos, icons, health bars ─────────────────────────────
const SPRITE_VERT = /* glsl */`
  attribute vec4 aP, aC, aD, aO;
  varying vec2 vUv; varying vec4 vC, vD;
  void main() {
    vec4 mv = viewMatrix * vec4(aP.xyz, 1.0);
    vec2 q = position.xy; float c = cos(aD.z), s = sin(aD.z);
    q = vec2(q.x * c - q.y * s, q.x * s + q.y * c) * vec2(aO.x, 1.0) * aP.w + aO.yz;
    mv.xy += q; vUv = vec2(position.x + 0.5, 0.5 - position.y); vC = aC; vD = vec4(aD.xyw, aO.w);
    gl_Position = projectionMatrix * mv;
  }`;
const SPRITE_FRAG = /* glsl */`
  varying vec2 vUv; varying vec4 vC, vD;
  ${ATLAS_GLSL}
  void main() {
    if (vD.x < -0.5) {                       // health bar: vD.z = fraction, vD.w = aspect
      vec2 p = (vUv - 0.5) * vec2(vD.w, 1.0);
      float r = length(vec2(max(abs(p.x) - (vD.w * 0.5 - 0.5), 0.0), p.y));
      float body = smoothstep(0.5, 0.42, r), inner = smoothstep(0.33, 0.24, r);
      if (body < 0.01) discard;
      float fx = (p.x + vD.w * 0.5 - 0.22) / (vD.w - 0.44), lit = inner * step(fx, vD.z);
      vec3 rim = vec3(0.012, 0.018, 0.05), bg = vec3(0.05, 0.03, 0.06);
      vec3 col = mix(rim, mix(bg, vC.rgb * (0.75 + 0.5 * smoothstep(0.7, 0.2, vUv.y)), lit), inner);
      float a = body * vD.y; gl_FragColor = vec4(col * a, a);
    } else {
      vec4 t = atlasTexel(vUv, floor(vD.x + 0.5)); float a = t.a * vD.y;
      if (a < 0.003) discard;
      gl_FragColor = vec4(t.rgb * vC.rgb * a, a * (1.0 - vC.a));
    }
    #include <colorspace_fragment>
  }`;
export class Sprites extends Batch {
  constructor(cap, { overlay = false, order = 5 } = {}) {
    super(cap, ['aP', 'aC', 'aD', 'aO'], quadGeometry(), new THREE.ShaderMaterial({ uniforms: { uTex: { value: atlas() } }, vertexShader: SPRITE_VERT, fragmentShader: SPRITE_FRAG, ...PREMUL, depthTest: !overlay }), order, 'fx-sprites');
  }
  add(tile, x, y, z, size, c, boost = 1, additive = 1, alpha = 1, rot = 0, ox = 0, oy = 0, aspect = 1) {
    const o = this.slot(); if (o < 0) return; const f = this.buf.array;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = size; f[o + 4] = c.r * boost; f[o + 5] = c.g * boost; f[o + 6] = c.b * boost; f[o + 7] = additive;
    f[o + 8] = tile; f[o + 9] = alpha; f[o + 10] = rot; f[o + 11] = 0; f[o + 12] = aspect; f[o + 13] = ox; f[o + 14] = oy; f[o + 15] = aspect;
  }
  bar(x, y, z, w, h, frac, c, alpha = 1) {
    const o = this.slot(); if (o < 0) return; const f = this.buf.array;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = h; f[o + 4] = c.r; f[o + 5] = c.g; f[o + 6] = c.b; f[o + 7] = 0;
    f[o + 8] = -1; f[o + 9] = alpha; f[o + 10] = 0; f[o + 11] = frac; f[o + 12] = w / h; f[o + 13] = 0; f[o + 14] = 0; f[o + 15] = w / h;
  }
}

// ───────────────────────────── beams: anything stretched between two points ─────────────────────────────
export const B = { ribbon: 0, tracer: 1, volume: 2, bolt: 3, column: 4, gaze: 5, shaft: 6, lamp: 7 };
const BEAM_VERT = /* glsl */`
  attribute vec4 aA, aB, aC, aD;
  varying vec3 vP; varying vec4 vC, vD; varying float vLen;
  void main() {
    vec3 a = (viewMatrix * vec4(aA.xyz, 1.0)).xyz, b = (viewMatrix * vec4(aB.xyz, 1.0)).xyz;
    float k = position.x + 0.5; vec3 p = mix(a, b, k), dir = b - a;
    vec3 side = cross(dir, isOrthographic ? vec3(0.0, 0.0, -1.0) : p); float l = length(side);
    side = l > 1e-5 ? side / l : vec3(1.0, 0.0, 0.0);
    float w = mix(aA.w, aB.w, k);
    vP = vec3(k, position.y * 2.0 * w, w); vC = aC;          // y travels multiplied by width, or a tapering quad shears along its diagonal
    vD = aD; vLen = length(dir);
    vec3 q = p + side * position.y * w;
    gl_Position = projectionMatrix * vec4(q, 1.0);
    // Judge depth as if a little nearer, so a wide beam is not sliced off where its lower half would sink into the lawn.
    vec4 n = projectionMatrix * vec4(q * (1.0 - min(0.5, w * 0.75 / max(1.0, length(q)))), 1.0); gl_Position.z = n.z / n.w * gl_Position.w;
  }`;
const NOISE = /* glsl */`
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
const BEAM_FRAG = /* glsl */`
  uniform float uT;
  varying vec3 vP; varying vec4 vC, vD; varying float vLen;
  ${NOISE}
  void main() {
    float py = vP.y / max(vP.z, 1e-4), y = min(1.0, abs(py)), k = vP.x, kind = floor(vD.x + 0.5), seed = vD.y, a; vec3 c = vC.rgb;
    float soft = 1.0 - y; soft *= soft;
    if (kind < 0.5) a = smoothstep(1.0, 0.35, y) * mix(vD.z, 1.0, k);                          // ribbon: vD.z = brightness at the tail
    else if (kind < 1.5) { float t = k * k; a = (soft * soft * 1.4) * t; c = mix(c, vec3(1.6), smoothstep(0.35, 0.0, y) * t * 0.7); }
    else if (kind < 2.5) {                                                                        // volume: a cone of lit air, vD.z = heat 0..1
      float n = noise(vec2(k * vLen * 1.6 - uT * 2.4 + seed, py * 2.2 + seed)) * 0.6 + noise(vec2(k * vLen * 4.0 - uT * 4.4, py * 5.0 + seed)) * 0.4;
      float core = exp(-y * y * mix(9.0, 16.0, vD.z));
      a = (pow(1.0 - y, 1.8) * (0.25 + 0.6 * n) + core * (0.22 + vD.z * 0.5)) * smoothstep(0.0, 0.05, k) * mix(1.2, 0.7, k) * smoothstep(1.0, 0.9, k);
      c = mix(c, vec3(1.3, 1.35, 1.45), core * core * (0.12 + 0.42 * vD.z));
    } else if (kind < 3.5) { float core = smoothstep(0.24, 0.06, y); a = core + exp(-y * 4.2) * 0.42 * (1.0 - y); c = mix(c, vec3(1.5), core * 0.85); }
    else if (kind < 4.5) {                                                                        // column: k 0 at the ground, 1 aloft; vD.z = core whiteness
      float n = noise(vec2(py * 5.0 + seed, k * vLen * 1.1 - uT * 5.0)); float fine = noise(vec2(py * 16.0 + seed, k * 3.0 - uT * 2.0));
      float core = exp(-y * y * 14.0);
      a = (pow(1.0 - y, 1.3) * (0.3 + 0.55 * n + 0.35 * fine) + core * 0.95) * pow(1.0 - k, 0.7) * smoothstep(0.0, 0.015, k);
      c = mix(c, vec3(1.35, 1.5, 1.45), core * core * vD.z);
    } else if (kind < 5.5) {                                                                      // gaze: faint cone, rings of attention travelling down it
      float ring = smoothstep(0.75, 1.0, sin(k * vLen * 9.0 - uT * 9.0 + seed));
      float edge = smoothstep(1.0, 0.9, y) * smoothstep(0.72, 0.92, y);
      a = ((1.0 - y) * 0.34 + edge * 0.16 + ring * 0.34 * (1.0 - y)) * smoothstep(0.0, 0.06, k) * mix(1.0, 0.6, k) * smoothstep(1.0, 0.8, k);
    } else if (kind < 6.5) {                                                                      // shaft: moonlight falling, k 0 at the dish
      float n = noise(vec2(py * 4.0 + seed, k * 2.0 + uT * 0.5)); a = pow(1.0 - y, 1.5) * (0.55 + 0.6 * n) * (1.0 - k) * smoothstep(0.0, 0.08, k);
    } else a = pow(1.0 - y, 1.2) * pow(1.0 - k, 1.5) * smoothstep(0.0, 0.04, k);                    // lamp: headlight
    a *= vC.a; if (a < 0.002) discard;
    gl_FragColor = vec4(c * a, a * vD.w);
    #include <colorspace_fragment>
  }`;
export class Beams extends Batch {
  constructor(cap, order = 6) {
    super(cap, ['aA', 'aB', 'aC', 'aD'], quadGeometry(), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, side: THREE.DoubleSide, ...PREMUL }), order, 'fx-beams');
  }
  /** opaque: 0 purely additive .. 1 covers what is behind it. */
  add(kind, ax, ay, az, wa, bx, by, bz, wb, c, boost = 1, alpha = 1, param = 0, seed = 0, opaque = 0) {
    const o = this.slot(); if (o < 0) return; const f = this.buf.array;
    f[o] = ax; f[o + 1] = ay; f[o + 2] = az; f[o + 3] = wa; f[o + 4] = bx; f[o + 5] = by; f[o + 6] = bz; f[o + 7] = wb;
    f[o + 8] = c.r * boost; f[o + 9] = c.g * boost; f[o + 10] = c.b * boost; f[o + 11] = alpha;
    f[o + 12] = kind; f[o + 13] = seed; f[o + 14] = param; f[o + 15] = opaque;
  }
}

// ───────────────────────────── decals: drawings on the lawn ─────────────────────────────
export const D = { soft: 0, smile: 1, glare: 2, wheel: 3, shirts: 4, ward: 5, scallop: 6, hero: 7, court: 8 };
const DECAL_VERT = /* glsl */`
  attribute vec4 aP, aC, aD;
  varying vec2 vP; varying vec4 vC, vD;
  void main() {
    vP = position.xy * 2.0; vC = aC; vD = aD;
    // Oriented to whoever is looking, so that a smile is never upside down.
    vec2 right = normalize(vec2(viewMatrix[0][0], viewMatrix[2][0]) + vec2(1e-5, 0.0)), up = vec2(right.y, -right.x);
    vec2 q = right * vP.x + up * vP.y;
    gl_Position = projectionMatrix * viewMatrix * vec4(aP.x + q.x * aP.w, aP.y, aP.z + q.y * aP.w, 1.0);
  }`;
const DECAL_FRAG = /* glsl */`
  uniform float uT;
  varying vec2 vP; varying vec4 vC, vD;
  ${NOISE}
  float ring(float r, float at, float w) { return smoothstep(w, 0.0, abs(r - at)); }
  void main() {
    float r = length(vP), th = atan(vP.y, vP.x), kind = floor(vD.x + 0.5), age = vD.y, left = vD.z, a = 0.0, cover = 0.0; vec3 c = vC.rgb;
    if (r > 1.0) discard;
    float rim = smoothstep(1.0, 0.9, r);
    if (kind < 0.5) a = (1.0 - r) * (1.0 - r);
    else if (kind < 1.5) {                                                   // the smile
      float open = 1.0 - pow(1.0 - clamp(age / 0.45, 0.0, 1.0), 3.0), R = r / max(open, 0.01);
      float rays = 0.5 + 0.5 * cos(th * 24.0 + uT * 0.7), rays2 = 0.5 + 0.5 * cos(th * 12.0 - uT * 0.45);
      float sun = smoothstep(0.42, 0.5, R) * smoothstep(1.0, 0.45, R) * (smoothstep(0.35, 0.65, rays) * 0.55 + smoothstep(0.4, 0.7, rays2) * 0.35);
      a = sun + (1.0 - r) * 0.28 + ring(R, 0.44, 0.022) * 0.9 + ring(R, 0.485, 0.01) * 0.6 + ring(R, 0.965, 0.014) * 0.8;
      vec2 p = vP / max(open, 0.01);
      // crescent: inside the lower circle, outside the higher one
      float show = smoothstep(0.15, 0.5, age) * mix(0.45, 1.0, smoothstep(2.6, 1.4, age));
      float cres = smoothstep(0.012, -0.012, length(p - vec2(0.0, 0.05)) - 0.30) * smoothstep(-0.012, 0.012, length(p - vec2(0.0, 0.21)) - 0.33);
      a += cres * show * 1.5; c = mix(c, vec3(1.8, 1.45, 0.8), cres * show * 0.75);
      a *= smoothstep(0.0, 0.6, left);
    } else if (kind < 2.5) {                                                 // the green light, where it stands
      float rays = noise(vec2(th * 5.0 + uT * 0.6, 3.0)) * 0.6 + noise(vec2(th * 13.0 - uT, r * 2.0)) * 0.4;
      a = pow(1.0 - r, 2.0) * 0.9 + (1.0 - r) * rays * 0.55 + rim * ring(fract(r * 2.0 - uT * 1.1), 0.5, 0.16) * 0.32 * (1.0 - r) + ring(r, 0.95, 0.02) * 0.55;
      c = mix(c, vec3(1.0, 1.5, 1.2), pow(1.0 - r, 6.0) * 0.8);
    } else if (kind < 3.5) {                                                 // catherine wheel
      float sp = th * 5.0 + r * 7.5 + uT * 11.0, arm = pow(0.5 + 0.5 * cos(sp), 3.0);
      float f = noise(vec2(th * 4.0 + uT * 5.0, r * 6.0 - uT * 3.0)) * 0.6 + noise(vec2(th * 11.0 + uT * 9.0, r * 14.0)) * 0.5;
      a = arm * (0.35 + f) * rim * smoothstep(0.02, 0.2, r) + f * 0.42 * rim * (0.4 + r) + ring(r, 0.93, 0.05) * (0.3 + f * 0.6) + exp(-r * 9.0);
      a *= 0.8; c = mix(vec3(0.85, 0.07, 0.01), mix(vec3(1.25, 0.33, 0.03), vec3(1.7, 1.0, 0.3), smoothstep(0.75, 1.3, a)), smoothstep(0.15, 0.75, a)); cover = 0.75;
      a *= smoothstep(0.0, 0.5, left) * smoothstep(0.0, 0.15, age);
    } else if (kind < 4.5) {                                                 // such beautiful shirts: a pastel parasol
      float seg = floor((th + 3.14159) / 6.28318 * 16.0 + uT * 0.12), m = mod(seg, 4.0);
      vec3 pc = m < 0.5 ? vec3(1.0, 0.21, 0.13) : m < 1.5 ? vec3(0.38, 0.77, 0.16) : m < 2.5 ? vec3(0.47, 0.33, 1.0) : vec3(1.0, 0.46, 0.15);
      float lobe = 0.93 + 0.05 * abs(cos((th + 3.14159 + uT * 0.12 * 6.28318 / 16.0) * 8.0));
      float band = smoothstep(lobe, lobe - 0.02, r) * smoothstep(0.66, 0.92, r);
      a = band * 0.5 + ring(r, lobe - 0.015, 0.02) * 0.8 + ring(r, 0.80, 0.008) * 0.4 + smoothstep(1.0, 0.0, r) * 0.13; c = pc; cover = 0.35;
      a *= smoothstep(0.0, 0.5, left) * smoothstep(0.0, 0.3, age);
    } else if (kind < 5.5) {                                                 // the chaperone's ward
      float dots = smoothstep(0.3, 0.7, 0.5 + 0.5 * cos(th * 36.0 + uT)); a = ring(r, 0.96, 0.02) * 0.8 + ring(r, 0.9, 0.025) * dots * 0.7 + smoothstep(0.5, 1.0, r) * 0.12;
    } else if (kind > 6.5 && kind < 7.5) {                                   // Mr. Gatsby stands here: a green ring edged in ink, eight small rays, legible on pale road and dark lawn alike
      float t = th + uT * 0.5, line = ring(r, 0.70, 0.085), rayw = smoothstep(0.80, 0.94, cos(t * 8.0)) * smoothstep(0.99, 0.95, r) * smoothstep(0.80, 0.84, r);
      float edge = smoothstep(0.62, 0.52, r), lit = clamp(line * 1.5 + rayw * 1.4, 0.0, 1.0), ink = max(ring(r, 0.70, 0.19), smoothstep(0.62, 0.86, cos(t * 8.0)) * smoothstep(1.0, 0.94, r) * smoothstep(0.7, 0.8, r));
      a = max(lit, max(ink * 0.72, edge * (0.20 + 0.10 * sin(uT * 2.2)))); c = mix(mix(vec3(0.004, 0.03, 0.03), c * 0.55, edge), c * 1.25, lit); cover = 1.0;
    } else if (kind > 7.5) {                                                  // a principal is holding court: a slow dark sunburst with a double rim in his colour
      float t = th - uT * 0.22, fan = smoothstep(-0.12, 0.12, cos(t * 12.0)) * smoothstep(0.42, 0.66, r) * smoothstep(0.88, 0.84, r);
      float rims = clamp(ring(r, 0.93, 0.045) * 1.4 + ring(r, 0.845, 0.022) * 1.2, 0.0, 1.0), pulse = 0.85 + 0.15 * sin(uT * 3.0);
      a = max(rims, max(fan * 0.72, smoothstep(0.95, 0.7, r) * 0.5)); c = mix(vec3(0.012, 0.006, 0.02), c * 1.15 * pulse, clamp(rims + fan * 0.55, 0.0, 1.0)); cover = 1.0;
    } else {                                                                  // the downbeat: a scalloped wave leaving the bandstand; age 0..1
      float e = 1.0 - pow(1.0 - age, 2.2), sc = 0.035 * abs(sin(th * 12.0));
      float q = r - e * 0.97 + sc; a = smoothstep(0.03, 0.0, abs(q)) + smoothstep(0.018, 0.0, abs(q + 0.075)) * 0.6 + smoothstep(-0.3, 0.0, q) * step(q, 0.0) * 0.1; a *= (1.0 - age) * smoothstep(1.0, 0.97, r);
    }
    a *= vC.a; if (a < 0.002) discard;
    gl_FragColor = vec4(c * a, clamp(a, 0.0, 1.0) * max(cover, vD.w));
    #include <colorspace_fragment>
  }`;
export class Decals extends Batch {
  constructor(cap, order = 3) {
    super(cap, ['aP', 'aC', 'aD'], quadGeometry(), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 } }, vertexShader: DECAL_VERT, fragmentShader: DECAL_FRAG, side: THREE.DoubleSide, ...PREMUL, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), order, 'fx-decals');
  }
  add(kind, x, y, z, r, c, boost = 1, alpha = 1, age = 1, left = 1, cover = 0) {
    const o = this.slot(); if (o < 0) return; const f = this.buf.array;
    f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = r; f[o + 4] = c.r * boost; f[o + 5] = c.g * boost; f[o + 6] = c.b * boost; f[o + 7] = alpha;
    f[o + 8] = kind; f[o + 9] = age; f[o + 10] = left; f[o + 11] = cover;
  }
}
