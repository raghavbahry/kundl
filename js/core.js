// @ts-check
/** Kundl core: the 36-point score and everything derived from it. Pure functions, no page access, so it can be tested alone. */

export const DAY = 86400, IST = 19800;
export const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
export const STARS = ['Ashwini','Bharani','Krittika','Rohini','Mrigashira','Ardra','Punarvasu','Pushya','Ashlesha','Magha','Purva Phalguni','Uttara Phalguni','Hasta','Chitra','Swati','Vishakha','Anuradha','Jyeshtha','Mula','Purva Ashadha','Uttara Ashadha','Shravana','Dhanishta','Shatabhisha','Purva Bhadrapada','Uttara Bhadrapada','Revati'];
const LORD = ['Mars','Venus','Mercury','Moon','Sun','Mercury','Venus','Mars','Jupiter','Saturn','Saturn','Jupiter'];
const VARNAS = ['Kshatriya','Vaishya','Shudra','Brahmin'], VRANK = { Brahmin: 4, Kshatriya: 3, Vaishya: 2, Shudra: 1 };
const YONI = 'Horse Elephant Sheep Serpent Serpent Dog Cat Sheep Cat Rat Rat Cow Buffalo Tiger Buffalo Tiger Deer Deer Dog Monkey Mongoose Monkey Lion Horse Lion Cow Elephant'.split(' ');
const ANIMALS = 'Horse Elephant Sheep Serpent Dog Cat Rat Cow Buffalo Tiger Deer Monkey Mongoose Lion'.split(' ');
const YONI_M = '42232221013321 24332222312320 23421213312031 33242111122202 22124212210211 22212402213321 22111042222212 12312224303221 03312223412221 11121120141121 32220323214221 33022322212432 22301212222342 10121121111224'.split(' ');
const GANA = 'DMRMDMDDRRMMDRDRDRRMMDRRMMD', GANAS = { D: 'Deva', M: 'Manushya', R: 'Rakshasa' };
const NADIS = ['Adi','Madhya','Antya'], RAJJUS = ['Foot','Waist','Navel','Neck','Head'];
const GROUPS = { C: 'Four-legged', N: 'Human', J: 'Water', V: 'Lion', K: 'Insect' };
/* tables read bride down, groom across */
const VASHYA_M = { C: { C: 2, N: 1, J: 1, V: 0, K: 1 }, N: { C: 1, N: 2, J: .5, V: 0, K: 1 }, J: { C: 1, N: .5, J: 2, V: 1, K: 1 }, V: { C: 0, N: 0, J: 1, V: 2, K: 0 }, K: { C: 1, N: 0, J: 1, V: 0, K: 2 } };
const GANA_M = { D: { D: 6, M: 6, R: 0 }, M: { D: 5, M: 6, R: 0 }, R: { D: 1, M: 0, R: 6 } };
const FRIENDS = { Sun: 'Moon Mars Jupiter', Moon: 'Sun Mercury', Mars: 'Sun Moon Jupiter', Mercury: 'Sun Venus', Jupiter: 'Sun Moon Mars', Venus: 'Mercury Saturn', Saturn: 'Mercury Venus' };
const ENEMIES = { Sun: 'Venus Saturn', Moon: '', Mars: 'Mercury', Mercury: 'Moon', Jupiter: 'Mercury Venus', Venus: 'Sun Moon', Saturn: 'Sun Moon Mars' };
const VEDHA = [[1,18],[2,17],[3,16],[4,15],[6,22],[7,21],[8,20],[9,19],[10,27],[11,26],[12,25],[13,24],[5,14],[5,23],[14,23]];

/** The eight gunas, heaviest first. `at` is the position in a score array. */
export const GUNAS = [
  { key: 'nadi', name: 'Nadi', max: 8, at: 7, about: 'Health and children' },
  { key: 'bhakoot', name: 'Bhakoot', max: 7, at: 6, about: 'Love and family life' },
  { key: 'gana', name: 'Gana', max: 6, at: 5, about: 'Temperament' },
  { key: 'maitri', name: 'Maitri', max: 5, at: 4, about: 'Friendship of mind' },
  { key: 'yoni', name: 'Yoni', max: 4, at: 3, about: 'Physical fit' },
  { key: 'tara', name: 'Tara', max: 3, at: 2, about: 'Luck and wellbeing' },
  { key: 'vashya', name: 'Vashya', max: 2, at: 1, about: 'Mutual pull' },
  { key: 'varna', name: 'Varna', max: 1, at: 0, about: 'Outlook and duty' },
];

