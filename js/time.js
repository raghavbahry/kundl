// @ts-check
/** Dates, clocks and time zones. Days are integers since 1 Jan 1970; minutes are 0-1439. */
import { DAY, IST, ymd, dayOf } from './core.js';
export const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], WK = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const p2 = n => String(n).padStart(2, '0');
export const clock = m => { m = ((Math.floor(m) % 1440) + 1440) % 1440; const h = Math.floor(m / 60); return `${h % 12 || 12}:${p2(m % 60)} ${h < 12 ? 'am' : 'pm'}`; };
export const weekday = n => WK[((n + 4) % 7 + 7) % 7];
export const longDate = (n, w = false) => { const [y, m, d] = ymd(n); return `${w ? weekday(n) + ' ' : ''}${d} ${MON[m - 1]} ${y}`; };
export const shortDate = n => { const [, m, d] = ymd(n); return `${d} ${MON[m - 1]}`; };
export const toISO = n => { const [y, m, d] = ymd(n); return `${y}-${p2(m)}-${p2(d)}`; };
export const fromISO = s => { const q = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s); if (!q) return NaN; const n = dayOf(+q[1], +q[2], +q[3]); return toISO(n) === s ? n : NaN; };
export const toHM = m => `${p2(Math.floor(m / 60))}:${p2(Math.floor(m % 60))}`;
export const fromHM = s => { const q = /^(\d\d):(\d\d)/.exec(s); return q && +q[1] < 24 && +q[2] < 60 ? +q[1] * 60 + +q[2] : NaN; };
export const span = s => { const m = Math.round(s / 60), h = Math.floor(m / 60); return h ? `${h} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`; };
export const todayLocal = () => { const d = new Date(); return dayOf(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
export const ageOn = (birth, today) => { const [y, m, d] = ymd(birth), [Y, M, D] = ymd(today); return Y - y - (M < m || M === m && D < d ? 1 : 0); };
/** India time <-> Unix */
export const istUnix = (day, min) => day * DAY + min * 60 - IST;
export const unixIst = u => { const s = u + IST, day = Math.floor(s / DAY); return { day, min: (s - day * DAY) / 60 }; };

const formats = new Map();
/** Seconds a zone was ahead of UTC at a moment, from the browser's own time zone history. */
export function offsetAt(zone, unix) {
  if (zone === 'Asia/Kolkata') return IST;                    // one zone, no clock changes, for every date the app takes (1956 on)
  let f = formats.get(zone); if (!f) formats.set(zone, f = new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const v = {}; for (const p of f.formatToParts(new Date(unix * 1e3))) v[p.type] = +p.value;
  return Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second) / 1e3 - unix;
}
/** A wall clock reading in a zone, as Unix time. A reading skipped by a clock change moves forward, as clocks did. */
export function wallUnix(day, min, zone) {
  const w = day * DAY + min * 60, a = w - offsetAt(zone, w - DAY), b = w - offsetAt(zone, w + DAY);
  return b + offsetAt(zone, b) === w && b < a ? b : a + offsetAt(zone, a) === w ? a : b + offsetAt(zone, b) === w ? b : Math.max(a, b);
}
export function unixWall(unix, zone) { const s = unix + offsetAt(zone, unix), day = Math.floor(s / DAY); return { day, min: (s - day * DAY) / 60 }; }
