// The end of a game as a short cartoon: the two sides fight inside a cloud of dust, and then it is clear who won.
// Each side is played by one of its pieces, with arms and a face
import { svg, STAR, SHAPE, PLANT, animalText } from './art.js';

export const FIGHT_MS = 2000;

const INK = '#2b2119', CREAM = '#f1dcb8';
const strokes = (d, color, width) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* ---------- Faces and arms, on the 45×45 canvas of a piece ---------- */
// Where the middle of the face is on each piece, and its size
const FACE = { P: [22.5, 12.5, .85], R: [22.5, 25, 1.15], B: [22.5, 25, .95], Q: [22.5, 26, 1.1], K: [22.5, 26, 1], C: [22.5, 13, .8] };
const eyes = r => `<circle cx="-3.500" cy="-1.500" r="${r}"/><circle cx="3.500" cy="-1.500" r="${r}"/>`;
const MOODS = {
  mad: c => `<g fill="${c}">${eyes(1.3)}</g>` + strokes('M-6 -5l4 1.800M6 -5l-4 1.800M-2 3h4', c, 1.3),
  glad: c => `<g fill="${c}">${eyes(1.5)}<path d="M-3.500 1.500h7a3.500 3.500 0 01-7 0z"/></g>`,
  sad: c => `<g fill="${c}">${eyes(1.2)}</g>` + strokes('M-6 -3.500l3.500 -1.800M6 -3.500l-3.500 -1.800M-2.500 4q2.500 -2.800 5 0', c, 1.3),
  tired: c => strokes('M-5.300 -1.500q1.800 1.500 3.600 0M1.700 -1.500q1.800 1.500 3.600 0M-2.200 2q2.200 1.800 4.400 0', c, 1.3),
};
// The knight is seen from the side, so it has one eye and half a mouth
const KNIGHT = {
  mad: c => `<circle cx="17.500" cy="15" r="1.500" fill="${c}"/>` + strokes('M14 13l5.500 -2M10.500 22.500h3.500', c, 1.3),
  glad: c => `<circle cx="17.500" cy="15" r="1.900" fill="${c}"/>` + strokes('M10.500 21q2.500 2.800 5.500 0', c, 1.5),
  sad: c => `<circle cx="17.500" cy="15.500" r="1.300" fill="${c}"/>` + strokes('M14.500 11.500l5 2M10.500 23.500q2 -2.500 4.500 -.5', c, 1.3),
  tired: c => strokes('M15.500 15q2 1.700 4 0M10.500 21.500q2 1.700 4.500 0', c, 1.4),
};
// The front hand is on the right. Black is drawn as a mirror image, so that the two face each other
const ARMS = {
  mad: [['M28 29q9 2 14 -6', 42, 22], ['M17 29q-9 2 -13 -5', 4, 23]],
  glad: [['M28 28q14 -3 15 -17', 43, 10], ['M17 28q-14 -3 -15 -17', 2, 10]],
  sad: [['M28 28q12 1 11 9', 39, 37], ['M17 28q-12 1 -11 9', 6, 37]],
  tired: [['M28 27q12 3 24 0', 52, 27], ['M17 28q-12 1 -11 9', 6, 37]],
};
function arms(mood, fill, edge) {
  return ARMS[mood].map(([d, x, y], i) => `<g class="arm${i}">${strokes(d, edge, 5)}${strokes(d, fill, 2.6)}<circle cx="${x}" cy="${y}" r="3.200" fill="${fill}" stroke="${edge}" stroke-width="1.300"/></g>`).join('');
}
// The drawing of the piece without the knight's eye, and with the bishop's cross above its face
const bare = type => SHAPE[type].replace(/<circle[^>]*fill="#2b2119"\/>/, '').replace('M22.500 15.500v9M18 20h9', 'M22.500 12.500v6M19.500 15.500h6');
function fighter({ side, type }, mood) {
  const white = side === 'w', plant = type === 'C';
  const fill = plant ? '#4fae5b' : white ? '#fffdf6' : '#24201d', edge = plant ? '#173d22' : white ? INK : CREAM;
  const shape = plant ? PLANT : `<g fill="${fill}" stroke="${edge}" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round">${bare(type)}</g>`;
  const color = plant ? '#10240f' : edge;
  const [x, y, size] = FACE[type] || [];
  const face = type === 'N' ? KNIGHT[mood](color) : `<g transform="translate(${x} ${y}) scale(${size})">${MOODS[mood](color)}</g>`;
  // The knight is drawn facing left, and every other piece looks the same from both sides
  const turn = white === (type === 'N') ? ' transform="translate(45 0) scale(-1 1)"' : '';
  const flip = white ? '' : ' transform="translate(45 0) scale(-1 1)"';
  return `<g transform="translate(${white ? 8 : 67} 34)"><g class="who ${side} ${mood}${plant ? ' plant' : ''}">`
    + `<g${flip}>${arms(mood, fill, edge)}</g><g${turn}>${shape}${face}</g></g></g>`;
}

/* ---------- What is around them ---------- */
const PUFFS = [[-20, 2, 12], [-11, -10, 13], [4, -14, 14], [17, -6, 13], [21, 6, 11], [9, 12, 13], [-9, 12, 13], [0, 0, 17]];
const cloud = cls => `<g transform="translate(60 56)"><g class="cloud ${cls}"><g fill="${INK}">${PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r + 1.2}"/>`).join('')}</g>`
  + `<g fill="#efe6d2">${PUFFS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
  + strokes('M-24 -1a7 7 0 016 -6M-9 -17a8 8 0 019 -2M22 -9a8 8 0 012 8M12 17a8 8 0 007 -5M-2 -3a5 5 0 116 5', '#b9a98a', 1.6) + '</g></g>';
const star = (x, y, size, cls) => `<g transform="translate(${x} ${y}) scale(${size / 24}) translate(-12 -12)"><g class="${cls}">${STAR}</g></g>`;
const SPARKS = [[31, 36, 11], [89, 34, 12], [60, 24, 13], [27, 66, 9], [94, 64, 10]];
const drop = (x, y) => `<path class="drop" d="M${x} ${y}q-3 4.500 0 5.500q3 -1 0 -5.500z" fill="#8fd0ff" stroke="#24608f" stroke-width=".8"/>`;

const scene = body => svg(body, '0 0 120 84');

export const fightArt = (white, black) => scene(fighter(white, 'mad') + fighter(black, 'mad') + cloud('busy')
  + SPARKS.map((s, i) => star(...s, 'spark s' + i)).join(''));

// result is the child's: 'win', 'loss' or 'draw'. The winner jumps with its arms up and the loser droops.
// In a draw both are equally tired and shake hands. prize is the animal that was won, or null when the win gives no star
export function resultArt(result, white, black, prize) {
  if (result === 'draw') return scene(fighter(white, 'tired') + fighter(black, 'tired') + drop(17, 33) + drop(103, 33) + cloud('gone'));
  const won = result === 'win', x = won ? 89 : 31;
  return scene(fighter(won ? black : white, 'sad') + fighter(won ? white : black, 'glad')
    + [-11, 0, 11].map((dx, i) => star(x + dx, 40 - (i === 1 ? 4 : 0), 6, 'dizzy')).join('')
    + (won && prize ? `<g transform="translate(46 0) scale(1.17)"><g class="prize">${STAR}${animalText(prize, 13)}</g></g>` : '') + cloud('gone'));
}
