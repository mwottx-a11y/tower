// Paints the chapter's ground decal: the road with its kerbs and tyre wear, forecourt, flower beds, ash scorch, lane paint.
// Two canvases: `color` (rgba, laid over the procedural lawn) and `mask` (r = road, g = ember glow, b = wet).
import { THREE, seeded } from '../kit.js';

export const DECAL = { x: -10, z: -10, w: 48, h: 38 };
const css = h => '#' + (h >>> 0).toString(16).padStart(6, '0');
const rgba = (h, a) => `rgba(${(h >> 16) & 255},${(h >> 8) & 255},${h & 255},${a})`;

export function paintGround(map, T, ppt) {
  const mk = p => { const c = document.createElement('canvas'); c.width = DECAL.w * p; c.height = DECAL.h * p; const g = c.getContext('2d'); g.scale(p, p); g.translate(-DECAL.x, -DECAL.z); g.lineJoin = g.lineCap = 'round'; return [c, g]; };
  const [color, g] = mk(ppt), [mask, m] = mk(14);
  m.save(); m.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#000'; m.fillRect(0, 0, mask.width, mask.height); m.restore(); m.globalCompositeOperation = 'lighter';
  const R = seeded(map.key.length * 97 + 5), px = 1 / ppt;
  const at = (x, y) => (y >= 0 && y < map.h && x >= 0 && x < map.w ? map.tiles[y][x] : 'out');
  const under = (x, y) => map.under[Math.max(0, Math.min(map.h - 1, y))][Math.max(0, Math.min(map.w - 1, x))];

  // ── the road, as smooth-cornered polylines that run on past the edge of the map
  const hq = map.hq, lines = map.paths.map(p => {
    const pts = p.pts.map(q => q.slice()), s0 = p.seg[0], edge = pts[0][0] <= 0 || pts[0][0] >= map.w - 1 || pts[0][1] <= 0 || pts[0][1] >= map.h - 1;
    if (edge && under(pts[0][0], pts[0][1]) !== 'water') pts[0] = [pts[0][0] - s0.dx * 9.5, pts[0][1] - s0.dy * 9.5];
    const L = pts[pts.length - 1], sl = p.seg[p.seg.length - 1]; pts[pts.length - 1] = [L[0] + sl.dx * 0.4, L[1] + sl.dy * 0.4];
    return pts;
  });
  const trace = (c, pts, r = 0.46) => { c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) c.arcTo(...pts[i], ...pts[i + 1], r); c.lineTo(...pts[pts.length - 1]); };
  const roads = (c, width, style, dash) => { c.lineWidth = width; c.strokeStyle = style; c.setLineDash(dash || []); for (const p of lines) { trace(c, p); c.stroke(); } c.setLineDash([]); };
  const rounded = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const court = { x: hq.x - 0.95, y: hq.y - 0.95, w: hq.w + 0.9, h: hq.h + 0.9 };
  const courts = c => { rounded(c, court.x, court.y, court.w, court.h, 0.55); };

  // grass blades and litter, before anything is laid on top
  if (T.style === 0 || T.style === 3) {
    for (let i = 0; i < 9000; i++) {
      const x = DECAL.x + 1 + R() * (DECAL.w - 2), y = DECAL.z + 1 + R() * (DECAL.h - 2), l = 0.05 + R() * 0.09, b = R();
      g.strokeStyle = b > 0.45 ? rgba(T.detail, 0.05 + R() * 0.09) : `rgba(4,20,34,${0.08 + R() * 0.12})`; g.lineWidth = 0.018; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.06, y - l); g.stroke();
    }
  } else if (T.style === 1) {
    for (let i = 0; i < 2600; i++) { const x = DECAL.x + 1 + R() * (DECAL.w - 2), y = DECAL.z + 1 + R() * (DECAL.h - 2), r = 0.012 + R() * R() * 0.05; g.fillStyle = R() > 0.5 ? `rgba(225,210,205,${0.1 + R() * 0.25})` : `rgba(28,20,34,${0.15 + R() * 0.3})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  } else {
    for (let i = 0; i < 700; i++) { const x = DECAL.x + 1 + R() * (DECAL.w - 2), y = DECAL.z + 1 + R() * (DECAL.h - 2), r = 0.1 + R() * 0.7; g.fillStyle = `rgba(16,14,40,${0.03 + R() * 0.07})`; g.beginPath(); g.ellipse(x, y, r, r * (0.4 + R() * 0.6), R() * 3, 0, 7); g.fill(); }
  }

  // ── the bed under the road: a soft shadow, then kerb stones, then gravel
  g.save(); g.shadowColor = 'rgba(4,8,30,.75)'; g.shadowBlur = ppt * 0.28; roads(g, 1.0, rgba(T.kerbDark, 0.9)); g.fillStyle = rgba(T.kerbDark, 0.9); courts(g); g.fill(); g.restore();
  roads(g, 1.0, css(T.kerbDark)); g.lineCap = 'butt'; roads(g, 0.985, css(T.kerb), T.style === 1 ? [0.5, 0.03] : [0.235, 0.022]); g.lineCap = 'round';
  courts(g); g.fillStyle = css(T.kerbDark); g.fill(); g.lineWidth = 0.09; g.strokeStyle = css(T.kerb); g.setLineDash([0.235, 0.022]); g.stroke(); g.setLineDash([]);
  roads(g, 0.86, rgba(T.kerbDark, 0.8));
  const fillRoad = () => { roads(g, 0.82, css(T.road)); rounded(g, court.x + 0.09, court.y + 0.09, court.w - 0.18, court.h - 0.18, 0.48); g.fillStyle = css(T.road); g.fill(); };
  fillRoad();
  // everything painted from here to restore() stays on the road surface
  const [clipC, cg] = mk(ppt); cg.lineCap = 'round'; { cg.lineWidth = 0.82; cg.strokeStyle = '#fff'; for (const p of lines) { trace(cg, p); cg.stroke(); } cg.beginPath(); cg.roundRect(court.x + 0.09, court.y + 0.09, court.w - 0.18, court.h - 0.18, 0.48); cg.fillStyle = '#fff'; cg.fill(); }
  cg.globalCompositeOperation = 'source-in'; cg.fillStyle = css(T.road); cg.fillRect(DECAL.x, DECAL.z, DECAL.w, DECAL.h); cg.globalCompositeOperation = 'source-atop';
  const wear = (w, style, blur) => { cg.save(); cg.lineWidth = w; cg.strokeStyle = style; if (blur) { cg.shadowColor = style; cg.shadowBlur = ppt * blur; } for (const p of lines) { trace(cg, p); cg.stroke(); } cg.restore(); };
  if (T.style === 2) {
    wear(0.72, 'rgba(255,255,255,.035)'); wear(0.40, 'rgba(0,0,0,.16)', 0.1);
    for (let i = 0; i < 260; i++) { const x = R() * 28, y = R() * 18; cg.fillStyle = `rgba(150,160,220,${R() * 0.09})`; cg.beginPath(); cg.ellipse(x, y, 0.1 + R() * 0.5, 0.05 + R() * 0.2, R() * 3, 0, 7); cg.fill(); }
    cg.lineCap = 'butt'; cg.setLineDash([0.34, 0.3]); wear(0.045, 'rgba(255,226,160,.8)'); cg.setLineDash([]); cg.lineCap = 'round';
    // chevron crossings at the corners
    for (const p of map.paths) for (let i = 1; i < p.seg.length; i++) if (i % 2) { const s = p.seg[i]; const n = Math.min(1, s.len / 2); for (let k = 0; k < 5; k++) { const d = 0.75 + k * 0.13 * n; cg.fillStyle = 'rgba(240,232,255,.4)'; cg.save(); cg.translate(s.x + s.dx * d, s.y + s.dy * d); cg.rotate(Math.atan2(s.dy, s.dx)); cg.fillRect(-0.035, -0.33, 0.07, 0.66); cg.restore(); } }
    for (const p of map.paths) for (const s of p.seg) if (s.len > 3) { const d = s.len * 0.6 | 0, x = s.x + s.dx * d + 0.2, y = s.y + s.dy * d + 0.17; cg.fillStyle = '#0d0d1c'; cg.beginPath(); cg.arc(x, y, 0.15, 0, 7); cg.fill(); cg.strokeStyle = 'rgba(224,178,90,.75)'; cg.lineWidth = 0.02; for (const r of [0.13, 0.09, 0.045]) { cg.beginPath(); cg.arc(x, y, r, 0, 7); cg.stroke(); } }
  } else {
    // two tyre tracks: a dark ribbon, with the middle painted back
    const dk = T.roadDark; wear(0.86, rgba(dk, 0.35), 0.05); wear(0.66, css(T.road), 0.08); wear(0.5, rgba(dk, 0.62), 0.05); wear(0.27, rgba(T.road, 0.95), 0.06); wear(0.12, 'rgba(255,255,255,.13)', 0.12);
    for (let i = 0; i < 15000; i++) {
      const L = map.paths[(R() * map.paths.length) | 0], s = L.seg[(R() * L.seg.length) | 0], d = (R() * 1.2 - 0.1) * s.len, o = (R() - 0.5) * 0.84, x = s.x + s.dx * d + s.dy * o, y = s.y + s.dy * d + s.dx * o, b = R();
      cg.fillStyle = b > 0.5 ? `rgba(255,246,236,${0.12 + R() * 0.28})` : `rgba(40,26,58,${0.1 + R() * 0.26})`; cg.fillRect(x, y, 0.018 + R() * 0.026, 0.018 + R() * 0.026);
    }
    for (let i = 0; i < 2400; i++) { const x = court.x + R() * court.w, y = court.y + R() * court.h; cg.fillStyle = R() > 0.5 ? 'rgba(255,246,236,.22)' : 'rgba(40,26,58,.2)'; cg.fillRect(x, y, 0.03, 0.03); }
  }
  // a sunburst laid into the forecourt where the road arrives
  for (const p of map.paths.slice(0, 1)) {
    const s = p.seg[p.seg.length - 1], [ex, ey] = p.pts[p.pts.length - 1], cx = Math.max(court.x, Math.min(court.x + court.w, ex)), cy = Math.max(court.y, Math.min(court.y + court.h, ey));
    cg.save(); cg.translate(cx, cy); cg.rotate(Math.atan2(s.dy, s.dx));
    for (let i = 0; i < 13; i++) { const a0 = -Math.PI / 2 + Math.PI * i / 13, a1 = a0 + Math.PI / 13; cg.fillStyle = i % 2 ? 'rgba(224,178,90,.55)' : 'rgba(122,31,61,.28)'; cg.beginPath(); cg.moveTo(0, 0); cg.arc(0, 0, 1.25, a0, a1); cg.fill(); }
    cg.restore();
  }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(clipC, 0, 0); g.restore();
  clipC.width = clipC.height = 1;

  // ── flower beds along the kerbs: drifts of small dots, never on the road
  const free = (x, y) => { const t = at(Math.round(x), Math.round(y)); return t === 'lawn' || t === 'tree' || t === 'out'; };
  if (T.beds.length) {
    const drift = (x, y, len, ang, n) => {
      const c1 = T.beds[(R() * T.beds.length) | 0], c2 = T.beds[(R() * T.beds.length) | 0], ca = Math.cos(ang), sa = Math.sin(ang);
      for (let i = 0; i < n; i++) {
        const u = (R() - 0.5) * len, v = (R() + R() - 1) * 0.11, X = x + ca * u - sa * v, Y = y + sa * u + ca * v; if (!free(X, Y)) continue;
        g.fillStyle = 'rgba(8,40,38,.5)'; g.beginPath(); g.arc(X + 0.012, Y + 0.02, 0.05, 0, 7); g.fill();
        if (R() > 0.35) { g.fillStyle = css(R() > 0.4 ? c1 : c2); g.beginPath(); g.arc(X, Y, 0.022 + R() * 0.02, 0, 7); g.fill(); g.fillStyle = 'rgba(255,250,230,.8)'; g.beginPath(); g.arc(X, Y, 0.009, 0, 7); g.fill(); }
      }
    };
    for (const p of map.paths) for (const s of p.seg) for (let d = 0.5; d < s.len; d += 1) for (const o of [-0.63, 0.63]) if (R() > 0.4) drift(s.x + s.dx * d + s.dy * o, s.y + s.dy * d + s.dx * o, 0.9, Math.atan2(s.dy, s.dx), 34);
    for (let i = 0; i < 60; i++) drift(-7 + R() * 42, R() > 0.5 ? -1 - R() * 5 : map.h + R() * 5, 1.4, R() * 0.6, 40);
    // formal parterres for East Egg: ruled beds of roses, each with a clipped edge
    if (T.style === 3) for (const [x, y] of [[11, 0], [19, 0], [8, 16], [16, 16], [24, 6], [14, 11], [20, 5.5]]) {
      if (!free(x, y) || !free(x + 1.6, y)) continue;
      g.strokeStyle = 'rgba(18,60,56,.95)'; g.lineWidth = 0.12; g.strokeRect(x - 0.3, y - 0.3, 2.2, 0.7); g.strokeStyle = 'rgba(80,150,120,.7)'; g.lineWidth = 0.05; g.strokeRect(x - 0.32, y - 0.33, 2.2, 0.7);
      for (let i = 0; i < 90; i++) { g.fillStyle = css(T.beds[(R() * 4) | 0]); g.beginPath(); g.arc(x - 0.18 + R() * 1.95, y - 0.17 + R() * 0.45, 0.035 + R() * 0.02, 0, 7); g.fill(); }
    }
  }

  // ── ash heaps: a pale scorched bruise that nothing else on the map resembles
  for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'ash') {
    for (let k = 0; k < 9; k++) {
      const a = R() * 6.28, r = R() * 0.24, gx = x + Math.cos(a) * r, gy = y + Math.sin(a) * r, rr = 0.24 + R() * 0.2, gr = g.createRadialGradient(gx, gy, 0, gx, gy, rr), c = k < 5 ? '30,24,34' : k < 7 ? '62,52,62' : '112,102,108';
      gr.addColorStop(0, `rgba(${c},.75)`); gr.addColorStop(0.7, `rgba(${c},.5)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.beginPath(); g.arc(gx, gy, rr, 0, 7); g.fill();
    }
    for (let k = 0; k < 40; k++) { const a = R() * 6.28, r = R() * 0.52; g.fillStyle = R() > 0.6 ? 'rgba(190,180,178,.5)' : 'rgba(16,12,20,.6)'; g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 0.03, 0.03); }
    for (let k = 0; k < 7; k++) { const a = R() * 6.28, r = 0.12 + R() * 0.34, w = 0.05 + R() * 0.09, ex = x + Math.cos(a) * r, ey = y + Math.sin(a) * r, gr = m.createRadialGradient(ex, ey, 0, ex, ey, w); gr.addColorStop(0, 'rgba(0,255,0,.95)'); gr.addColorStop(1, 'rgba(0,255,0,0)'); m.fillStyle = gr; m.beginPath(); m.arc(ex, ey, w, 0, 7); m.fill(); }
  }

  // ── city lots: a dark footing and a kerb under every block, so buildings sit on something
  if (T.style === 2 || map.theme === 'plaza') for (let y = 0; y < map.h; y++) for (let x = 0; x < map.w; x++) if (map.tiles[y][x] === 'block') {
    g.fillStyle = 'rgba(24,22,44,.85)'; g.fillRect(x - 0.5, y - 0.5, 1.001, 1.001); g.strokeStyle = css(T.kerb); g.lineWidth = 0.06;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = at(x + dx, y + dy); if (n === 'block' || n === 'out') continue; g.beginPath(); g.moveTo(x + dx * 0.47 + dy * 0.5, y + dy * 0.47 + dx * 0.5); g.lineTo(x + dx * 0.47 - dy * 0.5, y + dy * 0.47 - dx * 0.5); g.stroke(); }
  }

  // ── the mask
  m.lineCap = 'round'; roads(m, 0.9, '#f00'); courts(m); m.fillStyle = '#f00'; m.fill();
  if (T.style === 2) { roads(m, 0.86, '#00f'); }

  // rails for the valley, just north of the board, where the commuters look out and then look away
  if (map.theme === 'ashes') {
    const z = -3.1; g.fillStyle = 'rgba(46,38,48,.85)'; g.fillRect(DECAL.x, z - 0.72, DECAL.w, 1.44); for (let i = 0; i < 1500; i++) { g.fillStyle = R() > 0.5 ? 'rgba(180,165,165,.35)' : 'rgba(12,8,18,.4)'; g.fillRect(DECAL.x + R() * DECAL.w, z - 0.7 + R() * 1.4, 0.05, 0.05); }
    g.fillStyle = 'rgba(92,60,50,.95)'; for (let x = DECAL.x; x < DECAL.x + DECAL.w; x += 0.34) g.fillRect(x, z - 0.55, 0.15, 1.1);
  }

  // feather the decal to nothing at its border
  g.save(); g.globalCompositeOperation = 'destination-in'; g.setTransform(1, 0, 0, 1, 0, 0);
  for (const [x0, y0, x1, y1] of [[0, 0, color.width, 0], [0, 0, 0, color.height]]) { const gr = g.createLinearGradient(x0, y0, x1, y1), f = 3 / (x1 ? DECAL.w : DECAL.h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(f, '#000'); gr.addColorStop(1 - f, '#000'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, color.width, color.height); }
  g.restore();

  const ct = new THREE.CanvasTexture(color); ct.colorSpace = THREE.SRGBColorSpace; ct.anisotropy = 8; ct.flipY = false;
  const mt = new THREE.CanvasTexture(mask); mt.flipY = false; mt.generateMipmaps = true;
  // the browser keeps no copy once the GPU has it
  ct.onUpdate = () => { color.width = color.height = 1; ct.onUpdate = null; }; mt.onUpdate = () => { mask.width = mask.height = 1; mt.onUpdate = null; };
  return { color: ct, mask: mt };
}
