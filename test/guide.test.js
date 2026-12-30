import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FOES } from '../src/rules/levels.js';
import { Engine } from '../src/rules/engine.js';
import { Guide } from '../src/rules/guide.js';

// The demo's games: the computer plays both sides
function watch(level, seed, turns = 30) {
  const rnd = Engine.rngFrom(seed);
  let pos = Engine.start(level), result = null;
  for (let i = 0; i < turns && !result; i++) {
    const m = Guide.move(pos, rnd);
    if (!m) break;
    const piece = pos.find(p => p.id === m.id);
    assert.ok(piece.side === 'w' && Engine.movesOf(pos, piece).some(x => x.to === m.to && x.from === m.from && x.takes === m.takes), 'an illegal move');
    pos = Engine.apply(pos, m);
    result = Engine.outcome(pos, 'b');
    const r = !result && Engine.reply(pos, rnd);
    if (r) { pos = Engine.apply(pos, r); result = Engine.outcome(pos, 'w'); }
  }
  return result;
}

for (const foe of FOES) {
  test(`the demo makes only legal moves against ${foe.id}, and a queen and a rook win most games`, () => {
    let won = 0;
    for (let n = 0; n < 10; n++) won += watch(Engine.level({ pieces: { Q: 1, R: 1 }, foe: foe.id }, n), 'demo' + n) === 'win';
    assert.ok(won >= 6, `won ${won} of 10`);
    for (const pieces of [{ N: 1 }, { P: 2 }, { B: 2, N: 1 }]) watch(Engine.level({ pieces, foe: foe.id }, 4), 'few', 10);
  });
}

test('the demo captures a cactus in reach, and has no move when it has none', () => {
  const pos = Engine.start({ pieces: ['Ra1', 'Nb1'], foes: [{ at: 'a6', as: 'C' }, { at: 'h8', as: 'C' }] });
  assert.equal(Guide.move(pos, () => 0).takes, 'b0');
  assert.equal(Guide.move(Engine.start({ pieces: ['Pe4'], foes: [{ at: 'e5', as: 'C' }] }), () => 0), null);
});
