import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, FOES, STEPS } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';
import { play, allSets, pawnSets, canBeat } from './player.js';

const matches = foe => [...allSets(), ...pawnSets()].map(pieces => ({ pieces, foe: foe.id }));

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

test('pawns, alone or with bishops, never start with all of them behind a pawn or a cactus', () => {
  for (const foe of ['P', 'C']) for (const B of [0, 1, 2]) for (const P of [1, 2, 3, 4]) for (let n = 0; n < 40; n++) {
    const { pieces, foes } = Engine.level({ pieces: { B, P }, foe }, n, n < 10 ? '' : 's' + n);
    assert.ok(pieces.some(p => p[0] === 'P' && !foes.some(f => f.at[0] === p[1])), `${B} bishops and ${P} pawns against ${foe}, level ${n + 1}`);
  }
});

for (const foe of FOES) {
  test(`against ${foe.id}: every level has the chosen pieces, one kind of foe, and can be won${{ K: ' when the pieces can force checkmate', B: ', except by a lone pawn', R: ', except by a lone pawn', Q: ', except by a lone pawn' }[foe.as] || ''}`, () => {
    for (const match of matches(foe)) for (let n = 0; n <= 10; n++) {
      for (const seed of n < 10 ? [''] : ['a', 'b', 'c']) {
        const level = Engine.level(match, n, seed), id = `${Engine.matchId(match)} level ${n + 1} ${seed}`;
        for (const t in HOMES) assert.equal(level.pieces.filter(p => p[0] === t).length, match.pieces[t] || 0, id);
        const squares = [...level.pieces.map(p => p.slice(1)), ...level.foes.map(f => f.at)];
        assert.equal(new Set(squares).size, squares.length, `${id}: two pieces on one square`);
        for (const f of level.foes) {
          assert.equal(f.as, foe.as, id);
          if (f.as === 'P') assert.match(f.at, /[3567]$/, id);
        }
        if (foe.as === 'K') assert.equal(level.foes.length, 1, id);
        assert.equal(Engine.inCheck(Engine.start(level)), false, id);
        assert.equal(Engine.outcome(Engine.start(level), 'w'), null, id);
        if (!canBeat(match.pieces, foe.as, n)) continue;
        let won = false;
        // Both players take turns, because running with a pawn sometimes wins where care does not. The hardest start is won once in 100
        for (let i = 0; i < 600 && !won; i++) won = play(level, id + i, i % 2 === 0).result === 'win';
        assert.ok(won, `${id}: never won`);
      }
    }
  });
}
