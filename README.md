<img src="icons/icon-192.png" width="96" alt="A vampire moon in a top hat, with a green monocle">

# Old Money Never Dies

*The Great Gatsby, with vampires.* An industrial, economic tower defense for the browser.

It is the summer of 1922. Old Money is undead, quite literally, and East Egg is where it sleeps. Moonlight kills it, so Congress, which it owns, has banned **moonshine**. Jay Gatsby distils it anyway. The parties are bait.

**Play it here: <https://mwottx-a11y.github.io/tower/>** (on a phone, *Add to Home Screen* for the full-screen version)

## Play

```
npm start          # then open http://localhost:1922
```

Node 18 or later; nothing to install. Any static file server works too. It has to be served rather than opened as a file, because it uses ES modules.

## How it works

- **Industry.** Moon dishes collect moonlight (more when the moon is full). Stills turn it into moonshine, the citrus press into gin rickeys, and the foundry into silver with ash from the dredges. Everything travels by pneumatic tube, so where you build matters, and a tube that is cut is a gun that is empty.
- **Violence.** Ten towers with two rival final forms each, most of which run on what you make. Silver for wolves, moonlight for vampires, lightning for hearses, jazz for crowds.
- **Money.** Sell on the Exchange or through a speakeasy (better prices, more police). Buy bonds from Nick, borrow from a werewolf, throw a louder party for bigger tips and hungrier guests. Three stocks track the three families of monster: kill enough vampires and East Egg Trust falls, so the guest list is also a stock tip.
- **Gatsby.** Walks the lawn, steadies nearby towers, and has four tricks, including repeating the past.

Five chapters, 35 nights, five bosses, an endless mode, and a library of perks.

| Control | |
|---|---|
| Left click | build, select, cast |
| Right click | send Gatsby, or put the tool down |
| Drag, wheel, arrows | move the camera |
| Q W E R | Gatsby's abilities |
| 1 to 0, B | pick a building, switch tray |
| Space, 1 to 3 at night | pause, speed |
| Tab, P, N | Exchange, party, let night fall |
| U, X | upgrade, sell the selected building |

On a phone or tablet, either way up:

| Touch | |
|---|---|
| Drag a card onto the lawn | build; it rides above your finger. After dark it only aims, and waits for **Build** |
| Tap a card, then the lawn, then **Build** | the same, unhurried |
| Drag an ability, or Gatsby's portrait | cast it, or post him, where you let go. Back over the panel to think better of it |
| Tap | select a building, or send Gatsby |
| Drag, pinch, double tap | move the camera, zoom, look closer |

Settings has *Save the battery* (30 frames a second, plainer picture). `npm run bundle` writes `dist/`, the same game in a handful of files, for hosting where a hundred small requests would be slow.

## Code

No build step and no dependencies beyond a vendored Three.js.

```
src/data     the tables: structures, guests, chapters, prices, events, story
src/sim      the whole game as a pure function of one JSON object, 30 ticks a second, seeded
src/render   Three.js view; every model is built in code, there are no art files
src/ui       HUD, screens, portraits (SVG)
src/audio    a synthesised jazz band and all sound effects; there are no samples
tools/bot.js a headless player for balancing: node tools/bot.js all normal all 3
```

`npm test` runs the simulation tests. `docs/CONTRACT.md` describes the architecture.

*The Great Gatsby* (1925) is in the public domain in the United States. Three.js is MIT; Limelight, Jost and Goudy Bookletter 1911 are SIL Open Font License.
