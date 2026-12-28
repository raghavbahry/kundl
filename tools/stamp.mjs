// Writes the hash of every shipped file into sw.js, so phones know when there is a new version and can check that they got all of it.
// `--check` changes nothing and fails if sw.js is stale.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { createHash } from 'node:crypto';
const at = f => new URL(`../${f}`, import.meta.url), sha = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
export const files = ['index.html', 'manifest.webmanifest', ...['css', 'js', 'data', 'assets'].flatMap(d => readdirSync(at(d)).filter(f => !f.endsWith('.txt')).sort().map(f => `${d}/${f}`))];
export function stamp(sw, read = f => readFileSync(at(f))) { const list = files.map(f => `'${f}': '${sha(read(f))}'`).join(', '), bare = sw.replace(/FILES = \{.*?\}/s, 'FILES = {}').replace(/VERSION = '[^']*'/, "VERSION = ''"); return bare.replace('FILES = {}', `FILES = { ${list} }`).replace("VERSION = ''", `VERSION = '${sha(bare + list)}'`); }
if (process.argv[1]?.endsWith('stamp.mjs')) { const now = readFileSync(at('sw.js'), 'utf8'), want = stamp(now); if (!process.argv.includes('--check')) writeFileSync(at('sw.js'), want); else if (now !== want) { console.error('sw.js is stale. Run: npm run stamp'); process.exit(1); } console.log(want.match(/VERSION = '([^']*)'/)[1]); }
