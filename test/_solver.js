/* The solver, split out so more than one tool can drive it.

   test/ai.js reports difficulty; test/calibrate.js measures how a level
   responds to its move budget. Both need the same greedy one-ply player
   and the same board clone, and neither should own it. */
/* brambles creep: the patch takes one more cell every BRAMBLE_EVERY
   moves, exactly as the game does it */
let creepTick = 0;
/* The hills push earth up between the solver's moves too. Without this
   the solver would measure a level that does not exist — and every
   difficulty number in this project comes from the solver. */
function moles(B) {
  if (typeof moleCount !== 'function' || moleCount(B) === 0) return;
  moleTick(B);
}

function creep(B, goals, t) {
  const g = goals.find(x => (x.kind !== undefined ? x.kind : x[0]) === GK.BRAMBLE);
  if (!g) return;
  if (brambleCount(B) === 0) return;
  creepTick++;
  if (creepTick % BRAMBLE_EVERY !== 0) return;
  spreadBramble(B);
}

/* Difficulty probe.

   Plays every level with a greedy one-ply solver that behaves roughly
   like an attentive human: it tries each legal swap, resolves it on a
   copy of the board, and keeps the one that moves the goals furthest.

   Random play says nothing about whether a level is fair. This does.

   Usage:  node test/ai.js [firstLevel] [lastLevel] [gamesPerLevel]
*/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const jsDir = path.join(__dirname, '..', 'src', 'js');
const read = f => fs.readFileSync(path.join(jsDir, f), 'utf8');

const ctx = {
  console,
  SP: { NONE: 0, ROW: 1, COL: 2, BOMB: 3, RAIN: 4, PAW: 5 },
  document: { createElement: () => ({ getContext: () => ({}) }) },
  window: { matchMedia: () => ({ matches: false }), devicePixelRatio: 1 },
  performance: { now: () => Date.now() },
  navigator: { language: 'en' },
  requestAnimationFrame: fn => setTimeout(fn, 16),
  setTimeout, clearTimeout, Math, Date, JSON
};
vm.createContext(ctx);
/* 11-design.js says what a level is meant to feel like and 12-curve.js
   holds the measured response curves the generator reads backwards, so a
   harness without them cannot build a level at all */
require('./_modules.js').CORE.forEach(f =>
  vm.runInContext(read(f).replace(/^'use strict';?$/m, ''), ctx, { filename: f }));

const X = vm.runInContext(
  '({ makeBoard, findMatches, specialFor, specialCell, settle, hasMove, allMoves, canSwap,' +
  '   swapTiles, eachCell, openCell, levelDef, starTargets, tilesOfType,' +
  '   commonType, shuffleTypes, ensureMove, spreadBramble, brambleCount, BRAMBLE_EVERY, mulberry, GK, PUP, SP, PUPS_IN_PLAY,' +
  '   moleCount, moleTick, moleHit, MOLE_EVERY,' +
  '   crateOpens, boneDug, mouseTick, mousePlace, mouseCount, MICE_IN_PLAY, hungryTick, hungryPlace, hungryCount, HUNGRY_COST,' +
'   targetClear, isGate, budgetFor, budgetRange, LEVELS, winRunGifts, pawTarget, pawCross })', ctx);
const {
  makeBoard, findMatches, specialFor, specialCell, settle, hasMove, allMoves, canSwap,
  swapTiles, eachCell, openCell, levelDef, starTargets, tilesOfType,
  commonType, shuffleTypes, ensureMove, spreadBramble, brambleCount, BRAMBLE_EVERY, mulberry, GK, PUP, SP, PUPS_IN_PLAY,
  moleCount, moleTick, moleHit,
  crateOpens, boneDug, mouseTick, mousePlace, mouseCount, MICE_IN_PLAY, hungryTick, hungryPlace, hungryCount, HUNGRY_COST,
  pawTarget, pawCross
} = X;
/* what the goals still want, written on the board for pawTarget the way
   the game writes it at the start of every blast */
const wantsOf = goals => goals.filter(g => g.have < g.need).map(g => [g.kind, g.arg]);

