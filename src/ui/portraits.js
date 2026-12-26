// The cast, as lithographed posters: flat planes, one hard light, half a dozen inks apiece.
//
//   portrait('gatsby')            -> '<svg …>' string, viewBox 0 0 320 400
//   portrait('tom', 'grave')      moods: calm · glad · grave · cross · struck
//
// Faces share a construction (head(), eye(), brow(), mouth()) so that they belong to one theatre bill; everything that makes
// a person that person is drawn by hand below. Ids are prefixed per instance, so any number may share a page.
// Eyes carry class "pt-eye" (css blinks them), and ghostly or glowing things "pt-drift" / "pt-glow".

let serial = 0;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = hex(a), q = hex(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const n1 = v => Math.round(v * 10) / 10;

const f = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const l = (d, w, stroke, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const c = (x, y, r, fill, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const e = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const r = (x, y, w, h, fill, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;

/** A fan of tapering rays from (x,y), between angles a0..a1 in degrees. */
function burst(x, y, r0, r1, n, a0, a1, fill, more = '', duty = 0.5) {
  let d = ''; const step = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const p = (a0 + step * i) * Math.PI / 180, q = p + step * duty * Math.PI / 180;
    d += `M${n1(x + Math.cos(p) * r0)} ${n1(y + Math.sin(p) * r0)}L${n1(x + Math.cos(p) * r1)} ${n1(y + Math.sin(p) * r1)}L${n1(x + Math.cos(q) * r1)} ${n1(y + Math.sin(q) * r1)}L${n1(x + Math.cos(q) * r0)} ${n1(y + Math.sin(q) * r0)}z`;
  }
  return f(d, fill, more);
}

/** Per-portrait paint box: unique ids, gradients (the airbrush), clips. */
function box() {
  const id = 'pt' + (++serial).toString(36); let n = 0, defs = '';
  const stops = s => s.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('');
  return {
    lin(x1, y1, x2, y2, ...s) { const k = id + n++; defs += `<linearGradient id="${k}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`; return `url(#${k})`; },
    rad(x, y, R, ...s) { const k = id + n++; defs += `<radialGradient id="${k}" gradientUnits="userSpaceOnUse" cx="${x}" cy="${y}" r="${R}">${stops(s)}</radialGradient>`; return `url(#${k})`; },
    clip(d) { const k = id + n++; defs += `<clipPath id="${k}"><path d="${d}"/></clipPath>`; return `clip-path="url(#${k})"`; },
    get defs() { return defs; },
  };
}

const MOODS = {
  calm: { tilt: 0, lift: 0, curl: 0, open: 1 },
  glad: { tilt: 1, lift: 3, curl: 4, open: 0.9 },
  grave: { tilt: 5, lift: 0, curl: -3, open: 0.88 },
  cross: { tilt: -6, lift: -3, curl: -4, open: 0.8 },
  struck: { tilt: 4, lift: 7, curl: -1, open: 1.25 },
};

/**
 * A head seen from the front, lit hard from one side; the shadow's edge runs down the brow, the nose and the chin.
 * o: cx, top, w (half width at the eyes), jw (half width at the jaw), eye, nose, mouth, chin (all y), cw (half chin), s (+1 lit from the right), L S D inks.
 */
function head(o) {
  const { cx, top, w, jw, eye, nose, mouth, chin, cw = 16, s = 1, L, S, D } = o, M = o.M || mix(L, S, 0.45);
  const X = d => n1(cx + s * d), sil =
    `M${X(-w)} ${eye}C${X(-w)} ${n1(top + (eye - top) * 0.3)} ${X(-w * 0.66)} ${top} ${X(0)} ${top}C${X(w * 0.66)} ${top} ${X(w)} ${n1(top + (eye - top) * 0.3)} ${X(w)} ${eye}` +
    `L${X(w * 0.97)} ${nose - 6}C${X(jw * 1.1)} ${mouth - 2} ${X(jw)} ${mouth + 8} ${X(cw + (jw - cw) * 0.35)} ${chin - 6}Q${X(cw)} ${chin} ${X(cw * 0.6)} ${chin}L${X(-cw * 0.6)} ${chin}Q${X(-cw)} ${chin} ${X(-cw - (jw - cw) * 0.35)} ${chin - 6}` +
    `C${X(-jw)} ${mouth + 8} ${X(-jw * 1.1)} ${mouth - 2} ${X(-w * 0.97)} ${nose - 6}z`;
  const nw = o.nw || 9, br = eye - 18;
  const dark = `M${X(4)} ${top - 2}C${X(-2)} ${br - 20} ${X(-2)} ${br - 8} ${X(3)} ${br}Q${X(-3)} ${eye - 6} ${X(1)} ${eye}L${X(nw)} ${nose - 7}Q${X(nw + 2)} ${nose + 1} ${X(nw - 4)} ${nose + 3}L${X(-2)} ${nose + 5}L${X(1)} ${mouth - 7}L${X(4)} ${mouth}L${X(-1)} ${mouth + 9}` +
    `Q${X(-7)} ${mouth + 16} ${X(1)} ${chin + 2}L${X(-w - 20)} ${chin + 2}V${top - 2}z`;
  const cl = o.box.clip(sil), ear = o.ears === false ? '' :
    f(`M${X(w - 3)} ${eye - 6}Q${X(w + 13)} ${eye - 12} ${X(w + 10)} ${eye + 8}Q${X(w + 7)} ${nose - 4} ${X(w - 4)} ${nose - 6}z`, M) + f(`M${X(-w + 3)} ${eye - 6}Q${X(-w - 12)} ${eye - 12} ${X(-w - 9)} ${eye + 8}Q${X(-w - 6)} ${nose - 4} ${X(-w + 4)} ${nose - 6}z`, D);
  return ear + f(sil, L) + `<g ${cl}>` +
    f(`M${X(w + 4)} ${eye + 6}L${X(w * 0.52)} ${nose + 2}L${X(jw * 0.62)} ${chin + 4}L${X(w + 6)} ${chin + 4}z`, M) +                                  // the lit cheek, turning away
    f(`M${X(6)} ${br + 2}L${X(w * 0.84)} ${br + 1}L${X(w * 0.7)} ${eye - 3}Q${X(w * 0.42)} ${eye - 10} ${X(5)} ${eye + 4}z`, M) +                         // the socket
    f(dark, S) +
    f(`M${X(-w - 6)} ${eye - 30}L${X(-w * 0.62)} ${eye + 8}L${X(-w * 0.6)} ${nose + 8}L${X(-jw * 0.5)} ${chin + 4}H${X(-w - 8)}z`, D, 'opacity=".55"') +     // the far side, in deep ink
    f(`M${X(-6)} ${br + 2}L${X(-w * 0.84)} ${br + 1}L${X(-w * 0.72)} ${eye - 2}Q${X(-w * 0.42)} ${eye - 9} ${X(-3)} ${eye + 5}z`, D, 'opacity=".75"') +
    f(`M${X(nw - 1)} ${nose - 9}Q${X(nw + 6)} ${nose - 5} ${X(nw + 3)} ${nose + 1}Q${X(nw)} ${nose - 1} ${X(nw - 5)} ${nose + 2}z`, M) + '</g>';
}
/** One eye. o: ink, white, iris, w, h, look (px), m (mood). */
function eye(x, y, o) {
  const w = o.w || 13, h = (o.h || 7) * (o.m ? o.m.open : 1), k = o.look || 0, up = o.up || 0;
  return `<g class="pt-eye">` + f(`M${x - w} ${y + 1}Q${x} ${n1(y - h * 1.7)} ${x + w} ${y}Q${x} ${n1(y + h * 1.35)} ${x - w} ${y + 1}z`, o.white || '#fff8ea') +
    c(x + k, n1(y - 0.5 + up), n1(Math.min(h * 0.94, 7.5)), o.iris || '#3b5f8a') + c(x + k, n1(y - 0.5 + up), n1(Math.min(h * 0.5, 4)), o.pupil || o.ink) + c(x + k + 2.2, n1(y - 3 + up), 1.5, '#fff') +
    l(`M${x - w - 1} ${y + 1}Q${x} ${n1(y - h * 1.75)} ${x + w + 1} ${y - 0.5}`, o.lid || 3, o.ink) + '</g>';
}
/** A brow as a tapered blade, from the nose outwards. dir +1 for the right-hand eye. */
function brow(x, y, len, dir, w, fill, m) {
  const ty = y - m.lift - m.tilt, oy = y - 3 - m.lift + m.tilt * 0.6;
  return f(`M${x} ${n1(ty - w / 2)}Q${n1(x + dir * len * 0.55)} ${n1(oy - w - 3)} ${x + dir * len} ${n1(oy + 5)}Q${n1(x + dir * len * 0.5)} ${n1(oy)} ${x} ${n1(ty + w / 2)}z`, fill);
}

// ───────────────────────────────────── The company ─────────────────────────────────────
const CAST = {
  gatsby(b, m) {
    const L = '#fbd3a8', S = '#bb7455', D = '#6f3437', K = '#0b1026', G = '#3dffa2';
    const sky = b.lin(0, 0, 0, 400, [0, '#1a3f8a'], [0.62, '#0e2258'], [1, '#081433']);
    return r(0, 0, 320, 400, sky) + burst(206, 128, 100, 420, 22, 0, 360, '#4a7bd0', 'opacity=".16"') + c(206, 128, 112, '#fdf3d0', 'opacity=".12"') + c(206, 128, 97, b.rad(236, 100, 150, [0, '#fffbe6'], [0.75, '#fbe6a8'], [1, '#e9c477'])) +
      e(256, 150, 15, 12, '#e6c680', 'opacity=".7"') + e(262, 94, 9, 7, '#e6c680', 'opacity=".7"') + e(238, 188, 11, 7, '#e6c680', 'opacity=".6"') +
      // the bay, and what is across it
      f('M0 268h320v132H0z', '#0a1a45') + f('M0 268h64l-5 5H0z', '#1d3a78') + c(32, 258, 26, G, 'opacity=".16" class="pt-glow"') + c(32, 258, 5.5, G, 'class="pt-glow"') + r(30.5, 262, 3, 7, '#cfe9dd') + f('M29 276h6l4 40H25z', G, 'opacity=".35"') + f('M24 286h16v2H24zM22 300h20v2H22z', '#081433') +
      // tail-coat
      f('M22 400C24 340 58 316 116 296L160 330L206 294C262 312 300 338 304 400z', K) + f('M206 294C262 312 300 338 304 400H262C262 352 238 316 206 294z', '#2b3f7c') + f('M22 400C24 340 58 316 116 296L112 304C70 326 44 350 42 400z', G, 'opacity=".5"') +
      f('M118 292L161 398L206 290L190 268H132z', '#fff8e8') + f('M118 292L161 398L161 300L132 268z', '#c9cfe6') +
      f('M112 298L104 330L122 340L150 400H164z', '#1a2654') + f('M210 294L222 330L202 340L176 400H161z', '#3a5098') +
      c(162, 344, 3, '#e0b25a') + c(162, 368, 3, '#e0b25a') +
      // the bandolier
      `<g transform="translate(-8 14)">` + f('M80 318L100 303L262 400H214z', '#7a4a2c') + f('M80 318L86 313L228 400H214z', '#a8693c') +
      [[118, 318], [148, 337], [178, 356]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(-56)">` + f('M-11 -5H30L46 0L30 5H-11z', '#e9d3a2') + f('M-11 0H30L46 0L30 5H-11z', '#b98d55') + f('M31 -5L49 0L31 5z', '#eef4fb') + r(-3, -8, 9, 16, '#54301d', 1) + '</g>').join('') + '</g>' +
      f('M130 226H192V268L162 290L130 268z', S) + f('M163 246L192 230V268L163 290z', L) + f('M130 236L192 232L166 258L130 268z', D, 'opacity=".5"') + f('M126 254L160 284L138 298L122 276zM196 250L162 284L188 296L202 272z', '#fffdf4') + f('M126 254L160 284L138 298L122 276z', '#ccd4ec') +
      // white tie
      f('M161 294L128 280V314zM163 294L200 278V314z', '#6d7db0') + f('M160 290L125 275V307zM162 290L198 273V307z', '#fff') + f('M160 290L125 275V290zM162 290L198 307L194 291z', '#b9c5e6') + r(153, 282, 16, 16, '#fffdf4', 4) + f('M153 286a4 4 0 0 1 4 -4h3v16h-3a4 4 0 0 1 -4 -4z', '#b9c5e6') +
      head({ box: b, cx: 160, top: 66, w: 57, jw: 47, eye: 152, nose: 191, mouth: 213, chin: 248, cw: 20, L, S, D, nw: 10 }) +
      // green from across the water, along the dark cheek
      f('M103 150C103 176 108 200 120 222L142 246L126 224C114 200 109 176 109 146z', G, 'opacity=".85"') +
      // hair: lacquered
      f('M98 152C88 84 118 44 166 46C216 46 236 88 221 150C216 142 214 124 209 110C176 112 146 104 130 88C116 106 108 124 106 146z', '#170f1c') + f('M130 88C146 104 176 112 209 110C204 96 192 82 176 74C160 82 142 86 130 88z', '#2c1a22') +
      l('M136 80C160 78 186 82 204 100M146 68C172 64 198 74 212 98M160 57C184 56 204 66 216 88', 3, '#8a5c4c') + l('M108 128C108 108 114 92 124 78', 2.5, G, 'opacity=".6"') +
      brow(167, 137, 33, 1, 7, '#170f1c', m) + brow(152, 137, 33, -1, 7, '#170f1c', m) + eye(186, 154, { ink: '#170f1c', iris: '#2f6fae', m, w: 14, h: 7.5 }) + eye(134, 154, { ink: '#170f1c', iris: '#2f6fae', white: '#e8b995', m, w: 14, h: 7.5 }) +
      // the smile: one of those rare ones, put away when things are serious
      (m.curl < -2 ? l('M139 211Q160 207 187 208', 3.6, '#7c2a2c') + l('M187 208l5 -4', 2.4, '#7c2a2c') :
      f(`M134 ${206 - m.curl * 0.5}Q162 ${214 + m.curl} 192 ${203 - m.curl * 0.5}Q180 ${226 + m.curl} 162 ${227 + m.curl}Q144 ${226 + m.curl} 134 ${206 - m.curl * 0.5}z`, '#7c2a2c') + f(`M139 ${209 - m.curl * 0.4}Q162 ${216 + m.curl} 187 ${206 - m.curl * 0.4}Q178 ${220 + m.curl} 162 ${220 + m.curl}Q147 ${219 + m.curl} 139 ${209 - m.curl * 0.4}z`, '#fffdf4') +
      l(`M130 ${204 - m.curl * 0.6}Q162 ${215 + m.curl} 196 ${200 - m.curl * 0.6}`, 2.4, '#5b2226')) + l('M198 190Q204 198 199 208', 2, S) + l('M148 233Q162 237 176 232', 2.4, S);
  },

  nick(b, m) {
    const L = '#f8cfa6', S = '#c07f58', D = '#7d4537', H = '#8a4f2a';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#17705c'], [1, '#0a3a34'])) +
      // the ticker, climbing, as it did
      [0, 1, 2, 3, 4, 5].map(i => f(`M0 ${330 - i * 62}L80 ${270 - i * 62}L160 ${330 - i * 62}L240 ${270 - i * 62}L320 ${330 - i * 62}V${346 - i * 62}L240 ${286 - i * 62}L160 ${346 - i * 62}L80 ${286 - i * 62}L0 ${346 - i * 62}z`, '#2b8c72', `opacity="${0.5 - i * 0.05}"`)).join('') +
      f('M18 400C22 338 62 318 118 298H202C262 316 298 338 304 400z', '#8f6a42') + f('M18 400C22 338 62 318 118 298L128 400z', '#5e4129') +
      l('M44 400L66 332M78 400L92 318M272 400L252 330M240 400L228 318M300 380L20 380M292 350L34 350', 1.6, '#b98f5c', 'opacity=".55"') +
      f('M122 290L160 392L200 290L190 262H132z', '#fff4dc') + f('M122 290L160 392V300L132 262z', '#c5cbb8') + f('M160 292L148 304L154 400H170L174 304z', '#8d2744') + f('M160 292L148 304L154 400H161z', '#5e1730') + l('M152 326L172 318M152 344L173 336M153 362L172 354M153 380L171 372', 2.6, '#e0b25a') +
      f('M116 296L104 334L124 344L152 400H160z', '#6f4e2f') + f('M206 294L220 334L198 344L170 400H160z', '#ab814f') + f('M124 262L160 294L138 308L118 286zM198 262L160 294L186 308L206 284z', '#fffdf4') + f('M124 262L160 294L138 308L118 286z', '#ccd1bf') +
      // a pencil behind the lapel, a bond in the pocket
      `<g transform="translate(238 352) rotate(9)">` + r(-20, -26, 40, 40, '#f3dfae', 1) + l('M-14 -19H14M-14 -13H14', 1.6, '#0f7a52') + c(0, -3, 5, '#0f7a52') + f('M-28 8H28V44H-28z', '#a47a49') + l('M-28 8H28', 2, '#6f4e2f') + '</g>' +
      f('M132 226H190V264L160 294L132 264z', S) + f('M162 244L190 230V264L162 292z', L) + f('M132 234L190 232L164 260L132 264z', D, 'opacity=".45"') +
      head({ box: b, cx: 160, top: 80, w: 55, jw: 43, eye: 160, nose: 196, mouth: 217, chin: 250, cw: 17, L, S, D, nw: 9 }) +
      f('M102 158C98 136 100 120 104 108H218C222 122 222 140 217 158C212 150 211 138 209 128H112C110 138 108 150 106 160z', H) + f('M160 108H218C222 122 222 140 217 158C212 150 211 138 209 128H160z', '#b06c38') +
      // boater
      `<g transform="rotate(-6 160 96)">` + f('M108 98V48Q160 36 212 48V98z', '#f6dfa0') + f('M108 98V48Q134 41 150 40V98z', '#c29a55') + f('M108 98V74Q160 64 212 74V98z', '#8d2744') + f('M108 98V74Q134 68 150 67V98z', '#5e1730') + e(160, 100, 92, 13, '#c29a55') + e(163, 97, 90, 11, '#f6dfa0') + f('M72 97Q160 116 250 98Q240 112 160 114Q84 112 72 97z', '#8a5a34') +
      l('M116 56H206M114 64H208', 1, '#c29a55', 'opacity=".7"') + '</g>' + f('M104 118Q160 134 216 114L214 126Q160 142 106 130z', D, 'opacity=".42"') +
      brow(168, 146, 30, 1, 6, H, m) + brow(152, 146, 30, -1, 6, '#5e3218', m) + eye(186, 163, { ink: '#2a1a1c', iris: '#5b7a56', m, w: 12, h: 6.5, look: -1.5 }) + eye(136, 163, { ink: '#2a1a1c', iris: '#5b7a56', white: '#e6b893', m, w: 12, h: 6.5, look: -1.5 }) +
      c(186, 163, 22, 'none', 'stroke="#e0b25a" stroke-width="3.4"') + c(135, 163, 22, 'none', 'stroke="#a8772f" stroke-width="3.4"') + l('M157 160Q161 156 164 160M208 158L216 155M113 159L105 156', 3, '#e0b25a') + f('M196 150a20 20 0 0 1 8 14l-9 11a20 20 0 0 0 5-13z', '#fff', 'opacity=".5"') +
      l(`M142 ${219 - m.curl * 0.6}Q160 ${221 + m.curl} 180 ${216 - m.curl * 0.8}`, 3.4, '#7d2f2f') + l('M152 229Q162 232 171 228', 2.4, S);
  },

  daisy(b, m) {
    const L = '#fff0dc', S = '#5d5a86', G = '#3dffa2', G2 = '#0f7a5c', H = '#1b1430';
    return r(0, 0, 320, 400, b.lin(0, 0, 320, 400, [0, '#0d6a55'], [0.42, '#0c2a4d'], [1, '#080f2a'])) +
      f('M-10 96L330 -60V20L-10 118zM-10 128L330 60V150L-10 150zM-10 160L330 190V290L-10 182z', G, 'opacity=".13"') + c(-6, 138, 88, G, 'opacity=".22" class="pt-glow"') + c(-6, 138, 48, G, 'opacity=".5" class="pt-glow"') + c(-6, 138, 22, '#d8ffec') +
      // the crossbow, slung
      `<g transform="translate(246 232) rotate(24)">` + r(-7, -120, 14, 250, '#6a3f2c', 3) + r(-7, -120, 5, 250, '#a5673f', 2) + f('M-78 -70Q0 -128 78 -70L74 -62Q0 -108 -74 -62z', '#dfe6ef') + f('M0 -114Q44 -108 78 -70L74 -62Q40 -92 0 -98z', '#8f9fc0') + l('M-76 -66L0 -20L76 -66', 1.6, '#f3dfae') + f('M-3 -150L0 -164L3 -150V-20H-3z', '#e9d3a2') + '</g>' +
      // white dress, bare shoulders
      f('M30 400C36 346 70 324 128 306L192 306C246 322 282 344 290 400z', S) + f('M30 400C36 346 70 324 128 306L160 400z', '#a9f5cf') + f('M128 306L192 306C246 322 282 344 290 400H160z', L) + f('M196 312C246 326 276 346 284 400H236C240 356 224 330 196 312z', '#c9b9cf') +
      f('M62 400C68 368 96 356 110 358Q160 392 212 356C232 356 248 372 252 400z', '#fffdf6') + f('M62 400C68 368 96 356 110 358Q134 378 160 378V400z', '#7fe3b9') + l('M100 400L112 366M128 400L134 374M192 400L188 374M224 400L210 364', 1.8, '#c8d4e6') +
      // rope
      l('M226 330C262 350 268 380 262 404M236 326C274 346 282 376 276 404', 8, '#d9b77a') + l('M230 334l8 -5M242 344l9 -6M252 356l10 -5M258 370l11 -3M261 384l11 -1', 2, '#8a6538') +
      f('M136 238H186V300Q160 322 136 300z', S) + f('M164 250L186 240V300Q176 312 164 314z', L) + f('M136 238H152L146 310Q138 306 136 300z', G) +
      // pearls, and pearls
      [...Array(13)].map((_, i) => { const a = Math.PI * (0.08 + 0.84 * i / 12); return c(n1(160 - Math.cos(a) * 34), n1(300 + Math.sin(a) * 18), 4.4, i < 5 ? '#b8ffdc' : '#fffaf0'); }).join('') + [...Array(19)].map((_, i) => { const a = Math.PI * (0.06 + 0.88 * i / 18); return c(n1(160 - Math.cos(a) * 48), n1(304 + Math.sin(a) * 62), 4.2, i < 7 ? '#8df7c6' : '#fff3df'); }).join('') +
      // back of the bob
      f('M92 176C82 96 112 58 162 58C214 58 240 98 228 180C226 212 216 230 204 236L190 190H128L116 236C102 226 94 206 92 176z', H) +
      head({ box: b, cx: 160, top: 78, w: 53, jw: 40, eye: 166, nose: 200, mouth: 220, chin: 250, cw: 13, L, S, D: '#3a3568', M: '#f2c9bf', nw: 7, ears: false }) +
      // the light from the dock, down the whole left of her
      f('M106 160C104 190 114 222 134 242L150 250L136 214L126 176L134 128L118 116C108 130 106 146 106 160z', G) + f('M126 176L134 128L146 122L142 170L150 214L150 250L136 214z', G2, 'opacity=".75"') +
      f('M197 196L206 190L200 210z', '#f2a79c', 'opacity=".9"') +
      // finger waves
      f('M94 178C80 92 112 52 164 52C216 52 244 94 227 182C222 200 214 206 206 208C214 186 206 176 208 160C210 146 202 138 202 126C176 132 146 120 134 104C126 116 118 122 118 136C118 150 108 156 110 172C112 188 118 196 118 210C104 208 96 196 94 178z', H) +
      l('M134 104C120 84 142 66 166 68M202 126C216 118 208 100 188 90M208 160C224 152 222 130 210 118M206 206C222 198 226 178 214 164', 3.4, '#5a4a86') + l('M118 136C106 128 108 104 122 92M110 172C98 162 98 140 108 128M118 208C104 200 100 186 106 176', 3.4, G, 'opacity=".9"') +
      // headband
      f('M99 122Q160 78 226 118L225 131Q160 92 98 136z', '#e0b25a') + f('M99 122Q116 108 136 101L134 113Q114 122 98 136z', '#8df7c6') + c(210, 116, 11, '#fff3df') + c(210, 116, 6, G) + f('M212 106C222 70 246 46 268 40C262 66 246 92 218 112z', '#fff3df') + f('M212 106C232 86 250 64 268 40C262 66 246 92 218 112z', '#c3b2d6') + l('M214 110C232 84 250 62 266 42', 1.6, '#e0b25a') +
      brow(167, 150, 29, 1, 3.6, H, m) + brow(152, 150, 29, -1, 3.6, '#06382c', m) + eye(186, 168, { ink: H, iris: '#3b6fb0', m, w: 14, h: 8.5, lid: 4, look: -2 }) + eye(134, 168, { ink: '#06382c', iris: '#0c5c8a', white: '#d6ffe9', m, w: 14, h: 8.5, lid: 4, look: -2 }) + l('M200 165l7 -5M197 161l5 -6', 2, H) + l('M120 165l-6 -4', 2, '#06382c') +
      f(`M146 ${220 - m.curl * 0.4}Q154 ${213 - m.curl * 0.2} 160 216Q167 ${213 - m.curl * 0.2} 176 ${219 - m.curl * 0.5}Q162 ${222 + m.curl * 0.5} 146 ${220 - m.curl * 0.4}z`, '#c81f45') + f(`M148 ${221 - m.curl * 0.3}Q162 ${223 + m.curl * 0.5} 174 ${220 - m.curl * 0.4}Q162 ${234 + m.curl * 0.4} 148 ${221 - m.curl * 0.3}z`, '#e8455f') + f(`M146 ${220 - m.curl * 0.4}Q154 214 158 217L156 ${227 + m.curl * 0.3}Q150 225 146 ${220 - m.curl * 0.4}z`, '#0b4a3c', 'opacity=".55"');
  },

  jordan(b, m) {
    const L = '#f0b27c', S = '#a8603f', D = '#6b3530', H = '#e8b24c';
    // profile, chin up, balancing something
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#ff9a6b'], [1, '#d8465a'])) + burst(176, 176, 0, 420, 18, -3, 357, '#ffc27f', 'opacity=".5"') + c(176, 176, 118, '#ffe3a1') +
      f('M0 336Q90 306 178 326T320 318V400H0z', '#1d6a55') + f('M0 336Q90 306 178 326L120 400H0z', '#124a40') + l('M44 330V214', 4, '#fff4dc') + f('M44 214L92 230L44 248z', '#7a1f3d') +
      // the seven-iron, over the shoulder
      `<g transform="rotate(35 244 210)">` + r(240, 40, 7, 330, '#dfe6ef', 2) + r(244, 40, 3, 330, '#8f9fc0') + f('M238 34H250L252 12Q230 0 206 10Q208 26 238 34z', '#e9eef5') + f('M214 13l28 14M224 9l22 12M236 8l12 8', '#8f9fc0') + l('M214 14L240 27M224 10L246 21M235 8L250 15', 1.6, '#7f8fb2') + '</g>' +
      // jersey
      f('M52 400C58 344 96 318 142 304L208 292C262 308 292 344 296 400z', '#fff4dc') + f('M196 296L208 292C262 308 292 344 296 400H226C232 360 222 326 196 296z', '#cfc3cf') + f('M52 400C58 344 96 318 142 304L150 304C118 328 96 356 94 400z', '#fffdf6') +
      f('M126 312L166 400H196L214 294L204 286L176 366L142 300z', '#16336e') + f('M126 312L166 400H176L142 300z', '#21468f') + l('M62 372Q160 388 292 366', 4, '#16336e', 'opacity=".25"') +
      // neck and head: facing left, thrown back
      f('M138 306L150 222L214 180L212 296Q178 346 138 306z', L) + f('M176 220L214 180L212 296Q196 322 176 326z', S) + f('M150 226L212 188V214L160 268z', D, 'opacity=".5"') +
      f('M146 82C118 90 108 112 107 132L104 144L84 166Q80 172 88 174L97 176L95 185L88 190L94 197L92 204Q92 210 97 214C96 222 98 230 110 233C130 238 150 232 168 220L212 190L222 140C220 100 190 72 146 82z', L) +
      f('M222 140L212 190L168 220C150 232 130 238 110 233C134 230 156 214 170 192L186 178L200 130z', S) + f('M97 176L108 171Q111 178 103 181z', D) + f('M122 184L156 164L150 192L132 206z', '#f58d68', 'opacity=".45"') +
      f('M184 150Q200 140 202 158Q202 176 186 178z', L) + l('M190 154Q197 152 196 162Q194 170 190 172', 2, D) +
      // hair the colour of an autumn leaf, under a visor
      f('M140 86C158 62 206 62 228 94C246 122 240 166 226 196C222 206 214 214 206 214C212 200 204 194 208 182C198 182 192 176 194 168C200 156 196 146 186 148C180 158 172 162 168 172C160 156 166 146 160 134C150 134 142 122 140 86z', H) + f('M190 72C212 78 224 88 230 98C246 122 240 166 226 196C222 206 214 214 206 214C212 200 204 194 208 182C222 158 222 104 190 72z', '#b06a2e') + l('M170 80C196 82 214 100 216 128M158 96C182 98 198 112 200 134', 3, '#fbdc8c') +
      f('M128 92Q172 74 230 104L232 118Q176 92 122 108z', '#16336e') + f('M126 96Q92 96 58 118Q54 124 62 125Q96 116 122 109z', '#21468f') + f('M62 125Q96 116 122 109L120 114Q92 124 66 130z', '#0a1836') + f('M110 114L122 109Q140 104 158 103L152 116Q128 114 108 128z', D, 'opacity=".4"') +
      // eye in profile, lowered: she is looking down it at you
      `<g class="pt-eye">` + f('M105 144L128 137Q126 150 110 151z', '#fff8ea') + c(113, 145, 4.6, '#4d6b7d') + c(112, 145, 2.2, '#1c1220') + l('M103 143Q116 132 131 138', 3.6, '#2a1420') + '</g>' + l('M130 138l6 -1M128 141l5 2', 2, '#2a1420') + l(`M108 ${127 - m.lift}Q120 ${118 - m.lift - m.tilt * 0.4} 138 ${126 - m.lift}`, 4, '#8a4a22') +
      f(`M90 196L113 ${194 - m.curl * 0.6}L95 199Q91 199 90 196z`, '#8f2136') + f(`M88 190Q96 187 100 191L113 ${194 - m.curl * 0.6}L94 197z`, '#d8354f') + f(`M94 198L113 ${194 - m.curl * 0.6}Q106 206 93 205z`, '#e8556a') + l(`M113 ${194 - m.curl * 0.6}q4 -1 5 -4`, 2, S) +
      // what she balances: a ball, naturally
      c(92, 60, 0, '#fff') + c(212, 240, 5, '#fff3df') + c(212, 240, 2.4, '#e0b25a');
  },

  tom(b, m) {
    const L = '#e4ead2', S = '#7f9a86', D = '#3d5552', K = '#12080f', R = '#c4122f';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#3a0716'], [0.6, '#a3132f'], [1, '#4d0a1c'])) + burst(160, 262, 0, 460, 20, 180, 360, '#ff4a3a', 'opacity=".22"') +
      // a palazzo behind him, columns
      [14, 54, 246, 286].map(x => r(x, 110, 20, 290, '#2a0611') + r(x - 5, 100, 30, 12, '#2a0611') + r(x + 3, 118, 3, 282, '#6d1024')).join('') + r(0, 84, 320, 17, '#2a0611') + r(0, 78, 320, 4, '#6d1024') +
      // cape collar, scarlet within
      f('M52 330L22 176L126 300zM268 330L298 176L194 300z', K) + f('M62 322L36 206L126 300zM258 322L284 206L194 300z', R) + f('M62 322L36 206L78 250L100 300z', '#7a0c20') +
      f('M-6 400C0 340 40 310 104 288H216C280 310 320 340 326 400z', '#241420') + f('M216 288C280 310 320 340 326 400H252C254 346 240 312 216 288z', '#54283a') +
      // riding coat, stock and pin
      f('M112 290L158 396L208 290L198 250H122z', '#f4efe0') + f('M112 290L158 396V300L122 250z', '#a4afa4') + f('M120 272Q160 300 202 270L206 292Q160 324 114 294z', '#fffdf4') + f('M120 272Q138 286 158 287V311Q134 308 114 294z', '#b6c1b4') + f('M146 300L160 296L176 300L186 352L160 366L136 352z', '#fffdf4') + f('M146 300L160 296V366L136 352z', '#b6c1b4') +
      l('M152 326a9 9 0 1 0 16 0', 4, '#e0b25a') + f('M108 292L92 336L118 346L150 400H162z', '#3a1c2a') + f('M212 290L230 336L204 346L174 400H160z', '#7a3a50') + c(120, 372, 4, '#e0b25a') + c(204, 372, 4, '#e0b25a') +
      // a bull's neck
      f('M108 212H214V276Q160 306 108 276z', S) + f('M162 230L214 216V276Q190 292 162 294z', L) + f('M108 230L214 228L176 254L108 268z', D, 'opacity=".6"') +
      head({ box: b, cx: 160, top: 70, w: 64, jw: 60, eye: 148, nose: 190, mouth: 214, chin: 256, cw: 30, L, S, D, nw: 12 }) +
      f('M190 214L214 196L206 232z', S, 'opacity=".8"') + f('M150 240Q162 236 174 240L170 256H154z', S, 'opacity=".6"') + l('M162 242V254', 2.6, D) +
      // straw hair, brushed back from a hard brow with a widow's peak
      f('M94 146C82 82 112 46 162 46C214 46 240 84 227 146C222 136 220 122 212 108L184 96L163 116L140 96L108 108C102 122 100 134 98 148z', '#caa24c') + f('M163 116L140 96L108 108C102 122 100 134 98 148L94 146C82 82 112 46 162 46z', '#6f5426') + l('M172 100C178 80 184 66 186 54M190 98C202 86 208 74 208 64M206 106C216 98 222 88 222 80', 3, '#f3d98a') + l('M152 100C146 80 140 68 138 54M130 98C120 86 114 78 112 68', 3, '#a07c3a') +
      brow(170, 137, 42, 1, 10, '#5a4218', { ...m, tilt: m.tilt - 5 }) + brow(150, 137, 42, -1, 10, '#33240f', { ...m, tilt: m.tilt - 5 }) +
      eye(190, 154, { ink: K, iris: '#ff2a3c', pupil: '#2a0008', m, w: 15, h: 6.4, lid: 4 }) + eye(130, 154, { ink: K, iris: '#ff2a3c', pupil: '#2a0008', white: '#b9c8ad', m, w: 15, h: 6.4, lid: 4 }) + l('M176 166Q190 172 204 164M116 166Q130 172 144 166', 2, D) +
      // the hard mouth, and what it is for
      f(`M130 ${213 - m.curl * 0.5}Q160 ${206} 194 ${210 - m.curl * 0.5}Q178 ${224} 160 224Q142 224 130 ${213 - m.curl * 0.5}z`, '#5c0a18') + l(`M126 ${214 - m.curl * 0.7}Q160 206 198 ${210 - m.curl * 0.7}`, 3.4, '#8a1024') + f('M138 212L144 232L150 210zM174 209L181 231L187 209z', '#fff') + f('M138 212L144 232L145 211zM174 209L181 231L181 209z', '#ccd8c8') + f('M151 211H173L171 216H153z', '#f4efe0') + c(144, 238, 2.6, R) + c(144, 246, 1.6, R);
  },

  wolfsheim(b, m) {
    const L = '#c9a27c', S = '#7d5742', D = '#43292a', F = '#5a4a48', F2 = '#8f7d74', K = '#1a1014';
    const tooth = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">` + f('M-9 -8Q-5 -12 0 -9Q5 -12 9 -8Q11 0 7 5L5 12Q3 13 2 6Q0 3 -2 6Q-3 13 -5 12L-7 5Q-11 0 -9 -8z', '#fffbe8') + f('M-9 -8Q-5 -12 -1 -9Q-4 0 -5 12L-7 5Q-11 0 -9 -8z', '#c9bb95') + '</g>';
    const tufts = (x, d) => l([[-4, 14], [-1, 17], [2, 16], [5, 13]].map(([dx, h]) => `M${x + dx * 0.6} 188Q${x + dx * 1.2 + d * 3} ${188 + h * 0.6} ${x + dx * 1.9 + d * 4} ${188 + h}`).join(''), 2.6, '#efe3d2');
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#f0b43c'], [1, '#b8661f'])) + c(160, 170, 150, '#ffd36b', 'opacity=".55"') +
      // the shadow he casts is somebody else's
      f('M20 400V236C18 190 36 160 58 142L50 58L98 110Q150 84 214 108L262 44L262 140C292 168 300 210 300 250V400z', '#7a3f18', 'opacity=".55"') +
      f('M4 400C10 344 56 322 110 306H210C266 322 310 344 316 400z', '#2c2436') + f('M210 306C266 322 310 344 316 400H232C238 356 230 326 210 306z', '#51435f') + l('M40 400L58 340M72 400L84 326M280 400L262 336M250 400L238 326', 1.6, '#8d7c9c', 'opacity=".5"') +
      f('M118 296L160 392L204 296L194 268H128z', '#fff4dc') + f('M118 296L160 392V300L128 268z', '#c8b99a') + f('M160 300L150 312L154 372L160 392L167 372L172 312z', '#1f6b52') + f('M160 300L150 312L154 372L160 392z', '#0f4335') + f('M112 302L104 336L124 346L152 400H160z', '#1d1726') + f('M208 300L218 336L198 346L170 400H160z', '#6a5a7a') +
      // fur at the collar
      f('M104 258L92 290L110 284L112 306L128 290L142 308L160 292L180 308L192 290L210 304L212 282L230 288L216 256z', F) + f('M160 292L180 308L192 290L210 304L212 282L230 288L216 256L160 262z', F2) +
      // ears, folded politely back beneath the homburg
      f('M92 150L66 104L112 118z', F) + f('M94 144L78 114L108 124z', D) + f('M228 150L254 102L208 118z', F2) + f('M226 144L242 114L212 124z', '#c08a70') +
      f('M98 146C88 170 88 214 104 240L122 262L160 274L200 262L218 240C232 214 232 170 222 146z', F) + f('M160 150H222C232 170 232 214 218 240L200 262L160 274z', F2) +
      head({ box: b, cx: 160, top: 90, w: 58, jw: 50, eye: 160, nose: 188, mouth: 220, chin: 252, cw: 22, L, S, D, nw: 14, ears: false }) +
      // whiskers sweeping in over the cheek
      f('M98 150L92 186L104 180L98 214L116 204L112 238L132 224L136 250L150 238L122 200L112 160z', F) + f('M222 150L229 186L216 180L223 214L205 204L210 238L189 224L185 250L172 240L199 200L210 160z', F2) + l('M214 168L220 186M206 188L214 206M196 208L202 224', 2, '#c9b8aa') +
      // the nose: broad, flat, and entirely canine
      f('M150 150Q160 146 171 150L177 172Q190 176 188 188Q180 196 162 195Q143 196 134 188Q132 177 145 172z', S) + f('M161 148Q168 148 171 150L177 172Q190 176 188 188Q180 196 162 195z', mix(L, '#ffffff', 0.12)) + f('M138 178Q160 168 184 178Q190 184 184 190Q172 187 162 197Q150 187 138 190Q132 184 138 178z', '#2a171c') + e(168, 178, 9, 2.6, '#7d5f60') + tufts(147, -1) + tufts(177, 1) + l('M162 197V207', 2.4, D) +
      // homburg
      f('M104 104C104 60 118 46 140 50Q160 58 182 48C206 44 216 64 216 104z', '#2c2436') + f('M160 55Q172 54 182 48C206 44 216 64 216 104H160z', '#51435f') + f('M104 104V88H216V104z', '#120d18') + f('M66 110Q70 96 92 100Q160 112 228 98Q250 94 254 108Q236 124 160 124Q86 124 66 110z', '#1d1726') + f('M160 112Q206 110 240 99Q252 98 254 108Q236 124 160 124z', '#51435f') + f('M100 122Q160 134 220 120L218 134Q160 146 102 136z', D, 'opacity=".5"') +
      brow(168, 151, 36, 1, 11, '#efe3d2', m) + brow(152, 151, 36, -1, 11, '#a08c80', m) + eye(188, 162, { ink: K, iris: '#ffb51f', pupil: K, m, w: 12, h: 6.4, white: '#ffe9b0' }) + eye(132, 162, { ink: K, iris: '#ffb51f', pupil: K, white: '#d8a865', m, w: 12, h: 6.4 }) +
      l(`M136 ${214 - m.curl}Q148 ${222 + m.curl} 162 208Q176 ${222 + m.curl} 190 ${212 - m.curl}`, 3.2, K) + f('M143 218L147 227L151 218zM173 218L177 227L181 217z', '#fffbe8') + l('M150 236Q162 240 174 235', 2.2, S) +
      // hands, folded; and the cuff buttons
      f('M84 400C80 372 92 354 118 352L150 362L152 400z', S) + f('M236 400C240 372 228 354 202 352L170 362L168 400z', L) + l('M112 366Q130 366 140 380M106 382Q122 380 132 392M208 366Q190 366 180 380M214 382Q198 380 188 392', 2.4, D) + f('M112 350l10 -7l2 11zM128 350l9 -6l1 11zM194 354l1 -11l9 7zM206 352l3 -10l8 9z', F) +
      f('M56 400L66 352L98 344L104 400z', '#fffdf4') + f('M264 400L254 352L222 344L216 400z', '#fffdf4') + f('M56 400L66 352L80 349L76 400z', '#c8b99a') + c(86, 372, 16, '#7a4a12') + c(86, 371, 14.5, '#e0a63a') + c(236, 372, 16, '#7a4a12') + c(236, 371, 14.5, '#ffd36b') + tooth(86, 372, 1) + tooth(236, 372, 1);
  },

  owleyes(b, m) {
    const L = '#ffcf9f', S = '#c07a4e', D = '#7a3f33', K = '#2b1622';
    const spine = (x, w, h, col, g) => r(x, 392 - h - 6, w, h + 8, col) + r(x, 392 - h + 8, w, 3, g) + r(x, 392 - h + 15, w, 1.5, g) + r(x, 370, w, 3, g);
    const shelf = (y, seed) => { let x = -4, i = seed, s = ''; const cols = ['#7a1f3d', '#1f6b52', '#a8521f', '#2b3f7c', '#5a2a5e', '#8a6a2a']; while (x < 320) { const w = 15 + (i * 7) % 12, h = 78 + (i * 13) % 24; s += r(x, y + 108 - h, w - 1.5, h, cols[i % 6]) + r(x, y + 118 - h, w - 1.5, 3, '#e0b25a', 0, 'opacity=".8"') + r(x, y + 90, w - 1.5, 2.5, '#e0b25a', 0, 'opacity=".6"'); x += w; i++; } return s + r(0, y + 108, 320, 10, '#4a2a1c') + r(0, y + 108, 320, 3, '#8a5a34'); };
    const lens = (x, dark) => c(x, 164, 42, '#e0b25a') + c(x, 164, 37, dark ? '#e9c79a' : '#fff6df') + `<g class="pt-eye">` + c(x + (dark ? 2 : -2), 164, n1(21 * m.open), dark ? '#b9682a' : '#e8892f') + c(x + (dark ? 2 : -2), 164, n1(14.5 * m.open), dark ? '#93471c' : '#c4611d') + c(x + (dark ? 2 : -2), 164, n1(9.5 * m.open), K) + c(x + 6, 157, 4.4, '#fff') + '</g>' + f(`M${x - 31} 150A34 34 0 0 1 ${x - 6} 131L${x - 16} 197A34 34 0 0 1 ${x - 33} 172z`, '#fff', 'opacity=".34"') + c(x, 164, 42, 'none', 'stroke="#8a5a1e" stroke-width="2"');
    return r(0, 0, 320, 400, '#24121c') + shelf(-14, 1) + shelf(104, 4) + shelf(222, 8) + r(0, 0, 320, 400, b.rad(190, 130, 260, [0, '#ffcf7a', 0.35], [0.55, '#3a1626', 0.35], [1, '#14081a', 0.85])) +
      // stout, in tweed and a loosened tie
      f('M4 400C8 330 54 304 104 292H218C270 304 314 332 318 400z', '#4a3a5e') + f('M218 292C270 304 314 332 318 400H240C244 346 236 312 218 292z', '#7d6790') + f('M108 288L160 396L214 288L204 262H118z', '#fff4dc') + f('M108 288L160 396V300L118 262z', '#cdb99a') + f('M160 296L132 284V312zM162 296L192 280V312z', '#c8342e') + f('M160 296L132 284V297zM162 296L192 312V296z', '#8a1c22') + c(161, 296, 7, '#e8503e') + f('M104 294L94 334L118 344L150 400H160z', '#33264a') + f('M216 292L228 334L204 344L172 400H160z', '#9a84ac') +
      f('M118 222H206V270Q160 306 118 270z', S) + f('M164 236L206 224V270Q188 288 164 290z', L) + f('M118 236L206 236Q170 268 118 262z', D, 'opacity=".5"') +
      head({ box: b, cx: 160, top: 74, w: 72, jw: 66, eye: 166, nose: 204, mouth: 226, chin: 258, cw: 34, L, S, D, nw: 12 }) + f('M116 250Q160 284 208 248Q196 274 160 276Q126 274 116 250z', S) + f('M162 264Q190 262 208 248Q196 274 162 276z', mix(L, S, 0.3)) +
      e(212, 206, 15, 10, '#ff8a6a', 'opacity=".55"') +
      // plumage
      f('M88 158C70 116 74 78 104 56L96 34L128 50Q160 38 194 50L226 32L218 56C248 80 250 118 232 158C228 140 220 128 210 120C196 112 176 112 162 124C148 112 126 112 112 120C100 128 92 140 88 158z', '#6a4430') + f('M162 124C176 112 196 112 210 120C220 128 228 140 232 158C250 118 248 80 218 56L226 32L194 50Q178 44 162 44z', '#a87248') + l('M176 100C180 82 188 68 198 58M194 104C204 92 212 80 214 68M212 112C224 104 230 94 232 84', 3, '#dba673') + l('M146 100C142 82 134 68 124 58M126 104C116 92 110 80 108 70M108 112C98 104 92 96 90 86', 3, '#8a5c40') +
      f('M154 172L162 168L171 172L170 206Q162 212 153 206z', S) + f('M162 168L171 172L170 206Q166 210 162 210z', '#ffe0b8') +
      lens(116, true) + lens(207, false) + l('M155 158Q161 150 168 158', 6, '#e0b25a') + l('M248 158L240 154M76 158L84 154', 5, '#e0b25a') +
      f(`M136 ${230 - m.curl * 0.3}Q160 ${238 + m.curl} 186 ${227 - m.curl * 0.5}Q176 ${245 + m.curl} 160 ${245 + m.curl}Q144 ${244 + m.curl} 136 ${230 - m.curl * 0.3}z`, '#6d2028') + f(`M146 ${239 + m.curl * 0.8}Q160 ${236 + m.curl} 174 ${238 + m.curl * 0.8}Q168 ${245 + m.curl} 160 ${245 + m.curl}Q152 ${245 + m.curl} 146 ${239 + m.curl * 0.8}z`, '#e06a62') +
      // it has pages and everything
      `<g transform="translate(56 352) rotate(-9)">` + f('M-44 -36H44V52H-44z', '#7a1f3d') + f('M-44 -36H-30V52H-44z', '#4e1026') + l('M-22 -28H36V44H-22z', 1.6, '#e0b25a') + burst(7, 26, 5, 24, 9, 180, 360, '#e0b25a') + c(7, -10, 6, '#e0b25a') + '</g>' + f('M88 372Q104 356 110 368L100 398H76z', S);
  },

  wilson(b, m) {
    const L = '#d9d3c6', S = '#8b8684', D = '#55505a', O = '#ff8a3a';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#8f94a0'], [0.6, '#b9ada2'], [1, '#6b6468'])) +
      f('M0 250Q60 190 130 236T320 200V400H0z', '#7d777a') + f('M0 290Q90 236 190 280T320 262V400H0z', '#5f5a61') + r(28, 96, 22, 160, '#4b4751') + r(24, 90, 30, 10, '#4b4751') + f('M30 88C10 60 60 54 40 26C80 40 66 66 50 88z', '#6b6670', 'opacity=".7"') + r(66, 130, 16, 120, '#57525c') +
      // forge light from below
      c(330, 400, 210, b.rad(330, 400, 210, [0, '#ffb35a', 0.95], [0.4, '#ff7a2a', 0.5], [1, '#ff7a2a', 0])) +
      f('M26 400C30 350 66 326 120 308H200C252 326 288 350 294 400z', '#4b5a72') + f('M200 308C252 326 288 350 294 400H226C230 360 222 330 200 308z', '#7f8ea2') + f('M284 368Q292 382 294 400H226Q228 384 226 370Q256 352 284 368z', O, 'opacity=".55"') +
      f('M126 304L160 346L196 304L186 280H134z', '#cfc6b6') + f('M126 304L160 346V306L134 280z', '#8f8886') + f('M96 400V346H226V400z', '#5a3b2c') + f('M160 346H226V400H160z', '#8a5a3c') + f('M96 346L108 310L122 306L116 346zM226 346L212 310L198 306L204 346z', '#5a3b2c') + f('M196 372H226V400H190z', O, 'opacity=".5"') + c(112, 354, 4, '#e0b25a') + c(210, 354, 4, '#e0b25a') + l('M108 366H214', 1.6, '#3a241b', 'stroke-dasharray="5 4"') +
      f('M134 234H186V284Q160 312 134 284z', S) + f('M162 248L186 238V284Q176 298 162 300z', L) + f('M134 242L186 240L164 262L134 274z', D, 'opacity=".6"') + f('M172 296Q186 292 186 276V262Q174 280 164 288z', O, 'opacity=".7"') +
      head({ box: b, cx: 160, top: 84, w: 52, jw: 38, eye: 164, nose: 200, mouth: 222, chin: 256, cw: 14, L, S, D, nw: 8 }) +
      f('M186 194L212 176L198 222L182 240z', S, 'opacity=".75"') + f('M172 254L196 232L206 204Q208 230 190 248Q180 256 172 254z', O, 'opacity=".9"') +
      f('M106 152C100 132 104 118 108 110H214C218 122 220 138 214 154C208 144 206 134 204 126H114C110 134 110 144 106 152z', '#b7a47e') + f('M160 110H214C218 122 220 138 214 154C208 144 206 134 204 126H160z', '#e0cfa2') +
      // cap, with the ash on it, and goggles pushed up
      f('M100 116C92 70 122 50 164 50C210 50 232 76 220 116z', '#4c4852') + f('M162 50C210 50 232 76 220 116H162z', '#7b747c') + f('M98 118Q96 106 108 108Q160 98 214 108Q246 114 250 128Q212 122 160 122Q118 122 98 118z', '#37333d') + f('M104 74Q120 48 164 46Q208 46 222 78Q206 62 164 62Q124 62 104 74z', '#c9c2b8') + c(132, 92, 15, '#2a2630') + c(132, 92, 11, '#5f7486') + c(184, 90, 15, '#2a2630') + c(184, 90, 11, '#ffb35a') + l('M147 91H169M117 93L101 98M199 90L219 96', 5, '#2a2630') + f('M126 86l7 -4l-9 14z', '#fff', 'opacity=".6"') + f('M178 84l7 -4l-9 14z', '#fff', 'opacity=".8"') +
      brow(168, 152, 29, 1, 5, '#8d7a58', { ...m, tilt: m.tilt + 5 }) + brow(152, 152, 29, -1, 5, '#5e5148', { ...m, tilt: m.tilt + 5 }) + eye(185, 167, { ink: '#38323c', iris: '#8fc3e8', m, w: 12, h: 6.4, look: 1, up: -1 }) + eye(135, 167, { ink: '#38323c', iris: '#8fc3e8', white: '#b9b4ae', m, w: 12, h: 6.4, look: 1, up: -1 }) + l('M174 180Q185 186 197 179M124 180Q135 186 146 181', 2.2, D) +
      l(`M143 ${225 - m.curl * 0.4}Q160 ${221 + m.curl} 178 ${224 - m.curl * 0.6}`, 3.2, '#5c4348') + [[120, 210], [128, 222], [196, 200], [206, 188], [146, 244], [176, 130]].map(([x, y]) => c(x, y, 1.8, '#6b6468')).join('') +
      // what floats
      [[40, 60, 3], [276, 90, 4], [250, 40, 2.5], [70, 180, 3], [296, 170, 2.5], [18, 220, 3.5], [268, 226, 3], [230, 26, 2]].map(([x, y, q]) => c(x, y, q, '#e4ddd2', 'opacity=".8" class="pt-drift"')).join('');
  },

  myrtle(b, m) {
    const L = '#ffc39a', S = '#c9654f', D = '#7f2b3c', H = '#b8341f', G = '#3dffa2';
    const curls = [[104, 116, 21], [96, 148, 20], [98, 180, 19], [108, 208, 16], [124, 90, 21], [150, 76, 21], [178, 78, 20], [202, 94, 20], [220, 120, 20], [226, 150, 20], [222, 180, 19], [212, 208, 16]];
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#5a2a78'], [1, '#c23a63'])) + [0, 1, 2, 3, 4].map(i => c(160, 170, 250 - i * 42, i % 2 ? '#7d3a8c' : '#a83c78', 'opacity=".55"')).join('') +
      // electric bulbs
      [...Array(14)].map((_, i) => { const a = Math.PI * (1 + i / 13); return c(n1(160 + Math.cos(a) * 146), n1(176 + Math.sin(a) * 150), 8, '#ffd36b', 'opacity=".28"') + c(n1(160 + Math.cos(a) * 146), n1(176 + Math.sin(a) * 150), 4.2, '#fff4c8'); }).join('') +
      // blue crêpe-de-chine, spotted
      f('M16 400C22 340 62 318 118 302H206C262 318 298 340 304 400z', L) + f('M16 400C22 340 62 318 118 302L150 400z', S) + f('M40 400C46 366 74 352 96 336L160 384L226 334C252 352 276 366 280 400z', '#1c3f9a') + f('M40 400C46 366 74 352 96 336L160 384V400z', '#122866') + [[70, 380], [98, 366], [104, 390], [132, 382], [188, 384], [214, 364], [224, 388], [250, 374], [262, 392]].map(([x, y]) => c(x, y, 4.4, '#f3dfae')).join('') +
      f('M132 236H192V300Q160 326 132 300z', S) + f('M164 250L192 240V300Q180 316 164 318z', L) + f('M132 246L192 244L164 270L132 280z', D, 'opacity=".5"') + l('M122 306Q160 346 204 304', 5, '#e0b25a') + f('M160 326l-9 12l9 14l9 -14z', G) + f('M160 326l-9 12l9 14z', '#0f7a52') +
      curls.map(([x, y, q]) => c(x, y, q, x < 160 ? '#6d1626' : H)).join('') +
      head({ box: b, cx: 160, top: 80, w: 59, jw: 52, eye: 162, nose: 198, mouth: 220, chin: 254, cw: 20, L, S, D, nw: 9 }) + e(200, 202, 15, 9, '#ff6a5a', 'opacity=".5"') +
      f('M108 140C112 104 140 92 162 100C184 88 212 104 214 142C202 126 186 118 164 124C142 116 120 124 108 140z', H) + f('M108 140C112 104 140 92 162 100L164 124C142 116 120 124 108 140z', '#6d1626') +
      curls.map(([x, y, q]) => l(`M${x - q * 0.45} ${y + q * 0.3}A${n1(q * 0.52)} ${n1(q * 0.52)} 0 1 1 ${x + q * 0.4} ${y + q * 0.35}`, 2.6, x < 160 ? '#a42a32' : '#f27a44')).join('') + l('M128 116Q146 104 160 112M172 112Q192 104 206 122', 2.6, '#f27a44') +
      c(226, 212, 7, '#e0b25a') + f('M226 218l-7 20h14z', G) + c(97, 212, 7, '#a8772f') + f('M97 218l-7 20h14z', '#0f7a52') +
      brow(168, 145, 32, 1, 4.4, '#4d0f1c', { ...m, lift: m.lift + 3 }) + brow(152, 145, 32, -1, 4.4, '#4d0f1c', { ...m, lift: m.lift + 3 }) + f('M170 156Q188 142 206 156L204 162Q188 150 172 162z', '#6f8fe0', 'opacity=".85"') + eye(187, 166, { ink: '#2a0a18', iris: '#4b7a4a', m, w: 14, h: 7.6, lid: 4.2 }) + eye(133, 166, { ink: '#2a0a18', iris: '#4b7a4a', white: '#f0b49a', m, w: 14, h: 7.6, lid: 4.2 }) + l('M202 163l7 -5M118 163l-7 -5', 2.4, '#2a0a18') + c(204, 214, 2.4, '#4d0f1c') +
      f(`M136 ${220 - m.curl * 0.5}Q150 ${209 - m.curl * 0.2} 161 214Q172 ${209 - m.curl * 0.2} 188 ${218 - m.curl * 0.5}Q162 ${224 + m.curl * 0.4} 136 ${220 - m.curl * 0.5}z`, '#b5122e') + f(`M138 ${221 - m.curl * 0.4}Q162 ${225 + m.curl * 0.4} 186 ${219 - m.curl * 0.4}Q176 ${238 + m.curl * 0.3} 160 ${238 + m.curl * 0.3}Q146 ${237} 138 ${221 - m.curl * 0.4}z`, '#e8303f') + f('M164 229Q174 230 180 225Q174 234 166 234z', '#ff8a8a') +
      // the dog, indeterminate, and slightly luminous
      `<g class="pt-glow">` + c(262, 350, 56, G, 'opacity=".16"') + '</g>' + f('M218 400C214 366 228 344 236 338L230 318L250 328Q264 322 278 328L298 316L292 340C302 350 306 372 302 400z', '#8df7b4') + f('M262 326Q272 325 278 328L298 316L292 340C302 350 306 372 302 400H266z', '#3aa36c') + f('M240 368Q262 352 286 368L282 396H244z', '#d8ffe4') + e(263, 366, 7.5, 5, '#0a2a24') + c(249, 350, 4, '#0a2a24') + c(277, 350, 4, '#0a2a24') + c(250.4, 348.6, 1.3, '#fff') + c(278.4, 348.6, 1.3, '#fff') + l('M263 371V380M263 380Q256 386 250 382M263 380Q270 386 276 382', 2, '#0a2a24') + l('M240 396Q246 390 244 382M288 396Q282 390 284 382', 2, '#5fd596');
  },

  klipspringer(b, m) {
    const L = '#dffcf4', S = '#6fc3bd', D = '#2f7f8b', K = '#0d3a4e';
    // a man-shaped draught, with a piano behind it
    const keys = [...Array(17)].map((_, i) => { const x = -20 + i * 23, y = 96 + Math.sin(i * 0.52) * 34; return `<g transform="translate(${x} ${n1(y)}) rotate(${n1(Math.cos(i * 0.52) * 24)})">` + r(0, 0, 21.5, 122, i % 2 ? '#d7ecec' : '#eefafa', 2) + (i % 7 === 2 || i % 7 === 6 ? '' : r(15, 0, 13, 72, '#0b2338', 2)) + '</g>'; }).join('');
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#0f2f55'], [1, '#0a1836'])) + c(250, 62, 34, '#bfd9ff', 'opacity=".25"') + `<g opacity=".85">${keys}</g>` + r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#0f2f55', 0.1], [0.6, '#0f2f55', 0.75], [1, '#0a1836', 1])) +
      `<g class="pt-drift" opacity=".94">` +
      // pyjamas, dissolving
      f('M40 388C40 344 74 322 124 306H198C250 322 284 344 284 384Q270 376 262 396Q250 378 236 398Q222 380 206 400Q190 382 174 402Q158 384 142 400Q126 382 110 398Q96 380 82 396Q68 376 40 388z', b.lin(0, 300, 0, 402, [0, '#8fdcd4'], [0.7, '#4a9fae', 0.8], [1, '#4a9fae', 0.05])) + l('M66 380L88 324M98 388L112 314M240 384L230 318M268 374L250 328', 5, '#d4fbf3', 'opacity=".4"') +
      f('M128 298L160 352L196 298L186 276H136z', '#c5f5ec') + f('M124 302L112 330L136 340L160 368V350zM200 300L212 330L188 340L162 368V350z', '#eafff9') + f('M124 302L112 330L136 340L160 368V350z', '#7fcfc9') +
      f('M134 234H188V286Q160 314 134 286z', S) + f('M164 246L188 238V286Q178 298 164 300z', L) + f('M134 242L188 240L164 262L134 274z', D, 'opacity=".5"') +
      head({ box: b, cx: 160, top: 86, w: 53, jw: 42, eye: 164, nose: 200, mouth: 224, chin: 254, cw: 15, L, S, D, nw: 9 }) +
      // scanty blond hair, uncombed since the encore
      f('M104 150C94 116 104 88 124 82L110 62L140 74L138 50L162 70L178 46L184 72L212 58L202 84C222 94 226 122 216 152C210 138 208 124 200 114C176 122 144 112 128 104C114 114 108 130 104 150z', '#bfeee0') + f('M104 150C94 116 104 88 124 82L110 62L140 74L138 50L160 69L156 112Q138 109 128 104C114 114 108 130 104 150z', '#5fb0b4') + l('M172 84Q186 90 196 104M150 80Q142 90 136 100', 2.6, '#f4fffb') +
      brow(168, 149, 30, 1, 4.6, D, { ...m, tilt: m.tilt + 4, lift: m.lift + 2 }) + brow(152, 149, 30, -1, 4.6, K, { ...m, tilt: m.tilt + 4, lift: m.lift + 2 }) +
      `<g class="pt-eye">` + e(187, 166, 11, n1(8 * m.open), K) + e(134, 166, 11, n1(8 * m.open), K) + c(189, 163, 3, '#fff') + c(136, 163, 3, '#fff') + '</g>' +
      // shell-rimmed glasses
      c(187, 166, 23, 'none', 'stroke="#0d3a4e" stroke-width="5"') + c(134, 166, 23, 'none', 'stroke="#0d3a4e" stroke-width="5"') + l('M157 163Q160 159 164 163M210 160L218 156M111 160L103 157', 4.4, K) + f('M198 152a21 21 0 0 1 8 15l-10 11a21 21 0 0 0 6-14z', '#fff', 'opacity=".55"') +
      f(`M151 ${222 - m.curl * 0.2}Q160 ${216 - m.curl} 171 ${221 - m.curl * 0.2}Q174 ${233 + m.curl * 0.4} 161 234Q149 ${233 + m.curl * 0.4} 151 ${222 - m.curl * 0.2}z`, K) + '</g>' +
      // a note or two that got away
      `<g class="pt-drift" fill="#8ff0e0"><ellipse cx="42" cy="252" rx="9" ry="6.500" transform="rotate(-20 42 252)"/><path d="M48 250V214L78 206V240H74V216L52 222V250z"/><ellipse cx="70" cy="242" rx="9" ry="6.500" transform="rotate(-20 70 242)"/><ellipse cx="270" cy="286" rx="8" ry="6" transform="rotate(-20 270 286)"/><path d="M275 284V250Q290 256 288 272Q284 262 279 262V284z"/></g>`;
  },

  biloxi(b, m) {
    const L = '#ead9b4', S = '#9a8668', D = '#54483f', K = '#171018';
    const coffin = (x, y, k, a, col, col2) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${a})">` + f('M-26 -80H26L48 -34L30 92H-30L-48 -34z', col) + f('M0 -80H26L48 -34L30 92H0z', col2) + l('M-20 -70H20L38 -32L23 82H-23L-38 -32z', 2, '#e0b25a') + '</g>';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#4d6b4a'], [1, '#1d3233'])) + coffin(160, 178, 2.15, 0, '#6a3f2c', '#8a5638') + burst(160, 150, 60, 300, 24, 0, 360, '#f3dfae', 'opacity=".07"') +
      coffin(34, 330, 0.8, -9, '#4a2a1c', '#6a3f2c') + coffin(292, 336, 0.8, 9, '#4a2a1c', '#6a3f2c') +
      f('M44 400C46 350 80 326 126 312H196C244 326 276 350 280 400z', K) + f('M196 312C244 326 276 350 280 400H222C228 360 218 332 196 312z', '#40324a') + f('M130 304L160 390L192 304L184 280H138z', '#f1e8d2') + f('M130 304L160 390V310L138 280z', '#a89c86') + f('M156 312H165L170 372L160 388L151 372z', K) + f('M126 308L118 342L136 350L156 400H161z', '#2a1f33') + f('M196 306L204 342L186 350L168 400H160z', '#5a4666') +
      // the tape
      l('M120 306C104 340 104 372 112 402', 13, '#f3dfae') + l('M202 304C220 338 222 372 214 402', 13, '#f3dfae') + [322, 336, 350, 364, 378, 392].map((y, i) => l(`M${[109, 105, 103, 103, 104, 106][i]} ${y}h8M${[207, 212, 215, 216, 215, 212][i]} ${y}h-7`, 1.8, '#8a2434')).join('') +
      f('M138 236H184V286Q160 312 138 286z', S) + f('M162 250L184 240V286Q174 298 162 302z', L) + f('M138 244L184 242L163 264L138 278z', D, 'opacity=".7"') + f('M132 280L160 302L144 316L126 298zM190 278L160 302L178 316L196 296z', '#fffaf0') + f('M132 280L160 302L144 316L126 298z', '#a89c86') +
      // long face, longer day
      head({ box: b, cx: 160, top: 84, w: 49, jw: 35, eye: 160, nose: 206, mouth: 230, chin: 270, cw: 15, L, S, D, nw: 8 }) + f('M184 192L206 176L194 232L178 252z', S, 'opacity=".85"') + f('M178 212L190 206L184 240z', D, 'opacity=".5"') +
      f('M108 158C104 134 106 118 112 108H210C216 120 216 138 212 158C206 150 206 134 202 126H118C114 134 114 150 108 158z', K) + f('M202 126L212 158L208 188L202 160zM118 126L108 158L112 188L118 160z', '#40324a') +
      // stovepipe with a crape band
      f('M112 110L106 14H214L210 110z', K) + f('M162 14H214L210 110H162z', '#40324a') + f('M111 100L110 78H212L211 100z', '#7a1f3d') + f('M162 78H212L211 100H162z', '#b03052') + e(160, 110, 74, 11, '#0c070e') + f('M160 101Q220 100 234 110Q220 121 160 121z', '#40324a') + e(160, 14, 54, 6, '#2a1f33') + f('M112 122Q160 134 210 120L208 132Q160 146 114 134z', D, 'opacity=".5"') +
      brow(167, 150, 30, 1, 5, K, { ...m, tilt: m.tilt + 6, lift: m.lift + 3 }) + brow(153, 150, 30, -1, 5, K, { ...m, tilt: m.tilt + 6, lift: m.lift + 3 }) +
      // on the point of fainting
      `<g class="pt-eye">` + f('M172 164Q185 155 199 163Q186 176 172 164z', '#fffaf0') + f('M121 164Q134 155 148 164Q135 176 121 164z', '#c9b894') + c(186, 168, 4.4, K) + c(134, 168, 4.4, K) + f('M170 165Q185 148 201 163Q186 168 170 165z', mix(L, S, 0.6)) + f('M119 165Q134 148 150 164Q135 169 119 165z', D) + l('M170 165Q186 169 201 163M119 165Q134 169 150 164', 3, K) + '</g>' + l('M174 176Q186 184 199 175M122 176Q134 184 147 177', 2.4, '#6a4a5e') +
      l(`M144 ${234 - m.curl * 0.3}Q160 ${229 + m.curl} 176 ${233 - m.curl * 0.5}`, 3, '#5a3038') + l('M152 243Q160 246 168 242', 2, D) +
      // a pencil, and a carnation that has also had enough
      `<g transform="translate(27 -4) rotate(-14 200 150)">` + r(180, 146, 60, 7, '#e0b25a', 1) + f('M180 146L168 149.500L180 153z', '#f3dfae') + r(232, 146, 9, 7, '#d8354f', 2) + '</g>' + c(196, 344, 11, '#fff4f0') + c(191, 340, 6, '#ffd4d4') + c(200, 347, 6, '#f2b7bf') + l('M196 355Q192 368 198 378', 2.4, '#3a7a52');
  },

  eckleburg(b, m) {
    const Y = '#f2b92e', Y2 = '#a36b12', blue = '#2f7fd6';
    const lens = (x, dark) => c(x, 172, 72, dark ? Y2 : Y) + c(x, 172, 72, 'none', `stroke="${dark ? '#6e4508' : '#c98d1c'}" stroke-width="3"`) + c(x, 172, 57, dark ? '#c9d2d0' : '#f4f1e2') + `<g class="pt-eye">` + c(x, 172, n1(38 * m.open), dark ? '#1b549a' : blue) + burst(x, 172, 16, n1(37 * m.open), 22, 0, 360, dark ? '#3f7fc0' : '#8cc4ff', 'opacity=".8"') + c(x, 172, 17, '#0a1428') + c(x + 13, 157, 8, '#fff') + c(x - 11, 184, 4, '#fff', 'opacity=".7"') + '</g>' +
      f(`M${x - 58} ${150}Q${x} ${92 - m.lift} ${x + 58} 150Q${x} ${126} ${x - 58} 150z`, dark ? '#54606a' : '#8b9599') + f(`M${x - 46} 142A54 54 0 0 1 ${x - 14} 120L${x - 32} 214A54 54 0 0 1 ${x - 54} 186z`, '#fff', 'opacity=".2"');
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#3c4654'], [0.55, '#8d8a86'], [1, '#5a5552'])) + burst(160, 340, 40, 460, 16, 180, 360, '#fff', 'opacity=".05"') +
      // hoarding
      r(-4, 60, 328, 222, '#35556a') + [0, 1, 2, 3, 4, 5, 6, 7].map(i => r(-4, 60 + i * 28, 328, 26, i % 2 ? '#3f6478' : '#456d80')).join('') + f('M20 60l6 40l-9 30l7 60l-8 92h-20V60zM300 60l-5 60l8 30l-10 70l6 62h25V60z', '#2c4656', 'opacity=".6"') +
      f('M52 60h34l-6 26l-14 -8zM200 282l10 -30l16 12l8 18z', '#8fa5a8', 'opacity=".5"') + r(-4, 54, 328, 8, '#1f2a36') + r(-4, 280, 328, 9, '#1f2a36') + r(56, 289, 12, 120, '#1f2a36') + r(252, 289, 12, 120, '#1f2a36') + l('M62 300L258 392M258 300L62 392', 5, '#1f2a36') +
      lens(82, true) + lens(238, false) + l('M144 150Q160 132 176 150', 13, Y) + l('M144 150Q152 141 160 139', 13, Y2) + l('M10 156L-6 148M310 156L326 148', 12, Y) +
      // bulbs along the top, some working
      [...Array(11)].map((_, i) => c(10 + i * 30, 44, 7, i % 4 === 2 ? '#4a4a4e' : '#fff1b8') + (i % 4 === 2 ? '' : c(10 + i * 30, 44, 13, '#ffd36b', 'opacity=".25"'))).join('') +
      f('M0 372Q70 316 150 356T320 330V400H0z', '#6f6a66') + f('M0 388Q100 350 200 382T320 366V400H0z', '#4b4744') + [[50, 356], [64, 352], [262, 344]].map(([x, y]) => f(`M${x} ${y}v-16q4 -6 8 0v16z`, '#38343a') + c(x + 4, y - 21, 4, '#38343a')).join('') + `<g transform="rotate(-1 160 262)"><text x="160" y="272" text-anchor="middle" font-family="Limelight, serif" font-size="17" letter-spacing="3" fill="#e9dfc2" opacity=".75">DR. T. J. ECKLEBURG</text></g>`;
  },

  butler(b, m) {
    const L = '#f3cfb2', S = '#a87560', D = '#5e3a3f', K = '#120d18';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#f3e2b8'], [1, '#d8b06a'])) + burst(160, 420, 60, 520, 26, 180, 360, '#e6c581', 'opacity=".8"') + r(24, 0, 5, 400, '#7a1f3d') + r(34, 0, 2, 400, '#7a1f3d') + r(291, 0, 5, 400, '#7a1f3d') + r(284, 0, 2, 400, '#7a1f3d') +
      f('M30 400C32 344 70 322 122 306H200C252 322 288 344 292 400z', K) + f('M200 306C252 322 288 344 292 400H226C232 356 222 326 200 306z', '#3b3350') + f('M124 300L161 398L200 300L190 272H132z', '#fffdf4') + f('M124 300L161 398V304L132 272z', '#c5bfd2') + f('M120 304L112 340L132 350L154 400H163z', '#251d33') + f('M204 302L212 340L192 350L170 400H160z', '#564a70') + f('M161 296L134 286V308zM162 296L190 284V308z', K) + r(155, 290, 13, 13, '#3b3350', 3) + c(161, 330, 3, '#1a1424') + c(161, 352, 3, '#1a1424') +
      f('M130 218H194V276Q160 306 130 276z', S) + f('M164 236L194 224V276Q182 292 164 294z', L) + f('M130 232L194 230L166 256L130 266z', D, 'opacity=".6"') + f('M128 262L160 290L142 304L122 284zM196 260L160 290L182 304L202 282z', '#fffdf4') + f('M128 262L160 290L142 304L122 284z', '#c5bfd2') +
      // seen from slightly beneath, which is where one is
      head({ box: b, cx: 160, top: 56, w: 53, jw: 47, eye: 140, nose: 170, mouth: 200, chin: 244, cw: 22, L, S, D, nw: 11 }) + e(170, 173, 5, 2.6, D) + e(152, 173, 4.6, 2.4, '#3a2028') + l('M186 176Q194 188 190 204M138 178Q130 190 134 204', 2.4, S) + l('M186 176Q194 188 190 204', 2.4, S) +
      f('M108 146C98 116 102 96 110 84Q116 92 118 104Q112 122 112 146zM214 146C224 116 220 94 211 82Q204 92 203 104Q210 122 209 146z', '#c9c4d0') + f('M108 146C98 116 102 96 110 84Q116 92 118 104Q112 122 112 146z', '#7a7488') + f('M178 66Q200 76 204 98Q190 78 172 74z', '#fff2e2') + l('M118 80Q150 60 200 78', 2.4, '#7a7488', 'opacity=".5"') +
      brow(168, 126, 32, 1, 5, '#8d879a', { ...m, lift: m.lift + 6 }) + brow(152, 128, 32, -1, 5, '#4d4858', m) +
      // eyes closed: he has seen it
      f('M172 142Q186 132 201 142Q187 148 172 142z', mix(L, S, 0.45)) + f('M120 143Q134 133 148 143Q134 149 120 143z', D, 'opacity=".7"') + l('M171 142Q187 151 202 141M119 143Q134 152 149 143', 3.2, K) + l(`M140 ${203 - m.curl * 0.4}Q160 ${199 + m.curl} 182 ${201 - m.curl * 0.6}`, 3.4, '#6a2f35') + l('M150 213Q161 217 172 212', 2.2, S) +
      // the thumb, insured by Lloyd's
      `<g transform="translate(250 296)">` + f('M-22 104L-26 40Q-30 18 -10 14L-14 -30Q-14 -48 0 -48Q14 -48 14 -30L16 10Q34 14 34 34L32 104z', '#fffdf4') + f('M-22 104L-26 40Q-30 18 -10 14L-14 -30Q-14 -46 -2 -48Q-6 -10 0 14Q-10 30 -6 104z', '#c5bfd2') + l('M16 26Q4 22 -4 30M22 48Q6 44 -4 52M24 70Q8 66 -2 74', 2.6, '#a49db4') + burst(0, -40, 26, 44, 9, 190, 350, '#7a1f3d', '', 0.42) + '</g>' +
      // and one of two hundred oranges
      c(62, 372, 25, '#ff8a2a') + f('M62 347a25 25 0 0 0 0 50a34 34 0 0 1 0 -50z', '#c4561a') + c(70, 362, 5, '#ffd0a0') + f('M62 348q10 -14 22 -10q-6 14 -22 10z', '#1f6b52');
  },

  narrator(b, m) {
    // The man in the moon, who was there, and has read the papers.
    const L = '#fff3cf', S = '#e0b25a', D = '#8f6227', K = '#101a3c';
    return r(0, 0, 320, 400, b.lin(0, 0, 0, 400, [0, '#0a1440'], [0.7, '#2b3f8c'], [1, '#6a4a9a'])) + [[40, 50], [84, 96], [30, 150], [282, 60], [296, 150], [250, 30], [60, 230], [290, 240], [130, 28]].map(([x, y], i) => f(`M${x} ${y - 9 - i % 3 * 3}L${x + 2.4} ${y - 2.4}L${x + 9 + i % 3 * 3} ${y}L${x + 2.4} ${y + 2.4}L${x} ${y + 9 + i % 3 * 3}L${x - 2.4} ${y + 2.4}L${x - 9 - i % 3 * 3} ${y}L${x - 2.4} ${y - 2.4}z`, '#fff3cf', 'opacity=".85"')).join('') +
      burst(176, 180, 130, 440, 24, 0, 360, '#fff', 'opacity=".05"') +
      // crescent in profile, facing left
      f('M196 66C262 72 300 126 296 190C292 256 236 304 172 298C150 296 128 286 114 272C140 276 158 268 162 254Q164 246 156 242Q148 238 146 232L152 226L144 220Q142 214 150 210L122 196Q116 190 124 184L150 160Q156 148 152 134Q152 92 196 66z', S) + f('M196 66C262 72 300 126 296 190C292 256 236 304 172 298C196 296 236 270 246 220C256 160 236 96 196 66z', L) + f('M150 160Q156 148 152 134Q152 92 196 66Q170 100 174 140Q176 158 164 168z', D, 'opacity=".45"') + f('M122 196L150 210Q158 204 150 194z', D) + f('M196 226Q216 214 220 196Q228 224 206 238z', '#fbd58b', 'opacity=".8"') +
      `<g class="pt-eye">` + f('M158 164Q174 152 192 162Q176 174 158 164z', '#fffdf2') + c(168, 163, 5.4, '#2b4f9c') + c(167, 163, 2.6, K) + l('M156 164Q174 148 194 161', 3.6, K) + '</g>' + l(`M156 ${146 - m.lift}Q172 ${132 - m.lift} 194 ${142 - m.lift}`, 5, D) + c(175, 164, 25, 'none', 'stroke="#fff4dc" stroke-width="3.4"') + l('M200 168C216 200 212 260 224 306', 2, '#fff4dc') +
      l(`M146 ${226}Q166 ${228 + m.curl} 180 ${218 - m.curl * 0.6}`, 3.4, '#6d3a1a') +
      // topper
      `<g transform="rotate(20 214 70)">` + f('M168 72L162 -8H254L248 72z', K) + f('M210 -8H254L248 72H210z', '#3a4fa0') + f('M167 60L166 42H251L249 60z', '#7a1f3d') + f('M210 42H251L249 60H210z', '#c0365a') + e(208, 74, 72, 10, '#080f28') + f('M208 66Q262 64 278 74Q262 84 208 84z', '#3a4fa0') + '</g>' +
      // clouds, and the evening edition
      f('M0 344Q26 312 60 330Q84 300 124 322Q160 300 196 326Q236 304 262 328Q296 312 320 336V400H0z', '#f2ecff') + f('M0 368Q40 340 84 358Q130 336 172 358Q220 338 260 360Q296 346 320 362V400H0z', '#c3b2e6') + `<g transform="translate(92 316) rotate(-10)">` + f('M-50 -34H50V46H-50z', '#fff8e4') + f('M-50 -34H-46V46H-50z', '#c9b98f') + l('M-38 -22H38', 6, K) + l('M-38 -10H38M-38 26H-4M-38 18H-4M-38 10H-4M-38 2H-4M6 34H38', 2, '#6b6f8c') + r(6, 0, 32, 28, '#8c93b8') + '</g>';
  },
};
CAST.unknown = CAST.narrator;

const NAMES = {
  nick: 'Nick Carraway', gatsby: 'Jay Gatsby', daisy: 'Daisy Buchanan', jordan: 'Jordan Baker', tom: 'Tom Buchanan', wolfsheim: 'Meyer Wolfsheim', owleyes: 'Owl-Eyes', wilson: 'George Wilson',
  myrtle: 'Myrtle Wilson', klipspringer: 'Klipspringer', biloxi: '“Blocks” Biloxi', eckleburg: 'Dr. T. J. Eckleburg', butler: 'The Butler', narrator: 'The Evening Edition',
};
export const PORTRAIT_KEYS = Object.keys(NAMES);
export const castName = who => NAMES[who] || 'A Guest';

/** An SVG string for `who`, sized by its container. */
export function portrait(who, mood = 'calm') {
  const b = box(), draw = CAST[who] || CAST.unknown, body = draw(b, MOODS[mood] || MOODS.calm);
  return `<svg class="portrait pt-${who}" viewBox="0 0 320 400" role="img" aria-label="${castName(who)}" preserveAspectRatio="xMidYMid slice" focusable="false"><defs>${b.defs}</defs>${body}</svg>`;
}
