// The plate that opens when a structure is selected. Rebuilt only when the structure itself changes shape
// (another id, level or branch, or the day turning to night); figures are patched in place.
import { h, ico, set, cls, attr, css, show, disable, off, sure, num, money, trim, pct, clamp, cap, plural, svgEl } from './dom.js';
import { arrivals, towerStats, towerFigures, towerNotes, ammoLife, makeRates, industryStatus, stored, sellValue, barPrice, priced, affordable, structName, statRow, TYPE_NAME } from './facts.js';
import { thumb, recipe } from './tray.js';
import { STRUCTS } from '../../data/structures.js';
import { GOODS } from '../../data/goods.js';
import { getMap } from '../../sim/map.js';

const MODES = [['first', 'First', 'Whoever is nearest the house'], ['last', 'Last', 'Whoever has most road to go'], ['strong', 'Strongest', 'Most health; chaperones before anyone'], ['near', 'Nearest', 'Whoever is closest to the tower']];
const priceTag = c => h('span.cost', h('b.num', money(c.cash)), c.silver ? [ico('good.silver'), h('b.num', c.silver)] : null);

export function createInspector(app, tips) {
  const el = h('aside.hud-insp.lacq', { 'aria-label': 'Selected structure', hidden: true });
  let key = '', live = null;
  /** On small screens the plate is a sheet from below. If it has covered the thing it describes, nudge the view up. */
  function uncover(st) {
    const v = app.view; if (!v || !v.project || !v.cam || !v.cam.pan) return;
    const box = el.getBoundingClientRect(), p = v.project(st.cx, st.cy, 0.5); if (box.width < innerWidth * 0.8 || !p || p.behind) return;
    const over = p.y - (box.top - 70); if (over > 0) v.cam.pan(0, -over);
  }
  const find = s => (app.ui.sel === null || app.ui.sel === undefined ? null : s.structs.find(q => q.id === app.ui.sel) || null);

  const head = (st, d) => {
    const pips = h('span.pips', { role: 'img', 'aria-label': `Level ${st.lvl} of 3` }, [1, 2, 3].map(i => h('i' + (i <= st.lvl ? '.on' : ''))));
    return h('div.insp-h', thumb(st.key, st.lvl >= 3 ? st.branch : null), h('div', h('h2.display', structName(st)), h('div.sub', pips, h('span', d.tag))), h('button.x', { 'aria-label': 'Close', on: { click: () => app.select(null) } }, ico('ui.close')));
  };
  const fig = f => { const v = h('b.num', f.text), n = h('span.fig', ico(f.icon), v, h('small', f.label)); n.v = v; return n; };

  /** Before → after rows between two sets of figures. */
  function compare(now, next) {
    const rows = [];
    for (const f of next) {
      const was = now.find(x => x.k === f.k);
      if (was && was.text === f.text) continue;
      const better = !was || (f.up ? f.v > was.v : f.v < was.v);
      rows.push(h('div.cmp' + (better ? '' : '.worse'), { title: f.label }, ico(f.icon), h('span', f.label), was ? h('s.num', was.text.replace(/ tiles$/, '')) : null, was ? ico('ui.arrow') : null, h('b.num', f.text.replace(/ tiles$/, ''))));
    }
    return rows;
  }
  function buyBtn(st, cost, label, act, branch) {
    const b = h('button.go.up', { on: { click: () => { if (off(b)) { app.emit('event', { e: 'toast', text: short(app.s, cost), tone: 'bad' }); return; } const r = app.do({ type: 'upgrade', id: st.id, branch }); if (r && r.ok && app.audio) app.audio.ui && app.audio.ui('upgrade'); } } }, h('span', label), priceTag(cost));
    b.patch = s => disable(b, !affordable(s, cost));
    return b;
  }
  const short = (s, c) => (s.cash < c.cash ? `You are ${money(Math.ceil(c.cash - s.cash))} short, old sport.` : `That wants ${c.silver} silver, and there ${stored(s, 'silver') === 1 ? 'is' : 'are'} ${num(stored(s, 'silver'))} in the house.`);

  // ───────────── towers ─────────────
  function tower(s, st) {
    const d = STRUCTS[st.key], row = statRow(st), stats = towerStats(s, st), P = [];
    const dps = h('b.num'), figs = {}, buffs = h('div.chips');
    const grid = h('div.fig-grid');
    if (stats.dps || row.dmg) { const n = h('span.fig.big', ico('stat.dps'), dps, h('small', 'damage a second')); grid.append(n); tips.on(n, () => { const q = towerStats(app.s, find(app.s) || st); return { title: 'An honest estimate', text: 'What one ordinary guest feels while in range, before armour and personal preferences.', rows: [['One guest', trim(q.dps, 0)], q.dpsAll > q.dps * 1.05 && ['A crowd of six', trim(q.dpsAll, 0)], q.peak && ['At full brightness', trim(q.peak, 0)], ['Strikes with', cap(TYPE_NAME[row.type])]].filter(Boolean) }; }); }
    for (const f of towerFigures(stats, row)) grid.append(figs[f.k] = fig(f));
    P.push(s2 => {
      const q = towerStats(s2, st2(s2)), F = towerFigures(q, row); set(dps, trim(q.dps || 0, 0));
      for (const f of F) if (figs[f.k]) { set(figs[f.k].v, f.text); }
      const t = st2(s2), c = [];
      if (q.noRoad) c.push(['bad', 'ui.warn', 'No road within three tiles']);
      if (t.silence > 0) c.push(['bad', 'type.jazz', `Asleep, ${Math.ceil(t.silence)}s`]);
      if (t.dry) c.push(['bad', 'status.dry', `Out of ${GOODS[row.ammo.good].name.toLowerCase()}: ${pct(row.dry)} damage`]);
      if (t.servT > 0) c.push(['good', 'status.drink', 'Refreshed: +35% rate']);
      else if (q.heat > 0) c.push(['bad', 'ui.heat', `Heatwave: ${pct(q.heat)} slower`]);
      if (q.band > 0) c.push(['good', 'type.jazz', `House Band: +${pct(q.band)}`]);
      if (q.aura > 0) c.push(['good', 'ui.star', `Gatsby is near: +${pct(q.aura)}`]);
      if (q.warm > 0) c.push(['good', 'struct.junction', `Warm tubes: +${pct(q.warm)}`]);
      const k = c.map(x => x[2]).join('|'); if (buffs._k !== k) { buffs._k = k; buffs.replaceChildren(...c.map(([tone, i, w]) => h('span.chip.' + tone, ico(i), w))); show(buffs, c.length); }
    });
    const st2 = q => find(q) || st;

    // ammunition
    let ammo = null;
    if (row.ammo) {
      const g = GOODS[row.ammo.good], fill = h('i.fill'), txt = h('span.t'), pipsN = 8;
      ammo = h('div.ammo', { style: `--g:${g.css}` }, ico('good.' + row.ammo.good), h('span.bar.seg', fill), txt);
      tips.on(ammo, () => ({ title: g.name, text: 'Capsules arrive by themselves when the tower is joined to the tubes and there is some in storage.', rows: [['Each ' + g.unit + ' lasts', trim(ammoLife(row, stats), 1) + 's of firing'], ['In storage', num(stored(app.s, row.ammo.good))], ['Without it', pct(row.dry) + ' damage']] }));
      P.push(s2 => {
        const t = st2(s2), have = t.stock[row.ammo.good] || 0, coming = t.inc[row.ammo.good] || 0, inHouse = stored(s2, row.ammo.good);
        css(fill, 'width', clamp((have / pipsN) * 100, 0, 100).toFixed(0) + '%'); cls(ammo, 'empty', have < 1);
        set(txt, t.comp !== 0 && have < 1 ? 'Out of reach of the tubes. Build a Junction nearer.' : have < 1 && !coming ? (inHouse < 1 ? `None in the house. The Exchange sells it.` : s2.phase === 'day' ? 'Arrives at dusk.' : 'On its way.') : `${num(have)} in hand${coming ? `, ${num(coming)} coming` : ''}`);
      });
    }
    // orders
    let modes = null;
    if (row.atk !== 'aura' && row.atk !== 'car') {
      const b = MODES.map(([m, label, why]) => h('button', { role: 'radio', 'aria-checked': 'false', title: why, on: { click: () => app.do({ type: 'mode', id: st.id, mode: m }) } }, label));
      modes = h('div.row', h('span.lab', 'Aim at'), h('div.seg-ctl', { role: 'radiogroup', 'aria-label': 'Aim at' }, b));
      P.push(s2 => { const m = st2(s2).mode || 'first'; b.forEach((x, i) => attr(x, 'aria-checked', String(MODES[i][0] === m))); });
    }
    // open bar
    let serve = null;
    // Not offered until there is, or could be, something to pour.
    const pressed = arrivals(s.chapter).press;
    if (row.atk !== 'gaze' && (st.serve || (pressed !== undefined && pressed <= s.night) || stored(s, 'cocktail') >= 1)) {
      const sw = h('button.switch', { role: 'switch', 'aria-checked': 'false', on: { click: () => app.do({ type: 'serve', id: st.id }) } }, ico('good.cocktail'), h('span.t', h('b', 'Open bar'), h('small', 'Fires 35% faster on gin rickeys')), h('i.knob'));
      serve = sw; P.push(s2 => { const t = st2(s2); attr(sw, 'aria-checked', String(!!t.serve)); });
    }
    const kills = h('b.num'), dmg = h('b.num');
    P.push(s2 => { const t = st2(s2); set(kills, num(t.kills || 0)); set(dmg, num(t.dmg || 0)); });
    const tally = h('div.tally', h('span', ico('stat.kills'), kills, 'seen off'), h('span', ico('stat.dmg'), dmg, 'damage'));
    const notes = towerNotes(row);

    // the next step up
    let up = null;
    const cur = towerFigures(towerStats(s, { ...st, dry: false, servT: 0 }), row);
    const future = (lvl, branch) => { const q = { ...st, lvl, branch, dry: false, servT: 0 }, r = statRow(q), v = towerStats(s, q); return { r, v, F: towerFigures(v, r) }; };
    const now = towerStats(s, { ...st, dry: false, servT: 0 });
    const dpsRow = v => (v.dps && now.dps && Math.round(v.dps) !== Math.round(now.dps) ? h('div.cmp.lead', { title: 'Damage a second' }, ico('stat.dps'), h('span', 'Damage a second'), h('s.num', trim(now.dps, 0)), ico('ui.arrow'), h('b.num', trim(v.dps, 0))) : null);
    if (st.lvl === 1) {
      const n = future(2, null), cost = priced(s, d.lv[1].cost), b = buyBtn(st, cost, 'Improve'); P.push(b.patch);
      up = h('div.next', h('div.cmps', dpsRow(n.v), compare(cur, n.F)), b);
    } else if (st.lvl === 2 && d.branch) {
      up = h('div.next', h('div.fork', h('span', 'Two rival schools of thought')), h('div.branches', ['a', 'b'].map(br => {
        const B = d.branch[br], n = future(3, br), cost = priced(s, B.cost), b = buyBtn(st, cost, 'Choose', null, br); P.push(b.patch);
        return h('div.branch', h('h3.display', B.name), h('p', B.blurb), h('div.cmps', dpsRow(n.v), compare(cur, n.F.filter(f => !n.v.dps || !['dmg', 'rate', 'ramp'].includes(f.k))).slice(0, 4)), towerNotes(B).filter(x => !notes.includes(x)).slice(0, 2).map(x => h('p.note', x)), b);
      })));
    }
    return { P, tally, kids: [grid, buffs, ammo, notes.length && st.lvl === 3 ? h('p.note', notes.join(' ')) : null, modes, serve, up] };
  }

  // ───────────── industry ─────────────
  function industry(s, st) {
    const d = STRUCTS[st.key], row = d.lv[st.lvl - 1], P = [], st2 = q => find(q) || st;
    const map = getMap(s.chapter), pool = st.key === 'moondish' && map.tiles[st.y][st.x] === 'pool';
    const kids = [];
    // what it is doing, in words
    const lamp = h('i.lamp'), hd = h('b'), tx = h('span'), status = h('div.status', { role: 'status' }, lamp, h('div', hd, tx));
    kids.push(status);
    P.push(s2 => { const q = industryStatus(s2, st2(s2)); attr(status, 'data-state', q.state); set(hd, q.head); set(tx, q.text); });
    // rates, and the batch in hand
    const rates = makeRates(s, st.key, st.lvl, pool);
    if (rates) {
      const fill = h('i.fill'), bar = h('span.bar.batch', { role: 'img', 'aria-label': 'Batch progress' }, fill), holds = h('div.holds'), slots = {};
      for (const g of [...Object.keys(row.make.in), ...Object.keys(row.make.out)]) { const n = h('b.num'); slots[g] = n; holds.append(h('span', { style: `--g:${GOODS[g].css}` }, ico('good.' + g), n, h('small', g in row.make.in ? 'waiting' : 'ready'))); }
      kids.push(recipe(rates), bar, holds, pool ? h('p.note', 'Beside a reflecting pool: half again as much moonlight.') : null);
      P.push(s2 => { const t = st2(s2); for (const g in slots) set(slots[g], num(Math.floor((t.stock[g] || 0) + 1e-6))); });
      P.fast = s2 => { css(fill, 'transform', `scaleX(${clamp(st2(s2).prog || 0, 0, 1).toFixed(3)})`); };
    }
    if (row.sell) {
      const a = h('b.num'), b = h('b.num');
      kids.push(h('div.holds', h('span', ico('good.shine'), a, h('small', 'a quart')), h('span', ico('good.cocktail'), b, h('small', 'a glass')), h('span', ico('ui.heat'), h('b.num', '+' + trim(row.heat, 2)), h('small', 'a sale'))));
      P.push(s2 => { const t = st2(s2); set(a, money(barPrice(s2, t, 'shine'), 2)); set(b, money(barPrice(s2, t, 'cocktail'), 2)); });
    }
    // the butler's thumb
    if (row.thumb) {
      const R = 54, ring = svgEl('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true' }); ring.innerHTML = `<circle cx="60" cy="60" r="${R}" fill="none" stroke="#3b1520" stroke-width="7"/><circle class="arc" cx="60" cy="60" r="${R}" fill="none" stroke="#ffb46b" stroke-width="7" stroke-dasharray="${(2 * Math.PI * R).toFixed(1)}" transform="rotate(-90 60 60)"/>`;
      const arc = ring.querySelector('.arc'), count = h('small');
      const btn = h('button.thumb-btn', { 'aria-label': 'Press the button', on: {
        pointerdown: e => { if (e.button) return; press(); }, keydown: e => { if (e.key === 'Enter' && !e.repeat) { e.preventDefault(); press(); } } } }, ring, h('span.cap', h('span', 'PRESS')));
      const press = () => {
        const t = find(app.s); if (!t) return;
        const r = app.game ? app.game.act({ type: 'thumb', id: t.id }) : { ok: false };
        btn.classList.remove('hit', 'miss'); void btn.offsetWidth; btn.classList.add(r && r.ok ? 'hit' : 'miss');
        if (r && r.ok && r.n !== 0) { const pop = h('i.pop', r.n > 0.4 ? 'Good' : r.n > 0.15 ? 'Fair' : 'Sore'); pop.style.left = 30 + Math.random() * 40 + '%'; btn.append(pop); setTimeout(() => pop.remove(), 700); }
        else if (r && !r.ok && r.why) say(r.why);
      };
      let sayT = 0; const line = h('span.say'), say = t => { set(line, t); sayT = performance.now() + 1800; };
      kids.push(h('div.thumb-row', btn, h('div', h('b', 'A butler’s thumb'), h('p', 'Hurries this batch along. Nothing prevents you doing it two hundred times.'), count, line)));
      P.push(s2 => { set(count, s2.stats.thumb ? `Pressed ${plural(s2.stats.thumb, 'time')}.` : ''); if (sayT && performance.now() > sayT) { sayT = 0; set(line, ''); } const t = st2(s2); cls(btn, 'idle', s2.phase !== 'night' || !t.busy); });
      const len = 2 * Math.PI * R, was = P.fast; P.fast = s2 => { was && was(s2); css(arc, 'stroke-dashoffset', (len * (1 - clamp(st2(s2).prog || 0, 0, 1))).toFixed(1)); };
    }
    // on and off
    if (row.make || row.sell) {
      const sw = h('button.switch', { role: 'switch', 'aria-checked': 'true', on: { click: () => app.do({ type: 'toggle', id: st.id }) } }, ico('ui.power'), h('span.t', h('b', 'In operation'), h('small', row.sell ? 'Shut it to let the law lose interest' : 'Shut it to save its ingredients')), h('i.knob'));
      kids.push(sw); P.push(s2 => attr(sw, 'aria-checked', String(st2(s2).on !== false)));
    }
    // the next step up
    if (st.lvl < 3) {
      const nx = d.lv[st.lvl], cost = priced(s, nx.cost), b = buyBtn(st, cost, 'Improve'); P.push(b.patch);
      const rows = [], line = (i, label, a, z) => { if (a !== z) rows.push(h('div.cmp', ico(i), h('span', label), a === null ? null : h('s.num', a), a === null ? null : ico('ui.arrow'), h('b.num', z))); };
      if (rates) { const n = makeRates(s, st.key, st.lvl + 1, pool); for (const g in n.out) line('good.' + g, 'Makes a minute', trim(rates.out[g]), trim(n.out[g])); for (const g in n.in) line('good.' + g, 'Drinks a minute', trim(rates.in[g]), trim(n.in[g])); }
      if (nx.sell) { line('stat.rate', 'Seconds a sale', trim(row.sell.time, 2), trim(nx.sell.time, 2)); line('ui.cash', 'Above market', pct(row.sell.premium - 1), pct(nx.sell.premium - 1)); line('ui.heat', 'Heat a sale', trim(row.heat, 2), trim(nx.heat, 2)); }
      if (nx.store) line('stat.store', 'Extra room', num(row.store), num(nx.store));
      if (nx.link || d.key === 'junction') line('ui.route', 'Tubes reach', trim(row.link || d.link), trim(nx.link || d.link));
      if (nx.warm) line('stat.rate', 'Towers fed from here fire', null, '+' + pct(nx.warm));
      kids.push(h('div.next', h('div.cmps', rows), b));
    }
    return { P, kids };
  }

  return {
    el, find, anchors: { upgrade: () => el.querySelector('.up'), press: () => el.querySelector('.thumb-btn'), serve: () => el.querySelector('.switch') },
    update(s) {
      const st = find(s), on = !!st && st.kind !== 'hq';
      show(el, on); if (!on) { key = ''; live = null; return; }
      const k = [st.id, st.key, st.lvl, st.branch, s.phase, s.moon, s.mods.length, s.night].join('/');
      if (k !== key) {
        key = k; const d = STRUCTS[st.key], { P, kids, tally } = d.kind === 'tower' ? tower(s, st) : industry(s, st);
        const sellN = h('span.num'), sell = h('button.sell', { on: { click: () => { const v = sellValue(app.s, st.id).cash; if (v >= st.spent.cash || sure(app, sell, `Tap again: ${money(st.spent.cash)} spent, ${money(v)} back`)) app.do({ type: 'sell', id: st.id }); } } }, ico('ui.sell'), h('span', 'Sell, ', sellN));
        P.push(s2 => { const v = sellValue(s2, st.id); set(sellN, money(v.cash) + (v.silver ? ` and ${v.silver} silver` : '')); }); live = P;
        const top = el.scrollTop, same = el.dataset.id === String(st.id); el.dataset.id = st.id;
        el.replaceChildren(head(st, d), h('div.insp-b', kids.filter(Boolean)), h('div.insp-f', tally, sell));
        el.scrollTop = same ? top : 0;
        if (!same) uncover(st);
      }
      for (const f of live) f(s);
    },
    frame(dt, s) { if (live && live.fast && !el.hidden) live.fast(s); },
  };
}
