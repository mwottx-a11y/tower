// The Exchange: a counter for goods, a chalkboard for shares, and a desk for favours.
// Paper, slate and brass; every button says what it will do and for how much before it does it.
import { h, ico, set, cls, attr, css, show, disable, off, num, money, signed, trim, pct, clamp, linePath, svgEl, plural, setIcon } from './dom.js';
import { stored, capacity, quote, buyQuote, netWorth, creditLimit, bribeCost, equity, forecast, tips as stockTips, tipLine } from './facts.js';
import { GOODS, GOOD_KEYS, STOCKS, STOCK_KEYS, ECON } from '../../data/goods.js';
import { perk, mod } from '../../sim/state.js';

const CW = 480, CH = 168;            // chart units; the SVG stretches to whatever room there is

export function createExchange(app, tips, onTrade) {
  let tab = 'goods', priceHist = null, sampled = 0, ratioShown = '';
  const act = a => { const r = app.do(a); if (r && r.ok && app.audio && app.audio.ui) app.audio.ui('trade'); return r; };

  // ───────────── the counter ─────────────
  const rows = {};
  const deal = (label, fn) => { const q = h('small.num'), b = h('button.deal', { on: { click: () => { if (!off(b)) fn(); } } }, h('span', label), q); b.q = q; return b; };
  const sellGoods = (g, n) => { const r = act({ type: 'goods', good: g, n }); if (r && r.ok) onTrade(g, -(r.n ?? n)); };
  const goodsRows = GOOD_KEYS.map(g => {
    const price = h('b.num'), arrow = h('span.arr'), have = h('small'), line = svgEl('path', { fill: 'none', stroke: GOODS[g].css, 'stroke-width': 1.8, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round' });
    const spark = svgEl('svg', { viewBox: '0 0 72 26', preserveAspectRatio: 'none', class: 'spark', 'aria-hidden': 'true' }); spark.append(line);
    const s5 = deal('Sell 5', () => sellGoods(g, 5)), s25 = deal('Sell 25', () => sellGoods(g, 25)), all = deal('Sell all', () => sellGoods(g, Math.floor(stored(app.s, g)))), b5 = deal('Buy 5', () => sellGoods(g, -5));
    b5.classList.add('buy');
    const el = h('div.gd', { style: `--g:${GOODS[g].css}`, role: 'group', 'aria-label': GOODS[g].name }, h('span.gi', ico('good.' + g)), h('span.gn', h('b', GOODS[g].name), have), h('span.gp', h('span.line', price, arrow), spark), h('span.gb', s5, s25, all, b5));
    rows[g] = { el, price, arrow, have, line, s5, s25, all, b5 };
    return el;
  });
  const rules = ['shine', 'cocktail'].map(g => {
    const out = h('output.num'), rng = h('input', { type: 'range', min: 0, max: 60, step: 1, 'aria-label': `Keep back ${GOODS[g].name.toLowerCase()}`, on: { input: () => { app.do({ type: 'reserve', good: g, n: +rng.value }); set(out, rng.value); } } });
    const sw = h('button.switch.mini', { role: 'switch', 'aria-checked': 'true', 'aria-label': `Speakeasies may sell ${GOODS[g].name.toLowerCase()}`, on: { click: () => app.do({ type: 'autosell', good: g, on: !app.s.autosell[g] }) } }, h('i.knob'));
    return { g, out, rng, sw, el: h('div.rule', { style: `--g:${GOODS[g].css}` }, ico('good.' + g), h('label', h('span', `Keep back ${GOODS[g].name.toLowerCase()}`), rng), out, sw) };
  });
  const counter = h('section.ex-sec.ex-goods', { 'aria-label': 'Goods' }, h('header', h('h3', 'The counter'), h('p', 'Every sale nudges the price down. It recovers if you leave it alone.')), goodsRows,
    h('div.card.paper.rules', h('header', ico('ui.reserve'), h('h3', 'House rules'), h('span', 'what the bar and the party must leave for your towers')), rules.map(r => r.el)));

  // ───────────── the slate ─────────────
  const syms = {};
  const pickSym = k => { app.ui.sym = k; app.emit('ui'); };
  const symRow = h('div.syms', { role: 'tablist', 'aria-label': 'Securities' }, STOCK_KEYS.map(k => {
    const p = h('b.num'), ch = h('small.num'), held = h('i.held.num');
    const b = h('button.sym', { role: 'tab', style: `--g:${STOCKS[k].css}`, 'aria-selected': 'false', on: { click: () => pickSym(k) } }, ico('stock.' + k), h('span.stack', h('span.line', h('span', k), ch), p), held);
    syms[k] = { b, p, ch, held }; tips.on(b, () => ({ title: STOCKS[k].name, text: STOCKS[k].blurb, foot: 'Falls when its people are seen off. Rises when they get in.' }));
    return b;
  }));
  const svg = svgEl('svg', { viewBox: `0 0 ${CW} ${CH}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  svg.innerHTML = `<g stroke="#ffffff" stroke-opacity=".07" vector-effect="non-scaling-stroke">${[1, 2, 3].map(i => `<path d="M0 ${CH / 4 * i}H${CW}" vector-effect="non-scaling-stroke"/>`).join('')}${[1, 2, 3, 4, 5].map(i => `<path d="M${CW / 6 * i} 0V${CH}" vector-effect="non-scaling-stroke"/>`).join('')}</g>`;
  const mk = a => { const p = svgEl('path', { fill: 'none', 'vector-effect': 'non-scaling-stroke', ...a }); svg.append(p); return p; };
  const area = mk({ stroke: 'none', 'fill-opacity': 0.13 }), openL = mk({ stroke: '#f3dfae', 'stroke-opacity': 0.6, 'stroke-dasharray': '2 6', 'stroke-width': 1.4 }), mineL = mk({ stroke: '#3dffa2', 'stroke-dasharray': '9 5', 'stroke-width': 1.6 });
  const dust = mk({ 'stroke-opacity': 0.28, 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), chalk = mk({ 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const hi = h('span.ax.hi.num'), lo = h('span.ax.lo.num'), openT = h('span.ax.op'), mineT = h('span.ax.me.num'), dot = h('i.dot');
  const chart = h('div.chart', { role: 'img', 'aria-label': 'Price of the share this season' }, svg, hi, lo, openT, mineT, dot);
  const coName = h('b.display'), coBlurb = h('span'), tip = h('p.tipline', h('span')), tipIcon = h('span.ti'); tip.prepend(tipIcon);
  const posT = h('span.pos'), pl = h('b.num.pl');
  const bBuy = deal('Buy 5', () => act({ type: 'trade', sym: cur(), n: 5 })), bShort = deal('Short 5', () => act({ type: 'trade', sym: cur(), n: -5 })), bClose = deal('Close', () => act({ type: 'close', sym: cur() }));
  bBuy.classList.add('buy'); bShort.classList.add('short');
  const teach = h('p.teach');
  const slate = h('section.ex-sec.ex-slate', { 'aria-label': 'Shares' }, symRow, h('div.co', coName, coBlurb), chart, tip, h('div.holding', posT, pl), h('div.tradebar', bBuy, bShort, bClose), teach);
  const cur = () => (STOCKS[app.ui.sym] ? app.ui.sym : STOCK_KEYS[0]);

  // ───────────── the desk ─────────────
  const bondN = h('b.num'), bondT = h('p'), bond1 = deal('Buy one', () => act({ type: 'bond', n: 1 })), bondS = deal('Sell one', () => act({ type: 'bond', n: -1 }));
  const debtN = h('b.num'), debtT = h('p'), debtFill = h('i.fill'), lend = deal('Borrow', () => act({ type: 'borrow', n: 100 })), pay = deal('Repay', () => act({ type: 'repay', n: 100 })), payAll = deal('Repay all', () => act({ type: 'repay', n: Math.ceil(app.s.debt) }));
  const bribeT = h('p'), bribeN = h('b.num'), send = deal('Send it', () => act({ type: 'bribe' }));
  const desk = h('section.ex-sec.ex-desk', { 'aria-label': 'Bonds, credit and favours' },
    h('div.card.paper', h('header', ico('ui.bond'), h('h3', 'Liberty bonds'), bondN), bondT, h('div.tradebar', bond1, bondS)),
    h('div.card.paper', h('header', ico('ui.debt'), h('h3', 'Mr. Wolfsheim’s credit'), debtN), debtT, h('span.bar.debt', debtFill, h('i.tick', { style: `left:${100 / ECON.loanCallAt}%` })), h('div.tradebar', lend, pay, payAll)),
    h('div.card.paper', h('header', ico('ui.bribe'), h('h3', 'Christmas card'), bribeN), bribeT, h('div.tradebar', send)));

  // ───────────── the panel ─────────────
  const worth = h('b.num'), worthL = h('small', 'Net worth');
  const tabBtns = [['goods', 'Goods'], ['shares', 'Shares'], ['desk', 'Favours']].map(([k, t]) => h('button', { role: 'tab', 'data-k': k, 'aria-selected': 'false', on: { click: () => { tab = k; app.emit('ui'); } } }, t));
  const el = h('section.hud-panel.hud-exchange.lacq', { role: 'dialog', 'aria-label': 'The Exchange', hidden: true },
    h('header.ph', h('span.machine', ico('ui.exchange')), h('div', h('h2.display', 'The Exchange'), h('p', 'Buy what you lack, sell what you make, and be short when it counts.')), h('span.worth', worth, worthL), h('button.x', { 'aria-label': 'Close the Exchange', on: { click: () => app.setPanel(null) } }, ico('ui.close'))),
    h('p.waiting', { hidden: true }, ico('ui.warn'), 'There is a caller in the hall. Business can wait until you have seen him.'),
    h('div.ex-tabs', { role: 'tablist' }, tabBtns), h('div.ex-body', counter, slate, desk));

  function drawStock(s) {
    const k = cur(), q = s.stock[k], D = STOCKS[k], H = q.hist.length > 1 ? q.hist.concat(q.p) : [q.open, q.p], avg = q.pos ? Math.abs(q.cost / q.pos) : null;
    const vals = H.slice(-150), all = avg ? vals.concat(avg) : vals, lp = linePath(vals, CW, CH, { pad: 12, lo: Math.min(...all, q.open), hi: Math.max(...all, q.open), minSpan: 0.12 });
    const sig = lp.d.length + '|' + lp.d.slice(-40) + k + avg;
    if (sig !== ratioShown) {
      ratioShown = sig;
      for (const p of [chalk, dust]) { p.setAttribute('d', lp.d); p.setAttribute('stroke', D.css); }
      area.setAttribute('d', lp.area); area.setAttribute('fill', D.css);
      const yo = lp.y(q.open); openL.setAttribute('d', `M0 ${yo.toFixed(1)}H${CW}`); openT.style.top = (yo / CH) * 100 + '%'; set(openT, 'last dusk');
      if (avg) { const ya = lp.y(avg); mineL.setAttribute('d', `M0 ${ya.toFixed(1)}H${CW}`); mineT.style.top = (ya / CH) * 100 + '%'; set(mineT, `${q.pos < 0 ? 'you sold at' : 'you paid'} ${money(avg, 2)}`); } else mineL.setAttribute('d', '');
      show(mineT, !!avg); set(hi, money(lp.hi, 0)); set(lo, money(lp.lo, 0));
      dot.style.top = (lp.y(q.p) / CH) * 100 + '%'; css(dot, '--g', D.css);
    }
    set(coName, D.name); set(coBlurb, D.blurb);
    const t = stockTips(s, forecast(s))[k]; set(tip.lastChild, tipLine(s, k, t)); setIcon(tipIcon, 'stock.' + k); cls(tip, 'down', t.weight >= 14);

    const feeR = perk(s, 'nofee') ? 0 : ECON.fee, lot = q.p * 5;
    if (!q.pos) { set(posT, 'You hold no shares, and owe none.'); set(pl, ''); }
    else {
      const gain = q.pos > 0 ? q.pos * q.p - q.cost : equity(q);
      set(posT, q.pos > 0 ? `You own ${plural(q.pos, 'share')}, worth ${money(q.pos * q.p)}.` : `You are short ${plural(-q.pos, 'share')}. Buying them back costs ${money(-q.pos * q.p)}.`);
      set(pl, signed(gain)); cls(pl, 'up', gain >= 0.5); cls(pl, 'down', gain <= -0.5);
    }
    set(bBuy.firstChild, q.pos < 0 ? `Buy back ${Math.min(5, -q.pos)}` : 'Buy 5'); set(bBuy.q, money((q.pos < 0 ? Math.min(5, -q.pos) * q.p : lot) * (1 + feeR)));
    set(bShort.firstChild, q.pos > 0 ? `Sell ${Math.min(5, q.pos)}` : 'Short 5'); set(bShort.q, q.pos > 0 ? money(Math.min(5, q.pos) * q.p * (1 - feeR)) : `at ${money(q.p, 2)}`);
    set(bClose.q, q.pos ? (q.pos > 0 ? 'sell all' : 'buy back all') : 'nothing open');
    disable(bBuy, q.pos >= ECON.maxPosition || (q.pos >= 0 && s.cash < q.p)); disable(bShort, q.pos <= -ECON.maxPosition); disable(bClose, !q.pos);
    set(teach, q.pos < 0 ? `You sold borrowed shares. Every dollar the price falls is ${money(-q.pos)} to you; every dollar it climbs is ${money(-q.pos)} against. Buy them back to settle.`
      : 'Shorting means selling shares you have only borrowed: if the price falls you buy them back for less and keep the difference, and if it climbs you make it up.');
  }

  return {
    el, anchors: { sell: g => rows[g].s5, short: () => bShort, cover: () => bClose, sym: k => syms[k].b, tab: k => tabBtns.find(b => b.dataset.k === k), get narrow() { return getComputedStyle(tabBtns[0].parentNode).display !== 'none'; }, get tabNow() { return tab; } },
    reset() { priceHist = null; ratioShown = ''; tab = 'goods'; },
    showShares() { tab = 'shares'; },
    /** Prices are remembered whether or not anybody is looking. */
    sample(s) {
      if (!priceHist) priceHist = Object.fromEntries(GOOD_KEYS.map(g => [g, [s.price[g]]]));
      const now = performance.now(); if (now - sampled < 1200 || s.phase !== 'night') return; sampled = now;
      for (const g of GOOD_KEYS) { const a = priceHist[g]; a.push(s.price[g]); if (a.length > 60) a.shift(); }
    },
    mark(s) { if (priceHist) for (const g of GOOD_KEYS) if (priceHist[g][priceHist[g].length - 1] !== s.price[g]) { priceHist[g].push(s.price[g]); if (priceHist[g].length > 60) priceHist[g].shift(); } },
    update(s) {
      const open = app.ui.panel === 'exchange'; show(el, open); if (!open) return;
      attr(el, 'data-tab', tab); tabBtns.forEach(b => attr(b, 'aria-selected', String(b.dataset.k === tab)));
      const waiting = s.phase === 'day' && !!s.event; show(el.children[1], waiting);
      set(worth, money(netWorth(s)));
      for (const g of GOOD_KEYS) {
        const R = rows[g], v = Math.floor(stored(s, g) + 1e-6), p = s.price[g], base = GOODS[g].base * (s.trend[g] || 1), rel = p / base - 1;
        set(R.price, money(p, 2)); set(R.have, plural(v, GOODS[g].unit));
        set(R.arrow, Math.abs(rel) < 0.02 ? 'fair' : rel > 0 ? `${pct(rel)} dear` : `${pct(-rel)} low`); cls(R.arrow, 'up', rel >= 0.02); cls(R.arrow, 'down', rel <= -0.02);
        const H = (priceHist && priceHist[g]) || [p], lp = linePath(H.concat(p), 72, 26, { pad: 2, minSpan: 0.15 }); attr(R.line, 'd', lp.d);
        const q = (b, n, on) => { set(b.q, on ? money(quote(s, g, n), n * p < 30 ? 2 : 0) : '–'); disable(b, !on || waiting); };
        q(R.s5, 5, v >= 5); q(R.s25, 25, v >= 25); q(R.all, v, v >= 1); set(R.all.firstChild, v ? `Sell ${num(v)}` : 'Sell all');
        const cost = buyQuote(s, g, 5), room = capacity(s, g) - v; set(R.b5.q, money(cost, cost < 30 ? 2 : 0)); disable(R.b5, s.cash < cost || room < 1 || waiting);
      }
      for (const k of STOCK_KEYS) {
        const q = s.stock[k], d = q.p / q.open - 1; set(syms[k].p, money(q.p, 2)); set(syms[k].ch, Math.abs(d) < 0.002 ? '0%' : (d > 0 ? '▲ ' : '▼ ') + trim(Math.abs(d) * 100, 1) + '%'); cls(syms[k].ch, 'up', d > 0.002); cls(syms[k].ch, 'down', d < -0.002);
        set(syms[k].held, q.pos ? (q.pos > 0 ? `own ${q.pos}` : `short ${-q.pos}`) : ''); attr(syms[k].b, 'aria-selected', String(k === cur()));
      }
      drawStock(s); if (waiting) for (const b of [bBuy, bShort, bClose]) disable(b, true);

      const coupon = ECON.bondCoupon + perk(s, 'coupon') + mod(s, 'coupon'), left = s.endless ? 99 : s.nights - s.night + 1, day = s.phase === 'day';
      set(bondN, `${s.bonds} of ${ECON.bondMax}`);
      set(bondT, !day ? 'The bond desk keeps bankers’ hours. Buy by day; sell when you like.' : `Pays $${coupon} every dawn, for ever. ${left * coupon + ECON.bondResale > ECON.bondCost ? `Bought now, it brings ${money(left * coupon)} by the last night, and sells back at ${money(ECON.bondResale)}.` : 'Too late in the season to pay for itself.'}`);
      set(bond1.q, money(ECON.bondCost)); set(bondS.q, money(ECON.bondResale)); disable(bond1, !day || s.cash < ECON.bondCost || s.bonds >= ECON.bondMax); disable(bondS, !s.bonds);
      const lim = creditLimit(s), call = lim * ECON.loanCallAt;
      set(debtN, s.debt >= 1 ? `${money(s.debt)} owed` : 'Nothing owed'); css(debtFill, 'width', clamp((s.debt / call) * 100, 0, 100).toFixed(0) + '%'); cls(debtFill, 'over', s.debt > lim);
      set(debtT, s.debt > call ? 'He is sending the boys tonight. Wolves, in good suits.' : `Lends up to ${money(lim)}. Grows by ${pct(ECON.loanRate)} each dawn; past ${money(call)} he sends wolves.`);
      const can = Math.min(100, Math.floor(lim - s.debt)); set(lend.firstChild, can >= 1 ? `Borrow ${money(can)}` : 'Borrow'); set(lend.q, can >= 1 ? 'at once' : 'no more'); disable(lend, can < 1);
      set(pay.firstChild, 'Repay $100'); set(pay.q, s.debt >= 1 ? `leaves ${money(Math.max(0, s.debt - 100))}` : '–'); set(payAll.q, s.debt >= 1 ? money(s.debt) : '–'); disable(pay, s.debt < 1 || s.cash < 1); disable(payAll, s.debt < 1 || s.cash < s.debt);
      const bc = bribeCost(s); set(bribeN, `Heat ${Math.round(s.heat)}`); set(bribeT, s.heat < 1 ? 'The Commissioner has nothing against you, and is sorry to hear it.' : `For the Commissioner, with something in it. Heat falls to ${Math.max(0, Math.round(s.heat - ECON.bribeCut))}${Math.floor(s.heat / ECON.heatAgents) > Math.floor(Math.max(0, s.heat - ECON.bribeCut) / ECON.heatAgents) ? ', and fewer agents call' : ''}.`); set(send.q, money(bc)); disable(send, s.heat < 1 || s.cash < bc);
      for (const r of rules) { const v = s.reserve[r.g] || 0; if (document.activeElement !== r.rng && +r.rng.value !== v) r.rng.value = v; set(r.out, num(v)); css(r.rng, '--v', (clamp(v / 60, 0, 1) * 100).toFixed(0) + '%'); attr(r.sw, 'aria-checked', String(!!s.autosell[r.g])); }
    },
  };
}
