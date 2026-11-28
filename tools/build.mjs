// Copies src/ to dist/ and stamps a content hash into the service worker and app,
// so every change to any file produces a new version that installed apps pick up.
import { createHash } from 'node:crypto';
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname, src = join(root, 'src'), dist = join(root, 'dist');
const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));

rmSync(dist, { recursive: true, force: true });
cpSync(src, dist, { recursive: true });
const files = walk(dist).map((f) => relative(dist, f)).filter((f) => f !== 'sw.js').sort();
// Manifest-only icons are fetched by the OS at install time, not by the offline app.
const precache = files.filter((f) => !/^icons\/icon-(192|512|maskable-512)\.png$/.test(f) && f !== '.nojekyll');
const hash = createHash('sha256');
for (const f of [...files, 'sw.js']) hash.update(f).update(readFileSync(join(dist, f)));
const version = hash.digest('hex').slice(0, 10);

const stamp = (f, pairs) => {
  let s = readFileSync(join(dist, f), 'utf8');
  for (const [a, b] of pairs) { if (!s.includes(a)) throw new Error(`${a} missing in ${f}`); s = s.replaceAll(a, b); }
  writeFileSync(join(dist, f), s);
};
stamp('sw.js', [['__VERSION__', version], ['__FILES__', JSON.stringify(precache.map((f) => './' + f))]]);
stamp('app.js', [['__VERSION__', version]]);
writeFileSync(join(dist, '.nojekyll'), '');
console.log(`built dist/ version ${version} (${files.length + 1} files)`);
