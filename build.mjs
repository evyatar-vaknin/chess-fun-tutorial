// Builds two things from src:
// - dist/chess.html, a single file that opens with a double click and no server
// - dist/site/, the same game as an app that can be installed from a web address
// Run: npm run build
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(ROOT, 'src/web');
const IMPORT = /^import \{[^}]*\} from '(\.[^']+)';\n/gm;

// Collects the modules in dependency order and strips import and export, since everything goes into one file.
// Only import { a, b } from './file.js', export const and export function are supported. Any other form stops the build
function collect(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);
  const source = readFileSync(file, 'utf8');
  const needed = [...source.matchAll(IMPORT)].map(m => collect(resolve(dirname(file), m[1]), seen)).join('');
  const body = source.replace(IMPORT, '').replace(/^export (const|function) /gm, '$1 ');
  const left = body.match(/^\s*(import|export)\b.*/m);
  if (left) throw new Error(`${file}: unsupported by the build: ${left[0].trim()}`);
  return needed + body + '\n';
}

function swap(html, tag, content) {
  if (!html.includes(tag)) throw new Error(`index.html: missing ${tag}`);
  return html.replace(tag, () => content);
}

export function buildHtml() {
  const script = `(() => {\n'use strict';\n${collect(resolve(WEB, 'game.js'))}})();`;
  new Function(script);                 // A syntax error, such as a name defined in two files, stops here and not on the device
  let html = readFileSync(resolve(WEB, 'index.html'), 'utf8');
  html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>\n${readFileSync(resolve(WEB, 'style.css'), 'utf8')}</style>`);
  return swap(html, '<script type="module" src="game.js"></script>', `<script>\n${script}\n</script>`);
}

// The same page, plus what the browser needs to install it and open it without internet
const APP_HEAD = `<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
</head>`;
const APP_SCRIPT = `<script>
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // Ask to keep the progress
</script>
</body>`;
export const buildAppHtml = () => swap(swap(buildHtml(), '</head>', APP_HEAD), '</body>', APP_SCRIPT);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const site = resolve(ROOT, 'dist/site');
  rmSync(site, { recursive: true, force: true });
  mkdirSync(site, { recursive: true });
  writeFileSync(resolve(ROOT, 'dist/chess.html'), buildHtml());
  cpSync(resolve(WEB, 'app'), site, { recursive: true });
  writeFileSync(resolve(site, 'index.html'), buildAppHtml());
  console.log('dist/chess.html\ndist/site/');
}
