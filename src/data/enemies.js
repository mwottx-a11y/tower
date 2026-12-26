// The guest list. spd is tiles/second; dream is damage dealt to the Dream on arrival;
// bounty is dollars; weight drives stock price impact; family links to a listed stock.
// res: damage multipliers by type (default 1). armor: flat fraction removed from physical/fire/silver.
export const DMG_TYPES = ['physical', 'silver', 'moon', 'fire', 'electric'];

export const ENEMIES = {
  crasher: {
    name: 'Uninvited Guest', plural: 'Uninvited Guests', family: 'ash', hp: 34, spd: 1.0, bounty: 6, dream: 1, weight: 1, r: 0.3,
    res: { fire: 1.2 },
    blurb: 'People were not invited; they went there. This one died in 1911 and went there anyway.',
    tip: 'Nothing special. Corks will do.',
  },
  ashman: {
    name: 'Ash-Grey Man', plural: 'Ash-Grey Men', family: 'ash', hp: 78, spd: 0.72, bounty: 9, dream: 1, weight: 1.5, r: 0.32, drops: { ash: 1 },
    res: { fire: 0.35, electric: 1.25 },
    blurb: 'Already crumbling through the powdery air. Carries a leaden spade and no hard feelings.',
    tip: 'Already burnt: fireworks barely touch him. Leaves ash behind.',
  },
  flapper: {
    name: 'Bloodless Flapper', plural: 'Bloodless Flappers', family: 'oldmoney', hp: 30, spd: 1.95, bounty: 7, dream: 1, weight: 1, r: 0.26, noDance: true,
    res: { silver: 1.2, moon: 1.3 },
    blurb: 'Twenty-two since the Restoration. Immune to jazz, having invented it.',
    tip: 'Quick, and jazz only encourages her.',
  },
  bat: {
    name: 'Debutante', plural: 'Debutantes', family: 'oldmoney', hp: 38, spd: 1.35, bounty: 9, dream: 1, weight: 1.2, r: 0.28, fly: true, noDance: true,
    res: { moon: 1.4, fire: 1.1 },
    blurb: 'Coming out this season, by the window. Flies straight for the house.',
    tip: 'Ignores the path. Fireworks and long-range towers bring her down; the Yellow Car cannot.',
  },
  oldmoney: {
    name: 'Old Money', plural: 'Old Money', family: 'oldmoney', hp: 210, spd: 0.62, bounty: 24, dream: 3, weight: 5, r: 0.36, armor: 0.25,
    interest: 0.018,   // compounds: gains this fraction of max hp (and max hp) per second until struck by moon damage
    res: { moon: 1.7, silver: 1.35, physical: 0.75 },
    blurb: 'Does nothing all day, and grows larger. The principal is never touched.',
    tip: 'Compounds interest: more health every second until moonlight touches him.',
  },
  polo: {
    name: 'Polo Revenant', plural: 'Polo Revenants', family: 'oldmoney', hp: 125, spd: 1.15, bounty: 16, dream: 2, weight: 2.5, r: 0.4, armor: 0.15,
    charge: { every: 6, t: 1.8, mul: 2.6 },
    res: { silver: 1.25, moon: 1.1 },
    blurb: 'Brought a string of ponies down from Lake Forest. The ponies did not survive either.',
    tip: 'Charges in bursts. Slow him before he gets going.',
  },
  wolf: {
    name: 'Black Sock', plural: 'Black Socks', family: 'wolf', hp: 105, spd: 1.35, bounty: 14, dream: 2, weight: 2.5, r: 0.36,
    moonrage: 0.45,    // extra speed and hp at full moon, scaled by moon phase
    regen: 0.02,
    res: { silver: 1.9, moon: 0.5, physical: 0.85 },
    blurb: 'Threw the Series in 1919, chiefly at the umpire. A werewolf in a clean uniform.',
    tip: 'Silver hurts. Moonlight invigorates. Dreadful at full moon.',
  },
  agent: {
    name: 'Prohibition Agent', plural: 'Prohibition Agents', family: null, hp: 95, spd: 0.95, bounty: 12, dream: 1, weight: 1, r: 0.3, human: true,
    padlock: { range: 3.2, t: 14, cast: 2.2 },
    res: { silver: 0.7, moon: 0.25, physical: 1.15 },
    blurb: 'Perfectly alive, which is somehow worse. Padlocks your industry from the road.',
    tip: 'Padlocks stills, presses and speakeasies in reach. Lower your heat and fewer will come.',
  },
  drowned: {
    name: 'Drowned Guest', plural: 'Drowned Guests', family: 'ash', hp: 92, spd: 0.92, bounty: 13, dream: 2, weight: 2, r: 0.3, hidden: true,
    res: { electric: 1.6, fire: 0.6, physical: 0.9 },
    blurb: 'Fell into the Sound at a party last July and has been trying to leave since.',
    tip: 'Unseen until the Eyes of Eckleburg, Gatsby or the green light finds it. Lightning loves it.',
  },
  broker: {
    name: 'Margin Caller', plural: 'Margin Callers', family: 'wolf', hp: 120, spd: 1.05, bounty: 10, dream: 1, weight: 2, r: 0.3, drain: 1.6,
    res: { silver: 1.3 },
    blurb: 'Takes your money by the second. Kill him and it comes back with interest.',
    tip: 'Drains cash while he lives. Pays back one and a half times when he does not.',
  },
  hearse: {
    name: 'The Hearse', plural: 'Hearses', family: 'ash', hp: 430, spd: 0.78, bounty: 26, dream: 4, weight: 4, r: 0.5, armor: 0.45, noDance: true,
    spawns: { key: 'crasher', n: 5 },
    res: { electric: 1.4, moon: 0.5 },
    blurb: 'A dead man passed us in a hearse heaped with blooms. He was driving.',
    tip: 'Armoured, and full. Lightning goes straight through the bodywork.',
  },
  dowager: {
    name: 'The Chaperone', plural: 'Chaperones', family: 'oldmoney', hp: 190, spd: 0.75, bounty: 22, dream: 2, weight: 3, r: 0.34,
    ward: { range: 2.4, cut: 0.4, heal: 5 },   // others nearby take 40% less and heal
    res: { moon: 1.4, silver: 1.15 },
    blurb: 'Nothing improper will happen to her charges while she is on her feet.',
    tip: 'Shields and mends everyone near her. Kill her first: set a tower to “Strongest”.',
  },

  // ───────────────────────────── Bosses ─────────────────────────────
  klipspringer: {
    name: 'Klipspringer, the Boarder', plural: 'Klipspringer', family: 'oldmoney', boss: true, hp: 1150, spd: 0.5, bounty: 160, dream: 10, weight: 12, r: 0.6, noDance: true,
    res: { moon: 1.3 },
    song: { every: 9, t: 3.2, range: 4.5 },   // his piano silences towers in range
    blurb: 'Came to a party in May and never left. He is not a guest. He is a haunting, with tennis shoes.',
    tip: 'His piano puts nearby towers to sleep. Spread them out.',
  },
  fouldust: {
    name: 'The Foul Dust', plural: 'The Foul Dust', family: 'ash', boss: true, hp: 1800, spd: 0.42, bounty: 220, dream: 12, weight: 16, r: 0.8, noDance: true,
    res: { fire: 0.4, electric: 1.3 },
    split: { key: 'ashman', every: 0.2, n: 3 },   // sheds n ashmen each time it loses this fraction of hp
    blurb: "What floated in the wake of Gatsby's dreams, and has now caught up.",
    tip: 'Sheds ash-grey men as it is worn down. Bring something for the crowd.',
  },
  wolfsheim: {
    name: 'Meyer Wolfsheim', plural: 'Meyer Wolfsheim', family: 'wolf', boss: true, hp: 3600, spd: 0.55, bounty: 300, dream: 15, weight: 20, r: 0.75, noDance: true,
    res: { silver: 1.7, moon: 0.6 }, regen: 0.004,
    howl: { every: 11, key: 'wolf', n: 3, haste: 0.4, t: 4 },
    blurb: 'The man who fixed the World Series, on the night the moon fixed him. Mind the cuff buttons: finest specimens of human molars.',
    tip: 'Howls for the pack and hastens it. Silver, silver, silver.',
  },
  biloxi: {
    name: '“Blocks” Biloxi, Coffin-Maker', plural: 'Biloxi', family: 'ash', boss: true, hp: 4000, spd: 0.45, bounty: 360, dream: 15, weight: 20, r: 0.75, noDance: true, armor: 0.25,
    res: { fire: 1.35 },
    boxes: { every: 8, keys: ['crasher', 'flapper', 'ashman', 'polo'], n: 3 },
    blurb: 'He made boxes. That’s a fact. He fainted at a wedding in 1917 and nobody thought to check.',
    tip: 'Sets down coffins as he walks, and they are occupied. Fire suits pine.',
  },
  tom: {
    name: 'Count Buchanan of East Egg', plural: 'Tom Buchanan', family: 'oldmoney', boss: true, hp: 7200, spd: 0.5, bounty: 500, dream: 30, weight: 30, r: 0.85, noDance: true, armor: 0.3, interest: 0.0022,
    res: { moon: 1.35, silver: 1.25, physical: 0.8 },
    phases: [0.66, 0.33],   // at each: brief invulnerability, bats, faster
    bats: 6, charge: { every: 9, t: 2, mul: 2.2 },
    blurb: 'A national figure in a way: one of the most powerful ends that ever drank at New Haven. A cruel body, and very old.',
    tip: 'At two-thirds and one-third he scatters into bats and comes back angrier. Moonlight stops the interest.',
  },
};
export const ENEMY_KEYS = Object.keys(ENEMIES);