/* ---------------- board copy ---------------- */
let cloneSeq = 1;
function cloneBoard(B) {
  const C = {
    w: B.w, h: B.h, types: B.types, def: B.def,
    exits: B.exits, pupQueue: B.pupQueue || 0, wants: B.wants,
    rescueNeed: B.rescueNeed || 0, rescuedSoFar: B.rescuedSoFar || 0,
    rng: mulberry(cloneSeq++ * 2654435761 >>> 0),
    cell: []
  };
  for (let r = 0; r < B.h; r++) {
    const row = [];
    for (let c = 0; c < B.w; c++) {
      const s = B.cell[r][c];
      /* Every scalar on the cell, by name rather than by list.

         The list was the bug that cost an afternoon: molehills were
         added to the engine and not to this clone, so the solver
         evaluated every candidate move on a board where the hills did
         not exist. It could not see them, never chose to hit them, and
         the generated levels measured at nought percent cleared — while
         a hand-built board with the same mechanic measured a hundred.
         Nothing in the suite could have caught it, because the numbers
         it produced were plausible.

         Copying whatever the cell has means the next blocker somebody
         invents is cloned correctly without anyone remembering to. */
      const cell = { r, c, tile: null };
      for (const k in s) {
        if (k === 'tile' || k === 'r' || k === 'c') continue;
        const v = s[k];
        if (typeof v === 'number' || typeof v === 'boolean' || v === null) cell[k] = v;
      }
      cell.tile = s.tile
        ? { id: s.tile.id, type: s.tile.type, sp: s.tile.sp, x: 0, y: 0, dying: 0, hungry: s.tile.hungry || 0 }
        : null;
      row.push(cell);
    }
    C.cell.push(row);
  }
  return C;
}

