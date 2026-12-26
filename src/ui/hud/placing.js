// While something is in hand: what it is, whether it may go here, and if not, why not. Also the only way to
// change one's mind on a touch screen, which has no right button and no Escape.
import { h, ico, set, cls, show, setIcon, money } from './dom.js';
import { costOf, safe, roadSeen } from './facts.js';
import { canBuild } from '../../sim/build.js';
import { STRUCTS } from '../../data/structures.js';
import { ABILITIES } from '../../data/abilities.js';

export const TOUCH = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

export function createPlacing(app, cursor) {
  const mark = h('span.mk'), head = h('b'), text = h('span.t');
  const el = h('div.hud-placing.lacq', { role: 'status', hidden: true }, mark, h('div', head, text), h('button.x', { 'aria-label': 'Put it back', on: { click: () => app.setTool(null) } }, ico('ui.close')));
  let fresh = null;                       // what has just been built, so that success is not reported as an obstruction
  app.on('event', e => { if (e.e === 'built') { const q = app.s && app.s.structs.find(x => x.id === e.id); fresh = q ? { id: q.id, x: q.cx, y: q.cy } : null; } });
  app.on('ui', () => { if (!app.ui.tool) fresh = null; });
  return {
    el,
    update(s) {
      const t = app.ui.tool; show(el, !!t); if (!t) return;
      let tone = '', say; const keys = cursor && cursor.live;
      if (t.build) {
        const d = STRUCTS[t.build], o = (d.size - 1) / 2, at = app.ui.hover;
        setIcon(mark, 'struct.' + t.build); set(head, `${d.name}, ${money(costOf(s, t.build).cash)}`);
        const can = at && app.game ? safe('canBuild', () => canBuild(s, app.game.map, t.build, Math.round(at.x - o), Math.round(at.y - o)), null) : null;
        const own = at && fresh && Math.round(at.x - o) + o === fresh.x && Math.round(at.y - o) + o === fresh.y && s.structs.some(q => q.id === fresh.id);
        const wants = d.kind === 'industry' || d.lv[0].ammo, cut = can && can.link === null, click = TOUCH ? 'Tap again to build.' : keys ? 'Enter builds it.' : 'Click to build.';
        if (own) { say = s.cash >= costOf(s, t.build).cash ? `Built. ${TOUCH ? 'Tap' : 'Choose'} another spot, or put it away.` : 'Built, and that is the last of the money.'; tone = 'good'; }
        else if (can && !can.ok) { say = can.why; tone = 'bad'; }
        else if (cut && wants) { say = 'The tubes will not reach here. A Junction nearer the house would mend that.'; tone = 'warn'; }
        else if (can) {
          // A gun is only as good as the road it can see, so say how much that is before the money is spent.
          const seen = d.kind === 'tower' && t.build !== 'garage' ? Math.round(roadSeen(app.game.map, Math.round(at.x - o) + o, Math.round(at.y - o) + o, d.lv[0].range, d.lv[0].min)) : null;
          if (seen === 0) { say = 'It can see no road from here.'; tone = 'warn'; }
          else { say = (seen !== null ? `Sees ${seen} ${seen === 1 ? 'tile' : 'tiles'} of road. ` : wants ? 'The tubes will reach. ' : '') + click; tone = 'good'; }
        }
        else say = d.on === 'ash' ? 'Choose an ash heap.' : t.build === 'garage' ? 'Choose a place beside the road.' : TOUCH ? 'Tap the lawn to try a spot.' : 'Choose a place on the lawn. Right-click to think better of it.';
      } else {
        const A = ABILITIES[t.ability]; setIcon(mark, 'abil.' + t.ability); set(head, A.name); say = TOUCH ? 'Tap where they are thickest.' : keys ? 'Arrows to move it, Enter to let go.' : 'Choose where. Right-click to think better of it.'; tone = 'good';
      }
      set(text, say); cls(el, 'bad', tone === 'bad'); cls(el, 'warn', tone === 'warn'); cls(el, 'good', tone === 'good');
    },
  };
}
