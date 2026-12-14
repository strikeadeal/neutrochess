// Serves dist/ under /neutrochess/ exactly like GitHub Pages does, for local and e2e testing.
//   node tools/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const dist = process.env.DIST || new URL('../dist/', import.meta.url).pathname, base = '/neutrochess/';
const types = { '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.argv[2] || process.env.PORT || 4173);

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/' || url.pathname === '/neutrochess') { res.writeHead(301, { location: base }); return res.end(); }
  if (!url.pathname.startsWith(base)) { res.writeHead(404); return res.end('not found'); }
  let p = normalize(decodeURIComponent(url.pathname.slice(base.length)));
  if (p.startsWith('..')) { res.writeHead(400); return res.end(); }
  if (p === '.' || p.endsWith('/')) p = join(p, 'index.html');
  try {
    const body = await readFile(join(dist, p));
    res.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); // like Pages
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
