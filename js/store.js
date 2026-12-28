// @ts-check
/** What the app remembers, on this device only. A damaged or missing store never stops the app: it starts fresh. */
import { dayOf, birthProblem } from './core.js';
const KEY = 'kundl.v1';
/** @typedef {{id:string,label:string,day:number,min:number,city:string,role:'groom'|'bride'}} Person */
/** @type {Person} */
export const SAMPLE = Object.freeze({ id: 'sample', label: 'Sample groom', day: dayOf(1999, 1, 2), min: 721, city: 'New Delhi', role: 'groom' });
const fresh = () => ({ people: /** @type {Person[]} */ ([]), active: 'sample', prefs: { cb: false, adj: false, city: 'Mumbai', home: 'New Delhi', seen: false } });
/** Keep only what is well formed. @param {any} raw @param {number} today */
export function clean(raw, today) {
  const s = fresh(); if (!raw || typeof raw !== 'object') return s;
  if (Array.isArray(raw.people)) for (const p of raw.people.slice(0, 50)) {
    if (p && typeof p.id === 'string' && p.id !== 'sample' && Number.isInteger(p.day) && !birthProblem(p.day, today) && Number.isInteger(p.min) && p.min >= 0 && p.min < 1440)
      s.people.push({ id: p.id.slice(0, 40), label: String(p.label ?? '').slice(0, 40), day: p.day, min: p.min, city: String(p.city ?? SAMPLE.city).slice(0, 60), role: p.role === 'bride' ? 'bride' : 'groom' });
  }
  if (s.people.some(p => p.id === raw.active)) s.active = raw.active;
  const q = raw.prefs ?? {}; s.prefs = { cb: q.cb === true, adj: q.adj === true, city: typeof q.city === 'string' ? q.city.slice(0, 60) : 'Mumbai', home: typeof q.home === 'string' ? q.home.slice(0, 60) : SAMPLE.city, seen: q.seen === true };
  return s;
}
export function load(today) { try { return clean(JSON.parse(localStorage.getItem(KEY) ?? 'null'), today); } catch { return fresh(); } }
/** @returns {boolean} whether it was kept */
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify({ people: s.people, active: s.active, prefs: s.prefs })); return true; } catch { return false; } }
