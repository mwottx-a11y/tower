// The West Egg Gazette. headline(book, s) -> {head, sub, items:[{head,text}], weather}
// `book` is the finished night's ledger ({night, kills, leaks, dreamLost, bounty, tips, speakeasy, trades, stolen, ...}); s is the state at dawn.
import { STOCKS, STOCK_KEYS, MOON_NAMES } from './goods.js';
import { ENEMIES } from './enemies.js';

// when, then headline and sub-headline, as many pairs as there are ways of putting it
const LEAD = [
  [(b, s) => s.phase === 'won' && s.chapter === 'eastegg', 'East Egg for Sale', 'Count Buchanan Survived by No One. Property Includes Cellar'],
  [(b, s) => s.phase === 'won' && s.chapter === 'plaza', 'Man Who Made Boxes in Box', 'Wedding Below “Largely Unaffected.” Lift Out of Service'],
  [(b, s) => s.phase === 'won' && s.chapter === 'speakeasy', 'Financier Found in Tablecloth', 'Mr. Wolfsheim Recalls Nothing. Nine Ballplayers Sought'],
  [(b, s) => s.phase === 'won' && s.chapter === 'ashes', 'Dust Settles', 'Officials Had Been Told It Would Not'],
  [(b, s) => s.phase === 'won' && s.chapter === 'westegg', 'Boarder Finally Leaves', 'Piano Recovered From Sound in Playable Condition'],
  [b => b.leaks === 0 && b.kills > 80, 'Eighty Turned Away at Door', 'Host Regrets Nothing, Says Butler',
    'Invitations Exceed Pulses', 'Caterers Paid by the Head, Then by the Rest', 'Gardener Resigns', 'Roses Never Better, He Admits'],
  [b => b.leaks === 0 && b.kills > 30, 'Party a Success; Most Guests Dead on Arrival', 'And, by Four in the Morning, on Departure',
    'No One Got In', 'A Great Many Tried. Several Had Dressed', 'Lawn Raked at Dawn', 'Rake Raked Afterwards', 'Best People Seen Off', 'Also Heard, Smelt'],
  [b => b.leaks === 0, 'Quiet Evening at Mr. Gatsby’s', 'Neighbours Report Only Screaming, Saxophones',
    'Small Gathering, Smaller Afterwards', 'Coats Unclaimed', 'Light Attendance, Then None', 'Hors-d’Oeuvres Outlive Guests'],
  [b => b.dreamLost >= 8, 'Uninvited Guests Reach Conservatory', 'Host “Shaken.” Several Vases, One Illusion Broken'],
  [b => b.speakeasy > 400, 'Drug-Stores Report Remarkable Health', 'Public Cannot Get Enough of Whatever It Is'],
  [b => b.stolen > 60, 'Margin Callers at Large', 'Money Last Seen Leaving in Bowler Hats'],
  [() => true, 'A Few Slip By', 'Lawn Trampled, Spirits Undiminished'],
];

