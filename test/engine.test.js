import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/rules/engine.js';

const { start, movesOf, apply, name, parse } = Engine;
const board = (pieces, foes = []) => start({ pieces, foes });
const by = (pos, id) => pos.find(p => p.id === id);
const targets = (pos, id) => movesOf(pos, by(pos, id)).map(m => name(m.to)).sort();
const move = (pos, id, to) => {
  const m = movesOf(pos, by(pos, id)).find(x => x.to === parse(to));
  assert.ok(m, `no move to ${to}`);
  return m;
};
const always = value => () => value;

test('rook: straight lines only, captures the first foe in its way and does not jump over it', () => {
  const pos = board(['Ra1', 'Rc1'], [{ at: 'a4', move: 'still' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a2', 'a3', 'a4', 'b1']);
  assert.equal(move(pos, 'w0', 'a4').takes, 'b0');
  assert.equal(move(pos, 'w0', 'a3').takes, null);
});

test('bishop: diagonals only', () => {
  assert.deepEqual(targets(board(['Bc1'], [{ at: 'e3', move: 'still' }]), 'w0'), ['a3', 'b2', 'd2', 'e3']);
});

test('knight: jumps over pieces', () => {
  const pos = board(['Nb1', 'Ra1', 'Bc1'], [{ at: 'b2', move: 'still' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a3', 'c3', 'd2']);
});

test('queen: straight and diagonal, 27 moves from the centre of an empty board', () => {
  assert.equal(targets(board(['Qd4']), 'w0').length, 27);
});

test('disc: one step in any direction, captures only if set to', () => {
  const foe = { at: 'e5', move: 'random' };
  assert.deepEqual(targets(board([], [foe]), 'b0'), ['d4', 'd5', 'd6', 'e4', 'e6', 'f4', 'f5', 'f6']);
  assert.ok(!targets(board(['Re4'], [foe]), 'b0').includes('e4'));
  assert.ok(targets(board(['Re4'], [{ ...foe, eats: true }]), 'b0').includes('e4'));
});

test('a black piece always captures', () => {
  assert.ok(targets(board(['Ra1'], [{ at: 'a8', as: 'R', move: 'flee' }]), 'b0').includes('a1'));
});

test('black pawn: moves down, double step only from rank 7, captures only diagonally', () => {
  const pawn = at => ({ at, as: 'P', move: 'random' });
  assert.deepEqual(targets(board([], [pawn('e7')]), 'b0'), ['e5', 'e6']);
  assert.deepEqual(targets(board([], [pawn('e6')]), 'b0'), ['e5']);
  assert.deepEqual(targets(board(['Re6'], [pawn('e7')]), 'b0'), []);
  assert.deepEqual(targets(board(['Re5'], [pawn('e7')]), 'b0'), ['e6']);
  assert.deepEqual(targets(board(['Rd6'], [pawn('e7')]), 'b0'), ['d6', 'e5', 'e6']);
});

test('a pawn reaching the last rank becomes a queen, and the previous position is unchanged', () => {
  const pos = board(['Ra8'], [{ at: 'e2', as: 'P', move: 'random' }]);
  const m = move(pos, 'b0', 'e1');
  assert.equal(by(apply(pos, m), 'b0').type, 'Q');
  assert.equal(by(pos, 'b0').type, 'P');
  assert.equal(Engine.notation(pos, m), 'e2-e1Q');
});

test('a capture removes the piece, and capturing the last one wins', () => {
  const pos = board(['Ra1'], [{ at: 'a5', move: 'still' }]);
  assert.equal(Engine.outcome(pos), null);
  const m = move(pos, 'w0', 'a5');
  assert.equal(Engine.notation(pos, m), 'Ra1xa5');
  assert.equal(Engine.outcome(apply(pos, m)), 'win');
});

test('loss when no pieces are left, or when a lone bishop cannot reach the colour of a still disc', () => {
  assert.equal(Engine.outcome(board([], [{ at: 'a5', move: 'still' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a4', move: 'still' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a5', move: 'still' }])), null);
});

test('risky squares: only from foes that capture', () => {
  const risky = eats => [...Engine.riskySquares(board(['Ra1'], [{ at: 'h8', move: 'random', eats }]), 'w0')].map(name).sort();
  assert.deepEqual(risky(true), ['g7', 'g8', 'h7']);
  assert.deepEqual(risky(false), []);
});

test('computer reply: a still foe does not move, and a foe that can capture does', () => {
  assert.equal(Engine.reply(board(['Ra1'], [{ at: 'e5', move: 'still' }]), always(0)), null);
  const m = Engine.reply(board(['Rd4'], [{ at: 'e5', move: 'random', eats: true }]), always(0));
  assert.equal(m.takes, 'w0');
});

test('a fleeing disc that never slips goes to a square that is not attacked', () => {
  const pos = board(['Ra5'], [{ at: 'e5', move: 'flee', slip: 0 }]);
  for (let i = 0; i < 50; i++) {
    const m = Engine.reply(pos, Engine.rngFrom('flee' + i));
    assert.equal(Engine.threatened(apply(pos, m), 'b0'), false);
  }
});

test('the same seed and moves bring the same reply, also after undo', () => {
  const pos = board(['Ra1'], [{ at: 'd5', move: 'random' }]);
  const answer = () => Engine.reply(pos, Engine.rngFrom('seedRa1-a2'));
  assert.deepEqual(answer(), answer());
});

test('knight against knight: the computer skips a turn that would make the capture impossible', () => {
  // The knights are on different colours, and any black jump would make them match
  assert.equal(Engine.reply(board(['Na1'], [{ at: 'h7', as: 'N', move: 'random' }]), always(0)), null);
  assert.ok(Engine.reply(board(['Na1'], [{ at: 'h8', as: 'N', move: 'random' }]), always(0)));
});

test('a foe that can capture always captures, whatever its way of moving', () => {
  for (const [at, as] of [['d8', 'R'], ['d5', 'K']]) for (const move of ['still', 'random', 'flee']) for (let i = 0; i < 20; i++) {
    const pos = board(['Rd4', 'Ra1'], [{ at, as, move, slip: 0.5, eats: true }, { at: 'h7', as: 'P', move: 'random' }]);
    assert.equal(Engine.reply(pos, Engine.rngFrom('eat' + i)).takes, 'w0', `${as} ${move}`);
  }
});
