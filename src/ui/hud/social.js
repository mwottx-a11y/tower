// Two pieces of paper: the invitations, and the accounts.
import { h, ico, set, cls, attr, css, show, rebuild, disable, off, num, money, signed, pct, trim, clamp } from './dom.js';
import { stored, netWorth } from './facts.js';
import { PARTIES } from '../../data/goods.js';
import { mod } from '../../sim/state.js';

/** Drinks that could be poured tonight without touching the reserves. Moonshine counts half. */
export const pourable = s => Math.max(0, stored(s, 'cocktail') - (s.reserve.cocktail || 0)) + Math.max(0, stored(s, 'shine') - (s.reserve.shine || 0)) / 2;

export function createParty(app) {
  const have = h('p.have'), cards = PARTIES.map((p, i) => {
    const fill = h('i.fill'), state = h('small.state'), tipsN = h('b.num'), stamp = h('span.stamp', 'Invited');
    const el = h('button.invite.paper', { role: 'radio', 'aria-checked': 'false', on: { click: () => { if (!off(el)) app.do({ type: 'party', level: i }); } } },
      h('span.fan', { 'aria-hidden': 'true' }), h('span.at', i ? 'Mr. Jay Gatsby requests the pleasure' : 'Mr. Jay Gatsby is not at home'), h('b.display', p.name), h('span.blurb.prose', p.blurb),
      i ? h('span.rows', h('span', ico('ui.drink'), h('span', 'Drinks'), h('b.num', p.drinks)), h('span', ico('ui.cash'), h('span', 'Tips at dawn'), tipsN), h('span', ico('ui.star'), h('span', 'Bounties'), h('b.num', '+' + pct(p.bounty))), h('span.risk', ico('stat.targets'), h('span', 'Crowd'), h('b.num', '+' + pct(p.extra))), h('span.risk', ico('stat.hp'), h('span', 'Their health'), h('b.num', '+' + pct(p.hp))))
        : h('span.rows', h('span', ico('ui.check'), h('span', 'No drinks, no tips, and no more of them than usual.'))),
      i ? h('span.cellar', h('span.bar', fill), state) : null, stamp);
    return { el, fill, state, tipsN, p };
  });
  const el = h('section.hud-panel.hud-party.lacq', { role: 'dialog', 'aria-label': 'Throw a party', hidden: true },
    h('header.ph', h('span.machine', ico('ui.party')), h('div', h('h2.display', 'Tonight’s party'), h('p', 'He wasn’t being generous. He was using bait.')), h('button.x', { 'aria-label': 'Close', on: { click: () => app.setPanel(null) } }, ico('ui.close'))),
    h('div.invites', { role: 'radiogroup', 'aria-label': 'How loud' }, cards.map(c => c.el)), have);
  return {
    el, anchors: { card: i => cards[i].el },
    update(s) {
      const open = app.ui.panel === 'party', first = open && el.hidden; show(el, open); if (!open) return;
      if (first) { const row = cards[0].el.parentNode, c = cards[Math.max(1, s.party)].el; row.scrollLeft = c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2; }
      const day = s.phase === 'day', can = pourable(s);
      cards.forEach((c, i) => {
        const f = 1 + 0.12 * (s.night - 1); attr(c.el, 'aria-checked', String(s.party === i)); disable(c.el, !day); if (!i) return;
        set(c.tipsN, money(c.p.tips * f * Math.max(0, 1 + mod(s, 'tips'))));
        const got = day ? can : s.party === i ? s.drinks : can; css(c.fill, 'width', clamp(got / c.p.drinks, 0, 1) * 100 + '%'); cls(c.el, 'short', got < c.p.drinks);
        set(c.state, !day && s.party === i ? `${trim(s.drinks)} of ${c.p.drinks} poured` : got >= c.p.drinks ? 'The cellar can manage it' : `Cellar holds ${trim(Math.floor(got * 2) / 2)} of ${c.p.drinks}; the rest must be made tonight`);
      });
      set(have, day ? 'A gin rickey is one drink; a quart of moonshine passes for half of one. Tips are paid at dawn for what was actually poured. Reserves are never served.' : 'The invitations have gone out. Tomorrow you may think better of it.');
    },
  };
}

export function createLedger(app) {
  const body = h('div.accounts'), past = h('div.past');
  const el = h('section.hud-panel.hud-ledger.paper', { role: 'dialog', 'aria-label': 'The accounts', hidden: true },
    h('header.ph', h('span.machine', ico('ui.ledger')), h('div', h('h2.display', 'The accounts'), h('p', 'Kept by N. Carraway, who reserves all judgements.')), h('button.x', { 'aria-label': 'Close', on: { click: () => app.setPanel(null) } }, ico('ui.close'))), h('div.led', body, past));
  const IN = [['bounty', 'Bounties'], ['speakeasy', 'Speakeasies'], ['sales', 'The counter'], ['tips', 'Party tips'], ['trades', 'Shares, net'], ['bonds', 'Bond coupons'], ['stipend', 'From an aunt'], ['events', 'Callers'], ['refunds', 'Demolition']], OUT = [['built', 'Building'], ['bribes', 'The Commissioner'], ['interest', 'Mr. Wolfsheim'], ['stolen', 'Margin callers']];
  return {
    el,
    update(s) {
      const open = app.ui.panel === 'ledger' || app.ui.panel === 'books'; show(el, open); if (!open) return;
      const l = s.ledger, k = JSON.stringify([IN.concat(OUT).map(([f]) => Math.round(l[f] || 0)), s.night, Math.round(s.debt), l.kills, l.leaks, s.phase]);
      rebuild(body, k, () => {
        const row = (t, v, neg) => (Math.abs(v) < 0.5 ? null : h('div', h('span', t), h('b.num' + (v < 0 !== !!neg ? '.neg' : ''), signed(neg ? -v : v)))), ins = IN.map(([f, t]) => row(t, l[f] || 0)).filter(Boolean), outs = OUT.map(([f, t]) => row(t, l[f] || 0, true)).filter(Boolean);
        const net = IN.reduce((a, [f]) => a + (l[f] || 0), 0) - OUT.reduce((a, [f]) => a + (l[f] || 0), 0);
        return [h('h3', s.phase === 'night' ? `Night ${s.night}, so far` : `Before night ${s.night}`), ins.length + outs.length ? [...ins, ...outs] : h('p.prose', 'Nothing has been written on this page yet.'), h('div.sum', h('span', 'In all'), h('b.num' + (net < 0 ? '.neg' : ''), signed(net))), h('div', h('span', 'Net worth'), h('b.num', money(netWorth(s)))), h('div', h('span', 'Seen off'), h('b.num', num(l.kills))), h('div', h('span', 'Got in'), h('b.num', num(l.leaks)))].flat();
      });
      rebuild(past, s.books.length, () => {
        const B = s.books.slice(-10); if (!B.length) return h('p.prose', 'The first page is always the cleanest.');
        const top = Math.max(...B.map(b => b.worth), 1);
        return [h('h3', 'Nights past'), h('ol.bars', B.map(b => h('li', { title: `Night ${b.night}: worth ${money(b.worth)}, ${b.kills} seen off, ${b.leaks} got in` }, h('b.num', money(b.worth)), h('i', { style: `height:${Math.max(4, (b.worth / top) * 100)}%` }), h('span.num', b.night)))), h('p.cap', 'What you were worth each dawn')];
      });
    },
  };
}
