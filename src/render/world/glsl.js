// Shared shader chunks and the few small textures everything samples: tileable noise, tileable ripple normals, and the shoreline distance field.
import { THREE, seeded } from '../kit.js';

/** GLSL: the moon as a function of a direction, used by the sky, the Sound and anything else that wants to see it. */
export const MOON_GLSL = /* glsl */`
uniform vec3 uMoonDir; uniform float uMoonR; uniform float uMoonPhase; uniform vec3 uMoonCol; uniform sampler2D uNoise;
vec2 moonUV(vec3 d) { vec3 r = normalize(cross(vec3(0., 1., 0.), uMoonDir)), u = cross(uMoonDir, r); return vec2(-dot(d, r), dot(d, u)) / uMoonR; }
/** rgb = light, a = coverage of the disc */
vec4 moonDisc(vec3 d, float soft) {
  if (dot(d, uMoonDir) < 0.) return vec4(0.);
  vec2 p = moonUV(d); float r = length(p), a = 1. - smoothstep(1. - soft, 1. + soft, r);
  if (a <= 0.) return vec4(0.);
  vec3 n = vec3(p, sqrt(max(0., 1. - min(1., r * r))));
  float ph = uMoonPhase * 6.2831853, lit = smoothstep(-.06, .22, dot(n, vec3(sin(ph), 0., -cos(ph))));
  // the seas, roughly where they really are, with ragged edges; bright rays from a crater in the south
  float n1 = texture2D(uNoise, p * .22 + .43).r - .5, fine = texture2D(uNoise, p * .8 + .1).g; vec2 q = p + vec2(n1, texture2D(uNoise, p * .22 + .81).r - .5) * .30 + (vec2(fine, texture2D(uNoise, p * .8 + .6).g) - .5) * .16;
  #define SEA(X, Y, R) smoothstep(R * 1.12, R * .42, length(q - vec2(X, Y)))
  float m = max(max(max(SEA(-.34, .42, .36), SEA(.12, .46, .24)), max(SEA(.36, .24, .24), SEA(.58, .30, .13))), max(max(SEA(-.52, .02, .38), SEA(-.30, -.36, .24)), max(SEA(.44, -.06, .18), SEA(.02, .16, .13))));
  vec2 ty = p - vec2(-.08, -.66); float tr = length(ty), rays = smoothstep(.6, .95, texture2D(uNoise, vec2(atan(ty.y, ty.x) * .32, .3)).g * 1.35) * exp(-tr * 2.4) + exp(-tr * tr * 160.);
  float sea = 1. - m * .82, s = mix(.50, .94, sea) * mix(.90, 1.05, fine) * mix(.74, 1., n.z) + rays * .16;
  vec3 c = uMoonCol * mix(vec3(.86, .92, 1.10), vec3(1.08, 1., .88), sea) * (s * lit * .92 + .05) + uMoonCol * smoothstep(.93, .985, r) * .16;
  return vec4(c, a);
}
`;

/** GLSL: fake lights that streak on wet things. Define NL before including. */
export const LIGHTS_GLSL = /* glsl */`
uniform vec4 uLight[NL]; uniform vec3 uLightCol[NL];
vec3 wetGlints(vec3 P, vec3 n, vec3 V, float shin) {
  vec3 c = vec3(0.);
  for (int i = 0; i < NL; i++) {
    vec3 L = uLight[i].xyz - P; float d2 = dot(L, L); vec3 H = normalize(V + L * inversesqrt(d2));
    c += uLightCol[i] * uLight[i].w * pow(max(dot(n, H), 0.), shin) / (1. + d2 * .012);
  }
  return c;
}
vec3 lightSpill(vec3 P) {
  vec3 c = vec3(0.);
  for (int i = 0; i < NL; i++) { vec3 L = uLight[i].xyz - P; c += uLightCol[i] * uLight[i].w / (1. + dot(L, L) * 1.1); }
  return c;
}
`;