const NAK = 360 / 27;
/** The 38 stretches of the zodiac inside which every score stays the same. */
export const CUTS = [...new Set([...Array(27).keys()].map(i => +(i * NAK).toFixed(7)).concat([...Array(12).keys()].map(i => i * 30), 255, 285))].sort((a, b) => a - b);
export const SEGS = CUTS.map((from, i) => {
  const to = CUTS[i + 1] ?? 360, mid = (from + to) / 2, star = Math.floor(mid / NAK), sign = Math.floor(mid / 30), half = mid % 30 < 15 ? 0 : 1, start = star * NAK;
  const p0 = Math.floor((from - start + 1e-4) / (NAK / 4)) + 1, p1 = Math.floor((to - start - 1e-4) / (NAK / 4)) + 1;
  const group = sign === 8 ? 'NC'[half] : sign === 9 ? 'CJ'[half] : 'CCNJVNNK..NJ'[sign];
  return { i, from, to, star, sign, padas: p0 === p1 ? `${p0}` : `${p0}–${p1}`, varna: VARNAS[sign % 4], group, yoni: YONI[star], gana: GANA[star], nadi: Math.min(star % 6, 5 - star % 6), lord: LORD[sign], rajju: Math.min(star % 9, 8 - star % 9) };
});
/** @typedef {typeof SEGS[number]} Seg */

const regard = (a, b) => a === b || FRIENDS[a].includes(b) ? 1 : ENEMIES[a].includes(b) ? -1 : 0;
const lucky = c => ![3, 5, 7].includes(c % 9);
/** Star counts, inclusive: [bride to groom, groom to bride]. @param {Seg} g @param {Seg} b */
export const counts = (g, b) => [(g.star - b.star + 27) % 27 + 1, (b.star - g.star + 27) % 27 + 1];

/** Eight points in the order Varna, Vashya, Tara, Yoni, Maitri, Gana, Bhakoot, Nadi. @param {Seg} g groom @param {Seg} b bride */
export function points(g, b) {
  const [c1, c2] = counts(g, b), r = regard(g.lord, b.lord) + regard(b.lord, g.lord), mixed = regard(g.lord, b.lord) * regard(b.lord, g.lord) < 0;
  const maitri = mixed ? 1 : { 2: 5, 1: 4, 0: 3, '-1': .5, '-2': 0 }[r];
  const bhakoot = [0, 2, 3, 6, 9, 10].includes((b.sign - g.sign + 12) % 12) ? 7 : 0;
  return [VRANK[g.varna] >= VRANK[b.varna] ? 1 : 0, VASHYA_M[b.group][g.group], (lucky(c1) ? 1.5 : 0) + (lucky(c2) ? 1.5 : 0), +YONI_M[ANIMALS.indexOf(b.yoni)][ANIMALS.indexOf(g.yoni)], maitri, GANA_M[b.gana][g.gana], bhakoot, g.nadi === b.nadi ? 0 : 8];
}
/** Points many astrologers add back: [Bhakoot, Nadi]. @param {Seg} g @param {Seg} b @param {number[]} p */
export function waivers(g, b, p) {
  return [p[6] === 0 && p[4] === 5 ? 7 : 0, p[7] === 0 && (g.star === b.star) !== (g.sign === b.sign) ? 8 : 0];
}
const sum = a => a.reduce((x, y) => x + y, 0);
/** Score one person against all 38 partner positions. @param {number} me segment index @param {'groom'|'bride'} role */
export function scoreAll(me, role) {
  return SEGS.map(them => {
    const g = role === 'groom' ? SEGS[me] : them, b = role === 'groom' ? them : SEGS[me], p = points(g, b), w = waivers(g, b, p), total = sum(p);
    return { p, total, waived: w, adjusted: total + w[0] + w[1] };
  });
}

/** Say why each guna scored what it did, in plain words, from this person's side. @param {number} me @param {number} them @param {'groom'|'bride'} role */
export function explain(me, them, role) {
  const M = SEGS[me], T = SEGS[them], g = role === 'groom' ? M : T, b = role === 'groom' ? T : M, p = points(g, b), [c1, c2] = counts(g, b);
  const d = (b.sign - g.sign + 12) % 12, pair = d === 0 ? 'the same sign' : d === 6 ? 'opposite signs' : `a ${Math.min(d + 1, 13 - d)}/${Math.max(d + 1, 13 - d)} pair`;
  const feel = (a, o) => a === o ? 'is the same planet as' : { 1: 'is a friend of', 0: 'is neutral to', '-1': 'is an enemy of' }[regard(a, o)];
  const luck = c => `${c} (${lucky(c) ? 'lucky' : 'unlucky'})`, other = role === 'groom' ? 'bride' : 'groom';
  const row = {
    nadi: [NADIS[M.nadi], NADIS[T.nadi], p[7] ? 'Different nadis score full points.' : 'The same nadi scores nothing.'],
    bhakoot: [SIGNS[M.sign], SIGNS[T.sign], `${pair[0].toUpperCase() + pair.slice(1)} scores ${p[6] ? 'full points' : 'nothing'}.`.replace('signs scores', 'signs score')],
    gana: [GANAS[M.gana], GANAS[T.gana], M.gana === T.gana ? 'The same gana scores full points.' : `A ${GANAS[b.gana]} bride with a ${GANAS[g.gana]} groom scores ${p[5] || 'nothing'}.`],
    maitri: [M.lord, T.lord, M.lord === T.lord ? 'Both Moon signs have the same ruler.' : `${M.lord} ${feel(M.lord, T.lord)} ${T.lord}. ${T.lord} ${feel(T.lord, M.lord)} ${M.lord}.`],
    yoni: [M.yoni, T.yoni, ['Sworn enemies score nothing.', 'An unfriendly pair scores 1.', 'A neutral pair scores 2.', 'A friendly pair scores 3.', 'The same animal scores full points.'][p[3]]],
    tara: [STARS[M.star], STARS[T.star], `Counting bride to groom gives ${luck(c1)}. Counting back gives ${luck(c2)}. Each lucky count scores 1.5.`],
    vashya: [GROUPS[M.group], GROUPS[T.group], M.group === T.group ? 'The same group scores full points.' : `A ${GROUPS[b.group].toLowerCase()} sign bride with a ${GROUPS[g.group].toLowerCase()} sign groom scores ${p[1] || 'nothing'}.`],
    varna: [M.varna, T.varna, p[0] ? `The groom's sign ranks ${M.varna === T.varna ? 'level with' : 'above'} the bride's, so it scores 1.` : "The groom's sign ranks below the bride's, so it scores nothing."],
  };
  return GUNAS.map(q => ({ ...q, got: p[q.at], you: row[q.key][0], them: row[q.key][1], why: row[q.key][2], other }));
}
/** The word shown on the map for a partner position in one guna. @param {Seg} s @param {string} key */
export const trait = (s, key) => ({ nadi: NADIS[s.nadi], bhakoot: SIGNS[s.sign], gana: GANAS[s.gana], maitri: s.lord, yoni: s.yoni, tara: STARS[s.star], vashya: GROUPS[s.group], varna: s.varna }[key] ?? `${STARS[s.star]} ${s.padas}`);

