// @ts-check
/** One colour scale for everything. Total scores sit at fixed anchors out of 36; a single guna uses the same scale by share of its points. */
const RAMP = {
  light: [[3.5,'#96102a'],[9.5,'#cf2f2c'],[13,'#ea6242'],[16.5,'#f2914f'],[17.4,'#f7bd35'],[20.4,'#fbdc4a'],[21.4,'#b4da62'],[24.5,'#85c653'],[26.5,'#5bb34d'],[29,'#2f9848'],[33.5,'#157539'],[36,'#004425']],
  dark: [[3.5,'#a01a33'],[9.5,'#d13a35'],[13,'#e86a4a'],[16.5,'#ee9455'],[17.4,'#f1ba3c'],[20.4,'#f4d64f'],[21.4,'#b2d866'],[24.5,'#88c65a'],[26.5,'#63b556'],[29,'#41a357'],[33.5,'#1f8245'],[36,'#086236']],
};
const BLUE = [[21.4,'#cfe6ee'],[24.5,'#9acbe2'],[26.5,'#6db0d8'],[29,'#3d8dc4'],[33.5,'#1c62a5'],[36,'#082f68']];
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, gam = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rgb = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
const lab = h => { const [r, g, b] = rgb(h), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
const hex = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return '#' + [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => Math.round(clamp(gam(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join(''); };
export const luminance = h => { const [r, g, b] = rgb(h); return .2126 * r + .7152 * g + .0722 * b; };
/** Pure black or white, whichever reads better. Between them every fill clears 4.5 to 1. */
export const inkOn = h => { const l = luminance(h); return 1.05 / (l + .05) > (l + .05) / .05 ? '#ffffff' : '#000000'; };
/** Where a guna's share of points sits on the 36 scale: none red, half yellow, all green. */
export const shareToScale = f => f <= 0 ? 8 : f <= .5 ? 14 + (f / .5) * 5.2 : 21.4 + (f - .5) / .5 * 11;
/** @param {'light'|'dark'} theme @param {boolean} blue */
export function palette(theme, blue) {
  let r = RAMP[theme]; if (blue) r = r.filter(x => x[0] < 21).concat(BLUE);
  const stops = r.map(([v, h]) => [v, lab(/** @type {string} */(h))]), memo = new Map();
  const total = v => { let c = memo.get(v); if (!c) { let i = 1; while (i < stops.length - 1 && stops[i][0] < v) i++; const [a, x] = stops[i - 1], [b, y] = stops[i], k = clamp((v - a) / (b - a), 0, 1); memo.set(v, c = hex(x.map((q, j) => q + (y[j] - q) * k))); } return c; };
  return { total, share: f => total(shareToScale(f)) };
}
