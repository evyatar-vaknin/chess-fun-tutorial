// The levels: data only, no rules and no screen
/*
  A game is a match: the child's pieces against one kind of foe. Every match has the same twenty steps of rising
  difficulty, and after them endless random levels. The engine places the foes (Engine.level).
*/
// The child's pieces: home squares, which also set the maximum count
export const HOMES = { R: ['a1', 'h1'], B: ['c1', 'f1'], N: ['b1', 'g1'], Q: ['d1'], P: ['e2', 'd2', 'c2', 'f2'] };
/*
  The kinds of foe to choose from, in the order of the menu.
  as:    a black piece: P pawn, N knight, B bishop, R rook, Q queen, K king. C is a cactus, which never moves and never captures
  steps: its row in STEPS
  Every foe is won by capturing all of them, except the king, which is won by checkmate
*/
export const FOES = [
  { id: 'P', as: 'P', steps: 'pawn' },
  { id: 'N', as: 'N', steps: 'piece' },
  { id: 'B', as: 'B', steps: 'piece' },
  { id: 'R', as: 'R', steps: 'rook' },
  { id: 'Q', as: 'Q', steps: 'queen' },
  { id: 'K', as: 'K', steps: 'king' },
  { id: 'C', as: 'C', steps: 'cactus' },
];
// The computer plays the same way at every level. It thinks ahead, except that with a chance (0 to 1) on a given turn it
// is careless and moves at random. attacked: when the child attacks one of its pieces, and always for a king. Without it a lone
// piece that runs away is never caught. calm: on other turns. Lower makes black hunt better, and the game harder
export const SLIP = { attacked: 0.4, calm: 0.2 };
/*
  Only the start makes a level harder.
  count: how many foes, for a middling set of pieces. FORCE adapts it to the pieces the child chose, and the
         result is rounded, so a count can be a fraction. There is only ever one king
  few:   the same, for a set without a rook or a queen. Such a set is much weaker against many foes than its value says
  start: 'free'   the child can capture a foe on the first move, at no cost. After the first level a foe that is alone is placed
                  as in 'apart', because capturing it is already a win
         'apart'  no foe can be captured at once, and none protects another
         'linked' no foe can be captured at once, and they protect each other. A foe that is alone is placed as in 'apart'
  rank:  the rank they all start on, if it is fixed. For pawns, 7 is the farthest from becoming a queen.
         For a king, 8 is the edge, where checkmate is closest
*/
// The first ten steps against rooks and against queens
const STRONG = [
  { count: 1, start: 'free' },
  { count: 1, start: 'apart' },
  { count: 1, start: 'apart' },
  { count: 1, start: 'apart' },
  { count: 2, start: 'free' },
  { count: 2, start: 'free' },
  { count: 2, start: 'apart' },
  { count: 2, start: 'apart' },
  { count: 2, start: 'linked' },
  { count: 2, start: 'linked' },
];
export const STEPS = {
  king: [8, 8, 8, 7, 7, 7, 6, 6, 5, 5, 5, 4, 6, 5, 4, 6, 5, 4, 5, 4].map(rank => ({ count: 1, rank })),
  // A cactus never moves, so only the number rises
  cactus: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10].map(count => ({ count })),
  pawn: [
    { count: 1, start: 'free', rank: 7 },
    { count: 2, start: 'apart', rank: 7 },
    { count: 3, start: 'free', rank: 7 },
    { count: 3, start: 'free' },
    { count: 2, start: 'linked' },
    { count: 3, start: 'apart', rank: 7 },
    { count: 3, start: 'linked' },
    { count: 4, start: 'free' },
    { count: 4, start: 'apart' },
    { count: 4, start: 'linked' },
    { count: 5, start: 'free' },
    { count: 5, start: 'apart' },
    { count: 5, start: 'apart' },
    { count: 5, start: 'linked' },
    { count: 5, start: 'linked' },
    { count: 6, start: 'apart' },
    { count: 6, start: 'apart' },
    { count: 6, start: 'apart' },
    { count: 6, start: 'linked' },
    { count: 6, start: 'linked' },
  ],
  piece: [
    { count: 1, start: 'free' },
    { count: 1, start: 'apart' },
    { count: 2, start: 'free' },
    { count: 2, start: 'free' },
    { count: 2, start: 'apart' },
    { count: 2, start: 'apart' },
    { count: 2, start: 'linked' },
    { count: 3, start: 'free' },
    { count: 3, start: 'apart' },
    { count: 3, start: 'linked' },
    { count: 4, few: 3, start: 'free' },
    { count: 4, few: 3, start: 'apart' },
    { count: 4, few: 3, start: 'linked' },
    { count: 5, few: 3, start: 'free' },
    { count: 5, few: 3, start: 'apart' },
    { count: 5, few: 3, start: 'linked' },
    { count: 5, few: 3, start: 'linked' },
    { count: 6, few: 3, start: 'free' },
    { count: 6, few: 3, start: 'apart' },
    { count: 6, few: 3, start: 'linked' },
  ],
  rook: [
    ...STRONG,
    { count: 3, few: 2, start: 'free' },
    { count: 3, few: 2, start: 'apart' },
    { count: 3, few: 2, start: 'apart' },
    { count: 3, few: 2, start: 'linked' },
    { count: 3, few: 2, start: 'linked' },
    { count: 4, few: 3, start: 'free' },
    { count: 4, few: 3, start: 'free' },
    { count: 4, few: 3, start: 'apart' },
    { count: 4, few: 3, start: 'apart' },
    { count: 4, few: 3, start: 'linked' },
  ],
  queen: [
    ...STRONG,
    { count: 2.4, few: 2, start: 'free' },
    { count: 2.4, few: 2, start: 'free' },
    { count: 2.4, few: 2, start: 'free' },
    { count: 2.4, few: 2, start: 'apart' },
    { count: 2.4, few: 2, start: 'apart' },
    { count: 2.4, few: 2, start: 'apart' },
    { count: 2.4, few: 2, start: 'linked' },
    { count: 2.4, few: 2, start: 'linked' },
    { count: 2.4, few: 2, start: 'linked' },
    { count: 2.4, few: 2, start: 'linked' },
  ],
};
// How the child's pieces change the number of foes: the total value of the pieces, up to a limit, and the factor
export const FORCE = {
  value: { R: 5, B: 3, N: 2, Q: 9, P: 1 },
  factors: [{ upTo: 3, by: 0.4 }, { upTo: 5, by: 0.7 }, { upTo: 12, by: 1 }, { upTo: 20, by: 1.4 }, { upTo: 99, by: 1.8 }],
};
// Random levels draw their step from here on, counted from 0: without the easiest ones
export const RANDOM_FROM = 4;