const N = 256;
let _tex = null;
/** {noise, ripple}: noise.r = soft fbm, .g = finer fbm, .b = grain, .a = ridged. ripple.rg = slope of a fourth fbm. All tile. */
export function noiseTextures() {
  if (_tex) return _tex;
  const R = seeded(77);
  const fbm = (base, oct, ridged) => {
    const out = new Float32Array(N * N); let amp = 1, tot = 0;
    for (let o = 0, f = base; o < oct; o++, f *= 2, amp *= 0.52) {
      const g = new Float32Array(f * f); for (let i = 0; i < g.length; i++) g[i] = R();
      tot += amp;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N * f, v = y / N * f, x0 = u | 0, y0 = v | 0; let a = u - x0, b = v - y0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const x1 = (x0 + 1) % f, y1 = (y0 + 1) % f;
        let q = (g[y0 * f + x0] * (1 - a) + g[y0 * f + x1] * a) * (1 - b) + (g[y1 * f + x0] * (1 - a) + g[y1 * f + x1] * a) * b;
        if (ridged) q = 1 - Math.abs(q * 2 - 1);
        out[y * N + x] += q * amp;
      }
    }
    let lo = 9, hi = -9; for (const q of out) { lo = Math.min(lo, q); hi = Math.max(hi, q); }
    for (let i = 0; i < out.length; i++) out[i] = (out[i] - lo) / (hi - lo);
    return out;
  };
  const a = fbm(4, 6), b = fbm(12, 4), d = fbm(5, 5, true), h = fbm(6, 5);
  const px = new Uint8Array(N * N * 4), rp = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, j = i * 4;
    px[j] = a[i] * 255; px[j + 1] = b[i] * 255; px[j + 2] = R() * 255; px[j + 3] = d[i] * 255;
    const sx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], sy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x];
    rp[j] = Math.max(0, Math.min(255, 128 + sx * 1400)); rp[j + 1] = Math.max(0, Math.min(255, 128 + sy * 1400)); rp[j + 2] = h[i] * 255; rp[j + 3] = 255;
  }
  const mk = data => {
    const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
  };
  return (_tex = { noise: mk(px), ripple: mk(rp) });
}

/** Cheap smooth value noise on the CPU, for coastlines and hills. */
export function vnoise(x, y) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const x0 = Math.floor(x), y0 = Math.floor(y); let a = x - x0, b = y - y0; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  return (h(x0, y0) * (1 - a) + h(x0 + 1, y0) * a) * (1 - b) + (h(x0, y0 + 1) * (1 - a) + h(x0 + 1, y0 + 1) * a) * b;
}

// ───────────────────────── The shoreline ─────────────────────────
const X0 = -44, Z0 = -40, W = 116, H = 100, RES = 4;    // region covered, in tiles; samples per tile
/**
 * Signed distance to the water's edge (tiles; > 0 out in the water), with the map's corners rounded and its coast continued, wandering, past the board.
 * -> { any, at(x,z), tex, rect:[x0,z0,w,h] }
 */
