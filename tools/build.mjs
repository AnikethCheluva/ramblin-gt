// Production build into dist/: esbuild bundles src/ (split on the dynamic module and landmark imports,
// content-hashed names), then the page, the data pack and assets/ are copied beside it.
// node tools/build.mjs        then check it with: node tools/serve.mjs 5174 dist
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });

const r = await build({
  absWorkingDir: root, entryPoints: ['src/main.js'], outdir: 'dist/js',
  bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022',
  entryNames: '[name]-[hash]', chunkNames: 'c-[hash]', legalComments: 'none', metafile: true, logLevel: 'warning',
});
const outs = r.metafile.outputs;
const main = Object.keys(outs).find((f) => outs[f].entryPoint === 'src/main.js');

// Assets resolve against the page, so they must load as './assets/...' (never import.meta.url).
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '')
  .replace('./src/main.js', './' + path.relative('dist', main))
  .replace('</head>', () => {
    const endpoint = process.env.MULTIPLAYER_SERVER || '';
    if (endpoint && !/^https:\/\/[^"<>\s]+$/.test(endpoint)) throw new Error('MULTIPLAYER_SERVER must be an HTTPS URL');
    return '<meta name="multiplayer-server" content="' + endpoint + '">\n</head>';
  });
if (html.includes('importmap') || html.includes('./src/main.js')) throw new Error('index.html rewrite failed');
fs.writeFileSync(path.join(dist, 'index.html'), html);

const pack = JSON.parse(fs.readFileSync(path.join(root, 'data/manifest.json'), 'utf8'));
for (const f of ['manifest.json', ...pack.files.map((x) => x.name)]) fs.cpSync(path.join(root, 'data', f), path.join(dist, 'data', f));
if (fs.existsSync(path.join(root, 'assets'))) fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

// Hashed bundles never change, so the CDN may keep them forever; everything else revalidates.
fs.writeFileSync(path.join(dist, 'vercel.json'), JSON.stringify({
  headers: [{ source: '/js/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }],
}, null, 2));

const js = Object.entries(outs).reduce((s, [, o]) => s + o.bytes, 0);
console.log(`dist/ ready: ${Object.keys(outs).length} js files, ${(js / 1024).toFixed(0)} KB js, entry ${path.basename(main)}`);
