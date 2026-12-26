// One 1024px canvas holding every sprite the effects use: soft dots, sparks, smoke, notes, bats, icons and numerals.
// 8 x 8 cells of 128px. Shapes meant to be tinted are drawn white; icons carry their own colours.
import * as THREE from 'three';

export const GRID = 8;
export const T = {
  soft: 0, star: 1, puffA: 2, puffB: 3, streak: 4, diamond: 5, note: 6, notes: 7, clef: 8, bat: 9, tear: 10, specs: 11, lock: 12, dry: 13, unplug: 14, empty: 15,
  martini: 16, mute: 17, fur: 18, badge: 19, bubble: 20, fore: 21, sun: 22, flame: 23, full: 24, dizzy: 25, drop: 26, petal: 27, confetti: 28, disc: 29, rays: 30, coin: 31,
  // numerals follow in order
  d0: 32, dollar: 42, plus: 43, minus: 44, times: 45, comma: 46, bang: 47, notch: 48, hat: 49,
};
const S = 128, IVORY = '#fff4dc', BRASS = '#e0b25a', INK = '#0b1430';

function cell(x, i, fn) {
  x.save();
  x.translate((i % GRID) * S, Math.floor(i / GRID) * S);
  x.beginPath(); x.rect(1, 1, S - 2, S - 2); x.clip();
  x.translate(S / 2, S / 2); x.lineJoin = x.lineCap = 'round';
  x.fillStyle = x.strokeStyle = '#fff';
  fn(x); x.restore();
}
function radial(x, r, stops) {
  const g = x.createRadialGradient(0, 0, 0, 0, 0, r);
  for (const [k, a] of stops) g.addColorStop(k, `rgba(255,255,255,${a})`);
  x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
}
/** A lacquered roundel that icons sit on, so they read over any background. */
function roundel(x, rim, fill = 'rgba(9,20,48,.94)') {
  x.fillStyle = fill; x.strokeStyle = rim; x.lineWidth = 5;
  x.beginPath(); x.arc(0, 0, 53, 0, 7); x.fill(); x.stroke();
  x.globalAlpha = 0.5; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 45, 0, 7); x.stroke(); x.globalAlpha = 1;
}
function noteHead(x, cx, cy, r) { x.save(); x.translate(cx, cy); x.rotate(-0.4); x.beginPath(); x.ellipse(0, 0, r, r * 0.74, 0, 0, 7); x.fill(); x.restore(); }
function quaver(x, k = 1) {
  noteHead(x, -12 * k, 30 * k, 16 * k); x.lineWidth = 7 * k; x.beginPath(); x.moveTo(1 * k, 26 * k); x.lineTo(1 * k, -42 * k); x.stroke();
  x.beginPath(); x.moveTo(1 * k, -44 * k); x.quadraticCurveTo(8 * k, -22 * k, 27 * k, -12 * k); x.quadraticCurveTo(34 * k, 2 * k, 23 * k, 18 * k); x.quadraticCurveTo(26 * k, -4 * k, 1 * k, -20 * k); x.fill();
}
function bottle(x) {   // a small moonshine bottle outline, tilted and empty
  x.beginPath(); x.moveTo(-7, -34); x.lineTo(7, -34); x.lineTo(7, -16); x.quadraticCurveTo(18, -8, 18, 4); x.lineTo(18, 32); x.lineTo(-18, 32); x.lineTo(-18, 4); x.quadraticCurveTo(-18, -8, -7, -16); x.closePath();
}

