// Writes a hash of every shipped file into sw.js, so phones know when there is a new version. `--check` only tests it.
import { readFileSync, writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const at = f => new URL(`../${f}`, import.meta.url), sw = readFileSync(at('sw.js'), 'utf8'), files = [...sw.match(/FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './');
const h = createHash('sha256'); for (const f of files) h.update(f).update(readFileSync(at(f))); h.update(sw.replace(/VERSION = '[^']*'/, '')); const v = h.digest('hex').slice(0, 12), now = sw.match(/VERSION = '([^']*)'/)[1];
if (process.argv.includes('--check')) { if (v !== now) { console.error(`sw.js is stale: ${now}, should be ${v}. Run node tools/stamp.mjs`); process.exit(1); } console.log(`sw.js is current: ${v}`); } else { writeFileSync(at('sw.js'), sw.replace(/VERSION = '[^']*'/, `VERSION = '${v}'`)); console.log(v); }
