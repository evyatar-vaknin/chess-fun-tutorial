// The screen: drawing, input, sounds and saving. The rules themselves live in rules/
import { CHAPTERS, CUSTOM } from '../rules/levels.js';
import { Engine } from '../rules/engine.js';
import { svg, STAR, pieceArt, blackArt, discArt, foeArt, mixArt, ICON } from './art.js';

const $ = id => document.getElementById(id);

/* ---------- Saving on the device ---------- */
const KEY = 'chess-kid-v1';
const DEFAULTS = { showMoves: true, showRisk: true, sound: true, undo: 'inf' };
const save = { levels: 4, chapter: 'R', level: 0, done: [], settings: { ...DEFAULTS }, custom: { pieces: { R: 1 }, discs: { K: 1 }, eats: false, built: null }, game: null };
const levelsOf = ch => ch === 'C' ? (save.custom.built ? [save.custom.built] : []) : (CHAPTERS.find(c => c.id === ch) || { levels: [] }).levels;
try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s) {
    if (s.custom) Object.assign(save.custom, s.custom);
    const same = s.levels === save.levels;         // In earlier versions the numbers meant different levels
    const ch = same || s.chapter === 'C' ? s.chapter : 'R';
    if ((same || ch === 'C') && levelsOf(ch)[s.level]) { save.chapter = ch; save.level = s.level; }
    if (same && Array.isArray(s.done)) save.done = s.done;
    if (same) save.game = s.game || null;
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
const SOUNDS = {
  pick: () => tone(520, 0, .07), move: () => tone(300, 0, .1, 'triangle', .3), disc: () => tone(190, 0, .12, 'triangle', .3),
  take: () => { tone(420, 0, .1, 'triangle', .3); tone(630, .08, .16, 'triangle', .3); },
  no: () => tone(150, 0, .12), eaten: () => { tone(300, 0, .2, 'triangle', .3); tone(200, .18, .35, 'triangle', .3); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .13, .3, 'triangle', .25)),
};
function play(what) {
  if (!save.settings.sound || document.hidden) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    SOUNDS[what]();
  } catch (e) {}
}

/* ---------- Game state ---------- */
let menu = null;                             // The chapter shown in the level menu, or null when the menu is closed
let setup = false, seed, plies, undosUsed, selected, bulb, busy, view, pending = null;
// plies[i] = { side, move, text, pos }, where pos is the position after the move
let first;                                   // The starting position
const posAt = i => i < 0 ? first : plies[i].pos;
const live = () => posAt(plies.length - 1);
// The next step of the turn (the computer's reply, the ending). There is never more than one.
// The timer only decides when. If the browser froze it in the background, runPending finishes the turn without it
function later(fn, ms) {
  const step = { fn, due: Date.now() + ms };
  step.timer = setTimeout(() => { if (pending === step) { pending = null; fn(); } }, ms);
  pending = step;
}
function runPending() {
  while (pending) { const step = pending; clearTimeout(step.timer); pending = null; step.fn(); }
}
const stopTimers = () => { if (pending) clearTimeout(pending.timer); pending = null; busy = false; };

function newGame(chapter, level) {
  stopTimers();
  setup = false; menu = null;
  save.chapter = chapter; save.level = level; save.game = null; store();
  seed = Math.random().toString(36).slice(2);
  first = Engine.start(levelsOf(chapter)[level]);
  plies = []; undosUsed = 0; selected = null; bulb = false; view = null;
  buildPieces(); render();
}

