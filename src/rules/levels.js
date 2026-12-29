// The levels: data only, no rules and no screen
/*
  A game is a match: the child's pieces against one kind of foe. Every match has the same ten steps of rising
  difficulty, and after them endless random levels. The engine places the foes (Engine.level).
*/
// The child's pieces: home squares, which also set the maximum count
export const HOMES = { R: ['a1', 'h1'], B: ['c1', 'f1'], N: ['b1', 'g1'], Q: ['d1'] };
/*
  The kinds of foe to choose from, in the order of the menu.
  as:    a black piece: P pawn, N knight, B bishop, R rook, Q queen, K king. C is a cactus, which never moves and never captures
  steps: its row in STEPS
  drift: the chance (0 to 1) that on a given turn, when no foe is about to be captured for free, the foes forget to keep
         protecting each other. Without it, two pieces can guard each other forever and the level cannot be won.
         Pawns cannot step back and forth, so they drift less. A lone king and a cactus have nothing to protect with
  Every foe is won by capturing all of them, except the king, which is won by checkmate
*/
export const FOES = [
  { id: 'P', as: 'P', steps: 'pawn', drift: 0.3 },
  { id: 'N', as: 'N', steps: 'piece', drift: 0.5 },
  { id: 'B', as: 'B', steps: 'piece', drift: 0.5 },
  { id: 'R', as: 'R', steps: 'strong', drift: 0.5 },
  { id: 'Q', as: 'Q', steps: 'strong', drift: 0.5 },
  { id: 'K', as: 'K', steps: 'king' },
  { id: 'C', as: 'C', steps: 'cactus' },
];
/*
  count: how many foes, for a middling set of pieces. FORCE adapts it to the pieces the child chose. There is only ever one king
  move:  'random' random move
         'flee'   runs to a square that is not attacked, if there is one. A king runs to where it has the most room
  slip:  only for flee. The chance (0 to 1) that on a given turn it is careless and moves at random
  rank:  the rank they all start on, if it is fixed. For pawns, 7 is the farthest from becoming a queen.
         For a king, 8 is the edge, where checkmate is closest
*/
export const STEPS = {
  king: [
    { count: 1, move: 'random', rank: 8 },
    { count: 1, move: 'random', rank: 7 },
    { count: 1, move: 'random', rank: 6 },
    { count: 1, move: 'flee', slip: 0.8, rank: 8 },
    { count: 1, move: 'flee', slip: 0.8, rank: 6 },
    { count: 1, move: 'flee', slip: 0.7, rank: 6 },
    { count: 1, move: 'flee', slip: 0.6, rank: 5 },
    { count: 1, move: 'flee', slip: 0.5, rank: 5 },
    { count: 1, move: 'flee', slip: 0.4, rank: 5 },
    { count: 1, move: 'flee', slip: 0.25, rank: 5 },
  ],
  // A cactus never moves, so only the number rises
  cactus: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6].map(count => ({ count })),
  pawn: [
    { count: 1, move: 'random', rank: 7 },
    { count: 2, move: 'random', rank: 7 },
    { count: 2, move: 'random' },
    { count: 2, move: 'flee', slip: 0.5 },
    { count: 3, move: 'random', rank: 7 },
    { count: 3, move: 'random' },
    { count: 4, move: 'random' },
    { count: 3, move: 'flee', slip: 0.7 },
    { count: 3, move: 'flee', slip: 0.5 },
    { count: 4, move: 'flee', slip: 0.5 },
  ],
  piece: [
    { count: 1, move: 'random' },
    { count: 1, move: 'flee', slip: 0.8 },
    { count: 1, move: 'flee', slip: 0.6 },
    { count: 1, move: 'flee', slip: 0.4 },
    { count: 2, move: 'random' },
    { count: 2, move: 'flee', slip: 0.8 },
    { count: 2, move: 'flee', slip: 0.6 },
    { count: 2, move: 'flee', slip: 0.4 },
    { count: 3, move: 'flee', slip: 0.6 },
    { count: 3, move: 'flee', slip: 0.4 },
  ],
  strong: [
    { count: 1, move: 'random' },
    { count: 1, move: 'flee', slip: 0.9 },
    { count: 1, move: 'flee', slip: 0.8 },
    { count: 1, move: 'flee', slip: 0.7 },
    { count: 1, move: 'flee', slip: 0.5 },
    { count: 2, move: 'random' },
    { count: 2, move: 'flee', slip: 0.9 },
    { count: 2, move: 'flee', slip: 0.8 },
    { count: 2, move: 'flee', slip: 0.7 },
    { count: 2, move: 'flee', slip: 0.5 },
  ],
};
// How the child's pieces change the number of foes: the total value of the pieces, up to a limit, and the factor
export const FORCE = {
  value: { R: 5, B: 3, N: 3, Q: 9 },
  factors: [{ upTo: 5, by: 0.7 }, { upTo: 12, by: 1 }, { upTo: 20, by: 1.4 }, { upTo: 99, by: 1.8 }],
};
// Random levels draw their step from here on, counted from 0: without the easiest ones
export const RANDOM_FROM = 4;
