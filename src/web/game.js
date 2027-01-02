// The screen: drawing, input, sounds and saving. The rules themselves live in rules/
import { HOMES, FOES } from '../rules/levels.js';
import { PUZZLES } from '../rules/puzzles.js';
import { Engine } from '../rules/engine.js';
import { Guide } from '../rules/guide.js';
import { STAR, pieceArt, blackArt, groupArt, foeArt, animalArt, ICON } from './art.js';
import { FIGHT_MS, fightArt, resultArt } from './fight.js';
import { ANIMALS, pickAnimal, throwConfetti, stopConfetti } from './prizes.js';

const $ = id => document.getElementById(id);

/* ---------- Saving on the device ---------- */
const KEY = 'chess-kid-v1';
const DEFAULTS = { showMoves: true, showRisk: true, sound: true, undo: 'inf' };
const copy = m => ({ pieces: { ...m.pieces }, foe: m.foe });
const PLAYERS = { w: 'person', b: 'computer' };
const START = { pieces: { R: 1 }, foe: 'P' };
// version changes when the saved stars no longer fit the levels. level counts from 0, and the one after the last step is
// random. layout is the seed that rebuilds a random level. animals are the prizes, one for each win, in the order they were won.
// players are who plays each side. Two computers are the demo, which is never saved
// puzzle is the number of the open puzzle, counted from 0, or null in the regular game. Its star is saved in done, like those of the levels
const save = { version: 7, match: copy(START), level: 0, layout: '', done: [], animals: [], players: { ...PLAYERS }, settings: { ...DEFAULTS }, puzzle: null, game: null };
const stepCount = match => Engine.stepsOf(match).length;
const isMatch = m => !!m && FOES.some(f => f.id === m.foe) && !!m.pieces && Object.keys(HOMES).some(t => m.pieces[t]);
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s) {
    // Up to version 6, K was a disc. Its stars are dropped, because the king took its place
    const discs = s.version < 7 && !!s.match && s.match.foe === 'K';
    // There were ten levels up to game 1.1, so a saved random level was number 10. Only a random level has a layout
    if (s.layout && isMatch(s.match)) s.level = stepCount(s.match);
    if (s.version >= 6 && s.version <= 7 && isMatch(s.match) && !discs && s.level >= 0 && s.level <= stepCount(s.match)) {
      Object.assign(save, { match: copy(s.match), level: s.level, layout: s.layout || '', game: s.game || null });
    }
    const gone = { 5: /-(Kx?|P):/, 6: /-Kx?:/, 7: /^$/ }[s.version];      // In version 6 the levels against pawns changed too
    if (gone && Array.isArray(s.done)) save.done = s.done.filter(id => !gone.test(id));
    if (PUZZLES[s.puzzle]) { save.puzzle = s.puzzle; save.game = s.game || null; }
    if (Array.isArray(s.animals)) save.animals = s.animals.filter(a => ANIMALS.includes(a));
    if (s.players && [s.players.w, s.players.b].includes('person')) {
      for (const side of ['w', 'b']) save.players[side] = s.players[side] === 'person' ? 'person' : 'computer';
    }
    Object.assign(save.settings, s.settings);
  }
} catch (e) { /* No storage available: play without saving */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

/* ---------- Sounds ---------- */
let audio;
function tone(freq, when, len, type = 'sine', vol = .18) {
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
// Each tune is a list of notes, 0.12 seconds apart. 0 is a rest
const TUNES = [
  [523, 659, 784, 1047],
  [784, 784, 784, 1047, 0, 784, 1047],
  [523, 587, 659, 784, 659, 784, 1047],
  [1047, 784, 880, 988, 1047, 0, 1319],
];
const SOUNDS = {
  pick: () => tone(520, 0, .07), move: () => tone(300, 0, .1, 'triangle', .3), foe: () => tone(190, 0, .12, 'triangle', .3),
  take: () => { tone(420, 0, .1, 'triangle', .3); tone(630, .08, .16, 'triangle', .3); },
  no: () => tone(150, 0, .12), eaten: () => { tone(300, 0, .2, 'triangle', .3); tone(200, .18, .35, 'triangle', .3); },
  check: () => { tone(700, 0, .12, 'triangle', .3); tone(700, .16, .2, 'triangle', .3); }, 
  fight: () => [0, .3, .55, .75, 1, 1.2, 1.45].forEach((t, i) => tone(i % 2 ? 140 : 210, .25 + t, .13, 'square', .07)),
  lost: () => { tone(330, 0, .25, 'triangle', .3); tone(247, .25, .45, 'triangle', .3); },
  draw: () => { tone(392, 0, .25, 'triangle', .25); tone(392, .28, .4, 'triangle', .25); },
  win: () => TUNES[Math.floor(Math.random() * TUNES.length)].forEach((f, i) => f && tone(f, i * .12, .3, 'triangle', .25)),
};
function play(what) {
  if (!save.settings.sound || document.hidden) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    SOUNDS[what]();
  } catch (e) {}
}

// Cuts off a sound that is still playing. The next sound opens a new audio channel
function hush() {
  if (audio) audio.close().catch(() => {});
  audio = null;
}

/* ---------- Game state ---------- */
let menu = null, draft;                      // The open menu screen: 'pieces', 'foe', 'levels', 'mate1', 'mate2' or 'animals'. null when the menu is closed
                                             // draft is the match being chosen. The running game changes only when a level starts
let seed, plies, undosUsed, selected, bulb, busy, view, pending = null;
// plies[i] = { side, move, text, pos }, where pos is the position after the move
let fighting = false;                        // The fight at the end is running, before the result is shown
let first;                                   // The starting position
let prize;                                   // The animal won in this game. One per game, also when the win is undone and repeated
// The demo: the computer plays both sides and the child only watches. null when it is off, and otherwise { level, layout, mine },
// where mine is the child's own game, which comes back at the end. Nothing in the demo is saved
let demo = null;
let showing = false;                         // The demonstration before a puzzle: the computer plays the solution of another position, and then it is the child's turn
const inPuzzle = () => save.puzzle !== null;
const posAt = i => i < 0 ? first : plies[i].pos;
const live = () => posAt(plies.length - 1);
const outcomeAt = i => Engine.outcome(posAt(i), i >= 0 && plies[i].side === 'w' ? 'b' : 'w');      // 'win', 'loss', 'draw' or null
// A puzzle is lost in a stalemate, or when black's reply leaves no checkmate in the moves that are left
const movesLeft = i => PUZZLES[save.puzzle].moves - Math.ceil((i + 1) / 2);       // After move i
const resultAt = i => inPuzzle() && i >= 0 && outcomeAt(i) !== 'win'
  && (outcomeAt(i) || plies[i].side === 'b' && !Engine.mateIn(posAt(i), movesLeft(i))) ? 'loss' : outcomeAt(i);
const result = () => resultAt(plies.length - 1);
// The next step of the turn (the computer's reply, the ending). There is never more than one.
// The timer only decides when. If the browser froze it in the background, runPending finishes the turn without it
function later(fn, ms) {
  const step = { fn, due: Date.now() + ms };
  step.timer = setTimeout(() => { if (pending === step) { pending = null; fn(); } }, ms);
  pending = step;
}
function runPending() {
  do {
    const step = pending;
    if (!step) return;
    clearTimeout(step.timer); pending = null; step.fn();
  } while (!demo);                           // The demo never runs out of steps, so there only the next one is taken
}
const stopTimers = () => { if (pending) clearTimeout(pending.timer); pending = null; busy = false; if (fighting) hush(); fighting = false; };

function newGame(match, level, layout) {
  stopTimers(); stopConfetti();
  menu = null; showing = false; save.puzzle = null;
  const random = level >= stepCount(match);
  save.layout = random ? layout || Math.random().toString(36).slice(2) : '';
  save.match = copy(match); save.level = level; save.game = null; store();
  setUp(level, save.layout);
  if (isComputer('w')) goOn(1000);
}
function setUp(level, layout) {
  setBoard(Engine.level(save.match, level, layout));
}
function setBoard(made) {
  seed = Math.random().toString(36).slice(2);
  first = Engine.start(made);
  plies = []; undosUsed = 0; selected = null; bulb = false; view = null; prize = null;
  buildPieces(); render();
}

// Who moves after move i: white starts, and black's turn is skipped when it has nothing to move
const turnAfter = i => i >= 0 && plies[i].side === 'w' && !plies[i].skip ? 'b' : 'w';
const turn = () => turnAfter(plies.length - 1);
const isComputer = side => inPuzzle() ? showing || side === 'b' : !!demo || save.players[side] === 'computer';
const twoPeople = () => !isComputer('w') && !isComputer('b');
// The people have to wait: a move is still running, or it is the computer's turn
const waiting = () => busy || !result() && isComputer(turn());

function makeMove(m) {
  const side = turn(), before = live(), pos = Engine.apply(before, m);
  // Only a person who plays white against the computer can win a star and an animal
  const usual = !isComputer('w') && isComputer('b');
  plies.push({ side, move: m, text: Engine.notation(before, m), pos, ...(usual ? {} : { unusual: true }) });
  selected = null; bulb = false; busy = true;
  const check = side === 'w' && Engine.inCheck(pos), rival = isComputer(side) && (side === 'b' || !demo);
  play(check ? 'check' : m.takes ? rival ? 'eaten' : 'take' : side === 'b' ? 'foe' : 'move');
  render();
  if (inPuzzle() && result() !== 'win') return puzzleOn(m, side, check);
  if (result()) {                            // Time to see why there is no move
    const long = side === 'w' && (result() === 'draw' || pos.some(p => p.type === 'K'));
    return later(finish, long ? 2200 : side === 'w' ? 600 : m.takes ? 700 : 340);
  }
  goOn(turn() === 'b' && isComputer('b') ? check ? 1300 : 650 : rival && m.takes ? 700 : 340);
}
// After ms, the side whose turn it is plays, or the board opens for the person whose turn it is
function goOn(ms) {
  let reply = null;
  if (turn() === 'b') {
    const pos = live();
    if (isComputer('b')) reply = Engine.reply(pos, Engine.rngFrom(seed + plies.filter(p => p.side === 'w').map(p => p.text).join()));
    if (!reply && (isComputer('b') || !pos.some(p => p.side === 'b' && Engine.movesOf(pos, p).length))) plies.at(-1).skip = true;
  }
  busy = true; render();
  later(reply ? () => makeMove(reply) : () => {
    busy = false; render();
    if (isComputer(turn())) later(pickWhite, 500);
  }, ms);
}
// The computer plays white in the same two steps as the child: first the piece is picked, with its marks on the board, and then it moves
function pickWhite() {
  const m = !(demo && plies.length >= 2 * DEMO_TURNS) && Guide.move(live(), Engine.rngFrom(seed + plies.map(p => p.text).join()));
  if (!m) return demo && demoNext();
  selected = m.id;
  play('pick'); render();
  later(() => makeMove(m), 900);
}

/* ---------- The puzzles ---------- */
// A puzzle that opens an idea starts with its demonstration
function newPuzzle(n, show = PUZZLES[n].first) {
  stopTimers(); stopConfetti();
  menu = null; save.puzzle = n; save.game = null; store();
  if (show) showIdea(); else openPuzzle();
}
function openPuzzle() {
  stopTimers(); showing = false;
  setBoard(Engine.puzzle(PUZZLES[save.puzzle]));
}
// The idea on a position of its own: the computer plays it until checkmate, and the puzzle takes its place.
// It plays in the same two steps as the child: first the piece is picked, with its marks on the board, and then it moves
function showIdea() {
  stopTimers(); stopConfetti();
  const { show } = PUZZLES[save.puzzle];
  showing = true;
  setBoard(Engine.puzzle(show));
  showMove(1000);
}
function showMove(ms) {
  const pos = live(), move = PUZZLES[save.puzzle].show.move.split(' ')[plies.length / 2];
  const m = Engine.movesOf(pos, Engine.at(pos, Engine.parse(move))).find(x => x.to === Engine.parse(move.slice(2)));
  later(() => {
    busy = false;
    selected = m.id;
    play('pick'); render();
    later(() => makeMove(m), 1100);
  }, ms);
}
// Not checkmate yet: black replies. After a right move in a puzzle of two moves the child goes on. After a wrong one
// the reply shows what was missed, such as the way out for the king, and then the puzzle is lost.
// There is no fight, and the same puzzle starts again by itself, so that the next try comes quickly
const LOSS_MS = 2500;
function puzzleOn(m, side, check) {
  if (side === 'b' && !result()) return showing ? showMove(900) : goOn(340);
  const reply = side === 'w' && !result() ? Engine.escape(live(), m, movesLeft(plies.length - 1)) : null;
  later(reply ? () => makeMove(reply) : showResult, reply ? check ? 1300 : 650 : side === 'w' ? 2200 : 1400);
}

// A tap on a player changes a person to the computer and back. The game on the board goes on, and two computers are the demo
function changePlayer(side) {
  const other = side === 'w' ? 'b' : 'w';
  if (!demo && !isComputer(side) && isComputer(other)) return startDemo();
  save.players[side] = demo || isComputer(side) ? 'person' : 'computer';
  if (demo) { save.players[other] = 'computer'; stopDemo(); }
  else {
    selected = null; bulb = false; view = null;
    if (!result()) { stopTimers(); goOn(340); }
    render();
  }
  store(); play('pick');
}
// The end: the prize is saved at once, then the two sides fight, and then the result is shown
function finish() {
  if (showing) { openPuzzle(); return play('pick'); }
  if (inPuzzle()) {                          // The answer is known after the first time, so only then there is an animal
    const id = puzzleId(save.puzzle);
    if (!save.done.includes(id)) { save.done.push(id); save.animals.push(prize = pickAnimal(save.animals)); store(); }
  } else if (result() === 'win' && !demo && !plies.some(p => p.unusual)) {
    const id = starId(save.match, save.level);
    if (save.level < stepCount(save.match) && !save.done.includes(id)) save.done.push(id);
    if (!prize) save.animals.push(prize = pickAnimal(save.animals));
    store();
  }
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return showResult();
  busy = fighting = true;
  play('fight'); render();
  later(showResult, FIGHT_MS);
}
const personWon = () => result() === 'win' && !isComputer('w') || result() === 'loss' && !isComputer('b');
function showResult() {
  busy = fighting = false;
  play(result() === 'draw' ? 'draw' : (demo ? result() === 'win' : personWon()) ? 'win' : 'lost');
  if (personWon()) throwConfetti();
  render();
  if (demo) later(demoNext, 3500);
  else if (inPuzzle() && !personWon()) later(openPuzzle, LOSS_MS);
}

/* ---------- The demo ---------- */
const DEMO_TURNS = 30;                       // Some games have no end, such as a lone knight against the king. The demo goes on to the next level
const myGame = () => ({ first, seed, plies, undosUsed, prize });
function startDemo() {
  holdEnd(); runPending(); stopTimers(); stopConfetti(); hush();      // The child's turn is finished at once, and waits for the end of the demo
  view = null;
  save.game = plies.length ? myGame() : null; store();
  $('log').classList.remove('open'); sizeLog();
  demo = { level: save.level, layout: save.layout, mine: myGame() };
  stayAwake();
  demoLevel();
}
function stopDemo() {
  if (!demo) return;
  stopTimers(); hush();
  ({ first, seed, plies, undosUsed, prize } = demo.mine);
  demo = null; selected = null;
  stayAwake();
  buildPieces(); render();
  if (!result()) goOn(340);
}
function demoLevel() {
  setUp(demo.level, demo.layout);
  goOn(1000);
}
// Every level in order, and after the last one from the start again
function demoNext() {
  busy = false;
  demo.level = demo.level + 1 < stepCount(save.match) ? demo.level + 1 : 0;
  demoLevel();
}
// Nobody touches the screen during the demo, so the device is asked not to turn it off
let awake = null;
async function stayAwake() {
  try {
    if (awake) awake.release();
    awake = null;
    if (!demo) return;
    const lock = await navigator.wakeLock.request('screen');
    if (demo && !awake) awake = lock; else lock.release();
  } catch (e) { /* Not supported: the screen turns off as usual */ }
}
// The piece that plays each side in the fight: the one that made the last move, against the one it captured or the king.
// In a draw nobody was captured in the end, so it is a piece that is still on the board
function fighterOf(side) {
  const pos = live(), before = posAt(plies.length - 2), last = plies.at(-1).move;
  const king = pos.find(p => p.type === 'K' && p.side === side);
  const taken = result() === 'draw' ? null : before.find(p => !pos.some(x => x.id === p.id));
  const tried = inPuzzle() && plies.length > 1 && first.find(p => p.id === plies.at(-2).move.id);      // The piece that the child moved, also after it was captured
  return [pos.find(p => p.id === last.id), tried, king, taken, ...pos.filter(p => p.type !== 'C'), ...first].find(p => p && p.side === side);
}
const starId = (match, level) => Engine.matchId(match) + ':' + (level + 1);
const puzzleId = n => 'mate:' + PUZZLES[n].id;
const again = () => inPuzzle() ? newPuzzle(save.puzzle, false) : newGame(save.match, save.level, save.layout);
// The next level, and after the last step a new random level every time. After the last puzzle of a kind the menu shows its stars
function nextLevel() {
  if (!inPuzzle()) return newGame(save.match, Math.min(save.level + 1, stepCount(save.match)));
  const { moves } = PUZZLES[save.puzzle], next = PUZZLES[save.puzzle + 1];
  if (next && next.moves === moves) return newPuzzle(save.puzzle + 1);
  again(); openMenu(puzzleMenu());
}
const puzzleMenu = () => 'mate' + PUZZLES[save.puzzle].moves;
const undoLimit = () => save.settings.undo === 'inf' ? Infinity : +save.settings.undo;
// Undo goes back to the last turn of a person: against the computer it takes back its reply too, and between two people one move
function undoTarget() {
  for (let i = plies.length - 2; i >= -1; i--) if (!isComputer(turnAfter(i))) return i;
  return null;
}
const canUndo = () => undoTarget() !== null && undosUsed < undoLimit();
function undo() {
  if (!canUndo()) return;
  stopTimers(); stopConfetti();
  plies.length = undoTarget() + 1;
  undosUsed++; selected = null; bulb = false; view = null;
  play('pick'); render();
}
const setView = i => { if (waiting() || demo) return; view = i >= plies.length - 1 ? null : i; selected = null; render(); };

/* ---------- Drawing ---------- */
const board = $('board'), squares = [], sprites = {};
const place = (el, s) => { el.style.left = Engine.file(s) * 12.5 + '%'; el.style.top = (7 - Engine.rank(s)) * 12.5 + '%'; };
for (let s = 0; s < 64; s++) {
  const el = document.createElement('div');
  el.className = 'sq ' + ((Engine.file(s) + Engine.rank(s)) % 2 ? 'l' : 'd');
  place(el, s); board.append(el); squares.push(el);
}
for (let i = 0; i < 8; i++) {
  const f = document.createElement('div'), r = document.createElement('div');
  f.className = 'coord f'; f.textContent = 'abcdefgh'[i]; f.style.left = `calc(var(--rim) + var(--b)/8*${i})`;
  r.className = 'coord r'; r.textContent = 8 - i; r.style.top = `calc(var(--edge) + var(--b)/8*${i})`;
  $('frame').append(f, r);
}
function buildPieces() {
  for (const id in sprites) { sprites[id].remove(); delete sprites[id]; }
  for (const p of first) {
    const el = document.createElement('div');
    el.className = `pc ${p.type} ${p.side}`;
    board.append(el); sprites[p.id] = el;
  }
}
let endArt = '';                             // The picture shown at the end
function render() {
  endDrag();
  const idx = view === null ? plies.length - 1 : view;
  const pos = posAt(idx), last = idx >= 0 ? plies[idx].move : null;
  const over = result(), playing = view === null && !busy && !over;

  for (const p of first) {
    const now = pos.find(x => x.id === p.id), el = sprites[p.id];
    el.classList.toggle('gone', !now);
    el.classList.toggle('top', !!last && last.id === p.id);
    if (now && el.dataset.type !== now.type) {      // Also when a pawn becomes a queen, and when that is undone
      el.dataset.type = now.type;
      el.innerHTML = now.side === 'b' ? foeArt(now.type) : pieceArt(now.type);
    }
    if (now) el.style.transform = `translate(${Engine.file(now.sq) * 100}%,${(7 - Engine.rank(now.sq)) * 100}%)`;
  }
  // Check: the king's square glows and an exclamation mark pops up. Checkmate: the king falls over, as on a real board.
  // Checkmate and stalemate also cross out the squares around the king
  const king = pos.find(p => p.type === 'K' && p.side === 'b'), check = Engine.inCheck(pos);
  const stuck = !!king && ['win', 'draw'].includes(outcomeAt(idx));
  if (king) {
    sprites[king.id].classList.toggle('check', check);
    sprites[king.id].classList.toggle('mated', check && stuck);
  }
  const risk = playing && save.settings.showRisk ? Engine.riskySquares(pos, selected, turn() === 'w' ? 'b' : 'w') : new Set();
  const sel = playing && selected ? pos.find(p => p.id === selected) : null;
  squares.forEach((el, s) => {
    el.classList.toggle('last', !!last && (last.from === s || last.to === s));
    el.classList.toggle('sel', !!sel && sel.sq === s);
    el.classList.toggle('risk', risk.has(s));
    el.classList.toggle('alarm', check && king.sq === s);
    el.classList.toggle('shut', stuck && s !== king.sq && !Engine.at(pos, s)
      && Math.abs(Engine.file(s) - Engine.file(king.sq)) < 2 && Math.abs(Engine.rank(s) - Engine.rank(king.sq)) < 2);
  });
  board.querySelectorAll('.mark').forEach(m => m.remove());
  if (sel && (save.settings.showMoves || bulb)) for (const m of Engine.movesOf(pos, sel)) {
    const el = document.createElement('div');
    el.className = 'mark ' + (m.takes ? 'hit' : 'go'); el.innerHTML = '<i></i>';
    place(el, m.to); board.append(el);
  }
  $('frame').classList.toggle('review', view !== null);
  // In the demo only the stop button and the sound button are left
  document.body.classList.toggle('demo', !!demo);
  $('btnStop').hidden = !demo;
  document.body.classList.toggle('showing', showing);
  $('btnShow').hidden = !inPuzzle();
  $('btnShow').disabled = showing;
  $('btnWhite').disabled = $('btnBlack').disabled = inPuzzle();       // A puzzle is always the child against the computer
  // The two players. The one whose turn it is hops once and has a yellow ring, and between two people its pieces hop too
  for (const [side, id, color] of [['w', 'btnWhite', 'White'], ['b', 'btnBlack', 'Black']]) {
    const el = $(id), now = view === null && !over && turn() === side, who = isComputer(side) ? 'computer' : 'person';
    if (el.dataset.who !== who) { el.dataset.who = who; el.innerHTML = ICON[who]; }
    el.classList.toggle('active', now);
    el.setAttribute('aria-label', `${color}: ${who}${now ? ', to move' : ''}${inPuzzle() ? '' : '. Tap to change'}`);
    board.classList.toggle('hop-' + side, now && twoPeople());
  }

  // Buttons
  const button = (cls, html, label, fn) => {
    const b = document.createElement('button');
    b.className = 'btn ' + cls; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn;
    return b;
  };
  const names = { R: 'rook', B: 'bishop', N: 'knight', Q: 'queen', P: 'pawn', K: 'king', C: 'cactus' };
  $('btnSound').innerHTML = save.settings.sound ? ICON.soundOn : ICON.soundOff;
  $('btnSound').setAttribute('aria-label', save.settings.sound ? 'Sound is on, tap to turn off' : 'Sound is off, tap to turn on');

  $('btnAnimals').innerHTML = animalArt(save.animals.at(-1) || '🐾') + (save.animals.length ? `<span class="badge">${save.animals.length}</span>` : '');

  // The menu: one choice per screen. It opens on the levels, and the two pictures on top lead back to the other choices
  $('menu').hidden = menu === null;
  if (menu !== null) {
    const go = screen => () => { menu = screen; play('pick'); render(); };
    const box = (cls, ...kids) => { const d = document.createElement('div'); d.className = cls; d.append(...kids); return d; };
    const foe = FOES.find(f => f.id === draft.foe);
    const mine = Object.keys(HOMES).flatMap(t => Array(draft.pieces[t] || 0).fill(t));
    // The regular game and the two kinds of puzzles lead to each other. The number is the moves to checkmate
    const mate = n => blackArt('K') + `<span class="badge">${n}</span>`;
    const modes = () => box('modes', ...[['levels', pieceArt('P'), 'The game'], ['mate1', mate(1), 'Checkmate in one move'],
      ['mate2', mate(2), 'Checkmate in two moves']].map(([screen, art, label]) => button('mode ' + screen + (menu === screen ? ' main' : ''), art, label, go(screen))));
    const grid = (count, here, id, label, fn) => Array.from({ length: count }, (_, i) => button('lvl' + (i === here ? ' now' : ''),
      (i + 1) + (save.done.includes(id(i)) ? `<svg class="star" viewBox="0 0 24 24">${STAR}</svg>` : ''), `${label} ${i + 1}`, () => fn(i)));
    const puzzles = moves => {
      const from = PUZZLES.findIndex(p => p.moves === moves), count = PUZZLES.filter(p => p.moves === moves).length;
      return [modes(), box('levels', ...grid(count, inPuzzle() ? save.puzzle - from : -1, i => puzzleId(from + i), 'Puzzle', i => newPuzzle(from + i)))];
    };
    const screens = {
      // Each tap adds a piece, and after the maximum it goes back to zero
      pieces: () => {
        const next = button('main', ICON.next, 'Choose the foe', go('foe'));
        next.disabled = !mine.length;
        return [
          box('tiles', ...Object.keys(HOMES).map(t => {
            const n = draft.pieces[t] || 0;
            return button('tile' + (n ? ' on' : ''), n > 1 ? groupArt(t, n) : pieceArt(t), `My ${names[t]}: ${n}`,
              () => { draft.pieces[t] = n >= HOMES[t].length ? 0 : n + 1; play('pick'); render(); });
          })),
          next];
      },
      foe: () => [
        box('tiles', ...FOES.map(f => button('tile foe' + (f === foe ? ' on' : ''), foeArt(f.as), 'Foe: ' + names[f.as],
          () => { draft.foe = f.id; go('levels')(); }))),
        button('back', ICON.back, 'Back to my pieces', go('pieces'))],
      levels: () => {
        const steps = stepCount(draft), here = !inPuzzle() && Engine.matchId(draft) === Engine.matchId(save.match) ? save.level : -1;
        return [
          modes(),
          box('match',
            button('chip', mine.map(pieceArt).join(''), 'Change my pieces', go('pieces')),
            button('chip foe', foeArt(foe.as), 'Change the foe', go('foe'))),
          box('levels', ...grid(steps, here, i => starId(draft, i), 'Level', i => newGame(draft, i)),
          button('lvl dice' + (here === steps ? ' now' : ''), ICON.dice, 'Random level', () => newGame(draft, steps)))];
      },
      mate1: () => puzzles(1),
      mate2: () => puzzles(2),
      // Every animal has a place, and one that was not won yet is a shadow
      animals: () => [box('animals', ...ANIMALS.map(a => {
        const n = save.animals.filter(x => x === a).length, el = box('animal' + (n ? '' : ' missing') + (n && a === save.animals.at(-1) ? ' now' : ''));
        el.innerHTML = animalArt(a) + (n > 1 ? `<span class="badge">${n}</span>` : '');
        return el;
      }))],
    };
    $('menu').setAttribute('aria-label', menu === 'animals' ? 'My animals' : menu.startsWith('mate') ? 'Choose a puzzle' : 'Choose pieces, foe and level');
    $('screen').className = 'at-' + menu;
    $('screen').replaceChildren(...screens[menu]());
  }
  const lim = undoLimit();
  $('btnUndo').hidden = lim === 0 || inPuzzle();       // In a puzzle a wrong move loses
  $('btnUndo').disabled = !canUndo();
  $('btnUndo').innerHTML = ICON.undo + (lim === 3 ? `<span class="badge">${Math.max(0, lim - undosUsed)}</span>` : '');
  $('btnAgain').disabled = !plies.length;
  $('btnBulb').hidden = save.settings.showMoves;
  $('btnBulb').disabled = !playing || bulb || waiting();

  // End of level
  const done = over && (fighting || !busy) && view === null;
  $('end').hidden = !done;
  if (done) {
    $('end').className = fighting ? 'fight' : over;
    const white = fighterOf('w'), black = fighterOf('b');
    const art = fighting ? fightArt(white, black) : resultArt(over, white, black, prize);
    if (art !== endArt) $('endPic').innerHTML = endArt = art;        // Drawing it again would restart the animation
    const btns = demo || inPuzzle() && !personWon() ? [] : personWon()
      ? [['again', again], ['next', nextLevel, 'main']]
      : [...(canUndo() ? [['undo', undo, 'main']] : []), ['again', again]];
    const label = { again: 'Again', next: 'Next level', undo: 'Undo move' };
    $('endBtns').innerHTML = '';
    for (const [icon, fn, cls] of btns) {
      const b = document.createElement('button');
      b.className = 'btn ' + (cls || ''); b.innerHTML = ICON[icon]; b.setAttribute('aria-label', label[icon]); b.onclick = fn;
      $('endBtns').append(b);
    }
  }
  renderLog(idx);
}
function renderLog(idx) {
  const box = $('moves'); box.innerHTML = '';
  let row, n = 0;
  plies.forEach((p, i) => {
    if (p.side === 'w') {
      row = document.createElement('div'); row.className = 'turn';
      row.innerHTML = `<span>${++n}</span>`; box.append(row);
    }
    const b = document.createElement('button');
    b.textContent = p.text; b.className = i === idx ? 'at' : ''; b.onclick = () => setView(i);
    row.append(b);
  });
  const at = box.querySelector('.at');
  if (at) box.scrollTop = Math.max(0, at.offsetTop - box.offsetTop - box.clientHeight / 2);
  $('navFirst').disabled = $('navPrev').disabled = waiting() || demo || idx < 0;
  $('navNext').disabled = $('navLast').disabled = waiting() || demo || view === null;
}

/* ---------- Input ---------- */
function nope() {
  play('no');
  board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
}
// Two ways to move: touch a piece and then a square, or drag the piece to the square.
// drag = { id, pointer, x, y, wasSelected, moving } from touching a piece until letting go. Any render puts the piece back and ends it
let drag = null;
function endDrag() {
  if (!drag) return;
  sprites[drag.id].classList.remove('drag');
  squares.forEach(el => el.classList.remove('over'));
  drag = null;
}
// The square under the finger, or -1 outside the board
function squareAt(e) {
  const r = board.getBoundingClientRect();
  const f = Math.floor((e.clientX - r.left) / r.width * 8), k = 7 - Math.floor((e.clientY - r.top) / r.height * 8);
  return f < 0 || f > 7 || k < 0 || k > 7 ? -1 : k * 8 + f;
}
// The pieces cannot be moved in the demo. A touch shows where to stop it
function point(el) {
  el.classList.remove('point'); void el.offsetWidth; el.classList.add('point');
}
function tryMove(sq) {
  const pos = live(), m = Engine.movesOf(pos, pos.find(p => p.id === selected)).find(x => x.to === sq);
  m ? makeMove(m) : nope();
}
board.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  e.preventDefault();
  if (drag && !e.isPrimary) return;                         // Another finger or a palm, while a piece is held
  if (pending && Date.now() > pending.due + 400) runPending();      // The timer should have fired by now
  if (demo) return point($('btnStop'));
  if (view !== null) return setView(plies.length - 1);     // Touching the board leaves the replay and returns to the game
  if (waiting() || result()) return;
  const sq = squareAt(e), here = Engine.at(live(), sq);
  if (sq < 0) return;
  if (here && here.side === turn()) {
    const wasSelected = selected === here.id;
    selected = here.id;
    play('pick'); render();
    drag = { id: here.id, pointer: e.pointerId, x: e.clientX, y: e.clientY, wasSelected, moving: false };
    try { board.setPointerCapture(e.pointerId); } catch (err) {}      // Keeps following a finger that leaves the board
    return;
  }
  if (selected) tryMove(sq);
});
board.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const r = board.getBoundingClientRect(), size = r.width / 8, el = sprites[drag.id];
  if (!drag.moving) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < size / 5) return;      // A finger that shakes a little is still a tap
    drag.moving = true;
    el.classList.add('drag');
  }
  el.style.transform = `translate(${e.clientX - r.left - size / 2}px,${e.clientY - r.top - size / 2}px)`;
  const sq = squareAt(e);
  squares.forEach((s, i) => s.classList.toggle('over', i === sq));
});
board.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const { id, moving, wasSelected } = drag, sq = squareAt(e);
  if (!moving) {
    endDrag();
    if (wasSelected) { selected = null; render(); }         // A second tap on the same piece lets go of it
    return;
  }
  render();                                                 // Not a legal square: the piece goes back, and stays selected
  if (sq >= 0 && sq !== live().find(p => p.id === id).sq) tryMove(sq);
});
for (const ev of ['pointercancel', 'lostpointercapture']) board.addEventListener(ev, e => {
  if (drag && e.pointerId === drag.pointer) render();
});
document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Leaving the window and coming back ---------- */
// On leaving: finish the turn at once and save the game, because Android may freeze or close the page
function leave() {
  stopDemo(); holdEnd(); runPending();
  save.game = plies.length ? myGame() : null;
  store();
  hush();
}
function comeBack() { runPending(); render(); }
document.addEventListener('visibilitychange', () => document.hidden ? leave() : comeBack());
addEventListener('pagehide', leave);
addEventListener('pageshow', comeBack);
addEventListener('focus', () => { if (pending && Date.now() > pending.due + 400) comeBack(); });

