// Simulated players for the level tests
import { Engine } from '../src/rules/engine.js';

// The careful player captures when safe, avoids attacked squares and prefers moves that threaten a foe.
// The careless one captures when it can and otherwise moves at random, without looking at the danger
export function play(level, seed, careful = true, limit = 300) {
  const rnd = Engine.rngFrom(seed);
  let pos = Engine.start(level);
  for (let turn = 1; turn <= limit; turn++) {
    const options = pos.filter(p => p.side === 'w').flatMap(p => Engine.movesOf(pos, p)).map(m => {
      const next = Engine.apply(pos, m);
      let score = (m.takes ? 10 : 0) + rnd() * 2;
      if (careful && next.some(p => p.type === 'K')) score += netScore(next);
      else if (careful) {
        if (Engine.outcome(next, 'b') === 'draw') score -= 50;
        const risk = Engine.riskySquares(next);
        score += next.filter(p => p.side === 'b' && Engine.threatened(next, p.id)).length
          - 20 * next.filter(p => p.side === 'w' && risk.has(p.sq)).length;
      }
      return { next, score };
    });
    if (!options.length) return { result: null, turn };
    pos = options.reduce((a, b) => b.score > a.score ? b : a).next;
    let result = Engine.outcome(pos, 'b');
    if (!result) {
      const r = Engine.reply(pos, rnd);
      if (r) pos = Engine.apply(pos, r);
      result = Engine.outcome(pos, 'w');
    }
    if (result) return { result, turn };
  }
  return { result: null, turn: limit };
}

// Against a king: checkmate if possible, no stalemate, no unprotected piece next to the king,
// and otherwise the smallest area the king can still walk in
function netScore(pos) {
  const result = Engine.outcome(pos, 'b');
  if (result) return result === 'win' ? 1000 : -1000;
  const king = pos.find(p => p.type === 'K'), rest = pos.filter(p => p !== king);
  if (Engine.movesOf(pos, king).some(m => m.takes)) return -500;
  const shut = new Set(rest.flatMap(p => Engine.movesOf(rest, p).map(m => m.to))), seen = new Set([king.sq]);
  for (const p of rest) if (Engine.threatened(rest, p.id)) shut.add(p.sq);        // Protected by another piece
  for (const sq of seen) {
    for (const m of Engine.movesOf([], { ...king, sq })) if (!shut.has(m.to)) seen.add(m.to);
  }
  return -4 * seen.size;
}

/*
  Which pieces can force checkmate without a king of their own. Checked with a full search of every position of a lone
  king against each set of two or three pieces: a queen and any other piece, two rooks, or a rook and two others always
  can (over 99% of positions). Every other set of up to three pieces cannot, and larger ones without a queen or a rook
  were not checked. The game does not use this: the child may play the king with any pieces, for as long as they like
*/
export function canMate({ R, B, N, Q }) {
  const all = R + B + N + Q;
  return Q ? all > 1 : R > 1 || R === 1 && all > 2;
}

// Every set of pieces the child can choose
export function allSets() {
  const sets = [];
  for (let R = 0; R <= 2; R++) for (let B = 0; B <= 2; B++) for (let N = 0; N <= 2; N++) for (let Q = 0; Q <= 1; Q++) {
    if (R + B + N + Q) sets.push({ R, B, N, Q });
  }
  return sets;
}
