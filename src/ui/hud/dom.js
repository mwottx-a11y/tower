// Small DOM kit for the HUD. Everything is built once with h() and patched with the setters below, each of which
// remembers what it last wrote, so that calling them ten times a second costs nothing when nothing has changed.
import { icon } from '../icons.js';

/** h('button.btn.go', { on: { click }, 'aria-label': '…' }, 'text', node, [nodes]) */
export function h(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  if (tag === 'button') n.type = 'button';
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props) {
    const v = props[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'on') for (const e in v) n.addEventListener(e, v[e]);
    else if (k === 'style') n.style.cssText = v;
    else n.setAttribute(k, v === true ? '' : v);
  }
  add(n, kids);
  return n;
}
function add(n, kids) {
  for (const k of kids) {
    if (k === null || k === undefined || k === false) continue;
    if (Array.isArray(k)) add(n, k); else n.append(k.nodeType ? k : String(k));
  }
}
export const ico = icon;

/** Patch text. */
export function set(n, v) { v = v === null || v === undefined ? '' : String(v); if (n._t !== v) { n._t = v; n.textContent = v; } }
/** Toggle a class. */
export function cls(n, name, on) { on = !!on; const c = n._c || (n._c = {}); if (c[name] !== on) { c[name] = on; n.classList.toggle(name, on); } }
/** Set or remove an attribute. */
export function attr(n, k, v) { const a = n._a || (n._a = {}); if (a[k] !== v) { a[k] = v; if (v === null || v === undefined || v === false) n.removeAttribute(k); else n.setAttribute(k, v === true ? '' : v); } }
/** Set a CSS custom property (or any property). */
/**
 * By finger, a thing that cannot be taken back is asked about: the first tap puts the question on the button, the second answers it.
 * A mouse, which points at what it means, is taken at its word. Drumming on it is not an answer.
 */
export function sure(app, b, ask) {
  if (!(app.hand && app.hand.touch)) return true;
  const now = performance.now(), back = () => { clearTimeout(b._sure.t); b.replaceChildren(...b._sure.was); b.classList.remove('asked'); b._sure = null; };
  if (b._sure) { if (now - b._sure.at < 350) return false; back(); return true; }
  b._sure = { at: now, was: [...b.childNodes], t: setTimeout(back, 3000) }; b.classList.add('asked'); b.replaceChildren(ask); return false;
}
export function css(n, k, v) { const a = n._s || (n._s = {}); if (a[k] !== v) { a[k] = v; n.style.setProperty(k, v); } }
/** Show or hide with the hidden attribute. */
export const show = (n, on) => attr(n, 'hidden', on ? null : true);
/**
 * Disabled controls that still explain themselves: aria-disabled keeps focus, hover and tooltips alive.
 * Click handlers check off(n).
 */
export const disable = (n, on) => attr(n, 'aria-disabled', on ? 'true' : null);
export const off = n => n.getAttribute('aria-disabled') === 'true';
/** Swap an icon in place only when its name changes. */
export function setIcon(host, name, opts) { if (host._i !== name) { host._i = name; host.replaceChildren(icon(name, opts)); } }
/** Replace children only when the key changes. Returns true if rebuilt. */
export function rebuild(host, key, make) {
  if (host._k === key) return false;
  host._k = key; const kids = make(); host.replaceChildren(...(Array.isArray(kids) ? kids : [kids]).filter(Boolean)); return true;
}

// ───────────────────────── numbers ─────────────────────────
const nf = [0, 1, 2].map(d => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
export const num = (v, d = 0) => nf[d].format(fin(v));
/** Trim: 1.50 -> 1.5, 2.0 -> 2 */
export const trim = (v, d = 1) => { v = fin(v); return Math.abs(v - Math.round(v)) < 0.5 * 10 ** -d ? num(Math.round(v)) : num(v, d); };
export const money = (v, d = 0) => { v = fin(v); return (v < -0.5 * 10 ** -d ? '−$' : '$') + nf[d].format(Math.abs(v)); };
export const signed = (v, d = 0) => { v = fin(v); return (v < 0 ? '−$' : '+$') + nf[d].format(Math.abs(v)); };
export const pct = v => Math.round(fin(v) * 100) + '%';
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const plural = (n, one, many = one + (/s$/.test(one) ? 'es' : 's')) => `${num(n)} ${n === 1 ? one : many}`;
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
export const word = n => WORDS[n] || num(n);
export const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
/** "a, b and c" */
export const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);

/** SVG path for a series fitted into w×h with padding. Returns {d, area, lo, hi, x, y(v)}. */
export function linePath(vals, w, h, { pad = 3, lo, hi, minSpan = 0.06 } = {}) {
  let a = lo ?? Math.min(...vals), b = hi ?? Math.max(...vals);
  const mid = (a + b) / 2, span = Math.max(b - a, mid * minSpan, 0.01); a = mid - span / 2; b = mid + span / 2;
  const y = v => pad + (h - pad * 2) * (1 - (v - a) / (b - a)), n = vals.length;
  let d = '', x = 0;
  for (let i = 0; i < n; i++) { x = n < 2 ? w : (i / (n - 1)) * w; d += (i ? 'L' : 'M') + x.toFixed(1) + ' ' + y(vals[i]).toFixed(1); }
  if (n < 2) d = `M0 ${y(vals[0]).toFixed(1)}H${w}`;
  return { d, area: d + `V${h}H0z`, lo: a, hi: b, y };
}
export const svgEl = (tag, attrs = {}) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };

