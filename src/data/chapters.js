// Maps, guest lists and rules, chapter by chapter.
//
// map legend   . lawn (buildable)      ~ water          T tree / obstacle     b city block / big obstacle
//              a ash heap (buildable; the only place for a dredge)
//              m beside a reflecting pool (buildable; moon dishes here get +50%)
// The road is NOT drawn in the ascii: it is stamped from `paths` (orthogonal waypoints, tile centres), as is the HQ footprint.
//
// nights[i]    groups separated by ';' — "<enemy> <count> <gap s> @<start s> p<path index>" (path defaults to 0)
// gives[n]     structures that unlock at the start of night n (earlier chapters' unlocks carry over)
// pay          kill bounties are multiplied by this: later chapters must live by industry, not by the hunt
// hp0, grow    enemy hp multiplier on night n = hp0 * (1 + grow*(n-1))

export const MAP_W = 28, MAP_H = 18;

export const CHAPTERS = {
  westegg: {
    n: 1, title: 'West Egg', sub: 'The less fashionable of the two', theme: 'westegg', boss: 'klipspringer',
    cash: 420, moon0: 1, pay: 0.85, hp0: 1.05, grow: 0.17,
    hq: { x: 1, y: 6, w: 4, h: 5, model: 'mansion', name: "Gatsby's mansion" },
    map: [
      'TT......T.........T....~~~~~',
      'T......................~~~~~',
      '......................~~~~~~',
      '..T....................~~~~~',
      '...................a...~~~~~',
      '........mm.............~~~~~',
      '........mm.............~~~~~',
      '......................~~~~~~',
      '...........T..........~~~~~~',
      '...........T..........~~~~~~',
      '.......................~~~~~',
      '.................mm....~~~~~',
      '.................mm....~~~~~',
      '..T....................~~~~~',
      '.......................~~~~~',
      '.....aa...............~~~~~~',
      'T.................T....~~~~~',
      'TTT.........T......TT..~~~~~',
    ],
    paths: [[[26, 13], [21, 13], [21, 3], [15, 3], [15, 14], [9, 14], [9, 8], [5, 8]]],
    gives: { 1: ['champagne', 'moondish', 'still', 'junction'], 2: ['speakeasy', 'moonbeam'], 3: ['orchestra', 'cellar'], 4: ['haberdasher', 'press'], 5: ['jordan'] },
    nights: [
      'crasher 8 2.2 @0; crasher 6 1.2 @27',
      'crasher 10 1.3 @0; flapper 5 1.2 @16; crasher 6 1 @28; flapper 5 1 @42',
      'crasher 12 1 @0; oldmoney 1 1 @14; flapper 8 0.9 @22; crasher 8 0.8 @36',
      'flapper 10 0.8 @0; oldmoney 2 6 @12; crasher 16 0.8 @18; oldmoney 1 1 @40',
      'crasher 16 0.7 @0; bat 5 1.4 @12; oldmoney 3 5 @20; flapper 12 0.6 @36',
      'crasher 14 0.7 @0; flapper 10 0.7 @12; klipspringer 1 1 @24; bat 5 1.2 @30; oldmoney 3 5 @36; crasher 20 0.55 @46; flapper 8 0.6 @58',
    ],
  },

  ashes: {
    n: 2, title: 'The Valley of Ashes', sub: 'Where ashes grow like wheat, and get up', theme: 'ashes', boss: 'fouldust',
    cash: 680, moon0: 2, pay: 0.6, hp0: 1.35, grow: 0.8,
    hq: { x: 23, y: 7, w: 4, h: 4, model: 'garage', name: "Wilson's garage" },
    map: [
      'TT..aa......b.......aa....TT',
      'T...aaa................a...T',
      '.....a......................',
      '...............aa...........',
      '...............aaa..........',
      '........T...................',
      '.................m..........',
      '....aa...........m..........',
      '....aaa.....................',
      '......................a.....',
      '.............T..............',
      '...........aa...............',
      '...........aaa..............',
      '...mm...............aa......',
      '...mm...............aaa.....',
      '......................a.....',
      'T..........a.........T.....T',
      'TT..b.....aaa.......TT...bTT',
    ],
    paths: [
      [[0, 5], [7, 5], [7, 2], [13, 2], [13, 8], [19, 8], [19, 5], [22, 5], [22, 8]],
      [[0, 15], [8, 15], [8, 10], [15, 10], [15, 13], [18, 13], [18, 11], [22, 11], [22, 8]],
    ],
    gives: { 1: ['dredge', 'foundry', 'typewriter'], 2: ['fireworks'], 4: ['eyes'] },
    nights: [
      'crasher 10 1.2 @0 p0; ashman 6 2 @10 p1; crasher 8 1 @27 p1; crasher 6 0.9 @42 p0',
      'ashman 10 1.5 @0 p0; crasher 12 0.8 @12 p1; flapper 8 0.8 @28 p0; ashman 6 1.4 @34 p1; flapper 8 0.8 @50 p1',
      'crasher 16 0.7 @0 p1; oldmoney 2 4 @10 p0; bat 6 1.2 @18; ashman 12 1.1 @26 p0; flapper 8 0.7 @40 p1',
      'drowned 6 1.8 @0 p0; ashman 14 0.9 @8 p1; crasher 20 0.5 @22 p0; oldmoney 4 4 @30 p1; drowned 7 1.2 @44 p1',
      'hearse 1 1 @0 p0; crasher 24 0.5 @6 p1; drowned 8 1.1 @20 p0; ashman 20 0.7 @28 p1; hearse 2 5 @40 p1; bat 10 0.8 @48; crasher 12 0.6 @58 p0',
      'polo 7 1.3 @0 p0; ashman 22 0.7 @8 p1; oldmoney 5 3.5 @18 p0; drowned 11 0.9 @30 p1; polo 8 1 @42 p1; hearse 3 5 @46 p0; flapper 16 0.5 @58 p1',
      'ashman 20 0.7 @0 p0; crasher 24 0.5 @4 p1; fouldust 1 1 @20 p0; drowned 12 0.9 @26 p1; hearse 3 6 @34 p1; oldmoney 5 3.5 @42 p0; bat 14 0.7 @54; polo 8 0.9 @64 p1',
    ],
  },

  speakeasy: {
    n: 3, title: 'Below Forty-Second Street', sub: 'Lunch with a denizen of Broadway', theme: 'city', boss: 'wolfsheim',
    cash: 1050, moon0: 6, pay: 0.45, hp0: 1.15, grow: 0.4,
    hq: { x: 12, y: 7, w: 4, h: 3, model: 'speakeasy', name: 'The Forty-Second Street cellar' },
    map: [
      'bbb....bbbb......bbbb....bbb',
      'bb.....bbb.......bbb......bb',
      'b...........mm.............b',
      '............mm..............',
      '....bb................bb....',
      '....bb................bb....',
      '..........a......a..........',
      '..........a.................',
      '............................',
      '..................a.........',
      '..........a......a..........',
      '....bb................bb....',
      '....bb................bb....',
      '..............mm............',
      'b.............mm...........b',
      'bb......................a.bb',
      'bbb.a...bbbb......bbb..aabbb',
      'bbbaa..bbbbb.....bbbbb..bbbb',
    ],
    paths: [
      [[0, 3], [8, 3], [8, 8], [3, 8], [3, 14], [11, 14], [11, 11], [14, 11], [14, 10]],
      [[27, 13], [19, 13], [19, 8], [24, 8], [24, 3], [16, 3], [16, 5], [13, 5], [13, 6]],
    ],
    gives: { 1: ['chandelier'], 3: ['garage'] },
    nights: [
      'crasher 14 0.8 @0 p0; crasher 14 0.8 @6 p1; wolf 3 2.5 @24 p0; wolf 3 2.5 @34 p1; flapper 10 0.7 @46 p0',
      'agent 5 2 @0 p1; flapper 14 0.6 @8 p0; wolf 6 1.6 @20 p1; oldmoney 3 4 @30 p0; crasher 18 0.5 @40 p1; bat 6 1 @54',
      'broker 3 3 @0 p0; wolf 8 1.2 @9 p1; hearse 2 6 @20 p0; bat 10 0.8 @32; ashman 16 0.7 @40 p1; agent 4 2 @48 p0; crasher 16 0.5 @58 p0',
      'polo 8 1 @0 p1; dowager 2 5 @10 p0; crasher 22 0.45 @12 p0; drowned 10 1 @28 p1; wolf 8 1.1 @42 p0; broker 4 2 @52 p1; polo 6 0.8 @62 p0',
      'wolf 12 0.9 @0 p0; hearse 3 5 @12 p1; dowager 2 6 @26 p1; oldmoney 6 3 @28 p1; bat 14 0.6 @44; agent 6 1.5 @50 p0; flapper 18 0.4 @62 p0',
      'broker 5 2 @0 p1; polo 10 0.9 @10 p0; dowager 3 6 @18 p0; wolf 14 0.8 @28 p1; drowned 12 0.9 @42 p0; hearse 3 5 @52 p1; oldmoney 5 3 @58 p0; flapper 16 0.45 @70 p1',
      'wolf 10 1 @0 p0; crasher 24 0.4 @5 p1; wolfsheim 1 1 @20 p1; broker 4 2 @30 p0; wolf 12 0.9 @40 p0; dowager 2 5 @48 p1; hearse 3 6 @54 p0; bat 14 0.6 @66; wolf 5 0.9 @76 p1',
    ],
  },

  plaza: {
    n: 4, title: 'The Plaza Hotel', sub: 'The hottest afternoon of the summer, by midnight', theme: 'plaza', boss: 'biloxi',
    cash: 1400, moon0: 3, pay: 0.4, hp0: 1.1, grow: 0.8,
    rules: { heatwave: 0.15 },     // towers without a cold drink fire this much slower
    hq: { x: 12, y: 0, w: 5, h: 3, model: 'plaza', name: 'The parlour suite' },
    map: [
      'bbb..TT............TT....bbb',
      'bb....................T...bb',
      'b..........................b',
      '...a.................mm.....',
      '..aa.................mm.....',
      '............................',
      '..T........~~~.......T......',
      '..........~~~~~.............',
      '..........~~~~~.............',
      '..........~~~~~.......aa....',
      '...........~~~........a.....',
      '............................',
      '....mm.....................T',
      'T...mm..........T...........',
      '.....................T......',
      '..T.....a...................',
      'b......aa.................Tb',
      'bbT.........T....T......Tbbb',
    ],
    paths: [
      [[0, 9], [6, 9], [6, 5], [2, 5], [2, 2], [8, 2], [8, 4], [14, 4], [14, 3]],
      [[27, 7], [20, 7], [20, 12], [25, 12], [25, 15], [17, 15], [17, 5], [14, 5], [14, 3]],
      [[10, 17], [10, 13], [15, 13], [15, 11], [8, 11], [8, 7], [8, 4], [14, 4], [14, 3]],
    ],
    gives: {},
    nights: [
      'crasher 14 0.8 @0 p0; polo 4 1.8 @8 p1; oldmoney 2 4 @16 p1; ashman 8 1.2 @20 p2; flapper 10 0.7 @34 p0; crasher 14 0.6 @48 p1',
      'wolf 7 1.4 @0 p2; hearse 2 6 @4 p0; dowager 2 4 @18 p1; crasher 14 0.6 @20 p1; bat 10 0.8 @32; broker 3 2 @42 p2; polo 5 1 @52 p0',
      'oldmoney 5 3 @0 p1; drowned 5 1.4 @8 p2; agent 5 1.8 @16 p0; flapper 12 0.6 @26 p1; polo 5 1.4 @36 p0; hearse 2 5 @44 p2; crasher 14 0.6 @50 p0',
      'broker 5 1.6 @0 p0; wolf 11 1 @8 p1; ashman 20 0.6 @12 p2; dowager 3 5 @22 p0; bat 14 0.6 @32; hearse 3 5 @38 p1; oldmoney 5 3 @48 p2',
      'polo 14 0.7 @0 p2; drowned 16 0.7 @6 p1; oldmoney 8 2.2 @14 p0; wolf 16 0.7 @26 p2; dowager 4 4 @34 p1; hearse 4 4 @42 p0; flapper 24 0.35 @54 p1',
      'hearse 6 3 @0 p1; broker 6 1.5 @6 p2; crasher 40 0.3 @10 p0; wolf 18 0.6 @24 p1; bat 22 0.45 @34; oldmoney 10 2 @38 p2; dowager 5 3.5 @44 p0; polo 14 0.7 @56 p1',
      'crasher 30 0.4 @0 p0; ashman 20 0.6 @4 p2; biloxi 1 1 @16 p1; polo 12 0.8 @24 p0; oldmoney 8 2.4 @30 p2; hearse 4 4 @38 p0; dowager 4 4 @44 p1; wolf 14 0.7 @50 p2; bat 20 0.5 @60',
    ],
  },

  eastegg: {
    n: 5, title: 'East Egg', sub: "The green light at the end of Daisy's dock", theme: 'eastegg', boss: 'tom',
    cash: 1600, moon0: 5, pay: 0.32, hp0: 1.5, grow: 0.47,
    hq: { x: 1, y: 7, w: 3, h: 3, model: 'dock', name: 'The green light' },
    map: [
      '~~~~~~~....T..........TTTTTT',
      '~~~~~~...................TTT',
      '~~~~~......................T',
      '~~~~........................',
      '~~~~..............mm........',
      '~~~~..............mm........',
      '~~~.........................',
      '~~~.........................',
      '~~~.........................',
      '~~~............a............',
      '~~~...........aa............',
      '~~~~........................',
      '~~~~........................',
      '~~~~~...mm..................',
      '~~~~~...mm..........aa.....T',
      '~~~~~~..............aaa...TT',
      '~~~~~~~................TTTTT',
      '~~~~~~~~...T.........TTTTTTT',
    ],
    paths: [
      [[27, 4], [22, 4], [22, 2], [15, 2], [15, 6], [9, 6], [9, 3], [6, 3], [6, 8], [4, 8]],
      [[27, 12], [23, 12], [23, 8], [18, 8], [18, 13], [12, 13], [12, 9], [9, 9], [9, 11], [6, 11], [6, 8], [4, 8]],
    ],
    gives: {},
    nights: [
      'flapper 12 0.8 @0 p0; polo 5 1.5 @8 p1; oldmoney 3 3.5 @16 p0; bat 8 0.9 @28; crasher 16 0.6 @32 p1',
      'wolf 9 1.1 @0 p1; dowager 2 5 @4 p0; oldmoney 5 3 @8 p0; hearse 3 5 @24 p1; bat 12 0.7 @36; broker 4 2 @42 p0',
      'drowned 14 0.8 @0 p0; polo 11 1 @10 p1; ashman 20 0.6 @20 p0; agent 6 1.5 @28 p1; oldmoney 7 2.6 @34 p1; flapper 20 0.45 @50 p0',
      'hearse 5 3.5 @0 p0; wolf 15 0.75 @8 p1; dowager 4 4 @18 p1; bat 18 0.5 @28; polo 14 0.7 @34 p0; oldmoney 9 2.2 @44 p0; broker 5 1.6 @52 p1',
      'oldmoney 14 1.6 @0 p1; crasher 44 0.28 @4 p0; drowned 20 0.6 @20 p1; wolf 20 0.55 @30 p0; dowager 6 3 @36 p0; hearse 6 3 @46 p1; bat 26 0.4 @58',
      'polo 24 0.5 @0 p0; hearse 6 3 @6 p1; flapper 36 0.28 @18 p1; oldmoney 14 1.7 @26 p0; wolf 22 0.5 @38 p1; dowager 6 3 @46 p0; broker 8 1.2 @52 p1; bat 26 0.4 @62',
      'klipspringer 1 1 @0 p0; ashman 32 0.4 @4 p1; oldmoney 12 1.8 @14 p1; hearse 7 2.5 @24 p0; klipspringer 1 1 @32 p1; wolf 24 0.5 @38 p1; polo 22 0.5 @48 p0; dowager 6 3 @52 p1; bat 30 0.35 @64',
      'oldmoney 10 2 @0 p1; flapper 30 0.35 @6 p0; polo 16 0.7 @18 p1; tom 1 1 @28 p0; dowager 5 4 @34 p0; bat 24 0.5 @42; wolf 18 0.7 @50 p1; hearse 6 3.5 @58 p0; oldmoney 12 2 @68 p1; flapper 30 0.35 @76 p0',
    ],
  },
};
export const CHAPTER_KEYS = Object.keys(CHAPTERS);

