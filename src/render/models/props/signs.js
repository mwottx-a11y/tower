// Every painted or electric sign in the game, on one canvas atlas, so they all share two materials.
import * as THREE from 'three';

const W = 2048, H = 1024;
// name: [x, y, w, h, draw]
const ART = {
  eyes: [0, 0, 1024, 512, eyes],
  wilson: [1024, 0, 512, 160, wilson],
  plaza: [1536, 0, 512, 96, x => neon(x, 512, 96, 'THE PLAZA', '#ffd99a', '#0e2a2c', 66, 'Limelight')],
  marquee: [1024, 160, 512, 128, x => marquee(x, 512, 128, 'TONIGHT', "THE THREE O'CLOCK FOLLIES")],
  marquee2: [1536, 96, 512, 128, x => marquee(x, 512, 128, 'HELD OVER', 'THE GARDEN OF ALLAH')],
  palace: [1536, 224, 384, 96, x => neon(x, 384, 96, 'PALACE', '#ff8a72', '#221030', 70, 'Limelight')],
  rialto: [1024, 288, 384, 96, x => neon(x, 384, 96, 'RIALTO', '#8ff0e0', '#0c1c3a', 70, 'Limelight')],
  subway: [1408, 320, 320, 80, x => neon(x, 320, 80, 'SUBWAY', '#fff4dc', '#123a2f', 56, 'Jost')],
  drugs: [1728, 320, 320, 80, x => neon(x, 320, 80, 'DRUG STORE', '#a6e36e', '#0c1c3a', 44, 'Jost')],
  hotelV: [1920, 224, 80, 96, x => neon(x, 80, 96, 'H', '#ffb46b', '#221030', 70, 'Limelight')],
  hotel: [1024, 384, 320, 96, x => neon(x, 320, 96, 'HOTEL', '#ffb46b', '#221030', 74, 'Limelight')],
  gas: [1344, 400, 160, 160, gas],
  coffins: [0, 512, 512, 160, x => board(x, 512, 160, 'BILOXI BOX CO.', 'We make boxes', '#6a3f2c', '#f3dfae')],
  soap: [512, 512, 512, 160, x => board(x, 512, 160, 'MOONBEAM SOAP', 'It floats. So will you', '#21468f', '#fff4dc')],
  bonds: [0, 672, 512, 160, x => board(x, 512, 160, 'PROBITY TRUST', 'Bonds for the living', '#1f6b52', '#f3dfae')],
  derby: [512, 672, 512, 160, x => board(x, 512, 160, 'EAST EGG CEMETERY', 'Lots of character', '#7a1f3d', '#f3dfae')],
  station: [1504, 400, 448, 72, x => board(x, 448, 72, 'VALLEY OF ASHES', '', '#0a1836', '#f3dfae')],
  parkgate: [1504, 480, 448, 72, x => board(x, 448, 72, 'NO GUESTS AFTER DUSK', '', '#14403a', '#e0b25a')],
  bijou: [1024, 560, 384, 96, x => neon(x, 384, 96, 'BIJOU', '#ff7fb0', '#0c1c3a', 74, 'Limelight')],
  dance: [1408, 560, 384, 96, x => neon(x, 384, 96, 'DANCING', '#b79cff', '#14163a', 60, 'Limelight')],
  elevated: [0, 832, 448, 80, x => neon(x, 448, 80, 'FORTY-SECOND STREET', '#fff4dc', '#2c1430', 44, 'Jost')],
  shirts: [1024, 656, 512, 160, x => board(x, 512, 160, 'SUCH BEAUTIFUL', 'SHIRTS', '#b79cff', '#0a1836')],
};
/** name -> [u0, v0, u1, v1, aspect] */
export const SIGNS = Object.fromEntries(Object.entries(ART).map(([k, [x, y, w, h]]) => [k, [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H, w / h]]));

