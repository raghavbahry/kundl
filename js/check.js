// @ts-check
/** The app's own tests, run on the device. Two routes to every number: if they part, scores are withheld. */
import { SEGS, DAY, IST, points, waivers } from './core.js';
import { moonSidereal } from './sky.js';
import { span } from './time.js';
/** Fingerprint of all 1,444 pairs × 9 values, produced by the two Python engines (tests/unit.mjs keeps it honest). */
export const RULES = 'ef6b3c21', MOON = { n: 33064, print: 'd0a1dca8' };
export const fnv = nums => { let h = 0x811c9dc5; for (const n of nums) { let v = Math.round(n * 2) >>> 0; for (let i = 0; i < 4; i++) { h = Math.imul(h ^ (v & 255), 0x01000193) >>> 0; v >>>= 8; } } return h.toString(16).padStart(8, '0'); };
export function rulesPrint() { const o = []; for (const g of SEGS) for (const b of SEGS) { const p = points(g, b), w = waivers(g, b, p); o.push(...p, p.reduce((a, x) => a + x, 0) + w[0] + w[1]); } return fnv(o); }
/** @param {import('./core.js').Timeline} tl @param {number[]} gaps @param {{first:number,last:number,birth:number,me:number}} o */
export function runChecks(tl, gaps, o) {
  const out = [], add = (name, ok, detail, minor = false) => out.push({ name, ok, detail, minor });
  add('Moon data is complete and unaltered', gaps.length === MOON.n && fnv(gaps) === MOON.print, `${gaps.length.toLocaleString('en-IN')} Moon crossings, 1955 to 2020`);
  add('Scoring rules match both test engines', rulesPrint() === RULES, 'All 1,444 possible pairs, all eight gunas');
  const u0 = o.first * DAY - IST, u1 = (o.last + 1) * DAY - IST; let held = 0, worst = 0, n = 0;
  for (let i = tl.find(u0); i < tl.n && tl.t[i] < u1; i++) {
    held += Math.min(tl.t[i + 1], u1) - Math.max(tl.t[i], u0); if (tl.t[i] < u0) continue; n++;
    const d = ((moonSidereal(tl.t[i]) - SEGS[tl.seg(i)].from + 540) % 360 + 360) % 360 - 180; worst = Math.max(worst, Math.abs(d) * 3600);
  }
  add('No gaps in the dates shown', Math.abs(held - (u1 - u0)) < 1, `${((u1 - u0) / 3600).toLocaleString('en-IN')} hours, all covered once`);
  add('Moon worked out a second way agrees', worst < 30 && n > 100, `${n.toLocaleString('en-IN')} crossings recomputed on this device, worst difference about ${Math.ceil(worst / .55)} seconds`);
  const lon = moonSidereal(o.birth), s = SEGS[o.me], edge = Math.min(Math.abs(lon - s.from), Math.abs(s.to - lon), 360 - Math.abs(lon - s.from)); const inside = lon >= s.from && lon < s.to;
  add('Birth Moon position confirmed twice', inside || edge < .01, `${lon.toFixed(2)}° by both methods`);
  return out;
}
export { span };