export function shoreField(map) {
  let any = false;
  for (const r of map.under) if (r.includes('water')) any = true;
  if (!any) return { any, at: () => -9, tex: null, rect: [X0, Z0, W, H], dispose() {} };
  const w = W * RES, h = H * RES, mask = new Float32Array(w * h);
  const out = (v, a, b) => (v < a ? a - v : v > b ? v - b : 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let x = X0 + (i + 0.5) / RES, z = Z0 + (j + 0.5) / RES;
    const o = Math.min(1, Math.max(out(x, -0.5, map.w - 0.5), out(z, -0.5, map.h - 0.5)) / 5);   // 0 on the board, 1 well away from it
    const k = 0.1 + o * 5; x += (vnoise(x * 0.23 + 9, z * 0.23) - 0.5) * k; z += (vnoise(x * 0.23, z * 0.23 + 31) - 0.5) * k;
    const tx = Math.max(0, Math.min(map.w - 1, Math.round(x))), ty = Math.max(0, Math.min(map.h - 1, Math.round(z)));
    mask[j * w + i] = map.under[ty][tx] === 'water' ? 1 : 0;
  }
  // soften, so tile corners become curves
  const tmp = new Float32Array(w * h);
  for (let pass = 0; pass < 3; pass++) {
    const r = 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 0; for (let k = -r; k <= r; k++) v += mask[j * w + Math.max(0, Math.min(w - 1, i + k))]; tmp[j * w + i] = v / (2 * r + 1); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let v = 0; for (let k = -r; k <= r; k++) v += tmp[Math.max(0, Math.min(h - 1, j + k)) * w + i]; mask[j * w + i] = v / (2 * r + 1); }
  }
  const inside = mask.map(v => (v > 0.52 ? 0 : 1e9)), outside = mask.map(v => (v > 0.52 ? 1e9 : 0));
  edt(inside, w, h); edt(outside, w, h);
  const sd = new Float32Array(w * h), half = new Uint16Array(w * h);
  for (let i = 0; i < sd.length; i++) sd[i] = (Math.sqrt(outside[i]) - Math.sqrt(inside[i])) / RES;
  // one light blur hides the lattice in the distance field
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; tmp[q] = (sd[q] * 4 + (sd[q - 1] + sd[q + 1] + sd[q - w] + sd[q + w]) * 2 + sd[q - w - 1] + sd[q - w + 1] + sd[q + w - 1] + sd[q + w + 1]) / 16; }
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) sd[j * w + i] = tmp[j * w + i];
  for (let i = 0; i < sd.length; i++) half[i] = THREE.DataUtils.toHalfFloat(sd[i]);
  const tex = new THREE.DataTexture(half, w, h, THREE.RedFormat, THREE.HalfFloatType); tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const at = (x, z) => {
    const u = Math.max(0, Math.min(w - 1.001, (x - X0) * RES - 0.5)), v = Math.max(0, Math.min(h - 1.001, (z - Z0) * RES - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * w + i;
    return (sd[q] * (1 - a) + sd[q + 1] * a) * (1 - b) + (sd[q + w] * (1 - a) + sd[q + w + 1] * a) * b;
  };
  return { any, at, tex, rect: [X0, Z0, W, H], dispose() { tex.dispose(); } };
}
/** Felzenszwalb squared Euclidean distance transform, in place. */
function edt(f, w, h) {
  const n = Math.max(w, h), d = new Float64Array(n), g = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  const run = (len, get, set) => {
    for (let i = 0; i < len; i++) g[i] = get(i);
    let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
    for (let q = 1; q < len; q++) {
      let s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
      while (s <= z[k] && k > 0) { k--; s = ((g[q] + q * q) - (g[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
      if (s <= z[k]) { v[k] = q; z[k + 1] = 1e20; continue; }
      k++; v[k] = q; z[k] = s; z[k + 1] = 1e20;
    }
    k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) * (q - v[k]) + g[v[k]]; }
    for (let i = 0; i < len; i++) set(i, d[i]);
  };
  for (let x = 0; x < w; x++) run(h, i => f[i * w + x], (i, q) => { f[i * w + x] = q; });
  for (let y = 0; y < h; y++) run(w, i => f[y * w + i], (i, q) => { f[y * w + i] = q; });
}

/** A flat grid in xz with fine cells near the board and coarse ones toward the horizon. */
export function stretchedGrid(x0, x1, z0, z1, fine, fx0, fx1, fz0, fz1) {
  const line = (a, b, f0, f1) => {
    const o = []; for (let v = f0; v <= f1 + 1e-6; v += fine) o.push(v);
    let st = fine; for (let v = f0 - st; v > a; v -= st) { o.unshift(v); st *= 1.28; } o.unshift(a);
    st = fine; for (let v = o[o.length - 1] + st; v < b; v += st) { o.push(v); st *= 1.28; } o.push(b);
    return o;
  };
  const xs = line(x0, x1, fx0, fx1), zs = line(z0, z1, fz0, fz1), nx = xs.length, nz = zs.length;
  const pos = new Float32Array(nx * nz * 3), idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let p = 0, q = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { pos[p++] = xs[i]; pos[p++] = 0; pos[p++] = zs[j]; }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
