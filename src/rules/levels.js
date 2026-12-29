// The levels: data only, no rules and no screen
/*
  A game is a match: the child's pieces against one kind of foe. Every match has the same ten steps of rising
  difficulty, and after them endless random levels. The engine places the foes (Engine.level).
*/
// The child's pieces: home squares, which also set the maximum count
export const HOMES = { R: ['a1', 'h1'], B: ['c1', 'f1'], N: ['b1', 'g1'], Q: ['d1'] };
/*
  The kinds of foe to choose from, in the order of the menu.
  as:    K disc, which moves one step in any direction, or a black piece: P pawn, N knight, B bishop, R rook, Q queen
  eats:  whether it captures. Black pieces capture, by the rules of chess. A black piece that does not
         capture would be one more row here with eats: false
  still: a cactus, which is a disc that never moves except to capture
  steps: its row in STEPS
*/
export const FOES = [
  { id: 'P', as: 'P', eats: true, steps: 'pawn' },
  { id: 'N', as: 'N', eats: true, steps: 'piece' },
  { id: 'B', as: 'B', eats: true, steps: 'piece' },
  { id: 'R', as: 'R', eats: true, steps: 'strong' },
  { id: 'Q', as: 'Q', eats: true, steps: 'strong' },
  { id: 'K', as: 'K', eats: false, steps: 'disc' },
  { id: 'Kx', as: 'K', eats: true, steps: 'eater' },
  { id: 'C', as: 'K', still: true, eats: false, steps: 'cactus' },
  { id: 'Cx', as: 'K', still: true, eats: true, steps: 'cactusEater' },
];
/*
  count: how many foes, for a middling set of pieces. FORCE adapts it to the pieces the child chose
  move:  'still'  stays in place (but still captures, if it captures at all)
         'random' random move
         'flee'   runs to a square that is not attacked, if there is one
  slip:  only for flee. The chance (0 to 1) that on a given turn it is careless and moves at random
  miss:  the chance that on a given turn the foe overlooks a capture
  rank:  only for pawns. The rank they all start on. 7 is the farthest from becoming a queen
*/
export const STEPS = {
  disc: [
    { count: 1, move: 'random' },
    { count: 2, move: 'random' },
    { count: 3, move: 'random' },
    { count: 4, move: 'random' },
    { count: 1, move: 'flee', slip: 0.5 },
    { count: 2, move: 'flee', slip: 0.5 },
    { count: 3, move: 'flee', slip: 0.5 },
    { count: 3, move: 'flee', slip: 0.35 },
    { count: 4, move: 'flee', slip: 0.35 },
    { count: 4, move: 'flee', slip: 0.25 },
  ],
  eater: [
    { count: 1, move: 'random', miss: 0.5 },
    { count: 2, move: 'random', miss: 0.5 },
    { count: 1, move: 'random' },
    { count: 2, move: 'random' },
    { count: 3, move: 'random' },
    { count: 1, move: 'flee', slip: 0.5 },
    { count: 2, move: 'flee', slip: 0.5 },
    { count: 3, move: 'flee', slip: 0.5 },
    { count: 4, move: 'flee', slip: 0.5 },
    { count: 4, move: 'flee', slip: 0.35 },
  ],
  // A cactus never moves, so only the number rises
  cactus: [1, 2, 2, 3, 3, 4, 4, 5, 5, 6].map(count => ({ count, move: 'still' })),
  cactusEater: [
    { count: 1, move: 'still', miss: 0.5 },
    { count: 2, move: 'still', miss: 0.5 },
    ...[2, 2, 3, 3, 3, 4, 4, 4].map(count => ({ count, move: 'still' })),
  ],
  pawn: [
    { count: 1, move: 'random', miss: 0.9, rank: 7 },
    { count: 1, move: 'random', miss: 0.5, rank: 7 },
    { count: 1, move: 'random', rank: 7 },
    { count: 2, move: 'random', miss: 0.5, rank: 7 },
    { count: 2, move: 'random', miss: 0.5 },
    { count: 2, move: 'random' },
    { count: 3, move: 'random', miss: 0.5 },
    { count: 3, move: 'random' },
    { count: 3, move: 'flee', slip: 0.5 },
    { count: 4, move: 'flee', slip: 0.5 },
  ],
  piece: [
    { count: 1, move: 'random', miss: 0.9 },
    { count: 1, move: 'random', miss: 0.5 },
    { count: 1, move: 'random' },
    { count: 1, move: 'flee', slip: 0.5 },
    { count: 2, move: 'random', miss: 0.5 },
    { count: 2, move: 'random' },
    { count: 2, move: 'flee', slip: 0.6 },
    { count: 2, move: 'flee', slip: 0.4 },
    { count: 3, move: 'flee', slip: 0.6 },
    { count: 3, move: 'flee', slip: 0.4 },
  ],  strong: [
    { count: 1, move: 'random', miss: 0.9 },
    { count: 1, move: 'random', miss: 0.5 },
    { count: 1, move: 'random' },
    { count: 1, move: 'flee', slip: 0.7 },
    { count: 1, move: 'flee', slip: 0.5 },
    { count: 2, move: 'random', miss: 0.6 },
    { count: 2, move: 'random', miss: 0.3 },
    { count: 2, move: 'random' },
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