/** All structure keys available in a chapter at a given night (carries over earlier chapters). */
export function unlocked(chapter, night) {
  const out = [];
  for (const k of CHAPTER_KEYS) {
    const c = CHAPTERS[k];
    for (const n of Object.keys(c.gives)) if (k !== chapter || +n <= night) out.push(...c.gives[n]);
    if (k === chapter) break;
  }
  return out;
}

/**
 * Endless mode ("Boats against the current"): nights past the written ones. Deterministic in n. Returns the same string syntax.
 * The crowd grows by a tenth each night until the road is full; after that the company grows more distinguished instead. Bosses call
 * every other night, then every night, then in delegations. The current always wins; the question is how far up it one gets.
 */
export function endlessNight(n, pathCount) {
  const pool = [['crasher', 26, 0.4], ['flapper', 20, 0.4], ['ashman', 20, 0.5], ['polo', 12, 0.7], ['wolf', 14, 0.7], ['bat', 16, 0.5], ['drowned', 14, 0.7], ['oldmoney', 8, 2], ['hearse', 4, 3.5], ['dowager', 3, 4], ['broker', 4, 1.8], ['agent', 5, 1.4]];
  const elite = [['hearse', 4, 3], ['oldmoney', 8, 1.6], ['polo', 12, 0.6], ['dowager', 4, 3], ['wolf', 14, 0.6]];
  const bosses = ['klipspringer', 'fouldust', 'wolfsheim', 'biloxi', 'tom'];
  const g = [], past = Math.max(0, n - 6), one = pathCount === 1 ? 1.5 : 1;                // where there is one road, everybody takes it
  const crowd = Math.min(1.5, 0.65 * one * Math.pow(1.1, past)), rank = Math.min(1.8, 0.8 * one * Math.pow(1.14, past));
  for (let i = 0; i < 7; i++) {
    const [k, c, gap] = pool[(n * 5 + i * 7 + ((n * i) % 3)) % pool.length];
    g.push(`${k} ${Math.round(c * crowd)} ${(gap / Math.sqrt(crowd)).toFixed(2)} @${i * 9} p${(n + i) % pathCount}`);
  }
  for (let i = 0; i < Math.min(3, Math.floor((n - 6) / 3)); i++) {
    const [k, c, gap] = elite[(n + i * 2) % elite.length];
    g.push(`${k} ${Math.round(c * rank)} ${(gap / rank).toFixed(2)} @${12 + i * 13} p${(n + i + 1) % pathCount}`);
  }
  const calls = Math.round((n < 7 ? 0 : n < 12 ? 1 - (n % 2) : Math.min(40, Math.pow(1.4, n - 11))) * one);
  for (let i = 0; i < calls; i++) g.push(`${bosses[((n >> 1) + 1 + i * 2) % 5]} 1 1 @${16 + Math.round(i * 60 / calls)} p${(n + i) % pathCount}`);
  return g.join('; ');
}
