# Old Money Never Dies — build contract

*The Great Gatsby, with vampires.* An industrial, economic tower defense in the browser. Plain ES modules, no build step, Three.js r180 vendored
(`three` and `three/addons/` resolve through the import map in `index.html`). Everything works offline; no network requests, ever.

**Read first:** `src/data/*.js`, `src/sim/state.js`, `src/sim/map.js`, `src/render/kit.js`. Those files are fixed: they are the shared vocabulary.
If a number or field there blocks you, work around it and say so in your report; do not edit files you do not own.

## 0. The conceit and the tone

It is the summer of 1922. *Old Money* are vampires, quite literally, and East Egg is where they sleep. Moonlight kills them, so Congress, which they own,
has banned **moonshine**: distilled moonlight. Jay Gatsby is not merely a bootlegger. He is the best vampire hunter on Long Island, and the parties are bait.
Nick Carraway narrates and sells bonds. Jordan Baker is a sniper with a golf bag. Meyer Wolfsheim is a werewolf. Owl-Eyes keeps the grimoires. George Wilson
runs a silver foundry. Klipspringer haunts the piano. Dr. Eckleburg sees everything. Daisy has been undercover in East Egg for five years, and the green light
is hers. ("A beautiful little fool" was the cover story.)

Voice: Fitzgerald's cadence, played absolutely straight, with one absurd fact per sentence. Dry, elegant, brief. Never wacky, no exclamation marks except in
the mouths of party guests, no memes, no puns that announce themselves, no em-dash pile-ups. Period spelling and period manners. Don't invent "quotes" and attribute them to the novel.

## 1. Look

