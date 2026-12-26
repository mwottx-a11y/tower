// Inline SVG icons. One 24×24 grid, two inks and a knock-out, so the same drawing sits on lacquer or on paper:
//   currentColor   the body of the drawing
//   var(--a)       the accent (brass unless the surroundings say otherwise)
//   var(--k)       the "hole" colour, i.e. whatever is behind the icon
// Goods carry their own colours, because a player learns them by colour first.
//
//   icon('good.shine')            -> <svg> element (cloned from a cached template)
//   icon('ui.pause', { size: 18, title: 'Pause' })
//   moonIcon(phase, size)         -> drawn from the phase index 0..7
//   iconMarkup(name)              -> the same as a string, for callers who build markup

const A = 'var(--a,#e0b25a)', K = 'var(--k,#0a1836)';
const f = (d, fill = 'currentColor', more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const l = (d, w = 1.6, stroke = 'currentColor', more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const c = (x, y, r, fill = 'currentColor', more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const r = (x, y, w, h, fill = 'currentColor', rx = 0.6, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;

/** An n-toothed wheel, for things that turn. */
function gear(x, y, R, n, fill) {
  let d = '';
  for (let i = 0; i < n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2, q = i % 4 < 2 ? R : R * 0.78;
    d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(2) + ' ' + (y + Math.sin(a) * q).toFixed(2);
  }
  return f(d + 'z', fill);
}
/** Rays from a point: the Deco sunburst. */
function rays(x, y, r0, r1, n, from, to, w, stroke) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * (n === 1 ? 0 : i / (n - 1));
    d += `M${(x + Math.cos(a) * r0).toFixed(2)} ${(y + Math.sin(a) * r0).toFixed(2)}L${(x + Math.cos(a) * r1).toFixed(2)} ${(y + Math.sin(a) * r1).toFixed(2)}`;
  }
  return l(d, w, stroke);
}
const P = Math.PI;
const tophat = (y = 0, ink = 'currentColor', band = A) => r(7.6, 1.6 + y, 8.8, 6.6, ink, 0.7) + r(7.6, 6 + y, 8.8, 1.5, band, 0) + r(4.6, 7.6 + y, 14.8, 1.7, ink, 0.85);

const ICONS = {
  // ───────────────────────── goods ─────────────────────────
  'good.moonlight':
    l('M5.2 11.2C5.2 4.6 18.8 4.6 18.8 11.2', 1.2, '#8fa9d6') +
    f('M4.6 11.4h14.8l-1.7 9a1.8 1.8 0 0 1-1.8 1.5H8.1a1.8 1.8 0 0 1-1.8-1.5z', '#5f83c4') + f('M4.6 11.4h3.6l.7 10.5h-.8a1.8 1.8 0 0 1-1.8-1.5z', '#7fa2de') +
    `<ellipse cx="12" cy="11.4" rx="7.4" ry="2.3" fill="#eaf2ff"/><ellipse cx="12" cy="11.7" rx="5.4" ry="1.3" fill="#bfd9ff"/>` +
    f('M15.6 6.7A5 5 0 1 1 11.9.9a4.2 4.2 0 0 0 3.7 5.8z', '#fdfbe9') + r(5.3, 15.6, 13.4, 1.1, '#3f61a0', 0.4),
  'good.ash':
    f('M2.6 20.6c1.6-6.4 5-9.8 9-9.8 4.3 0 8 3.6 9.8 9.8z', '#8b857d') + f('M2.6 20.6c1.6-6.4 5-9.8 9-9.8-2.2 2.6-2 5.2-4.2 6.2-1.8.800-2 2.4-2 3.6z', '#b9b2a8') +
    l('M20.2 2.8l-6 9.2', 1.7, '#c98d55') + l('M18.5 2.2l3.3 2.1', 1.7, '#c98d55') + f('M14.9 9.6l3.3 2.2-2.5 4.1c-1.7.200-3.6-1-4.2-2.7z', '#d5dbe6') +
    c(7.2, 18.6, 0.7, '#6d675f') + c(12, 19, 0.8, '#6d675f') + c(17.3, 18.8, 0.7, '#6d675f') + c(5.9, 7.8, 0.9, '#a8a198') + c(8.6, 5, 0.6, '#a8a198'),
  'good.shine':
    r(8.6, 1.4, 6.8, 2.7, '#e0b25a', 0.7) + r(9.4, 3.8, 5.2, 1.6, '#c9f5ec', 0.2) +
    f('M9.2 5h5.600c.3 1.4 3.4 2.2 3.4 5v10.600a1.9 1.9 0 0 1-1.9 1.9H7.700a1.9 1.9 0 0 1-1.9-1.9V10c0-2.8 3.1-3.6 3.4-5z', '#d9fff7', 'opacity=".5"') +
    f('M6.9 10.6h10.200v9.700a1.2 1.2 0 0 1-1.2 1.2H8.100a1.2 1.2 0 0 1-1.2-1.2z', '#8ff0e0') + f('M13.8 18.9a3.3 3.3 0 1 1-1.5-5.6 2.7 2.7 0 0 0 1.5 5.6z', '#0f5f63') + r(7.8, 11.6, 1.3, 8, '#fff', 0.6, 'opacity=".75"'),
  'good.cocktail':
    l('M14.2 8.5L17.8 1.8', 1.5, '#ffe7bd') +
    f('M5.8 5.2h12.400l-1.5 15.4a1.8 1.8 0 0 1-1.8 1.6H9.100a1.8 1.8 0 0 1-1.8-1.6z', '#ffe9dd', 'opacity=".5"') + f('M6.7 9h10.600l-1.1 11.2a1 1 0 0 1-1 .9H8.800a1 1 0 0 1-1-.9z', '#ff9a7a') +
    r(9, 11, 3.4, 3.4, '#ffd9c9', 0.6, 'transform="rotate(14 10.7 12.7)" opacity=".85"') + r(11.7, 15, 3.2, 3.2, '#ffd9c9', 0.6, 'transform="rotate(-18 13.3 16.6)" opacity=".85"') +
    c(6.6, 5.8, 3.7, '#a6e36e') + c(6.6, 5.8, 2.7, '#e9ffd0') + l('M6.6 3.4v4.800M4.5 4.6l4.2 2.4M8.7 4.6L4.5 7', 0.7, '#a6e36e'),
  'good.silver':
    f('M7.7 4.4h8.600l2.4 6.2H5.300z', '#f6f9fd') + f('M5.3 10.6h13.400v1.600H5.300z', '#aab6c8') +
    f('M3.7 13h7.200l1.7 6.2H1.600z', '#dfe6ef') + f('M1.6 19.2h11v1.700h-11z', '#93a0b5') + f('M13.1 13h7.200l2.1 6.2H11.400z', '#c9d3e1') + f('M11.4 19.2h11v1.700h-11z', '#8390a6') +
    l('M9.3 6l-.9 2.7M5 14.7l-.6 2.5', 1, '#fff'),

  // ───────────────────────── listed securities ─────────────────────────
  'stock.EGG': f('M12 2.2c4 0 7.3 6 7.3 11.2a7.3 7.3 0 0 1-14.6 0C4.7 8.2 8 2.2 12 2.2z') + f('M7.9 12.4l2.7-1 1.4 1.6 1.4-1.6 2.7 1-1.3 5-1.3-2.7h-3l-1.3 2.7z', K) + l('M4.6 9.6l3 1.6 2.2-2.2 2.2 2.2 2.2-2.2 2.2 2.2 3-1.6', 1.1, A),
  'stock.ASH': f('M1.8 21l6.4-11.4L12 14.4 15.4 7l6.8 14z') + r(9.6, 3, 2.2, 5.6, A, 0.4) + l('M10.7 1.6c1-1.2 2.6.400 3.7-.6', 1.1, A) + l('M6.7 17.8h11', 1.1, K),
  'stock.WLF': f('M3 2.6l5.2 3.6h7.600L21 2.6l-.7 9.2c-.5 4.2-4 7.3-8.3 9.7-4.3-2.4-7.8-5.5-8.3-9.7z') + f('M7.2 11.2l3 .9-1.3 1.7zM16.8 11.2l-3 .9 1.3 1.7z', A) + f('M10.5 17h3L12 18.9z', K),

  // ───────────────────────── interface ─────────────────────────
  'ui.dream': f('M9 13.6h6l1 8.2H8z', '#f3dfae') + r(6.8, 20.9, 10.4, 1.6, '#e0b25a', 0.5) + c(12, 8, 5.2, '#3dffa2') + c(10.5, 6.4, 1.7, '#d9ffee') + rays(12, 8, 6.8, 9, 7, -P * 1.05, P * 0.05, 1.3, '#3dffa2') + r(7.4, 12.3, 9.2, 1.7, '#e0b25a', 0.5),
  'ui.cash': r(1.8, 5.6, 20.4, 12.8, 'currentColor', 1.2) + r(3.4, 7.2, 17.2, 9.6, K, 0.6) + c(12, 12, 3.7) + l('M13.5 10.5c-.7-.9-3-.9-3 .4 0 1.5 3.1.700 3.1 2.2 0 1.4-2.5 1.3-3.2.300M12 9.3v5.4', 0.9, K) + c(5.7, 9.4, 0.8) + c(18.3, 14.6, 0.8),
  'ui.heat': f('M12.7 1.6c.6 3.9 5.9 6.2 5.9 12a6.6 6.6 0 0 1-13.2.200c0-2.9 1.6-4.7 2.7-6 .3 1.4.900 2.2 1.7 2.7-.3-3.5.600-6.8 2.9-8.9z') + f('M12.2 12c.2 2 2.9 2.8 2.9 5.2a3.1 3.1 0 0 1-6.2 0c0-1.3.600-2.1 1.2-2.7.200.7.500 1 .9 1.2-.1-1.4.300-2.7 1.2-3.7z', A),
  'ui.pause': r(6, 4.5, 4.2, 15) + r(13.8, 4.5, 4.2, 15),
  'ui.play': f('M7 4.3l12.4 7.7L7 19.7z'),
  'ui.fast': f('M3.5 5.3L12 12l-8.5 6.7zM12.2 5.3L20.7 12l-8.5 6.7z'),
  'ui.faster': f('M1.8 6l6.9 6-6.9 6zM8.7 6l6.9 6-6.9 6zM15.6 6l6.9 6-6.9 6z'),
  'ui.menu': r(3.5, 5, 17, 2.2, 'currentColor', 1.1) + r(6, 10.9, 12, 2.2, A, 1.1) + r(3.5, 16.8, 17, 2.2, 'currentColor', 1.1),
  'ui.close': l('M6 6l12 12M18 6L6 18', 2.2),
  'ui.check': l('M4.5 12.8l5 5L19.5 6.5', 2.4),
  'ui.info': c(12, 12, 9.6) + r(10.9, 10.2, 2.2, 7, K, 0.4) + c(12, 7.3, 1.4, K),
  'ui.warn': f('M12 2.2l10.3 18.6H1.700z') + r(10.9, 8.6, 2.2, 6.6, K, 0.5) + c(12, 17.7, 1.3, K),
  'ui.lock': l('M7.8 10.5V7.600a4.2 4.2 0 0 1 8.4 0v2.9', 2.2) + r(4.8, 10.2, 14.4, 11, 'currentColor', 1.6) + c(12, 14.7, 1.7, K) + r(11.3, 15, 1.4, 3.4, K, 0.3),
  'ui.up': f('M12 3l8.5 8.7h-4.7V21H8.200v-9.3H3.500z'),
  'ui.chevron': l('M6 15l6-6.2 6 6.2', 2.2),
  'ui.arrow': l('M4 12h15M13.5 6.5L19 12l-5.5 5.5', 2),
  'ui.sell': f('M11.8 2.6l8.6.600.6 8.6-9.6 9.6a1.5 1.5 0 0 1-2.1 0l-6.5-6.5a1.5 1.5 0 0 1 0-2.1z') + c(16.8, 7.2, 1.7, K) + l('M8 13.3l3.8 3.8', 1.3, K),
  'ui.power': l('M7.2 6.2a8 8 0 1 0 9.6 0', 2.2) + l('M12 2.8v8', 2.2),
  'ui.target': l('M12 1.8v4.400M12 17.8v4.400M1.8 12h4.400M17.8 12h4.4', 1.8) + `<circle cx="12" cy="12" r="6.6" fill="none" stroke="currentColor" stroke-width="1.7"/>` + c(12, 12, 2.2, A),
  'ui.exchange':
    f('M5 12.5a7 7 0 0 1 14 0z', 'currentColor', 'opacity=".35"') + l('M5 12.5a7 7 0 0 1 14 0', 1.4) + c(12, 4.4, 1.3, A) + gear(10, 10.4, 2.6, 7, A) + gear(14.3, 9.6, 1.9, 6, 'currentColor') +
    r(3.6, 12.5, 16.8, 3, 'currentColor', 0.7) + r(5.6, 15.5, 12.8, 2.6, A, 0) + r(2.8, 18.1, 18.4, 3.4, 'currentColor', 0.7),
  'ui.party':
    r(3, 4.6, 18, 15.4, 'currentColor', 0.9) + l('M5 6.6h14v11.400H5z', 0.7, A) + rays(12, 16.6, 2.7, 7, 7, -P * 0.94, -P * 0.06, 0.9, K) + f('M9.7 16.6a2.3 2.3 0 0 1 4.6 0z', K),
  'ui.ledger': r(4, 2.6, 16, 18.8, 'currentColor', 1) + r(4, 2.6, 3.4, 18.8, A, 0.6) + l('M10 8h7M10 11.6h7M10 15.2h4.6', 1.3, K),
  'ui.guests': r(4.3, 3.6, 15.4, 18, 'currentColor', 0.8) + r(8.8, 2, 6.4, 3.2, A, 0.6) + l('M7.2 9h1.400M7.2 12.8h1.400M7.2 16.6h1.4', 1.5, A) + l('M10.8 9h6M10.8 12.8h6M10.8 16.6h4', 1.3, K),
  'ui.night': f('M19.8 15.4A8.9 8.9 0 1 1 11.2 2.6a7.2 7.2 0 0 0 8.6 12.8z') + f('M17.8 3.4l.7 1.9 1.9.700-1.9.700-.7 1.9-.7-1.9-1.9-.7 1.9-.7z', A),
  'ui.violence': f('M9.5 12.3h5V20a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 20z') + f('M10.5 12.3c0-1.5.500-2.3.500-4.5h2c0 2.2.500 3 .5 4.5z') + r(10.5, 6.8, 3, 1.5, A, 0.3) + r(10.9, 1.8, 2.2, 3.2, A, 0.7) + rays(12, 6.6, 3.7, 6.7, 5, -P * 0.93, -P * 0.62, 1.2, A) + rays(12, 6.6, 3.7, 6.7, 5, -P * 0.38, -P * 0.07, 1.2, A) + r(9.5, 14.3, 5, 3.2, K, 0.2),
  'ui.industry': gear(9.3, 13.8, 7.3, 9, 'currentColor') + c(9.3, 13.8, 2.6, K) + gear(17.8, 6.3, 4.5, 7, A) + c(17.8, 6.3, 1.6, K),
  'ui.bond': r(2.6, 4.6, 18.8, 12.8, 'currentColor', 0.7) + l('M5 7h14v8H5z', 0.8, K) + l('M8.5 11h7', 1.3, K) + c(16.5, 16.8, 3.2, A) + f('M14.5 18.6l-.9 4 2.9-1.3 2.9 1.3-.9-4z', A),
  'ui.debt': f('M4.4 8.2a2.3 2.3 0 0 1 4-1.5 2.3 2.3 0 0 1 3.6-1 2.3 2.3 0 0 1 3.8 1 2.2 2.2 0 0 1 3.8 1.5v5.300c0 4.5-3 8-7.6 8s-7.6-3.2-7.6-7.3z') + l('M8.4 7.5v4.200M12 6.5v5M15.8 7.5v4.2', 1, K) + c(12, 16, 1.7, A),
  'ui.bribe': r(2.2, 6, 19.6, 13.4, 'currentColor', 0.9) + l('M2.8 6.8L12 13.7l9.2-6.9', 1.3, K) + c(12, 14, 2.7, '#e8455f') + rays(12, 14, 0.2, 1.5, 5, 0, P * 1.6, 0.6, '#ffd0d6'),
  'ui.reserve': f('M4 3h16v18H4z') + r(5.8, 4.8, 12.4, 14.4, K, 0.3) + `<circle cx="12" cy="12" r="4" fill="none" stroke="${A}" stroke-width="1.5"/>` + rays(12, 12, 2, 5.6, 4, 0, P * 1.5, 1.3, A) + r(5, 21, 3, 1.5) + r(16, 21, 3, 1.5),
  'ui.drink': f('M3.4 3.4h17.200L13 12.6v6.200h3.800v2.200H7.200v-2.2H11v-6.2z') + f('M6.7 5.2h10.600l-2 2.4H8.700z', A) + c(15.9, 4.4, 1.7, '#a6e36e'),
  'ui.route': c(4.8, 18.6, 2.3) + c(19.2, 5.4, 2.3, A) + l('M7 18.6h6.200a3.3 3.3 0 0 0 0-6.6h-2.4a3.3 3.3 0 0 1 0-6.6h6', 1.7),
  'ui.star': f('M12 2l2.9 6.5 7 .7-5.3 4.7 1.5 7L12 17.3 5.9 20.9l1.5-7L2.1 9.2l7-.7z'),
  'ui.skip': f('M4.5 5l9 7-9 7z') + r(15.3, 5, 2.8, 14, 'currentColor', 0.5),
  'ui.retry': l('M5.2 12a7 7 0 1 0 2.2-5.1', 2.2) + f('M8.9 2.2v6.500H2.700z'),
  'ui.help': c(12, 12, 9.6) + l('M9.3 9.3c.2-3.2 5.6-3.2 5.6.200 0 2.2-2.8 2.1-2.8 4.5', 1.9, K) + c(12.1, 17.1, 1.2, K),
  'ui.settings': gear(12, 12, 9.6, 9, 'currentColor') + c(12, 12, 3.5, K),
  'ui.exit': r(3.2, 2.8, 11, 18.4, 'currentColor', 0.7) + r(5, 4.6, 7.4, 14.8, K, 0.3) + c(10.7, 12, 0.9) + l('M12 12h9M17.6 8.5L21 12l-3.4 3.5', 1.8, A),

  // ───────────────────────── tower figures ─────────────────────────
  'stat.dmg': f('M12 1.8l2.3 6.3 6.1-2.7-2.7 6.1 5 2.3-5.8 1.5 1.2 5.7-5-3.3-4 4.5-.3-6-6.1.300 4.4-4.3-4.7-4 6.4.300z'),
  'stat.rate': `<circle cx="12" cy="13.2" r="8.1" fill="none" stroke="currentColor" stroke-width="2"/>` + l('M12 13.2V8.600M12 13.2l3 2', 1.8, A) + r(10, 1.7, 4, 2.2),
  'stat.range': `<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3.4 2.4"/>` + c(12, 12, 2.5, A),
  'stat.splash': c(12, 12, 3.6, A) + rays(12, 12, 5.8, 10, 8, 0, P * 1.75, 2, 'currentColor'),
  'stat.targets': c(6, 7, 3) + c(18, 7, 3) + c(12, 17, 3, A) + l('M8 10l2.5 4M16 10l-2.5 4M9.5 7h5', 1.2),
  'stat.chain': f('M13.7 1.5L4.8 13.4h5.600L8.6 22.5l10.6-13h-6z'),
  'stat.pierce': f('M2 10.8h11.300V6.600L22 12l-8.7 5.4v-4.2H2z') + r(8.2, 3.5, 2, 17, A, 0.4),
  'stat.crit': f('M12 2l2.9 6.5 7 .7-5.3 4.7 1.5 7L12 17.3 5.9 20.9l1.5-7L2.1 9.2l7-.7z') + c(12, 12, 2.2, K),
  'stat.dps': f('M12.6 1.8L4.7 12.2h4.500l-2.5 10 11.5-12.6h-5.3l3.7-7.8z') ,
  'stat.kills': f('M12 2.3c5.3 0 8.3 3.4 8.3 7.8 0 2.9-1.2 4.7-3 5.7v3.400a1.5 1.5 0 0 1-1.5 1.5H8.200a1.5 1.5 0 0 1-1.5-1.5v-3.4c-1.8-1-3-2.8-3-5.7 0-4.4 3-7.8 8.3-7.8z') + c(8.5, 10.6, 2.1, K) + c(15.5, 10.6, 2.1, K) + f('M12 12.8l1.2 2.4h-2.4z', K) + f('M8.9 18l1 3.3 1-3.3zM13.1 18l1 3.3 1-3.3z', A),
  'stat.time': f('M6 2.5h12v2.600c0 3.6-3.4 5.1-3.4 6.9s3.4 3.3 3.4 6.9v2.600H6v-2.6C6 15.3 9.4 13.8 9.4 12S6 8.7 6 5.1z') + f('M8 19.7c.5-2.2 2.6-3.2 4-3.2s3.5 1 4 3.2z', A) + f('M8.8 6h6.400c-.7 1.7-2.2 2.6-3.2 2.6S9.5 7.7 8.8 6z', A),
  'stat.hp': f('M12 21.2C5.5 16.6 2.3 13 2.3 8.9a5.1 5.1 0 0 1 9.7-2.3 5.1 5.1 0 0 1 9.7 2.3c0 4.1-3.2 7.7-9.7 12.3z'),
  'stat.speed': l('M2.5 8h8M1.5 12h7M3.5 16h8', 1.6, A) + f('M12 6.3h3.200l1.9 5.2 4.6 2.5c.8.5 1 1.2 1 2v1.700H12.900z'),
  'stat.store': f('M4.5 4h15c1.7 5.3 1.7 10.7 0 16h-15c-1.7-5.3-1.7-10.7 0-16z') + l('M4 8h16M4 16h16', 1.3, A) + c(12, 12, 1.5, K),

  // ───────────────────────── damage types and statuses ─────────────────────────
  'type.physical': f('M8.5 2.5h7l-1 9.6h-5z') + r(7.3, 11.5, 9.4, 3.2, A, 0.8) + f('M8.8 14.7h6.400l-.7 7h-5z'),
  'type.silver': f('M9 21.5V9.300C9 5.8 10.3 3.2 12 1.8c1.7 1.4 3 4 3 7.5v12.200z') + r(8.3, 17, 7.4, 1.8, A, 0),
  'type.moon': f('M18.8 15.8A8.8 8.8 0 1 1 11.3 2.9a7.1 7.1 0 0 0 7.5 12.9z'),
  'type.fire': f('M12.7 1.6c.6 3.9 5.9 6.2 5.9 12a6.6 6.6 0 0 1-13.2.200c0-2.9 1.6-4.7 2.7-6 .3 1.4.900 2.2 1.7 2.7-.3-3.5.600-6.8 2.9-8.9z'),
  'type.electric': f('M13.7 1.5L4.8 13.4h5.600L8.6 22.5l10.6-13h-6z'),
  'type.jazz': f('M9 4.2l11-2.4v13.900a3.2 2.7 0 1 1-2-2.5V7.300L11 8.9v9.600a3.2 2.7 0 1 1-2-2.5z'),
  'status.slow': f('M4 16.5c0-5.2 3.6-8.8 8.3-8.8 3.3 0 6 2 6 5.3h2.900c0 2-1.3 3.5-3.2 3.5z') + r(5.6, 16.2, 2.8, 3.6) + r(13.6, 16.2, 2.8, 3.6) + l('M8 12.3c1.5-2.3 5-2.6 6.7-.3', 1.2, K),
  'status.weep': f('M12 2.4c3.6 5 6.3 8.2 6.3 12a6.3 6.3 0 0 1-12.6 0c0-3.8 2.7-7 6.3-12z') + l('M9 14.8c.2 1.7 1.4 2.8 3 3', 1.4, K),
  'status.mark': f('M1.5 12C4.2 7.3 7.8 5 12 5s7.8 2.3 10.5 7c-2.7 4.7-6.3 7-10.5 7S4.2 16.7 1.5 12z') + c(12, 12, 4.3, K) + c(12, 12, 2.2, A),
  'status.burn': f('M12.7 1.6c.6 3.9 5.9 6.2 5.9 12a6.6 6.6 0 0 1-13.2.200c0-2.9 1.6-4.7 2.7-6 .3 1.4.900 2.2 1.7 2.7-.3-3.5.600-6.8 2.9-8.9z') + f('M12.2 12c.2 2 2.9 2.8 2.9 5.2a3.1 3.1 0 0 1-6.2 0c0-1.3.600-2.1 1.2-2.7.200.7.500 1 .9 1.2-.1-1.4.300-2.7 1.2-3.7z', K),
  'status.stun': rays(12, 12, 3.2, 10, 6, -P / 2, P * 1.167, 2.6, 'currentColor'),
  'status.dance': f('M9 4.2l11-2.4v13.900a3.2 2.7 0 1 1-2-2.5V7.300L11 8.9v9.600a3.2 2.7 0 1 1-2-2.5z'),
  'status.dry': f('M6 3h12l-1.3 17.5H7.300z', 'currentColor', 'opacity=".45"') + l('M6 3h12l-1.3 17.5H7.300z', 1.4) + l('M3.5 20.5l17-17', 2.2, A),
  'status.drink': f('M3.4 3.4h17.200L13 12.6v6.200h3.800v2.200H7.200v-2.2H11v-6.2z') + f('M6.7 5.2h10.600l-2 2.4H8.700z', A),
  'status.fly': f('M12 9.2l1.4-2.5.700 2 .1.800c2.5-3.3 5.6-4.3 9.3-4.3-1.8 1.5-2.2 3.2-2.3 5.5-1.9-.7-3.3-.3-4.4 1-.7 1.9-2.7 3.3-4.8 6-2.1-2.7-4.1-4.1-4.8-6-1.1-1.3-2.5-1.7-4.4-1-.1-2.3-.5-4-2.3-5.5 3.7 0 6.8 1 9.3 4.3l.1-.8.7-2z'),
  'status.hidden': f('M1.5 12C4.2 7.3 7.8 5 12 5s7.8 2.3 10.5 7c-2.7 4.7-6.3 7-10.5 7S4.2 16.7 1.5 12z', 'currentColor', 'opacity=".45"') + c(12, 12, 3) + l('M4 20L20 4', 2.2, A),
  'status.armor': f('M12 1.9l8.4 2.7v6.800c0 5-3.5 8.7-8.4 10.9-4.9-2.2-8.4-5.9-8.4-10.9V4.600z') + l('M12 5.5v12.600M7.2 10.5h9.6', 1.4, K),
  'status.interest': c(7, 7, 3.6) + c(17, 17, 3.6) + c(7, 7, 1.4, K) + c(17, 17, 1.4, K) + l('M18.5 4.5l-13 15', 2.2, A),
  'status.boss': f('M2.6 7.2l4.9 3.9L12 3.6l4.5 7.5 4.9-3.9-1.7 11.3H4.300z') + r(4.3, 19.2, 15.4, 2.2, A, 0.4),

  // ───────────────────────── abilities ─────────────────────────
  'abil.smile': f('M4.2 8.3C6 5.5 8.7 4 12 4s6 1.5 7.8 4.3', 'none', 'stroke="currentColor" stroke-width="1.7" stroke-linecap="round"') + f('M3.2 11.5c2.7 1.1 5.6 1.6 8.8 1.6s6.1-.5 8.8-1.6c-.9 5.3-4.3 8.7-8.8 8.7s-7.9-3.4-8.8-8.7z') + f('M5.6 13.5c2 .6 4.1.900 6.4.900s4.4-.3 6.4-.9c-.5 1.2-1 2-1.7 2.7-2.9.600-6.5.600-9.4 0-.7-.7-1.2-1.5-1.7-2.7z', K) + c(18.7, 4.6, 1.5, A) + rays(18.7, 4.6, 2.4, 3.7, 4, 0, P * 1.5, 0.9, A),
  'abil.shirts': f('M8 3.2L2 6.8l2.3 4.6 2-1v10.400h11.400V10.400l2 1L22 6.8l-6-3.6c-.8 1.5-2.2 2.3-4 2.3s-3.2-.8-4-2.3z', '#ff9a7a') + f('M9.3 6.9L12 9.4l2.7-2.5.600 13.9H8.700z', '#ffd9c9', 'opacity=".7"') + l('M12 9.6v10', 0.9, '#b04f3a') + r(13.7, 11.7, 2.7, 2.9, '#b79cff', 0.3),
  'abil.light': f('M12 10.5L3.5 22h17z', '#3dffa2', 'opacity=".45"') + c(12, 7.5, 4.3, '#3dffa2') + c(10.9, 6.3, 1.4, '#e2fff2') + rays(12, 7.5, 5.8, 7.8, 7, -P, 0, 1.3, '#3dffa2'),
  'abil.repeat': l('M4.6 12a7.4 7.4 0 1 0 2.2-5.3', 2) + f('M8.3 2v6.600H1.900z') + l('M12 8v4.300l2.9 1.7', 1.7, A),

  // ───────────────────────── structures (used until the model thumbnails arrive) ─────────────────────────
  'struct.champagne': f('M9 10.8C9 8.9 10.3 8.3 10.3 6V3.700h3.400V6c0 2.3 1.3 2.9 1.3 4.8V20a1.6 1.6 0 0 1-1.6 1.6h-2.8A1.6 1.6 0 0 1 9 20z', '#3f8f6d') + r(10, 2, 4, 3, '#ffd36b', 0.6) + r(9, 12.5, 6, 4.2, '#fff4dc', 0.2) + r(4, 17.5, 3.4, 4.2, '#e0b25a') + r(16.6, 17.5, 3.4, 4.2, '#e0b25a') + r(6, 19, 12, 1.6, '#e0b25a'),
  'struct.typewriter': r(3, 12, 18, 8.5, 'currentColor', 1.5) + r(6.5, 3, 11, 7, '#fff4dc', 0.4) + r(2.5, 9.3, 19, 2.6, A, 1) + [0, 1, 2, 3].map(i => c(6.8 + i * 3.5, 14.8, 1, K) + c(6.8 + i * 3.5, 17.7, 1, K)).join(''),
  'struct.orchestra': f('M2.5 21.5a9.5 9.5 0 0 1 19 0z', '#7a1f3d') + rays(12, 21.5, 3, 9, 7, -P * 0.95, -P * 0.05, 0.9, A) + f('M10 4.2l8.5-1.9v9.600a2.3 2 0 1 1-1.5-1.8V5.500l-5.5 1.2v6.700A2.3 2 0 1 1 10 11.6z'),
  'struct.jordan': l('M15.5 2L8.8 16.5', 1.7) + f('M8.6 15.8l1.6.700-1 3.4c-1.9.800-4 .4-5.2-1 1.3-1.9 2.8-2.8 4.6-3.1z') + c(14, 19.3, 1.9, '#fff') + r(13.6, 20.8, 0.9, 1.8, A, 0.2),
  'struct.moonbeam': f('M3 15.5l4-7.5 6 3.3-4 7.5z') + f('M12.3 8.5L21.5 2v14l-9.8-3.5z', '#bfd9ff', 'opacity=".7"') + r(4.5, 19, 8, 2.5, A) + l('M7.5 16v3', 1.6, A),
  'struct.haberdasher': f('M8 3.2L2 6.8l2.3 4.6 2-1v10.400h11.400V10.400l2 1L22 6.8l-6-3.6c-.8 1.5-2.2 2.3-4 2.3s-3.2-.8-4-2.3z', '#b79cff') + f('M10.7 7.5h2.600l-.6 2 1 7-1.7 2.3-1.7-2.3 1-7z', '#7a1f3d'),
  'struct.fireworks': r(9.6, 12, 4.8, 9.5, '#7a1f3d', 0.5) + r(8, 19.5, 8, 2.2, A) + rays(12, 7, 1.8, 5.7, 10, 0, P * 1.8, 1.5, '#ffb46b') + c(12, 7, 1.2, '#fff'),
  'struct.chandelier': l('M12 1.5V6', 1.5, A) + l('M4 11c0-3.5 16-3.5 16 0M7.5 14.5c0-2 9 -2 9 0', 1.5, A) + [4, 9.3, 14.7, 20].map(x => f(`M${x} 11.5l1.2 3-1.2 2.5-1.2-2.5z`, '#bfd9ff')).join('') + f('M12 15l1.6 3.5L12 22.5l-1.6-4z', '#8ff0e0'),
  'struct.eyes': `<circle cx="7" cy="10.5" r="4.6" fill="#fff4dc" stroke="${A}" stroke-width="1.6"/><circle cx="17" cy="10.5" r="4.6" fill="#fff4dc" stroke="${A}" stroke-width="1.6"/>` + c(7, 10.5, 2.2, '#4a8fe0') + c(17, 10.5, 2.2, '#4a8fe0') + c(7, 10.5, 0.9, '#071126') + c(17, 10.5, 0.9, '#071126') + r(11, 15.5, 2, 6.5, A, 0.3),
  'struct.garage': f('M2 15.5l2-3.5 3.5-.7L10 7.5h6l2.5 4 3.5 1v5H2z', '#ffd36b') + f('M10.8 8.8h2.200v2.700H9z M14 8.8h1.400l1.6 2.7h-3z', '#bfd9ff') + c(6.8, 17.7, 2.6, K) + c(17.3, 17.7, 2.6, K) + c(6.8, 17.7, 1.3, '#dfe6ef') + c(17.3, 17.7, 1.3, '#dfe6ef'),
  'struct.moondish': f('M3.5 6.5c1 6 5.5 10 11.5 9.8z', '#dfe6ef') + l('M8.5 12L17 4.5', 1.3) + c(17.3, 4.3, 2.3, '#bfd9ff') + l('M10.5 15.5L8 21.5M11 15.5l3 6', 1.7, A) + r(5.5, 20.6, 11, 1.6, A),
  'struct.still': f('M4 21V12.500a5 5 0 0 1 10 0V21z', '#d07a4a') + r(8, 4.5, 2, 4, '#d07a4a', 0.4) + l('M9 4.8c0-3.3 7-3.3 7 0v4.500c3.5 0 3.5 3 0 3s-3.5 3 0 3 3.5 3 0 3', 1.5, '#e79b6c') + r(3, 20.3, 17.5, 1.7, A) + l('M5 16h8', 1, '#8c4a2a'),
  'struct.press': r(10.7, 2, 2.6, 6, A, 0.4) + r(5, 1.5, 14, 2, 'currentColor', 1) + f('M6.5 10a5.5 5.5 0 0 1 11 0z', '#ffb46b') + r(4, 10.5, 16, 1.8, A) + f('M6 12.7h12l-1.6 5H7.600z', 'currentColor') + r(4, 18.5, 16, 3, 'currentColor', 0.7) + c(12, 20, 0.9, '#e8455f'),
  'struct.dredge': l('M4 21L15 4.5l4.5 5.5', 1.9, A) + f('M17 10.2h5.200c0 3.3-1.5 5-3.7 5-1.8 0-2.3-2-1.5-5z') + f('M1.5 21.8c1-3.3 3-4.8 5.2-4.8s4.3 1.5 5.3 4.8z', '#a8a198') + c(15, 4.5, 1.5),
  'struct.foundry': f('M3 9.5h9.500l3-3.5h4c0 5-2.7 7.7-6 8.7V18H16v3.500H6V18h1.700v-3.6C5 13.5 3.3 12 3 9.5z') + f('M17.8 9.8c1.6 2.7 2 4.3 2 6a2 2 0 0 1-4 0c0-1.7.400-3.3 2-6z', '#e9eef5') + c(18, 3, 1.2, '#ffb46b') + c(14.5, 2.6, 0.8, '#ffb46b'),
  'struct.speakeasy': r(4.5, 1.8, 15, 20.2, '#6a3f2c', 0.8) + l('M6.5 4h11v16h-11z', 0.9, A) + r(8, 7, 8, 3.3, K, 0.4) + c(10.4, 8.65, 0.9, '#3dffa2') + c(13.6, 8.65, 0.9, '#3dffa2') + c(16, 14.2, 1.1, A),
  'struct.cellar': `<ellipse cx="12" cy="12" rx="9.6" ry="9.6" fill="#6a3f2c"/><circle cx="12" cy="12" r="9.6" fill="none" stroke="${A}" stroke-width="1.7"/>` + l('M8.5 3.3v17.400M12 2.5v19M15.5 3.3v17.4', 0.9, '#3f2417') + r(4, 10.5, 16, 3, A, 0.4) + c(12, 12, 1.7, K),
  'struct.junction': c(12, 12, 5.5, A) + c(12, 12, 2.8, K) + r(10, 1.5, 4, 5) + r(10, 17.5, 4, 5) + r(1.5, 10, 5, 4) + r(17.5, 10, 5, 4) + c(12, 12, 1.3, '#3dffa2'),

  // ───────────────────────── the guest list ─────────────────────────
  'enemy.crasher': f('M12 6.5l1.3 2L20 5.3v8.400L13.3 10.5h-2.6L4 13.7V5.300l6.7 3.2z') + r(10.3, 6.7, 3.4, 5.6, A, 0.8) + f('M12 14.5c2 0 3.3 1.2 3.3 2.9 0 1-.5 1.7-1.1 2v1.800H9.800v-1.8c-.6-.3-1.1-1-1.1-2 0-1.7 1.3-2.9 3.3-2.9z') + c(10.7, 17.5, 0.7, K) + c(13.3, 17.5, 0.7, K),
  'enemy.ashman': f('M8.3 1.8h7.400v1.900h-2.8v9h-1.8v-9H8.300z', A) + f('M7.3 12.2h9.400v3.900c0 3-1.9 5-4.7 6.1-2.8-1.1-4.7-3.1-4.7-6.1z') + l('M12 14v4.5', 1.1, K) + c(4, 19.5, 1.1) + c(20, 20, 0.9) + c(19, 16.8, 0.7),
  'enemy.flapper': f('M4.8 11.7C4.8 6.8 7.8 4 12 4s7.2 2.8 7.2 7.7c0 3-.7 5-1.7 6.3l-2-1.2V11H8.500v5.800l-2 1.2c-1-1.3-1.7-3.3-1.7-6.3z') + f('M9 11.5h6v3.700c0 2-1.3 3.5-3 3.5s-3-1.5-3-3.5z', 'currentColor', 'opacity=".55"') + r(4.8, 9, 14.4, 1.9, A, 0.4) + f('M17.3 9.2C16.8 5 18.5 2 21 1.2c.8 3-.6 6.3-3.7 8z', A) + f('M10.3 17.3l.7 2.2.700-2.2zM12.3 17.3l.7 2.2.700-2.2z', K),
  'enemy.bat': f('M12 9l1.2-2.7.900 1.9.100 1c2.5-3.7 5.6-5 9.3-5.2-1.8 1.7-2.1 3.7-2.2 6.3-1.9-.8-3.3-.4-4.4 1.1-.7 2.1-2.8 3.3-4.9 6.6-2.1-3.3-4.2-4.5-4.9-6.6C6 9.9 4.6 9.5 2.7 10.3 2.6 7.7 2.3 5.7.5 4c3.7.200 6.8 1.5 9.3 5.2l.1-1 .9-1.9z') + f('M8.2 18.3l1.9 1.2 1.9-1.9 1.9 1.9 1.9-1.2-.5 3.5H8.700z', A) + c(10.9, 11, 0.6, A) + c(13.1, 11, 0.6, A),
  'enemy.oldmoney': tophat() + f('M7 10h10v4.500c0 3.5-2.2 6-5 6s-5-2.5-5-6z') + `<circle cx="14.3" cy="12.8" r="2" fill="${K}" stroke="${A}" stroke-width="1"/>` + l('M16.2 13.5l1.6 5', 0.9, A) + r(8.5, 12.2, 2.6, 1.1, K, 0.5) + f('M9.3 16.3h5.400l-.8 2.7-1-1.7h-1.8l-1 1.7z', K),
  'enemy.polo': f('M4.5 21.5c-.3-5 .7-8.5 3.3-11.2L6.8 6l3.5 1.6C12 6 13.8 5.3 16 5.3l3.8 6.5c.6 1.2.100 2.5-1 2.9l-1.6.500-3.6-1.7c.2 2.8 1.3 5 3 8z') + c(14.3, 9.5, 0.9, K) + l('M8.3 13c-1.2 2.3-1.7 5-1.6 8', 1.1, A) + l('M21.5 1.5L15.5 3', 1.7, A) + r(12.8, 1.7, 3.2, 2.6, A, 0.6),
  'enemy.wolf': f('M2.5 7l3.8 1.2C7.8 5.2 9.7 4 12 4s4.2 1.2 5.7 4.2L21.5 7l-1.3 7.2c-1.2 3.7-4.5 5.8-8.2 7.8-3.7-2-7-4.1-8.2-7.8z') + f('M6.3 8.2C7 4.2 9 2 12 2s5 2.2 5.7 6.2c-3.7-1.4-7.7-1.4-11.4 0z', A) + f('M4.7 9.9c4.8-2.7 9.8-2.7 14.6 0l-.6 1.2c-4.4-1.7-9-1.7-13.4 0z', A) + f('M7.5 12.5l3 1-1.4 1.5zM16.5 12.5l-3 1 1.4 1.5z', K) + f('M10.5 17.3h3L12 19.2z', K),
  'enemy.agent': f('M12 1.6l2.6 2.3 3.5-.3.9 3.3 3 1.8-1.3 3.2 1.3 3.2-3 1.8-.9 3.3-3.5-.3L12 22.2l-2.6-2.3-3.5.300-.9-3.3-3-1.8 1.3-3.2L2 8.7l3-1.8.900-3.3 3.5.300z', A) + r(7.6, 11, 8.8, 6.7, 'currentColor', 0.8) + l('M9.3 11V9a2.7 2.7 0 0 1 5.4 0v2', 1.5) + c(12, 13.8, 1, K) + r(11.6, 14, 0.8, 2, K, 0.2),
  'enemy.drowned': f('M9.2 14.5V5.800a1.1 1.1 0 0 1 2.2 0v-2a1.1 1.1 0 0 1 2.2 0v2.400a1.1 1.1 0 0 1 2.2 0v6l1.3-1.7a1.2 1.2 0 0 1 2 1.3l-2.6 4.7H9.700z') + f('M9.2 9.5a1.1 1.1 0 0 0-2.2 0v4c0 1.2.500 2 1 3h2z') + l('M1.5 17.5c2-1.7 3.5-1.7 5.3 0s3.3 1.7 5.2 0 3.4-1.7 5.2 0 3.3 1.7 5.3 0', 1.7, A) + l('M1.5 21.3c2-1.7 3.5-1.7 5.3 0s3.3 1.7 5.2 0 3.4-1.7 5.2 0 3.3 1.7 5.3 0', 1.3, A),
  'enemy.broker': f('M11 9h2.700l1.3 9.5c1.5.300 2.5 1 2.5 2v1H7v-1c0-1 1-1.7 2.5-2z') + f('M8.3 3h8l-1.3 5.5h-5.4z') + l('M9.7 5.5h5.2', 1, K) + l('M18.7 5v7.5', 3, A) + l('M18.7 13c.8 3-1 5.5-3.7 5', 1.1, A) + c(12.3, 13, 1.3, K),
  'enemy.hearse': f('M1.5 16.5v-8L3 6h12.500l2 4.5 4 1.2c.7.3 1 .8 1 1.5v3.300z') + r(3.7, 7.7, 9, 4.3, K, 0.3) + f('M5 11.5l1-2h4.700l1 2z', A) + f('M14 7.7h.8l1.3 3H14z', K) + c(6.5, 17.3, 2.8, K) + c(17.7, 17.3, 2.8, K) + c(6.5, 17.3, 2) + c(17.7, 17.3, 2) + l('M4 4.5c1-1.5 2-1.5 3 0s2 1.5 3 0 2-1.5 3 0', 1.2, A),
  'enemy.dowager': f('M12 21.5L1.8 11.5C4 5.5 7.5 3 12 3s8 2.5 10.2 8.5z', A) + rays(12, 21.5, 3.5, 17.5, 7, -P * 0.75, -P * 0.25, 1, K) + l('M1.8 11.5c2-1.3 3-1.3 4.3 0 1.3-1.7 2.7-1.7 3.9 0 1.3-1.7 2.7-1.7 4 0 1.2-1.7 2.6-1.7 3.9 0 1.3-1.3 2.3-1.3 4.3 0', 1.7) + c(12, 20.7, 1.7),
  'enemy.klipspringer': f('M2 6.5C7 3 16 2.5 22 6v3H2z', A) + r(2, 8.5, 20, 12.5, 'currentColor', 0.8) + r(3.5, 10.5, 17, 9, '#fff4dc', 0.2) + l('M6.9 10.5v9M10.3 10.5v9M13.7 10.5v9M17.1 10.5v9', 0.7, '#071126') + [5.8, 9.2, 12.6, 16].map((x, i) => i === 2 ? '' : r(x, 10.5, 2.2, 5.2, '#071126', 0.2)).join(''),
  'enemy.fouldust': f('M6.5 18.5a4.3 4.3 0 0 1-.8-8.5 5.3 5.3 0 0 1 9.8-2.5 4.5 4.5 0 0 1 5.5 5.3c1.5 2.5-.5 5.7-3.5 5.7z') + c(10, 12.3, 1.5, K) + c(15, 12.3, 1.5, K) + f('M9.5 15.5c1.7 1.3 4.3 1.3 6 0-.3 2-1.5 3-3 3s-2.7-1-3-3z', K) + c(5, 5.5, 1.3, A) + c(19.5, 4.5, 1, A) + c(4, 21, 0.9, A) + c(12, 21.3, 1.2, A) + c(20.5, 21, 0.8, A),
  'enemy.wolfsheim': f('M2.7 8.5l4 1.2h10.600l4-1.2-1.3 6.7C18.7 18.7 15.5 20.7 12 22.5c-3.5-1.8-6.7-3.8-8-7.3z') + r(6.5, 1.8, 11, 5.7, 'currentColor', 1.2) + r(6.5, 5.5, 11, 1.7, A, 0) + r(3.3, 7.2, 17.4, 2, 'currentColor', 1) + f('M7.3 12l3.3 1.2-1.6 1.7zM16.7 12l-3.3 1.2 1.6 1.7z', A) + f('M9 17.5h6l-1 2.5-1-1.5h-2L10 20z', K),
  'enemy.biloxi': f('M9 1.7h6l3.8 5.6L15.5 22h-7L5.2 7.3z') + l('M9.7 3.5h4.600l2.5 4L14 20.2h-4L7.2 7.5z', 0.9, A) + l('M12 7v8M9.5 9.7h5', 1.7, A),
  'enemy.tom': f('M12 13.5C9 9 5 8 1 9.5c2 1.3 2.7 3.3 2.5 5.8 1.8-.6 3.3 0 4.2 1.5 1.8-.2 3.3 1.7 4.3 4.7 1-3 2.5-4.9 4.3-4.7.9-1.5 2.4-2.1 4.2-1.5-.2-2.5.5-4.5 2.5-5.8-4-1.5-8-.5-11 4z') + f('M5.5 1.8l3.5 2.7L12 1l3 3.5 3.5-2.7-1.2 7.5H6.700z', A) + c(10.5, 13.8, 0.8, '#e8455f') + c(13.5, 13.8, 0.8, '#e8455f'),
};
// Agents have a second life as a generic law-and-order glyph; unknown names get a polite blank card.
ICONS['ui.law'] = ICONS['enemy.agent'];
const BLANK = r(4, 3, 16, 18, 'currentColor', 1.2) + c(12, 12, 3, K);

const cache = new Map();
/** The SVG markup for an icon. `size` in px, or omit to let CSS size it (1.25em by default). */
export function iconMarkup(name, { size, title } = {}) {
  const dim = size ? ` width="${size}" height="${size}"` : '';
  const a11y = title ? ` role="img" aria-label="${title}"` : ' aria-hidden="true"';
  return `<svg class="ico" viewBox="0 0 24 24"${dim}${a11y} focusable="false">${ICONS[name] || BLANK}</svg>`;
}
function fromMarkup(m) {
  let t = cache.get(m);
  if (!t) { const d = document.createElement('template'); d.innerHTML = m; cache.set(m, (t = d.content.firstChild)); }
  return t.cloneNode(true);
}
export const icon = (name, opts) => fromMarkup(iconMarkup(name, opts));
export const hasIcon = name => !!ICONS[name];
export const ICON_NAMES = Object.keys(ICONS);

/** Outline of the lit part of the moon at phase 0..7, for a disc of radius R centred on (x, y). Waxing moons are lit on the right. */
export function moonPath(phase, x = 12, y = 12, R = 9) {
  const p = ((phase % 8) + 8) % 8;
  if (p === 0) return '';
  if (p === 4) return `M${x - R} ${y}a${R} ${R} 0 1 0 ${2 * R} 0a${R} ${R} 0 1 0 ${-2 * R} 0z`;
  const waxing = p < 4, k = Math.cos((p / 8) * Math.PI * 2);          // +1 new … −1 full: the terminator's half-width
  const rx = Math.max(0.01, Math.abs(k) * R).toFixed(2), outer = waxing ? 1 : 0;
  const inner = k > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
  return `M${x} ${y - R}A${R} ${R} 0 0 ${outer} ${x} ${y + R}A${rx} ${R} 0 0 ${inner} ${x} ${y - R}z`;
}
export function moonMarkup(phase, size = 24) {
  return `<svg class="ico moon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">` +
    `<circle cx="12" cy="12" r="9.4" fill="#24365f"/><circle cx="12" cy="12" r="9.4" fill="none" stroke="#6f86b8" stroke-width=".9"/>` +
    `<path d="${moonPath(phase, 12, 12, 9)}" fill="#fdf6d8"/>` +
    `<g fill="#8fa3cf" opacity=".35"><circle cx="9" cy="9" r="1.7"/><circle cx="14.5" cy="14" r="2.2"/><circle cx="14" cy="7.5" r="1"/></g></svg>`;
}
export const moonIcon = (phase, size) => fromMarkup(moonMarkup(phase, size));

/** Gatsby, small: brilliantine, a white tie, the moon behind him. Used by the hero plate. */
export const GATSBY = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#21468f"/><stop offset="1" stop-color="#0b1c44"/></linearGradient></defs>
  <rect width="64" height="64" fill="url(#gb)"/><circle cx="43" cy="20" r="14" fill="#fdf6d8"/><circle cx="43" cy="20" r="19" fill="#fdf6d8" opacity=".12"/>
  <path d="M3 64c1-12 9-16 20-18h15c11 2 19 6 20 18z" fill="#0d1226"/><path d="M22 46l9 18 10-18-4-3H26z" fill="#fff4dc"/><path d="M22 45l-6 6 9 13h5zM41 45l6 6-9 13h-5z" fill="#1c2546"/>
  <path d="M31 50l-7-3v7zM31 50l7-3v7z" fill="#fff"/><circle cx="31" cy="50.5" r="1.7" fill="#e9eef5"/>
  <path d="M26 38h11v8c-3 3.5-8 3.5-11 0z" fill="#d9a584"/><path d="M20.5 23c0-9 5-13 11-13s11 4 11 13c0 10-5 18-11 18s-11-8-11-18z" fill="#f1c6a4"/>
  <path d="M31.5 41c6 0 11-8 11-18 0-2-.2-4-.8-5.6 1 12-4 20-13 22.8.9.5 1.8.8 2.8.8z" fill="#d9a584"/>
  <path d="M19.3 25C17.5 13 23 6 32 6c9.5 0 14 6.5 12 18.5-1.3-1.5-1.7-5-2.5-7.5-5 .5-12-.5-16-4-2 3-4.7 6-6.2 12z" fill="#2a1a16"/><path d="M27 9.5c5-1.7 10-.5 13 3" stroke="#6d4a3a" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <path d="M23.8 22.5c1.7-1.2 3.6-1.2 5.2-.2M34 22.3c1.6-1 3.5-1 5.2.2" stroke="#2a1a16" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <ellipse cx="26.6" cy="25.6" rx="1.5" ry="1.7" fill="#1b2b55"/><ellipse cx="36.7" cy="25.6" rx="1.5" ry="1.7" fill="#1b2b55"/><circle cx="27.1" cy="25" r=".5" fill="#fff"/><circle cx="37.2" cy="25" r=".5" fill="#fff"/>
  <path d="M31.5 26v4.500l-1.5.8" stroke="#c08a68" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M26.5 34c3 2.6 7.5 2.6 10.3-.5" stroke="#8f3f35" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M36.8 33.5l1.2-.9" stroke="#c08a68" stroke-width="1" stroke-linecap="round"/>
  <path d="M47 60l6-14 2.5 1L51 61z" fill="#dfe6ef"/><path d="M52 47.5l1.5-4.5 3 3.5z" fill="#fff"/></svg>`;

/** Nick, small: a straw boater, a tweed collar, an air of reserving all judgements. Used by the tutorial. */
export const NICK = `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <rect width="64" height="64" fill="#12594a"/><path d="M0 64L32 20 64 64z" fill="#17705c"/><path d="M14 64L32 28l18 36z" fill="#12594a"/>
  <path d="M4 64c1-11 9-15 19-17h18c10 2 18 6 19 17z" fill="#8a6a45"/><path d="M12 64l4-14M52 64l-4-14M20 64l1-16M44 64l-1-16" stroke="#745636" stroke-width="1.3"/><path d="M24 46l8 16 8-16-3-3H27z" fill="#fff4dc"/><path d="M32 49l-3 3 1.5 11h3L35 52z" fill="#7a1f3d"/>
  <path d="M26.5 38h11v8c-3 3-8 3-11 0z" fill="#dba987"/><path d="M21 25c0-7 5-11 11-11s11 4 11 11c0 9.5-5 16-11 16s-11-6.5-11-16z" fill="#f3ccab"/>
  <path d="M20.5 27c-.8-6 0-9 1.5-11h20c1.5 2 2.3 5 1.5 11-1.3-1-1.8-3.5-2-6H22.500c-.2 2.5-.7 5-2 6z" fill="#8a5a34"/>
  <rect x="21" y="5" width="22" height="9.5" rx="1.5" fill="#f3dfae"/><rect x="21" y="10" width="22" height="3.6" fill="#7a1f3d"/><rect x="13" y="13.5" width="38" height="3.6" rx="1.8" fill="#f3dfae"/><rect x="13" y="15.7" width="38" height="1.4" rx=".7" fill="#cdb06f"/>
  <circle cx="27" cy="26" r="3.9" fill="none" stroke="#e0b25a" stroke-width="1.1"/><circle cx="37" cy="26" r="3.9" fill="none" stroke="#e0b25a" stroke-width="1.1"/><path d="M30.9 25.6h2.2" stroke="#e0b25a" stroke-width="1.1"/>
  <circle cx="27.2" cy="26.2" r="1.4" fill="#2b2f45"/><circle cx="36.8" cy="26.2" r="1.4" fill="#2b2f45"/><path d="M32 27.5v3.500l-1.3.6" stroke="#c08a68" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M28.5 35.3c2.3.9 4.7.9 7 0" stroke="#8f4a3c" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`;
