// מרכיב מ-src קובץ HTML יחיד, dist/chess.html, שנפתח בלחיצה כפולה בלי שרת.
// הרצה: npm run build
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(ROOT, 'src/web');
const IMPORT = /^import \{[^}]*\} from '(\.[^']+)';\n/gm;

// אוסף את המודולים לפי סדר התלות ומוריד את ה-import וה-export, כי הכול נכנס לאותו קובץ.
// נתמכים רק import { a, b } from './file.js' ו-export const. כל צורה אחרת עוצרת את הבנייה
function collect(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);
  const source = readFileSync(file, 'utf8');
  const needed = [...source.matchAll(IMPORT)].map(m => collect(resolve(dirname(file), m[1]), seen)).join('');
  const body = source.replace(IMPORT, '').replace(/^export const /gm, 'const ');
  const left = body.match(/^\s*(import|export)\b.*/m);
  if (left) throw new Error(`${file}: צורה שהבנייה לא תומכת בה: ${left[0].trim()}`);
  return needed + body + '\n';
}

function swap(html, tag, content) {
  if (!html.includes(tag)) throw new Error(`index.html: חסר ${tag}`);
  return html.replace(tag, () => content);
}

export function buildHtml() {
  const script = `(() => {\n'use strict';\n${collect(resolve(WEB, 'game.js'))}})();`;
  new Function(script);                 // שגיאת תחביר, למשל שם שמוגדר בשני קבצים, תעצור כאן ולא אצל הילד
  let html = readFileSync(resolve(WEB, 'index.html'), 'utf8');
  html = swap(html, '<link rel="stylesheet" href="style.css">', `<style>\n${readFileSync(resolve(WEB, 'style.css'), 'utf8')}</style>`);
  return swap(html, '<script type="module" src="game.js"></script>', `<script>\n${script}\n</script>`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(resolve(ROOT, 'dist'), { recursive: true });
  writeFileSync(resolve(ROOT, 'dist/chess.html'), buildHtml());
  console.log('dist/chess.html');
}