function childMove(m) {
  const before = live(), mid = Engine.apply(before, m);
  plies.push({ side: 'w', move: m, text: Engine.notation(before, m), pos: mid });
  selected = null; bulb = false; busy = true;
  play(m.takes ? 'take' : 'move');
  render();
  if (Engine.outcome(mid)) return later(finish, 600);
  const rnd = Engine.rngFrom(seed + plies.filter(p => p.side === 'w').map(p => p.text).join());
  const r = Engine.reply(mid, rnd);
  if (!r) return later(() => { busy = false; render(); }, 340);
  later(() => {
    plies.push({ side: 'b', move: r, text: Engine.notation(mid, r), pos: Engine.apply(mid, r) });
    play(r.takes ? 'eaten' : 'disc');
    render();
    later(Engine.outcome(live()) ? finish : () => { busy = false; render(); }, r.takes ? 700 : 340);
  }, 650);
}
function finish() {
  busy = false;
  if (Engine.outcome(live()) === 'win') {
    const id = save.chapter + (save.level + 1);
    if (save.chapter !== 'C' && !save.done.includes(id)) save.done.push(id);
    store(); play('win');
  }
  render();
}
const again = () => newGame(save.chapter, save.level);
// The next level: in this chapter, or the start of the next chapter if this one is finished
function nextLevel() {
  if (save.chapter === 'C') return null;
  if (levelsOf(save.chapter)[save.level + 1]) return [save.chapter, save.level + 1];
  const c = CHAPTERS[CHAPTERS.findIndex(x => x.id === save.chapter) + 1];
  return c ? [c.id, 0] : null;
}
function openSetup() { if (busy) again(); setup = true; menu = null; view = null; selected = null; render(); }
const undoLimit = () => save.settings.undo === 'inf' ? Infinity : +save.settings.undo;
const canUndo = () => plies.length > 0 && undosUsed < undoLimit();
function undo() {
  if (!canUndo()) return;
  stopTimers();
  while (plies.pop().side !== 'w');          // The computer's reply, then the child's move
  undosUsed++; selected = null; bulb = false; view = null;
  play('pick'); render();
}
const setView = i => { if (busy) return; view = i >= plies.length - 1 ? null : i; selected = null; render(); };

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
    el.className = 'pc ' + (p.side === 'b' && p.type === 'K' ? 'disc' : p.type);
    board.append(el); sprites[p.id] = el;
  }
}
function render() {
  const idx = view === null ? plies.length - 1 : view;
  const pos = posAt(idx), last = idx >= 0 ? plies[idx].move : null;
  const over = Engine.outcome(live()), playing = view === null && !busy && !over && !setup;

  for (const p of first) {
    const now = pos.find(x => x.id === p.id), el = sprites[p.id];
    el.classList.toggle('gone', !now);
    el.classList.toggle('top', !!last && last.id === p.id);
    if (now && el.dataset.type !== now.type) {      // Also when a pawn becomes a queen, and when that is undone
      el.dataset.type = now.type;
      el.innerHTML = now.side === 'b' ? foeArt(now.type, now.eats) : pieceArt(now.type);
    }
    if (now) el.style.transform = `translate(${Engine.file(now.sq) * 100}%,${(7 - Engine.rank(now.sq)) * 100}%)`;
  }
  const risk = playing && save.settings.showRisk ? Engine.riskySquares(pos, selected) : new Set();
  const sel = playing && selected ? pos.find(p => p.id === selected) : null;
  squares.forEach((el, s) => {
    el.classList.toggle('last', !!last && (last.from === s || last.to === s));
    el.classList.toggle('sel', !!sel && sel.sq === s);
    el.classList.toggle('risk', risk.has(s));
  });
  board.querySelectorAll('.mark').forEach(m => m.remove());
  if (sel && (save.settings.showMoves || bulb)) for (const m of Engine.movesOf(pos, sel)) {
    const el = document.createElement('div');
    el.className = 'mark ' + (m.takes ? 'hit' : 'go'); el.innerHTML = '<i></i>';
    place(el, m.to); board.append(el);
  }
  $('frame').classList.toggle('review', view !== null);

  // Buttons
  const button = (cls, html, label, fn) => {
    const b = document.createElement('button');
    b.className = 'btn ' + cls; b.innerHTML = html; b.setAttribute('aria-label', label); b.onclick = fn;
    return b;
  };
  const starred = on => on ? `<svg class="star" viewBox="0 0 24 24">${STAR}</svg>` : '';
  const names = { R: 'rook', B: 'bishop', N: 'knight', Q: 'queen', P: 'pawn', K: 'disc', M: 'several pieces' };
  $('btnSound').innerHTML = save.settings.sound ? ICON.soundOn : ICON.soundOff;
  $('btnSound').setAttribute('aria-label', save.settings.sound ? 'Sound is on, tap to turn off' : 'Sound is off, tap to turn on');

  // Level menu: a chapter on top switches the numbers below it, and a number starts a level
  $('menu').hidden = menu === null;
  if (menu !== null) {
    $('chapters').replaceChildren(
      ...CHAPTERS.map(c => button('tab' + (c.id === menu ? ' now' : ''),
        (c.id === 'M' ? mixArt : c.id === 'P' ? blackArt('P') : pieceArt(c.id)) + starred(c.levels.every((_, i) => save.done.includes(c.id + (i + 1)))),
        'Chapter: ' + names[c.id], () => { menu = c.id; play('pick'); render(); })),
      button('tab' + (setup || save.chapter === 'C' ? ' mine' : ''), ICON.custom, 'Custom level', openSetup));
    $('levels').replaceChildren(...levelsOf(menu).map((_, i) =>
      button('lvl' + (!setup && menu === save.chapter && i === save.level ? ' now' : ''),
        (i + 1) + starred(save.done.includes(menu + (i + 1))), 'Level ' + (i + 1), () => newGame(menu, i))));
  }

  // Choosing pieces: each tap adds one, and after the maximum it goes back to zero
  $('setup').hidden = !setup;
  if (setup) {
    const cfg = save.custom, row = (...kids) => { const d = document.createElement('div'); d.className = 'row'; d.append(...kids); return d; };
    const picker = (group, t, max, art, label) => {
      const n = cfg[group][t] || 0;
      return button('pickd' + (n ? ' on' : ''), art + (n ? `<span class="badge">${n}</span>` : ''), `${label} ${names[t]}: ${n}`,
        () => { cfg[group][t] = n >= max ? 0 : n + 1; play('pick'); store(); render(); });
    };
    const some = g => Object.values(cfg[g]).some(n => n > 0);
    const go = button('main', ICON.next, 'Start', () => {
      cfg.built = Engine.custom(cfg, Math.random); newGame('C', 0);
    });
    go.disabled = !some('pieces') || !some('discs');
    $('setup').replaceChildren(
      row(...Object.keys(CUSTOM.homes).map(t => picker('pieces', t, CUSTOM.homes[t].length, pieceArt(t), 'Piece'))),
      document.createElement('hr'),
      row(...CUSTOM.foeTypes.map(t => picker('discs', t, CUSTOM.maxFoes, foeArt(t, cfg.eats), 'Foe'))),
      document.createElement('hr'),
      row(button('pickd' + (cfg.eats ? ' on' : ''), discArt(true), 'Discs capture: ' + (cfg.eats ? 'yes' : 'no'),
        () => { cfg.eats = !cfg.eats; play('pick'); store(); render(); }), go));
  }
  const lim = undoLimit();
  $('btnUndo').hidden = lim === 0;
  $('btnUndo').disabled = setup || !canUndo();
  $('btnUndo').innerHTML = ICON.undo + (lim === 3 ? `<span class="badge">${Math.max(0, lim - undosUsed)}</span>` : '');
  $('btnAgain').disabled = setup || !plies.length;
  $('btnLog').disabled = setup;
  $('btnBulb').hidden = save.settings.showMoves;
  $('btnBulb').disabled = !playing || bulb;

  // End of level
  const done = over && !busy && view === null && !setup;
  $('end').hidden = !done;
  if (done) {
    $('end').className = over;
    const eater = pos.find(p => p.id === last.id);
    $('endPic').innerHTML = over === 'win' ? svg(STAR) : foeArt(eater.type, eater.eats);
    const nxt = nextLevel();
    const btns = over === 'win'
      ? [['again', again], ...(nxt ? [['next', () => newGame(...nxt), 'main']] : save.chapter === 'C' ? [['edit', openSetup, 'main']] : [])]
      : [...(canUndo() ? [['undo', undo, 'main']] : []), ['again', again]];
    const label = { again: 'Again', next: 'Next level', undo: 'Undo move', edit: 'Choose pieces' };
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
  $('navFirst').disabled = $('navPrev').disabled = setup || busy || idx < 0;
  $('navNext').disabled = $('navLast').disabled = setup || busy || view === null;
}

/* ---------- Input ---------- */
function nope() {
  play('no');
  board.classList.remove('shake'); void board.offsetWidth; board.classList.add('shake');
}
board.addEventListener('pointerdown', e => {
  if (setup || e.button > 0) return;
  e.preventDefault();
  if (pending && Date.now() > pending.due + 400) runPending();      // The timer should have fired by now
  if (view !== null) return setView(plies.length - 1);     // Touching the board leaves the replay and returns to the game
  if (busy || Engine.outcome(live())) return;
  const r = board.getBoundingClientRect();
  const f = Math.floor((e.clientX - r.left) / r.width * 8), k = 7 - Math.floor((e.clientY - r.top) / r.height * 8);
  if (f < 0 || f > 7 || k < 0 || k > 7) return;
  const sq = k * 8 + f, pos = live(), here = Engine.at(pos, sq);
  if (here && here.side === 'w') {
    selected = selected === here.id ? null : here.id;
    play('pick'); return render();
  }
  if (!selected) return;
  const m = Engine.movesOf(pos, pos.find(p => p.id === selected)).find(x => x.to === sq);
  m ? childMove(m) : nope();
});
document.addEventListener('contextmenu', e => e.preventDefault());

/* ---------- Leaving the window and coming back ---------- */
// On leaving: finish the turn at once and save the game, because Android may freeze or close the page
function leave() {
  holdEnd(); runPending();
  save.game = plies.length ? { first, seed, plies, undosUsed } : null;
  store();
  if (audio) { audio.close().catch(() => {}); audio = null; }     // A new audio channel is opened on return
}
function comeBack() { runPending(); render(); }
document.addEventListener('visibilitychange', () => document.hidden ? leave() : comeBack());
addEventListener('pagehide', leave);
addEventListener('pageshow', comeBack);
addEventListener('focus', () => { if (pending && Date.now() > pending.due + 400) comeBack(); });

$('btnMenu').innerHTML = ICON.menu;
$('btnMenu').onclick = () => { menu = save.chapter === 'C' ? CHAPTERS[0].id : save.chapter; play('pick'); render(); };
$('menuClose').innerHTML = ICON.close; $('menuClose').onclick = () => { menu = null; render(); };
$('btnSound').onclick = () => { save.settings.sound = !save.settings.sound; store(); play('pick'); render(); };
$('btnUndo').onclick = undo;
$('btnAgain').innerHTML = ICON.again; $('btnAgain').onclick = again;
$('btnBulb').innerHTML = ICON.bulb; $('btnBulb').onclick = () => {
  bulb = true;
  const mine = live().filter(p => p.side === 'w');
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
  save.done = []; $('settings').hidden = true; newGame('R', 0);
};

const saved = save.game;
again();
if (saved && JSON.stringify(saved.first) === JSON.stringify(first)) {     // Resume an interrupted game
  ({ seed, plies, undosUsed } = saved);
  render();
}
