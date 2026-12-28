import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CUSTOM } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';

const all = CHAPTERS.flatMap(c => c.levels.map((level, i) => ({ id: c.id + (i + 1), chapter: c.id, n: i + 1, level })));

// שחקן זהיר: אוכל כשבטוח, נמנע ממשבצות מאוימות, ומתקרב למהלך שמאיים על יריב
function play(level, seed) {
  const rnd = Engine.rngFrom(seed);
  let pos = Engine.start(level);
  for (let turn = 0; turn < 300; turn++) {
    const options = pos.filter(p => p.side === 'w').flatMap(p => Engine.movesOf(pos, p)).map(m => {
      const next = Engine.apply(pos, m), risk = Engine.riskySquares(next);
      const lost = next.filter(p => p.side === 'w' && risk.has(p.sq)).length;
      const aimed = next.filter(p => p.side === 'b' && Engine.threatened(next, p.id)).length;
      return { next, score: (m.takes ? 10 : 0) - lost * 20 + aimed + rnd() * 2 };
    });
    if (!options.length) return null;
    pos = options.reduce((a, b) => b.score > a.score ? b : a).next;
    if (Engine.outcome(pos)) return Engine.outcome(pos);
    const r = Engine.reply(pos, rnd);
    if (r) pos = Engine.apply(pos, r);
    if (Engine.outcome(pos)) return Engine.outcome(pos);
  }
  return null;
}

test('שישה פרקים, עשרה שלבים בכל אחד', () => {
  assert.deepEqual(CHAPTERS.map(c => c.id), ['R', 'B', 'N', 'Q', 'P', 'M']);
  for (const c of CHAPTERS) assert.equal(c.levels.length, 10, c.id);
});

test('נתוני השלבים תקינים, ואין מלך על הלוח', () => {
  for (const { id, level } of all) {
    const squares = [...level.pieces.map(p => p.slice(1)), ...level.foes.map(f => f.at)];
    for (const s of squares) assert.match(s, /^[a-h][1-8]$/, id);
    assert.equal(new Set(squares).size, squares.length, `${id}: שני כלים על אותה משבצת`);
    for (const p of level.pieces) assert.match(p[0], /[RBNQ]/, id);
    for (const f of level.foes) {
      assert.ok(['still', 'random', 'flee'].includes(f.move), id);
      assert.ok(f.as === undefined || 'PNBRQ'.includes(f.as), id);
    }
  }
});

test('השחור אוכל רק משלב 6, חוץ מפרק הרגלים', () => {
  for (const { id, chapter, n, level } of all) {
    const eats = Engine.start(level).some(p => p.side === 'b' && p.eats);
    assert.equal(eats, chapter === 'P' || n >= 6, id);
  }
});

for (const { id, level } of all) {
  test(`שלב ${id} ניתן לניצחון`, () => {
    assert.ok(Array.from({ length: 20 }, (_, i) => play(level, id + i)).includes('win'));
  });
}

test('שלב מותאם: כל הכלים שנבחרו נמצאים, ורגלי לא מתחיל בשורה 4 או 8', () => {
  const cfg = {
    pieces: Object.fromEntries(Object.entries(CUSTOM.homes).map(([t, h]) => [t, h.length])),
    discs: Object.fromEntries(CUSTOM.foeTypes.map(t => [t, CUSTOM.maxFoes])), eats: true,
  };
  for (let i = 0; i < 20; i++) {
    const level = Engine.custom(cfg, Engine.rngFrom('custom' + i));
    assert.equal(level.pieces.length, 7);
    assert.equal(level.foes.length, 12);
    assert.equal(new Set(level.foes.map(f => f.at)).size, 12);
    for (const f of level.foes) if (f.as === 'P') assert.match(f.at, /[567]$/);
  }
});
