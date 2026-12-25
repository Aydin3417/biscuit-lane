/* The opening, as it was decided on 23 Dec 2026.

   Four rules moved that day, all of them about a new player's first
   sittings, and each is a number somebody will want to nudge later
   without remembering what leaned on it:

     the hard levels begin at 37 and the super-hard at 40, not 17 and 20
     the first rescue is level 9; the ones from 15 on are where they were
     a first try at a level of the opening (1-10) takes no heart
     the help after a lost level reaches level 30, not 14
     the between-levels break waits for level 30

     node test/opening.js
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const jsDir = path.join(__dirname, '..', 'src', 'js');
const ctx = {
  console,
  SP: { NONE: 0, ROW: 1, COL: 2, BOMB: 3, RAIN: 4 },
  document: { createElement: () => ({ getContext: () => ({}) }) },
  window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 },
  localStorage: { getItem: () => null, setItem: () => { }, removeItem: () => { } },
  navigator: { language: 'en' },
  performance: { now: () => Date.now() },
  requestAnimationFrame: fn => setTimeout(fn, 16),
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => { }, Math, Date, JSON
};
vm.createContext(ctx);
vm.runInContext('var LANG = "en";', ctx);
require('./_modules.js').WITH_SAVE.forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(jsDir, f), 'utf8'), ctx, { filename: f }));
const X = vm.runInContext('({ tierOf, perilAt, targetClear, levelDef, LEVELS, OPENING, inOpening, spendHeart, returnHeart, ' +
  'adaptMoves, tuneAds, freshSave, DAILY_LEVEL, HEART_MAX, isGate, setSave: s => { SAVE = s; }, save: () => SAVE })', ctx);

let bad = 0;
const ok = (cond, name, got) => { console.log((cond ? '  ✓ ' : '  ✗ ') + name + (cond ? '' : '   got ' + JSON.stringify(got))); if (!cond) bad++; };
const fresh = () => { const s = X.freshSave(); s.stars = {}; X.setSave(s); return s; };

/* ---- the tiers ---- */
const early = []; for (let n = 1; n < 37; n++) if (X.tierOf(n)) early.push(n);
ok(early.length === 0, 'no hard or super-hard level before 37', early);
ok(X.tierOf(37) === 'hard' && X.tierOf(39) === 'hard', '37 and 39 are the first hard levels', [X.tierOf(37), X.tierOf(39)]);
ok(X.tierOf(40) === 'super', '40 is the first super-hard level', X.tierOf(40));
ok(X.tierOf(47) === 'hard' && X.tierOf(50) === 'super' && X.tierOf(187) === 'hard', 'and the beats go on as before', [X.tierOf(47), X.tierOf(50), X.tierOf(187)]);
/* the six that stopped being hard are aimed where their own row says */
[17, 19, 20, 27, 29, 30].forEach(n => {
  const want = Math.min(X.LEVELS[n - 1].want, n > 20 ? .82 : 1);
  ok(Math.abs(X.targetClear(n) - want) < 1e-9, 'level ' + n + ' is aimed at its own want (' + want + ')', X.targetClear(n));
});
const soft = []; for (let n = 2; n <= 10; n++) if (n !== 9 && X.targetClear(n) < .92) soft.push(n + ':' + X.targetClear(n));
ok(soft.length === 0, 'levels 2-10 are aimed at 92% or better', soft);

/* ---- the rescues ---- */
ok(X.perilAt(9) === 'flood', 'the first rescue is level 9, and it is the flood', X.perilAt(9));
const before = []; for (let n = 1; n < 9; n++) if (X.perilAt(n)) before.push(n);
ok(before.length === 0, 'none before it', before);
ok(X.perilAt(10) === null && X.perilAt(12) === null, 'not on the gate, and not on the second of an early block', [X.perilAt(10), X.perilAt(12)]);
ok(X.perilAt(15) === 'frost' && X.perilAt(25) === 'balloon', 'the fifth of each block from 15 still is one, a kind later', [X.perilAt(15), X.perilAt(25)]);
ok(!!X.perilAt(62) && !!X.perilAt(65), 'and from 62 the second of a block as well', [X.perilAt(62), X.perilAt(65)]);
const kinds = []; for (let n = 1; n <= 80 && kinds.length < 7; n++) { const k = X.perilAt(n); if (k) kinds.push(k); }
ok(new Set(kinds).size === 7, 'all seven kinds are met before any comes twice', kinds);
ok(X.levelDef(9).peril === 'flood' && !X.LEVELS[8].tut, 'level 9 teaches nothing else', X.levelDef(9).peril);
ok(!X.tierOf(9) && !X.isGate(9), 'and is neither hard nor a gate', X.tierOf(9));

