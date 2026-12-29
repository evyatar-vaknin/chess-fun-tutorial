// What a win gives: an animal for the collection, and confetti

// Only emoji that older Android versions can draw too. The order is the order of the places in the collection
export const ANIMALS = [...'🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐥🦆🦅🦉🐺🐴🦄🐝🐛🦋🐌🐞🐢🐍🦎🐙🦀🐠🐬🐳🦈🐊🐘'];

// A new animal as long as one is missing. After that, one of those the child has the fewest of
export function pickAnimal(won) {
  const count = a => won.filter(x => x === a).length;
  const fewest = Math.min(...ANIMALS.map(count));
  const list = ANIMALS.filter(a => count(a) === fewest);
  return list[Math.floor(Math.random() * list.length)];
}

const COLORS = ['#f4cf3e', '#e5483f', '#3f8fe0', '#35b765', '#ff8fc7', '#fffdf6'];
const between = (a, b) => a + Math.random() * (b - a);
// Where a piece of paper starts and how fast it flies, in screen sizes per second. One is picked for each win
const THROWS = [
  () => { const left = Math.random() < .5; return { x: left ? 0 : 1, y: .9, vx: (left ? 1 : -1) * between(.1, .9), vy: between(-1.7, -.8) }; },
  () => { const a = between(0, 2 * Math.PI), v = between(.2, 1); return { x: .5, y: .45, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .5 }; },
  () => ({ x: between(0, 1), y: between(-.9, -.05), vx: between(-.08, .08), vy: between(.1, .4) }),
];
const PAPERS = 110, SECONDS = 3.2, GRAVITY = 1.3;
let paper = null;                             // The running confetti's canvas

export function stopConfetti() {
  if (paper) paper.remove();
  paper = null;
}
export function throwConfetti() {
  stopConfetti();
  const canvas = paper = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.id = 'confetti';
  const w = canvas.width = innerWidth, h = canvas.height = innerHeight, unit = Math.min(w, h);
  document.body.append(canvas);
  const kind = THROWS[Math.floor(Math.random() * THROWS.length)];
  const bits = Array.from({ length: PAPERS }, (_, i) => ({
    ...kind(), color: COLORS[i % COLORS.length], size: unit * between(.014, .028), turn: between(0, 6), spin: between(-7, 7), round: i % 3 === 0,
  }));
  let began;
  const draw = now => {
    if (paper !== canvas) return;             // Stopped, or replaced by a newer one
    began ??= now;
    const t = (now - began) / 1000;
    if (t > SECONDS) return stopConfetti();
    g.clearRect(0, 0, w, h);
    g.globalAlpha = Math.min(1, (SECONDS - t) * 2);
    for (const b of bits) {
      g.save();
      g.translate(b.x * w + b.vx * t * unit, b.y * h + (b.vy * t + GRAVITY * t * t / 2) * unit);
      g.rotate(b.turn + b.spin * t);
      g.scale(1, Math.cos(b.turn + b.spin * t * 1.3));        // Looks like paper turning over in the air
      g.fillStyle = b.color;
      g.beginPath();
      if (b.round) g.arc(0, 0, b.size / 2, 0, 7); else g.rect(-b.size / 2, -b.size / 3, b.size, b.size / 1.5);
      g.fill();
      g.restore();
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
