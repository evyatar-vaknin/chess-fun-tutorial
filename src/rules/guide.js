// The child's side in the demo, where the computer plays both sides. It thinks with the same code as black, on a board that is
// turned around, and against a king it has a plan of its own, because think.js does not play against a king
import { Engine } from './engine.js';
import { makeThinker } from './think.js';

export const Guide = (() => {
  const { apply, movesOf, outcome, threatened, at } = Engine;
  const think = makeThinker(Engine.PIECES);
  const best = (list, score) => {
    const scored = list.map(x => ({ x, n: score(x) })), top = Math.max(...scored.map(o => o.n));
    return scored.filter(o => o.n === top).map(o => o.x);
  };
  // The same position with the sides swapped, so that black's thinking serves the child's side
  const turned = pos => pos.map(p => ({ ...p, side: p.side === 'w' ? 'b' : 'w', sq: p.sq ^ 56 }));
  const turnedMove = m => ({ ...m, from: m.from ^ 56, to: m.to ^ 56 });

  // Against a king: the smaller the area it can still walk in, the better. Black is to move in pos
  function net(pos) {
    const result = outcome(pos, 'b');
    if (result) return result === 'win' ? 1000 : -1000;
    const king = pos.find(p => p.type === 'K'), rest = pos.filter(p => p !== king);
    if (movesOf(pos, king).some(m => m.takes)) return -500;
    const shut = new Set(rest.flatMap(p => movesOf(rest, p).map(m => m.to))), seen = new Set([king.sq]);
    for (const p of rest) if (threatened(rest, p.id)) shut.add(p.sq);        // Protected by another piece
    for (const sq of seen) for (const m of movesOf([], { ...king, sq })) if (!shut.has(m.to)) seen.add(m.to);
    return -seen.size;
  }

  // Looks one turn further, only from the few best moves, so that it stays quick on a tablet
  function hunt(pos, all) {
    const tries = all.map(m => { const next = apply(pos, m); return { m, next, n: net(next) }; }).sort((a, b) => b.n - a.n);
    if (tries[0].n === 1000) return [tries[0].m];
    const after = next => {
      const foe = next.find(p => p.type === 'K'), replies = movesOf(next, foe).map(r => apply(next, r));
      return replies.reduce((sum, p) => sum + Math.max(...whites(p).map(m => net(apply(p, m)))), 0) / replies.length;
    };
    const few = tries.filter(t => t.n > -500).slice(0, all.length > 30 ? 3 : 5);
    return best(few.length ? few : tries, t => few.length ? after(t.next) : t.n).map(t => t.m);
  }
  // Against cacti there is no danger, so the way to the nearest one is all that counts
  function steps(pos, id) {
    let edge = [pos];
    const key = p => p.sq + p.type, seen = new Set();
    for (let n = 1; edge.length; n++) {
      const next = [];
      for (const now of edge) for (const m of movesOf(now, now.find(p => p.id === id))) {
        if (m.takes) return n;
        const p = apply(now, m), k = key(p.find(x => x.id === id));
        if (!seen.has(k)) { seen.add(k); next.push(p); }
      }
      edge = next;
    }
    return 99;
  }
  const whites = pos => pos.filter(p => p.side === 'w').flatMap(p => movesOf(pos, p));

  // The move for the child's side, or null if it has none
  function move(pos, rnd) {
    const all = whites(pos), foe = type => pos.some(p => p.type === type);
    if (!all.length) return null;
    const good = foe('K') ? hunt(pos, all) : foe('C') ? best(all, m => m.takes ? 0 : -steps(apply(pos, m), m.id)) : plan(pos, all);
    return good[Math.floor(rnd() * good.length)];
  }
  // Between equally good moves a capture comes first, so that the demo gets on
  function plan(pos, all) {
    const lively = all.filter(m => outcome(apply(pos, m), 'b') !== 'draw');
    const good = think(turned(pos), (lively.length ? lively : all).map(turnedMove)).map(turnedMove);
    return best(good, m => m.takes ? 1 : 0);
  }
  return { move };
})();
