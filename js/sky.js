// @ts-check
/** Independent sky maths. The app's scores come from data/moon.json (JPL). This file works the Moon out again from a published
 *  lunar theory (Meeus, Astronomical Algorithms, ch. 47) so the app can check its own data while it runs. Also: rising sign, for Manglik. */
const R = Math.PI / 180, mod = (a, n) => ((a % n) + n) % n;
/* D, M, M', F, coefficient in 1e-6 degrees */
const TERMS = [0,0,1,0,6288774, 2,0,-1,0,1274027, 2,0,0,0,658314, 0,0,2,0,213618, 0,1,0,0,-185116, 0,0,0,2,-114332, 2,0,-2,0,58793, 2,-1,-1,0,57066, 2,0,1,0,53322, 2,-1,0,0,45758, 0,1,-1,0,-40923, 1,0,0,0,-34720, 0,1,1,0,-30383, 2,0,0,-2,15327, 0,0,1,2,-12528, 0,0,1,-2,10980, 4,0,-1,0,10675, 0,0,3,0,10034, 4,0,-2,0,8548, 2,1,-1,0,-7888, 2,1,0,0,-6766, 1,0,-1,0,-5163, 1,1,0,0,4987, 2,-1,1,0,4036, 2,0,2,0,3994, 4,0,0,0,3861, 2,0,-3,0,3665, 0,1,-2,0,-2689, 2,0,-1,2,-2602, 2,-1,-2,0,2390, 1,0,1,0,-2348, 2,-2,0,0,2236, 0,1,2,0,-2120, 0,2,0,0,-2069, 2,-2,-1,0,2048, 2,0,1,-2,-1773, 2,0,0,2,-1595, 4,-1,-1,0,1215, 0,0,2,2,-1110, 3,0,-1,0,-892, 2,1,1,0,-810, 4,-1,-2,0,759, 0,2,-1,0,-713, 2,2,-1,0,-700, 2,1,-2,0,691, 2,-1,0,-2,596, 4,0,1,0,549, 0,0,4,0,537, 4,-1,0,0,520, 1,0,-2,0,-487, 2,1,0,-2,-399, 0,0,2,-2,-381, 1,1,1,0,351, 3,0,-2,0,-340, 4,0,-3,0,330, 2,-1,2,0,327, 0,2,1,0,-323, 1,1,-1,0,299, 2,0,3,0,294];
/** Seconds between Earth-rotation time and atomic time. */
export function deltaT(y) {
  const t = y - 2000;
  if (y < 1961) { const u = y - 1950; return 29.07 + .407 * u - u * u / 233 + u ** 3 / 2547; }
  if (y < 1986) { const u = y - 1975; return 45.45 + 1.067 * u - u * u / 260 - u ** 3 / 718; }
  if (y < 2005) return 63.86 + .3345 * t - .060374 * t * t + .0017275 * t ** 3 + .000651814 * t ** 4 + .00002373599 * t ** 5;
  return y < 2016 ? 64.69 + (y - 2005) * .29 : 67.9 + Math.min(y - 2016, 5) * .3;
}
const century = unix => { const y = 1970 + unix / 31556952; return (unix + deltaT(y)) / 86400 / 36525 + (2440587.5 - 2451545) / 36525; };
/** Lahiri ayanamsa in degrees: 1956 definition carried by precession. */
export const ayanamsa = T => { const p = t => 5029.0966 * t + 1.11113 * t * t; return 23.245524743 + (p(T) - p((2435553.5 - 2451545) / 36525)) / 3600; };
/** Tropical longitude of the Moon, mean equinox of date, degrees. @param {number} T Julian centuries TT from J2000 */
export function moonTropical(T) {
  const L = 218.3164477 + 481267.88123421 * T - .0015786 * T * T + T ** 3 / 538841 - T ** 4 / 65194e3, D = 297.8501921 + 445267.1114034 * T - .0018819 * T * T + T ** 3 / 545868 - T ** 4 / 113065e3;
  const M = 357.5291092 + 35999.0502909 * T - .0001536 * T * T + T ** 3 / 2449e4, P = 134.9633964 + 477198.8675055 * T + .0087414 * T * T + T ** 3 / 69699 - T ** 4 / 14712e3, F = 93.272095 + 483202.0175233 * T - .0036539 * T * T - T ** 3 / 3526e3 + T ** 4 / 86331e4;
  const E = 1 - .002516 * T - .0000074 * T * T; let s = 3958 * Math.sin((119.75 + 131.849 * T) * R) + 1962 * Math.sin((L - F) * R) + 318 * Math.sin((53.09 + 479264.29 * T) * R);
  for (let i = 0; i < TERMS.length; i += 5) s += TERMS[i + 4] * E ** Math.abs(TERMS[i + 1]) * Math.sin((TERMS[i] * D + TERMS[i + 1] * M + TERMS[i + 2] * P + TERMS[i + 3] * F) * R);
  return mod(L + s / 1e6, 360);
}
/** Sidereal longitude of the Moon at a Unix time, worked out from scratch. */
export const moonSidereal = unix => { const T = century(unix); return mod(moonTropical(T) - ayanamsa(T), 360); };

const sidereal = unix => { const d = unix / 86400 + 2440587.5 - 2451545, T = d / 36525; return mod(280.46061837 + 360.98564736629 * d + .000387933 * T * T, 360); };
/** Rising sign 1-12 at a Unix time and place. */
export function risingSign(unix, lat, lon) {
  const T = century(unix), th = (sidereal(unix) + lon) * R, e = (23.4392911 - .0130042 * T) * R, asc = Math.atan2(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(lat * R) * Math.sin(e))) / R;
  return Math.floor(mod(asc - ayanamsa(T), 360) / 30) + 1;
}
export const MANGLIK_HOUSES = [1, 4, 7, 8, 12];
/** @param {[number,number][]} events Mars sign changes */
export function marsSign(events, unix) { let a = 0, b = events.length; while (b - a > 1) { const m = (a + b) >> 1; events[m][0] <= unix ? a = m : b = m; } return events[a][1]; }
/** Manglik by the common rule: Mars in house 1, 4, 7, 8 or 12 from the rising sign. */
export function manglik(events, unix, lat, lon) { const rise = risingSign(unix, lat, lon), mars = marsSign(events, unix), house = mod(mars - rise, 12) + 1; return { is: MANGLIK_HOUSES.includes(house), house, rise, mars }; }
