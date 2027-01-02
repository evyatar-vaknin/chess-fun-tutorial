// The puzzles of the advanced mode: data only, like levels.js. White moves, and gives checkmate in one move or in two.
const OPENING = 'Ke1 Ra1 Nb1 Bc1 Ng1 Rh1 Bc4 Pa2 Pb2 Pc2 Pd2 Pe4 Pf2 Pg2 Ph2';      // White in scholar's mate, without the queen
const REPLY = 'Ke8 Qd8 Ra8 Bc8 Rh8 Nc6 Pa7 Pb7 Pc7 Pe5 Pf7 Pg7 Ph7';                // The black pieces that stand the same in all three
/*
  Each idea is shown on the board once, in a position of its own, and then the child plays its puzzles.
  show:    the position of the demonstration, and white's moves in it, which the computer plays
  puzzles: the positions the child plays. Any way to checkmate by the rules solves a puzzle. The tests check that there is
           exactly one, so that solving it means finding the idea
  A position is written as 'Kg1 Ra7' for each side. id is the name of the saved star, so it must not change
*/
const IN_ONE = [
  // Two rooks: one guards the row next to the king, and the other gives check
  { show: { white: 'Kg1 Ra7 Rb2', black: 'Ke8', move: 'b2b8' }, puzzles: [
    { id: 'rooks-1', white: 'Kg1 Rh7 Ra3', black: 'Kd8' },
    { id: 'rooks-2', white: 'Kc3 Rg8 Rb1', black: 'Kh4' },
  ] },
  // The back row: the king is shut in behind its own pawns
  { show: { white: 'Kg1 Re1', black: 'Kg8 Pf7 Pg7 Ph7', move: 'e1e8' }, puzzles: [
    { id: 'back-1', white: 'Kg1 Rd1', black: 'Kb8 Pa7 Pb7 Pc7' },
    { id: 'back-2', white: 'Kg1 Qd3 Pf2 Pg2 Ph2', black: 'Kg8 Ra2 Pf7 Pg7 Ph7' },
  ] },
  // The queen stands next to the king, and her own king protects her
  { show: { white: 'Kf6 Qb4', black: 'Ke8', move: 'b4e7' }, puzzles: [
    { id: 'queen-1', white: 'Kb6 Qg3', black: 'Kc8' },
    { id: 'queen-2', white: 'Kf3 Qc8', black: 'Kh4' },
  ] },
  // A rook on the edge, and the two kings face each other, so the way off the edge is shut
  { show: { white: 'Ke6 Ra1', black: 'Ke8', move: 'a1a8' }, puzzles: [
    { id: 'rook-1', white: 'Kc6 Rh1', black: 'Kc8' },
    { id: 'rook-2', white: 'Kf4 Rb1', black: 'Kh4' },
  ] },
  // A pawn becomes a queen, and that is checkmate
  { show: { white: 'Kg1 Pe7', black: 'Kg8 Pf7 Pg7 Ph7', move: 'e7e8' }, puzzles: [
    { id: 'pawn-1', white: 'Kg1 Pd7', black: 'Ka8 Pa7 Pb7' },
    { id: 'pawn-2', white: 'Kg6 Pb7', black: 'Kg8 Bf2' },
  ] },
  // The queen next to the king again, and another piece protects the queen
  { show: { white: 'Kg1 Qh6 Pf6', black: 'Kg8 Rf8 Pf7 Ph7', move: 'h6g7' }, puzzles: [
    { id: 'helper-1', white: 'Kg1 Qh5 Bd3', black: 'Kg8 Rf8 Pf7 Pg7' },
    { id: 'helper-2', white: 'Kg1 Qa4 Nb5', black: 'Kb8 Rc8 Pb7 Pc7' },
  ] },
  // Scholar's mate: the same with a bishop, at the start of a real game, with all the pieces on the board.
  // 1. e4 e5 2. Bc4 Nc6, then the queen comes out and black does not protect f7
  { show: { white: `${OPENING} Qh5`, black: `${REPLY} Ng8 Bc5 Pd7`, move: 'h5f7' }, puzzles: [
    { id: 'scholar-1', white: `${OPENING} Qf3`, black: `${REPLY} Ng8 Bf8 Pd6` },
    { id: 'scholar-2', white: `${OPENING} Qh5`, black: `${REPLY} Nf6 Bf8 Pd7` },
  ] },
  // The knight jumps in: the king is shut in by its own pieces
  { show: { white: 'Kg1 Ne5', black: 'Kh8 Rg8 Pg7 Ph7', move: 'e5f7' }, puzzles: [
    { id: 'knight-1', white: 'Kg1 Nd5', black: 'Ka8 Rb8 Pa7 Pb7' },
    { id: 'knight-2', white: 'Kg1 Qc4 Ng5', black: 'Kh8 Rg8 Qa5 Pg7 Ph7' },
  ] },
];
// Checkmate in two moves. In almost all of them black has only one reply to the first move. The exception is the chase,
// where the king has a few squares and the same move is checkmate on all of them
const WALL = 'Pf7 Pg7 Ph7', HOME = 'Kg1 Pf2 Pg2 Ph2';      // The pawns in front of a black king, and a white king behind its own
const IN_TWO = [
  // Two pieces on one line against one guard of the back row: the first is captured, and the second gives checkmate
  { show: { white: 'Kg1 Re1 Re2', black: `Kg8 Ra8 ${WALL}`, move: 'e2e8 e1e8' }, puzzles: [
    { id: 'trade-1', white: 'Kg1 Rd1 Rd2', black: 'Kb8 Rh8 Pa7 Pb7 Pc7' },
    { id: 'trade-2', white: `${HOME} Qe2 Re1`, black: `Kg8 Rd8 Na5 ${WALL}` },
    { id: 'trade-3', white: `${HOME} Qd3 Rd1`, black: `Kg8 Rb8 Bb7 ${WALL}` },
  ] },
  // Two rooks chase the king to the edge, one row at a time
  { show: { white: 'Kg1 Ra6 Rb5', black: 'Ke7', move: 'b5b7 a6a8' }, puzzles: [
    { id: 'chase-1', white: 'Kb1 Rh6 Ra5', black: 'Kd7' },
    { id: 'chase-2', white: 'Kb2 Rf1 Re2', black: 'Kg5' },
    { id: 'chase-3', white: 'Kg1 Rc8 Rd7', black: 'Kb4' },
  ] },
  // The king comes closer first, and then the queen gives checkmate
  { show: { white: 'Ke5 Qd7', black: 'Kh4', move: 'e5f4 d7h7' }, puzzles: [
    { id: 'step-1', white: 'Ka4 Qc5', black: 'Ka1' },
    { id: 'step-2', white: 'Ka3 Qd6', black: 'Kc1' },
  ] },
  // The same with a rook, and then a rook that shuts the king in
  { show: { white: 'Kc5 Re1', black: 'Kd8', move: 'c5c6 e1e8' }, puzzles: [
    { id: 'face-1', white: 'Ke4 Rc7', black: 'Kd1' },
    { id: 'face-2', white: 'Kd1 Rd6', black: 'Ka1' },
    { id: 'face-3', white: 'Kg3 Rd3', black: 'Kf1' },
  ] },
  // A pawn that becomes a queen
  { show: { white: 'Kg1 Pd7 Rd1', black: `Kg8 Rb8 ${WALL}`, move: 'd7d8 d1d8' }, puzzles: [
    { id: 'crown-1', white: 'Kg1 Pc7 Rc1 Pg2', black: `Kg8 Ra8 Be4 ${WALL}` },
    { id: 'crown-2', white: 'Kf5 Pd7', black: 'Kh5' },
    { id: 'crown-3', white: 'Kg5 Pb7', black: 'Kh8' },
  ] },
  // The queen, protected by another piece, chases the king into the corner of its own pieces
  { show: { white: 'Kg1 Qh5 Bd3', black: 'Kg8 Re8 Be7 Pf7 Pg7', move: 'h5h7 h7h8' }, puzzles: [
    { id: 'hunt-1', white: `${HOME} Qd3 Bb1`, black: `Kg8 Re8 Qd8 Be7 ${WALL}` },
    { id: 'hunt-2', white: 'Kg1 Qh5 Ng5 Pg2', black: 'Kg8 Re8 Qd8 Be7 Pf6 Pg7' },
  ] },
  // The queen is given up to pull the king out to the edge, and a rook gives checkmate there
  { show: { white: 'Kg1 Qh5 Ne7 Rd3', black: 'Kh8 Rf8 Pg7 Ph7', move: 'h5h7 d3h3' }, puzzles: [
    { id: 'pull-1', white: 'Kg1 Qa4 Nd7 Rf3', black: 'Ka8 Rc8 Pa7 Pb7' },
    { id: 'pull-2', white: 'Kg1 Qh4 Ne7 Re3 Pg2 Ph2', black: `Kh8 Rf8 Qb2 ${WALL}` },
  ] },
  // The queen is given up so that the king is shut in by its own pieces, and the knight gives checkmate
  { show: { white: 'Kg1 Qc4 Nh6', black: 'Kh8 Ra8 Pg7 Ph7', move: 'c4g8 h6f7' }, puzzles: [
    { id: 'shut-1', white: 'Kg1 Qe5 Na6', black: 'Ka8 Rd8 Pa7 Pb7' },
    { id: 'shut-2', white: 'Kg1 Qf4 Na6 Pf2', black: 'Ka8 Rd8 Bd7 Pa7 Pb7' },
  ] },
];
// moves is the number of moves to checkmate
export const IDEAS = [IN_ONE, IN_TWO].flatMap((ideas, i) => ideas.map(idea => ({ ...idea, moves: i + 1 })));
// All the puzzles in order. first marks the one that opens an idea, where the demonstration plays by itself
export const PUZZLES = IDEAS.flatMap(({ show, puzzles, moves }) => puzzles.map((p, i) => ({ ...p, show, moves, first: i === 0 })));
