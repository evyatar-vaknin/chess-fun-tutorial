// Plays every level against one foe. Each foe has its own test file, because node runs the files at the same time
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HOMES, FOES } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';
import { play, allSets, pawnSets, canBeat } from './player.js';

const matches = foe => [...allSets(), ...pawnSets()].map(pieces => ({ pieces, foe: foe.id }));

export function testFoe(id) {
  const foe = FOES.find(f => f.id === id);
  test(`against ${foe.id}: every level has the chosen pieces, one kind of foe, and can be won${{ K: ' when the pieces can force checkmate', B: ', except by a lone pawn', R: ', except by a lone pawn', Q: ', except by a lone pawn' }[foe.as] || ''}`, () => {
    for (const match of matches(foe)) for (let n = 0; n <= 20; n++) {
      for (const seed of n < 20 ? [''] : ['a', 'b', 'c']) {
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