/* ---------------- headless resolve (mirrors the game) ---------------- */
function hitCell(B, r, c, out, touched) {
  const cell = B.cell[r] && B.cell[r][c];
  if (!cell || cell.hole) return;
  const key = r + ':' + c;
  if (touched.has(key)) return;
  touched.add(key);
  if (cell.crate > 0) { cell.crate--; if (cell.crate === 0) out.crate++; return; }
  if (cell.ice > 0) { cell.ice--; return; }
  const t = cell.tile;
  if (!t || t.type === PUP) return;
  /* as the game does it: a rainbow set off indirectly clears the
     board's most common colour, not the colour it was born from */
  if (t.sp !== SP.NONE) out.chain.push({ r, c, sp: t.sp, type: t.sp === SP.RAIN ? -1 : t.type });
  cell.tile = null;
  out.count++;
  out.collect[t.type] = (out.collect[t.type] || 0) + 1;
  if (cell.mouse) { cell.mouse = 0; out.mouse++; }
  if (cell.mud > 0) { cell.mud--; out.mud++; if (cell.mud === 0 && cell.bone && boneDug(B, cell)) out.bone++; }
  if (cell.bram > 0) { cell.bram--; out.bram++; }
  [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([r2, c2]) => {
    const n = B.cell[r2] && B.cell[r2][c2];
    if (n && n.crate > 0 && crateOpens(n, t.type)) { n.crate--; if (n.crate === 0) out.crate++; }
    if (n && n.mole > 0 && moleHit(B, n)) { out.moleHit++; if (n.mole === 0) out.mole++; }
  });
}
function specialKeys(B, r, c, sp, type) {
  const keys = [];
  if (sp === SP.ROW) for (let i = 0; i < B.w; i++) keys.push(r + ':' + i);
  else if (sp === SP.COL) for (let i = 0; i < B.h; i++) keys.push(i + ':' + c);
  else if (sp === SP.BOMB) { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) keys.push((r + dr) + ':' + (c + dc)); }
  else if (sp === SP.RAIN) {
    const tt = (type === undefined || type < 0) ? commonType(B) : type;
    tilesOfType(B, tt).forEach(([rr, cc]) => keys.push(rr + ':' + cc));
  }
  else if (sp === SP.PAW) {
    /* the cross now, the pounce a wave later, as blastWaves does it */
    const cross = pawCross(r, c);
    cross.forEach(k => keys.push(k));
    const to = pawTarget(B, new Set(cross));
    if (to) keys.late = [to[0] + ':' + to[1]];
  }
  return keys;
}
function blast(B, keys, tally) {
  let wave = Array.from(keys), guard = 0, late = [];
  while (wave.length && guard++ < 24) {
    const out = { chain: [], collect: {}, mud: 0, crate: 0, bram: 0, mole: 0, moleHit: 0, bone: 0, mouse: 0, count: 0 };
    const touched = new Set();
    wave.forEach(k => { const [r, c] = k.split(':').map(Number); hitCell(B, r, c, out, touched); });
    tally.mud += out.mud; tally.crate += out.crate; tally.bram += out.bram;
    tally.mole += out.mole || 0; tally.moleHit += out.moleHit || 0; tally.count += out.count;
    tally.bone += out.bone || 0; tally.mouse += out.mouse || 0;
    for (const k in out.collect) tally.collect[k] = (tally.collect[k] || 0) + out.collect[k];
    const next = late.slice();
    late = [];
    out.chain.forEach(s => {
      const ks = specialKeys(B, s.r, s.c, s.sp, s.type);
      ks.forEach(k => next.push(k));
      if (ks.late) ks.late.forEach(k => late.push(k));
    });
    if (!next.length && late.length) { next.push(...late); late = []; }
    wave = next;
  }
}
function collectPups(B, tally) {
  let got = 0;
  for (let c = 0; c < B.w; c++) {
    const r = B.exits[c];
    if (r < 0) continue;
    const cell = B.cell[r][c];
    if (cell.tile && cell.tile.type === PUP) { cell.tile = null; tally.rescued++; got++; }
  }
  /* The game queues a replacement only while the goal still needs one:
     min(PUPS_IN_PLAY, still needed + 1) minus what is already on the
     board (40-game.js, after collectPups). This queued one for every
     basket home, so late in a rescue the harness had baskets the game
     never deals — a solver playing an easier level than the player. */
  if (got && B.rescueNeed) {
    B.rescuedSoFar = (B.rescuedSoFar || 0) + got;
    let onBoard = 0;
    for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) { const x = B.cell[r][c]; if (x && x.tile && x.tile.type === PUP) onBoard++; }
    const want = Math.min(PUPS_IN_PLAY, B.rescueNeed - B.rescuedSoFar + 1) - onBoard;
    for (let i = 0; i < want; i++) B.pupQueue = (B.pupQueue || 0) + 1;
  }
  return got;
}
function settleFully(B, tally) {
  for (let d = 0; d < 14; d++) { settle(B); if (!collectPups(B, tally)) return; }
}
function resolve(B, swapCells, tally) {
  let guard = 0;
  while (guard++ < 60) {
    const groups = findMatches(B);
    if (!groups.length) break;
    const keys = new Set();
    const specials = [];
    groups.forEach(g => {
      const sp = specialFor(g);
      let at = null;
      if (sp !== SP.NONE) {
        /* the game's own rule, so a special already in the run fires
           rather than being stamped over (30-engine.js specialCell) */
        at = specialCell(B, g, swapCells);
        if (at) { specials.push({ r: at[0], c: at[1], sp }); tally.made++; }
      }
      g.cells.forEach(([r, c]) => { if (!(at && r === at[0] && c === at[1])) keys.add(r + ':' + c); });
    });
    blast(B, keys, tally);
    specials.forEach(s => { const cell = B.cell[s.r][s.c]; if (cell.tile) { cell.tile.sp = s.sp; cell.tile.hungry = 0; } });
    swapCells = null;
    settleFully(B, tally);
  }
}
const blankTally = () => ({ collect: {}, mud: 0, crate: 0, bram: 0, mole: 0, moleHit: 0, bone: 0, mouse: 0, count: 0, rescued: 0, made: 0 });

