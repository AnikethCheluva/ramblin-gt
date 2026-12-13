// Tiny static server with no-cache headers so edits show on reload.
// node tools/serve.mjs [port] [root]
import http from 'node:http';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(process.argv[3] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const port = Number(process.argv[2]) || 5173;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.bin': 'application/octet-stream', '.gz': 'application/octet-stream', '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg', '.glb': 'model/gltf-binary', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

let colyseusBundle;
http.createServer(async (req, res) => {
  if (req.url === '/__colyseus.js') {
    try {
      colyseusBundle ||= build({ entryPoints: ['@colyseus/sdk'], bundle: true, format: 'esm', platform: 'browser', write: false })
        .then((result) => result.outputFiles[0].contents);
      const contents = await colyseusBundle;
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(contents);
    } catch (error) {
      colyseusBundle = null;
      res.writeHead(500);
      return res.end(String(error));
    }
  }
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(root, p);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(file).pipe(res);
  });
}).listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://localhost:${port}`));
