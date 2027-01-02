// Piece drawings and icons, as SVG
export const svg = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
const line = d => svg(`<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
export const STAR = '<path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z" fill="#f4cf3e" stroke="#7a5a00" stroke-width="1" stroke-linejoin="round"/>';
// Original piece drawings, on a 45×45 canvas
const BASE = '<path d="M9 37h27v4H9z"/>';
export const SHAPE = {
  P: '<circle cx="22.500" cy="13" r="5.500"/><path d="M18 19h9c0 6 1.500 9 6 14H12c4.500-5 6-8 6-14z"/><path d="M15.500 17.500h14v3h-14z"/><path d="M11 33h23v4H11z"/>' + BASE,
  R: '<path d="M9 8h5v4h4.500V8h8v4H31V8h5v9l-4 3.500H13L9 17z"/><path d="M13.500 20.500h18l1.300 12.500H12.200z"/><path d="M10.500 33h24v4h-24z"/>' + BASE,
  B: '<circle cx="22.500" cy="7" r="2.700"/><path d="M22.500 10c-5.500 4-9 9-9 14 0 3 1.500 5.500 3.500 7h11c2-1.500 3.500-4 3.500-7 0-5-3.500-10-9-14z"/><path d="M22.500 15.500v9M18 20h9" fill="none"/><path d="M14 31h17l2 6H12z"/>' + BASE,
  N: '<path d="M13 37c-.5-8 7-10 7-16.500-3 .5-4.500 4-8 5-2.500.7-4.500-1.500-4-4l5.500-9.500L14.500 5l5 4c9-.5 15 6 15 15 0 5-1.500 9-1.500 13z"/><path d="M24 12.500c4.500 2 6.500 6 6.500 11" fill="none"/><circle cx="17.500" cy="15" r="1.300" fill="#2b2119"/>' + BASE,
  K: '<path d="M22.500 3v10M18.500 7h8" fill="none" stroke-width="3"/><path d="M22.500 12c-3 0-5 2.500-5 5.500 0 3 2.500 5 5 9 2.500-4 5-6 5-9 0-3-2-5.500-5-5.500z"/><path d="M12 32c-4-4-7-7-7-11.500 0-4 3-6.500 7-6.500 5 0 9 4 10.500 12.500C24 18 28 14 33 14c4 0 7 2.500 7 6.500 0 4.500-3 7.500-7 11.500z"/><path d="M11 31h23v6H11z"/>' + BASE,
  Q: '<path d="M11 31L7 14l7.500 8 2-12 6 11 6-11 2 12 7.500-8-4 17z"/><circle cx="7" cy="12" r="2.500"/><circle cx="16.500" cy="8" r="2.500"/><circle cx="28.500" cy="8" r="2.500"/><circle cx="38" cy="12" r="2.500"/><path d="M11 31h23v6H11z"/>' + BASE,
};
export const pieceArt = t => svg(`<g fill="#fffdf6" stroke="#2b2119" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${SHAPE[t]}</g>`, '0 0 45 45');
export const blackArt = t => svg(`<g fill="#24201d" stroke="#f1dcb8" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">${SHAPE[t].replace('#2b2119', '#f1dcb8')}</g>`, '0 0 45 45');
// A foe that stays still: a cactus in a pot, because a plant cannot walk. The pot is black like every foe
export const PLANT = '<g transform="translate(22.500 22.500) scale(1.18) translate(-22.500 -23)">'
  + '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#173d22" stroke-width="9.500"><path d="M22.500 28V10.500"/><path d="M22.500 23h-8.500v-6M22.500 20h8.500v-6" stroke-width="7"/></g>'
  + '<g stroke="#4fae5b" stroke-width="7"><path d="M22.500 28V10.500"/><path d="M22.500 23h-8.500v-6M22.500 20h8.500v-6" stroke-width="4.500"/></g></g>'
  + '<path d="M13 30h19l-2.500 10h-14z" fill="#1d1b1a" stroke="#f1dcb8" stroke-width="1.200" stroke-linejoin="round"/><rect x="11.500" y="26.500" width="22" height="5" rx="1.500" fill="#1d1b1a" stroke="#f1dcb8" stroke-width="1.200"/></g>';
const PLANT_FACE = '<g transform="translate(22.500 22.500) scale(1.18) translate(-22.500 -23)">'
  + '<g fill="#10240f"><circle cx="20.700" cy="13" r="1.200"/><circle cx="24.300" cy="13" r="1.200"/></g><path d="M20.800 16.500q1.700 1.500 3.400 0" fill="none" stroke="#10240f" stroke-width="1.100" stroke-linecap="round"/></g>';
export const plantArt = svg(PLANT + PLANT_FACE, '0 0 45 45');
export const foeArt = type => type === 'C' ? plantArt : blackArt(type);
// An animal of the collection: an emoji, sized like the other drawings
export const animalText = (animal, size) => `<text x="12" y="12" font-size="${size}" text-anchor="middle" dominant-baseline="central">${animal}</text>`;
export const animalArt = animal => svg(animalText(animal, 19));
// Two to four of the same piece: a pair side by side, and the rest in a second row
export const groupArt = (t, n) => svg('<g fill="#fffdf6" stroke="#2b2119" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'
  + Array.from({ length: n }, (_, i) => {
    const x = n === 3 && i === 2 ? 7.5 : i % 2 ? 19 : -4, y = n < 3 ? 8 : i < 2 ? -4 : 18;
    return `<g transform="translate(${x} ${y}) scale(${n < 3 ? .66 : .6})">${SHAPE[t]}</g>`;
  }).join('') + '</g>', '0 0 45 45');
export const ICON = {
  undo: line('M9 5L4 10l5 5M4.500 10H14a5.500 5.500 0 010 11h-3'),
  again: line('M20 12a8 8 0 11-2.600-5.900M20 3v5h-5'),
  bulb: svg('<path d="M12 2.500a6.700 6.700 0 00-4 12c.8.700 1.200 1.500 1.200 2.500h5.600c0-1 .4-1.800 1.200-2.500a6.700 6.700 0 00-4-12z" fill="#f4cf3e" stroke="currentColor" stroke-width="1.600"/><path d="M9.500 19.500h5M10.500 22h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'),
  menu: svg('<g fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></g>'),
  soundOn: svg('<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16 8.500a5 5 0 010 7M18.500 5.500a9 9 0 010 13" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/>'),
  soundOff: svg('<path d="M3 9v6h4l6 5V4L7 9z" fill="currentColor"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5" stroke="#d8342c" stroke-width="2.600" stroke-linecap="round"/>'),
  log: line('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'),
  gear: svg('<g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="6" stroke-width="3.200"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4M4.600 4.600l2.800 2.800M16.600 16.600l2.800 2.800M4.600 19.400l2.800-2.800M16.600 7.400l2.800-2.800" stroke-width="3"/></g>'),
  next: svg('<path d="M7 4l13 8-13 8z" fill="currentColor"/>'),
  prev: svg('<path d="M17 4L4 12l13 8z" fill="currentColor"/>'),
  first: svg('<path d="M20 4L9 12l11 8zM4 4h3v16H4z" fill="currentColor"/>'),
  last: svg('<path d="M4 4l11 8-11 8zM17 4h3v16h-3z" fill="currentColor"/>'),
  back: line('M20 12H5M11 5l-7 7 7 7'),
  dice: svg('<rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2.200"/><g fill="currentColor"><circle cx="8" cy="8" r="1.800"/><circle cx="16" cy="8" r="1.800"/><circle cx="12" cy="12" r="1.800"/><circle cx="8" cy="16" r="1.800"/><circle cx="16" cy="16" r="1.800"/></g>'),
  person: svg('<path d="M3 22.500c0-6 3.500-9 9-9s9 3 9 9z" fill="#3f8fe0" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><circle cx="12" cy="8" r="6" fill="#f6c79b" stroke="currentColor" stroke-width="1.500"/><path d="M6.200 7.500C6 3.500 8.500 1.500 12 1.500s6 2 5.800 6C15.500 7 13.500 6 12.500 4.500 11 6.500 9 7.300 6.200 7.500z" fill="#6b3f1f"/><g fill="#2b2119"><circle cx="9.800" cy="8.800" r=".9"/><circle cx="14.200" cy="8.800" r=".9"/></g><path d="M10 11q2 1.600 4 0" fill="none" stroke="#2b2119" stroke-width="1.100" stroke-linecap="round"/>'),
  computer: svg('<path d="M9.500 17h5l1 4h-7z" fill="#8d9aa5" stroke="currentColor" stroke-width="1.300" stroke-linejoin="round"/><path d="M6.500 21.500h11" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><rect x="1.500" y="2.500" width="21" height="15" rx="2.500" fill="#c9d3da" stroke="currentColor" stroke-width="1.500"/><rect x="4" y="5" width="16" height="10" rx="1" fill="#17352e"/><g fill="#7df0a0"><rect x="7.500" y="7.500" width="2" height="2.600"/><rect x="14.500" y="7.500" width="2" height="2.600"/><rect x="9" y="12" width="6" height="1.300"/></g>'),
  eye: svg('<path d="M1.500 12Q12 1 22.500 12Q12 23 1.500 12z" fill="#fff" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="4.300" fill="#3f8fe0" stroke="currentColor" stroke-width="1.500"/><circle cx="12" cy="12" r="1.700" fill="currentColor"/>'),
  stop: svg('<rect x="4" y="4" width="16" height="16" rx="2.500" fill="currentColor"/>'),
  close: line('M6 6l12 12M18 6L6 18'),
};