/* ---- hearts in the opening ---- */
let s = fresh();
ok(X.OPENING === 10, 'the opening is the first ten levels', X.OPENING);
ok(X.inOpening(1) && X.inOpening(10) && !X.inOpening(11), 'levels 1-10, not 11', [X.inOpening(1), X.inOpening(10), X.inOpening(11)]);
ok(!X.inOpening(X.DAILY_LEVEL) && !X.inOpening(0), 'not the daily walk', X.inOpening(X.DAILY_LEVEL));
s.hearts = X.HEART_MAX;
ok(X.spendHeart(X.inOpening(4)) === true && s.hearts === X.HEART_MAX && s.heartHeld === false, 'a first try at level 4 takes no heart and holds none', [s.hearts, s.heartHeld]);
ok(X.returnHeart() === false && s.hearts === X.HEART_MAX, 'so winning it gives none back', s.hearts);
s.hearts = 0;
ok(X.spendHeart(X.inOpening(7)) === true, 'and an empty purse does not stop it', s.hearts);
s.hearts = X.HEART_MAX; s.stars[4] = 3;
ok(!X.inOpening(4), 'a level of the opening already cleared is not free', X.inOpening(4));
ok(X.spendHeart(X.inOpening(4)) === true && s.hearts === X.HEART_MAX - 1 && s.heartHeld === true, 'replaying it costs a heart like any level', [s.hearts, s.heartHeld]);
s = fresh(); s.hearts = X.HEART_MAX;
ok(X.spendHeart(X.inOpening(11)) === true && s.hearts === X.HEART_MAX - 1, 'level 11 costs a heart the first time', s.hearts);
s.hearts = 0;
ok(X.spendHeart(X.inOpening(11)) === false, 'and cannot be started on an empty purse', s.hearts);

/* ---- help after a loss ---- */
fresh();
ok(X.adaptMoves(1, 15, 3) === 0, 'level 1 is led by the hand and gets no extra moves', X.adaptMoves(1, 15, 3));
ok(X.adaptMoves(8, 38, 0) === 0, 'nothing before a first loss', X.adaptMoves(8, 38, 0));
ok(X.adaptMoves(8, 38, 1) === 3 && X.adaptMoves(8, 38, 2) === 4 && X.adaptMoves(8, 38, 5) === 5, 'three, four, then five moves after one, two, three losses', [X.adaptMoves(8, 38, 1), X.adaptMoves(8, 38, 2), X.adaptMoves(8, 38, 5)]);
ok(X.adaptMoves(22, 27, 1) === 3 && X.adaptMoves(30, 26, 1) === 3, 'the same on levels 22 and 30', [X.adaptMoves(22, 27, 1), X.adaptMoves(30, 26, 1)]);
ok(X.adaptMoves(31, 22, 1) === 0, 'from 31 the first loss is not yet helped', X.adaptMoves(31, 22, 1));
ok(X.adaptMoves(31, 22, 3) > 0, 'and the third is, as before', X.adaptMoves(31, 22, 3));

/* ---- the break between levels ---- */
ok(X.tuneAds().from === 30, 'with no live file, no break before level 30', X.tuneAds());
const live = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'server', 'config', 'live.json'), 'utf8'));
ok(live.ads && live.ads.from === 30, 'and the live file in the tree says 30 too', live.ads);

console.log(bad ? '\n' + bad + ' failed' : '\nthe opening is as decided');
process.exit(bad ? 1 : 0);