// A tap skips the fight, and after a lost puzzle it starts the next try at once
$('end').addEventListener('click', () => { if (fighting) hush(); if (fighting || inPuzzle() && result() === 'loss') runPending(); });

$('btnMenu').innerHTML = ICON.menu;
const openMenu = screen => { menu = screen; draft = copy(save.match); play('pick'); render(); };
$('btnMenu').onclick = () => openMenu(inPuzzle() ? puzzleMenu() : 'levels');
$('btnStop').innerHTML = ICON.stop; $('btnStop').onclick = stopDemo;
$('btnWhite').onclick = () => changePlayer('w');
$('btnBlack').onclick = () => changePlayer('b');
$('btnAnimals').onclick = () => openMenu('animals');
$('btnShow').innerHTML = ICON.eye; $('btnShow').onclick = showIdea;
$('menuClose').innerHTML = ICON.close; $('menuClose').onclick = () => { menu = null; render(); };
$('btnSound').onclick = () => { save.settings.sound = !save.settings.sound; store(); play('pick'); render(); };
$('btnUndo').onclick = undo;
$('btnAgain').innerHTML = ICON.again; $('btnAgain').onclick = again;
$('btnBulb').innerHTML = ICON.bulb; $('btnBulb').onclick = () => {
  bulb = true;
  const mine = live().filter(p => p.side === turn());
  if (!selected && mine.length === 1) selected = mine[0].id;
  render();
};

