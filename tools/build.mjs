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
// Every chunk main.js reaches through static imports: preloading them in <head> fetches all at once instead of one
// import level per round trip (dynamic imports stay lazy).
const pre = new Set();
(function walk(f) { for (const i of outs[f].imports) if (i.kind === 'import-statement' && !pre.has(i.path)) { pre.add(i.path); walk(i.path); } })(main);

// The data pack downloads while the scripts load: data.js fetches the same URLs and gets these responses.
const MANIFEST = 'manifest.v2.json';   // the layout's version, as in data.js and bake.py
const pack = [MANIFEST, ...JSON.parse(fs.readFileSync(path.join(root, 'data', MANIFEST), 'utf8')).files.map((x) => x.name)];

// Assets resolve against the page, so they must load as './assets/...' (never import.meta.url).
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '')
  .replace('./src/main.js', './' + path.relative('dist', main))
  .replace(/<link rel="preload" href="\.\/data\/.*\n/g, '')
  .replace('</head>', () => {
    const endpoint = process.env.MULTIPLAYER_SERVER || '';
    if (endpoint && !/^https:\/\/[^"<>\s]+$/.test(endpoint)) throw new Error('MULTIPLAYER_SERVER must be an HTTPS URL');
    const links = pack.map((f) => '<link rel="preload" href="./data/' + f + '" as="fetch" crossorigin>\n').join('')
      + [...pre].map((f) => '<link rel="modulepreload" href="./' + path.relative('dist', f) + '">\n').join('');
    return '<meta name="multiplayer-server" content="' + endpoint + '">\n' + links + '</head>';
  });
if (html.includes('importmap') || html.includes('./src/main.js')) throw new Error('index.html rewrite failed');
fs.writeFileSync(path.join(dist, 'index.html'), html);

const region = /data\/([\w.]+)/.exec(fs.readFileSync(path.join(root, 'src/regions/downtown.data.js'), 'utf8'))[1];   // fetched while you play: not preloaded
for (const f of [...pack, region]) fs.cpSync(path.join(root, 'data', f), path.join(dist, 'data', f));
if (fs.existsSync(path.join(root, 'assets'))) fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

// Cache headers live in the root vercel.json; copy them for deploys made straight from dist/.
const { headers } = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
fs.writeFileSync(path.join(dist, 'vercel.json'), JSON.stringify({ headers }, null, 2));

const js = Object.entries(outs).reduce((s, [, o]) => s + o.bytes, 0);
console.log(`dist/ ready: ${Object.keys(outs).length} js files (${pre.size} modulepreloaded), ${(js / 1024).toFixed(0)} KB js, entry ${path.basename(main)}`);
