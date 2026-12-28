import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/rules/engine.js';

const { start, movesOf, apply, name, parse } = Engine;
const board = (pieces, foes = []) => start({ pieces, foes });
const by = (pos, id) => pos.find(p => p.id === id);
const targets = (pos, id) => movesOf(pos, by(pos, id)).map(m => name(m.to)).sort();
const move = (pos, id, to) => {
  const m = movesOf(pos, by(pos, id)).find(x => x.to === parse(to));
  assert.ok(m, `אין מהלך ל-${to}`);
  return m;
};
const always = value => () => value;

test('צריח: ישר בלבד, אוכל את הראשון בדרך ולא מדלג מעליו', () => {
  const pos = board(['Ra1', 'Rc1'], [{ at: 'a4', move: 'still' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a2', 'a3', 'a4', 'b1']);
  assert.equal(move(pos, 'w0', 'a4').takes, 'b0');
  assert.equal(move(pos, 'w0', 'a3').takes, null);
});

test('רץ: אלכסון בלבד', () => {
  assert.deepEqual(targets(board(['Bc1'], [{ at: 'e3', move: 'still' }]), 'w0'), ['a3', 'b2', 'd2', 'e3']);
});

test('פרש: קופץ מעל כלים', () => {
  const pos = board(['Nb1', 'Ra1', 'Bc1'], [{ at: 'b2', move: 'still' }]);
  assert.deepEqual(targets(pos, 'w0'), ['a3', 'c3', 'd2']);
});

test('מלכה: ישר ואלכסון, 27 מהלכים ממרכז לוח ריק', () => {
  assert.equal(targets(board(['Qd4']), 'w0').length, 27);
});

test('דיסקית: צעד אחד לכל כיוון, ואוכלת רק אם הוגדר כך', () => {
  const foe = { at: 'e5', move: 'random' };
  assert.deepEqual(targets(board([], [foe]), 'b0'), ['d4', 'd5', 'd6', 'e4', 'e6', 'f4', 'f5', 'f6']);
  assert.ok(!targets(board(['Re4'], [foe]), 'b0').includes('e4'));
  assert.ok(targets(board(['Re4'], [{ ...foe, eats: true }]), 'b0').includes('e4'));
});

test('כלי שחור תמיד אוכל', () => {
  assert.ok(targets(board(['Ra1'], [{ at: 'a8', as: 'R', move: 'flee' }]), 'b0').includes('a1'));
});

test('רגלי שחור: יורד, צעד כפול רק משורה 7, ואוכל רק באלכסון', () => {
  const pawn = at => ({ at, as: 'P', move: 'random' });
  assert.deepEqual(targets(board([], [pawn('e7')]), 'b0'), ['e5', 'e6']);
  assert.deepEqual(targets(board([], [pawn('e6')]), 'b0'), ['e5']);
  assert.deepEqual(targets(board(['Re6'], [pawn('e7')]), 'b0'), []);
  assert.deepEqual(targets(board(['Re5'], [pawn('e7')]), 'b0'), ['e6']);
  assert.deepEqual(targets(board(['Rd6'], [pawn('e7')]), 'b0'), ['d6', 'e5', 'e6']);
});

test('רגלי שמגיע לשורה האחרונה נהיה מלכה, והמצב הקודם לא משתנה', () => {
  const pos = board(['Ra8'], [{ at: 'e2', as: 'P', move: 'random' }]);
  const m = move(pos, 'b0', 'e1');
  assert.equal(by(apply(pos, m), 'b0').type, 'Q');
  assert.equal(by(pos, 'b0').type, 'P');
  assert.equal(Engine.notation(pos, m), 'e2-e1Q');
});

test('אכילה מורידה את הכלי, ואכילת האחרון מנצחת', () => {
  const pos = board(['Ra1'], [{ at: 'a5', move: 'still' }]);
  assert.equal(Engine.outcome(pos), null);
  const m = move(pos, 'w0', 'a5');
  assert.equal(Engine.notation(pos, m), 'Ra1xa5');
  assert.equal(Engine.outcome(apply(pos, m)), 'win');
});

test('הפסד כשלא נשארו כלים, או כשרץ לבדו לא יכול להגיע לצבע של דיסקית שעומדת', () => {
  assert.equal(Engine.outcome(board([], [{ at: 'a5', move: 'still' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a4', move: 'still' }])), 'loss');
  assert.equal(Engine.outcome(board(['Bc1'], [{ at: 'a5', move: 'still' }])), null);
});

test('משבצות מסוכנות: רק של מי שאוכל', () => {
  const risky = eats => [...Engine.riskySquares(board(['Ra1'], [{ at: 'h8', move: 'random', eats }]), 'w0')].map(name).sort();
  assert.deepEqual(risky(true), ['g7', 'g8', 'h7']);
  assert.deepEqual(risky(false), []);
});

test('תגובת המחשב: עומד במקום לא זז, ומי שיכול לאכול אוכל', () => {
  assert.equal(Engine.reply(board(['Ra1'], [{ at: 'e5', move: 'still' }]), always(0)), null);
  const m = Engine.reply(board(['Rd4'], [{ at: 'e5', move: 'random', eats: true }]), always(0));
  assert.equal(m.takes, 'w0');
});

test('דיסקית בורחת בלי פספוס הולכת למשבצת לא מאוימת', () => {
  const pos = board(['Ra5'], [{ at: 'e5', move: 'flee', slip: 0 }]);
  for (let i = 0; i < 50; i++) {
    const m = Engine.reply(pos, Engine.rngFrom('flee' + i));
    assert.equal(Engine.threatened(apply(pos, m), 'b0'), false);
  }
});

test('אותו זרע ואותם מהלכים מביאים אותה תגובה, גם אחרי ביטול', () => {
  const pos = board(['Ra1'], [{ at: 'd5', move: 'random' }]);
  const answer = () => Engine.reply(pos, Engine.rngFrom('seedRa1-a2'));
  assert.deepEqual(answer(), answer());
});

test('פרש מול פרש: המחשב מוותר על תור שהיה הופך את התפיסה לבלתי אפשרית', () => {
  // הפרשים על צבעים שונים, וכל קפיצה של השחור הייתה משווה ביניהם
  assert.equal(Engine.reply(board(['Na1'], [{ at: 'h7', as: 'N', move: 'random' }]), always(0)), null);
  assert.ok(Engine.reply(board(['Na1'], [{ at: 'h8', as: 'N', move: 'random' }]), always(0)));
});
