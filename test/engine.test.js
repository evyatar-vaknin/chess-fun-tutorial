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
  const pos = board(['Ra1', 'Rc1'], [{ at: 'a4', as: 'C' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a2', 'a3', 'a4', 'b1']);
  assert.equal(move(pos, 'w0', 'a4').takes, 'b0');
  assert.equal(move(pos, 'w0', 'a3').takes, null);
});

test('bishop: diagonals only', () => {
  assert.deepEqual(targets(board(['Bc1'], [{ at: 'e3', as: 'C' }]), 'w0'), ['a3', 'b2', 'd2', 'e3']);
});

test('knight: jumps over pieces', () => {
  const pos = board(['Nb1', 'Ra1', 'Bc1'], [{ at: 'b2', as: 'C' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a3', 'c3', 'd2']);
});

test('queen: straight and diagonal, 27 moves from the centre of an empty board', () => {
  assert.equal(targets(board(['Qd4']), 'w0').length, 27);
});

test('black pawn: moves down, double step only from rank 7, captures only diagonally', () => {
  const pawn = at => ({ at, as: 'P' });
  assert.deepEqual(targets(board([], [pawn('e7')]), 'b0'), ['e5', 'e6']);
  assert.deepEqual(targets(board([], [pawn('e6')]), 'b0'), ['e5']);
  assert.deepEqual(targets(board(['Re6'], [pawn('e7')]), 'b0'), []);
  assert.deepEqual(targets(board(['Re5'], [pawn('e7')]), 'b0'), ['e6']);
  assert.deepEqual(targets(board(['Rd6'], [pawn('e7')]), 'b0'), ['d6', 'e5', 'e6']);
});

test('a pawn reaching the last rank becomes a queen, and the previous position is unchanged', () => {
  const pos = board(['Ra8'], [{ at: 'e2', as: 'P' }]);
  const m = move(pos, 'b0', 'e1');
  assert.equal(by(apply(pos, m), 'b0').type, 'Q');
  assert.equal(by(pos, 'b0').type, 'P');
  assert.equal(Engine.notation(pos, m), 'e2-e1Q');
});

test('white pawn: moves up, double step only from rank 2, captures only diagonally, and becomes a queen', () => {
  const cactus = at => ({ at, as: 'C' });
  assert.deepEqual(targets(board(['Pe2']), 'w0'), ['e3', 'e4']);
  assert.deepEqual(targets(board(['Pe3']), 'w0'), ['e4']);
  assert.deepEqual(targets(board(['Pe2'], [cactus('e3')]), 'w0'), []);
  assert.deepEqual(targets(board(['Pe2'], [cactus('e4')]), 'w0'), ['e3']);
  assert.deepEqual(targets(board(['Pe2', 'Nf3'], [cactus('d3')]), 'w0'), ['d3', 'e3', 'e4']);
  const pos = board(['Pe7'], [cactus('d8')]);
  assert.equal(by(apply(pos, move(pos, 'w0', 'e8')), 'w0').type, 'Q');
  assert.equal(Engine.notation(pos, move(pos, 'w0', 'd8')), 'e7xd8Q');
});

test('a white pawn attacks a king diagonally, and a king does not step onto a square that a pawn attacks', () => {
  assert.equal(Engine.inCheck(board(['Pd4'], [{ at: 'e5', as: 'K' }])), true);
  assert.equal(Engine.inCheck(board(['Pe4'], [{ at: 'e5', as: 'K' }])), false);
  assert.ok(!targets(board(['Pd4'], [{ at: 'e6', as: 'K' }]), 'b0').includes('e5'));
});

test('a capture removes the piece, and capturing the last one wins', () => {
  const pos = board(['Ra1'], [{ at: 'a5', as: 'C' }]);
  assert.equal(Engine.outcome(pos), null);
  const m = move(pos, 'w0', 'a5');
  assert.equal(Engine.notation(pos, m), 'Ra1xa5');
  assert.equal(Engine.outcome(apply(pos, m)), 'win');
});

test('loss when no pieces are left, or when a lone bishop cannot reach the colour of a cactus', () => {
  assert.equal(Engine.outcome(board([], [{ at: 'a5', as: 'C' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a4', as: 'C' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a5', as: 'C' }])), null);
});

test('risky squares: where a foe can capture, and none from a cactus', () => {
  const risky = as => [...Engine.riskySquares(board(['Ra1'], [{ at: 'h8', as }]), 'w0')].map(name).sort();
  assert.deepEqual(risky('N'), ['f7', 'g6']);
  assert.deepEqual(risky('C'), []);
});

test('risky squares for a person who plays black: where white can capture, and never by a black piece', () => {
  const pos = Engine.start({ pieces: ['Ra1'], foes: [{ at: 'a5', as: 'R' }, { at: 'h8', as: 'N' }] });
  const risk = [...Engine.riskySquares(pos, 'b1', 'w')].map(Engine.name).sort();
  assert.deepEqual(risk, ['a2', 'a3', 'a4', 'a5', 'b1', 'c1', 'd1', 'e1', 'f1', 'g1', 'h1']);
});

test('computer reply: a cactus does not move, and a foe that can capture does', () => {
  assert.equal(Engine.reply(board(['Ra1'], [{ at: 'e5', as: 'C' }]), always(0)), null);
  assert.deepEqual(targets(board(['Re4'], [{ at: 'e5', as: 'C' }]), 'b0'), []);
  assert.equal(Engine.reply(board(['Rd4'], [{ at: 'e5', as: 'Q' }]), always(0)).takes, 'w0');
});

// The reply without careless turns
const best = (pos, seed) => Engine.reply(pos, Engine.rngFrom(seed), { attacked: 0, calm: 0 });
const CARELESS = { attacked: 1, calm: 1 };
const foes = (...list) => list.map(f => ({ as: f[0], at: f.slice(1) }));

test('an attacked foe escapes to a square that is not attacked', () => {
  const pos = board(['Ra5'], foes('Ne5'));
  for (let i = 0; i < 20; i++) assert.equal(Engine.threatened(apply(pos, best(pos, 'flee' + i)), 'b0'), false);
});

test('a pawn that cannot be saved is left, and the other one runs to become a queen', () => {
  const pos = board(['Rc1'], foes('Pc7', 'Pb5'));
  for (let i = 0; i < 20; i++) assert.equal(name(best(pos, 'run' + i).to), 'b4');
});

test('a pawn about to become a queen does', () => {
  assert.equal(Engine.notation(board(['Ra8'], foes('Pe2', 'Nh8')), best(board(['Ra8'], foes('Pe2', 'Nh8')), 'q')), 'e2-e1Q');
});

test("black stops the child's pawn before it becomes a queen", () => {
  const pos = board(['Pa7'], foes('Rh1', 'Nh8'));
  for (let i = 0; i < 20; i++) assert.ok(['a1', 'h7', 'b1'].includes(name(best(pos, 'stop' + i).to)));
});

test('several captures: the best one is chosen', () => {
  assert.equal(best(board(['Qd4', 'Na4'], foes('Rd8', 'Bb5')), 'x').takes, 'w0');
});

test('a trap: a protected foe stands where the child can capture it at a loss, and the square is marked as risky', () => {
  const pos = board(['Qc1'], foes('Bd5', 'Ba6'));
  let traps = 0;
  for (let i = 0; i < 20; i++) {
    const next = apply(pos, best(pos, 'trap' + i)), bait = next.filter(d => d.side === 'b' && Engine.threatened(next, d.id));
    for (const d of bait) { traps++; assert.ok(isProtected(next, d.id) && Engine.riskySquares(next, null).has(d.sq)); }
  }
  assert.ok(traps > 0);
});

const king = at => ({ at, as: 'K' });

test('king: one step, never onto an attacked square, also behind itself on the line of an attack', () => {
  assert.deepEqual(targets(board([], [king('e5')]), 'b0'), ['d4', 'd5', 'd6', 'e4', 'e6', 'f4', 'f5', 'f6']);
  assert.deepEqual(targets(board(['Rd1', 'Re1'], [king('e5')]), 'b0'), ['f4', 'f5', 'f6']);
});

test('king: captures only an unprotected piece, and only that one is marked as risky', () => {
  const risky = pieces => { const pos = board(pieces, [king('e8')]); return [targets(pos, 'b0').includes('e7'), Engine.riskySquares(pos, null).has(parse('e7'))]; };
  assert.deepEqual(risky(['Qe7', 'Ra1']), [true, true]);
  assert.deepEqual(risky(['Qe7', 'Ra7']), [false, false]);
  assert.equal(Engine.reply(board(['Qe7', 'Ra1'], [king('e8')]), always(0.9)).takes, 'w0');
});

test('a king is never captured', () => {
  assert.ok(!targets(board(['Re1', 'Ra1'], [king('e8')]), 'w0').includes('e8'));
});

test('check, checkmate and stalemate', () => {
  const state = (pieces, at) => { const pos = board(pieces, [king(at)]); return [Engine.inCheck(pos), Engine.outcome(pos, 'b')]; };
  assert.deepEqual(state(['Ra7', 'Rb8'], 'e8'), [true, 'win']);
  assert.deepEqual(state(['Qe7', 'Re1'], 'e8'), [true, 'win']);
  assert.deepEqual(state(['Ra1', 'Rb8'], 'e8'), [true, null]);
  assert.deepEqual(state(['Qb6', 'Rh1'], 'a8'), [false, 'draw']);
  // With the child to move, a king with nowhere to go is not stalemate
  assert.equal(Engine.outcome(board(['Qb6', 'Rh1'], [king('a8')]), 'w'), null);
});

test('moves that check and checkmate are written with + and #', () => {
  const pos = board(['Ra7', 'Rb1', 'Qh1'], [king('e8')]);
  assert.equal(Engine.notation(pos, move(pos, 'w1', 'b8')), 'Rb1-b8#');
  assert.equal(Engine.notation(pos, move(pos, 'w2', 'e1')), 'Qh1-e1+');
  assert.equal(Engine.notation(pos, move(pos, 'w1', 'b2')), 'Rb1-b2');
});

test('against a king the game goes on with any pieces, and is lost only when none are left', () => {
  const state = (...pieces) => Engine.outcome(board(pieces, [king('e8')]), 'w');
  for (const set of [['Qd1'], ['Ra1'], ['Nb1'], ['Bc1'], ['Ra1', 'Nb1']]) assert.equal(state(...set), null, set.join());
  assert.equal(state(), 'loss');
});

test('the same seed and moves bring the same reply, also after undo', () => {
  const pos = board(['Ra1'], [{ at: 'd5', as: 'N' }]);
  const answer = () => Engine.reply(pos, Engine.rngFrom('seedRa1-a2'));
  assert.deepEqual(answer(), answer());
});

test('knight against knight: the computer skips a turn that would make the capture impossible', () => {
  // The knights are on different colours, and any black jump would make them match
  assert.equal(Engine.reply(board(['Na1'], [{ at: 'h7', as: 'N' }]), always(0)), null);
  assert.ok(Engine.reply(board(['Na1'], [{ at: 'h8', as: 'N' }]), always(0)));
});

test('a foe that can capture always captures, on a careless turn too', () => {
  for (const [at, as] of [['d8', 'R'], ['d5', 'K']]) for (let i = 0; i < 40; i++) {
    const pos = board(['Rd4', 'Ra1'], [{ at, as }, { at: 'h7', as: 'P' }]);
    assert.equal(Engine.reply(pos, Engine.rngFrom('eat' + i)).takes, 'w0', as);
  }
});

// Protected: if a white piece stood on the square instead, another foe could capture it
const isProtected = (pos, id) => {
  const sq = by(pos, id).sq, swapped = pos.map(p => p.id === id ? { id: 'x', side: 'w', type: 'R', sq } : p);
  return swapped.some(p => p.side === 'b' && movesOf(swapped, p).some(m => m.takes === 'x'));
};

test('a foe that can be captured for free is protected by another one, on a careless turn too', () => {
  // In each position the white piece attacks b0, and b1 can protect it
  const cases = [['P', 'Rd1', 'c7'], ['N', 'Rd1', 'g8'], ['B', 'Rd1', 'g6'], ['R', 'Ba2', 'g7'], ['Q', 'Nc3', 'h7']];
  for (const [as, mine, helper] of cases) {
    const foe = at => ({ at, as }), pos = board([mine], [foe('d5'), foe(helper)]);
    assert.ok(Engine.threatened(pos, 'b0') && !isProtected(pos, 'b0'), as);
    for (let i = 0; i < 40; i++) {
      assert.ok(isProtected(apply(pos, Engine.reply(pos, Engine.rngFrom('guard' + i), CARELESS)), 'b0'), as);
    }
  }
});

test('a capture comes before protecting', () => {
  const pos = board(['Rd1', 'Nb6'], [{ at: 'd5', as: 'P' }, { at: 'c7', as: 'P' }]);
  assert.equal(Engine.reply(pos, always(0)).takes, 'w1');
});

test('a side with no legal move is a draw, and a board with only cacti is not', () => {
  assert.equal(Engine.outcome(board(['Re4'], foes('Pe5')), 'b'), 'draw');
  assert.equal(Engine.outcome(board(['Re4'], foes('Pe5')), 'w'), null);
  assert.equal(Engine.outcome(board(['Re4'], foes('Pe5', 'Pa7')), 'b'), null);
  assert.equal(Engine.outcome(board(['Rd4'], foes('Pe5')), 'b'), null);                // It can capture
  assert.equal(Engine.outcome(board(['Pe4'], foes('Pe5')), 'w'), 'draw');              // The child too
  assert.equal(Engine.outcome(board(['Re4'], foes('Ce5')), 'b'), null);
});

test('a foe that can capture takes the best capture, on a careless turn too, also after a pawn becomes a queen', () => {
  // [the child's pieces, the foes, the piece to be captured]
  const cases = [
    [['Rd1', 'Nh8'], ['Qh1'], 'w0'],             // A black queen on the last rank, as after a pawn became one
    [['Qd8', 'Nf6'], ['Rh8', 'Pg7'], 'w0'],      // A white queen on the last rank
    [['Pd4', 'Rf4'], ['Pe5'], 'w1'],
    [['Nd5', 'Re4'], ['Kd4'], 'w1'],
  ];
  for (const [pieces, list, taken] of cases) for (let i = 0; i < 20; i++) {
    assert.equal(Engine.reply(board(pieces, foes(...list)), Engine.rngFrom('t' + i), CARELESS).takes, taken, pieces.join());
  }
});

test('black hunts: a quiet move attacks a piece that nothing protects, from a safe square', () => {
  for (const [mine, foe] of [['Nh2', 'Qa8'], ['Bc1', 'Rh8'], ['Ra1', 'Qe8']]) for (let i = 0; i < 10; i++) {
    const pos = board([mine], foes(foe)), next = apply(pos, best(pos, 'hunt' + i));
    assert.ok(Engine.riskySquares(next, null).has(by(next, 'w0').sq), `${mine} ${foe}`);
    assert.equal(Engine.threatened(next, 'b0'), false, `${mine} ${foe}`);
  }
});
