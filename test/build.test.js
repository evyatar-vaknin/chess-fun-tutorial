import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildAppHtml, buildHtml } from '../build.mjs';

test('the single file is self-contained: no modules and no external files', () => {
  const html = buildHtml();
  assert.doesNotMatch(html, /^\s*(import|export)\b/m);
  assert.doesNotMatch(html, /<link\b|<script[^>]+(src|type)=|https?:\/\//);
  assert.equal(html.match(/<\/script>/g).length, 1);
});

test('the page itself holds the version number, in two parts', () => {
  for (const html of [buildHtml(), buildAppHtml()]) assert.match(html, /<div id="version">\d+\.\d+<\/div>/);
});

test('every file the installed app names exists', () => {
  const app = new URL('../src/web/app/', import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL('manifest.webmanifest', app), 'utf8'));
  const cached = readFileSync(new URL('sw.js', app), 'utf8').match(/FILES = \[(.*)\]/)[1].match(/[^' ,]+/g);
  const html = buildAppHtml();
  const linked = [...html.matchAll(/<link[^>]+href="([^"]+)"|register\('([^']+)'\)/g)].map(m => m[1] || m[2]);
  assert.equal(linked.length, 3);
  for (const file of [...linked, ...cached.filter(f => f !== './'), ...manifest.icons.map(i => i.src)]) {
    assert.ok(existsSync(new URL(file, app)), file);
  }
});
