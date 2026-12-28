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
      if (careful) {
        const risk = Engine.riskySquares(next);
        score += next.filter(p => p.side === 'b' && Engine.threatened(next, p.id)).length
          - 20 * next.filter(p => p.side === 'w' && risk.has(p.sq)).length;
      }
      return { next, score };
    });
    if (!options.length) return { result: null, turn };
    pos = options.reduce((a, b) => b.score > a.score ? b : a).next;
    if (!Engine.outcome(pos)) {
      const r = Engine.reply(pos, rnd);
      if (r) pos = Engine.apply(pos, r);
    }
    if (Engine.outcome(pos)) return { result: Engine.outcome(pos), turn };
  }
  return { result: null, turn: limit };
}

// Every set of pieces the child can choose
export function allSets() {
  const sets = [];
  for (let R = 0; R <= 2; R++) for (let B = 0; B <= 2; B++) for (let N = 0; N <= 2; N++) for (let Q = 0; Q <= 1; Q++) {
    if (R + B + N + Q) sets.push({ R, B, N, Q });
  }
  return sets;
}
