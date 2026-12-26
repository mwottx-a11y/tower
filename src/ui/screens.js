// Everything that is not the lawn: title, playbills, conversation, callers, the morning paper, the library, and the end.
//
// Two layers. `base` is where the story is (title, dialogue, card, gazette, choice, victory, defeat) and only one is up at a time;
// `over` is a side room (chapters, library, settings, help) that opens on top of whatever is there and gives it back on closing.
// While either is up, `open` is true, the sim holds its breath, and every key press is ours.
import { CHAPTERS, CHAPTER_KEYS } from '../data/chapters.js';
import { DIFFICULTY, MOON_NAMES, MOON_YIELD, STOCKS, ECON } from '../data/goods.js';
import { SHELVES, PERKS, PERK_KEYS } from '../data/perks.js';
import { STRUCTS, structName } from '../data/structures.js';
import { ENEMIES, ENEMY_KEYS } from '../data/enemies.js';
import { ABILITIES } from '../data/abilities.js';
import { EVENTS } from '../data/dayevents.js';
import { TIPS } from '../data/story.js';
import { headline } from '../data/gazette.js';
import { canAfford } from '../sim/economy.js';
import { iconMarkup, moonPath } from './icons.js';
import { portrait, castName } from './portraits.js';
import { cover, engraving, fan, star, rule } from './art.js';
import { keepInView } from './keepinview.js';

