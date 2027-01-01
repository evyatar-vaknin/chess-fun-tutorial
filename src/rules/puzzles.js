// The puzzles of the advanced mode: data only, like levels.js. White moves, and one move is checkmate.
/*
  Each idea is shown on the board once, in a position of its own, and then the child plays its puzzles.
  show:    the position of the demonstration, and the move that the computer plays in it
  puzzles: the positions the child plays. Any move that is checkmate by the rules solves a puzzle. The tests check that there is
           exactly one, so that solving it means finding the idea
  A position is written as 'Kg1 Ra7' for each side. id is the name of the saved star, so it must not change
*/
export const IDEAS = [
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
  // The same, and another piece protects the queen
  { show: { white: 'Kg1 Qh6 Pf6', black: 'Kg8 Rf8 Pf7 Ph7', move: 'h6g7' }, puzzles: [
    { id: 'helper-1', white: 'Kg1 Qh5 Bd3', black: 'Kg8 Rf8 Pf7 Pg7' },
    { id: 'helper-2', white: 'Ke1 Qh5 Bc4 Pe4', black: 'Ke8 Qd8 Bf8 Nc6 Pd7 Pe5 Pf7 Ph7' },
  ] },
  // The knight jumps in: the king is shut in by its own pieces
  { show: { white: 'Kg1 Ne5', black: 'Kh8 Rg8 Pg7 Ph7', move: 'e5f7' }, puzzles: [
    { id: 'knight-1', white: 'Kg1 Nd5', black: 'Ka8 Rb8 Pa7 Pb7' },
    { id: 'knight-2', white: 'Kg1 Qc4 Ng5', black: 'Kh8 Rg8 Qa5 Pg7 Ph7' },
  ] },
];
// All the puzzles in order. first marks the one that opens an idea, where the demonstration plays by itself
export const PUZZLES = IDEAS.flatMap(idea => idea.puzzles.map((p, i) => ({ ...p, show: idea.show, first: i === 0 })));