/* ---------------- goal bookkeeping ---------------- */
function mkGoals(def) { return def.goals.map(g => ({ kind: g[0], arg: g[1], need: g[2], have: 0 })); }
function applyTally(goals, tally, score, B) {
  goals.forEach(g => {
    if (g.kind === GK.COLLECT) g.have += tally.collect[g.arg] || 0;
    else if (g.kind === GK.MUD) g.have += tally.mud;
    else if (g.kind === GK.CRATE) g.have += tally.crate;
    else if (g.kind === GK.MOLE) g.have += tally.mole;
    else if (g.kind === GK.BONE) g.have += tally.bone;
    else if (g.kind === GK.MOUSE) g.have += tally.mouse;
    else if (g.kind === GK.BRAMBLE) g.have = Math.max(0, g.need - brambleCount(B));
    else if (g.kind === GK.RESCUE) g.have += tally.rescued;
    else if (g.kind === GK.SCORE) g.have = score;
  });
}
const remaining = goals => goals.reduce((a, g) => a + Math.max(0, g.need - g.have), 0);
const met = goals => goals.every(g => g.have >= g.need);

/* ---------------- the solver ---------------- */
/* value a candidate move by how much of what is still needed it delivers */
function scoreMove(goals, tally, scoreGain) {
  let v = 0;
  goals.forEach(g => {
    const left = Math.max(0, g.need - g.have);
    if (left <= 0) return;
    let got = 0;
    if (g.kind === GK.COLLECT) got = tally.collect[g.arg] || 0;
    else if (g.kind === GK.MUD) got = tally.mud;
    else if (g.kind === GK.CRATE) got = tally.crate;
    /* A hill closed moves the goal; a hill *chipped* moves nothing the
       goal can see, and the first version scored only closures. A greedy
       player given no credit for the first two hits on a three-layer
       hill will never make them, and the generated levels measured at
       nought percent while a hand-built one measured ninety-five. The
       partial hit is the gradient — the player watching the mound shrink
       has it, and the solver has to have it too. */
    else if (g.kind === GK.MOLE) got = tally.mole * 6 + tally.moleHit * 2;
    else if (g.kind === GK.BRAMBLE) got = tally.bram * 2;
    else if (g.kind === GK.RESCUE) got = tally.rescued * 8;      // rescues are scarce
    else if (g.kind === GK.SCORE) got = scoreGain / 260;
    v += Math.min(got, left) * 10;
  });
  v += tally.count * 0.35;        // clearing is never bad
  v += tally.made * 6;            // specials pay off later
  return v;
}
function bestMove(B, goals) {
  B.wants = wantsOf(goals);
  const moves = allMoves(B);
  if (!moves.length) return null;
  let best = null, bestV = -1;
  for (const m of moves) {
    const C = cloneBoard(B);
    swapTiles(C, m[0], m[1]);
    const t = blankTally();
    resolve(C, [m[0], m[1]], t);
    const v = scoreMove(goals, t, t.count * 62);
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}

/* ---------------- the player who cannot see the future ----------------

   Two players live here now, and the difference between them is the
   difference between a level that was tuned and a level that is fair.

   `solver`, above, is the one every number in this project was measured
   with. It tries every legal swap on a copy of the board, resolves the
   whole cascade including the tiles that fall in afterwards, and keeps
   the swap that moved the goals furthest. 11-design.js calls it "about as
   well as an attentive human who is not trying very hard", and measured
   against an actual person it is nothing of the kind: it sees the
   cascade before it happens, and on a five-colour board the cascade is
   most of what a move delivers.

   Played through the real interface, the game's own hint — which scores
   only what a match visibly does — lost level one twice at 26 and 27 of
   34. A policy that scores the visible match and nothing else clears
   level one 63% of the time where the solver clears it 92%; level three
   30% against 100%; level six 20% against 92%; level nine 3% against
   92%; the first gate 7% against 75%. Thirty seeds a level. Every move
   budget in the lane and every response curve behind the generator had
   been fitted to the 92, and a player handed the 63 does not read that
   as difficulty, they read it as the game cheating.

   `human` is that second player. Every legal swap, scored by what the
   match itself would deliver to the goals: the tiles in the run, the
   mud under them, the crates and hills beside them, the row or column
   or colour a special inside the run would visibly fire along, and the
   ordinary preference for a longer run and for making a special. No
   cascade and no refill, because nobody sees those. It is the default,
   because the question the numbers answer is "will a person clear this";
   SOLVER=solver brings the old player back for comparison. */
const POLICY = process.env.SOLVER === 'solver' ? 'solver' : 'human';

function visibleKeys(B, r, c, sp, type) {
  if (sp === SP.RAIN) return specialKeys(B, r, c, sp, type < 0 ? undefined : type);
  /* where a paw will land is on the screen before it goes: the cross and
     the cell, together. Asking pawTarget spends a draw of B.rng, so the
     board's own sequence is put back afterwards — a scan of sixty
     candidate swaps must not reshuffle what falls in after the real one. */
  if (sp === SP.PAW) {
    const keep = B.rng;
    B.rng = mulberry((r * 977 + c * 131 + 7) >>> 0);
    const ks = specialKeys(B, r, c, sp, type);
    B.rng = keep;
    return ks.concat(ks.late || []);
  }
  return specialKeys(B, r, c, sp, type);
}
function humanMove(B, goals) {
  B.wants = wantsOf(goals);
  const moves = allMoves(B);
  if (!moves.length) return null;
  const wanted = {};
  goals.forEach(g => { if (g.have < g.need) wanted[g.kind === GK.COLLECT ? 'c' + g.arg : g.kind] = g.need - g.have; });
  const left = k => wanted[k] || 0;
  let best = null, bestV = -1;
  for (const m of moves) {
    const [a, b] = m;
    let v = 0;
    /* Two specials swapped together are a legal move and the biggest
       one on the board, and this harness cannot play it: resolve()
       knows lines, not combos, so the swap lands as a no-op. The first
       draft valued that swap at 120 the way the game's hint does, chose
       it, watched nothing happen, and chose it again until the budget
       was gone — level one measured 20%. So a combo is scored here by
       the lines it makes, which is usually none, and the policy simply
       does not take it. That undersells a person by a little, and it is
       the honest reading of what the harness can see. */
    {
      swapTiles(B, a, b);
      const groups = findMatches(B);
      const seen = new Set();
      const got = { count: 0, mud: 0, crate: 0, bram: 0, mole: 0, rescue: 0, made: 0, collect: {}, bone: 0, mouse: 0, fed: 0 };
      const hit = (r, c) => {
        const key = r + ':' + c;
        if (seen.has(key)) return;
        seen.add(key);
        const cell = B.cell[r] && B.cell[r][c];
        if (!cell || cell.hole) return;
        if (cell.crate > 0) { if (cell.crate === 1) got.crate++; return; }
        if (cell.ice > 0) return;
        const t = cell.tile;
        if (!t || t.type === PUP) return;
        got.count++;
        got.collect[t.type] = (got.collect[t.type] || 0) + 1;
        if (cell.mud > 0) got.mud++;
        /* the mud over a bone is the mud worth cleaning, and the last
           layer over it worth more than the first */
        if (cell.bone && cell.mud > 0) got.bone += cell.mud === 1 ? 1.5 : 1;
        if (cell.mouse) got.mouse++;
        /* a hungry face with little patience left is worth going for
           whatever the level wants */
        if (t.hungry > 0) got.fed += t.hungry <= 3 ? 2 : 1;
        if (cell.bram > 0) got.bram++;
        [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([r2, c2]) => {
          const nb = B.cell[r2] && B.cell[r2][c2];
          if (!nb) return;
          if (nb.crate === 1 && crateOpens(nb, t.type)) got.crate++;
          if (nb.mole > 0) got.mole++;
          /* a basket sits on what is under it; clearing that is the only
             visible way of walking it home */
          if (r2 === r - 1 && nb.tile && nb.tile.type === PUP) got.rescue++;
        });
      };
      groups.forEach(g => {
        if (specialFor(g) !== SP.NONE) got.made++;
        g.cells.forEach(([r, c]) => {
          hit(r, c);
          const t = B.cell[r][c].tile;
          if (t && t.sp !== SP.NONE) visibleKeys(B, r, c, t.sp, t.type).forEach(k => { const [r2, c2] = k.split(':').map(Number); hit(r2, c2); });
        });
      });
      swapTiles(B, a, b);
      goals.forEach(g => {
        const l = g.kind === GK.COLLECT ? left('c' + g.arg) : left(g.kind);
        if (l <= 0) return;
        let d = 0;
        if (g.kind === GK.COLLECT) d = got.collect[g.arg] || 0;
        else if (g.kind === GK.MUD) d = got.mud;
        else if (g.kind === GK.CRATE) d = got.crate;
        else if (g.kind === GK.BRAMBLE) d = got.bram * 2;
        else if (g.kind === GK.MOLE) d = got.mole * 2;
        else if (g.kind === GK.BONE) d = got.bone * 1.5;
        else if (g.kind === GK.MOUSE) d = got.mouse * 3;
        else if (g.kind === GK.RESCUE) d = got.rescue * 3;
        else if (g.kind === GK.SCORE) d = got.count * 62 / 260;
        v += Math.min(d, l) * 10;
      });
      /* Ties are the common case — most swaps on most boards touch no
         goal at all — and which tie wins matters more than it looks.
         Measured on level one over thirty seeds: taken in scan order
         this policy cleared 30%; breaking ties at random cleared 63%;
         breaking them toward the lower match cleared 73%. A match at
         the top of the board drops nothing through it and a match at
         the bottom drops everything, and matching low is the first
         thing a person learns at this game. So the row is the
         tie-breaker, ahead of how many tiles the match itself holds —
         when the tile count was allowed to decide first, the row never
         got a say and the policy sat back at 30%. */
      let rows = 0, cells = 0, longest = 0;
      groups.forEach(g => { longest = Math.max(longest, g.maxH || 0, g.maxV || 0); g.cells.forEach(([r]) => { rows += r; cells++; }); });
      v += got.made * 6 + (longest >= 4 ? 2 : 0) + got.count * .1 + got.fed * 7;
      if (cells) v += 1.5 * (rows / cells) / Math.max(1, B.h - 1);
    }
    if (v > bestV) { bestV = v; best = m; }
  }
  return best;
}
const pickMove = POLICY === 'human' ? humanMove : bestMove;

/* ---------------- play one game ---------------- */
function playLevel(n, seed, defOverride) {
  const def = defOverride || levelDef(n);
  const B = makeBoard(def, seed);
  B.pupQueue = 0;
  const goals = mkGoals(def);
  const rescue = def.goals.find(g => g[0] === GK.RESCUE);
  B.rescueNeed = rescue ? rescue[2] : 0; B.rescuedSoFar = 0;
  if (rescue) {
    for (let i = 0; i < Math.min(PUPS_IN_PLAY, rescue[2] + 2); i++) {
      const spots = [];
      for (let c = 0; c < B.w; c++) for (let r = 0; r < Math.min(3, B.h); r++) {
        const cell = openCell(B, r, c);
        if (cell && cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && cell.ice === 0) { spots.push(cell); break; }
      }
      if (spots.length) spots[(Math.random() * spots.length) | 0].tile.type = PUP;
    }
  }
  const mouseGoal = goals.find(g => g.kind === GK.MOUSE);
  if (mouseGoal) for (let i = 0; i < Math.min(MICE_IN_PLAY, mouseGoal.need); i++) mousePlace(B);
  let hungryN = 0;
  if (def.hungry) for (let i = 0; i < def.hungry.n; i++) hungryPlace(B, def.hungry.t + i * 2);
  creepTick = 0;
  /* PERKS models the pet the player actually brings to a level. The room
     is not decoration: a well-kept pet hands the board +2 moves for
     food, +12% score for a bath, a rocket for being rested, and its
     stage adds up to two more moves. Every difficulty figure in this
     file was measured on a bare pet, which is the floor, not the case.
       PERKS=0   bare pet (the floor)
       PERKS=1   a cared-for pet: +4 moves, x1.12 score, one rocket
     The 35%-charge perk is deliberately not modelled — that fires the
     breed ability, which the solver has no notion of. So PERKS=1 is
     itself a lower bound on a cared-for pet. */
  const perked = +process.env.PERKS || 0;
  if (perked) {
    /* an energetic pet leaves a rocket lying about */
    const spots = [];
    for (let rr = 0; rr < B.h; rr++) for (let cc = 0; cc < B.w; cc++) {
      const cell = B.cell[rr][cc];
      if (cell && cell.tile && cell.tile.type >= 0 && cell.ice === 0) spots.push(cell);
    }
    if (spots.length) {
      const cell = spots[(Math.random() * spots.length) | 0];
      cell.tile.sp = Math.random() < .5 ? SP.ROW : SP.COL;
    }
  }
  /* STREAK=n puts the win-run gifts on the board the way the game does
     (winRunGifts in 10-data.js), so a streak's effect on a level can be
     measured rather than guessed at: test/streak.js */
  const run = +process.env.STREAK || 0;
  if (run) {
    const gifts = X.winRunGifts(run, X.isGate(n));
    const spots = [];
    for (let rr = 0; rr < B.h; rr++) for (let cc = 0; cc < B.w; cc++) {
      const cell = B.cell[rr][cc];
      if (cell && cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && cell.ice === 0) spots.push(cell);
    }
    gifts.forEach(g => {
      if (!spots.length) return;
      const cell = spots.splice((Math.random() * spots.length) | 0, 1)[0];
      cell.tile.sp = g === 'bomb' ? SP.BOMB : (rescue || Math.random() < .5 ? SP.ROW : SP.COL);
    });
  }
  const scoreMul = perked ? 1.12 : 1;
  let moves = def.moves + (+process.env.BONUS || 0) + (perked ? 4 : 0), score = 0, used = 0;
  /* the game plays a score-only level out to the end of its moves,
     because there the goal and the star metric are the same quantity */
  const scoreOnly = goals.length > 0 && goals.every(g => g.kind === GK.SCORE);
  while (moves > 0 && (scoreOnly || !met(goals))) {
    if (!hasMove(B)) {
      /* the game's own rescue for a dead board; a board it cannot
         rescue ends the game here rather than looping for ever */
      shuffleTypes(B);
      if (!ensureMove(B)) break;
      const t = blankTally(); resolve(B, null, t);
      score += Math.round(t.count * 62 * scoreMul); applyTally(goals, t, score, B);
      continue;
    }
    const m = pickMove(B, goals);
    if (!m) break;
    swapTiles(B, m[0], m[1]);
    moves--; used++;
    const t = blankTally();
    resolve(B, [m[0], m[1]], t);
    score += Math.round(t.count * 62 * scoreMul);
    applyTally(goals, t, score, B);
    creep(B, goals, t);
    moles(B);
    if (mouseGoal) {
      mouseTick(B);
      const wantOut = Math.min(MICE_IN_PLAY, mouseGoal.need - mouseGoal.have);
      let guard = 0;
      while (mouseCount(B) < wantOut && guard++ < MICE_IN_PLAY) { if (!mousePlace(B)) break; }
    }
    if (def.hungry) {
      moves = Math.max(0, moves - HUNGRY_COST * hungryTick(B).length);
      hungryN++;
      if (hungryN % def.hungry.every === 0 && hungryCount(B) < def.hungry.n + 1) hungryPlace(B, def.hungry.t);
    }
  }
  const stars = starTargets(def);
  let s = 0;
  stars.forEach((v, i) => { if (score >= v) s = i + 1; });
  return { won: met(goals), score, stars: s, movesUsed: used, movesLeft: moves, goals };
}


/* ctx is the game's own global scope. test/fit-run.js reaches in to blank
   fittedMoves() and fittedWork() while it measures, so a level is fitted
   from the model's own build and not from the last fit's. */
module.exports = { playLevel, X, ctx, mkGoals, cloneBoard, POLICY, humanMove, bestMove, resolve, blankTally, applyTally, met, remaining };
