import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHtml } from '../build.mjs';

test('הקובץ היחיד עומד בפני עצמו: בלי מודולים ובלי קבצים חיצוניים', () => {
  const html = buildHtml();
  assert.doesNotMatch(html, /^\s*(import|export)\b/m);
  assert.doesNotMatch(html, /<link\b|<script[^>]+(src|type)=|https?:\/\//);
  assert.equal(html.match(/<\/script>/g).length, 1);
});
