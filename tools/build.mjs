// Production build into dist/: esbuild bundles src/ into a few content-hashed files, then the page, the data pack and
// assets/ are copied beside it.
// node tools/build.mjs        then check it with: node tools/serve.mjs 5174 dist
//
// A first visit loads about 18 files, and a release changes as few of them as it can:
//   three-*   three.js alone, the parts src/ names; only a three.js name new to src/ changes it
//   c-*       the code that several packs use (look.js, the geometry kits), one file
//   c-*       packs of PACK modules or landmarks in the order of main.js and landmarks/index.js: add new ones at the end
//   main-*    the rest
//   c-*       what loads later (rooms, trains, the Baja course, the multiplayer kit), one file each
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });

const PACK = 10, opts = { absWorkingDir: root, outdir: 'dist/js', bundle: true, format: 'esm', minify: true, target: 'es2022', legalComments: 'none', metafile: true, logLevel: 'warning' };
const THREE = ['three', 'three/addons/utils/BufferGeometryUtils.js'];
// three.js keeps only what src/ names (`THREE.X`, `import { X } from 'three...'`): 45 KB of the boot, gzipped. A name used any
// other way (`THREE[k]`, `const { X } = THREE`) is not seen: write it as `THREE.X`. A name three does not have fails the build.
const used = THREE.map(() => new Set());
(function scan(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { scan(f); continue; }
    if (!f.endsWith('.js')) continue;
    const text = fs.readFileSync(f, 'utf8');
    for (const [, n] of text.matchAll(/\bTHREE\.([A-Z]\w*)/g)) used[0].add(n);
    for (const [, list, m] of text.matchAll(/import \{([^}]*)\} from '(three[^']*)'/g)) list.split(',').map((s) => s.trim().split(/\s+as\s+/)[0]).filter(Boolean).forEach((n) => used[THREE.indexOf(m)].add(n));
  }
})(path.join(root, 'src'));
const three = path.basename(Object.keys((await build({ ...opts, stdin: { contents: THREE.map((m, i) => `export { ${[...used[i]].sort().join(', ')} } from '${m}';`).join(''), resolveDir: root }, entryNames: 'three-[hash]' })).metafile.outputs)[0]);

const main = 'src/main.js', LISTS = [main, 'src/landmarks/index.js'];   // the files whose import() calls all run at boot,
const AFTER = ['src/regions/regions.js', 'src/modules/outer_roads.js', 'src/core/shelf.js', 'src/modules/paint.js'];   // but for these: they come while you play (the shelf: phones; paint: the battle royale's pin)
const app = { ...opts, entryPoints: [main], splitting: true, entryNames: '[name]-[hash]', chunkNames: 'c-[hash]' };
const keepThree = { name: 'three', setup(b) { b.onResolve({ filter: /^three/ }, (a) => (THREE.includes(a.path) ? { path: './' + three, external: true } : null)); } };

// Who imports what: shared is all that the boot needs and more than one pack (or a later part) uses.
const { inputs } = (await build({ ...app, write: false, plugins: [keepThree] })).metafile;
const calls = (f) => inputs[f].imports.filter((i) => i.kind === 'dynamic-import' && i.path.startsWith('src/')).map((i) => i.path);
const packs = LISTS.flatMap((f) => { const a = calls(f).filter((c) => !AFTER.includes(c)); return Array.from({ length: Math.ceil(a.length / PACK) }, (_, i) => a.slice(i * PACK, (i + 1) * PACK)); });
const later = Object.keys(inputs).filter((f) => !LISTS.includes(f)).flatMap(calls).concat(AFTER);
const users = new Map();
for (const roots of [[main], ...packs, ...later.map((f) => [f])]) {
  const seen = new Set();
  (function walk(list) { for (const f of list) if (inputs[f] && !seen.has(f)) { seen.add(f); walk(inputs[f].imports.filter((i) => i.kind === 'import-statement').map((i) => i.path)); } })(roots);
  for (const f of seen) users.set(f, (users.get(f) || []).concat(later.includes(roots[0]) ? 'later' : 'boot'));
}
const shared = [...users].filter(([f, u]) => f.startsWith('src/') && u.length > 1 && u.includes('boot')).map(([f]) => f).sort();