const log = $('log');
function sizeLog() {
  const below = innerHeight - $('frame').getBoundingClientRect().bottom - 8;
  log.style.height = log.classList.contains('open') ? Math.max(140, below) + 'px' : '';
}
$('btnLog').innerHTML = ICON.log; $('btnLog').onclick = () => { log.classList.add('open'); sizeLog(); render(); };
$('logClose').innerHTML = ICON.close;
$('logClose').onclick = () => { log.classList.remove('open'); sizeLog(); view = null; render(); };
addEventListener('resize', () => {
  if (getComputedStyle($('btnLog')).display === 'none') log.classList.remove('open');
  sizeLog();
});
$('navFirst').innerHTML = ICON.first; $('navFirst').onclick = () => setView(-1);
$('navPrev').innerHTML = ICON.prev; $('navPrev').onclick = () => setView((view === null ? plies.length - 1 : view) - 1);
$('navNext').innerHTML = ICON.next; $('navNext').onclick = () => setView(view + 1);
$('navLast').innerHTML = ICON.last; $('navLast').onclick = () => setView(plies.length - 1);

/* ---------- Settings ---------- */
const gear = $('btnGear');
gear.innerHTML = ICON.gear + '<svg class="hold" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42"/></svg>';
let holdTimer;
const holdEnd = () => { clearTimeout(holdTimer); holdTimer = null; gear.classList.remove('holding'); };
const holdStart = () => {
  if (holdTimer) return;
  gear.classList.add('holding');
  holdTimer = setTimeout(() => { holdEnd(); openSettings(); }, 3000);
};
gear.addEventListener('pointerdown', holdStart);
for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur', 'keyup']) gear.addEventListener(ev, holdEnd);
gear.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') holdStart(); });

const S = save.settings;
function openSettings() {
  $('sMoves').checked = S.showMoves; $('sRisk').checked = S.showRisk; $('sUndo').value = S.undo;
  $('sReset').className = ''; $('sReset').textContent = 'Reset progress';
  $('settings').hidden = false;
}
const bind = (id, key, prop) => $(id).onchange = e => { S[key] = e.target[prop]; store(); render(); };
bind('sMoves', 'showMoves', 'checked'); bind('sRisk', 'showRisk', 'checked'); bind('sUndo', 'undo', 'value');
$('sClose').onclick = () => $('settings').hidden = true;
$('sReset').onclick = e => {
  if (!e.target.classList.contains('sure')) { e.target.className = 'sure'; e.target.textContent = 'Sure? Tap again'; return; }
  save.done = []; save.animals = []; save.players = { ...PLAYERS }; $('settings').hidden = true; newGame(START, 0);
};

const saved = save.game;
again();
if (saved && JSON.stringify(saved.first) === JSON.stringify(first)) {     // Resume an interrupted game
  stopTimers();
  ({ seed, plies, undosUsed, prize = null } = saved);
  render();
  if (!result() && isComputer(turn())) goOn(1000);
}
