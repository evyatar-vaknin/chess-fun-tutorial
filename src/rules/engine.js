// The engine: rules only, no screen. Every front end (browser, Android) uses it as is
import { HOMES, FOES, STEPS, SLIP, FORCE, RANDOM_FROM } from './levels.js';
import { makeThinker } from './think.js';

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

  // How pieces move. A new piece is a new row here (dirs + whether it slides)
  const DIAGONAL = AROUND.slice(4);
  const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const PIECES = {
    R: { dirs: STRAIGHT, slide: true }, B: { dirs: DIAGONAL, slide: true }, Q: { dirs: AROUND, slide: true },
    N: { dirs: JUMPS, slide: false }, K: { dirs: AROUND, slide: false },
    C: { dirs: [], slide: false },               // A cactus: it never moves and never captures
  };

  // A black pawn moves down towards rank 1, a white pawn moves up
  const ahead = p => p.side === 'b' ? -1 : 1;
  const start = level => [
    ...level.pieces.map((p, i) => ({ id: 'w' + i, side: 'w', type: p[0], sq: parse(p.slice(1)) })),
    ...level.foes.map((d, i) => ({ id: 'b' + i, side: 'b', type: d.as, sq: parse(d.at) })),
  ];
  // A puzzle { white: 'Kg1 Ra7', black: 'Ke8' } as a level
  const puzzle = ({ white, black }) => ({ pieces: white.split(' '), foes: black.split(' ').map(p => ({ as: p[0], at: p.slice(1) })) });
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
  const attacked = (pos, sq, by = 'w') => pos.some(p => p.side === by && reach(pos, p).includes(sq));
  const other = side => side === 'w' ? 'b' : 'w';
  const kingOf = (pos, side = 'b') => pos.find(p => p.type === 'K' && p.side === side);
  // Only legal moves: a king is never captured, and no move leaves the mover's own king attacked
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
      else if (hit.side !== p.side && hit.type !== 'K') out.push({ id: p.id, from: p.sq, to: s, takes: hit.id });
    }
    const king = p.type === 'K' ? p : kingOf(pos, p.side);
    return king ? out.filter(m => !attacked(apply(pos, m), king === p ? m.to : king.sq, other(p.side))) : out;
  }
  // A pawn that reaches the last rank becomes a queen
  const crowned = (p, to) => p.type === 'P' && rank(to) === (p.side === 'b' ? 0 : 7);
  const apply = (pos, m) => pos.filter(p => p.id !== m.takes)
    .map(p => p.id === m.id ? { ...p, sq: m.to, type: crowned(p, m.to) ? 'Q' : p.type } : p);
  const threatened = (pos, id) => attacked(pos, pos.find(p => p.id === id).sq);
  // Squares where the side by can capture: the foes, or white when a person plays black. The piece about to move does not count as a blocker.
  // A king cannot capture a protected piece, so a square next to it is risky only when no other piece protects it
  function riskySquares(pos, movingId, by = 'b') {
    const rest = pos.filter(p => p.id !== movingId);
    return new Set(rest.filter(d => d.side === by).flatMap(d =>
      reach(rest, d).filter(s => d.type !== 'K' || !attacked(rest.filter(p => p.id !== d.id && p.sq !== s), s, other(by)))));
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
  function reply(pos, rnd, slip = SLIP) {
    const m = choose(pos, rnd, slip);
    return m && !m.takes && knightLock(apply(pos, m)) ? null : m;    // Skips one turn so the level stays solvable
  }
  const think = makeThinker(PIECES);
  // A black piece that can capture always does, and takes the best capture. A careless turn is random, see SLIP
  function choose(pos, rnd, slip) {
    const foes = pos.filter(p => p.side === 'b'), all = foes.flatMap(d => movesOf(pos, d));
    if (!all.length) return null;
    const eating = all.filter(m => m.takes), king = foes.some(d => d.type === 'K');
    const careless = rnd() < (king || foes.some(d => threatened(pos, d.id)) ? slip.attacked : slip.calm);
    if (eating.length) return pick(king ? biggest(pos, eating) : think(pos, eating), rnd);
    if (careless) return pick(saving(pos, all) || pick(foes.map(d => movesOf(pos, d)).filter(l => l.length), rnd), rnd);
    return king ? roomiest(pos, all) : pick(think(pos, all), rnd);
  }
  // The captures that take the most valuable piece
  function biggest(pos, moves) {
    const value = m => FORCE.value[at(pos, m.to).type], most = Math.max(...moves.map(value));
    return moves.filter(m => value(m) === most);
  }
  // A foe is protected when another foe could capture back on its square, and loose when it can be captured for free
  const guarded = (pos, d) => pos.some(p => p.side === 'b' && p.id !== d.id && reach(pos, p).includes(d.sq));
  const loose = pos => pos.filter(d => d.side === 'b' && threatened(pos, d.id) && !guarded(pos, d));
  // On a careless turn too, a loose foe that another one can protect is protected. null when there is nothing to protect
  function saving(pos, moves) {
    const danger = loose(pos).map(d => d.id);
    if (!danger.length) return null;
    const saves = moves.map(m => ({ m, next: apply(pos, m) })).map(o => ({ ...o, left: loose(o.next).length }))
      .filter(o => o.left < danger.length && o.next.some(d => danger.includes(d.id) && guarded(o.next, d)));
    const least = Math.min(...saves.map(o => o.left));
    return saves.length ? saves.filter(o => o.left === least).map(o => o.m) : null;
  }
  // Every move of a king is safe, so a king that flees goes where it has the most room, and towards the centre
  function roomiest(pos, moves) {
    const middle = s => Math.max(Math.abs(file(s) - 3.5), Math.abs(rank(s) - 3.5));
    const room = m => { const next = apply(pos, m); return movesOf(next, next.find(p => p.id === m.id)).length - middle(m.to); };
    return moves.reduce((a, b) => room(b) > room(a) ? b : a);
  }
  const shade = s => (file(s) + rank(s)) % 2;
  // Bishops alone can never reach a foe that always stays on the other colour
  function wrongShade(pos) {
    const mine = pos.filter(p => p.side === 'w');
    return mine.length > 0 && mine.every(p => p.type === 'B') && pos.some(d => d.side === 'b' && (d.type === 'B' || d.type === 'C')
      && !mine.some(p => shade(p.sq) === shade(d.sq)));
  }
  // One knight against one black knight: both change colour every turn, so if they share a colour on the child's turn, a capture is impossible
  const knightLock = pos => pos.length === 2 && pos.every(p => p.type === 'N') && shade(pos[0].sq) === shade(pos[1].sq);
  const inCheck = (pos, side = 'b') => { const k = kingOf(pos, side); return !!k && attacked(pos, k.sq, other(side)); };
  // The side to move has no legal move. A cactus never moves, so a board with only cacti is not stuck
  const isStuck = (pos, turn) => pos.some(p => p.side === turn && p.type !== 'C') && !pos.some(p => p.side === turn && movesOf(pos, p).length);
  // turn is the side to move. 'draw' is stalemate: that side has no legal move, and its king, if it has one, is not attacked
  function outcome(pos, turn) {
    if (kingOf(pos, turn) && isStuck(pos, turn)) return !inCheck(pos, turn) ? 'draw' : turn === 'b' ? 'win' : 'loss';
    if (!pos.some(p => p.side === 'b')) return 'win';
    if (!pos.some(p => p.side === 'w') || wrongShade(pos)) return 'loss';
    return isStuck(pos, turn) ? 'draw' : null;
  }

  // White is to move, and can give checkmate in n moves whatever black replies
  const all = (pos, side) => pos.filter(p => p.side === side).flatMap(p => movesOf(pos, p));
  const mateIn = (pos, n) => n > 0 && all(pos, 'w').some(m => {
    const next = apply(pos, m), result = outcome(next, 'b');
    return result ? result === 'win' : n > 1 && all(next, 'b').every(r => mateIn(apply(next, r), n - 1));
  });
  // Black's reply in a puzzle to a move that was not checkmate, when white has n more moves. If the move was wrong, the reply
  // is one that stops the checkmate, and it shows what the move missed: the piece that moved is captured, or else the king gets
  // away, or else another piece helps it. If the move was right, no reply stops it
  function escape(pos, missed, n = 0) {
    const every = all(pos, 'b'), stops = every.filter(m => !mateIn(apply(pos, m), n)), list = stops.length ? stops : every;
    const runs = list.filter(m => m.id === kingOf(pos).id);
    return list.find(m => m.takes === missed.id) || runs.find(m => m.takes) || (runs.length ? roomiest(pos, runs) : list[0] || null);
  }

  // The child's pieces in a match { pieces: { R: 1, N: 2 }, foe: 'P' }, and a short name for the match
  const whites = match => Object.keys(HOMES).flatMap(t => HOMES[t].slice(0, match.pieces[t] || 0).map(h => t + h));
  const matchId = match => Object.keys(HOMES).filter(t => match.pieces[t]).map(t => t + match.pieces[t]).join('') + '-' + match.foe;
  const stepsOf = match => STEPS[FOES.find(f => f.id === match.foe).steps];
  // Every pawn of the child has a pawn or a cactus in front of it on its file, so none can become a queen, and there is no
  // other piece to clear the way, except bishops, which may stand on the wrong colour for it
  function walledIn(pos) {
    const mine = pos.filter(p => p.side === 'w'), walled = p => pos.some(d => d.side === 'b' && (d.type === 'P' || d.type === 'C')
      && file(d.sq) === file(p.sq) && d.sq > p.sq);
    return mine.some(p => p.type === 'P') && mine.every(p => p.type === 'B' || p.type === 'P' && walled(p));
  }
  // Whatever the child moves first, a foe can capture. For a lone knight this is a loss before the game begins
  const cornered = pos => pos.filter(p => p.side === 'w').flatMap(p => movesOf(pos, p)).every(m => {
    const next = apply(pos, m), risk = riskySquares(next);
    return next.some(p => p.side === 'w' && risk.has(p.sq));
  });
  // How far a start is from the wanted one, see STEPS. 0 is exact
  function flaws(pos, want) {
    const foes = pos.filter(p => p.side === 'b'), easy = loose(pos), linked = foes.filter(d => guarded(pos, d)).length;
    // The child moves first, so a free foe is captured before it can do harm
    const risk = riskySquares(want === 'free' && easy.length ? pos.filter(p => p !== easy[0]) : pos);
    const wrong = {
      free: 3 * Math.abs(easy.length - 1) + linked + foes.filter(d => rank(d.sq) === 2).length / 10,       // Rank 3 only when needed
      apart: 3 * easy.length + linked,
      linked: 3 * easy.length + foes.length - linked,
    };
    // Capturing the free foe moves a pawn to another file, which must not wall in the pawns either
    const takes = want === 'free' && easy.length ? pos.filter(p => p.side === 'w').flatMap(p => movesOf(pos, p)).filter(m => m.takes === easy[0].id) : [];
    const walled = walledIn(pos) || takes.length > 0 && takes.every(m => walledIn(apply(pos, m)));
    return (knightLock(pos) || inCheck(pos) || walled ? 1000 : 0) + 10 * pos.filter(p => p.side === 'w' && risk.has(p.sq)).length + (wrong[want] || 0);
  }
  // Level n of a match, counted from 0. The same match, number and seed always give the same level.
  // After the last step the level is random: the seed also picks its difficulty
  function level(match, n, seed = '') {
    const seen = new Set();                       // The starts of the levels before it, so that they do not repeat
    const alone = build(match, n, seed, seen);
    if (n >= stepsOf(match).length || alone.foes.length > 2) return alone;       // Three foes or more practically never repeat
    for (let i = 0; ; i++) {
      const made = build(match, i, seed, seen);
      if (i === n) return made;
      seen.add(layoutOf(made));
    }
  }
  const layoutOf = made => made.foes.map(f => f.at).sort().join();
  function build(match, n, seed, seen) {
    const rnd = rngFrom(`${matchId(match)}:${n}:${seed}`), steps = stepsOf(match), foe = FOES.find(f => f.id === match.foe);
    const { count, few = count, rank: row, start: wish } = steps[n] || pick(steps.slice(RANDOM_FROM), rnd);
    const pieces = whites(match), force = pieces.reduce((sum, p) => sum + FORCE.value[p[0]], 0);
    const total = foe.as === 'K' ? 1 : Math.max(1, Math.round((pieces.some(p => 'RQ'.includes(p[0])) ? count : few) * FORCE.factors.find(f => force <= f.upTo).by));
    // One capture wins against a foe that is alone, so it is free only at the first level
    const want = total === 1 && n > 0 && wish === 'free' ? 'apart' : wish;
    // Bishops of one colour cannot reach a foe that always stays on the other colour
    const shades = new Set(pieces.map(p => p[0] === 'B' ? shade(parse(p.slice(1))) : 'any'));
    const only = shades.size === 1 && (foe.as === 'B' || foe.as === 'C') ? [...shades][0] : 'any';
    // Ranks 4 to 8, and pawns 5 to 7. A free foe can also be on rank 3, because a knight reaches no farther on its first move
    const fits = r => want === 'free' && r === 3 || (row ? r === row : foe.as === 'P' ? r >= 5 && r <= 7 : r >= 4);
    const room = Array.from({ length: 64 }, (_, s) => s).filter(s => fits(rank(s) + 1) && (only === 'any' || shade(s) === only));
    let best, bestScore = Infinity;
    for (let i = 0; i < 200 && bestScore > 0; i++) {
      const spots = [...room];
      const foes = Array.from({ length: total }, () => ({ at: name(spots.splice(Math.floor(rnd() * spots.length), 1)[0]), as: foe.as }));
      const made = { pieces, foes }, pos = start(made);
      let score = flaws(pos, want) + (seen.has(layoutOf(made)) ? 2 : 0);
      if (score < bestScore && cornered(pos)) score += 1000;        // Checked last, and only when it matters, because it is slow
      if (score < bestScore) { best = made; bestScore = score; }
    }
    return best;
  }
  const notation = (pos, m) => {
    const p = pos.find(x => x.id === m.id), next = apply(pos, m);
    return (p.type === 'P' ? '' : p.type)
      + name(m.from) + (m.takes ? 'x' : '-') + name(m.to) + (crowned(p, m.to) ? 'Q' : '')
      + (p.side === 'w' && inCheck(next) ? outcome(next, 'b') === 'win' ? '#' : '+' : '');
  };
  return { PIECES, start, puzzle, mateIn, escape, at, movesOf, apply, threatened, riskySquares, rngFrom, reply, inCheck, outcome, level, matchId, stepsOf, notation, name, parse, file, rank };
})();