// ───────────────────────── tooltips ─────────────────────────
/**
 * One tooltip for the whole HUD. tips.on(node, () => ({ title, tag, text, rows: [[label, value, tone?]], foot, node })).
 * Mouse: after a short rest. Keyboard: on visible focus. Touch: long press on controls, plain tap on read-outs.
 * While open it refreshes twice a second, so figures in it stay honest.
 */
export function createTips(root) {
  const el = h('div.hud-tip.lacq', { role: 'tooltip', hidden: true });
  root.append(el);
  let cur = null, timer = 0, stamp = 0, warm = 0, suppress = 0, read = false, laid = 0;
  function fill() {
    let t; try { t = cur && cur.make(); } catch { t = null; }
    if (!t) { hide(); return false; }
    if (t.node) { el.replaceChildren(t.node); return true; }
    el.replaceChildren(...[
      t.title && h('div.tip-h', h('b', t.title), t.key && h('kbd', t.key)),
      t.tag && h('div.tip-tag', t.tag),
      t.text && h('p', t.text),
      t.rows && t.rows.length && h('dl.tip-rows', t.rows.filter(Boolean).map(([k, v, tone]) => [h('dt', k), h('dd' + (tone ? '.' + tone : ''), v)])),
      t.foot && h('p.tip-foot', t.foot),
    ].filter(Boolean));
    return true;
  }
  function place() {
    const a = cur.node.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    if (!a.width && !a.height) { hide(); return; }
    const b = el.getBoundingClientRect(), g = 10;
    let x = clamp(a.left + a.width / 2 - b.width / 2, 8, Math.max(8, W - b.width - 8)), y = a.top - b.height - g;
    if (cur.side === 'left' && a.left - b.width - g > 8) { x = a.left - b.width - g; y = clamp(a.top, 8, H - b.height - 8); }
    else if (a.top < H * 0.45 || y < 8) y = a.bottom + g;
    if (y + b.height > H - 8) y = Math.max(8, H - b.height - 8);
    // Never talk over Nick: he is usually explaining the very thing being pointed at.
    const n = root.querySelector('.hud-nick:not([hidden])'), k = n && !n.contains(cur.node) && n.getBoundingClientRect();
    if (k && k.width && x < k.right && x + b.width > k.left && y < k.bottom && y + b.height > k.top) { if (k.right + 8 + b.width < W - 8) x = k.right + 8; else if (k.top - 8 - b.height > 70) y = k.top - 8 - b.height; }
    el.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  function open(node, make, side) { cur = { node, make, side }; el.hidden = false; if (fill()) { place(); warm = performance.now(); } }
  function hide() { clearTimeout(timer); if (cur) warm = performance.now(); cur = null; el.hidden = true; }
  function on(node, make, { side, tap } = {}) {
    // A read-out that is not itself a control becomes focusable, so the keyboard can ask about it too.
    const control = /^(BUTTON|INPUT)$/.test(node.tagName);
    if (!control && !node.hasAttribute('tabindex')) node.tabIndex = 0;
    if (tap === undefined) tap = !control;
    node.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { clearTimeout(timer); timer = setTimeout(() => open(node, make, side), performance.now() - warm < 250 ? 30 : 260); } });
    node.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && (!cur || cur.node === node)) hide(); });
    node.addEventListener('focus', () => { if (node.matches(':focus-visible')) open(node, make, side); });
    node.addEventListener('blur', () => { if (cur && cur.node === node) hide(); });
    node.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') { read = false; hide(); return; }
      if (cur && cur.node === node && tap) { hide(); return; }
      clearTimeout(timer); read = false; suppress = 0; laid = e.timeStamp;
      if (tap) open(node, make, side);
      else timer = setTimeout(() => { open(node, make, side); read = true; }, 420);
    });
    const cancel = () => { if (!tap) clearTimeout(timer); };
    node.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') cancel(); if (!read) return; read = false; if (e.timeStamp - laid > 400) suppress = e.timeStamp; else hide(); });      // by the finger's clock, not ours: we may have been slow, and he may be a slow reader
    node.addEventListener('pointercancel', cancel);
    // The click that ends a long press is a question, not an order.
    node.addEventListener('click', e => { if (suppress && e.timeStamp - suppress < 900) { suppress = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
    node.addEventListener('contextmenu', e => e.preventDefault());
  }
  addEventListener('pointerdown', e => { if (cur && e.pointerType !== 'mouse' && !cur.node.contains(e.target) && !el.contains(e.target)) hide(); }, true);
  return {
    on, hide, el,
    refresh() { if (!cur) return; if (!cur.node.isConnected) { hide(); return; } const t = performance.now(); if (t - stamp > 500) { stamp = t; if (fill()) place(); } },
  };
}