function fit(x, text, font, size, max) { do { x.font = `${size}px "${font}", Futura, sans-serif`; size -= 2; } while (size > 10 && x.measureText(text).width > max); }
function mid(x) { x.textAlign = 'center'; x.textBaseline = 'middle'; }
function neon(x, w, h, text, ink, back, size, font) {
  x.fillStyle = back; x.fillRect(0, 0, w, h);
  x.strokeStyle = ink; x.lineWidth = 4; x.strokeRect(7, 7, w - 14, h - 14);
  mid(x); fit(x, text, font, size, w - 40); x.shadowColor = ink; x.shadowBlur = 14; x.fillStyle = ink; x.fillText(text, w / 2, h / 2 + 4); x.shadowBlur = 0; x.fillText(text, w / 2, h / 2 + 4);
}
function marquee(x, w, h, a, b) {
  x.fillStyle = '#fff0c8'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffcf6a';
  for (let i = 0; i < w; i += 16) { x.beginPath(); x.arc(i + 8, 7, 5, 0, 7); x.arc(i + 8, h - 7, 5, 0, 7); x.fill(); }
  mid(x); x.fillStyle = '#7a1f3d'; fit(x, a, 'Jost', 34, w - 60); x.fillText(a, w / 2, 38); x.fillStyle = '#0a1836'; fit(x, b, 'Limelight', 46, w - 40); x.fillText(b, w / 2, 84);
}
function weather(x, w, h, a, n = 260) {   // honest wear: streaks and flakes
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { x.fillStyle = r() < 0.6 ? `rgba(60,55,60,${a * r()})` : `rgba(220,205,190,${a * r()})`; const yy = r() * h; x.fillRect(r() * w, yy, 1 + r() * 5, 6 + r() * h * 0.3); }
}
function board(x, w, h, a, b, back, ink) {
  x.fillStyle = back; x.fillRect(0, 0, w, h); x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(8, 8, w - 16, h - 16); x.lineWidth = 1.5; x.strokeRect(14, 14, w - 28, h - 28);
  mid(x); x.fillStyle = ink; fit(x, a, 'Limelight', b ? 58 : h * 0.6, w - 60); x.fillText(a, w / 2, b ? h * 0.42 : h / 2 + 2);
  if (b) { fit(x, b, 'Goudy Bookletter 1911', 34, w - 70); x.fillText(b, w / 2, h * 0.74); }
  weather(x, w, h, 0.22, 90);
}
function wilson(x) {
  const w = 512, h = 160; x.fillStyle = '#f3dfae'; x.fillRect(0, 0, w, h); x.fillStyle = '#16336e'; x.fillRect(0, 0, w, 40); x.fillRect(0, h - 10, w, 10);
  mid(x); x.fillStyle = '#fff4dc'; fit(x, 'REPAIRS', 'Jost', 34, 300); x.fillText('REPAIRS', w / 2, 21);
  x.fillStyle = '#7a1f3d'; fit(x, 'GEORGE B. WILSON', 'Limelight', 56, w - 40); x.fillText('GEORGE B. WILSON', w / 2, 74);
  x.fillStyle = '#16336e'; fit(x, 'CARS BOUGHT AND SOLD', 'Jost', 34, w - 60); x.fillText('CARS BOUGHT AND SOLD', w / 2, 122); weather(x, w, h, 0.3, 160);
}
function gas(x) {
  x.fillStyle = '#ffd99a'; x.fillRect(0, 0, 160, 160); x.fillStyle = '#d3193c'; x.beginPath(); x.arc(80, 80, 66, 0, 7); x.fill();
  mid(x); x.fillStyle = '#fff4dc'; fit(x, 'GAS', 'Limelight', 60, 110); x.fillText('GAS', 80, 84);
}
/** The eyes of Doctor T. J. Eckleburg: blue and gigantic, dimmed by many paintless days. */
function eyes(x) {
  const w = 1024, h = 512, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f5b9c'); g.addColorStop(0.6, '#5a7fae'); g.addColorStop(1, '#a9a7a6'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.translate(w / 2, h * 0.47); x.globalAlpha = 0.17; x.fillStyle = '#fff4dc';
  for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.beginPath(); x.moveTo(0, 0); x.lineTo(900, -50); x.lineTo(900, 50); x.fill(); } x.restore();
  for (const sx of [-1, 1]) {
    const cx = w / 2 + sx * 214, cy = 218;
    x.fillStyle = '#f7f1e2'; x.beginPath(); x.moveTo(cx - 158, cy + 8); x.quadraticCurveTo(cx, cy - 170, cx + 158, cy + 8); x.quadraticCurveTo(cx, cy + 142, cx - 158, cy + 8); x.fill();
    const i = x.createRadialGradient(cx, cy, 14, cx, cy, 84); i.addColorStop(0, '#0a1836'); i.addColorStop(0.42, '#0a1836'); i.addColorStop(0.45, '#2b86d9'); i.addColorStop(0.8, '#5fc0ff'); i.addColorStop(1, '#16336e');
    x.fillStyle = i; x.beginPath(); x.arc(cx, cy, 84, 0, 7); x.fill();
    x.strokeStyle = 'rgba(10,24,54,.5)'; x.lineWidth = 3; for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42); x.lineTo(cx + Math.cos(a) * 80, cy + Math.sin(a) * 80); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 24, cy - 28, 14, 0, 7); x.fill();
    x.strokeStyle = '#7a3a2c'; x.lineWidth = 12; x.beginPath(); x.moveTo(cx - 160, cy + 4); x.quadraticCurveTo(cx, cy - 178, cx + 160, cy + 4); x.stroke();
    x.strokeStyle = '#f0b83c'; x.lineWidth = 24; x.beginPath(); x.arc(cx, cy, 178, 0, 7); x.stroke(); x.strokeStyle = '#ffe7a0'; x.lineWidth = 5; x.beginPath(); x.arc(cx, cy, 183, 3.4, 5.6); x.stroke();
  }
  x.strokeStyle = '#f0b83c'; x.lineWidth = 22; x.beginPath(); x.moveTo(w / 2 - 44, 190); x.quadraticCurveTo(w / 2, 150, w / 2 + 44, 190); x.stroke();
  x.beginPath(); x.moveTo(120, 200); x.lineTo(14, 160); x.moveTo(w - 120, 200); x.lineTo(w - 14, 160); x.stroke();
  x.fillStyle = '#7a1f3d'; x.fillRect(0, 432, w, 80); mid(x); x.fillStyle = '#f3dfae'; fit(x, 'DOCTOR T. J. ECKLEBURG  ·  OCULIST  ·  QUEENS', 'Limelight', 44, w - 60); x.fillText('DOCTOR T. J. ECKLEBURG  ·  OCULIST  ·  QUEENS', w / 2, 474);
  weather(x, w, h, 0.26, 420);
}

let tex = null;
/** The atlas. Drawn at once with fallback faces, and again when the proper type has loaded. */
export function signTexture() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const paint = () => { for (const [ax, ay, w, h, fn] of Object.values(ART)) { x.save(); x.beginPath(); x.rect(ax, ay, w, h); x.clip(); x.translate(ax, ay); fn(x); x.restore(); } };
  paint();
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (document.fonts && document.fonts.load) Promise.all(['40px Limelight', '40px Jost', '40px "Goudy Bookletter 1911"'].map(f => document.fonts.load(f))).then(() => { paint(); tex.needsUpdate = true; }).catch(() => {});
  return tex;
}
