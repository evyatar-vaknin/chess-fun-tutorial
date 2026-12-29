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
  were not checked. A pawn counts as the queen it can become. The game does not use this: the child may play the king with any pieces, for as long as they like
*/
export function canMate({ R = 0, B = 0, N = 0, Q = 0, P = 0 }) {
  const all = R + B + N + Q + P;
  return Q || P ? all > 1 : R > 1 || R === 1 && all > 2;
}

// A lone pawn after the first level almost never beats a bishop, a rook or a queen, and from some starts it cannot at all.
// Random levels (n after the last step) may have no win for pawns against pawns, or for a lone knight against a queen.
// The game does not use this either
const lucky = (pieces, foe) => foe === 'P' && !Object.keys(pieces).some(t => t !== 'P' && pieces[t])
  || foe === 'Q' && pieces.N === 1 && Object.keys(pieces).every(t => t === 'N' || !pieces[t]);
export const canBeat = (pieces, foe, n) => foe === 'K' ? canMate(pieces) : n >= 20 && lucky(pieces, foe) ? false : n === 0 || !'BRQ'.includes(foe) || Object.keys(pieces).some(t => t !== 'P' && pieces[t]) || pieces.P > 1;

// Every set of pieces without pawns that the child can choose
export function allSets() {
  const sets = [];
  for (let R = 0; R <= 2; R++) for (let B = 0; B <= 2; B++) for (let N = 0; N <= 2; N++) for (let Q = 0; Q <= 1; Q++) {
    if (R + B + N + Q) sets.push({ R, B, N, Q });
  }
  return sets;
}
// Pawns alone, pawns with one other piece, and every piece together. All the sets with pawns are too many to play
export function pawnSets() {
  const few = [1, 2, 3, 4].map(P => ({ P }));
  for (const P of [1, 4]) for (const t of ['R', 'B', 'N', 'Q']) few.push({ [t]: 1, P });
  return [...few, { R: 2, B: 2, N: 2, Q: 1, P: 4 }];
}