A lacquered Art Deco tin-toy diorama under moonlight: the palette of the 1925 dust jacket. Deep cobalt night, ivory and champagne-brass trim, coral and
lavender party light, and one accent that always means *you, hope, go*: the **green light** `#3dffa2`. Moonshine is opal `#8ff0e0`. Moonlight is `#bfd9ff`.
Type: **Limelight** (display, sparingly), **Jost** (all UI and numerals), **Goudy Bookletter 1911** (Nick's prose, newspaper). CSS tokens are in `css/base.css`.
Deco vocabulary: stepped ziggurats, sunburst fans, fluting, chevrons, thin double rules, scallops. Rounded or chamfered, never flat grey boxes. No emoji anywhere; icons are inline SVG.

## 2. Coordinates and time

Tile units. Tile (x, y) has its centre at world `(x, 0, y)`; y in the sim is z in the scene. Map 28 × 18. Structures of size n at tile (x,y) have centre `cx = x+(n-1)/2`, `cy` likewise.
Sim runs at fixed `DT = 1/30`. Day (`phase:'day'`) is untimed planning: nothing is produced, nothing moves, except the hero may walk and capsules already in flight may land.
Night runs until all spawns are out and all enemies are gone. Production, tubes, markets and combat run only at night (moonlight exists only at night).

## 3. State (plain JSON; see `createState`)

```
struct  { id, key, kind:'tower'|'industry'|'hq', x, y, size, cx, cy, lvl:1..3, branch:null|'a'|'b', spent:{cash,silver}, night:<night built>,
          stock:{good:n}, inc:{good:n in flight to it}, resv:{good:n promised to an outgoing capsule not yet left — normally {}},
          parent:id|null, comp:<root id of its network>, depth, out:<cooldown until next capsule may leave>,
          lock:<seconds of padlock left>, on:true (player toggle),
          // industry
          prog:0..1 (batch progress), busy:bool, idle:'input'|'full'|'lock'|'off'|null  (why it is not working)
          // towers
          cd, target:id|null, ang:<radians, atan2(dx,dy) heading in x,y tile space>, mode:'first'|'last'|'strong'|'near', dry:bool, serve:bool (open bar), servT:<secs of drink left>,
          ramp:0..1 (beams), silence:<secs>, shots:<count>, ammo:<fraction of current unit left>, kills, dmg, buff:<rate bonus from auras this tick, for UI> }
enemy   { id, key, path, d (distance along path; for flyers along the straight line), x, y, px, py (position last tick, for interpolation), dir (radians, same convention as ang),
          hp, max, spd (base), fly, boss, bounty, slow, slowT, stunT, danceT, charmT, weep, weepT, mark, markT, revealT, burn, burnT, hasteT, chargeT, chargeCd,
          cd (generic ability timer), lockT (agent casting), took (drained cash), phase (boss), invT, shed (split counter), born:<s.t>, dance:0..1 }
shot    { id, kind:<tower key or 'hero'>, branch, atk:'bolt'|'lob', x, y, z, px, py, pz, tx, ty, tid:<target id|null>, from:<struct id>, t, dur (lobs), ...payload }
zone    { id, kind:'shirts'|'light'|'fire'|'smile', x, y, r, t (left), max, dps... }
car     { id, from, path, d, end, spd, x, y, px, py, dir, dmg, hit:[enemy ids], branch }        // runs path backwards: from the garage toward the spawn
capsule { id, good, n, route:[struct ids], leg, k:0..1 along the leg, x, y, px, py, to:<struct id>, use:'ammo'|'input'|'store'|'serve' }
```
Never store functions, NaN, Infinity or references. All randomness via `rnd(s)`.

## 4. Sim modules

### `src/sim/combat.js` (owner: combat)
- `beginNight(s, map, out)` parse tonight's guests into `s.spawns` (chapter nights, or `endlessNight` past the end when `s.endless`), add party extras (`PARTIES[s.party].extra` × count of crashers and flappers, spread through the night), agents from heat
  (`floor(heat / ECON.heatAgents)`), `s.collection` wolves; reset per-night combat fields; ability `uses` to 0.
- `stepCombat(s, map, dt, out)` spawning, statuses, movement, enemy abilities, towers, shots, zones, cars, hero, deaths, leaks. Removes dead things.
- `nightOver(s)` true when everything has spawned and no enemies remain.
- `useAbility(s, map, key, x, y, out)` → `{ok, why}` for smile / shirts / light. (`repeat` is handled by game.js.)
- `towerStats(s, st)` → fully resolved stats for a tower now: level/branch row + perks + mods + junction warmth + House Band buff + hero aura + drink + heatwave + dry. Includes `dps` (honest estimate for UI) and `row`.
- `enemyHp(s, key, night)` → max hp. `= base.hp * DIFFICULTY.hp * chapter.hp0 * (1 + grow*(night-1)) * (1 + party hp) * (1+mod(s,'ehp'))`; wolves also scale with moonrage × fullness; bosses do not scale with party. Endless past the written nights: use the chapter's hp0/grow, compounding 6% more per night.
- `forecast(s, night=s.night)` → `[{key, n, first:<t>, paths:[..], hp}]` in order of appearance, including extras, agents and collection, for the UI and the stock tip.
- `fullness(moon)` 0 at new, 1 at full.

Rules: damage = dmg × res[type] × (1 − armor×(1−pierce)) for physical/fire/silver (moon and electric ignore armour) × (1 + mark) × (1 + weep) × ward cut. Statuses take the strongest, not the sum. Total slow caps at 0.75; bosses take 40% of slow, dance and stun durations and
cannot be charmed (smile slows them 40% instead). Dancing enemies stop and turn on the spot. Charmed enemies walk backwards at 80% speed. Hidden enemies cannot be targeted (area damage still hurts them) unless within an Eyes range, the hero's `reveal`, or a `light` zone; `revealT` lingers 1.5 s.
Moon damage suspends an enemy's compound interest for 4 s. Interest and regen stop at 4× the original max. Beams ramp from 1× to `ramp`× over 3 s on the same target. Beams tick every step; emit `beam` state through struct fields (`target`, plus `beams:[ids]` for multi-target) not events.
Agents within `padlock.range` of an unlocked still, press, speakeasy or foundry stop for `cast` seconds and lock it for `t`. Each agent padlocks once. Margin Callers take `drain` $/s (never below $0). Leaks: enemy reaches path end → dream − ENEMIES.dream; at 0 → `s.phase='lost'`.
Kill bounty = base × (1 + party bounty) × (1 + mod(s,'bounty')), growing ~4% per night of the chapter. Ash-grey men drop ash into the HQ store. Every kill and leak calls `marketShock(s, key, 'kill'|'leak')` from economy.js. Charm: +regen per second (× 1+perk 'charm'), +perKill.
Ammo: towers draw from `st.stock[good]`; `per` attacks per unit. Out of stock → `dry:true`, dmg × `dry`. Open bar: while `st.servT > 0` fire rate +35% (and immune to heatwave).

### `src/sim/economy.js` (owner: economy)
- `relink(s)` recompute the tube forest (call on every build/upgrade/sell). Relays: HQ (`HQ_LINK`, measured from the edge of its footprint) and every industry building (`link` from data, level row overrides). Towers are leaves. An edge exists when the distance between two things ≤ the larger relay radius of the two
  (HQ distance is from its footprint edge). Breadth-first by shortest total distance from HQ gives `parent`, `comp`, `depth`. Unreached groups form their own tree with their own root (their goods still move among themselves).
- `stepEconomy(s, map, dt, out)` production, capsules, dispatch, speakeasies, party drinks, prices, stocks, heat, charm is not yours.
  - Capsules run along the tree (up to the common ancestor, down again). Base speed 5 tiles/s × (1+perk tube), carry up to 5 units × (1+perk capsule). A structure may launch one capsule every 0.35 s. Reserve on launch (`inc` on the target; stock leaves the source at once).
  - Priorities: ammo for towers (want ≥ 6 units, order when below 4), then processor inputs (want 2 batches), then open-bar cocktails, then surplus to storage (HQ or cellars, nearest with room). Sources: a producer's own output stock first if nearer, else storage. Producers hold up to 4 batches of output, then stall (`idle:'full'`).
  - `reserve[good]` applies to speakeasies and party drinks being taken from storage, never to ammo or production.
  - Speakeasies hold a little stock (order cocktails first if autosell allows, then shine) and sell at spot × premium × (1+perk sell); each sale nudges the spot down by `slip`/2, adds `heat`, adds cash, ledger `speakeasy`.
  - Party drinks: tonight's `PARTIES[party].drinks` are taken from storage steadily over the first 50 s, cocktails first, moonshine otherwise (a moonshine counts as half a drink). At dawn tips = tips × served/needed × (1 + 0.12×(night−1)).
- `stored(s, good)`, `capacity(s, good)`, `takeStored(s, good, n)`, `putStored(s, good, n)` across HQ + cellars.
- `marketShock(s, enemyKey, kind)`; `quote(s, good, n)` → total $ for selling n (integrates slippage); `buyQuote(s, good, n)`.
- Stocks: at dusk the price rises by ~`pricedIn` of the expected fall from tonight's forecast, so a clean night drifts down below the open and a leaky one rises. Geometric noise by `vol`. `hist` gets a point every ~2 s at night and one at dawn (keep the last 240). Floor $2. Wolf stock vol × (1+fullness).
  Shorts need net worth > 0 after the trade and are force-closed (event `margin`) if cash + position value goes below 0.
- `netWorth(s)`, `creditLimit(s)`, `bribeCost(s)`.
- `dawn(s, map, out)` tips, bonds coupons, loan interest, heat decay, price recovery, stock drift, mods tick down, books push, pick tomorrow's event (from `src/data/dayevents.js`, seeded, no repeats, `when` respected, none before night 2), stipend `$40 + 10×night`. If debt > limit × loanCallAt → next night's `collection` = 4 + night wolves and event.
- `applyFx(s, fx, out)` the effect DSL (§7).

### `src/sim/build.js` (owner: economy)
- `canBuild(s, map, key, x, y)` → `{ok, why}`; checks unlock (`unlocked()`), tiles (lawn, ash, pool; `on:'ash'` needs ash), overlap, cost. `why` is a short sentence in the game's voice.
- `build`, `upgrade(s,map,id,branch)`, `sell(s,map,id)`, `costOf(s, key)` (with `mod(s,'cost')`), `sellValue(s,id)`. Silver costs come from storage.

### `src/sim/game.js` (owner: economy)
```js
class Game {
  constructor(opts | {load: json})      // opts as createState
  s; map; events = []                   // events: drained by the app every frame
  step()                                // one DT; keeps a ring of snapshots each second at night (structuredClone), and one at dusk
  act(a) -> {ok, why?, ...}             // see actions
  save() -> json string                 // state + dusk snapshot; safe to call any time
}
```
`act` actions: `build{key,x,y}` · `upgrade{id,branch}` · `sell{id}` · `mode{id,mode}` · `toggle{id}` · `serve{id}` · `thumb{id}` (press: progress + `thumb`, max 6 per second) · `night{}` (start) · `party{level}` · `ability{key,x,y}` · `hero{x,y}` ·
`goods{good,n}` (n>0 sells, n<0 buys) · `trade{sym,n}` (shares, ±) · `close{sym}` · `bond{n}` (±) · `borrow{n}` · `repay{n}` · `bribe{}` · `choice{i}` (today's event) · `reserve{good,n}` · `autosell{good,on}` · `retry{}` (after defeat, or at night: back to the dusk snapshot, stats.retries+1).
Ability `repeat`: restore the snapshot ≥10 s back (+perk back), keep `stats.rewinds` and `abil.repeat.uses` incremented, drop later snapshots, emit `rewind`. Allowed `1 + perk rewind` times a night. Restoring replaces `game.s` with a new object: **nobody may hold on to `game.s` across frames.**

## 5. Events (`{e, ...}`), consumed by fx, audio and HUD
`shot{kind,branch,id,x,y,tx,ty}` tower fired · `hit{kind,x,y,type,n,crit}` · `boom{kind,branch,x,y,r}` splash landed · `chain{pts:[[x,y]..],branch}` · `aura{id,x,y,r}` orchestra downbeat · `smite{x,y}` · `car{id}` · `execute{x,y}` · `again{id}` mulligan
`spawn{id,key,x,y}` · `death{id,key,x,y,boss,cash}` · `leak{key,n}` · `bats{x,y}` boss scatters · `howl{x,y}` · `song{x,y,r}` · `boxes{x,y}` · `shed{x,y}` · `padlock{id}` · `reveal{id}` · `herodown` · `heroup`
`ability{key,x,y,r}` · `rewind{}` · `made{id,good,n}` · `sent{good}` · `sale{id,good,cash,x,y}` · `drink{n}` · `cash{n,x,y,why}` · `margin{sym,cash}` · `press{id}` butler's thumb
`built{id}` · `upgraded{id}` · `sold{x,y,size}` · `dusk{night}` · `dawn{night,book}` · `boss{key}` boss appears · `won{}` · `lost{}` · `toast{text,tone:'good'|'bad'|'info'}` · `unlock{keys}`

## 6. The app object (`src/main.js`, owner: lead)
```js
app.game / app.s            // current Game (null on the title screen) and its state
app.do(action)              // runs game.act; on failure shows a toast; returns result
app.on(name, fn), app.emit(name, data)   // 'frame'(dt) 'event'(e) 'ui' (selection/tool changed) 'start' (new game loaded) 'screen'
app.ui = { tool:null|{build:key}|{ability:key}, sel:null|structId, hover:null|{x,y,tile,struct,enemy}, panel:null|'exchange'|'party'|'books'|'ledger', speed:0|1|2|3 }
app.setTool(t), app.select(id), app.setPanel(p), app.setSpeed(n)
app.view, app.audio, app.profile, app.saveProfile()
app.startChapter(key, {endless}), app.loadSave(), app.quitToTitle()
app.profile = { difficulty, chapters:{key:{won,stars,best}}, pages, perks:[], settings:{music:0..1,sfx:0..1,quality:'auto'|'low'|'medium'|'high',shake:bool}, tutorial:bool, save:null|json }
```
Mouse: left click place / select / cast; right click or Esc cancels the tool, else sends Gatsby walking; wheel zoom; drag (or two fingers) pans. Keys: Q W E R abilities, Space pause, 1-3 speed when nothing is being built, Tab exchange, arrows/WASD-free pan, Shift keeps placing, U upgrade, X sell. Lead owns input.

Touch (`src/input.js`, `app.hand`; asked of each pointer, never of the machine): drag a card, a placed ability or Gatsby's portrait out of the HUD and it rides 56px above the finger; let go on the lawn to use it (after dark a building only stays aimed), over the HUD to put it back.

Thumbs drum. `hasty()` in main.js drops a tap that lands on a new button where the last tap was, or on a page under 0.4s old; `sure()` in hud/dom.js makes a finger ask twice before a sale at a loss, Repeat the Past, or going back to dusk. The mouse is exempt from both. The board is turned round only when the glass is, or a map is loaded: never because a drawer opened (`view.insets(o, turn)`).
Or tap a card and tap the lawn: a ghost to push about, then Build or a tap on the ghost. Tap selects within 24px or walks Gatsby, double tap leans in or out, one finger pans, two pinch. `app.buzz(kind)`: `build` `cast` `leak` `boss` `refuse`, unless `settings.haptics === false`.

### `src/render/view.js` — `createView(canvas, app)` (owner: world)
returns `{ load(s) (build the chapter's world), title() (a slow cinematic of the mansion and the bay for the title screen), frame(dt, alpha) , handle(event), pick(clientX, clientY) -> {x, y, tile:{x,y}, struct:id|null, enemy:id|null}|null,
ghost({key,x,y,ok}|null), select(id|null), aim({x,y,r,color}|null), project(x,y,h) -> {x,y,behind}, cam:{pan(dx,dy px), zoom(f), rotate(rad), focus(x,y,zoom?), reset()}, resize(), quality(q), shake(n) }`.
view.js owns scene, renderer, camera, post (bloom → output), lights, sky, water, ground, road, trees, and entity syncing (create/update/remove models for structs, enemies, hero, cars). It calls:
- `src/render/models/props.js` (owner: props): `makeHQ(model, map) -> Group` centred on the HQ footprint; `makeProp(kind, seed, opts) -> Group`; `dress(map, theme) -> Group` chapter-specific set dressing on blocked tiles and off-map surroundings.
- `src/render/models/structures.js` (owner: structures): `makeStructure(key, lvl, branch) -> Group`, `iconView(key)` camera hint. `group.userData.anim(st, dt, t, s)` per frame (idle/firing/turning/working). `group.userData.muzzle = [x,y,z]` local tip for shots. `group.userData.port = [x,y,z]` where the tube plugs in.
- `src/render/models/enemies.js` (owner: enemies): `makeEnemy(key) -> Group` with `userData.anim(en, dt, t, s)`; `makeHero()`; `makeCar(branch)`.
- `src/render/fx.js` (owner: fx): `createFX(scene, view) -> { handle(e, s), sync(s, alpha, dt), update(dt, s), clear() }`: shots, beams, tubes, capsules, zones, particles, fireworks, rings, floating numbers, status marks (weep, mark, slow, padlock, dry), HP bars.

Budgets (integrated-GPU laptop, 60 fps, 60 structures, 90 enemies): structures ≤ 5 draw calls each and ≤ 3.5k triangles; enemies ≤ 3 draw calls and ≤ 1.2k triangles (bosses ≤ 10 calls, 8k); at most 4 real lights in the scene, one shadow map; fx all instanced or pooled, no allocation per particle; no per-frame garbage.
Share materials through `mats()`. Animate transforms, not materials. Fake light with `glow` and `lightPool`.

### `src/ui/hud.js` — `createHUD(root, app)` (owner: hud; css in `css/hud.css`)
### `src/ui/screens.js` — `createScreens(root, app)` → `{ title(), dialogue(lines, done), chapterCard(key, done), gazette(book, s, done), choice(eventKey, done), victory(...), defeat(...), library(), settings(), help() , close(), open:bool }` (owner: screens; css in `css/screens.css`; portraits in `src/ui/portraits.js`)
### `src/audio/audio.js` — `createAudio(app)` → `{ unlock(), handle(e), update(dt, s), setMusic(v), setSfx(v), mood(name), ui(name) }` (owner: audio)

### `src/platform.js` — `createPacer()`, `createPlatform({ settled, touched })` (used by main.js only)
The loop asks `pace()` in main.js how often to draw: as often as the screen will have it on a desk; in the hand 60, 30 by day or with the clock stopped, 12 to 20 behind a page. `profile.settings.battery` caps everything at 30 and takes a level off the picture. **Nothing may count frames**: `frame` handlers get `dt`, and it may be 0.08. `app.applySettings()` after changing settings. Safe areas are `--sat --sar --sab --sal` in css/base.css.

## 7. Effect DSL (day events) and Modifiers
`fx: { cash:n, dream:n, heat:n, charm:n, debt:n, goods:{good:±n}, trend:{good:×}, stock:{SYM:±fraction}, bonds:n, mod:[{stat, v, nights, name}], wolves:n (added to collection), moon:±n, spawn:'<night string>' (joins tonight's guests) }`
Modifier stats read by the sim: `dmg` `rate` `range` (tower ±fraction) · `gather` `craft` (production ±) · `cost` (building ±) · `bounty` · `sell` (goods price ±) · `ehp` `espd` (enemy ±) · `tips` · `heatgain` · `coupon` ($).

## 8. Perks
`gather` dishes+dredges speed · `store` HQ capacity · `tube` capsule speed · `capsule` size · `craft` stills/presses/foundries · `coupon` $/bond · `bribe` discount · `heat` speakeasy heat cut · `cash` start · `nofee` · `sell` goods price · `dmg` · `charm` regen · `dream` · `rewind` uses · `back` seconds.

## 9. Story data (owner: lead)
`src/data/story.js`: `PROLOGUE`, `CHAPTER_STORY[key] = {intro:[{who,text}], outro:[...], nights:{n:[{who,text}]}}`, `EPILOGUE`, `TIPS:[...]`. `who` ∈ nick gatsby daisy jordan tom wolfsheim owleyes wilson myrtle klipspringer biloxi eckleburg butler narrator.
`src/data/dayevents.js`: `EVENTS[key] = {who, title, text, when?(s), choices:[{label, note, fx, result}]}`. `src/data/gazette.js`: `headline(book, s) -> {head, sub, items:[{head, text}]}`.

## 10. Working rules
Own only your files. Write readable, unminified, commented-where-it-matters code. No dependencies. Test what you make: sim owners with `node --test` files under `test/`; visual owners with a scratch page under `dev/` (git-ignored) served by `PORT=<yours> node serve.js` and Playwright screenshots (`require('playwright')`, software WebGL is slow: keep it ≤ 1000×700 and look at the result with the Read tool, then improve it; at least three look-and-improve passes).
Never throw from a per-frame path. Do not run git commands. Kill only processes you started, by pid.
