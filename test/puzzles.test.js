import { test } from 'node:test';
import assert from 'node:assert/strict';
import { IDEAS, PUZZLES } from '../src/rules/puzzles.js';
import { Engine } from '../src/rules/engine.js';

const { start, puzzle, movesOf, apply, outcome, inCheck, name, parse, rank, file } = Engine;
const board = (white, black) => start(puzzle({ white, black }));
const moves = (pos, side) => pos.filter(p => p.side === side).flatMap(p => movesOf(pos, p));
const mates = pos => moves(pos, 'w').filter(m => outcome(apply(pos, m), 'b') === 'win').map(m => name(m.from) + name(m.to));
const targets = (pos, sq) => movesOf(pos, pos.find(p => p.sq === parse(sq))).map(m => name(m.to)).sort();

const inOne = PUZZLES.filter(p => p.moves === 1), inTwo = PUZZLES.filter(p => p.moves === 2);
const key = m => name(m.from) + name(m.to);

test('sixteen puzzles in one move and twenty in two, and each has its own id and position', () => {
  assert.deepEqual([inOne.length, inTwo.length], [16, 20]);
  assert.equal(new Set(PUZZLES.map(p => p.id)).size, 36);
  assert.equal(new Set([...PUZZLES, ...IDEAS.map(i => i.show)].map(p => p.white + p.black)).size, 36 + IDEAS.length);
});

test('every position is a legal one: a king on each side, apart, neither in check, and no pawn on the first or last rank', () => {
  for (const p of [...PUZZLES, ...IDEAS.map(i => i.show)]) {
    const pos = start(puzzle(p)), kings = ['w', 'b'].map(side => pos.filter(x => x.type === 'K' && x.side === side));
    assert.deepEqual(kings.map(k => k.length), [1, 1], p.white);
    const [w, b] = kings.map(k => k[0].sq);
    assert.ok(Math.max(Math.abs(file(w) - file(b)), Math.abs(rank(w) - rank(b))) > 1, p.white);
    assert.ok(!inCheck(pos, 'w') && !inCheck(pos, 'b'), p.white);
    assert.equal(new Set(pos.map(x => x.sq)).size, pos.length, p.white);
    assert.ok(pos.every(x => x.type !== 'P' || rank(x.sq) > 0 && rank(x.sq) < 7), p.white);
  }
});

test('every puzzle of one move has exactly one move that is checkmate', () => {
  for (const p of inOne) assert.equal(mates(start(puzzle(p))).length, 1, p.id);
});

test('every puzzle of two moves has exactly one right first move, and then one checkmate after every reply', () => {
  for (const p of inTwo) {
    const pos = start(puzzle(p));
    assert.equal(mates(pos).length, 0, p.id);
    const right = moves(pos, 'w').map(m => ({ m, next: apply(pos, m) })).filter(o => !outcome(o.next, 'b')
      && moves(o.next, 'b').every(r => Engine.mateIn(apply(o.next, r), 1)));
    assert.equal(right.length, 1, `${p.id}: ${right.map(o => key(o.m))}`);
    const replies = moves(right[0].next, 'b');
    assert.ok(replies.length === 1 || p.id.startsWith('chase'), p.id);
    for (const r of replies) assert.equal(mates(apply(right[0].next, r)).length, 1, p.id);
  }
});

test('every demonstration plays to checkmate with the replies of the game', () => {
  for (const { show, moves: n } of IDEAS) {
    const list = show.move.split(' ');
    assert.equal(list.length, n);
    let pos = start(puzzle(show));
    list.forEach((text, i) => {
      assert.equal(outcome(pos, 'w'), null);
      const m = moves(pos, 'w').find(x => key(x) === text);
      pos = apply(pos, m);
      if (i < n - 1) pos = apply(pos, Engine.escape(pos, m, n - 1 - i));
    });
    assert.equal(outcome(pos, 'b'), 'win', show.white);
  }
});

test('black has a legal reply to every move, and after a wrong one it leaves no checkmate in the moves that are left', () => {
  for (const p of PUZZLES) {
    const pos = start(puzzle(p));
    for (const m of moves(pos, 'w')) {
      const next = apply(pos, m), result = outcome(next, 'b'), reply = Engine.escape(next, m, p.moves - 1), all = moves(next, 'b');
      if (result) { assert.equal(reply, null, p.id); continue; }
      assert.ok(all.some(x => x.id === reply.id && x.to === reply.to), p.id);
      const right = all.every(r => Engine.mateIn(apply(next, r), p.moves - 1));
      assert.equal(Engine.mateIn(apply(next, reply), p.moves - 1), right, `${p.id} ${key(m)}`);
    }
  }
});

test('the reply captures the piece that moved, and otherwise the king gets away', () => {
  const pos = board('Kg1 Rd1', 'Kb8 Pa7 Pb7'), m = movesOf(pos, pos.find(p => p.type === 'R')).find(x => name(x.to) === 'd8');
  assert.equal(Engine.escape(apply(pos, m), m).id, 'b0');
  const near = movesOf(board('Kg1 Ra1', 'Kb8'), { id: 'w1', side: 'w', type: 'R', sq: 0 }).find(x => name(x.to) === 'a7');
  assert.equal(Engine.escape(apply(board('Kg1 Ra1', 'Kb8'), near), near).takes, 'w1');
});

test('checkmate is not checkmate when another black piece can capture the checking piece or stand in between', () => {
  assert.equal(outcome(board('Kg1 Re8', 'Kg8 Pf7 Pg7 Ph7'), 'b'), 'win');
  assert.equal(outcome(board('Kg1 Re8', 'Kg8 Ba4 Pf7 Pg7 Ph7'), 'b'), null);
  assert.equal(outcome(board('Kg1 Ra8', 'Kg8 Rc2 Pf7 Pg7 Ph7'), 'b'), null);
  assert.deepEqual(targets(board('Kg1 Ra8', 'Kg8 Rc2 Pf7 Pg7 Ph7'), 'c2'), ['c8']);
});

test('a piece of either side cannot leave its own king attacked', () => {
  assert.deepEqual(targets(board('Ke1 Re2', 'Ke8 Re7'), 'e2'), ['e3', 'e4', 'e5', 'e6', 'e7']);
  assert.deepEqual(targets(board('Ke1 Re2', 'Ke8 Re7'), 'e7'), ['e2', 'e3', 'e4', 'e5', 'e6']);
  assert.deepEqual(targets(board('Kd4', 'Kd6'), 'd4'), ['c3', 'c4', 'd3', 'e3', 'e4']);
  assert.equal(outcome(board('Kh1', 'Kh3 Ra1'), 'w'), 'loss');
  assert.equal(outcome(board('Kh1', 'Kh3 Rg8'), 'w'), 'draw');
});
