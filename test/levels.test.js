import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, FOES, STEPS } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';
import { play, allSets, canMate } from './player.js';

const matches = foe => allSets().map(pieces => ({ pieces, foe: foe.id }));

test('step data is valid: ten steps for every foe, and a known start', () => {
  for (const foe of FOES) {
    const steps = STEPS[foe.steps];
    assert.equal(steps.length, 10, foe.id);
    for (const s of steps) assert.ok([undefined, 'free', 'apart', 'linked'].includes(s.start) && s.count > 0, foe.id);
  }
});

test('the foes to choose are the black pieces, the king and the cactus', () => {
  assert.deepEqual(FOES.map(f => f.as), ['P', 'N', 'B', 'R', 'Q', 'K', 'C']);
});

test('the same match, level and seed give the same board, and random levels differ', () => {
  const match = { pieces: { R: 1, N: 2 }, foe: 'N' };
  assert.deepEqual(Engine.level(match, 3), Engine.level(match, 3));
  assert.deepEqual(Engine.level(match, 10, 'x'), Engine.level(match, 10, 'x'));
  assert.notDeepEqual(Engine.level(match, 10, 'x'), Engine.level(match, 10, 'y'));
});

for (const foe of FOES) {
  test(`against ${foe.id}: every level has the chosen pieces, one kind of foe, and can be won${foe.as === 'K' ? ' when the pieces can force checkmate' : ''}`, () => {
    for (const match of matches(foe)) for (let n = 0; n <= 10; n++) {
      for (const seed of n < 10 ? [''] : ['a', 'b', 'c']) {
        const level = Engine.level(match, n, seed), id = `${Engine.matchId(match)} level ${n + 1} ${seed}`;
        for (const t in HOMES) assert.equal(level.pieces.filter(p => p[0] === t).length, match.pieces[t], id);
        const squares = [...level.pieces.map(p => p.slice(1)), ...level.foes.map(f => f.at)];
        assert.equal(new Set(squares).size, squares.length, `${id}: two pieces on one square`);
        for (const f of level.foes) {
          assert.equal(f.as, foe.as, id);
          if (f.as === 'P') assert.match(f.at, /[3567]$/, id);
        }
        if (foe.as === 'K') assert.equal(level.foes.length, 1, id);
        assert.equal(Engine.inCheck(Engine.start(level)), false, id);
        assert.equal(Engine.outcome(Engine.start(level), 'w'), null, id);
        if (foe.as === 'K' && !canMate(match.pieces)) continue;
        let won = false;
        for (let i = 0; i < 200 && !won; i++) won = play(level, id + i).result === 'win';
        assert.ok(won, `${id}: never won`);
      }
    }
  });
}
