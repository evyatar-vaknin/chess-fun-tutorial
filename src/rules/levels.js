// The levels: data only, no rules and no screen
/*
  Each chapter teaches one piece. The last chapter combines several.
  Every chapter has 10 levels of rising difficulty. Black does not capture in levels 1 to 5, and does from level 6.
  Chapter P is the easy chapter against pawns. A pawn always captures, but only diagonally.
  pieces: the child's pieces. Piece letter, then square: R rook, B bishop, N knight, Q queen.
  foes:   the computer's side: discs, and in advanced levels black pieces too.
    as:   without it this is a disc, which moves one step in any direction. With it, a black piece: P pawn, N knight, B bishop, R rook, Q queen
    move: 'still'  stays in place (a still pawn still captures diagonally)
          'random' random move
          'flee'   runs to a square that is not attacked, if there is one
    slip: only for flee. The chance (0 to 1) that on a given turn it is careless and moves at random
    eats: true if the disc captures an adjacent piece. A black piece always captures, by the rules, so it is not needed there
*/
export const CHAPTERS = [
  { id: 'R', levels: [
    { pieces: ['Ra1'], foes: [{ at: 'a5', move: 'still' }, { at: 'e5', move: 'still' }, { at: 'e2', move: 'still' }] },
    { pieces: ['Ra1'], foes: [{ at: 'a7', move: 'still' }, { at: 'f7', move: 'still' }, { at: 'f3', move: 'still' }, { at: 'c3', move: 'still' }, { at: 'c6', move: 'still' }] },
    { pieces: ['Ra1'], foes: [{ at: 'd5', move: 'random' }] },
    { pieces: ['Ra1'], foes: [{ at: 'e5', move: 'flee', slip: 0.5 }] },
    { pieces: ['Ra1', 'Rh1'], foes: [{ at: 'e5', move: 'flee', slip: 0.25 }] },
    { pieces: ['Ra1'], foes: [{ at: 'd6', move: 'random', eats: true }, { at: 'g4', move: 'random', eats: true }] },
    { pieces: ['Ra1'], foes: [{ at: 'c6', move: 'random', eats: true }, { at: 'e5', move: 'random', eats: true }, { at: 'g7', move: 'random', eats: true }] },
    { pieces: ['Ra1'], foes: [{ at: 'g8', as: 'N', move: 'flee', slip: 0.5 }, { at: 'd6', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Ra1'], foes: [{ at: 'f8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'g5', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Ra1', 'Rh1'], foes: [{ at: 'd8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'c6', as: 'N', move: 'flee', slip: 0.5 }] },
  ] },
  { id: 'B', levels: [
    { pieces: ['Bc1'], foes: [{ at: 'g5', move: 'still' }, { at: 'd8', move: 'still' }, { at: 'a5', move: 'still' }] },
    { pieces: ['Bc1'], foes: [{ at: 'h6', move: 'still' }, { at: 'f8', move: 'still' }, { at: 'c5', move: 'still' }, { at: 'a7', move: 'still' }, { at: 'g1', move: 'still' }] },
    { pieces: ['Bc1'], foes: [{ at: 'd5', move: 'random' }] },
    { pieces: ['Bc1'], foes: [{ at: 'e6', move: 'flee', slip: 0.5 }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'e7', move: 'flee', slip: 0.5 }, { at: 'd5', move: 'flee', slip: 0.5 }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'c6', move: 'random', eats: true }, { at: 'e7', move: 'random', eats: true }, { at: 'g6', move: 'random', eats: true }] },
    { pieces: ['Bc1'], foes: [{ at: 'd6', move: 'random', eats: true }, { at: 'g4', move: 'random', eats: true }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'd8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'e6', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'b8', as: 'N', move: 'flee', slip: 0.5 }, { at: 'e6', move: 'flee', slip: 0.5, eats: true }, { at: 'g7', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'd8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'e8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'g7', move: 'flee', slip: 0.5, eats: true }] },
  ] },
  { id: 'N', levels: [
    { pieces: ['Nb1'], foes: [{ at: 'c3', move: 'still' }, { at: 'd5', move: 'still' }, { at: 'f6', move: 'still' }] },
    { pieces: ['Nb1'], foes: [{ at: 'd2', move: 'still' }, { at: 'f3', move: 'still' }, { at: 'e5', move: 'still' }, { at: 'c6', move: 'still' }, { at: 'a7', move: 'still' }] },
    { pieces: ['Nb1'], foes: [{ at: 'd5', move: 'random' }] },
    { pieces: ['Nb1'], foes: [{ at: 'e5', move: 'flee', slip: 0.5 }] },
    { pieces: ['Nb1', 'Ng1'], foes: [{ at: 'e5', move: 'flee', slip: 0.5 }, { at: 'd7', move: 'flee', slip: 0.5 }] },
    { pieces: ['Nb1', 'Ng1'], foes: [{ at: 'c6', move: 'random', eats: true }, { at: 'e7', move: 'random', eats: true }, { at: 'g5', move: 'random', eats: true }] },
    { pieces: ['Nb1'], foes: [{ at: 'd6', move: 'random', eats: true }, { at: 'g4', move: 'random', eats: true }] },
    { pieces: ['Nb1', 'Ng1'], foes: [{ at: 'd7', as: 'N', move: 'flee', slip: 0.5 }, { at: 'f6', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Nb1', 'Ng1'], foes: [{ at: 'f8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'd6', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Nb1', 'Ng1'], foes: [{ at: 'd8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }] },
  ] },
  { id: 'Q', levels: [
    { pieces: ['Qd1'], foes: [{ at: 'd6', move: 'still' }, { at: 'h2', move: 'still' }, { at: 'b2', move: 'still' }] },
    { pieces: ['Qd1'], foes: [{ at: 'd7', move: 'still' }, { at: 'h3', move: 'still' }, { at: 'h8', move: 'still' }, { at: 'b2', move: 'still' }, { at: 'b6', move: 'still' }] },
    { pieces: ['Qd1'], foes: [{ at: 'c6', move: 'random' }, { at: 'f6', move: 'random' }] },
    { pieces: ['Qd1'], foes: [{ at: 'f7', move: 'flee', slip: 0.5 }] },
    { pieces: ['Qd1'], foes: [{ at: 'c7', move: 'flee', slip: 0.25 }, { at: 'f7', move: 'flee', slip: 0.25 }] },
    { pieces: ['Qd1'], foes: [{ at: 'c7', move: 'random', eats: true }, { at: 'f7', move: 'random', eats: true }] },
    { pieces: ['Qd1'], foes: [{ at: 'b7', move: 'random', eats: true }, { at: 'e7', move: 'random', eats: true }, { at: 'g6', move: 'random', eats: true }] },
    { pieces: ['Qd1'], foes: [{ at: 'c6', as: 'N', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }] },
    { pieces: ['Qd1'], foes: [{ at: 'e8', as: 'Q', move: 'flee', slip: 0.5 }, { at: 'g7', move: 'flee', slip: 0.5, eats: true }] },
    { pieces: ['Qd1'], foes: [{ at: 'e8', as: 'Q', move: 'flee', slip: 0.5 }, { at: 'g8', as: 'N', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }] },
  ] },
  { id: 'P', levels: [
    { pieces: ['Ra1'], foes: [{ at: 'a5', as: 'P', move: 'still' }, { at: 'e5', as: 'P', move: 'still' }, { at: 'e3', as: 'P', move: 'still' }] },
    { pieces: ['Qd1'], foes: [{ at: 'd6', as: 'P', move: 'still' }, { at: 'h6', as: 'P', move: 'still' }, { at: 'b6', as: 'P', move: 'still' }] },
    { pieces: ['Bc1'], foes: [{ at: 'g5', as: 'P', move: 'still' }, { at: 'e7', as: 'P', move: 'still' }, { at: 'b4', as: 'P', move: 'still' }] },
    { pieces: ['Nb1'], foes: [{ at: 'c3', as: 'P', move: 'still' }, { at: 'd5', as: 'P', move: 'still' }, { at: 'f6', as: 'P', move: 'still' }] },
    { pieces: ['Ra1'], foes: [{ at: 'a6', as: 'P', move: 'still' }, { at: 'd6', as: 'P', move: 'still' }, { at: 'g4', as: 'P', move: 'still' }, { at: 'g7', as: 'P', move: 'still' }] },
    { pieces: ['Qd1'], foes: [{ at: 'f7', as: 'P', move: 'random' }] },
    { pieces: ['Bc1', 'Bf1'], foes: [{ at: 'e7', as: 'P', move: 'random' }] },
    { pieces: ['Ra1', 'Rh1'], foes: [{ at: 'd7', as: 'P', move: 'random' }] },
    { pieces: ['Qd1'], foes: [{ at: 'b7', as: 'P', move: 'random' }, { at: 'f7', as: 'P', move: 'random' }] },
    { pieces: ['Ra1', 'Qd1'], foes: [{ at: 'b7', as: 'P', move: 'random' }, { at: 'e7', as: 'P', move: 'random' }, { at: 'g7', as: 'P', move: 'random' }] },
  ] },
  { id: 'M', levels: [
    { pieces: ['Ra1', 'Bc1'], foes: [{ at: 'a5', move: 'still' }, { at: 'e5', move: 'still' }, { at: 'h6', move: 'still' }, { at: 'f8', move: 'still' }, { at: 'h5', move: 'still' }] },
    { pieces: ['Ra1', 'Nb1'], foes: [{ at: 'd6', move: 'random' }, { at: 'f5', move: 'random' }] },
    { pieces: ['Nb1', 'Bc1'], foes: [{ at: 'd6', move: 'flee', slip: 0.5 }, { at: 'f5', move: 'flee', slip: 0.5 }] },
    { pieces: ['Ra1', 'Nb1', 'Bc1'], foes: [{ at: 'c7', move: 'flee', slip: 0.5 }, { at: 'e6', move: 'flee', slip: 0.5 }, { at: 'g7', move: 'flee', slip: 0.5 }] },
    { pieces: ['Nb1', 'Bc1', 'Qd1'], foes: [{ at: 'b7', move: 'flee', slip: 0.1 }, { at: 'd6', move: 'flee', slip: 0.1 }, { at: 'e7', move: 'flee', slip: 0.1 }, { at: 'g6', move: 'flee', slip: 0.1 }] },
    { pieces: ['Ra1', 'Bc1'], foes: [{ at: 'c6', move: 'random', eats: true }, { at: 'e7', move: 'random', eats: true }, { at: 'g6', move: 'random', eats: true }] },
    { pieces: ['Nb1', 'Bc1'], foes: [{ at: 'g8', as: 'N', move: 'random' }, { at: 'e7', move: 'random', eats: true }, { at: 'c6', move: 'random', eats: true }] },
    { pieces: ['Ra1', 'Nb1'], foes: [{ at: 'd8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }] },
    { pieces: ['Qd1', 'Ng1'], foes: [{ at: 'b8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'c6', as: 'N', move: 'flee', slip: 0.5 }] },
    { pieces: ['Ra1', 'Bc1', 'Qd1', 'Ng1'], foes: [{ at: 'b8', as: 'R', move: 'flee', slip: 0.5 }, { at: 'c6', as: 'N', move: 'flee', slip: 0.5 }, { at: 'f8', as: 'B', move: 'flee', slip: 0.5 }, { at: 'e7', as: 'Q', move: 'flee', slip: 0.5 }, { at: 'g7', move: 'flee', slip: 0.5, eats: true }] },
  ] },
];
// Custom level: home squares of the child's pieces (which also set the maximum count), and the foes. K = disc
export const CUSTOM = {
  homes: { R: ['a1', 'h1'], B: ['c1', 'f1'], N: ['b1', 'g1'], Q: ['d1'] },
  foeTypes: ['K', 'P', 'N', 'B', 'R', 'Q'], maxFoes: 2,
  behavior: { move: 'flee', slip: 0.5 },
};