// esbuild puts all files with the same users into one chunk, so every pack imports all of shared.
const js = (f) => JSON.stringify('./' + f), useShared = shared.map((f) => `import ${js(f)};`).join('');
const name = (f) => path.basename(f, '.js');
// Also no spaces or line ends round { } ; in the rules themselves, outside the ${...} in them (the SVGs there keep theirs).
function tightCss(t) {
  let out = '', css = '', depth = 0;
  for (let k = 0; k < t.length; k++) {
    if (!depth && t[k] === '$' && t[k + 1] === '{') { out += css.replace(/\s*([{};])\s*/g, '$1'); css = ''; depth = 1; out += '${'; k++; continue; }
    if (depth) { if (t[k] === '{') depth++; else if (t[k] === '}') depth--; out += t[k]; continue; }
    css += t[k];
  }
  return out + css.replace(/\s*([{};])\s*/g, '$1');
}
const packer = { name: 'packs', setup(b) {
  b.onLoad({ filter: /\.js$/, namespace: 'file' }, (a) => {
    const file = path.relative(root, a.path);
    if (!file.startsWith('src/')) return null;
    let text = fs.readFileSync(a.path, 'utf8');
    // The stylesheet's comments and indents are for people (3 KB of the boot, gzipped): the page gets it without them.
    if (file === 'src/ui/style.js') { const i = text.indexOf('String.raw`'); text = text.slice(0, i) + tightCss(text.slice(i).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n\s*/g, '\n').replace(/([;:,]) +/g, '$1')); }
    const contents = text.replace(/\bimport\('(\.[^']+)'\)/g, (_, p) => {
      const f = path.relative(root, path.resolve(path.dirname(a.path), p)), i = packs.findIndex((k) => k.includes(f));
      return i >= 0 && LISTS.includes(file) ? `import('pack:${i}').then((m) => m.${name(f)})` : `import('pack:${f}').catch(rbGone)`;   // rbGone: index.html
    });
    return { contents: (file === main ? useShared.replaceAll('"./src/', '"./') : '') + contents };
  });
  b.onResolve({ filter: /^pack:/ }, (a) => ({ path: a.path.slice(5), namespace: 'pack' }));
  b.onLoad({ filter: /.*/, namespace: 'pack' }, ({ path: p }) => ({ resolveDir: root, contents: useShared + (packs[p] ? packs[p].map((f) => `export * as ${name(f)} from ${js(f)};`).join('') : `export * from ${js(p)};`) }));
} };
const outs = (await build({ ...app, plugins: [keepThree, packer] })).metafile.outputs;
const entry = Object.keys(outs).find((f) => outs[f].entryPoint === main);
// Every file of the boot is preloaded in <head>: they all start at once instead of one import level per round trip.
const pre = new Set(['dist/js/' + three]);
for (const start of Object.keys(outs).filter((f) => f === entry || /^pack:\d+$/.test(outs[f].entryPoint))) {
  (function walk(f) { if (f !== entry) pre.add(f); for (const i of outs[f].imports) if (i.kind === 'import-statement' && !i.external && !pre.has(i.path)) walk(i.path); })(start);
}

// The data files get their hash in the name, so they can be cached for good, and the page carries the manifest.
// They download while the scripts load: data.js fetches the same URLs and gets these responses.
const MANIFEST = 'manifest.v2.json';   // the layout's version, as in data.js and bake.py
const pack = JSON.parse(fs.readFileSync(path.join(root, 'data', MANIFEST), 'utf8'));
for (const f of pack.files) {
  const bytes = fs.readFileSync(path.join(root, 'data', f.name));
  f.name = f.name.replace('.', `-${createHash('sha256').update(bytes).digest('hex').slice(0, 8)}.`);
  fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'data', f.name), bytes);
}

// Assets resolve against the page, so they must load as './assets/...' (never import.meta.url).
const endpoint = process.env.MULTIPLAYER_SERVER || '';
if (endpoint && !/^https:\/\/[^"<>\s;,]+$/.test(endpoint)) throw new Error('MULTIPLAYER_SERVER must be an HTTPS URL');
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>\n/, '')
  .replace('./src/main.js', './' + path.relative('dist', entry))
  .replace(/<link rel="preload" href="\.\/data\/.*\n/g, '')
  .replace('</head>', () => {
    const links = `<script type="application/json" id="pack">${JSON.stringify(pack)}</script>\n`
      + pack.files.map((f) => '<link rel="preload" href="./data/' + f.name + '" as="fetch" crossorigin>\n').join('')
      + [...pre].map((f) => '<link rel="modulepreload" href="./' + path.relative('dist', f) + '">\n').join('');
    return '<meta name="multiplayer-server" content="' + endpoint + '">\n' + links + '</head>';
  });
if (html.includes('importmap') || html.includes('./src/main.js')) throw new Error('index.html rewrite failed');

// What the page may run and whom it may talk to: its own files, its own inline scripts (by hash, so a changed one needs no
// care here) and the multiplayer server. Without one the page is for this machine only, where the server has any port.
const sha = (text) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
const inline = [...html.matchAll(/<script(?: id="[\w-]+")?>([\s\S]*?)<\/script>/g)].map((m) => sha(m[1])), handlers = [...html.matchAll(/<[^<>]* on\w+="([^"]*)"/g)].map((m) => sha(m[1]));
const csp = [`default-src 'self'`, `script-src 'self' 'unsafe-hashes' ${[...inline, ...handlers].join(' ')}`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `font-src 'self'`,
  `connect-src 'self' ${endpoint ? `${new URL(endpoint).origin} ${new URL(endpoint).origin.replace('https', 'wss')}` : 'http://localhost:* ws://localhost:*'}`, `object-src 'none'`, `base-uri 'none'`, `form-action 'none'`].join('; ');
html = html.replace('<meta charset="utf-8">', (tag) => `${tag}\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
if (!html.includes('Content-Security-Policy')) throw new Error('index.html has no charset line to put the security policy after');
fs.writeFileSync(path.join(dist, 'index.html'), html);

for (const r of ['downtown', 'eastside']) {   // fetched while you play: not preloaded
  const region = /data\/([\w.]+)/.exec(fs.readFileSync(path.join(root, `src/regions/${r}.data.js`), 'utf8'))[1];
  fs.cpSync(path.join(root, 'data', region), path.join(dist, 'data', region));
}
if (fs.existsSync(path.join(root, 'assets'))) fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

// Cache headers live in the root vercel.json; copy them for deploys made straight from dist/.
const { headers } = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
fs.writeFileSync(path.join(dist, 'vercel.json'), JSON.stringify({ headers }, null, 2));

console.log(`dist/ ready: ${Object.keys(outs).length + 1} js files, ${pre.size + 1} of them at boot, entry ${path.basename(entry)}`);
