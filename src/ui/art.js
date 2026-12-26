// Printed matter: the five playbills, the engravings in the Gazette, the deco furniture. All SVG strings, all original.
let serial = 0;
const n1 = v => Math.round(v * 10) / 10;
const f = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const l = (d, w, stroke, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const c = (x, y, r, fill, more = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${fill}" ${more}/>`;
const r = (x, y, w, h, fill, rx = 0, more = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${rx}" fill="${fill}" ${more}/>`;
export function rays(x, y, r0, r1, n, a0, a1, fill, more = '', duty = 0.5) {
  let d = ''; const step = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const p = (a0 + step * i) * Math.PI / 180, q = p + step * duty * Math.PI / 180, at = (a, R) => n1(x + Math.cos(a) * R) + ' ' + n1(y + Math.sin(a) * R);
    d += `M${at(p, r0)}L${at(p, r1)}L${at(q, r1)}L${at(q, r0)}z`;
  }
  return f(d, fill, more);
}
const lin = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, col, a]) => `<stop offset="${o}" stop-color="${col}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const bat = (x, y, k, col, a = 0) => `<path transform="translate(${x} ${y}) scale(${k}) rotate(${a})" fill="${col}" d="M0 4C-3 2-4-2-3-5L-1-3H1L3-5C4-2 3 2 0 4zM-3-2C-10-9-19-9-26-4C-21-4-19-1-19 2C-16 0-13 1-11 4C-9 2-6 2-2 4zM3-2C10-9 19-9 26-4C21-4 19-1 19 2C16 0 13 1 11 4C9 2 6 2 2 4z"/>`;
const firework = (x, y, R, n, col, core) => { let d = '', dots = ''; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = i % 2 ? R : R * 0.72; d += `M${n1(x + Math.cos(a) * R * 0.24)} ${n1(y + Math.sin(a) * R * 0.24)}L${n1(x + Math.cos(a) * q)} ${n1(y + Math.sin(a) * q)}`; dots += c(x + Math.cos(a) * (q + 5), y + Math.sin(a) * (q + 5), i % 2 ? 2.4 : 1.7, col); } return l(d, 2, col) + dots + c(x, y, R * 0.1, core); };
/** A gentleman, in silhouette, with something wrong with him. */
const gent = (x, y, k, col, eye) => `<g transform="translate(${x} ${y}) scale(${k})">` + f('M-6 -46h12v10h5v3H-11v-3h5zM-5 -32h10v8c4 2 8 5 8 11l2 17h-6l-2 -8l1 26H1l-1 -20l-1 20H-8l1 -26l-2 8h-6l2 -17c0 -6 4 -9 8 -11z', col) + (eye ? c(-2, -29, 1.1, eye) + c(2.4, -29, 1.1, eye) : '') + '</g>';
/** A wolf in evening dress, head back, addressing the moon. Origin at the middle of his collar. */
const howler = (col, lit, eye) => f('M-46 60C-50 26 -42 4 -30 -8L-40 -10L-29 -22L-38 -28L-25 -38L-32 -46L-18 -52L-37 -82L-6 -70C0 -76 8 -82 16 -86L46 -116Q54 -122 56 -113L52 -106L26 -78L60 -96Q66 -96 63 -89L44 -62C38 -52 32 -44 28 -34L36 -26L27 -18C44 0 52 24 48 60z', col) +
  f('M-6 -70C0 -76 8 -82 16 -86L46 -116Q50 -119 53 -118L20 -82L4 -66z', lit) + f('M-18 -52L-37 -82L-20 -72L-12 -60z', lit) + f('M46 -103l1 9l5 -6zM38 -96l1 8l5 -5zM50 -91l-4 -8l-2 10z', '#fff4dc') + f('M4 -67L15 -72L10 -63z', eye) + l('M-20 -34L-10 -24M-24 -20L-12 -8M-8 -40L2 -30', 2.4, lit);
const windows = (x, y, cols, rows, w, h, gx, gy, on, off, seed = 3) => { let s = ''; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) s += r(x + i * gx, y + j * gy, w, h, (i * 7 + j * 5 + seed * (i + j)) % 4 ? on : off); return s; };

const COVERS = {
  westegg(id) {
    const wing = s => `<g transform="translate(150 0) scale(${s} 1)">` + r(34, 238, 62, 72, s > 0 ? '#e9d9b4' : '#a89fb8') + r(34, 232, 66, 7, '#fff4dc') + r(92, 254, 34, 56, s > 0 ? '#cfc0a0' : '#8b84a6') + r(90, 249, 39, 6, '#f3dfae') + [42, 60, 78].map(x => r(x, 248, 10, 20, '#ffd36b', 5) + r(x, 280, 10, 22, '#ffb46b')).join('') + [98, 112].map(x => r(x, 264, 8, 18, '#ffd36b', 4)).join('') + '</g>';
    return `<defs>${lin(id + 'a', [[0, '#0b1c4e'], [0.65, '#2a56a8'], [1, '#8e6fc0']])}${lin(id + 'b', [[0, '#2c6a5b'], [1, '#0e3a38']])}</defs>` + r(0, 0, 300, 400, `url(#${id}a)`) + rays(150, 300, 60, 420, 26, 180, 360, '#7ea2ee', 'opacity=".17"') +
      c(150, 130, 78, '#fff8dc', 'opacity=".14"') + c(150, 130, 64, '#fdf1c4') + c(128, 116, 9, '#ecd79a') + c(170, 148, 12, '#ecd79a') + c(172, 104, 5, '#ecd79a') +
      firework(52, 84, 38, 18, '#ff8a72', '#fff') + firework(252, 66, 32, 16, '#b79cff', '#fff') + firework(244, 168, 22, 14, '#3dffa2', '#fff') + firework(40, 178, 20, 14, '#ffd36b', '#fff') +
      wing(-1) + wing(1) +
      // the ziggurat in the middle
      f('M106 310V214H122V186H132V160H141V136H147V112H153V136H159V160H168V186H178V214H194V310z', '#fff4dc') + f('M106 310V214H122V186H132V160H141V136H147V112H150V310z', '#b9aec6') + r(148.6, 92, 2.8, 24, '#e0b25a') + c(150, 90, 4.5, '#3dffa2') +
      [118, 132, 160, 174].map(x => r(x, 224, 8, 40, '#ffd36b', 4)).join('') + r(145, 172, 10, 34, '#ffd36b', 5) + r(134, 196, 6, 14, '#ffb46b', 3) + r(160, 196, 6, 14, '#ffb46b', 3) + f('M138 310V286a12 12 0 0 1 24 0V310z', '#ff8a72') + rays(150, 226, 0, 0, 1, 0, 1, '#fff') +
      r(0, 308, 300, 92, `url(#${id}b)`) + f('M0 312Q75 300 150 310T300 308V322Q200 318 150 322T0 324z', '#3f8a72') + f('M118 322H182L214 400H86z', '#1a4f86') + f('M124 326H176L204 400H96z', '#5fa6e0') + f('M140 326H160L170 400H130z', '#fdf1c4', 'opacity=".75"') + l('M108 350H192M104 368H198M98 386H204', 2, '#eaf4ff', 'opacity=".6"') +
      // strings of lamps
      l('M0 262Q50 318 104 262M196 262Q250 318 300 262', 1.2, '#f3dfae') + [[14, 276], [32, 288], [52, 291], [72, 286], [90, 274], [210, 274], [228, 286], [248, 291], [268, 288], [286, 276]].map(([x, y], i) => c(x, y, 4.6, ['#ff8a72', '#ffd36b', '#b79cff', '#a6e36e', '#ffb46b'][i % 5])).join('') +
      gent(38, 384, 1.15, '#0a1430', '#ff4a5a') + gent(66, 372, 0.85, '#0f1c42', '#ff4a5a') + gent(262, 386, 1.2, '#0a1430', '#ff4a5a') + gent(236, 370, 0.8, '#0f1c42', '#ff4a5a') + bat(96, 58, 0.55, '#0a1430', -8) + bat(208, 116, 0.42, '#0a1430', 10);
  },
  ashes(id) {
    const eye = x => c(x, 118, 50, '#f2b92e') + c(x, 118, 41, '#f7f1df') + c(x, 118, 27, '#2f7fd6') + rays(x, 118, 12, 26, 18, 0, 360, '#8cc4ff', 'opacity=".8"') + c(x, 118, 12, '#0a1428') + c(x + 8, 108, 5.5, '#fff') + f(`M${x - 41} 102Q${x} 62 ${x + 41} 102Q${x} 84 ${x - 41} 102z`, '#8b9599');
    const digger = (x, y, k, a = 0) => `<g transform="translate(${x} ${y}) scale(${k}) rotate(${a})">` + f('M-4 -40a6 6 0 1 1 9 0l5 6l3 18l-6 1l1 15l3 18H4L0 2L-5 18h-7l3 -20l-2 -16z', '#2c2a30') + l('M-2 -22L18 -14M18 -34L10 8', 2.6, '#2c2a30') + f('M20 -44q8 2 6 12l-9 -2z', '#6e6a70') + '</g>';
    return `<defs>${lin(id + 'a', [[0, '#5a5f52'], [0.5, '#b0a888'], [1, '#d8b48a']])}</defs>` + r(0, 0, 300, 400, `url(#${id}a)`) + rays(150, 250, 40, 420, 22, 180, 360, '#fff3cf', 'opacity=".12"') +
      eye(92) + eye(208) + l('M134 104Q150 90 166 104', 10, '#f2b92e') + l('M42 106L0 92M258 106L300 92', 9, '#f2b92e') +
      f('M0 214Q54 168 118 204Q176 164 232 200Q270 186 300 198V400H0z', '#9a948c') + f('M118 204Q176 164 232 200Q200 214 188 262z', '#b8b0a4') +
      // train, on its way to somewhere better
      f('M0 236H300V240H0z', '#4b4750') + r(16, 222, 40, 14, '#6b2435') + r(60, 222, 40, 14, '#6b2435') + r(104, 222, 40, 14, '#6b2435') + f('M150 236V226H176V216H188V236z', '#2c2a30') + r(154, 216, 5, 10, '#2c2a30') + [20, 32, 44, 64, 76, 88, 108, 120, 132].map(x => r(x, 226, 7, 5, '#ffd36b')).join('') + f('M156 214Q148 196 128 198Q112 188 96 196Q120 206 134 206Q148 208 156 214z', '#e9e2d4', 'opacity=".8"') +
      f('M0 278Q70 226 146 262Q222 226 300 268V400H0z', '#77716e') + f('M146 262Q222 226 300 268V400H200z', '#8f8884') +
      digger(40, 262, 0.9, -4) + digger(92, 250, 0.82) + digger(206, 246, 0.86) + digger(262, 256, 0.95, 4) +
      f('M0 330Q90 288 176 318T300 312V400H0z', '#4e4a50') +
      // garage, with the fire lit
      r(110, 288, 82, 54, '#3b3742') + f('M104 290L151 264L198 290z', '#2a2730') + f('M151 264L198 290H151z', '#565160') + r(122, 304, 34, 38, '#ff8a3a') + r(128, 310, 22, 32, '#ffd36b') + r(166, 304, 16, 14, '#ffb35a') + c(151, 280, 4, '#ffd36b') + f('M122 342H156L186 400H76z', '#ffb35a', 'opacity=".35"') +
      f('M0 372Q70 344 128 366T300 352V400H0z', '#2c2a30') + digger(246, 392, 1.5, 3) + digger(38, 398, 1.7, -5) + [[20, 40], [60, 180], [280, 190], [262, 30], [150, 40], [140, 172], [230, 300], [70, 300], [196, 380]].map(([x, y], i) => c(x, y, 1.6 + i % 3, '#efe7d6', 'opacity=".8"')).join('');
  },
  speakeasy(id) {
    const tower = (x, w, top, col, lit, seed) => f(`M${x} 400V${top + 40}H${x + w * 0.14}V${top + 18}H${x + w * 0.3}V${top}H${x + w * 0.7}V${top + 18}H${x + w * 0.86}V${top + 40}H${x + w}V400z`, col) + windows(x + w * 0.16, top + 50, Math.max(2, Math.floor(w / 13)), 18, 5, 9, (w * 0.78) / Math.max(2, Math.floor(w / 13)), 17, lit, '#00000022', seed);
    return `<defs>${lin(id + 'a', [[0, '#1c0f3e'], [0.55, '#6a2a6e'], [1, '#e0703f']])}</defs>` + r(0, 0, 300, 400, `url(#${id}a)`) + f('M90 400L20 -10H70zM210 400L262 -10H300V40z', '#ffe9a8', 'opacity=".16"') + rays(150, 146, 80, 400, 20, 0, 360, '#ffcf7a', 'opacity=".1"') + c(150, 146, 84, '#ffe9a8', 'opacity=".2"') + c(150, 146, 70, '#ffe39a') + c(126, 124, 9, '#f0c56a') + c(178, 170, 7, '#f0c56a') +
      tower(60, 40, 128, '#4a2560', '#ffcf7a', 2) + tower(204, 40, 116, '#4a2560', '#ffcf7a', 5) + tower(-24, 74, 60, '#2a1546', '#ffb46b', 3) + tower(250, 78, 44, '#2a1546', '#ffb46b', 4) + r(286, 6, 3, 42, '#e0b25a') + r(11, 24, 3, 38, '#e0b25a') +
      // the gentleman from lunch
      `<g transform="translate(148 206) scale(1.02)">${howler('#140b26', '#4a2c6e', '#ffb51f')}</g>` + f('M122 236L152 262L180 234L178 266H126z', '#fff4dc') + f('M146 246l6 6l6 -6l4 20h-20z', '#1f6b52') +
      // street and door
      f('M0 266H300V400H0z', '#1a0e30') + f('M52 400V276H248V400z', '#30194c') + f('M46 268H254V280H46z', '#e0b25a') + rays(150, 334, 20, 66, 13, 180, 360, '#8d4a8c', '', 0.55) + f('M112 400V330a38 38 0 0 1 76 0V400z', '#7a1f3d') + f('M150 292a38 38 0 0 1 38 38V400H150z', '#a53054') + r(132, 332, 36, 12, '#140b26', 2) + c(143, 338, 3.4, '#ffd36b') + c(157, 338, 3.4, '#ffd36b') + c(178, 366, 3.6, '#e0b25a') + l('M122 354H178M122 388H178', 1.6, '#e0b25a', 'opacity=".6"') +
      // the sign over a drug-store that sells no drugs
      `<g transform="translate(76 322)">` + r(-19, -30, 38, 62, '#0f0820', 4) + l('M-12 -18H12L0 -2zM0 -2V16M-8 18H8', 2.6, '#3dffa2') + c(5, -13, 2.6, '#ff8a72') + '</g>' + `<g transform="translate(224 322)">` + r(-19, -30, 38, 62, '#0f0820', 4) + c(0, 0, 12, 'none', 'stroke="#ff8a72" stroke-width="2.6"') + l('M-7 -9Q-1 0 -7 9M7 -9Q1 0 7 9', 1.8, '#ffd36b') + '</g>' + gent(30, 392, 1.25, '#07030f', '#ffb51f') + gent(272, 394, 1.3, '#07030f', '#ffb51f') + bat(60, 96, 0.4, '#140b26') + bat(236, 84, 0.45, '#140b26', 12);
  },
  plaza(id) {
    let win = ''; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { if (i === 4 && j > 2) continue; const lit = (i * 5 + j * 3) % 4; win += r(66 + i * 19.4, 156 + j * 23, 9.5, 14.5, lit ? '#ffcf7a' : '#7d3b52', 1.5) + (lit === 2 ? r(66 + i * 19.4, 163 + j * 23, 9.5, 7.5, '#8df0e0') : ''); }
    return `<defs>${lin(id + 'a', [[0, '#8d1f3a'], [0.5, '#ff6a4a'], [1, '#ffc46b']])}${lin(id + 'b', [[0, '#fff4dc'], [1, '#f0c79a']], 1, 0)}</defs>` + r(0, 0, 300, 400, `url(#${id}a)`) + rays(150, 150, 70, 440, 28, 0, 360, '#ffd98a', 'opacity=".26"') + c(150, 92, 70, '#ffe9a8') + c(150, 92, 86, '#ffe9a8', 'opacity=".25"') +
      [0, 1, 2].map(i => l(`M${12 + i * 8} ${70 + i * 30}q12 -10 24 0t24 0M${232 - i * 6} ${60 + i * 34}q12 -10 24 0t24 0`, 2, '#ffe9a8', 'opacity=".6"')).join('') +
      // the chateau on Fifth-ninth Street
      f('M52 316V148H248V316z', `url(#${id}b)`) + f('M52 316V148H82V316z', '#d99a86') + f('M46 148L62 108H238L254 148z', '#2f8a78') + f('M46 148L62 108H92L82 148z', '#1c5a56') + f('M126 148L134 78Q150 62 166 78L174 148z', '#2f8a78') + f('M126 148L134 78Q142 68 150 67V148z', '#1c5a56') + f('M60 148L66 96L78 80L90 96L96 148z', '#2f8a78') + f('M60 148L66 96L78 80V148z', '#1c5a56') + f('M204 148L210 96L222 80L234 96L240 148z', '#3da390') + f('M204 148L210 96L222 80V148z', '#2f8a78') + r(77, 62, 2, 20, '#e0b25a') + r(221, 62, 2, 20, '#e0b25a') + r(149, 44, 2, 24, '#e0b25a') + f('M151 44h20l-5 5l5 5h-20z', '#fff4dc') + [74, 218, 146].map(x => r(x, 116, 8, 14, '#ffcf7a', 4)).join('') + r(44, 146, 212, 5, '#fff4dc') + win +
      // the lift
      f('M128 316V226Q150 206 172 226V316z', '#5a1830') + `<g transform="translate(150 270) scale(.52)">` + f('M-26 -84H26L48 -36L30 88H-30L-48 -36z', '#2a0f1c') + f('M-20 -76H20L40 -34L25 80H-25L-40 -34z', '#ffd36b') + f('M0 -76H20L40 -34L25 80H0z', '#fff1b8') + '</g>' + `<g>${gent(150, 300, 0.92, '#1a0a14', '#ff3a4a')}</g>` +
      f('M0 316H300V400H0z', '#8d2a48') + f('M0 316H300V324H0z', '#ffd98a') + f('M118 324H182L216 400H84z', '#d8354f') + f('M150 324H182L216 400H150z', '#ef5a5f') +
      // ice, dear
      `<g transform="translate(46 356)">` + f('M-30 -14H30L22 34H-22z', '#cfd8ea') + f('M-30 -14H-6L-10 34H-22z', '#8f9fc0') + r(-34, -19, 68, 7, '#eef4fb', 3) + r(-20, -36, 18, 18, '#d8fff6', 2, 'transform="rotate(-12 -10 -27)"') + r(2, -34, 17, 17, '#bff3ea', 2, 'transform="rotate(14 10 -26)"') + '</g>' + `<g transform="translate(254 356)">` + f('M-17 -34H17L12 34H-12z', '#d8fff6', 'opacity=".55"') + f('M-14 -14H14L10.500 31H-10.500z', '#8ff0e0') + c(-16, -34, 9, '#a6e36e') + c(-16, -34, 6, '#e9ffd0') + l('M8 -30L16 -58', 3, '#fff4dc') + r(-8, -8, 9, 9, '#eafff9', 1, 'transform="rotate(12)"') + '</g>' + bat(36, 40, 0.5, '#5a0f24', -10) + bat(262, 34, 0.6, '#5a0f24', 8);
  },
  eastegg(id) {
    return `<defs>${lin(id + 'a', [[0, '#050d24'], [0.55, '#0e3f5a'], [1, '#17705c']])}${lin(id + 'b', [[0, '#0c4a52'], [1, '#04142c']])}<radialGradient id="${id}c"><stop offset="0" stop-color="#d8ffec"/><stop offset=".18" stop-color="#3dffa2" stop-opacity=".9"/><stop offset="1" stop-color="#3dffa2" stop-opacity="0"/></radialGradient></defs>` + r(0, 0, 300, 400, `url(#${id}a)`) + rays(150, 214, 20, 440, 18, 0, 360, '#3dffa2', 'opacity=".15"') +
      // white palace, asleep since 1689
      f('M0 236V176Q40 156 92 168Q128 176 146 214V236z', '#0a2b34') + f('M300 236V170Q262 150 212 166Q176 178 160 214V236z', '#0a2b34') +
      `<g transform="translate(196 100)">` + r(0, 26, 92, 50, '#e8eef2') + r(0, 26, 24, 50, '#8fa3b8') + f('M22 26L46 4L70 26z', '#fff') + f('M22 26L46 4V26z', '#a9b9ca') + r(-6, 24, 104, 5, '#fff') + [26, 36, 46, 56, 66].map(x => r(x, 29, 4, 47, '#fff')).join('') + [6, 16, 76, 85].map(x => r(x, 38, 5, 14, '#c4122f')).join('') + r(43, 56, 10, 20, '#5a0f24') + r(-10, 76, 112, 5, '#c9d6e0') + f('M-10 81H102V88H-10z', '#0a2b34') + '</g>' +
      [[34, 150], [56, 142], [80, 150]].map(([x, y]) => f(`M${x} ${y + 26}Q${x - 8} ${y} ${x} ${y - 26}Q${x + 8} ${y} ${x} ${y + 26}z`, '#06202a')).join('') + bat(76, 54, 0.95, '#02060f', -6) + bat(214, 46, 0.7, '#02060f', 10) + bat(138, 88, 0.5, '#02060f') + bat(258, 84, 0.42, '#02060f', -14) + bat(34, 96, 0.45, '#02060f', 12) + bat(172, 24, 0.4, '#02060f') +
      r(0, 234, 300, 166, `url(#${id}b)`) + [0, 1, 2, 3, 4, 5].map(i => l(`M${150 - 14 - i * 9} ${246 + i * 16}H${150 + 14 + i * 9}`, 3 + i * 0.6, '#3dffa2', `opacity="${0.75 - i * 0.09}"`)).join('') + l('M16 262H64M236 268H290M30 296H80M224 304H270M8 330H50M250 340H296', 2, '#4fb0a4', 'opacity=".5"') +
      // the dock
      f('M136 238H164L236 400H64z', '#5a4636') + f('M136 238H150V400H64z', '#7d624a') + [244, 251, 260, 271, 285, 302, 323, 349, 380].map(y => { const k = (y - 238) / 162; return l(`M${n1(136 - 72 * k)} ${y}H${n1(164 + 72 * k)}`, 1.4 + k * 2, '#2a1f1c'); }).join('') + [[134, 236, 0.6], [166, 236, 0.6], [112, 292, 1], [188, 292, 1], [78, 368, 1.7], [222, 368, 1.7]].map(([x, y, k]) => r(x - 4 * k, y - 16 * k, 8 * k, 26 * k, '#3a2b26', 2) + r(x - 5 * k, y - 18 * k, 10 * k, 4 * k, '#8d7056', 1)).join('') +
      c(150, 208, 92, `url(#${id}c)`) + r(147, 212, 6, 28, '#f3dfae') + r(141, 206, 18, 4, '#e0b25a') + r(143, 192, 14, 15, '#eafff4', 3) + f('M139 192L150 182L161 192z', '#e0b25a') +
      // Daisy, with rope
      `<g transform="translate(150 316)">` + f('M-6 -40C-10 -30 -9 -22 -12 -8L-20 34H20L12 -8C9 -22 10 -30 6 -40z', '#fff8ee') + f('M-6 -40C-10 -30 -9 -22 -12 -8L-20 34H-2L-2 -40z', '#8df7c6') + c(0, -50, 9.5, '#1b1430') + f('M-9 -52Q0 -58 9 -52V-49Q0 -55 -9 -49z', '#e0b25a') + l('M8 -36L18 -16L10 -4M-8 -36L-18 -18', 4.5, '#ffe3cf') + l('M-26 -14Q0 -40 30 -22M-26 -14L30 -22', 2, '#dfe6ef') + l('M-24 -8L26 -30', 3.4, '#8d5a34') + '</g>' + l('M70 392q14 -10 28 0t28 0', 0, '#fff');
  },
};
export const cover = key => `<svg class="sc-cover" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${(COVERS[key] || COVERS.westegg)('cv' + (++serial).toString(36))}</svg>`;