const ITEMS = [
  [(b, s) => s.debt > 0, 'Lunch Remembered', 'A creditor of fine breeding wishes a certain party to know that he thinks of him often, and of his knees.'],
  [(b, s) => s.heat > 50, 'Bureau “Has a Nose”', 'Prohibition agents were seen buying padlocks by the gross. The hardware store has asked for a second hardware store.'],
  [(b, s) => s.heat < 5 && s.night > 2, 'Law Satisfied', 'The Commissioner’s mantelpiece is said to be entirely Christmas cards. It is August.'],
  [b => b.made && b.made.shine > 40, 'Moonlight Shortage in Suburbs', 'Residents of Great Neck complain that the moon has been “thin” since midnight. Astronomers suspect West Egg.'],
  [b => b.made && b.made.cocktail > 15, 'Butler’s Thumb Insured', 'Lloyd’s has written a policy on a digit. The premium is payable in limes.'],
  [b => b.made && b.made.silver > 8, 'Valley Prospers', 'Mr. G. Wilson has bought a second broom.'],
  [b => b.tips > 200, 'Champagne Glasses Larger', 'They were lately bigger than finger-bowls. A lady has been rescued from one.'],
  [b => b.trades > 60, 'Clever Fellow on Exchange', 'A bond salesman was seen to smile. Colleagues put it down to the heat.'],
  [b => b.trades < -60, 'Lesson Learned on Exchange', 'A gentleman who bought at the top reports that there is a lovely view.'],
  [(b, s) => s.bonds >= 5, 'Patriot', 'One household now holds so many Liberty Bonds that it is technically a harbour.'],
  [(b, s) => s.stats.thumb > 100, 'Button Worn Smooth', 'Two hundred presses in half an hour was believed to be the limit of the human thumb. It was not.'],
  [(b, s) => s.stats.rewinds > 0, 'Clocks Disagree', 'Several residents report having had last night twice, and liking the second one better.'],
  [(b, s) => s.moon === 4, 'Full Moon Tonight', 'Dog-owners are advised to keep an eye on their dogs, and on whether they own a dog.'],
  [(b, s) => s.moon === 0, 'No Moon Tonight', 'The Edison Company denies responsibility.'],
  [() => true, 'Lost', 'One tennis shoe, left, haunted. Return to the Boarder, West Egg.'],
  [() => true, 'Found', 'In a swimming pool: spectacles, a tiara, and a gentleman who says he is waiting for somebody.'],
  [() => true, 'Personal', 'J. seeks D. I have moved in across the water. I leave the lights on.'],
  [() => true, 'Society', 'Miss Jordan Baker has won again at Westchester. The ball has declined to comment.'],
  [() => true, 'For Sale', 'Library. Real books. Pages uncut. Some whispering.'],
  [() => true, 'Correction', 'We described the late Mr. Chester Becker as “late.” Mr. Becker has called at our offices.'],
  [() => true, 'Theatre', 'The Follies regret that Tuesday’s understudy was not, on inspection, breathing. Notices were excellent.'],
  [() => true, 'Motoring', 'A cream-coloured car was seen proceeding the wrong way down a road full of the dead. No complaint has been received.'],
  [() => true, 'Advice', '“Anxious,” Great Neck: If he will not come in until he is asked, he is either well brought up or a vampire. Ask him about Oxford.'],
  [() => true, 'Weather in the Valley', 'Ash, clearing to ash.'],
];
const WEATHER = ['Clear, with a chance of bats.', 'Warm. Something in the hydrangeas.', 'Light airs from East Egg, smelling of lilies.', 'Fog on the Sound, and in the fog, a string quartet.', 'Hot. Ice dear.', 'Fine. Suspiciously so.', 'Mild. Moths of unusual size.'];

/** Why a price moved: its own people, if any of them came last night, and otherwise nobody's guess. */
const gossip = (s, family, fell) => (!(s.spawns || []).some(q => ENEMIES[q.key] && ENEMIES[q.key].family === family) ? 'None of its people were out that evening, and nobody can say why.' : fell ? 'Several shareholders were staked.' : 'Several shareholders sat up.');

export function headline(book, s) {
  const lead = LEAD.find(l => l[0](book, s)), k = (s.seed * 31 + book.night * 17 + s.chapter.length * 7) >>> 0;
  const l = 1 + 2 * (((s.seed >>> 0) + book.night) % ((lead.length - 1) / 2));      // two clean nights running are not reported in the same words
  const special = ITEMS.filter((_, i) => i < 14).filter(i => i[0](book, s)), filler = ITEMS.slice(14);
  const items = [];
  for (let i = 0; i < special.length && items.length < Math.min(2, Math.ceil(special.length / 2)); i++) items.push(special[(k + i) % special.length]);
  for (let i = 0; items.length < 3; i++) { const f = filler[(k + i * 3) % filler.length]; if (!items.includes(f)) items.push(f); }
  // the stock that moved most, as a market note
  let best = null;
  for (const y of STOCK_KEYS) { const q = s.stock[y], ch = q.open ? q.p / q.open - 1 : 0; if (!best || Math.abs(ch) > Math.abs(best.ch)) best = { y, ch }; }
  const pct = Math.abs(best.ch * 100).toFixed(1);
  if (Math.abs(best.ch) < 0.002) items.push([null, 'Exchange', 'Trading was thin. The ticker is understood to have been asleep.']);
  else items.push([null, 'Exchange', `${STOCKS[best.y].name} ${best.ch < 0 ? 'fell' : 'rose'} ${pct} per cent. in the night’s trading. ${gossip(s, STOCKS[best.y].family, best.ch < 0)}`]);
  return { head: lead[l], sub: lead[l + 1], items: items.map(i => ({ head: i[1], text: i[2] })), weather: `${WEATHER[k % WEATHER.length]} ${MOON_NAMES[s.moon]}.` };
}
