// The camera: frames the whole board at any aspect (turning the map lengthwise on a tall screen), then pans, zooms and turns with a little weight behind it.
import { THREE } from '../kit.js';

const DEG = Math.PI / 180, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createCamera(getInsets) {
  const cam = new THREE.PerspectiveCamera(35, 1, 0.5, 600);
  const goal = { x: 13.5, z: 8.5, zoom: 1, yaw: 0 }, cur = { x: 13.5, z: 8.5, zoom: 1, yaw: 0 };
  let W = 1, H = 1, bw = 28, bh = 18, home = { x: 13.5, z: 8.5, dist: 45, yaw: 0 }, trauma = 0, shakeOn = true, time = 0, mode = 'play', intro = 0, introLen = 1, before = null;
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // the closer you lean in, the lower you stoop
  const pitchOf = z => (52 - 17 * clamp(Math.log(z) / Math.log(3.6), 0, 1) + 2 * clamp(1 - z, 0, 1)) * DEG;
  const place = (x, z, yaw, dist, pitch) => { const c = Math.cos(pitch); eye.set(x + Math.sin(yaw) * c * dist, Math.sin(pitch) * dist, z + Math.cos(yaw) * c * dist); look.set(x, 0, z); };

  /** Smallest distance (and centre) that puts the whole board inside the part of the screen the HUD leaves free. */
  function solve(yaw) {
    const ins = getInsets(W, H), t = Math.tan(17.5 * DEG), asp = W / H, pitch = pitchOf(1);
    const L = ins.l / W * 2 - 1, Rr = 1 - ins.r / W * 2, B = ins.b / H * 2 - 1, T = 1 - ins.t / H * 2;
    const s = Math.sin(yaw), c = Math.cos(yaw), fwd = [-s, -c], right = [c, -s];   // on the ground: away from the camera, and to its right
    const pts = []; for (const [x, z] of [[-0.9, -0.9], [bw - 0.1, -0.9], [-0.9, bh - 0.1], [bw - 0.1, bh - 0.1]]) for (const y of [0, 1.1]) { const dx = x - (bw - 1) / 2, dz = z - (bh - 1) / 2; pts.push([dx * right[0] + dz * right[1], y, dx * fwd[0] + dz * fwd[1]]); }
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const box = (d, ox, of) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { const X = p[0] - ox, F = p[2] - of, dep = d + F * cp - p[1] * sp, Y = F * sp + p[1] * cp, nx = X / (dep * t * asp), ny = Y / (dep * t); x0 = Math.min(x0, nx); x1 = Math.max(x1, nx); y0 = Math.min(y0, ny); y1 = Math.max(y1, ny); } return [x0, x1, y0, y1]; };
    let lo = 8, hi = 260, ox = 0, of = 0;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2; let q; ox = of = 0;
      for (let k = 0; k < 7; k++) { q = box(d, ox, of); ox += ((q[0] + q[1]) / 2 - (L + Rr) / 2) * d * t * asp; of += ((q[2] + q[3]) / 2 - (B + T) / 2) * d * t / sp; }
      q = box(d, ox, of); if (q[1] - q[0] <= Rr - L && q[3] - q[2] <= T - B) hi = d; else lo = d;
    }
    return { dist: hi, yaw, x: (bw - 1) / 2 + right[0] * ox + fwd[0] * of, z: (bh - 1) / 2 + right[1] * ox + fwd[1] * of };
  }
  /** steady: do not turn the board round, though it would now fit better the other way. Nobody asked for that by opening a drawer. */
  function refit(steady) {
    const p = solve(0), q = solve(Math.PI / 2), was = home; home = steady ? (was.yaw ? q : p) : q.dist * 1.12 < p.dist ? q : p; home.set = true;
    if (goal.zoom < 1.05 || !was.set) { goal.x = home.x; goal.z = home.z; }
    else if (was.yaw !== home.yaw) {      // turned over while leaning in: the same piece of lawn, as close, the other way up
      const mx = (bw - 1) / 2, mz = (bh - 1) / 2, x = goal.x - (was.x - mx) / goal.zoom, z = goal.z - (was.z - mz) / goal.zoom;
      goal.x = x + (home.x - mx) / goal.zoom; goal.z = z + (home.z - mz) / goal.zoom; bound();
    }
    return home;
  }
  const bound = () => { const k = clamp((goal.zoom - 1) / 0.9, 0, 1), mx = 2 + (bw / 2 - 1) * k, mz = 2 + (bh / 2 - 0.5) * k; goal.x = clamp(goal.x, home.x - mx, home.x + mx); goal.z = clamp(goal.z, home.z - mz, home.z + mz); };
  function apply(dt) {
    const zoom = cur.zoom, p = pitchOf(zoom), yaw = home.yaw + cur.yaw; let dist = home.dist / zoom, x = cur.x, z = cur.z, pitch = p, y = yaw;
    if (intro > 0) { // arrive low over the water and rise to take the room in
      intro = Math.max(0, intro - dt); const k = 1 - intro / introLen, e = 1 - Math.pow(1 - k, 3); pitch = p * (0.24 + 0.76 * e); dist *= 0.62 + 0.38 * e; y += (1 - e) * 0.62; z += (1 - e) * 1.5;
    }
    place(x, z, y, dist, pitch);
    if (trauma > 0) { trauma = Math.max(0, trauma - dt * 1.5); if (shakeOn) { const k = trauma * trauma * dist * 0.012; eye.x += Math.sin(time * 61) * k; eye.y += Math.sin(time * 53 + 1) * k; look.x += Math.sin(time * 47 + 2) * k * 0.7; look.z += Math.sin(time * 71 + 4) * k * 0.7; } }
    cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(look); cam.updateMatrixWorld(); return dist;
  }
  const ground = (cx, cy, out) => { ndc.set(cx / W * 2 - 1, 1 - cy / H * 2); ray.setFromCamera(ndc, cam); const r = ray.ray; if (r.direction.y > -0.02) return null; return out.copy(r.origin).addScaledVector(r.direction, -r.origin.y / r.direction.y); };
  /** Where a point of the screen will fall on the lawn once the camera has finished getting there. {x, z}, or null for the sky. */
  function under(q, cx, cy) {
    const p = pitchOf(q.zoom), y = home.yaw + q.yaw, d = home.dist / q.zoom, t = Math.tan(cam.fov * DEG / 2), nx = (cx / W * 2 - 1) * t * W / H, ny = (1 - cy / H * 2) * t;
    const s = Math.sin(y), c = Math.cos(y), cp = Math.cos(p), sp = Math.sin(p), drop = sp - ny * cp; if (drop < 0.02) return null;
    const k = d * sp / drop, F = k * (cp + ny * sp) - cp * d, R = k * nx; return { x: q.x - s * F + c * R, z: q.z - c * F - s * R };
  }

  const api = {
    cam, ray, ground, dist: 45,
    get home() { return home; }, get zoomed() { return cur.zoom; }, get mode() { return mode; }, get introing() { return intro > 0; },
    size(w, h) { const same = Math.abs(w - W) < 40 && w > h === W > H; W = w; H = h; cam.aspect = w / h; cam.updateProjectionMatrix(); refit(same); },      // a browser's address bar comes and goes; that is not the phone being turned
    refit,
    play(map, sweep) { mode = 'play'; before = null; cam.fov = 35; cam.updateProjectionMatrix(); bw = map.w; bh = map.h; refit(); goal.x = cur.x = home.x; goal.z = cur.z = home.z; goal.zoom = cur.zoom = 1; goal.yaw = cur.yaw = 0; intro = introLen = sweep || 0.0001; },
    film() { mode = 'film'; },
    settle() { intro = Math.min(intro, 0.0001); },
    update(dt, fast) {
      time += fast;
      if (mode !== 'play') return;
      for (const k of ['x', 'z', 'zoom']) cur[k] = damp(cur[k], goal[k], 11, fast); cur.yaw = damp(cur.yaw, goal.yaw, 9, fast);
      api.dist = apply(fast);
    },
    // public controls (contract)
    pan(dx, dy) {
      if (mode !== 'play') return; intro = Math.min(intro, 0.25);
      // move so that the ground under the finger stays under the finger
      if (ground(W / 2, H / 2, a) && ground(W / 2 + dx, H / 2 + dy, b)) { goal.x += a.x - b.x; goal.z += a.z - b.z; } bound();
    },
    zoom(f) { if (mode !== 'play' || !(f > 0)) return; intro = Math.min(intro, 0.25); goal.zoom = clamp(goal.zoom * f, 0.82, 4.2); if (goal.zoom <= 1) { const k = 0.25; goal.x += (home.x - goal.x) * k; goal.z += (home.z - goal.z) * k; } bound(); },
    rotate(r) { if (mode !== 'play') return; goal.yaw += r; if (Math.abs(goal.yaw) > Math.PI * 2) { const w = wrap(goal.yaw); cur.yaw += w - goal.yaw; goal.yaw = w; } },
    focus(x, y, zoom) { if (mode !== 'play') return; if (zoom) goal.zoom = clamp(zoom, 0.82, 4.2); goal.x = x; goal.z = y; bound(); },
    reset() { goal.x = home.x; goal.z = home.z; goal.zoom = 1; goal.yaw = 0; },
    // ── for fingers, which expect the lawn to stay where they are holding it
    /** The ground under (x0,y0) goes to (x1,y1) while the zoom changes by f. Stiff: at once, with no weight behind it. */
    move(f, x0, y0, x1, y1, stiff) {
      if (mode !== 'play' || !(f > 0)) return; intro = Math.min(intro, 0.25);
      const ox = goal.x, oz = goal.z, z = goal.zoom, p = under(goal, x0, y0); goal.zoom = clamp(z * f, 0.82, 4.2); const q = under(goal, x1, y1);
      if (p && q) { goal.x += p.x - q.x; goal.z += p.z - q.z; }
      bound(); if (stiff) { cur.x += goal.x - ox; cur.z += goal.z - oz; cur.zoom *= goal.zoom / z; }
      if (f < 1 && goal.zoom <= 1) { goal.x += (home.x - goal.x) * 0.25; goal.z += (home.z - goal.z) * 0.25; }
    },
    /** Whatever the camera was on its way to, it stops here. */
    hold() { if (mode === 'play') Object.assign(goal, cur); },
    /** Closer, with (x, y) in the middle of what the HUD leaves free, remembering how things stood. leave() puts them back; stay() forgets. */
    lean(x, y, zoom) {
      if (mode !== 'play') return; if (!before) before = { ...goal, dist: home.dist, turn: home.yaw };
      goal.zoom = clamp(zoom, 0.82, 4.2); goal.x = x + (home.x - (bw - 1) / 2) / goal.zoom; goal.z = y + (home.z - (bh - 1) / 2) / goal.zoom; bound();
    },
    leave() { const q = before; before = null; if (!q || mode !== 'play') return; if (q.zoom < 1.05 || q.turn !== home.yaw || Math.abs(q.dist - home.dist) > 2) { goal.x = home.x; goal.z = home.z; goal.zoom = 1; } else { goal.x = q.x; goal.z = q.z; goal.zoom = q.zoom; } },
    stay() { before = null; }, get leaning() { return !!before; },
    /** css px across a tile in the middle of the screen, once settled; and at arm's length. */
    get tile() { return H / (2 * Math.tan(17.5 * DEG)) / home.dist * goal.zoom; }, get closeness() { return goal.zoom; },
    shake(n = 0.4) { trauma = Math.min(1, trauma + n); }, set shaking(v2) { shakeOn = v2; },
    project(x, y, h, out) { v.set(x, h || 0, y).project(cam); out.x = (v.x + 1) / 2 * W; out.y = (1 - v.y) / 2 * H; out.behind = v.z > 1 || v.z < -1; return out; },
  };
  return api;
}

