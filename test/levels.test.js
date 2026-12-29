import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOES, STEPS } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';

test('step data is valid: twenty steps for every foe, and a known start', () => {
  for (const foe of FOES) {
    const steps = STEPS[foe.steps];
    assert.equal(steps.length, 20, foe.id);
    for (const s of steps) assert.ok([undefined, 'free', 'apart', 'linked'].includes(s.start) && s.count > 0, foe.id);
  }
});

test('the foes to choose are the black pieces, the king and the cactus', () => {
  assert.deepEqual(FOES.map(f => f.as), ['P', 'N', 'B', 'R', 'Q', 'K', 'C']);
});

test('the same match, level and seed give the same board, and random levels differ', () => {
  const match = { pieces: { R: 1, N: 2 }, foe: 'N' };
  assert.deepEqual(Engine.level(match, 3), Engine.level(match, 3));
  assert.deepEqual(Engine.level(match, 20, 'x'), Engine.level(match, 20, 'x'));
  assert.notDeepEqual(Engine.level(match, 20, 'x'), Engine.level(match, 20, 'y'));
});

test('pawns, alone or with bishops, never start with all of them behind a pawn or a cactus', () => {
  for (const foe of ['P', 'C']) for (const B of [0, 1, 2]) for (const P of [1, 2, 3, 4]) for (let n = 0; n < 50; n++) {
    const { pieces, foes } = Engine.level({ pieces: { B, P }, foe }, n, n < 20 ? '' : 's' + n);
    assert.ok(pieces.some(p => p[0] === 'P' && !foes.some(f => f.at[0] === p[1])), `${B} bishops and ${P} pawns against ${foe}, level ${n + 1}`);
  }
});

test('no start repeats in the levels of a match', () => {
  for (const foe of ['P', 'N', 'B', 'R', 'C']) {
    const starts = STEPS[FOES.find(f => f.id === foe).steps].map((_, n) => Engine.level({ pieces: { R: 1 }, foe }, n).foes.map(f => f.at).sort().join());
    assert.equal(new Set(starts).size, starts.length, foe);
  }
});

test('the child always has a first move after which no foe can capture', () => {
  for (const foe of ['N', 'B', 'R', 'Q']) for (const pieces of [{ N: 1 }, { P: 1 }, { N: 2 }, { N: 1, P: 1 }]) for (let n = 0; n < 50; n++) {
    const pos = Engine.start(Engine.level({ pieces, foe }, n, n < 20 ? '' : 's' + n));
    const safe = pos.filter(p => p.side === 'w').flatMap(p => Engine.movesOf(pos, p)).some(m => {
      const next = Engine.apply(pos, m), risk = Engine.riskySquares(next);
      return !next.some(p => p.side === 'w' && risk.has(p.sq));
    });
    assert.ok(safe, `${JSON.stringify(pieces)} against ${foe}, level ${n + 1}`);
  }
});