// ───────────────────────── Engravings, in one ink ─────────────────────────
// Tone comes from ruled lines of three weights, as it would from a wood block.
const INK = '#1d1712';
const ENGRAVED = {
  party: h => f('M0 0H240V150H0z', h[1]) + c(120, 74, 52, '#f4ead2') + rays(120, 74, 56, 170, 26, 0, 360, '#f4ead2', '', 0.45) + `<g transform="translate(120 84)">` + f('M-34 -48H34Q34 -14 4 -9V38H26V46H-26V38H-4V-9Q-34 -14 -34 -48z', '#fbf3df') + f('M4 -9V38H26V46H0V-9z', h[2]) + f('M-31 -36H31Q28 -15 0 -13Q-28 -15 -31 -36z', h[1]) + f('M8 -14Q28 -18 31 -36H16Q16 -22 8 -14z', h[3]) + l('M-34 -48H34Q34 -14 4 -9V38H26V46H-26V38H-4V-9Q-34 -14 -34 -48z', 2.2, INK) + [[-14, -60], [4, -66], [18, -56], [-4, -78], [12, -84]].map(([x, y], i) => c(x, y, 2 + i % 3, 'none', `stroke="${INK}" stroke-width="1.4"`)).join('') + '</g>' + [[40, 150], [66, 146], [176, 147], [204, 151]].map(([x, y], i) => gent(x, y - 12, 1.1 + (i % 2) * 0.2, INK, '#fbf3df')).join(''),
  bat: h => f('M0 0H240V150H0z', h[2]) + c(174, 46, 34, '#fbf3df') + `<g transform="translate(112 78) scale(3.1) rotate(-6)">` + f('M0 4C-3 2-4-2-3-5L-1-3H1L3-5C4-2 3 2 0 4zM-3-2C-10-9-19-9-26-4C-21-4-19-1-19 2C-16 0-13 1-11 4C-9 2-6 2-2 4zM3-2C10-9 19-9 26-4C21-4 19-1 19 2C16 0 13 1 11 4C9 2 6 2 2 4z', INK) + f('M-2 -6.500L-1 -10L0 -7.500L1 -10L2 -6.500z', '#fbf3df', `stroke="${INK}" stroke-width=".4"`) + c(-1.2, -1.5, 0.7, '#fbf3df') + c(1.2, -1.5, 0.7, '#fbf3df') + '</g>' + f('M0 128Q60 112 120 126T240 120V150H0z', INK),
  house: h => f('M0 0H240V150H0z', h[1]) + rays(120, 130, 20, 220, 22, 180, 360, '#f4ead2', '', 0.4) + f('M76 130V80H92V60H102V40H112V20H128V40H138V60H148V80H164V130z', '#fbf3df', `stroke="${INK}" stroke-width="2"`) + f('M120 20H128V40H138V60H148V80H164V130H120z', h[2]) + r(20, 92, 56, 38, '#fbf3df', 0, `stroke="${INK}" stroke-width="2"`) + r(164, 92, 56, 38, h[3], 0, `stroke="${INK}" stroke-width="2"`) + [28, 42, 56, 86, 98, 136, 148, 172, 186, 200].map(x => r(x, 98, 7, 16, INK, 3)).join('') + r(114, 104, 12, 26, INK, 6) + f('M0 130H240V150H0z', INK) + l('M0 138H240M0 144H240', 1, '#fbf3df'),
  wolf: h => f('M0 0H240V150H0z', h[2]) + c(120, 70, 58, '#fbf3df') + `<g transform="translate(116 116) scale(.94)">${howler(INK, '#fbf3df', '#fbf3df')}</g>` + f('M96 112L118 140L140 110L138 150H98z', '#fbf3df') + f('M113 128l5 6l5 -6l4 22h-18z', h[3]),
  coffin: h => f('M0 0H240V150H0z', h[1]) + `<g transform="translate(120 74) rotate(-74) scale(.92)">` + f('M-26 -80H26L48 -34L30 92H-30L-48 -34z', '#fbf3df', `stroke="${INK}" stroke-width="3"`) + f('M0 -80H26L48 -34L30 92H0z', h[3]) + l('M-18 -68H18L36 -32L21 80H-21L-36 -32z', 1.6, INK) + c(0, -20, 9, 'none', `stroke="${INK}" stroke-width="2.4"`) + '</g>' + f('M0 128H240V150H0z', INK) + l('M0 134H240M0 140H240', 1, '#fbf3df'),
  vase: h => f('M0 0H240V150H0z', h[1]) + f('M0 118H240V150H0z', INK) + f('M100 118L92 86Q78 58 104 40L112 52L122 38L130 54L144 42Q160 62 146 88L138 118z', '#fbf3df', `stroke="${INK}" stroke-width="2.4"`) + f('M122 38L130 54L144 42Q160 62 146 88L138 118H122L128 90L118 70z', h[3]) + l('M96 74Q120 82 152 72M94 84Q120 94 149 82', 2, INK) + [[60, 126, 20], [176, 130, -30], [198, 122, 14], [38, 134, -12]].map(([x, y, a]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-12 4L0 -10L13 2L4 8z" fill="#fbf3df" stroke="${INK}" stroke-width="1.6"/>`).join('') + l('M150 40Q176 6 206 16M150 44Q186 30 196 48', 2, INK) + c(208, 17, 7, '#fbf3df', `stroke="${INK}" stroke-width="2"`) + c(198, 51, 6, h[2], `stroke="${INK}" stroke-width="2"`),
  ticker: h => f('M0 0H240V150H0z', h[1]) + rays(120, 60, 50, 200, 24, 0, 360, '#f4ead2', '', 0.4) + f('M82 118H158V130H82zM90 106H150V118H90z', INK) + f('M88 104C80 34 160 34 152 104z', '#fbf3df', `stroke="${INK}" stroke-width="2.6"`) + f('M120 52C150 52 156 78 152 104H120z', h[2]) + c(120, 80, 16, INK) + rays(120, 80, 6, 14, 10, 0, 360, '#fbf3df') + f('M136 92Q176 84 190 108T236 116V130Q200 132 184 120T136 106z', '#fbf3df', `stroke="${INK}" stroke-width="2"`) + l('M150 98l6 1M164 100l5 3M176 107l4 5M190 118l6 3M206 122l8 1', 2.4, INK) + f('M0 138H240V150H0z', INK),
  box: h => f('M0 0H240V150H0z', h[2]) + c(120, 64, 46, '#fbf3df') + `<g transform="translate(120 66)">` + l('M-15 -4V-20a15 15 0 0 1 30 0V-4', 7, INK) + l('M-15 -4V-20a15 15 0 0 1 30 0V-4', 2, '#fbf3df') + r(-26, -6, 52, 42, '#fbf3df', 4, `stroke="${INK}" stroke-width="2.8"`) + r(0, -6, 26, 42, h[3], 4) + c(0, 11, 6, INK) + f('M-3 12h6l3 14h-12z', INK) + '</g>' + f('M0 126H240V150H0z', INK) + l('M0 134H240M0 142H240', 1, '#fbf3df'),
};
/** An engraving for the front page: party bat house wolf coffin vase ticker box. */
export function engraving(name) {
  const id = 'en' + (++serial).toString(36), pat = (k, gap, w, a) => `<pattern id="${id + k}" width="${gap}" height="${gap}" patternUnits="userSpaceOnUse" patternTransform="rotate(${a})"><path d="M0 0H${gap}" stroke="${INK}" stroke-width="${w}"/></pattern>`;
  const h = [null, 1, 2, 3].map(k => k && `url(#${id + k})`);
  return `<svg class="gz-engraving" viewBox="0 0 240 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs>${pat(1, 3, 1, 0)}${pat(2, 3, 2.1, -28)}${pat(3, 2.6, 2.3, 52)}</defs><rect width="240" height="150" fill="#f4ead2"/>${(ENGRAVED[name] || ENGRAVED.house)(h)}</svg>`;
}

// ───────────────────────── Furniture ─────────────────────────
/** A half-sunburst fan, for the crown of a panel. */
export const fan = (n = 15, more = '') => `<svg class="sc-fansvg" viewBox="0 0 240 120" aria-hidden="true" focusable="false" ${more}>${rays(120, 120, 34, 116, n, 180, 360, 'currentColor', '', 0.42)}${rays(120, 120, 34, 78, n, 180 + 90 / n, 360 + 90 / n, 'currentColor', 'opacity=".5"', 0.42)}<path d="M92 120a28 28 0 0 1 56 0z" fill="currentColor"/><path d="M100 120a20 20 0 0 1 40 0z" fill="var(--fan-core,#3dffa2)"/></svg>`;
/** A star, as a small sunrise. on: earned. */
export const star = on => `<svg class="sc-star${on ? ' on' : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="M24 2l5.600 14.200L44.900 17l-11.900 9.600L36.900 42 24 33.500 11.100 42 15 26.600 3.100 17l15.300-.8z" fill="${on ? '#ffd36b' : 'none'}" stroke="#e0b25a" stroke-width="2" stroke-linejoin="round"/>${on ? '<path d="M24 2v31.500L11.100 42 15 26.600 3.100 17l15.300-.8z" fill="#c98d2c"/>' : ''}</svg>`;
/** A stepped rule with a lozenge in the middle. */
export const rule = () => '<svg class="sc-rulesvg" viewBox="0 0 300 12" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false"><path d="M0 5h112M188 5h112M30 8.500h88M182 8.500h88" stroke="currentColor" stroke-width="1.200"/><path d="M150 0l9 6-9 6-9-6z" fill="currentColor"/><path d="M130 3.500l4 2.500-4 2.500-4-2.500zM170 3.500l4 2.500-4 2.500-4-2.500z" fill="currentColor"/></svg>';