function draw(x) {
  x.clearRect(0, 0, GRID * S, GRID * S);
  cell(x, T.soft, x => radial(x, 62, [[0, 1], [0.18, 0.72], [0.42, 0.28], [0.7, 0.07], [1, 0]]));
  cell(x, T.star, x => {          // four-pointed glint with a hot heart
    radial(x, 40, [[0, 1], [0.2, 0.62], [0.55, 0.16], [1, 0]]);
    for (const [w, h] of [[61, 10], [10, 61]]) { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-w, 0); x.quadraticCurveTo(0, 0, 0, -h); x.quadraticCurveTo(0, 0, w, 0); x.quadraticCurveTo(0, 0, 0, h); x.quadraticCurveTo(0, 0, -w, 0); x.fill(); }
  });
  const puff = seed => x => { let a = seed; const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const th = r() * 6.28, d = Math.sqrt(r()) * 32, rr = 12 + r() * 18; x.save(); x.translate(Math.cos(th) * d, Math.sin(th) * d); radial(x, rr, [[0, 0.32], [0.6, 0.16], [1, 0]]); x.restore(); } };
  cell(x, T.puffA, puff(1922)); cell(x, T.puffB, puff(5107));
  cell(x, T.streak, x => { x.scale(1, 0.16); radial(x, 62, [[0, 1], [0.3, 0.7], [0.7, 0.15], [1, 0]]); });
  cell(x, T.diamond, x => { x.beginPath(); x.moveTo(0, -46); x.lineTo(26, 0); x.lineTo(0, 46); x.lineTo(-26, 0); x.fill(); });
  cell(x, T.note, x => quaver(x, 1.15));
  cell(x, T.notes, x => { noteHead(x, -28, 32, 16); noteHead(x, 24, 24, 16); x.lineWidth = 7; x.beginPath(); x.moveTo(-15, 28); x.lineTo(-15, -36); x.moveTo(37, 20); x.lineTo(37, -44); x.stroke(); x.beginPath(); x.moveTo(-18, -40); x.lineTo(40, -48); x.lineTo(40, -28); x.lineTo(-18, -20); x.fill(); });
  cell(x, T.clef, x => { x.lineWidth = 7; x.beginPath(); x.moveTo(4, 50); x.bezierCurveTo(-24, 56, -18, 32, -4, 40); x.moveTo(4, 50); x.bezierCurveTo(20, 44, 2, -10, 2, -34); x.bezierCurveTo(2, -60, 22, -56, 18, -34); x.bezierCurveTo(14, -10, -30, -4, -28, 14); x.bezierCurveTo(-26, 36, 28, 36, 26, 12); x.bezierCurveTo(24, -8, -10, -6, -8, 10); x.stroke(); });
  cell(x, T.bat, x => {
    x.beginPath(); x.moveTo(0, 16); x.quadraticCurveTo(-7, 30, -14, 12); x.quadraticCurveTo(-26, 4, -32, 18); x.quadraticCurveTo(-42, 2, -58, 8); x.quadraticCurveTo(-50, -26, -22, -28); x.quadraticCurveTo(-14, -20, -10, -10); x.lineTo(-9, -26); x.lineTo(-3, -17); x.lineTo(3, -17); x.lineTo(9, -26); x.lineTo(10, -10);
    x.quadraticCurveTo(14, -20, 22, -28); x.quadraticCurveTo(50, -26, 58, 8); x.quadraticCurveTo(42, 2, 32, 18); x.quadraticCurveTo(26, 4, 14, 12); x.quadraticCurveTo(7, 30, 0, 16); x.fill();
  });
  cell(x, T.tear, x => { x.beginPath(); x.moveTo(0, -52); x.bezierCurveTo(8, -20, 36, 0, 34, 22); x.arc(0, 20, 34, 0, Math.PI); x.bezierCurveTo(-36, 0, -8, -20, 0, -52); const g = x.createLinearGradient(0, -50, 0, 54); g.addColorStop(0, '#e6fbff'); g.addColorStop(1, '#5fb4ff'); x.fillStyle = g; x.fill(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(-4, 20, 18, 2, 3.2); x.stroke(); });
  cell(x, T.specs, x => { for (const [w, c] of [[17, INK], [9, '#ffd36b']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(-28, 4, 19, 0, 7); x.moveTo(47, 4); x.arc(28, 4, 19, 0, 7); x.moveTo(-9, 0); x.quadraticCurveTo(0, -9, 9, 0); x.moveTo(-47, 0); x.lineTo(-55, -14); x.moveTo(47, 0); x.lineTo(55, -14); x.stroke(); } x.fillStyle = 'rgba(143,200,255,.75)'; for (const s of [-28, 28]) { x.beginPath(); x.arc(s, 4, 15, 0, 7); x.fill(); } x.fillStyle = INK; for (const s of [-28, 28]) { x.beginPath(); x.arc(s, 5, 5, 0, 7); x.fill(); } });
  cell(x, T.lock, x => { roundel(x, '#e8455f'); x.strokeStyle = IVORY; x.lineWidth = 9; x.beginPath(); x.arc(0, -10, 15, Math.PI, 0); x.lineTo(15, 2); x.moveTo(-15, -10); x.lineTo(-15, 2); x.stroke(); x.fillStyle = BRASS; x.beginPath(); x.roundRect(-25, -2, 50, 36, 6); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(0, 12, 6, 0, 7); x.fill(); x.fillRect(-3, 12, 6, 14); });
  cell(x, T.dry, x => { roundel(x, '#ff8a72'); x.save(); x.rotate(0.35); x.strokeStyle = IVORY; x.lineWidth = 6; bottle(x); x.stroke(); x.beginPath(); x.moveTo(-14, 27); x.lineTo(14, 27); x.strokeStyle = '#8ff0e0'; x.lineWidth = 5; x.stroke(); x.restore(); x.strokeStyle = '#ff8a72'; x.lineWidth = 7; x.beginPath(); x.moveTo(-32, 30); x.lineTo(32, -30); x.stroke(); });
  cell(x, T.unplug, x => { roundel(x, '#ff8a72'); x.strokeStyle = BRASS; x.lineWidth = 15; x.lineCap = 'butt'; x.beginPath(); x.moveTo(-44, 14); x.lineTo(-14, 5); x.moveTo(44, -14); x.lineTo(14, -5); x.stroke(); x.strokeStyle = IVORY; x.lineWidth = 6; x.beginPath(); x.moveTo(-18, -8); x.lineTo(-10, 18); x.moveTo(18, 8); x.lineTo(10, -18); x.stroke(); x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#ff8a72'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * -4, s * -20); x.lineTo(s * -10, s * -32); x.moveTo(s * 6, s * -22); x.lineTo(s * 6, s * -35); x.stroke(); } });
  cell(x, T.empty, x => { roundel(x, '#ffb46b'); x.strokeStyle = IVORY; x.lineWidth = 6; x.beginPath(); x.moveTo(-23, -10); x.lineTo(-17, 28); x.lineTo(17, 28); x.lineTo(23, -10); x.stroke(); x.beginPath(); x.ellipse(0, -10, 23, 7, 0, 0, 7); x.stroke(); x.strokeStyle = BRASS; x.lineWidth = 5; x.beginPath(); x.arc(0, -10, 24, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); x.setLineDash([2, 9]); x.beginPath(); x.moveTo(0, 2); x.lineTo(0, 20); x.stroke(); });
  cell(x, T.full, x => { roundel(x, '#ffd36b'); x.strokeStyle = IVORY; x.lineWidth = 6; x.fillStyle = 'rgba(224,178,90,.6)'; x.beginPath(); x.rect(-24, -4, 48, 30); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-24, 11); x.lineTo(24, 11); x.stroke(); x.fillStyle = '#ffd36b'; for (const [a, b] of [[-12, -13], [6, -14], [-3, -27]]) { x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill(); } });
  cell(x, T.martini, x => { roundel(x, '#3dffa2'); x.strokeStyle = IVORY; x.lineWidth = 6; x.fillStyle = 'rgba(143,240,224,.8)'; x.beginPath(); x.moveTo(-20, -16); x.lineTo(20, -16); x.lineTo(0, 8); x.fill(); x.beginPath(); x.moveTo(-28, -25); x.lineTo(28, -25); x.lineTo(0, 8); x.closePath(); x.moveTo(0, 8); x.lineTo(0, 30); x.moveTo(-16, 31); x.lineTo(16, 31); x.stroke(); x.fillStyle = '#a6e36e'; x.beginPath(); x.arc(6, -14, 7, 0, 7); x.fill(); });
  cell(x, T.mute, x => { roundel(x, '#b79cff'); x.fillStyle = x.strokeStyle = IVORY; quaver(x, 0.68); x.strokeStyle = '#b79cff'; x.lineWidth = 8; x.beginPath(); x.moveTo(-32, 30); x.lineTo(32, -30); x.stroke(); });
  cell(x, T.fur, x => { x.lineWidth = 6; for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(-26 + i * 8, 26 - i); x.quadraticCurveTo(-20 + i * 7, -4, -34 + i * 13, -34 + Math.abs(i - 3) * 6); x.stroke(); } });
  cell(x, T.badge, x => { x.fillStyle = BRASS; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 25 : 52; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); });
  cell(x, T.bubble, x => { x.globalAlpha = 0.25; x.beginPath(); x.arc(0, 0, 42, 0, 7); x.fill(); x.globalAlpha = 1; x.lineWidth = 7; x.stroke(); x.beginPath(); x.arc(-14, -14, 8, 0, 7); x.fill(); });
  cell(x, T.fore, x => { x.font = "italic 50px 'Goudy Bookletter 1911', Georgia, serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = INK; x.lineWidth = 9; x.strokeText('fore', 0, 0); x.fillText('fore', 0, 0); });
  cell(x, T.sun, x => { x.fillStyle = '#ffd36b'; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r = i % 2 ? 36 : 56; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); x.strokeStyle = '#8a4a10'; x.lineWidth = 7; x.beginPath(); x.arc(0, -4, 21, 0.35, Math.PI - 0.35); x.stroke(); });
  cell(x, T.flame, x => { const g = x.createRadialGradient(0, 20, 2, 0, 8, 56); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.5, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(4, -58); x.bezierCurveTo(12, -24, 42, -8, 34, 26); x.bezierCurveTo(26, 58, -28, 58, -34, 24); x.bezierCurveTo(-36, 0, -12, -10, 4, -58); x.fill(); });
  cell(x, T.dizzy, x => { x.fillStyle = '#ffe9a8'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 16 : 48; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.stroke(); x.fill(); });
  cell(x, T.drop, x => radial(x, 46, [[0, 1], [0.55, 0.95], [0.8, 0.4], [1, 0]]));
  cell(x, T.petal, x => { x.beginPath(); x.moveTo(-44, 0); x.quadraticCurveTo(0, -34, 46, -4); x.quadraticCurveTo(0, 26, -44, 0); x.fill(); });
  cell(x, T.confetti, x => { x.fillRect(-20, -32, 40, 64); });
  cell(x, T.disc, x => { x.beginPath(); x.arc(0, 0, 54, 0, 7); x.fill(); });
  cell(x, T.rays, x => { for (let i = 0; i < 16; i++) { x.save(); x.rotate(i * Math.PI / 8); const L = i % 2 ? 44 : 61, g = x.createLinearGradient(0, 0, L, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(4, -2.5); x.lineTo(L, -6); x.lineTo(L, 6); x.lineTo(4, 2.5); x.fill(); x.restore(); } });
  cell(x, T.coin, x => { x.fillStyle = '#ffd36b'; x.strokeStyle = '#8a5a14'; x.lineWidth = 6; x.beginPath(); x.arc(0, 0, 48, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#8a5a14'; x.font = "700 64px Jost, sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('$', 0, 4); });
  cell(x, T.notch, x => { x.beginPath(); x.moveTo(-10, -50); x.lineTo(10, -50); x.lineTo(5, 50); x.lineTo(-5, 50); x.fill(); });
  cell(x, T.hat, x => { x.beginPath(); x.ellipse(0, 22, 54, 12, 0, 0, 7); x.fill(); x.fillRect(-30, -36, 60, 58); });
  const glyphs = '0123456789$+−×,!';
  for (let i = 0; i < glyphs.length; i++) cell(x, T.d0 + i, x => {
    x.font = "700 104px Jost, 'Century Gothic', sans-serif"; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.strokeStyle = 'rgba(7,17,38,.95)'; x.lineWidth = 17; x.strokeText(glyphs[i], 0, 36); x.fillText(glyphs[i], 0, 36);
  });
}

let tex = null;
export function atlas() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = GRID * S;
  const x = c.getContext('2d');
  draw(x);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace; tex.premultiplyAlpha = true; tex.flipY = false; tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  // The page's fonts may arrive after us: redraw the lettering once they have.
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("700 104px Jost"), document.fonts.load("50px 'Goudy Bookletter 1911'")]).then(() => { draw(x); tex.needsUpdate = true; }).catch(() => {});
  return tex;
}

/** GLSL shared by everything that samples the atlas. Texels are premultiplied sRGB; returns linear colour and coverage. */
export const ATLAS_GLSL = /* glsl */`
  uniform sampler2D uTex;
  vec4 atlasTexel(vec2 uv, float tile) {
    vec2 c = vec2(mod(tile, ${GRID}.0), floor(tile / ${GRID}.0));
    vec4 t = texture2D(uTex, (c + clamp(uv, 0.02, 0.98)) / ${GRID}.0);
    vec3 rgb = t.a > 0.004 ? t.rgb / t.a : vec3(1.0);
    return vec4(rgb * rgb, t.a);
  }`;
