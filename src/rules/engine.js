// The engine: rules only, no screen. Every front end (browser, Android) uses it as is
import { HOMES, FOES, STEPS, FORCE, RANDOM_FROM } from './levels.js';

export const Engine = (() => {
  // A square is a number 0..63: a1=0, h1=7, a8=56
  const file = s => s & 7, rank = s => s >> 3;
  const name = s => 'abcdefgh'[file(s)] + (rank(s) + 1);
  const parse = n => 'abcdefgh'.indexOf(n[0]) + (n[1] - 1) * 8;
  const step = (s, [df, dr]) => {
    const f = file(s) + df, r = rank(s) + dr;
    return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1;
  };
  const STRAIGHT = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const AROUND = [...STRAIGHT, [1, 1], [1, -1], [-1, -1], [-1, 1]];

  // How pieces and discs move. A new piece is a new row here (dirs + whether it slides)
  const DIAGONAL = AROUND.slice(4);
  const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const PIECES = {
    R: { dirs: STRAIGHT, slide: true }, B: { dirs: DIAGONAL, slide: true }, Q: { dirs: AROUND, slide: true },
    N: { dirs: JUMPS, slide: false }, K: { dirs: AROUND, slide: false },
  };

  const isPiece = as => !!as && as !== 'K';     // K is the internal name of a disc: one step in any direction
  // A black pawn moves down towards rank 1, a white pawn moves up
  const ahead = p => p.side === 'b' ? -1 : 1;
  const start = level => [
    ...level.pieces.map((p, i) => ({ id: 'w' + i, side: 'w', type: p[0], sq: parse(p.slice(1)) })),
    ...level.foes.map((d, i) => ({ id: 'b' + i, side: 'b', type: d.as || 'K', sq: parse(d.at), move: d.move, slip: d.slip || 0, miss: d.miss || 0, eats: d.eats ?? isPiece(d.as) })),
  ];
  const at = (pos, sq) => pos.find(p => p.sq === sq);

  // Every square the piece attacks, including the first occupied one in each direction
  function reach(pos, p) {
    if (p.type === 'P') return [-1, 1].map(df => step(p.sq, [df, ahead(p)])).filter(s => s >= 0);
    const { dirs, slide } = PIECES[p.type], out = [];
    for (const d of dirs) {
      let s = step(p.sq, d);
      while (s >= 0) {
        out.push(s);
        if (!slide || at(pos, s)) break;
        s = step(s, d);
      }
    }
    return out;
  }
  function movesOf(pos, p) {
    const out = [], pawn = p.type === 'P';
    if (pawn) {                                   // One step forward, or two from the home rank. Pawns never capture forward
      const one = step(p.sq, [0, ahead(p)]), home = p.side === 'b' ? 6 : 1;
      if (one >= 0 && !at(pos, one)) {
        out.push({ id: p.id, from: p.sq, to: one, takes: null });
        const two = step(one, [0, ahead(p)]);
        if (rank(p.sq) === home && !at(pos, two)) out.push({ id: p.id, from: p.sq, to: two, takes: null });
      }
    }
    for (const s of reach(pos, p)) {
      const hit = at(pos, s);
      if (!hit) { if (!pawn) out.push({ id: p.id, from: p.sq, to: s, takes: null }); }
      else if (hit.side !== p.side && (p.side === 'w' || p.eats)) out.push({ id: p.id, from: p.sq, to: s, takes: hit.id });
    }
    return out;
  }
  // A pawn that reaches the last rank becomes a queen
  const crowned = (p, to) => p.type === 'P' && rank(to) === (p.side === 'b' ? 0 : 7);
  const apply = (pos, m) => pos.filter(p => p.id !== m.takes)
    .map(p => p.id === m.id ? { ...p, sq: m.to, type: crowned(p, m.to) ? 'Q' : p.type } : p);
  const threatened = (pos, id) => pos.some(p => p.side === 'w' && movesOf(pos, p).some(m => m.takes === id));
  // Squares a capturing foe can reach. The piece about to move does not count as a blocker
  function riskySquares(pos, movingId) {
    const rest = pos.filter(p => p.id !== movingId);
    return new Set(rest.filter(d => d.eats).flatMap(d => reach(rest, d)));
  }

  // Randomness fixed by the seed and the move sequence: repeating a move after undo brings the same reply
  function rngFrom(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return () => {
      h = (h + 0x6D2B79F5) | 0;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];

  // The computer's reply: one move, or null if it has nothing to move
  function reply(pos, rnd) {
    const m = choose(pos, rnd);
    return m && !m.takes && knightLock(apply(pos, m)) ? null : m;    // Skips one turn so the level stays solvable
  }
  function choose(pos, rnd) {
    const discs = pos.filter(p => p.side === 'b');
    const quiet = d => movesOf(pos, d).filter(m => !m.takes);
    const eating = discs.filter(d => !d.miss || rnd() >= d.miss).flatMap(d => movesOf(pos, d).filter(m => m.takes));
    if (eating.length) return pick(eating, rnd);
    const movers = discs.filter(d => d.move !== 'still' && quiet(d).length);
    if (!movers.length) return null;
    const scared = movers.filter(d => d.move === 'flee' && threatened(pos, d.id));
    const d = pick(scared.length ? scared : movers, rnd);
    const all = quiet(d);
    if (d.move === 'flee' && rnd() >= d.slip) {
      const safe = all.filter(m => !threatened(apply(pos, m), d.id));
      if (safe.length) return pick(safe, rnd);
    }
    return pick(all, rnd);
  }
  const shade = s => (file(s) + rank(s)) % 2;
  // Bishops alone can never reach a foe that always stays on the other colour
  function wrongShade(pos) {
    const mine = pos.filter(p => p.side === 'w');
    return mine.length > 0 && mine.every(p => p.type === 'B') && pos.some(d => d.side === 'b' && (d.type === 'B' || d.move === 'still')
      && !mine.some(p => shade(p.sq) === shade(d.sq)));
  }
  // One knight against one black knight: both change colour every turn, so if they share a colour on the child's turn, a capture is impossible
  const knightLock = pos => pos.length === 2 && pos.every(p => p.type === 'N' && p.move !== 'still') && shade(pos[0].sq) === shade(pos[1].sq);
  const outcome = pos => !pos.some(p => p.side === 'b') ? 'win' : !pos.some(p => p.side === 'w') || wrongShade(pos) ? 'loss' : null;

  // The child's pieces in a match { pieces: { R: 1, N: 2 }, foe: 'K' }, and a short name for the match
  const whites = match => Object.keys(HOMES).flatMap(t => HOMES[t].slice(0, match.pieces[t] || 0).map(h => t + h));
  const matchId = match => Object.keys(HOMES).filter(t => match.pieces[t]).map(t => t + match.pieces[t]).join('') + '-' + match.foe;
  const stepsOf = match => STEPS[FOES.find(f => f.id === match.foe).steps];
  // Builds level n of a match, counted from 0. The same match, number and seed always give the same level.
  // After the last step the level is random: the seed also picks its difficulty
  function level(match, n, seed = '') {
    const rnd = rngFrom(`${matchId(match)}:${n}:${seed}`), steps = stepsOf(match), foe = FOES.find(f => f.id === match.foe);
    const { count, rank: row, ...behavior } = steps[n] || pick(steps.slice(RANDOM_FROM), rnd);
    const pieces = whites(match), force = pieces.reduce((sum, p) => sum + FORCE.value[p[0]], 0);
    const total = Math.max(1, Math.round(count * FORCE.factors.find(f => force <= f.upTo).by));
    // Bishops of one colour cannot reach a foe that always stays on the other colour
    const shades = new Set(pieces.map(p => p[0] === 'B' ? shade(parse(p.slice(1))) : 'any'));
    const only = shades.size === 1 && (foe.as === 'B' || behavior.move === 'still') ? [...shades][0] : 'any';
    const room = Array.from({ length: 40 }, (_, k) => k + 24)         // Ranks 4 to 8, pawns only on ranks 5 to 7
      .filter(s => (foe.as !== 'P' || (row ? rank(s) === row - 1 : rank(s) >= 4 && rank(s) <= 6)) && (only === 'any' || shade(s) === only));
    let best, bestScore = Infinity;
    for (let i = 0; i < 200 && bestScore > 0; i++) {
      let free = [...room];
      const foes = [];
      while (foes.length < total && free.length) {
        const [s] = free.splice(Math.floor(rnd() * free.length), 1);
        foes.push({ at: name(s), as: foe.as, eats: foe.eats, ...behavior });
        // Cactuses that capture keep a distance of one square, or they would guard each other
        if (foe.still && foe.eats) free = free.filter(f => Math.abs(file(f) - file(s)) > 1 || Math.abs(rank(f) - rank(s)) > 1);
      }
      if (foes.length < total) continue;                               // No room was left, so try other squares
      const made = { pieces, foes }, pos = start(made), risk = riskySquares(pos);
      // Still foes that guard each other could never be captured safely
      const guarded = behavior.move === 'still' && foe.eats && pos.some(p => p.side === 'b' && reach(pos, p).some(t => at(pos, t)?.side === 'b'));
      const score = (knightLock(pos) || guarded ? 1000 : 0) + pos.reduce((sum, p) => sum + (p.side === 'w' ? (risk.has(p.sq) ? 10 : 0) : threatened(pos, p.id) ? 1 : 0), 0);
      if (score < bestScore) { best = made; bestScore = score; }
    }
    return best;
  }
  const notation = (pos, m) => {
    const p = pos.find(x => x.id === m.id);
    return (p.side === 'b' && p.type === 'K' ? '●' : p.type === 'P' ? '' : p.type)
      + name(m.from) + (m.takes ? 'x' : '-') + name(m.to) + (crowned(p, m.to) ? 'Q' : '');
  };
  return { start, at, movesOf, apply, threatened, riskySquares, rngFrom, reply, outcome, level, matchId, stepsOf, notation, name, parse, file, rank };
})();
