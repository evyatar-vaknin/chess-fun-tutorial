import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, FOES, STEPS, RANDOM_FROM } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';
import { play, allSets } from './player.js';

const matches = foe => allSets().map(pieces => ({ pieces, foe: foe.id }));

test('step data is valid: ten steps for every foe, a cactus always stays still, and besides it only pawns can', () => {
  for (const foe of FOES) {
    const steps = STEPS[foe.steps];
    assert.equal(steps.length, 10, foe.id);
    for (const s of steps) {
      assert.ok(['still', 'random', 'flee'].includes(s.move), foe.id);
      if (foe.still) assert.equal(s.move, 'still', foe.id);
      else if (s.move === 'still') assert.equal(foe.as, 'P', foe.id);
    }
    if (!foe.still) assert.ok(steps.slice(RANDOM_FROM).every(s => s.move !== 'still'), foe.id);
  }
});

test('only discs and cactuses come in a kind that does not capture, and there is no black king to choose', () => {
  assert.deepEqual(FOES.filter(f => !f.eats).map(f => f.id), ['K', 'C']);
  assert.deepEqual(FOES.map(f => f.as), ['P', 'N', 'B', 'R', 'Q', 'K', 'K', 'K', 'K']);
});

test('the same match, level and seed give the same board, and random levels differ', () => {
  const match = { pieces: { R: 1, N: 2 }, foe: 'Kx' };
  assert.deepEqual(Engine.level(match, 3), Engine.level(match, 3));
  assert.deepEqual(Engine.level(match, 10, 'x'), Engine.level(match, 10, 'x'));
  assert.notDeepEqual(Engine.level(match, 10, 'x'), Engine.level(match, 10, 'y'));
});

for (const foe of FOES) {
  test(`against ${foe.id}: every level has the chosen pieces, one kind of foe, and can be won`, () => {
    for (const match of matches(foe)) for (let n = 0; n <= 10; n++) {
      for (const seed of n < 10 ? [''] : ['a', 'b', 'c']) {
        const level = Engine.level(match, n, seed), id = `${Engine.matchId(match)} level ${n + 1} ${seed}`;
        for (const t in HOMES) assert.equal(level.pieces.filter(p => p[0] === t).length, match.pieces[t], id);
        const squares = [...level.pieces.map(p => p.slice(1)), ...level.foes.map(f => f.at)];
        assert.equal(new Set(squares).size, squares.length, `${id}: two pieces on one square`);
        for (const f of level.foes) {
          assert.equal(f.as, foe.as, id);
          assert.equal(f.eats, foe.eats, id);
          if (f.as === 'P') assert.match(f.at, /[567]$/, id);
        }
        if (foe.still && foe.eats) {
          const pos = Engine.start(level), risk = Engine.riskySquares(pos);
          assert.ok(pos.every(p => p.side === 'w' || !risk.has(p.sq)), `${id}: cactuses guard each other`);
        }
        assert.equal(Engine.outcome(Engine.start(level)), null, id);
        let won = false;
        for (let i = 0; i < 40 && !won; i++) won = play(level, id + i).result === 'win';
        assert.ok(won, `${id}: never won`);
      }
    }
  });
}