/** Checks outside the 36 points. @param {number} me @param {number} them */
export function extras(me, them) {
  const a = SEGS[me], b = SEGS[them], x = a.star + 1, y = b.star + 1;
  return { rajju: a.rajju === b.rajju, rajjuNames: [RAJJUS[a.rajju], RAJJUS[b.rajju]], vedha: VEDHA.some(([p, q]) => p === x && q === y || p === y && q === x) };
}
export const BANDS = [{ from: 31, name: 'Excellent' }, { from: 21, name: 'Good' }, { from: 17, name: 'Moderate' }, { from: 0, name: 'Low' }];
export const band = v => (BANDS.find(b => v >= b.from) ?? BANDS[3]).name;

/** Moon timeline: when each segment starts, in Unix seconds. */
export class Timeline {
  /** @param {{start:number, first:number, gaps:number[]}} d */
  constructor(d) {
    this.first = d.first; this.n = d.gaps.length; this.t = new Float64Array(this.n + 1); this.t[0] = d.start;
    for (let i = 0; i < this.n; i++) this.t[i + 1] = this.t[i] + d.gaps[i];
  }
  get from() { return this.t[0]; }
  get to() { return this.t[this.n]; }
  seg(i) { return (this.first + i) % 38; }
  /** Index of the window that holds time s. */
  find(s) {
    if (!(s >= this.from && s < this.to)) throw new RangeError('time outside the Moon data');
    let a = 0, b = this.n; while (b - a > 1) { const m = (a + b) >> 1; this.t[m] <= s ? a = m : b = m; } return a;
  }
  /** Moon's sidereal longitude, straight-line between the two nearest crossings (display only). */
  lon(s) { const i = this.find(s), g = SEGS[this.seg(i)]; return g.from + (s - this.t[i]) / (this.t[i + 1] - this.t[i]) * (g.to - g.from); }
}

/* ---- calendar days as plain integers (days since 1 Jan 1970), so no browser time zone can leak in ---- */
export const dayOf = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const ymd = n => { const x = new Date(n * 864e5); return [x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()]; };
/** Add whole years. 29 February becomes 28 February in a short year. */
export const addYears = (n, k) => { const [y, m, d] = ymd(n); return dayOf(y + k, m, Math.min(d, ymd(dayOf(y + k, m + 1, 1) - 1)[2])); };

export const LIMITS = { firstBirth: dayOf(1961, 1, 1), firstDay: dayOf(1956, 1, 1), lastDay: dayOf(2020, 12, 30), adult: 18, span: 5 };
/** Days shown for a birth: 5 years each side, never before the data starts and never anyone under 18 today. @param {number} birth @param {number} today */
export function rangeFor(birth, today) {
  const want = addYears(birth, LIMITS.span), adult = addYears(today, -LIMITS.adult), last = Math.min(want, adult, LIMITS.lastDay);
  return { first: Math.max(addYears(birth, -LIMITS.span), LIMITS.firstDay), last, cut: last < want };
}
/** Is this a birth the app can take? Returns '' or the reason. */
export function birthProblem(birth, today) {
  if (!Number.isFinite(birth)) return 'Enter a full date.';
  if (birth < LIMITS.firstBirth) return 'Dates start at 1 January 1961.';
  if (birth > Math.min(addYears(today, -LIMITS.adult), LIMITS.lastDay)) return 'This is for adults. Enter a birth date at least 18 years ago.';
  return '';
}
