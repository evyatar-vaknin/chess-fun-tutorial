import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CUSTOM } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';

const all = CHAPTERS.flatMap(c => c.levels.map((level, i) => ({ id: c.id + (i + 1), chapter: c.id, n: i + 1, level })));

// A careful player: captures when safe, avoids attacked squares, and prefers moves that threaten a foe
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

test('six chapters with ten levels each', () => {
  assert.deepEqual(CHAPTERS.map(c => c.id), ['R', 'B', 'N', 'Q', 'P', 'M']);
  for (const c of CHAPTERS) assert.equal(c.levels.length, 10, c.id);
});

test('level data is valid, and there is no king on the board', () => {
  for (const { id, level } of all) {
    const squares = [...level.pieces.map(p => p.slice(1)), ...level.foes.map(f => f.at)];
    for (const s of squares) assert.match(s, /^[a-h][1-8]$/, id);
    assert.equal(new Set(squares).size, squares.length, `${id}: two pieces on one square`);
    for (const p of level.pieces) assert.match(p[0], /[RBNQ]/, id);
    for (const f of level.foes) {
      assert.ok(['still', 'random', 'flee'].includes(f.move), id);
      assert.ok(f.as === undefined || 'PNBRQ'.includes(f.as), id);
    }
  }
});

test('black captures only from level 6, except in the pawn chapter', () => {
  for (const { id, chapter, n, level } of all) {
    const eats = Engine.start(level).some(p => p.side === 'b' && p.eats);
    assert.equal(eats, chapter === 'P' || n >= 6, id);
  }
});

for (const { id, level } of all) {
  test(`level ${id} can be won`, () => {
    assert.ok(Array.from({ length: 20 }, (_, i) => play(level, id + i)).includes('win'));
  });
}

test('custom level: every chosen piece is present, and no pawn starts on rank 4 or 8', () => {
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
