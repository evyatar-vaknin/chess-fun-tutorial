// How the computer thinks: it looks a few moves ahead and picks the move that serves its goals best.
// The goals are in worth(): keep its pieces, capture the child's, bring a pawn to the last rank, and stop the child's pawns.
// Between moves that are equally good it presses the child: it attacks pieces that nothing protects, leaves them fewer safe
// squares, and sets traps, where a piece can be captured only at a loss.
// It expects the child to answer with the best move, and knows that a black piece that can capture must capture.
// Not used for a king, whose only goal is to run

// The pieces are the table of moves from the engine: { R: { dirs, slide }, ... }
export function makeThinker(pieces) {
  // The board is an array of 64: 0 is empty, a positive code is the child's piece and a negative one is black
  const CODES = ['', 'P', 'N', 'B', 'R', 'Q', 'C'], PAWN = 1, QUEEN = 5;
  const VALUE = [0, 100, 300, 300, 500, 900, 100];
  const MARCH = [0, 400, 220, 110, 50, 20, 0, 0];    // What a pawn adds by the ranks left to its last one: more as it gets near
  const OVER = 100000;                               // No pieces left. Plies are taken off, so black delays a loss and hurries a win
  // For every piece and square: the squares it can go to, one list for each direction
  const RAYS = CODES.map(type => Array.from({ length: 64 }, (_, sq) => !pieces[type] ? [] : pieces[type].dirs.map(([df, dr]) => {
    const ray = [];
    for (let f = (sq & 7) + df, r = (sq >> 3) + dr; f >= 0 && f < 8 && r >= 0 && r < 8; f += df, r += dr) {
      ray.push(r * 8 + f);
      if (!pieces[type].slide) break;
    }
    return ray;
  }).filter(ray => ray.length)));
  let board, nodes, limit;

  // Moves are numbers: from * 64 + to. Captures are apart, and black must play one if it has any
  function movesFor(side) {
    const takes = [], quiet = [];
    for (let sq = 0; sq < 64; sq++) {
      const code = board[sq] * side;
      if (code <= 0) continue;
      if (code === PAWN) {                           // The child's pawns move up, and black's move down
        const one = sq + 8 * side;
        if (one < 0 || one > 63) continue;
        if (!board[one]) {
          quiet.push(sq * 64 + one);
          if (sq >> 3 === (side > 0 ? 1 : 6) && !board[one + 8 * side]) quiet.push(sq * 64 + one + 8 * side);
        }
        if ((sq & 7) > 0 && board[one - 1] * side < 0) takes.push(sq * 64 + one - 1);
        if ((sq & 7) < 7 && board[one + 1] * side < 0) takes.push(sq * 64 + one + 1);
        continue;
      }
      for (const ray of RAYS[code][sq]) for (const to of ray) {
        if (!board[to]) { quiet.push(sq * 64 + to); continue; }
        if (board[to] * side < 0) takes.push(sq * 64 + to);
        break;
      }
    }
    // The most valuable captures first, so that the search can skip more
    if (takes.length > 1) takes.sort((a, b) => VALUE[Math.abs(board[b & 63])] - VALUE[Math.abs(board[a & 63])]);
    return { takes, quiet };
  }
  // How good the position is for black
  function worth(ply) {
    let sum = 0, mine = 0, childs = 0;
    for (let sq = 0; sq < 64; sq++) {
      const code = board[sq];
      if (code > 0) { childs++; sum -= VALUE[code] + (code === PAWN ? MARCH[7 - (sq >> 3)] : 0); }
      else if (code < 0) { mine++; sum += VALUE[-code] + (code === -PAWN ? MARCH[sq >> 3] : 0); }
    }
    return !mine ? ply - OVER : !childs ? OVER - ply : sum;
  }
  // A pawn that reaches the last rank becomes a queen
  const landed = (code, to) => code === -PAWN && to < 8 ? -QUEEN : code === PAWN && to > 55 ? QUEEN : code;
  // Plays a move, looks on, and takes it back
  function after(move, side, depth, ply, alpha, beta) {
    const from = move >> 6, to = move & 63, code = board[from], hit = board[to];
    board[to] = landed(code, to); board[from] = 0;
    const value = -look(-side, depth, ply + 1, -beta, -alpha);
    board[from] = code; board[to] = hit;
    return value;
  }
  // The value for the side to move. When the depth ends, only captures go on, so an exchange is never cut in the middle
  function look(side, depth, ply, alpha, beta) {
    nodes++;
    const now = -side * worth(ply);
    if (Math.abs(now) > OVER / 2 || nodes > limit) return now;
    const { takes, quiet } = movesFor(side), forced = side < 0 && takes.length > 0;
    if (!takes.length && !quiet.length) return 0;      // A draw: better than losing pieces, and worse than being ahead
    let best = -Infinity;
    if (depth <= 0 && !forced) {
      best = now;
      if (best >= beta) return best;
      if (best > alpha) alpha = best;
    }
    for (const move of depth <= 0 || forced ? takes : takes.concat(quiet)) {
      const value = after(move, side, depth - 1, ply, alpha, beta);
      if (value > best) best = value;
      if (best >= beta) break;
      if (best > alpha) alpha = best;
    }
    return best;
  }

  // The squares a side attacks: how many of its pieces reach each one
  function reached(side) {
    const out = new Array(64).fill(0);
    for (let sq = 0; sq < 64; sq++) {
      const code = board[sq] * side;
      if (code <= 0) continue;
      if (code === PAWN) {
        for (const df of [-1, 1]) if ((sq & 7) + df >= 0 && (sq & 7) + df < 8 && sq + 8 * side >= 0 && sq + 8 * side < 64) out[sq + 8 * side + df]++;
        continue;
      }
      for (const ray of RAYS[code][sq]) for (const to of ray) { out[to]++; if (board[to]) break; }
    }
    return out;
  }
  // How hard a move presses the child: the pieces it attacks that nothing protects, and how few safe squares they have left
  function pressure(m) {
    const code = board[m.from], hit = board[m.to];
    board[m.to] = landed(code, m.to); board[m.from] = 0;
    const black = reached(-1), white = reached(1), { quiet } = movesFor(1);
    let score = 0;
    for (let sq = 0; sq < 64; sq++) if (board[sq] > 0 && black[sq] && !white[sq]) score += 10;
    for (const move of quiet) if (!black[move & 63]) score--;
    board[m.from] = code; board[m.to] = hit;
    return score;
  }

  // How many captures a move offers the child that would cost at least a pawn. The move is a best one, so a child who sees
  // the trap gains nothing from it
  function traps(m, top) {
    const code = board[m.from], hit = board[m.to];
    board[m.to] = landed(code, m.to); board[m.from] = 0;
    limit = Infinity;
    const baits = movesFor(1).takes.filter(take => -after(take, 1, 1, 1, -Infinity, Infinity) >= top + VALUE[PAWN]);
    board[m.from] = code; board[m.to] = hit;
    return baits.length;
  }

  // The best of the moves, or several when they are equal. Looks one more move ahead as long as the effort allows.
  // The effort counts positions and not time, so the same position always brings the same answer
  return function best(pos, moves, effort = 6000, deepest = 8) {
    if (moves.length < 2) return moves;
    board = new Array(64).fill(0);
    for (const p of pos) board[p.sq] = CODES.indexOf(p.type) * (p.side === 'b' ? -1 : 1);
    nodes = 0;
    const order = moves.map(m => ({ m, value: 0, near: 0 }));
    for (let depth = 1; depth <= deepest; depth += 2) {
      const before = nodes, values = [];
      limit = depth > 1 ? effort * 2 : Infinity;       // A look that turns out too long is dropped, and the one before it decides
      let top = -Infinity;
      for (const { m } of order) {
        values.push(after(m.from * 64 + m.to, -1, depth, 0, top - 1, Infinity));
        if (nodes > limit) break;
        top = Math.max(top, values.at(-1));
      }
      if (nodes > limit) break;
      order.forEach((o, i) => { o.value = values[i]; if (depth === 1) o.near = o.value; });
      order.sort((a, b) => b.value - a.value);
      if (Math.abs(top) > OVER / 2 || nodes + (nodes - before) * 8 > effort) break;
    }
    // Equal in the long run, such as when everything is lost anyway: the better one for now, so black never gives up
    const top = order[0].value, equal = order.filter(o => o.value === top), near = Math.max(...equal.map(o => o.near));
    const good = equal.filter(o => o.near === near).map(o => o.m);
    const trapping = good.map(m => ({ m, n: (Math.abs(top) > OVER / 2 ? 0 : 15 * traps(m, top)) + pressure(m) })), most = Math.max(...trapping.map(o => o.n));
    return trapping.filter(o => o.n === most).map(o => o.m);
  };
}
