// While something is in hand: what it is, whether it may go here, and if not, why not. Also the only way to
// change one's mind on a touch screen, which has no right button and no Escape.
import { h, ico, set, cls, show, setIcon, money } from './dom.js';
import { costOf, safe } from './facts.js';
import { canBuild } from '../../sim/build.js';
import { STRUCTS } from '../../data/structures.js';
import { ABILITIES } from '../../data/abilities.js';

const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

export function createPlacing(app) {
  const mark = h('span.mk'), head = h('b'), text = h('span.t');
  const el = h('div.hud-placing.lacq', { role: 'status', hidden: true }, mark, h('div', head, text), h('button.x', { 'aria-label': 'Put it back', on: { click: () => app.setTool(null) } }, ico('ui.close')));
  return {
    el,
    update(s) {
      const t = app.ui.tool; show(el, !!t); if (!t) return;
      let tone = '', say;
      if (t.build) {
        const d = STRUCTS[t.build], o = (d.size - 1) / 2, at = app.ui.hover;
        setIcon(mark, 'struct.' + t.build); set(head, `${d.name}, ${money(costOf(s, t.build).cash)}`);
        const can = at && app.game ? safe('canBuild', () => canBuild(s, app.game.map, t.build, Math.round(at.x - o), Math.round(at.y - o)), null) : null;
        if (can && !can.ok) { say = can.why; tone = 'bad'; }
        else if (can && can.link === null && (d.kind === 'industry' || d.lv[0].ammo)) { say = 'The tubes will not reach here. A Junction nearer the house would mend that.'; tone = 'warn'; }
        else if (can) { say = TOUCH ? 'Tap the same spot again to build.' : can.link === null || can.link === undefined ? 'Click to build. Hold Shift to go on building.' : 'The tubes will reach. Click to build.'; tone = 'good'; }
        else say = d.on === 'ash' ? 'Choose an ash heap.' : t.build === 'garage' ? 'Choose a place beside the road.' : TOUCH ? 'Tap the lawn to try a spot.' : 'Choose a place on the lawn. Right-click to think better of it.';
      } else {
        const A = ABILITIES[t.ability]; setIcon(mark, 'abil.' + t.ability); set(head, A.name); say = TOUCH ? 'Tap where they are thickest.' : 'Choose where. Right-click to think better of it.'; tone = 'good';
      }
      set(text, say); cls(el, 'bad', tone === 'bad'); cls(el, 'warn', tone === 'warn'); cls(el, 'good', tone === 'good');
    },
  };
}