const CHAPTER_NO = ['', 'The First Chapter', 'The Second Chapter', 'The Third Chapter', 'The Fourth Chapter', 'The Last Chapter'];
const nf = new Intl.NumberFormat('en-US');
const usd = v => (v < -0.5 ? '−$' : '$') + nf.format(Math.abs(Math.round(v)) || 0);
const plural = (n, one, many = one + 's') => `${nf.format(n)} ${n === 1 ? one : many}`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
/** Straight quotes in the data become printers' quotes on the page. */
const curl = t => String(t).replace(/(^|[\s(—])"/g, '$1“').replace(/"/g, '”').replace(/(\w)'(\w)/g, '$1’$2').replace(/'/g, '’');

/** el('button.go', {on:{click}, html:'…'}, kids…) */
function el(spec, props, ...kids) {
  const [tag, ...cls] = spec.split('.'), n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  if (tag === 'button') n.type = 'button';
  if (props !== null && props !== undefined && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const k in props) {
    const v = props[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'on') for (const e in v) n.addEventListener(e, v[e]); else if (k === 'html') n.innerHTML = v; else n.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat(3)) if (k !== null && k !== undefined && k !== false) n.append(k.nodeType ? k : String(k));
  return n;
}
const svg = (cls, html) => el('div.' + cls, { html, 'aria-hidden': 'true' });
const ico = (name, size) => el('span.sc-ico', { html: iconMarkup(name, { size }), 'aria-hidden': 'true' });

export function createScreens(root, app) {
  const layers = { base: null, over: null };
  const touch = () => (app.hand ? app.hand.touch : matchMedia('(hover: none)').matches);      // a finger spoke last: say "tap", and leave the keys out of it
  keepInView(app);
  const sound = n => { try { app.audio && app.audio.ui && app.audio.ui(n); } catch { /* silence is fine */ } };

  // ───────────────────────── Plumbing ─────────────────────────
  const top = () => layers.over || layers.base;
  function clear(layer) {
    const l = layers[layer]; if (!l) return;
    if (l.off) l.off();
    layers[layer] = null; l.node.remove();
  }
  /** Put a screen up. o: esc(), key(e) -> true if handled, focus: element, off(): on removal, label. */
  function mount(layer, node, o = {}) {
    const from = layer === 'over' && !layers.over ? document.activeElement : layers.over && layers.over.from;      // where to put the cursor back afterwards
    clear(layer); if (layer === 'base') clear('over');
    node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true'); node.setAttribute('aria-label', o.label || 'Old Money Never Dies');
    node.tabIndex = -1; node.classList.add('sc');
    node.born = performance.now(); root.append(node); layers[layer] = { node, from, ...o };
    root.classList.add('sc-open');
    const f = o.focus || node.querySelector('button.go:not(:disabled)') || node.querySelector('button:not(:disabled)') || node;
    try { f.focus({ preventScroll: true }); } catch { /* detached */ }
    return node;
  }
  function closeOver() {
    const from = layers.over && layers.over.from; clear('over'); sound('close');
    const b = layers.base;
    if (b) { if (b.refresh) b.refresh(); const f = from && b.node.contains(from) ? from : b.node.querySelector('button:not(:disabled)'); if (f) f.focus({ preventScroll: true }); } else settle();
  }
  function settle() { root.classList.remove('sc-open'); if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur(); app.emit && app.emit('ui'); }
  function close() { clear('over'); clear('base'); root.classList.remove('sc-open'); }

  const focusables = n => [...n.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex="0"]')].filter(x => x.offsetParent !== null);
  addEventListener('keydown', e => {
    const l = top(); if (!l) return;
    if (app.audio && app.audio.unlock) app.audio.unlock();
    e.stopImmediatePropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (l.key && l.key(e)) { e.preventDefault(); return; }
    if (e.key === 'Escape') { if (l.esc) { e.preventDefault(); l.esc(); } return; }
    const fs = focusables(l.node), i = fs.indexOf(document.activeElement), typing = /input/i.test(document.activeElement && document.activeElement.tagName);
    const go = j => { e.preventDefault(); if (fs.length) fs[(j + fs.length) % fs.length].focus(); };
    if (e.key === 'Tab') go(i < 0 ? 0 : i + (e.shiftKey ? -1 : 1));
    else if (!typing && (e.key === 'ArrowDown' || e.key === 'ArrowRight')) go(i + 1);
    else if (!typing && (e.key === 'ArrowUp' || e.key === 'ArrowLeft')) go(i < 0 ? fs.length - 1 : i - 1);
  }, true);
  root.addEventListener('pointerdown', () => app.audio && app.audio.unlock && app.audio.unlock());
  root.addEventListener('contextmenu', e => e.preventDefault());
  root.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('button'); if (b && e.pointerType === 'mouse' && !b.contains(e.relatedTarget)) sound('hover'); });

  const btn = (label, fn, cls = '', snd = 'click') => el('button' + (cls ? '.' + cls : ''), { on: { click: ev => { ev.stopPropagation(); sound(snd); fn(ev); } } }, label);
  /** The common frame of the side rooms. */
  function room(cls, title, sub, body, foot, o = {}) {
    const x = el('button.sc-x', { 'aria-label': 'Close', html: iconMarkup('ui.close', { size: 20 }), on: { click: closeOver } });
    const panel = el('div.panel.sc-room.' + cls, svg('sc-crown', fan(17)), x, el('header', el('h2.display', title), sub && el('p.prose', sub)), el('div.sc-body', body), foot && el('footer', foot));
    const n = el('div.sc-scrim', { on: { click: e => { if (e.target === n) closeOver(); } } }, panel);
    mount('over', n, { esc: closeOver, label: title, ...o }); sound('open');
    return n;
  }
  function segmented(name, opts, value, pick) {
    const box = el('div.sc-seg', { role: 'radiogroup', 'aria-label': name });
    const draw = v => [...box.children].forEach(b => b.setAttribute('aria-checked', b.dataset.v === v ? 'true' : 'false'));
    for (const [v, label] of opts) { const b = el('button', { role: 'radio', 'data-v': v, on: { click: () => { draw(v); sound('click'); pick(v); } } }, label); box.append(b); }
    draw(value); return box;
  }
  function difficulty() {
    const say = el('p.sc-diff-say.prose', DIFFICULTY[app.profile.difficulty].blurb);
    return el('div.sc-diff', segmented('Difficulty', Object.keys(DIFFICULTY).map(k => [k, DIFFICULTY[k].name]), app.profile.difficulty, v => { app.profile.difficulty = v; app.saveProfile(); say.textContent = DIFFICULTY[v].blurb; }), say);
  }
  const chapterOf = k => app.profile.chapters[k] || { won: false, stars: 0, best: 0 };
  const isOpen = i => i === 0 || chapterOf(CHAPTER_KEYS[i - 1]).won || chapterOf(CHAPTER_KEYS[i]).won;
  const stars = n => el('span.sc-stars', { role: 'img', 'aria-label': `${n} of 3 stars`, html: [1, 2, 3].map(i => star(i <= n)).join('') });
  function savedNight() {
    try { const s = app.profile.save && JSON.parse(app.profile.save).s; return s ? `${CHAPTERS[s.chapter].title}, night ${s.night}` : null; } catch { return null; }
  }

  // ───────────────────────── Title ─────────────────────────
  function title() {
    const saved = savedNight();
    const fresh = () => { app.profile.prologue = false; app.startChapter('westegg'); };
    const main = el('div.sc-menu-main');
    const drawMain = () => {
      main.replaceChildren();
      if (saved) main.append(el('button.go.sc-big', { on: { click: () => { sound('start'); app.loadSave(); } } }, 'Continue', el('small', saved)));
      main.append(el(`button.sc-big${saved ? '' : '.go'}`, { on: { click: () => { if (saved) askFresh(); else { sound('start'); fresh(); } } } }, 'New summer', el('small', 'From the first night, in West Egg')));
    };
    const askFresh = () => {
      sound('click');
      const yes = btn('Begin again', fresh, 'go', 'start');
      main.replaceChildren(el('p.prose.sc-ask', `That lets go of the evening in progress (${saved}). Stars, Pages and books are kept.`), el('div.sc-row', yes, btn('Keep it', () => { drawMain(); main.querySelector('button').focus(); }, '', 'back')));
      yes.focus();
    };
    drawMain();
    const n = el('div.sc-title',
      ['tl', 'tr', 'bl', 'br'].map(c => el('i.sc-corner.' + c)),
      el('header.sc-marquee', svg('sc-sun', fan(23)), el('h1.display', el('span', 'Old Money'), el('span', 'Never Dies')), el('p.prose', 'The Great Gatsby, with vampires')),
      el('div.sc-menu', difficulty(), main,
        el('nav', btn('Choose a chapter', chapters), btn('Library', library), btn('Settings', settings), btn('How to play', help))));
    mount('base', n, { label: 'Title', focus: main.querySelector('button') });
  }

  // ───────────────────────── The playbills ─────────────────────────
  function chapters() {
    let sel = Math.max(0, CHAPTER_KEYS.findIndex((k, i) => isOpen(i) && !chapterOf(k).won)); if (!isOpen(sel)) sel = 0;
    const saved = savedNight(), detail = el('div.sc-bill-detail');
    const cards = CHAPTER_KEYS.map((k, i) => {
      const c = CHAPTERS[k], p = chapterOf(k), ok = isOpen(i);
      return el('button.sc-bill' + (ok ? '' : '.locked'), { 'aria-label': ok ? `${c.title}. ${p.won ? p.stars + ' of 3 stars.' : 'Not yet won.'}` : `${c.title}. Locked.`, on: { click: () => { sound(ok ? 'page' : 'error'); sel = i; draw(); if (ok && matchMedia('(max-width: 760px)').matches) detail.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); } } },
        el('span.sc-bill-art', { html: cover(k) }), el('span.sc-bill-no', ['', 'I', 'II', 'III', 'IV', 'V'][c.n]), el('span.sc-bill-title.display', c.title),
        ok ? stars(p.stars) : el('span.sc-bill-lock', { html: iconMarkup('ui.lock', { size: 26 }) }), p.best ? el('span.sc-bill-best', `Endless: night ${p.best}`) : null);
    });
    function draw() {
      cards.forEach((b, i) => b.setAttribute('aria-pressed', i === sel ? 'true' : 'false'));
      const k = CHAPTER_KEYS[sel], c = CHAPTERS[k], ok = isOpen(sel), p = chapterOf(k);
      detail.replaceChildren(
        el('div', el('h3.display', c.title), el('p.prose', c.sub + '.'),
          el('p.sc-dim', ok ? `${c.nights.length} nights. ${ENEMIES[c.boss].name} arrives on the last.${p.won ? ' Endless nights are open.' : ''}` : `Win ${CHAPTERS[CHAPTER_KEYS[sel - 1]].title} first. The road goes through it.`),
          saved && ok ? el('p.sc-dim', `Beginning lets go of the evening in progress (${saved}).`) : null),
        el('div.sc-row', p.won ? btn('Endless', () => app.startChapter(k, { endless: true }), '', 'start') : null, (() => { const b = btn(p.won ? 'Play again' : 'Begin', () => app.startChapter(k), 'go', 'start'); b.disabled = !ok; return b; })()));
    }
    draw();
    room('sc-chapters', 'The Season', 'Five engagements, strictly in order. The dead have a sense of occasion.', [el('div.sc-bills', cards), detail, difficulty()], null, { focus: cards[sel] });
    cards[sel].scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function chapterCard(key, done) {
    const c = CHAPTERS[key] || CHAPTERS.westegg; let gone = false;
    const go = () => { if (gone) return; gone = true; sound('page'); done && done(); if (layers.base && layers.base.node === n) close(); };
    const endless = app.s && app.s.endless;
    const n = el('div.sc-card', { on: { click: go } },
      svg('sc-card-art', cover(key)),
      el('div.sc-card-text', svg('sc-card-fan', fan(19)), el('p.sc-card-no', endless ? 'Boats Against the Current' : CHAPTER_NO[c.n]), el('h2.display', c.title), svg('sc-rule', rule()), el('p.prose', c.sub + '.'),
        el('p.sc-dim', endless ? 'Endless nights. See how far out you can get.' : `${plural(c.nights.length, 'night')}, summer of 1922`), btn('Raise the curtain', go, 'go', 'page')));
    mount('base', n, { label: c.title, key: e => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') { if (!e.repeat) go(); return true; } return false; } });
    sound('curtain');
  }

  // ───────────────────────── Conversation ─────────────────────────
  const moodOf = l => l.mood || (l.who === 'gatsby' && /afraid|won’t go out|needs? all|need it|go out\.|following me/i.test(l.text) ? 'grave' : l.who === 'gatsby' && /anything at all/i.test(l.text) ? 'glad' : l.who === 'wolfsheim' && /sorry/i.test(l.text) ? 'grave' : l.who === 'tom' ? 'cross' : 'calm');
  function dialogue(lines, done) {
    lines = (lines || []).filter(Boolean);
    let i = -1, full = '', shown = 0, wait = 0, raf = 0, last = 0, over = false;
    const finish = () => { if (over) return; over = true; cancelAnimationFrame(raf); if (done) done(); if (layers.base && layers.base.node === n) close(); };
    if (!lines.length) { if (done) done(); return; }
    const slots = { left: { node: el('figure.sc-fig.left'), who: null, mood: null }, right: { node: el('figure.sc-fig.right'), who: null, mood: null } };
    const name = el('span.sc-name'), said = el('span'), rest = el('span.sc-rest', { 'aria-hidden': 'true' }), next = el('span.sc-next', { html: '<svg viewBox="0 0 24 14" aria-hidden="true"><path d="M2 2h20L12 13z" fill="currentColor"/></svg>' }), count = el('span.sc-count.num');
    const skip = el('button.quiet.sc-skip', { on: { click: e => { e.stopPropagation(); sound('back'); finish(); } } }, 'Skip', ico('ui.skip', 16));
    const live = el('p.sc-sr', { 'aria-live': 'polite' });
    const boxEl = el('div.panel.sc-box', name, el('p.prose.sc-text', { 'aria-hidden': 'true' }, said, rest), next, count);
    const n = el('div.sc-talk', { on: { click: () => step() } }, el('div.sc-stage', slots.left.node, slots.right.node), boxEl, live, skip);
    function put(slot, who, mood) {
      if (slot.who === who && slot.mood === mood) return;
      const fresh = slot.who !== who; slot.who = who; slot.mood = mood;
      slot.node.innerHTML = portrait(who, mood); slot.node.classList.toggle('empty', !who);
      if (fresh) { slot.node.classList.remove('in'); void slot.node.offsetWidth; slot.node.classList.add('in'); }
    }
    function show() {
      const ln = lines[i], side = ln.who === 'nick' ? 'left' : 'right';
      put(slots[side], ln.who, moodOf(ln));
      for (const k of ['left', 'right']) { slots[k].node.classList.toggle('on', k === side); slots[k].node.classList.toggle('empty', !slots[k].who); }
      n.classList.toggle('solo', !slots.left.who || !slots.right.who);
      name.textContent = castName(ln.who); boxEl.classList.toggle('from-right', side === 'right');
      full = curl(ln.text); shown = 0; wait = 0; live.textContent = `${castName(ln.who)}: ${full}`;
      count.textContent = `${i + 1} / ${lines.length}`; next.classList.remove('on');
      if (calm()) reveal(); else { last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); paint(); }
    }
    const paint = () => { said.textContent = full.slice(0, shown); rest.textContent = full.slice(shown); };
    const reveal = () => { shown = full.length; paint(); next.classList.add('on'); cancelAnimationFrame(raf); };
    function tick(t) {
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t; wait -= dt;
      let guard = 12, moved = false;
      while (wait <= 0 && shown < full.length && guard--) {
        const ch = full[shown++]; moved = true;
        wait += /[.!?]/.test(ch) && /[\s”]/.test(full[shown] || ' ') ? 0.2 : /[,;:]/.test(ch) ? 0.09 : 0.017;
        if (shown % 3 === 0 && ch !== ' ') sound('type');
      }
      if (moved) paint();
      if (shown >= full.length) next.classList.add('on'); else raf = requestAnimationFrame(tick);
    }
    function step() {
      if (over) return;
      if (i >= 0 && shown < full.length) { reveal(); return; }
      if (++i >= lines.length) { finish(); return; }
      if (i) sound('page');
      show();
    }
    mount('base', n, { label: 'Conversation', focus: n, esc: () => { sound('back'); finish(); }, off: () => { over = true; cancelAnimationFrame(raf); }, key: e => {
      if ((e.key === ' ' || e.key === 'Enter') && document.activeElement === skip) return false;
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowRight' || e.key === 'ArrowDown') { if (!e.repeat) step(); return true; } return false; } });
    step();
  }

  // ───────────────────────── Callers ─────────────────────────
  function choice(key, done) {
    const ev = EVENTS[key]; let gone = false;
    const leave = () => { if (gone) return; gone = true; if (done) done(); if (layers.base && layers.base.node === n) close(); };
    if (!ev) { if (done) done(); return; }
    const means = el('p.sc-means'), count = () => { const s = app.s; if (s) means.replaceChildren(...[['In hand', usd(Math.floor(s.cash + 1e-6))], ['The Dream', `${Math.ceil(s.dream)} of ${s.dreamMax}`], ['Heat', Math.round(s.heat)], ['Charm', Math.round(s.charm)]].map(([k, v]) => el('span', k + ' ', el('b.num', v)))); };
    count();
    const opts = el('div.sc-opts'), text = el('p.prose.sc-event-text', curl(ev.text));
    const take = i => {
      const r = app.do({ type: 'choice', i });
      if (!r || !r.ok) { sound('error'); draw(); return; }
      sound('stamp'); count();
      const c = ev.choices[i], go = btn('Very good', leave, 'go');
      opts.replaceChildren(el('p.sc-chosen', el('b', curl(c.label)), el('span', c.note)));
      text.textContent = curl(r.result || c.result || ''); text.classList.remove('in'); void text.offsetWidth; text.classList.add('in');
      opts.append(go); n.classList.add('settled'); go.focus({ preventScroll: true });
    };
    const draw = () => opts.replaceChildren(...ev.choices.map((c, i) => {
      let can = { ok: true }; try { can = app.s ? canAfford(app.s, c.fx || {}) : can; } catch { /* let the game decide */ }
      return el('button.sc-opt', { disabled: !can.ok, on: { click: () => take(i) } }, el('kbd', i + 1), el('span', el('b', curl(c.label)), el('small', c.note), can.ok ? null : el('small.sc-no', can.why)));
    }));
    draw();
    const n = el('div.sc-scrim.sc-event', el('div.panel.sc-event-card', el('figure.sc-event-fig', { html: portrait(ev.who) }, el('figcaption', castName(ev.who))), el('div.sc-event-body', el('p.sc-eyebrow', 'A caller, before the evening'), el('h2.display', curl(ev.title)), text, means, opts)));
    mount('base', n, { label: ev.title, focus: opts.querySelector('button:not(:disabled)') || n, key: e => { const b = /^[1-9]$/.test(e.key) && !n.classList.contains('settled') && opts.children[+e.key - 1]; if (b && !b.disabled) { b.click(); return true; } return false; } });
    sound('open');
  }

  // ───────────────────────── The West Egg Gazette ─────────────────────────
  const OPENS = { westegg: [5, 10], ashes: [5, 24], speakeasy: [6, 8], plaza: [7, 5], eastegg: [8, 2] };
  const PLACE = { westegg: ['Mr. Gatsby’s house in West Egg', 'the house'], ashes: ['a garage in the valley of ashes', 'the garage'], speakeasy: ['a cellar in Forty-second Street', 'the cellar'], plaza: ['a suite at the Plaza Hotel', 'the suite'], eastegg: ['a private dock in East Egg', 'the end of the dock'] };
  const ONES = 'No One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), TENS = 'x x Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
  /** The Gazette spells its numbers, as a newspaper should. */
  const words = n => n < 20 ? ONES[n] : n < 100 ? TENS[n / 10 | 0] + (n % 10 ? '-' + ONES[n % 10].toLowerCase() : '') : n < 1000 ? ONES[n / 100 | 0] + ' hundred' + (n % 100 ? ' and ' + words(n % 100).toLowerCase() : '') : nf.format(n);
  function report(book, s) {
    const [where, inside] = PLACE[s.chapter], came = book.kills + book.leaks, p = [];
    p.push(`Between dusk and four in the morning ${came === 1 ? 'one person' : words(came).toLowerCase() + ' persons'} called at ${where} without having been asked. ${words(book.kills)} ${book.kills === 1 ? 'was' : 'were'} seen off on the way.`);
    p.push(book.leaks ? `${words(book.leaks)} reached ${inside}, and left with something that is not insured.` : `None reached ${inside}. A place had been laid, in case.`);
    let best = null; for (const st of s.structs) if (st.kind === 'tower' && (!best || st.kills > best.kills)) best = st;
    if (best && best.kills > 0) p.push(`Witnesses speak warmly of the ${structName(best).replace(/^The /, '')}, which has now accounted for ${words(best.kills).toLowerCase()}.`);
    if (book.tips > 0) p.push(`Those guests who could still hold a pen left ${usd(book.tips)} in gratuities.`);
    return p.join(' ');
  }
  const picture = (book, s) => (s.phase === 'won' ? { westegg: 'house', ashes: 'party', speakeasy: 'wolf', plaza: 'coffin', eastegg: 'coffin' }[s.chapter] : book.dreamLost >= 4 ? 'vase' : book.stolen > 60 || Math.abs(book.trades) > 60 ? 'ticker' : s.heat > 50 ? 'box' : ({ speakeasy: ['wolf', 'party', 'bat'], plaza: ['coffin', 'party', 'bat'], ashes: ['bat', 'coffin', 'party'] }[s.chapter] || ['party', 'bat', 'house'])[book.night % 3]);
  const CAPTION = { party: 'The scene at half past two. The glass is to scale.', bat: 'A débutante, coming out.', house: 'The premises, from the lawn. Artist unharmed.', wolf: 'A gentleman of Broadway, taking the air.', coffin: 'Property of a guest, who may reclaim it.', vase: 'The conservatory, this morning.', ticker: 'The ticker, which had a night of its own.', box: 'A fashionable shape this season.' };

  function gazette(book, s, done) {
    let gone = false;
    const leave = () => { if (gone) return; gone = true; sound('page'); if (done) done(); if (layers.base && layers.base.node === n) close(); };
    let h; try { h = headline(book, s); } catch { h = { head: 'A Few Slip By', sub: 'Lawn Trampled, Spirits Undiminished', items: [], weather: '' }; }
    const [mo, da] = OPENS[s.chapter] || [5, 10], date = new Date(Date.UTC(1922, mo, da + book.night)).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }), few = ads => (ads.length > 1 ? 2 : 3);
    const month = date.split(' ')[1], won = s.phase === 'won', pic = picture(book, s), z = v => Math.round(v || 0);
    const line = (label, v, always) => (always || z(v) ? el('tr' + (v < -0.5 ? '.neg' : ''), el('th', { scope: 'row' }, label), el('td.num', v < -0.5 ? `(${usd(-v).slice(1)})` : usd(v).slice(1))) : null);
    const inc = [['Bounties on the departed', book.bounty, 1], ['Gratuities', book.tips, 1], ['Speakeasy sales', book.speakeasy, 1], ['Liberty Bond coupons', book.bonds, 1], ['Allowance', book.stipend], ['Goods on the Exchange', book.sales], ['Dealings in shares', book.trades], ['Sundry callers', book.events], ['Salvage', book.refunds]];
    const out = [['Building and improvements', -book.built], ['Christmas cards, Commissioner', -book.bribes], ['Interest, added to the loan', -book.interest, 1], ['Taken by Margin Callers', -book.stolen, 1]];
    const net = [...inc, ...out].reduce((a, r) => a + (r[1] || 0), 0);
    const y = MOON_YIELD[s.moon], gives = won || s.endless ? [] : CHAPTERS[s.chapter].gives[s.night] || [];
    const dream = Math.max(0, Math.ceil(s.dream)), lost = z(book.dreamLost);
    const statement = el('section.gz-acct', el('h3', 'Statement of the Night'), el('table', el('tbody', inc.map(r => line(...r)), out.map(r => line(...r))), el('tfoot', el('tr' + (net < 0 ? '.neg' : ''), el('th', { scope: 'row' }, net < 0 ? 'Net loss' : 'Net gain'), el('td.num', net < 0 ? `(${usd(-net)})` : usd(net))))),
      el('p.gz-worth', 'Cash in hand ', el('b.num', usd(Math.floor(s.cash + 1e-6))), el('br'), 'Net worth ', el('b.num', usd(book.worth)), s.debt > 0 ? [el('br'), 'Owing to Mr. Wolfsheim ', el('b.num', usd(s.debt))] : null));
    const hope = el('section.gz-dream', el('h3', 'The Dream'), el('div.gz-bar', { role: 'img', 'aria-label': `The Dream: ${dream} of ${s.dreamMax}` }, el('i', { style: `width:${(100 * Math.min(1, dream / s.dreamMax)).toFixed(1)}%` })),
      el('p', el('b.num', `${dream} of ${s.dreamMax}`), lost ? `. ${words(lost)} ${lost === 1 ? 'point was' : 'points were'} lost in the night.` : '. Nothing was lost in the night.'));
    const moon = el('section.gz-moon', el('div.gz-moon-pic', { html: `<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25" fill="#1d1712"/><path d="${moonPath(s.moon, 30, 30, 23)}" fill="#fbf3df"/><circle cx="30" cy="30" r="27.500" fill="none" stroke="#1d1712" stroke-width="1"/></svg>` }),
      el('div', el('h3', won ? 'The Heavens' : 'Tonight’s Moon'), el('p', el('b', MOON_NAMES[s.moon] + '. '), won ? 'It was a very good season for looking up.' : `Moon dishes will collect ${Math.round(y * 100)} per cent. of the ordinary.${s.moon === 4 ? ' Wolves at their worst.' : s.moon === 0 ? ' Wolves at their mildest.' : ''}`)));
    const items = h.items.map((it, i) => el('article.gz-item', el('h4', curl(it.head)), el('p', curl(it.text).replace('It is August.', `It is ${month}.`))));
    const ads = gives.map(k => el('aside.gz-ad', ico('struct.' + k, 46), el('div', el('small', 'Now obtainable'), el('b.display', STRUCTS[k].name), el('span', STRUCTS[k].tag + '.'))));
    const paper = el('div.gz', { tabindex: '0' },
      el('header.gz-top', el('div.gz-ear', el('b', 'The Weather'), curl((h.weather || '').replace(new RegExp(`\\s*${MOON_NAMES[s.moon]}\\.$`), ''))), el('h1.display', 'The West Egg Gazette'), el('div.gz-ear', el('b', 'Late Edition'), 'Printed after dark, for those who were not.')),
      el('div.gz-date', el('span', `Vol. ${['', 'I', 'II', 'III', 'IV', 'V'][CHAPTERS[s.chapter].n]}, No. ${book.night}`), el('span', date), el('span', 'Two Cents')),
      el('h2.display.gz-head', curl(h.head)), el('p.gz-sub', curl(h.sub)),
      el('div.gz-cols',
        el('div.gz-col', items.slice(0, few(ads)), ads),
        el('div.gz-col.gz-lead', el('figure', { html: engraving(pic) }, el('figcaption', CAPTION[pic])), el('p.gz-copy', el('span.gz-line', `${s.chapter === 'speakeasy' || s.chapter === 'plaza' ? 'NEW YORK' : s.chapter === 'ashes' ? 'FLUSHING' : 'LONG ISLAND'}, ${date.split(', ')[1]}. `), report(book, s)), items.length > few(ads) ? el('div.gz-pair', items.slice(few(ads))) : null),
        el('div.gz-col', statement, hope, moon)));
    const n = el('div.sc-scrim.sc-paper', paper, el('div.gz-foot', btn(won ? 'Read what became of them' : 'Fold the paper', leave, 'go', 'none')));
    mount('base', n, { label: 'The West Egg Gazette', esc: leave });
    sound('paper');
  }

  // ───────────────────────── Endings ─────────────────────────
  const figure = (v, label) => el('div.sc-fact', el('b.num', v), el('span', label));
  const facts = s => (s ? el('div.sc-facts', figure(nf.format(s.stats.kills), 'seen off'), figure(nf.format(s.stats.leaks), 'got in'), figure(`${Math.max(0, Math.ceil(s.dream))}/${s.dreamMax}`, 'of the Dream'), figure(usd(s.stats.earned), 'earned')) : null);
  function victory({ chapter, stars: got = 1, pages = 0, next = null, s } = {}) {
    const c = CHAPTERS[chapter], last = !next, say = got === 3 ? 'Hardly a scratch on it.' : got === 2 ? 'A little of it is missing. It does not show in this light.' : 'It is still burning. That was the main thing.';
    const n = el('div.sc-scrim.sc-end.won', el('div.panel.sc-end-card', svg('sc-end-art', cover(chapter)), el('div.sc-end-body', svg('sc-crown', fan(19)),
      el('p.sc-eyebrow', last ? 'The Last Chapter, concluded' : `${c.title}, concluded`), el('h2.display', last ? 'The light stays on' : 'You have the morning'),
      el('div.sc-bigstars', { role: 'img', 'aria-label': `${got} of 3 stars`, html: [1, 2, 3].map(i => `<i style="animation-delay:${0.35 + i * 0.32}s">${star(i <= got)}</i>`).join('') }), el('p.prose', say), facts(s),
      el('p.sc-pages', pages ? [ico('ui.ledger', 20), el('span', el('b', `+${plural(pages, 'Page')}`), ' for Owl-Eyes’ library')] : el('span.sc-dim', 'No new Pages. They are paid for stars you have not had before.')),
      last ? el('p.prose.sc-coda', 'So we beat on, boats against the current. Endless nights are open in every chapter you have won.') : null,
      el('div.sc-row', next ? btn(`On to ${CHAPTERS[next].title}`, () => app.startChapter(next), 'go', 'start') : null, btn('Library', library), btn('Endless nights here', () => app.startChapter(chapter, { endless: true }), last ? 'go' : '', 'start'), btn('Title', () => app.quitToTitle(), 'quiet', 'back')))));
    mount('base', n, { label: 'Victory' });
    for (let i = 1; i <= got; i++) setTimeout(() => { if (layers.base && layers.base.node === n) sound('star' + i); }, 350 + i * 320);
  }
  function defeat({ s, retry } = {}) {
    const endless = s && s.endless;
    const tip = TIPS[((s ? s.night * 7 + s.stats.retries * 3 + s.stats.kills : 0) % TIPS.length + TIPS.length) % TIPS.length];
    const again = el('button.go.sc-past', { on: { click: () => { sound('rewind'); retry && retry(); } } }, el('span', 'Repeat the past'), el('small', 'Back to this evening, before dusk'));
    const n = el('div.sc-scrim.sc-end.lost', el('div.sc-lost', svg('sc-lamp', '<svg viewBox="0 0 120 170"><g class="lamp"><circle cx="60" cy="52" r="50" fill="#3dffa2" opacity=".14"/><circle cx="60" cy="52" r="28" fill="#3dffa2" opacity=".3"/><rect x="50" y="38" width="20" height="26" rx="4" fill="#eafff4"/></g><path d="M44 38L60 22l16 16zM42 64h36v6H42zM56 70h8v96h-8z" fill="#e0b25a"/><path d="M50 38h20v26H50z" fill="none" stroke="#e0b25a" stroke-width="2.500"/><path d="M56 70h3v96h-3zM44 38L60 22v16z" fill="#a8772f"/></svg>'),
      el('h2.display', endless ? 'Borne back ceaselessly' : 'The light goes out'), el('p.prose', endless ? `You held for ${plural(Math.max(0, s.night - 1), 'night')} past counting, and fell on the ${ordinal(s.night)}.` : 'For a moment there is only the dark water, and somebody laughing across it.'),
      facts(s), again, el('p.prose.sc-tip', curl(tip)), btn('Give up the dream', () => app.quitToTitle(), 'quiet', 'back')));
    mount('base', n, { label: 'Defeat', focus: again });
  }
  const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  // ───────────────────────── Owl-Eyes’ library ─────────────────────────
  const CLOTH = { industry: ['#1f6b52', '#0f4a3a', '#2f7d6a', '#174f58'], finance: ['#a35a24', '#7a3f1a', '#b8862e', '#6a4a1c'], violence: ['#8a2442', '#5a1630', '#a83a3a', '#4a2350'] };
  const REMARK = ['“Absolutely real. Have pages and everything.”', '“Knew when to stop, too. Didn’t cut the pages.”', '“I’ve been drunk for about a week now, and I thought it might sober me up to sit in a library.”', '“This fella’s a regular Belasco.”'];
  function library() {
    const P = app.profile; let sel = PERK_KEYS.find(k => !P.perks.includes(k) && PERKS[k].cost <= P.pages) || PERK_KEYS.find(k => !P.perks.includes(k)) || PERK_KEYS[0];
    const purse = el('div.sc-purse'), page = el('div.sc-openbook'), spines = {};
    const shelves = el('div.sc-shelves', SHELVES.map(sh => el('section.sc-shelf', el('div.sc-books', PERK_KEYS.filter(k => PERKS[k].shelf === sh.key).map((k, i) => (spines[k] = el('button.sc-spine', { style: `--cloth:${CLOTH[sh.key][i % 4]};--h:${[178, 194, 170, 200][i % 4]}px`, 'aria-label': PERKS[k].name, on: { click: () => { sel = k; sound('book'); draw(); if (page.getBoundingClientRect().top < page.closest('.sc-body').getBoundingClientRect().top - 4) page.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); } } }, el('span.sc-spine-t', PERKS[k].name), el('span.sc-spine-c.num', PERKS[k].cost)))),
      el('i.sc-bookend')), el('h3', sh.name))));
    function draw(say) {
      const p = PERKS[sel], own = P.perks.includes(sel);
      purse.replaceChildren(ico('ui.ledger', 20), el('b.num', P.pages), P.pages === 1 ? ' Page' : ' Pages');
      for (const k of PERK_KEYS) { const b = spines[k]; b.classList.toggle('own', P.perks.includes(k)); b.setAttribute('aria-pressed', k === sel ? 'true' : 'false'); }
      const buy = el('button.go', { disabled: own || P.pages < p.cost, on: { click: () => { if (P.perks.includes(sel) || P.pages < p.cost) return; P.pages -= p.cost; P.perks.push(sel); app.saveProfile(); sound('buy'); draw('“Now you know what is on page ninety.”'); const nx = spines[sel]; if (nx) nx.focus({ preventScroll: true }); } } }, own ? 'Read' : `Read it for ${plural(p.cost, 'Page')}`);
      page.replaceChildren(el('div.sc-leaf.l', el('figure', { html: portrait('owleyes', say ? 'glad' : 'calm') }), el('p.prose', say || REMARK[PERK_KEYS.indexOf(sel) % REMARK.length])),
        el('div.sc-leaf.r', el('small', SHELVES.find(x => x.key === p.shelf).name), el('h3.display', p.name), svg('sc-rule', rule()), el('p.prose', p.blurb), own ? el('p.sc-own', ico('ui.check', 16), 'Yours. It applies from the next chapter you begin.') : P.pages < p.cost ? el('p.sc-own', `${plural(p.cost - P.pages, 'more Page', 'more Pages')} wanted. Win stars to earn them.`) : el('p.sc-own', 'It applies from the next chapter you begin.'), buy));
    }
    draw();
    room('sc-library', 'Owl-Eyes’ Library', 'What you have read, you keep. Pages come from stars, one apiece.', [purse, el('div.sc-lib', shelves, page)], null, { focus: spines[sel] });
  }

  // ───────────────────────── Settings ─────────────────────────
  function settings() {
    const st = app.profile.settings, playing = !!(app.game && app.s && !layers.base);
    const slider = (label, key, set) => {
      const out = el('output.num', Math.round(st[key] * 100) + '%');
      return el('label.sc-field', el('span', label), el('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(st[key] * 100), 'aria-label': label, on: { input: e => { st[key] = e.target.value / 100; out.textContent = e.target.value + '%'; set(st[key]); }, change: () => { app.saveProfile(); if (key === 'sfx') sound('click'); } } }), out);
    };
    const tick = (label, on, set, note) => { const box = el('input', { type: 'checkbox', on: { change: e => { set(e.target.checked); app.saveProfile(); } } }); box.checked = on; return el('label.sc-field.sc-check', el('span', label, note && el('small', note)), box); };
    const shake = el('input', { type: 'checkbox', on: { change: e => { st.shake = e.target.checked; app.saveProfile(); } } }); shake.checked = st.shake;
    const reset = el('div.sc-reset');
    const calmReset = () => reset.replaceChildren(el('span', el('b', 'Progress'), el('small', 'Stars, Pages, books, and the evening in progress')), btn('Forget everything', askReset, 'bad'));
    const askReset = () => {
      const no = btn('Keep it all', () => { calmReset(); reset.querySelector('button').focus(); }, '', 'back');
      reset.replaceChildren(el('span', el('b', 'Quite sure?'), el('small', 'This cannot be repeated, or undone. Not even by Mr. Gatsby.')), el('div.sc-row', no, btn('Forget it', () => {
        Object.assign(app.profile, { chapters: {}, pages: 0, perks: [], prologue: false, tutorial: true, save: null });
        app.game = null; app.saveProfile(); app.quitToTitle();
      }, 'bad', 'stamp'))); no.focus();
    };
    calmReset();
    const body = [
      slider('Music', 'music', v => app.audio && app.audio.setMusic(v)), slider('Sound', 'sfx', v => app.audio && app.audio.setSfx(v)),
      el('div.sc-field', el('span', 'Picture'), segmented('Picture quality', [['auto', 'Auto'], ['low', 'Plain'], ['medium', 'Handsome'], ['high', 'Lavish']], st.quality, v => { st.quality = v; app.saveProfile(); app.view && app.view.quality && app.view.quality(v); })),
      el('label.sc-field.sc-check', el('span', 'Shake the picture when something explodes'), shake),
      // only where there is something to shake: a glass one touches, on a machine with a motor in it
      navigator.vibrate && (navigator.maxTouchPoints > 0 || touch()) ? tick('Vibrate', st.haptics !== false, v => { st.haptics = v; if (v) navigator.vibrate(18); }, 'A tremor in the hand when something is built, or lost') : null,
      tick('Save the battery', !!st.battery, v => { st.battery = v; app.applySettings && app.applySettings(); }, 'Plainer light, and fewer pictures a second'),
      tick('Nick’s advice', app.profile.tutorial !== false, v => { app.profile.tutorial = v; app.profile.nick = {}; }, 'Through the first few nights in West Egg'), reset];
    const foot = playing ? [btn('Leave for the title', () => app.quitToTitle(), '', 'back'), app.s.phase === 'night' ? btn('Begin the night again', () => {
      const r = app.do({ type: 'retry' }); if (!r.ok) return;
      app.game.told = app.s.night; close(); app.view.load(app.s); app.audio.mood('day'); app.emit('start'); app.emit('ui');
    }) : null, btn('How to play', help), btn('Resume', closeOver, 'go', 'none')] : [btn('Done', closeOver, 'go', 'none')];
    room('sc-settings', 'Settings', playing ? 'The evening will wait. Your progress is kept.' : null, body, el('div.sc-row', foot), { focus: null });
  }

  // ───────────────────────── How to play ─────────────────────────
  const chip = (icon, label, note) => el('span.sc-chip', ico(icon, 30), el('b', label), note && el('small', note));
  const arrow = () => el('span.sc-arrow', { html: '<svg viewBox="0 0 30 14" aria-hidden="true"><path d="M1 7h24M20 2l6 5-6 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
  const DMG = { physical: 'corks and golf balls', silver: 'silver', moon: 'moonlight', fire: 'fire', electric: 'lightning' };
  const PAGES = {
    evening: ['The evening', () => [
      el('ol.sc-steps', [['By day, build and deal.', 'Nothing moves until you say so. Spend cash on machines and guns, trade on the Exchange, and choose how loud a party to give.'], ['Call for the night.', 'The dead come up the road toward the house. Every one that arrives takes a piece of the Dream. When the Dream is gone, so are you.'],
        ['Keep the guns fed.', 'Pneumatic tubes carry goods by themselves, but only between things that are linked. A gun without its ammunition still fires, at less than half strength.'], ['Mind Mr. Gatsby.', `${touch() ? 'Tap empty lawn' : 'Click empty lawn with the right button'} and he walks there. Guns near him fire faster, and he can see the drowned.`], ['Read the paper.', 'At dawn the Gazette prints the accounts, tomorrow’s moon, and anything newly for sale.']].map(([a, b]) => el('li', el('b', a), ' ', b)))]],
    trade: ['The trade', () => [
      el('div.sc-chain', chip('struct.moondish', 'Moon Dish', 'by a pool: +50%'), arrow(), chip('good.moonlight', 'Moonlight'), arrow(), chip('struct.still', 'Still'), arrow(), chip('good.shine', 'Moonshine'), arrow(), chip('struct.press', 'Press'), arrow(), chip('good.cocktail', 'Gin Rickey')),
      el('div.sc-chain', chip('struct.dredge', 'Dredge', 'on ash heaps'), arrow(), chip('good.ash', 'Ash'), arrow(), chip('struct.foundry', 'Foundry', 'and moonlight'), arrow(), chip('good.silver', 'Silver')),
      el('ul.sc-list', [`Moonlight charges chandeliers. Moonshine feeds projectors and the Yellow Car. Ash packs the mortars. Silver loads the typewriters, and pays for third-level upgrades.`, `Speakeasies sell moonshine and rickeys above the market, and draw heat. Every ${ECON.heatAgents} of heat at dusk sends a Prohibition agent, who padlocks machines near the road.`, `Parties need drinks from the cellar. Louder parties tip better and bring stronger guests.`, `Each sale lowers the price a little. Prices recover, mostly overnight.`].map(t => el('li', t)))]],
    exchange: ['The Exchange', () => [
      el('div.sc-stocks', Object.entries(STOCKS).map(([k, v]) => el('div', ico('stock.' + k, 34), el('b', v.name), el('span', v.blurb)))),
      el('ul.sc-list', ['Each stock follows a family of monster. Kill its shareholders and it falls. Let them in and it rises.', 'So the guest list is a stock tip. Sell short before a good night’s hunting; the price at dusk already allows for some of it.', 'Liberty Bonds pay a coupon every dawn. Buy them early.', 'Mr. Wolfsheim lends freely at twelve per cent. a night. Borrow half again beyond your limit and he sends the boys.'].map(t => el('li', t)))]],
    guests: ['The guest list', () => el('div.sc-guests', ENEMY_KEYS.map(k => { const d = ENEMIES[k], r = Object.entries(d.res || {}).sort((a, b) => b[1] - a[1]), weak = r.filter(x => x[1] > 1.1).slice(0, 2).map(x => DMG[x[0]]), hard = r.filter(x => x[1] < 0.8).map(x => DMG[x[0]]);
      return el('article' + (d.boss ? '.boss' : ''), ico('enemy.' + k, 40), el('div', el('b', d.name), el('p.prose', curl(d.blurb)), el('p', curl(d.tip)), el('small', weak.length ? `Dislikes ${weak.join(' and ')}. ` : '', hard.length ? `Indifferent to ${hard.join(' and ')}.` : ''))); }))],
    hands: ['The controls', () => touch() ? [
      el('dl.sc-touch', [['Pull up a card', 'To build, drag it out of the tray and over the lawn, and let go. After dark it waits for you to press Build.'], ['Or tap it', 'Then tap the lawn, push it about until you are satisfied, and press Build.'], ['Tap the lawn', 'Mr. Gatsby walks there.'], ['Tap a building', 'See to it: improve it, tell it where to aim, or sell it.'], ['Drag', 'Move about.'], ['Pinch', 'Look closer, or stand further off.'], ['Tap twice', 'Look closer at that spot. Twice again to stand back.'], ['Hold', 'Rest a finger on anything in the tray to read what it does.'], ['Tap the paper', 'The cream slip unfolds into tonight’s guest list.'], ['Flick down', 'Send a sheet back where it came from, by its heading.']].map(([k, v]) => [el('dt', k), el('dd', v)])),
      el('p.prose', 'After dark he has four accomplishments. Drag one onto the lawn and let go where it is wanted, or tap it and then tap the lawn. On a phone the tray is put away at dusk; Build brings it back.'),
      el('div.sc-arts', Object.entries(ABILITIES).map(([k, a]) => el('div', ico('abil.' + k, 34), el('span', el('b', a.name), el('small', curl(a.blurb))))))]
      : [el('dl.sc-keys', [['Left click', 'Build, select, or aim. What you are building stays in hand while there is money for another'], ['Right click', 'Put the tool away, or send Gatsby walking'], ['Wheel, drag', 'Zoom, and move about. Hold Shift and drag to turn'], ...Object.values(ABILITIES).map(a => [a.key, a.name]), ['Space', 'Pause'], ['+ and −', 'Faster, slower'], ['N', 'Call for the night'], ['Tab', 'The Exchange'], ['P', 'Tonight’s party'], ['B', 'Turn the tray over'], ['Arrows, Enter', 'Carry what is in hand, and set it down. Empty-handed, the arrows move the view'], [', and .', 'Step through your buildings'], ['U, X', 'Upgrade, sell what is selected'], ['Shift + click', 'Build, and keep hold of it though the money is gone'], ['Esc', 'Put it down, or come here']].map(([k, v]) => [el('dt', el('kbd', k)), el('dd', v)])),
      el('p.prose', 'On a touch screen: drag a card from the tray onto the lawn, or tap one, tap the lawn and press Build. Drag to move, pinch to look closer, and tap the lawn to send Mr. Gatsby.')]],
  };
  function help() {
    const body = el('div.sc-page', { role: 'tabpanel', tabindex: '0' }), tabs = el('div.sc-tabs', { role: 'tablist' });
    const show = k => { for (const b of tabs.children) b.setAttribute('aria-selected', b.dataset.k === k ? 'true' : 'false'); body.replaceChildren(...[].concat(PAGES[k][1]()).flat()); body.scrollTop = 0; };
    for (const k in PAGES) tabs.append(el('button', { role: 'tab', 'data-k': k, on: { click: () => { sound('page'); show(k); } } }, PAGES[k][0]));
    show('evening');
    room('sc-help', 'How to Play', null, [tabs, body], el('div.sc-row', btn('Quite clear', closeOver, 'go', 'none')), { focus: tabs.firstChild });
  }

  /** The evening must go on: if a screen cannot be drawn, say so quietly and move to whatever was to follow. */
  const surely = f => (...a) => { try { return f(...a); } catch (e) { console.error(e); close(); const next = a.find(x => typeof x === 'function'); if (next) next(); } };
  return { title, dialogue: surely(dialogue), chapterCard: surely(chapterCard), gazette: surely(gazette), choice: surely(choice), victory, defeat, library, settings, help, chapters, close, get open() { return !!(layers.base || layers.over); } };
}