/** The title's little film: three long takes over the bay, with a dip to dark between them. Portrait screens stand further back. */
export function createFilm(cam, map, green) {
  const hq = map.hq, h = new THREE.Vector3(hq.x + (hq.w - 1) / 2, 1.5, hq.y + (hq.h - 1) / 2), p = new THREE.Vector3(), l = new THREE.Vector3(), g = green || new THREE.Vector3(52, 2.3, 8);
  const SHOTS = [
    { t: 30, moon: [-1, 0.165, -0.17], moonR: 0.105, from: [47, 1.7, 14.5], to: [28, 3.0, 11.2], look0: [h.x + 6, 4.6, h.z - 1.5], look1: [h.x + 3, 3.4, h.z - 0.5], fov: [30, 33] },
    { t: 24, moon: [0.97, 0.175, -0.02], moonR: 0.095, from: [20.4, 2.5, 3.6], to: [23.4, 2.0, 7.4], look0: [g.x, 5.2, g.z - 3.5], look1: [g.x, 4.0, g.z - 1.5], fov: [33, 25] },
    { t: 26, moon: [-0.62, 0.135, -0.86], moonR: 0.10, from: [12.5, 2.6, 21], to: [17, 4.4, 17], look0: [h.x + 0.8, 3.7, h.z - 1], look1: [h.x + 0.4, 3.5, h.z], fov: [32, 32] },
  ];
  let i = 0, t = 0;
  return {
    seek(k, sec) { i = k % SHOTS.length; t = sec; },
    /** advances; returns {shot, fade 0..1} */
    step(dt) {
      t += dt; let s = SHOTS[i]; if (t > s.t) { t = 0; i = (i + 1) % SHOTS.length; s = SHOTS[i]; }
      const k = t / s.t, e = k * k * (3 - 2 * k) * 0.6 + k * 0.4, tall = Math.max(1, 1.15 / cam.aspect);
      p.set(s.from[0] + (s.to[0] - s.from[0]) * e, s.from[1] + (s.to[1] - s.from[1]) * e + Math.sin(t * 0.4) * 0.05, s.from[2] + (s.to[2] - s.from[2]) * e);
      l.set(s.look0[0] + (s.look1[0] - s.look0[0]) * e, s.look0[1] + (s.look1[1] - s.look0[1]) * e, s.look0[2] + (s.look1[2] - s.look0[2]) * e);
      cam.fov = Math.min(58, (s.fov[0] + (s.fov[1] - s.fov[0]) * e) * (0.55 + 0.45 * tall)); cam.updateProjectionMatrix();
      cam.position.copy(p); cam.lookAt(l); cam.updateMatrixWorld();
      return { shot: s, fade: Math.max(0, 1 - t / 1.6, 1 - (s.t - t) / 1.2) };
    },
  };
}
