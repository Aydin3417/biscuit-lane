/* ============================================================
   40 — the level: rendering, input, cascades, abilities
   ============================================================ */
const G = {
  B: null, def: null, n: 1,
  moves: 0, score: 0, goals: [],
  busy: true, busyT: 0, over: false, running: false, startedAt: 0,
  sel: null, pointer: null,
  charge: 0, scoreMul: 1, spending: false,
  chain: 0, bestChain: 0,
  particles: [], floats: [], beams: [], rings: [],
  cell: 40, ox: 0, oy: 0, boardW: 0, boardH: 0,
  ctx: null, cw: 0, ch: 0,
  shake: 0, flash: 0,
  armed: null, armedFirst: null,
  hintT: 0, hint: null, hintAt: 0,
  rescued: 0, pupsWanted: 0,
  petMood: 'idle', petMoodT: 0, blink: 0, blinkT: 1.5,
  compCtx: null, lastT: 0, raf: null,
  starTargets: [1, 2, 3], starsEarned: 0,
  extras: 0,                        /* carry-ons taken this attempt, at most two */
  cursor: null, keyMode: false,     /* keyboard play */
  creepTick: 0,
  flood: 0, perilLost: false, perilWon: 0,   /* a peril (perilOn): the flood's rows of water, and how it ended */
  epoch: 0,                         /* bumped by every startLevel */
  finale: false, finaleSkip: false  /* the leftover-move fireworks, and a tap to hurry them */
};

/* Leaving a level with a cascade still in flight.

   startLevel bumps the epoch so that nothing from the previous level can
   write into the next one, and every async routine checks it after each
   wait. Nothing did the same when a player quit: the cascade kept
   resolving, scoring and sounding on a board nobody could see, until the
   next level began and finally invalidated it. The quit is an epoch
   boundary too now. */
function abandonLevel() {
  G.epoch++;
  G.over = true;
  G.busy = false;
  G.finale = false;
  G.finaleSkip = false;
}

/* ---------------- a level that survives the phone ----------------

   Nothing about a level in progress was ever written down. A phone
   call, a low-memory kill, a swipe from the recents screen — and the
   board, the moves and the heart that paid for them were gone, while
   quitting on purpose gave the heart back. Tested on the emulator:
   force-stop mid-level, relaunch, home screen, one heart fewer.

   The board, the moves, the score and the goals are written to the save
   after every completed move and at every hide, and a save holding one
   is resumed on the next launch on the same board with the same moves.
   The heart stays spent: it is one attempt, interrupted, not two. The
   daily walk is resumed only on the day it was started. */
function snapshotLevel() {
  if (!G.B || G.over) return null;
  const B = G.B;
  return {
    n: G.n, day: G.n === DAILY_LEVEL ? dayNumber() : 0, reached: SAVE.reached,
    moves: G.moves, made: G.made, targets: G.starTargets, score: G.score, charge: G.charge, scoreMul: G.scoreMul,
    extras: G.extras || 0, rescued: G.rescued, creepTick: G.creepTick, hungryN: G.hungryN || 0,
    pupQueue: B.pupQueue || 0, startedAt: G.startedAt, bestChain: G.bestChain,
    goals: G.goals.map(g => g.have),
    ...perilSave(),
    cells: B.cell.map(row => row.map(c => [c.hole ? 1 : 0, c.crate, c.mud, c.ice, c.bram, c.mole, c.moleT || 0,
      c.tile ? c.tile.type : null, c.tile ? c.tile.sp : 0,
      /* 9-12, added with the bones, mice, toy boxes and hungry faces;
         a level kept by an older build has none and reads as nought */
      c.bone || 0, c.mouse || 0, c.crateT || 0, c.tile ? (c.tile.hungry || 0) : 0]))
  };
}
function keepLevel() { SAVE.inLevel = snapshotLevel(); persist(); }
function dropLevel() { if (SAVE.inLevel) { SAVE.inLevel = null; persist(); } }
function levelToResume() {
  const s = SAVE.inLevel;
  if (!s || !s.cells || !s.n) return null;
  if (s.n === DAILY_LEVEL && (s.day !== dayNumber() || s.reached !== SAVE.reached)) return null;
  if (s.n > 0 && s.n > SAVE.reached) return null;
  return s;
}
function restoreBoard(B, s) {
  for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) {
    const v = s.cells[r] && s.cells[r][c];
    if (!v) continue;
    const cell = B.cell[r][c];
    cell.hole = !!v[0]; cell.crate = v[1] || 0; cell.mud = v[2] || 0; cell.ice = v[3] || 0;
    cell.bram = v[4] || 0; cell.mole = v[5] || 0; cell.moleT = v[6] || 0;
    cell.tile = (v[7] === null || v[7] === undefined) ? null : mkTile(v[7], v[8] || 0);
    cell.bone = v[9] || 0; cell.mouse = v[10] || 0; cell.crateT = v[11] || 0;
    if (cell.tile) cell.tile.hungry = v[12] || 0;
  }
  B.pupQueue = s.pupQueue || 0;
}
/* ---------------- tempo ----------------

   Every wait in a cascade goes through here. While a level is being
   played the answer is the number that was asked for. During the finale
   — the leftover moves turning into fireworks after a win — it is under
   half, and a tap on the board takes it to an eighth.

   Measured on the real interface with a solver playing: the time from
   the last move to the results card was 12.2, 12.9, 12.3, 19.3, 17.5,
   27.3, 30.2 and 37.9 seconds across eight levels, growing with the
   moves left over, because each batch of three fireworks ran a whole
   cascade at playing speed. The better somebody played, the longer they
   sat looking at a board they had already won. The fireworks are one
   volley now (see finishWin), and they run at this tempo. */
function tempo() {
  if (!G.finale) return 1;
  return G.finaleSkip ? .12 : .36;
}
/* HOW FAST A MOVE LANDS.

   A plain three took the board about 620ms from the finger lifting to
   the next move being accepted — 180 for the swap, 145 for the clear,
   up to 460 for the fall and forty of slack — and every further link
   of a cascade another 450. The audit of 30 Sep 2026 measured 0.9 to
   2.1 seconds a move on a phone and called it the thing that broke the
   game's rhythm; two weeks in the store the owner called the same
   thing cheapness. The games this one is shelved beside settle a
   three in under half a second.

   SNAP scales every wait and every tween between a move and the board
   coming to rest. At .72 a plain three is about 450ms and a cascade
   link about 320, which is as quick as the swell of a dying tile (now
   6.4 a second, from 4.6) can still be read. It does not touch the
   staged whole-board clear, the pet's leap or the finale, which are
   long on purpose. And a move tried while the last one is still
   settling is no longer thrown away: see G.queued in tryMove. */
const SNAP = .72;
function pace(ms) {
  const k = tempo();
  return Math.max(16, Math.round(ms * k * SNAP));
}

/* ---------------- geometry ---------------- */
/* Shared by layoutBoard and the self-heal check in renderGame — if the
   two ever disagreed the board would re-layout every frame and throw the
   sprite cache away with it. */
/* The tray's inner margin.

   Measured, the board is width-bound on every portrait phone and never
   height-bound — 47dp available across against 75dp down on a Pixel 7
   Pro — so the lane above it is not competing with it for room, and
   shrinking that scene would buy the board nothing at all. The only
   dimension left is this one.

   It is also the width of the tray's own frame, which drawTray() drew
   at a hardcoded 11 while this said 14 — so the frame had three pixels
   of slack it never used. Taking the padding down to the frame's own
   width is a free dp of tile on a big phone and one on a 320px one,
   where a 35dp tile was the thing most likely to take the wrong swipe.
   The two are one number now: set this below the frame width and the
   tray gets clipped by the canvas, which is exactly what happened the
   first time this was tried at 8. */
const BOARD_PAD = 11;

/* The tray, painted once per layout.

   It was painted every frame: a gradient frame, seven grain lines, a
   bevel, four brass studs with a gradient each, under a board that only
   ever moves with the camera. Drawn into its own canvas at the board's
   size and stamped from there; a change of size, theme or pixel ratio
   paints it again. The shadow hangs one and a half pads below the
   frame, so the canvas keeps that much margin all round. */
let TRAY = { key: '', cv: null, w: 0, h: 0, m: 0 };
function stampTray(c) {
  const pad = BOARD_PAD, m = Math.ceil(pad * 1.7);
  const dpr = pixelRatio();
  /* the outline is part of the tray now, so it is part of the key */
  const shaped = boardHasHoles(G.B);
  const outline = shaped ? G.B.cell.map(row => row.map(cell => cell.hole ? 1 : 0).join('')).join('/') : '';
  const key = [G.boardW, G.boardH, PAL.boardBg, PAL.dark ? 1 : 0, dpr, outline].join('|');
  if (TRAY.key !== key) {
    const w = Math.ceil(G.boardW + m * 2), h = Math.ceil(G.boardH + m * 2);
    const cv = document.createElement('canvas');
    const cc = fitCanvas(cv, w, h);
    if (shaped) drawShapedTray(cc, m, m, G.cell, G.B, pad);
    else drawTray(cc, m, m, G.boardW, G.boardH, pad);
    TRAY = { key, cv, w, h, m };
  }
  c.drawImage(TRAY.cv, G.ox - TRAY.m, G.oy - TRAY.m, TRAY.w, TRAY.h);
}
/* On a tablet the board would take the whole width and push the scene
   behind it — the stretch, the hedge, the pet watching — down to a 60px
   strip at the top: at 820 x 1180 the cells came to 98px and the pet's
   ears were all that showed. Where the wrap is both wider and taller
   than any phone gives it, a quarter of its height is kept for the
   scene and the board stands in the middle of the world instead of
   covering it (82px cells on an iPad Air). A phone's board is bound by
   its width long before this, so nothing on a phone moves. */
function boardCellFor(wrap, B) {
  if (!wrap || !B || wrap.clientWidth <= 0) return 0;
  const W = wrap.clientWidth, H = wrap.clientHeight;
  const roomy = W >= 600 && H >= 760;
  /* A rescue level needs the lane above the board for the animal. On a
     phone held upright the board is held by the width and leaves 200 px
     or more up there anyway; on a wide window or an iPad on its side it
     is held by the height and left none, and the animal stood off the
     top of the screen (12 Dec 2026, a 1024x768 pane). */
  const lane = typeof perilOn === 'function' && perilOn() ? clamp(H * .27, 110, 230) : 0;
  return Math.max(22, Math.floor(Math.min(
    (W - 6 - BOARD_PAD * 2) / B.w,
    (Math.min(roomy ? H * .76 : H, H - lane) - 6 - BOARD_PAD * 2) / B.h)));
}
function layoutBoard() {
  const wrap = $('#boardWrap');
  const cv = $('#board');
  const availW = wrap.clientWidth - 6;
  const availH = wrap.clientHeight - 6;
  if (availW <= 0 || availH <= 0 || !G.B) return;
  const pad = BOARD_PAD;
  G.cell = boardCellFor(wrap, G.B);
  G.boardW = G.cell * G.B.w;
  G.boardH = G.cell * G.B.h;
  G.cw = G.boardW + pad * 2;
  G.ch = G.boardH + pad * 2;
  G.ox = pad; G.oy = pad;
  G.ctx = fitCanvas(cv, G.cw, G.ch);
  G.compCtx = fitCanvas($('#compCanvas'), 50, 50);
  perilLayout(wrap, cv);
  clearSprites();
  drawLevelScene();
  warmSprites();
}
/* The first frame after a layout paints every sprite the board needs
   from scratch — measured at 9.7 to 11.7 ms on a desktop against a warm
   frame of 1.4, which on a phone is a 50–90 ms hitch on the frame the
   deal-in animation starts. The plain face of every colour in play is
   painted here instead, before that frame, for about two milliseconds
   nobody is watching. */
function warmSprites() {
  if (!G.B || !G.cell) return;
  for (let t = 0; t < G.B.types; t++) tileSprite(t, SP.NONE, G.cell * .90, SAVE.settings.marks, false, false);
}
const cellX = c => G.ox + c * G.cell;
const cellY = r => G.oy + r * G.cell;

/* ---------------- tweening ---------------- */
function setTarget(t, tx, ty, dur, ease) {
  t.tw = { x0: t.x, y0: t.y, x1: tx, y1: ty, t: 0, dur: dur || .18, ease: ease || E.out };
  t.tx = tx; t.ty = ty;
}
/* Swell, then go.

   This was written inline as (1 + k * .5) * (1 - k), which is a curve
   that never rises above 1: the shrink term wins from the first frame,
   so a matched tile deflated rather than popped, and the most common
   event in the game had no moment in it. Anticipation is a third of the
   duration and most of the feeling. */
function popScale(k) {
  return Math.max(0, k < .3 ? 1 + (k / .3) * .26 : 1.26 * (1 - (k - .3) / .7));
}
/* it stays solid while it swells, and only fades on the way out */
function popAlpha(k) { return k < .52 ? 1 : Math.max(0, 1 - (k - .52) / .48); }

function stepTile(t, dt) {
  if (t.tw) {
    t.tw.t += dt;
    const k = clamp(t.tw.t / t.tw.dur, 0, 1);
    const e = t.tw.ease(k);
    t.x = lerp(t.tw.x0, t.tw.x1, e);
    t.y = lerp(t.tw.y0, t.tw.y1, e);
    if (k >= 1) {
      t.x = t.tw.x1; t.y = t.tw.y1;
      if (t.tw.land) {
        const force = t.tw.force || .4;
        t.jiggle = .35 + force * .45;
        FX.landPuff(G.ox + t.x * G.cell + G.cell / 2, G.oy + t.y * G.cell + G.cell / 2, G.cell, force);
        SFX.land(force, G.B ? (t.x / Math.max(1, G.B.w - 1)) * 1.6 - .8 : 0);
      }
      t.tw = null;
    }
  }
  /* a board full of faces should blink at you now and then */
  if (t.blinkAt === undefined) t.blinkAt = rnd(1.5, 14);
  if (t.blinkT > 0) {
    t.blinkT -= dt;
  } else {
    t.blinkAt -= dt;
    if (t.blinkAt <= 0) { t.blinkT = .12; t.blinkAt = rnd(5, 18); }
  }
  if (t.jiggle > 0) t.jiggle = Math.max(0, t.jiggle - dt * 3.4);
  if (t.dying > 0) t.dying = Math.min(1, t.dying + dt * 6.4);
  if (t.scale < 1 && !t.dying) t.scale = Math.min(1, t.scale + dt * 5);
}

/* ---------------- fx ---------------- */
/* where a cell is on screen, and how far left/right it sits — the
   sound engine pans by that so a clear on the left is heard left */
function cellFX(r, c) {
  return [
    cellX(c) + G.cell / 2,
    cellY(r) + G.cell / 2,
    G.B ? (c / Math.max(1, G.B.w - 1)) * 1.6 - .8 : 0
  ];
}
const boardFloor = () => G.oy + G.boardH - G.cell * .15;

function burst(r, c, col, n, power) {
  const [x, y] = cellFX(r, c);
  FX.pop(x, y, col, G.cell, {
    n: Math.round((n || 8) * .85),
    force: power || 1,
    floor: boardFloor(),
    shake: .03 * (power || 1)
  });
}
function ring(r, c, col) {
  G.rings.push({ x: cellX(c) + G.cell / 2, y: cellY(r) + G.cell / 2, life: 0, max: .42, col });
}
/* Where a bought or given special may be laid: a plain tile the player
   can see and move. Ice was always left out; brambles and mud were not,
   and on level 24 (13 Dec) two of the four specials Emre had bought —
   a rocket and the pet's own — were dealt under thorns, where they could
   neither be seen nor swapped: paid for and gone. Nor on the top row,
   where it is the first thing a cascade moves. */
function giftSpot(cell, r) {
  return cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && !cell.tile.hungry &&
    cell.ice === 0 && !(cell.bram > 0) && !(cell.mud > 0) && !(cell.crate > 0) && !cell.mouse && r > 0;
}
/* grid-addressed wrapper over the physics layer's floating text */
function cellFloat(r, c, text, col, size, tag) {
  const [x, y] = cellFX(r, c);
  FX.text(x, y, text, { col: col || PAL.text, size: size || 15, tag });
}
function beam(r, c, dir) { G.beams.push({ r, c, dir, life: 0, max: .34 }); }

/* A cascade that outlives its level must not touch the next one. Every
   async step captures the epoch it started under and bails out if the
   board has been replaced since. */
function levelEpoch() { return G.epoch; }
function stale(ep) { return G.epoch !== ep; }

/* ---------------- level start ---------------- */
function startLevel(n, opts) {
  opts = opts || {};
  /* you cannot take a sleeping animal down the lane: it would be losing
     energy to the level and gaining it to the nap at the same time */
  const walker = activePet();
  if (walker && walker.asleep) walker.asleep = false;
  G.spending = false;      /* nothing is mid-ability on a fresh board */
  G.n = n;
  G.epoch++;                          /* anything still running belongs to the old board */
  /* the daily is a second generator with its own seed and its own
     sizing, not a level number, so the caller picks rather than the
     level table reaching into the save to find out how far you got */
  G.def = n === DAILY_LEVEL ? dailyLevel(SAVE.reached) : levelDef(n);
  const res = opts.resume || null;
  /* a peril is laid over a level rather than being one of its own:
     a copy of the definition, so the table's own stays as it was */
  /* the table's own (perilAt, 11-design.js) unless the caller names one,
     or names none with peril: false */
  const perilK = res ? (res.peril || (res.flooded ? 'flood' : null))
    : opts.peril === false ? null : (opts.peril || (opts.flood ? 'flood' : null) || PERIL_TRIAL || G.def.peril || null);
  if (perilK && PERIL_KINDS.includes(perilK)) G.def = rescueDef(G.def, perilK);
  else if (G.def.peril) G.def = Object.assign({}, G.def, { peril: null });
  G.startedAt = res ? (res.startedAt || now()) : now();
  /* which attempt at this level, not how many levels ever: the number a
     wall shows up in is attempts per level */
  if (!res && n > 0) { if (!SAVE.tries) SAVE.tries = {}; SAVE.tries[n] = (SAVE.tries[n] || 0) + 1; }
  /* the budget that follows the player (adaptMoves, 15-save.js), read
     before anything is added to it; a resumed level keeps what it had */
  const tries = n > 0 ? ((SAVE.tries && SAVE.tries[n]) || 1) : 0;
  const adapt = res || n <= 0 || G.def.peril ? 0 : adaptMoves(n, G.def.moves, tries - 1);
  /* this attempt counts towards the form only if it is the first at a
     level not yet cleared, and only once (noteForm) */
  G.formOpen = !res && n > 0 && tries === 1 && !SAVE.stars[n] && !G.def.peril;
  track('level_start', { n: n, moves: G.def.moves + adapt, adapt: adapt, attempt: tries, tries: (SAVE.stats.played || 0), resumed: !!res });
  G.B = makeBoard(G.def, n * 104729 + (opts.reseed || 0));
  G.B.pupQueue = 0;
  if (res) restoreBoard(G.B, res);
  perilStart(res && res.flooded && res.perilV == null ? Object.assign({ perilV: res.flood }, res) : res);
  const pet = activePet();
  const perks = res ? [] : (opts.perks || []);
  let moves = res ? res.moves : G.def.moves + adapt;
  G.scoreMul = res ? (res.scoreMul || 1) : 1;
  G.charge = res ? (res.charge || 0) : 0;
  perks.forEach(p => {
    if (p.id === 'moves' || p.id === 'bondmoves' || p.id === 'trait') moves += p.v;
    if (p.id === 'charge') G.charge = p.v;
    if (p.id === 'score') G.scoreMul += p.v;
  });
  if (opts.extraMoves && !res) moves += opts.extraMoves;
  G.moves = moves;
  G.budget = moves;
  /* moves actually played, which is what quitting asks about; a level
     kept before this was counted had been played, or it was not kept */
  G.made = res ? (res.made !== undefined ? res.made : 1) : 0;
  G.score = res ? (res.score || 0) : 0;
  G.chain = 0; G.bestChain = res ? (res.bestChain || 0) : 0; G.bestShown = false;
  G.over = false; G.busy = true;
  G.sel = null; G.armed = null; G.armedFirst = null;
  /* THE FIRST TWO MOVES OF THE GAME ARE LED, NOT SUGGESTED (1.7.3).

     Read from the live events on 17 Dec 2026: of 17 iOS players who
     started level 1 since 1.6.1, 8 won it and 5 left without a single
     legal move, after 22 to 143 seconds on the board — one pressed
     shuffle and quit. A hand that appeared on a full board of bright
     tiles, with three booster buttons under it, was not enough. Until
     level 1 has been won once, the board is dimmed but for the two tiles
     of the move, the hand and a line of words are there from the first
     frame, and only that move is taken; the second (the rocket the first
     one makes) the same way. After that the level is the player's. */
  G.guide = (n === 1 && !(SAVE.stars && SAVE.stars[1])) ? { left: 2, move: null, at: 0, nudge: 0 } : null;
  /* how the first level is actually being played, for the events */
  G.touches = 0; G.badSwaps = 0;
  G.particles = []; G.floats = []; G.beams = []; G.rings = [];
  G.rescued = res ? (res.rescued || 0) : 0;
  /* a level kept before there could be a second carry-on says usedExtra */
  G.extras = res ? (res.extras !== undefined ? res.extras : (res.usedExtra ? 1 : 0)) : 0;
  G.creepTick = res ? (res.creepTick || 0) : 0;
  G.lastPraise = 0;
  G.finale = false; G.finaleSkip = false;
  G.won = null;                       /* the committed result of a win, see commitWin */
  /* Stars were set against a bare pet, and a looked-after one brings
     +12% score and two or three moves that the finale turns into
     fireworks. Played with the pet the game gives a new player, thirteen
     clears out of thirteen were three stars — including one finished
     with a single move left — so a star said nothing. The targets carry
     the same multipliers the score does now. */
  const boost = G.scoreMul * Math.max(1, G.moves / Math.max(1, G.def.moves));
  G.starTargets = res && res.targets ? res.targets.slice() : starTargets(G.def).map(v => Math.round(v * boost));
  G.starsEarned = 0;
  /* -1 rather than 0, so the first sync of a level always paints the
     lane once — a level that starts with a goal already partly met
     would otherwise show an unwalked path */
  G.walkStep = -1;
  G.goals = G.def.goals.map(g => ({ kind: g[0], arg: g[1], need: g[2], have: 0 }));
  if (res) G.goals.forEach((g, i) => { g.have = (res.goals && res.goals[i]) || 0; });
  G.goals.forEach(g => {
    if (g.kind === GK.BRAMBLE) g.have = clamp(g.need - brambleCount(G.B), 0, g.need);
  });
  const rescueGoal = G.goals.find(g => g.kind === GK.RESCUE);
  G.pupsWanted = rescueGoal ? rescueGoal.need : 0;

  /* seed the board with the pups that need walking home — a resumed
     board already has its baskets where they were */
  if (G.pupsWanted && !res) {
    /* a couple more baskets than the goal asks for: with exactly as many
       as you need, one landing in a slow column loses the level outright */
    const onBoard = Math.min(PUPS_IN_PLAY, G.pupsWanted + 2);
    for (let i = 0; i < onBoard; i++) placePup(G.B);
  }
  /* the mice the goal is after, and the hungry faces the level lays
     over whatever else it asks (30-engine.js); a resumed board has
     both where they were */
  const mouseGoal = G.goals.find(g => g.kind === GK.MOUSE);
  if (mouseGoal && !res) {
    for (let i = 0; i < Math.min(MICE_IN_PLAY, mouseGoal.need); i++) mousePlace(G.B);
  }
  G.hungryN = res ? (res.hungryN || 0) : 0;
  G.mouseHops = {};
  if (G.def.hungry && !res) {
    for (let i = 0; i < G.def.hungry.n; i++) hungryPlace(G.B, G.def.hungry.t + i * 2);
  }
  /* an energetic pet leaves a rocket lying about, and a video on the
     level card leaves another (ADS.caps.boost) */
  const st = opts.start || {};
  const gifts = (perks.some(p => p.id === 'gift') ? 1 : 0) + (opts.adRockets || 0) + (st.rocket || 0);
  const lay = [];
  for (let i = 0; i < gifts; i++) lay.push(Math.random() < .5 ? SP.ROW : SP.COL);
  for (let i = 0; i < (st.bomb || 0); i++) lay.push(SP.BOMB);
  for (let i = 0; i < (st.star || 0); i++) lay.push(SP.RAIN);
  G.giftCells = [];
  if (!res && lay.length) {
    const spots = [];
    eachCell(G.B, (cell, r, c) => { if (giftSpot(cell, r)) spots.push([r, c]); });
    lay.forEach(sp => {
      if (!spots.length) return;
      const [r, c] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
      G.B.cell[r][c].tile.sp = sp;
      G.giftCells.push([r, c]);
    });
  }
  /* The win streak's gifts, on a level not yet cleared: a rocket, two,
     then two and a bomb (WIN_RUN). Placed on plain tiles away from the
     pet's own rocket, and remembered so the HUD and the card can say
     what the run brought. */
  G.runGifts = [];
  G.runAtRisk = 0;
  if (!res && n !== DAILY_LEVEL && !SAVE.stars[n] && SAVE.winRun > 0) {
    const spots = [];
    eachCell(G.B, (cell, r, c) => { if (giftSpot(cell, r)) spots.push([r, c]); });
    winRunGifts(SAVE.winRun, isGate(n)).forEach(g => {
      if (!spots.length) return;
      const [r, c] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0];
      /* on a rescue board a vertical rocket under a basket walks it home
         in one move — with a streak running, level 7 went from a median
         of fifteen moves to eight — so there the gift lies flat */
      G.B.cell[r][c].tile.sp = g === 'bomb' ? SP.BOMB : (G.pupsWanted || Math.random() < .5 ? SP.ROW : SP.COL);
      G.runGifts.push(g);
      G.giftCells.push([r, c]);
    });
  }
  G.giftShow = G.giftCells.length ? 2.4 : 0; G.giftBeat = 0;
  /* The board is dealt with a move on it, and then baskets are dropped
     onto it. A basket takes a tile's place, and on one seed of level 85
     in ten the tile it took was half of the only move there was: the
     level opened dead, with thirty-four moves and nothing to spend one
     on, and the dead-board shuffle runs after a move, so it never came.
     Found by test/all-levels.js, the same seed under both players. */
  if (!res) ensureMove(G.B);
  /* The warning the genre gives before a hard level, as a banner across
     the board while it deals in. A card the player tapped through is
     not a warning; a word the size of the board is. Not on a level
     already beaten, and not on a resumed one. */
  if (perilOn() && !res) perilSplash();
  else if (!res && n > 0 && !SAVE.stars[n] && tierOf(n)) hardSplash(isSuperHard(n));
  /* said on the board too: the opening levels skip the card that says it */
  if (G.runGifts.length) {
    const ep = G.epoch;
    setTimeout(() => { if (G.epoch === ep && !G.over && SAVE.winRun > 0) toast(T('run_on', { n: SAVE.winRun }), 'flame'); }, 900);
  }
  buildGoalChips();
  /* Built here rather than by the caller. Four separate places started a
     level and each had to remember to build the star track afterwards;
     any route that forgot showed an empty bar with no marks on it, and
     the marks are the only thing that says how far off two stars you
     are. A thing every caller must remember is a thing that breaks. */
  buildStarTrack();
  buildBoosterBar();
  syncHud();
  layoutBoard();
  /* deal the board in: each column starts a little higher than the
     last, and falls under the same gravity, so it lands as a run */
  const dealBase = G.B.h + 1.2;
  eachCell(G.B, (cell, r, c) => {
    if (!cell.tile) return;
    const h0 = dealBase + c * .95;
    cell.tile.x = c;
    cell.tile.y = r - h0;
    cell.tile.scale = 1;
    setTarget(cell.tile, c, r, .30 * Math.sqrt(h0 / dealBase), E.drop);
    cell.tile.tw.land = true;
    cell.tile.tw.force = .45;
  });
  gameLoopStart();
  /* A kill during the last move's cascade keeps the board from before it
     with the move charged, so it comes back with nothing left to play
     and nothing that would ever call checkEnd. It is judged once the
     board has dealt in, the way the move would have been: a win if the
     goals were already met, otherwise the loss card and its offer. */
  const _ep = levelEpoch();
  setTimeout(() => {
    G.busy = false; G.hintT = 0;
    if (res && !stale(_ep) && !G.over && G.moves <= 0) checkEnd();
  }, 700);
  if (!res) SAVE.stats.played++;
  keepLevel();
}
/* Baskets start in the upper middle rather than the very top row: from
   row 0 a basket needs the whole column to clear beneath it before it
   reaches the door, which measured at ~11 moves each. */
/* THE BASKETS START AT THE TOP.

   They were put in rows two to four of eight, three to five drops from
   the door, and a drop happens whenever anything under them clears —
   which on a board this size is most moves. Level 7, the level that
   teaches rescue, was won in three moves of twenty-seven on a phone and
   in two by the solver: the goal finished itself before the player had
   found out what it was. From the top three rows a basket has a real
   distance to travel and a column worth choosing, and the budgets were
   refitted for it (see README, "Baskets that had somewhere to go"). */
function placePup(B) {
  const spots = [];
  const from = 0, to = Math.min(3, B.h);
  /* every candidate cell, not the first per column — taking the first
     lined all the baskets up along one row. Columns that already hold a
     basket are skipped so they arrive spread out rather than stacked. */
  const taken = new Set();
  for (let r = 0; r < B.h; r++) {
    for (let c = 0; c < B.w; c++) {
      const cell = B.cell[r][c];
      if (cell.tile && cell.tile.type === PUP) taken.add(c);
    }
  }
  for (let c = 0; c < B.w; c++) {
    if (taken.has(c)) continue;
    for (let r = from; r < to; r++) {
      const cell = openCell(B, r, c);
      if (cell && cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && cell.ice === 0) spots.push(cell);
    }
  }
  /* every column already busy: fall back to any free cell */
  if (!spots.length) {
    for (let c = 0; c < B.w; c++) for (let r = from; r < to; r++) {
      const cell = openCell(B, r, c);
      if (cell && cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && cell.ice === 0) spots.push(cell);
    }
  }
  if (!spots.length) return false;
  const cell = pick(spots);
  cell.tile.type = PUP;
  cell.tile.sp = SP.NONE;
  return true;
}

/* ---------------- hud ---------------- */
function buildGoalChips() {
  const box = $('#goalsBox');
  box.innerHTML = '';
  G.goals.forEach((g, i) => {
    const el = document.createElement('div');
    el.className = 'goal';
    el.dataset.i = i;
    const cv = document.createElement('canvas');
    const px = 26;
    fitCanvas(cv, px, px);
    el.appendChild(cv);
    const n = document.createElement('span');
    n.className = 'n num';
    el.appendChild(n);
    box.appendChild(el);
    g.el = el; g.cv = cv; g.n = n;
    el.setAttribute('role', 'status');
    paintGoalIcon(g);
  });
  syncGoals();
}
function paintGoalIcon(g) {
  const c = g.cv.getContext('2d');
  const px = 26;
  c.save();
  c.clearRect(0, 0, px * 3, px * 3);
  c.translate(px / 2, px / 2);
  if (g.kind === GK.COLLECT) { paintTile(c, g.arg, SP.NONE, px * .92, SAVE.settings.marks); }
  else if (g.kind === GK.CRATE) paintCrate(c, px * .86, 1);
  else if (g.kind === GK.MUD) { c.save(); c.scale(.9, .9); paintMud(c, px * .9, 1); c.restore(); }
  else if (g.kind === GK.BRAMBLE) { paintBramble(c, px * .92); paintBrambleOver(c, px * .92); }
  else if (g.kind === GK.RESCUE) paintPup(c, px * .95, 0);
  /* the hill as the board draws it at two layers, which is how an 'o'
     starts; with no branch here the chip was blank */
  else if (g.kind === GK.MOLE) paintMole(c, px * .9, 2);
  else if (g.kind === GK.BONE) paintBone(c, px * 1.25);
  else if (g.kind === GK.MOUSE) paintMouse(c, px * 1.2);
  else if (g.kind === GK.SCORE) {
    c.fillStyle = PAL.accent;
    c.save(); c.scale(px / 24, px / 24); c.translate(-12, -12);
    const p = new Path2D('m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5-4.7-4.6 6.5-.9z');
    c.fill(p); c.restore();
  }
  c.restore();
}
function syncGoals(bumpIdx) {
  G.goals.forEach((g, i) => {
    if (g.kind === GK.SCORE) g.have = G.score;
    const left = Math.max(0, g.need - g.have);
    g.n.textContent = g.kind === GK.SCORE ? fmt(Math.min(g.have, g.need)) + '/' + fmt(g.need) : left;
    g.el.classList.toggle('done', left === 0);
    g.el.setAttribute('aria-label', (function () {
      const label = g.kind === GK.SCORE ? T('g_score')
        : g.kind === GK.COLLECT ? breedName(g.arg)
          : g.kind === GK.CRATE ? T('goal_crate', { n: g.need })
            : g.kind === GK.MUD ? T('goal_mud', { n: g.need })
              : g.kind === GK.MOLE ? T('goal_mole', { n: g.need })
              : g.kind === GK.BRAMBLE ? T('goal_bramble', { n: g.need })
                : T('goal_rescue', { n: g.need });
      const have = g.kind === GK.SCORE ? G.score : g.have;
      return T('a11y_goal_line', { label, have: fmt(Math.min(have, g.need)), need: fmt(g.need) });
    })());
    if (bumpIdx === i) { g.el.classList.remove('tick'); void g.el.offsetWidth; g.el.classList.add('tick'); }
  });
}

/* The lane behind the board shows the walk as a line of paw prints, and
   a print is laid when the goals move.

   This used to sit at the end of syncGoals, which is a HUD update and
   runs on every tick of a cascade. Repainting the lane is a full canvas
   of gradients and about two hundred shapes, so during a particle storm
   several of those landed inside measured frames and pushed one to 57ms
   — a third of a second of stutter, on the one screen where stutter is
   felt. The branch alone passed that check four runs out of four; the
   merge failed it, which is how a cost that belongs to neither side on
   its own gets found.

   It belongs once a move, after the board has settled, which is where it
   is called from now. Fourteen prints, so fourteen repaints in a whole
   level at worst. */
function paintWalk() {
  if (!G.B || G.over) return;
  const step = Math.round(sceneProgress() * 14);
  if (step !== G.walkStep) { G.walkStep = step; drawLevelScene(); }
}
function syncHud() {
  const mb = $('#movesBox');
  const clock = perilOn();
  if (mb) mb.classList.toggle('clock', clock);
  if (clock) { G.perilSecs = -1; perilClockHud(); }
  else $('#movesN').textContent = G.moves;
  if (mb) mb.setAttribute('aria-label', clock ? Math.round(perilProgress() * 100) + '%' : G.moves + ' ' + T('g_moves'));
  const sb = $('#scoreN');
  if (sb) sb.setAttribute('aria-label', T('g_score') + ' ' + fmt(G.score));
  if (clock) $('#movesLbl').innerHTML = IC.clock; else $('#movesLbl').textContent = T('g_moves');
  $('#scoreLbl').textContent = T('g_score');
  if (!clock) $('#movesBox').classList.toggle('low', G.moves <= 5);
  /* a hard level or a gate says so on the board as well as on the card:
     the card is gone by the time it matters */
  const tag = G.n > 0 && !SAVE.stars[G.n] ? (isSuperHard(G.n) ? T('g_gate') : isHard(G.n) ? T('g_hard') : '') : '';
  $('#movesBox').classList.toggle('hard', !!tag);
  $('#movesBox').classList.toggle('super', isSuperHard(G.n) && !!tag);
  $('#movesBox').dataset.tag = tag;
  $('#scoreN').textContent = fmt(G.score);
  const pct = clamp(G.score / G.starTargets[2], 0, 1) * 100;
  $('#starFill').style.width = pct + '%';
  const pet = activePet();
  const ready = G.charge >= 100;
  $('#companion').classList.toggle('ready', ready && !G.over);
  $('#chargeBar').style.width = clamp(G.charge, 0, 100) + '%';
  $('#chargeLbl').innerHTML = ready
    ? '<b>' + T('g_charge_ready', { name: petDative(pet ? pet.name : '') }) + '</b>'
    : chargeHint(pet);
}
/* What to match, and never a tile the board does not deal. When the
   pet's own breed is not in play the line says so in the pet's name
   rather than silently naming somebody else's animal. */
function chargeHint(pet) {
  if (!pet) return T('g_charge_need', { breed: castName(0) });
  const fav = favType();
  return fav === pet.breed
    ? T('g_charge_need', { breed: castName(fav) })
    : T('g_charge_swap', { name: pet.name, breed: castName(fav) });
}
function buildStarTrack() {
  const tr = $('#starTrack');
  $$('s', tr).forEach(s => s.remove());
  G.starTargets.forEach((v, i) => {
    const s = document.createElement('s');
    s.style.left = clamp(v / G.starTargets[2], 0, 1) * 100 + '%';
    s.innerHTML = IC.starOut;
    s.style.color = 'var(--text-faint)';
    s.dataset.i = i;
    tr.appendChild(s);
  });
}
function syncStars() {
  let earned = 0;
  G.starTargets.forEach((v, i) => { if (G.score >= v) earned = i + 1; });
  $$('#starTrack s').forEach((s, i) => {
    const on = i < earned;
    if (on && s.dataset.on !== '1') {
      s.dataset.on = '1';
      s.innerHTML = IC.star;
      s.style.color = 'var(--accent)';
      SFX.star(i);
      buzz(HAP.star);
    }
  });
  G.starsEarned = earned;
}
function buildBoosterBar() {
  const box = $('#boosters');
  box.innerHTML = '';
  /* Not on a new player's first board. The one player in the 17 Dec
     events who touched anything on level 1 without making a move pressed
     shuffle, and three buttons with numbers on them under a board are
     three more things to wonder about before the first swap. The space
     is kept, so the board does not move when they arrive on level 2. */
  box.style.visibility = (G.n === 1 && !(SAVE.stars && SAVE.stars[1])) ? 'hidden' : '';
  ['hammer', 'swap', 'shuffle'].forEach(id => {
    const b = BOOSTERS.find(x => x.id === id);
    const el = document.createElement('button');
    el.className = 'booster';
    el.dataset.id = id;
    el.innerHTML = IC[b.icon] + '<span class="ct num">' + (SAVE.boosters[id] || 0) + '</span>';
    el.disabled = !(SAVE.boosters[id] > 0);
    el.setAttribute('aria-label', goodName(b));
    el.addEventListener('click', () => armBooster(id));
    box.appendChild(el);
  });
}
function syncBoosterBar() {
  $$('#boosters .booster').forEach(el => {
    const id = el.dataset.id;
    $('.ct', el).textContent = SAVE.boosters[id] || 0;
    el.disabled = !(SAVE.boosters[id] > 0) && G.armed !== id;
    el.classList.toggle('armed', G.armed === id);
  });
}

/* ---------------- boosters ---------------- */
function armBooster(id) {
  if (G.busy || G.over) return;
  audioResume();
  if (G.armed === id) { G.armed = null; G.armedFirst = null; syncBoosterBar(); return; }
  if (!(SAVE.boosters[id] > 0)) return;
  if (id === 'shuffle') {
    SAVE.boosters[id]--; persist();
    track('booster_use', { id: id, n: G.n });
    syncBoosterBar();
    SFX.select();
    doShuffle();
    return;
  }
  G.armed = id; G.armedFirst = null;
  SFX.select();
  syncBoosterBar();
  toast(id === 'swap' ? T('g_booster_swap') : T('g_booster_pick'), id === 'swap' ? 'swap' : 'hammer');
}
async function useHammer(r, c) {
  const _ep = levelEpoch();
  const cell = G.B.cell[r][c];
  if (!cell || cell.hole) return false;
  /* A molehill has no tile and a basket is not a tile the blast will
     touch, so the hammer used to be spent on either and do nothing — a
     booster people pay for, gone with no effect. Refused before it is
     taken now; it stays armed for a tile that will break. */
  const breaks = cell.crate > 0 || cell.ice > 0 || (cell.tile && cell.tile.type !== PUP);
  if (!breaks) { SFX.bad(); if (cell.tile) cell.tile.jiggle = .8; return false; }
  SAVE.boosters.hammer--; persist();
  track('booster_use', { id: 'hammer', n: G.n });
  G.armed = null; syncBoosterBar();
  G.busy = true; moleFresh(G.B);
  SFX.crate();
  const keys = new Set([r + ':' + c]);
  await blastWaves(keys, 1, true);
  if (stale(_ep)) return;
  await settleBoard();
  if (stale(_ep)) return;
  await resolveBoard(null);
  if (stale(_ep)) return;
  G.busy = false;
  checkEnd();
  return true;
}
async function useFreeSwap(a, b) {
  const _ep = levelEpoch();
  SAVE.boosters.swap--; persist();
  track('booster_use', { id: 'swap', n: G.n });
  G.armed = null; G.armedFirst = null; syncBoosterBar();
  G.busy = true; moleFresh(G.B);
  const ca = G.B.cell[a[0]][a[1]], cb = G.B.cell[b[0]][b[1]];
  swapTiles(G.B, a, b);
  setTarget(ca.tile, a[1], a[0], .18);
  setTarget(cb.tile, b[1], b[0], .18);
  SFX.swap();
  await wait(190);
  if (stale(_ep)) return;
  await resolveBoard([a, b]);
  if (stale(_ep)) return;
  G.busy = false;
  checkEnd();
}
async function doShuffle() {
  const _ep = levelEpoch();
  G.busy = true; moleFresh(G.B);
  eachCell(G.B, cell => { if (cell.tile) cell.tile.jiggle = 1; });
  await wait(180);
  if (stale(_ep)) return;
  shuffleTypes(G.B);
  ensureMove(G.B);
  eachCell(G.B, (cell, r, c) => {
    if (cell.tile) {
      cell.tile.x = c + rnd(-.4, .4); cell.tile.y = r + rnd(-.4, .4);
      setTarget(cell.tile, c, r, .32, E.back);
    }
  });
  SFX.swap();
  await wait(340);
  if (stale(_ep)) return;
  await resolveBoard(null);
  if (stale(_ep)) return;
  G.busy = false;
  G.hintT = 0;
  checkEnd();
}

/* ---------------- clearing ---------------- */
function hitCell(B, r, c, ctx, direct) {
  const cell = B.cell[r] && B.cell[r][c];
  if (!cell || cell.hole) return;
  const key = r + ':' + c;
  if (ctx.touched.has(key)) return;
  ctx.touched.add(key);

  if (cell.crate > 0) {
    cell.crate--;
    ctx.crate += (cell.crate === 0 ? 1 : 0);
    const [cx, cy, pan] = cellFX(r, c);
    SFX.crate(cell.crate > 0, pan);
    buzzOften(HAP.crack, 110);
    FX.splinters(cx, cy, G.cell, cell.crate === 0);
    if (cell.crate === 0) ring(r, c, '#C79A62');
    return;
  }
  if (cell.ice > 0) {
    cell.ice--;
    ctx.ice++;
    if (cell.frost && cell.ice === 0) { cell.frost = 0; G.perilKick = Math.min(1, (G.perilKick || 0) + .25); }
    const [cx, cy, pan] = cellFX(r, c);
    SFX.ice(pan);
    buzzOften(HAP.crack, 110);
    FX.shards(cx, cy, G.cell);
    return;
  }
  const t = cell.tile;
  if (!t) return;
  if (t.type === PUP) return;                     // pups only leave by the door
  if (t.dying) return;

  /* a rainbow set off by something else — a rocket through it, a bomb
     beside it — clears whatever colour the board holds most of, which is
     what specialKeys does with no colour. It used to clear the colour
     the rainbow happened to be born from, which nothing on the tile
     shows, so the biggest blast on the board picked its target from a
     number the player could not see. */
  if (t.sp !== SP.NONE) ctx.chain.push({ r, c, sp: t.sp, type: t.sp === SP.RAIN ? -1 : t.type });
  t.dying = .01;
  t.dieDelay = ctx.delay;
  ctx.removed.push({ r, c, t });
  ctx.count++;
  if (G.def && G.def.peril) perilHit(B, r, c);
  if (t.type >= 0) ctx.collect[t.type] = (ctx.collect[t.type] || 0) + 1;
  /* a mouse on the tile goes with it */
  if (cell.mouse) {
    cell.mouse = 0; ctx.mouse++;
    ring(r, c, '#C2BBB2');
    burst(r, c, '#EDE8E0', 12, 1.2);
    cellFloat(r, c, '+1', PAL.accent, 18);
    SFX.coin();
    const cat = activePet();
    if (cat) petVoice(cat, 1.25);
  }
  if (cell.mud > 0) {
    cell.mud--; ctx.mud++;
    const [mx, my, mpan] = cellFX(r, c);
    SFX.mud(mpan);
    FX.splat(mx, my, G.cell, boardFloor());
    /* the last of the mud over a bone lifts it out */
    if (cell.mud === 0 && cell.bone && boneDug(B, cell)) {
      ctx.bone++;
      ring(r, c, '#FFF4DC');
      burst(r, c, '#FFF4DC', 14, 1.3);
      cellFloat(r, c, '+1', PAL.accent, 18);
      SFX.coin();
    }
  }
  if (cell.bram > 0) {
    cell.bram--; ctx.bram++;
    const [bx, by, bpan] = cellFX(r, c);
    SFX.snip(bpan);
    FX.splinters(bx, by, G.cell, false);
    burst(r, c, '#4E7A42', 8, 1);
  }
  if (direct !== 'noCrate') {
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([r2, c2]) => {
      const n = B.cell[r2] && B.cell[r2][c2];
      /* a toy box answers only its own animal (crateOpens) */
      if (n && n.crate > 0 && crateOpens(n, t.type)) {
        n.crate--;
        if (n.crate === 0) { ctx.crate++; ring(r2, c2, '#C79A62'); }
        const [nx, ny, npan] = cellFX(r2, c2);
        SFX.crate(n.crate > 0, npan);
        FX.splinters(nx, ny, G.cell, n.crate === 0);
      }
      /* A molehill is filled in from beside it, exactly as a crate is
         broken from beside it. Same verb, so there is nothing new to
         learn about how to deal with it — only about when. */
      if (n && n.mole > 0 && moleHit(B, n)) {
        if (n.mole === 0) { ctx.mole++; ring(r2, c2, '#8A6A44'); }
        const [nx, ny, npan] = cellFX(r2, c2);
        SFX.mud(npan);
        buzzOften(HAP.crack, 110);
        burst(r2, c2, '#6B4A2C', n.mole === 0 ? 12 : 6, 1);
      }
    });
  }
}

function specialKeys(B, r, c, sp, type) {
  const keys = [];
  const [sx, sy, span] = cellFX(r, c);
  const gem = slotGem(type);
  if (sp === SP.ROW) {
    for (let i = 0; i < B.w; i++) keys.push(r + ':' + i);
    beam(r, c, 'h'); SFX.rocket(span);
    for (let i = 0; i < B.w; i++) {
      const dir = i < c ? -1 : 1;
      FX.rocketTrail(cellX(i) + G.cell / 2, sy, gem, G.cell, dir, 0);
    }
    FX.shake(.12);
  } else if (sp === SP.COL) {
    for (let i = 0; i < B.h; i++) keys.push(i + ':' + c);
    beam(r, c, 'v'); SFX.rocket(span);
    for (let i = 0; i < B.h; i++) {
      const dir = i < r ? -1 : 1;
      FX.rocketTrail(sx, cellY(i) + G.cell / 2, gem, G.cell, 0, dir);
    }
    FX.shake(.12);
  } else if (sp === SP.BOMB) {
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) keys.push((r + dr) + ':' + (c + dc));
    ring(r, c, PAL.accent);
    SFX.bomb(span);
    FX.blast(sx, sy, G.cell, gem);
    FX.wave(c, r, { amp: .26, speed: 10, ttl: .5, width: 1.6 });
  } else if (sp === SP.RAIN) {
    const tt = type === undefined || type < 0 ? commonType(B) : type;
    tilesOfType(B, tt).forEach(([rr2, cc]) => keys.push(rr2 + ':' + cc));
    SFX.rainbow(); G.flash = .5;
  } else if (sp === SP.PAW) {
    /* The cross goes now; the cell it pounces on goes when it lands,
       one wave later, so the player sees it leave, fly and arrive rather
       than two things vanishing in the same frame (blastWaves). */
    const cross = pawCross(r, c);
    cross.forEach(k => keys.push(k));
    ring(r, c, gem);
    FX.blast(sx, sy, G.cell * .7, gem);
    SFX.whoosh(span);
    const to = pawTarget(B, new Set(cross));
    if (to) {
      keys.late = [to[0] + ':' + to[1]];
      FX.pounce(sx, sy, cellX(to[1]) + G.cell / 2, cellY(to[0]) + G.cell / 2, G.cell, gem, PAW_FLIGHT());
    }
  }
  return keys;
}
/* how long a paw is in the air: the wave it leaves on and the gap after
   it, about, so it lands as the next wave starts */
const PAW_FLIGHT = () => pace(reduceMotion() ? 60 : 300);

/* Runs a blast and every special it sets off, wave by wave. */
async function blastWaves(startKeys, chain, silent) {
  const _ep = levelEpoch();
  let wave = Array.from(startKeys);
  let guard = 0;
  let totalTiles = 0;
  /* what went, by slot, for the week's event (53-events.js) */
  const bySlot = {};
  /* what a paw goes for is what the goals still want (pawTarget) */
  if (G.B && G.goals) G.B.wants = G.goals.filter(g => g.have < g.need).map(g => [g.kind, g.arg]);
  /* paws in the air: their cells join the wave after the one they left
     on, and that wave waits for them to arrive */
  let late = [], landAt = 0;
  while (wave.length && guard++ < 24) {
    if (landAt) {
      const left = landAt - performance.now();
      if (left > 0) await wait(left);
      if (stale(_ep)) return;
      landAt = 0;
    }
    /* `mole` was missing from this, so closing a hill did undefined + 1,
       applyCounts read NaN as nothing, and every molehill level from 76
       on could not be won — while the solver, which had the field,
       measured them as fine. Every counter hitCell bumps lives here. */
    const ctx = { touched: new Set(), removed: [], chain: [], collect: {}, mud: 0, crate: 0, ice: 0, bram: 0, mole: 0, bone: 0, mouse: 0, count: 0, delay: 0 };
    wave.forEach(k => {
      const [r, c] = k.split(':').map(Number);
      hitCell(G.B, r, c, ctx);
    });
    /* score + goals */
    let gained = 0;
    /* A clear that takes most of the board is the biggest thing this
       game can do, and it used to happen at the same speed as a plain
       three: a rainbow swapped onto a rainbow emptied all seventy-two
       cells inside 400ms with one shake and a word. Frames of it,
       captured 90ms apart, show the old board in one and the new one in
       the next. So a big clear is staged: the tiles go in a ripple from
       the top of the board to the bottom, the swell lasts long enough
       to be seen, the camera kicks and the screen flashes. */
    const big = !silent && ctx.removed.length >= 20;
    if (big) {
      ctx.removed.sort((p, q) => (p.r - q.r) || (p.c - q.c));
      ctx.removed.forEach((it, i) => { it.t.dieDelay = (i / ctx.removed.length) * .9; });
      G.shake = 13;
      G.flash = Math.max(G.flash, .75);
      FX.punchZoom(1.4);
      buzz([18, 40, 36, 40, 60]);
    }
    ctx.removed.forEach((it, i) => {
      gained += 62 * Math.min(8, chain || 1);
      burst(it.r, it.c, it.t.type >= 0 ? slotGem(it.t.type) : PAL.accent, 7, 1);
      if (!silent && i < 5) SFX.pop(chain || 1, i, cellFX(it.r, it.c)[2]);
      /* the tiles around it flinch. A board where only the matched
         cells react is a spreadsheet clearing rows; one where the
         neighbours move is a thing made of objects */
      if (!silent) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(d2 => {
        const cell = openCell(G.B, it.r + d2[0], it.c + d2[1]);
        const nt = cell && cell.tile;
        if (nt && !nt.dying && !nt.tw) nt.jiggle = Math.max(nt.jiggle || 0, .34);
      });
    });
    /* and the whole board takes a knock, sized to how much went. Shake
       used to need a chain of two, so a plain three — the move a player
       makes more than any other — landed with nothing behind it. */
    if (!silent && ctx.removed.length) {
      G.shake = Math.max(G.shake, Math.min(5, 1.1 + ctx.removed.length * .32));
      /* and so does the hand. Rate limited, because a long cascade calls
         this every hundred and forty milliseconds and a motor held on
         for the whole of it is a buzz, not a series of taps. */
      buzzOften((chain || 1) > 1 ? HAP.chain(chain) : HAP.clear(ctx.removed.length), 90);
    }
    totalTiles += ctx.count;
    if (!silent && ctx.removed.length) {
      if ((chain || 1) >= 3) {
        SFX.combo(chain);
        FX.pulse(G.ox, G.oy, G.boardW, G.boardH,
          { col: PAL.accent, a: .10 + Math.min(.16, chain * .03), ttl: .5 });
      }
    }
    addScore(gained);
    applyCounts(ctx);
    /* the ripple above takes .9 of a tile's own swell on top of the
       swell itself, which the tile runs at 4.6 a second: 420ms sees the
       last tile out, and it is time a whole-board clear has earned */
    if (ctx.removed.length) await wait(reduceMotion() ? 30 : (big ? Math.round(420 * tempo()) : pace(145)));
    if (stale(_ep)) return;
    ctx.removed.forEach(it => {
      const cell = G.B.cell[it.r][it.c];
      if (it.t && it.t.type >= 0) bySlot[it.t.type] = (bySlot[it.t.type] || 0) + 1;
      if (cell.tile === it.t) cell.tile = null;
    });
    /* next wave from specials we just consumed */
    const next = late.slice();
    late = [];
    ctx.chain.forEach(s => {
      const ks = specialKeys(G.B, s.r, s.c, s.sp, s.type);
      ks.forEach(k => next.push(k));
      if (ks.late) { ks.late.forEach(k => late.push(k)); landAt = Math.max(landAt, performance.now() + PAW_FLIGHT()); }
    });
    /* a pounce leaving on the last wave still has to land */
    if (!next.length && late.length) { next.push(...late); late = []; }
    wave = next;
    if (next.length) await wait(pace(reduceMotion() ? 30 : 90));
    if (stale(_ep)) return;
  }
  SAVE.stats.tilesPopped += totalTiles;
  SAVE.stats.biggestClear = Math.max(SAVE.stats.biggestClear || 0, totalTiles);
  if (G.n > 0) EV.emit('tiles', bySlot);
  return totalTiles;
}

function applyCounts(ctx) {
  let bumped = -1;
  G.goals.forEach((g, i) => {
    if (g.kind === GK.COLLECT && ctx.collect[g.arg]) { g.have += ctx.collect[g.arg]; bumped = i; }
    if (g.kind === GK.MUD && ctx.mud) { g.have += ctx.mud; bumped = i; }
    if (g.kind === GK.CRATE && ctx.crate) { g.have += ctx.crate; bumped = i; }
    if (g.kind === GK.MOLE && ctx.mole) { g.have += ctx.mole; bumped = i; }
    if (g.kind === GK.BONE && ctx.bone) { g.have += ctx.bone; bumped = i; }
    if (g.kind === GK.MOUSE && ctx.mouse) { g.have += ctx.mouse; bumped = i; }
    if (g.kind === GK.BRAMBLE) {
      const left = brambleCount(G.B);
      const was = g.have;
      g.have = clamp(g.need - left, 0, g.need);
      if (g.have !== was) bumped = i;
    }
  });
  /* charge the pet on its own breed — but never off its own ability */
  const pet = activePet();
  if (pet && !G.over && !G.spending) {
    const fav = favType();
    /* The meter fills fastest on the pet's own face, and that stays: it
       is the reason the face is on the board. But on a level whose goal
       is another colour the player was being asked to choose between
       the goal and the meter, and on level two — thirty-three yellow
       and twenty-eight orange for a blue dog — the meter lost every
       time and the ability never fired. A goal colour charges at a
       third of the pet's own rate now, so chasing the level charges the
       animal too, just more slowly than chasing the animal would. */
    const wanted = new Set(G.goals.filter(g => g.kind === GK.COLLECT && g.have < g.need).map(g => g.arg));
    let add = 0;
    for (const k in ctx.collect) {
      const rate = +k === fav ? CHARGE_FAV : wanted.has(+k) ? CHARGE_FAV / 3 : CHARGE_OTHER;
      add += rate * ctx.collect[k];
    }
    add *= traitChargeScale(pet);
    if (add) {
      const was = G.charge;
      G.charge = clamp(G.charge + add, 0, 100);
      if (was < 100 && G.charge >= 100) {
        petVoice(pet, 1.1); G.petMood = 'ready'; G.petMoodT = 1.4;
        /* a bark and a full bar say nothing to a screen reader, and the
           ability is the one thing on this board you have to choose to use */
        say(T('a11y_ready', { name: pet.name }), true);
      }
    }
  }
  syncGoals(bumped);
  syncHud();
}
function addScore(n) {
  if (n <= 0) return;
  G.score += Math.round(n * G.scoreMul);
  syncHud();
  syncStars();
}

/* ---------------- cascades ---------------- */
async function clearGroups(groups, swapCells) {
  const _ep = levelEpoch();
  const keys = new Set();
  const makeSpecials = [];
  groups.forEach(g => {
    const sp = specialFor(g);
    let at = null;
    if (sp !== SP.NONE) {
      /* never a cell that already holds a special: see specialCell */
      at = specialCell(G.B, g, swapCells);
      if (at) makeSpecials.push({ r: at[0], c: at[1], sp, type: g.type });
    }
    g.cells.forEach(([r, c]) => {
      if (at && r === at[0] && c === at[1]) return;      // survives, becomes the special
      keys.add(r + ':' + c);
    });
  });
  if (G.chain >= 2) {
    G.bestChain = Math.max(G.bestChain, G.chain);
    /* the lifetime figure is written back only once the move has fully
       resolved, so while the chain is running it is still the old one */
    if (G.chain >= 4 && !G.bestShown && G.chain > (SAVE.stats.bestCombo || 0)) {
      G.bestShown = true;
      toast(T('g_new_best', { n: G.chain }), 'star');
      SFX.star();
      buzz(HAP.chain(G.chain));
    }
    /* One praise word at a time. A long cascade fires these a few frames
       apart and they used to stack into an unreadable pile, so a new one
       only appears once the last has had time to rise clear. */
    const t = performance.now();
    /* and the one before goes when the next comes (tag 'praise'): at 420
       ms apart three still stood on the board at once, and on the
       four-colour rescue board, which cascades most moves, played through
       on 13 Dec, the words piled over the tiles four deep */
    if (t - (G.lastPraise || 0) > 650) {
      G.lastPraise = t;
      const first = groups[0].cells[0];
      const words = ['g_sweet', 'g_tasty', 'g_lovely', 'g_amazing', 'g_unreal'];
      /* The word grows with the chain, and from four on the camera
         punches and the board shakes with it. A seven-chain used to
         look exactly like a three-chain with a different word on it:
         the pitch climbed, the pulse deepened by three percent a step,
         and nothing a player looks at got bigger. */
      const deep = Math.min(5, G.chain - 2);
      cellFloat(first[0], first[1], T(words[Math.min(words.length - 1, G.chain - 2)]), PAL.accent, 17 + deep * 3, 'praise');
      if (G.chain >= 4 && !reduceMotion()) {
        FX.punchZoom(.5 + deep * .15);
        G.shake = Math.max(G.shake, 3 + deep);
      }
    }
  }
  await blastWaves(keys, G.chain);
  if (stale(_ep)) return;
  /* now stamp the new specials */
  makeSpecials.forEach(s => {
    const cell = G.B.cell[s.r][s.c];
    if (cell && cell.tile) {
      cell.tile.sp = s.sp;
      cell.tile.hungry = 0;          /* matched, so fed */
      cell.tile.scale = .4;
      cell.tile.jiggle = 1;
      ring(s.r, s.c, s.type >= 0 ? slotGem(s.type) : PAL.accent);
      addScore(210);
      SFX.select();
    }
  });
  if (makeSpecials.length) await wait(pace(reduceMotion() ? 30 : 110));
  if (stale(_ep)) return;
}

/* Settles the board, then walks any pup that reached the door home.
   Collecting one empties its exit cell, so we settle again until the
   board comes to rest with every open cell filled. */
async function settleBoard(depth) {
  const _ep = levelEpoch();
  const moves = settle(G.B);
  if (!moves.length) {
    if (collectPups() && (depth || 0) < 12) await settleBoard((depth || 0) + 1);
    if (stale(_ep)) return;
    return;
  }
  let maxDur = 0;
  const k = tempo();
  moves.forEach(m => {
    const t = m.tile;
    if (m.materialise) { t.x = m.toC; t.y = m.toR; t.scale = 0; return; }
    if (m.spawn) { t.x = m.fromC; t.y = m.fromR; }
    const dist = Math.max(Math.abs(m.toR - t.y), Math.abs(m.toC - t.x));
    const dur = clamp(.10 + dist * .050, .12, .46) * k * SNAP;
    maxDur = Math.max(maxDur, dur);
    setTarget(t, m.toC, m.toR, dur, E.drop);
    t.tw.land = true;
    t.tw.force = clamp(dist / 4, .15, 1);
  });
  SFX.drop();
  await wait(reduceMotion() ? 40 : maxDur * 1000 + pace(40));
  if (stale(_ep)) return;
  if (collectPups() && (depth || 0) < 12) await settleBoard((depth || 0) + 1);
  if (stale(_ep)) return;
}
function collectPups() {
  let got = 0;
  for (let c = 0; c < G.B.w; c++) {
    const r = G.B.exits[c];
    if (r < 0) continue;
    const cell = G.B.cell[r][c];
    if (cell.tile && cell.tile.type === PUP && !cell.tile.dying) {
      cell.tile = null;
      got++;
      ring(r, c, PAL.sage);
      burst(r, c, PAL.sage, 14, 1.3);
      cellFloat(r, c, '♥', PAL.rose, 20);
      SFX.coin();
      const pet = activePet();
      if (pet) petVoice(pet, 1.2);
    }
  }
  if (got) {
    G.rescued += got;
    SAVE.stats.rescued = (SAVE.stats.rescued || 0) + got;
    const g = G.goals.find(x => x.kind === GK.RESCUE);
    if (g) {
      g.have += got;
      const stillNeeded = g.need - g.have;
      let onBoard = 0;
      eachCell(G.B, cell => { if (cell.tile && cell.tile.type === PUP) onBoard++; });
      const want = Math.min(PUPS_IN_PLAY, stillNeeded + 1) - onBoard;
      for (let i = 0; i < want; i++) G.B.pupQueue = (G.B.pupQueue || 0) + 1;
      syncGoals(G.goals.indexOf(g));
    }
  }
  return got;
}

async function resolveBoard(swapCells) {
  const _ep = levelEpoch();
  G.chain = 0;
  let guard = 0;
  while (guard++ < 50) {
    const groups = findMatches(G.B);
    if (!groups.length) break;
    G.chain++;
    /* The top of the curve had a ceiling on it: shake was clamped to 6,
       so a twelve-deep cascade landed exactly as hard as a six-deep one
       and the rarest thing in the game felt like the second-rarest.
       Praise words and pitch already climb; the camera did not.

       Past four it gets a zoom and a flash as well, because that is the
       point where a cascade stops being a good move and starts being a
       story the player will tell. */
    if (G.chain > 1) G.shake = Math.max(G.shake, Math.min(13, G.chain * 1.5));
    if (G.chain === 4) FX.punchZoom(.7);
    if (G.chain >= 5) {
      FX.punchZoom(.5 + Math.min(.7, (G.chain - 5) * .16));
      G.flash = Math.max(G.flash, Math.min(.4, .16 + (G.chain - 5) * .06));
    }
    await clearGroups(groups, swapCells);
    if (stale(_ep)) return;
    swapCells = null;
    await settleBoard();
    if (stale(_ep)) return;
  }
  SAVE.stats.bestCombo = Math.max(SAVE.stats.bestCombo || 0, G.bestChain);
  if (!G.over && !hasMove(G.B)) {
    toast(T('g_shuffle'), 'shuffle');
    await doShuffleQuiet();
    if (stale(_ep)) return;
  }
  G.hintT = 0;
}
/* ---------------- the pet's own move ----------------

   The ability was the one mechanic nothing else in the genre has, and
   it was also the quietest thing in the game: a 0.35 flash, some rings,
   and four hundred milliseconds. Combos shook the screen. This did not
   even do that, and the animal whose move it was stayed a 58px portrait
   in the corner the whole time.

   So it leaps. Out of the companion button, across the tray on an arc,
   down onto the cell it is about to open up — and the board takes the
   landing. The rig is the one the room already uses; nothing here is
   new art. */
function startPetLeap(r, c) {
  const pet = activePet();
  if (!pet || reduceMotion()) return;
  G.leap = {
    t: 0, ttl: .52,
    x0: -G.cell * .35, y0: G.ch + G.cell * .35,
    x1: cellX(c) + G.cell / 2, y1: cellY(r) + G.cell / 2,
    spec: specOfPet(pet)
  };
}
function stepLeap(dt) {
  if (!G.leap) return;
  G.leap.t += dt;
  if (G.leap.t >= G.leap.ttl + .34) G.leap = null;
}
function drawLeap(c) {
  const L = G.leap;
  if (!L) return;
  const k = clamp(L.t / L.ttl, 0, 1);
  const e = E.out(k);
  const x = lerp(L.x0, L.x1, e);
  const y = lerp(L.y0, L.y1, e);
  /* the arc: a hop over the board rather than a slide across it */
  const hop = Math.sin(k * Math.PI) * G.cell * 1.9;
  /* squashed on the way up, stretched at the top, splatted on landing */
  const land = clamp((L.t - L.ttl) / .34, 0, 1);
  const squash = k < 1 ? (1 - k) * .12 : -Math.sin(land * Math.PI) * .18;
  const s = G.cell * (k < 1 ? 1.15 : 1.15 * (1 + Math.sin(land * Math.PI) * .1));
  /* The rig is drawn upward from the feet, so a pet landing on the top
     row puts its head through the ceiling and gets sliced off by the
     canvas. Keep the whole animal on the tray — a target near an edge
     is exactly where the eye already is. */
  const top = s * .95 + 4;
  const px = clamp(x, s * .5, G.cw - s * .5);
  const py = Math.max(y - hop, top);
  c.save();
  c.translate(px, py);
  c.scale(1 + squash, 1 - squash);
  c.rotate(k < 1 ? (1 - k) * -.22 : 0);
  c.translate(0, -s * .93);
  drawBody(c, L.spec, s, { mouth: 'smile', tail: Math.sin(L.t * 22) * .5 });
  c.restore();
}

/* The camera half of the same thing.

   runCombo has always set G.shake to 9. This set nothing at all, which
   is why a move that could clear ten blockers landed softer than an
   ordinary four-match. Same vocabulary as a combo, one step louder,
   because this one costs a whole meter. */
function abilityLaunch(epi) {
  const B = G.B;
  if (!B) return;
  track('ability', { n: G.n });
  const r = epi ? epi[0] : Math.floor(B.h / 2);
  const c = epi ? epi[1] : Math.floor(B.w / 2);
  startPetLeap(r, c);
  G.shake = Math.max(G.shake, 14);
  FX.punchZoom(1.1);
  FX.sweep(G.ox, G.oy, G.boardW, G.boardH, { ttl: .55, col: '#FFFFFF', a: .3 });
  FX.glow(cellX(c) + G.cell / 2, cellY(r) + G.cell / 2, G.cell * .3, G.cell * 2.4, PAL.accent, .5);
}

/* ---------------- the stuck-board watchdog ----------------

   Every mutation of the board runs behind G.busy, and every one of them
   is a chain of awaits. If a single link never resolves, the flag is
   never cleared, and the board is dead: taps do nothing, the level
   cannot be finished, and the only way out is to quit and lose the
   heart. There was no recovery from it at all.

   wait() now has a timeout under its rAF chain, which should make that
   unreachable. This is the second line, because "should be unreachable"
   is exactly what was believed about the first one.

   It only fires when nothing is actually in flight — no tween, no
   particle, no floating number — so a legitimately long sequence is
   never cut short. A win is exempt: finishWin holds the flag on purpose
   while it spends the leftover moves. */
const BUSY_MAX = 5;
function busyWatch(dt) {
  if (!G.busy || G.over || !G.B) { G.busyT = 0; return; }
  if (anyTileMoving() || G.particles.length || G.floats.length || G.beams.length) { G.busyT = 0; return; }
  G.busyT = (G.busyT || 0) + dt;
  if (G.busyT < BUSY_MAX) return;
  G.busyT = 0;
  /* Snap anything half-tweened onto its cell, drop the flags, and let
     the board finish itself. resolveBoard is safe to enter here: it
     re-reads the grid rather than trusting whatever was in flight. */
  eachCell(G.B, (cell, r, c) => {
    if (!cell.tile) return;
    cell.tile.tw = null; cell.tile.x = c; cell.tile.y = r;
  });
  /* and whatever was in flight is over: its chain would otherwise wake
     from its next wait and run creep, moles and checkEnd a second time
     alongside this one */
  G.epoch++;
  G.busy = false; G.spending = false; G.sel = null;
  syncHud();
  resolveBoard(null).then(() => { if (!G.over) checkEnd(); });
}
function anyTileMoving() {
  let moving = false;
  eachCell(G.B, cell => { if (cell.tile && cell.tile.tw) moving = true; });
  return moving;
}

async function doShuffleQuiet() {
  const _ep = levelEpoch();
  await wait(260);
  if (stale(_ep)) return;
  shuffleTypes(G.B);
  ensureMove(G.B);
  eachCell(G.B, (cell, r, c) => {
    if (cell.tile) { cell.tile.x = c + rnd(-.5, .5); cell.tile.y = r + rnd(-.5, .5); setTarget(cell.tile, c, r, .34, E.back); }
  });
  await wait(360);
  if (stale(_ep)) return;
  const groups = findMatches(G.B);
  if (groups.length) await resolveBoard(null);
  if (stale(_ep)) return;
}

/* ---------------- swapping ---------------- */
function comboOf(a, b) {
  const A = a.sp, Bp = b.sp;
  if (A === SP.NONE && Bp === SP.NONE) return null;
  if (A === SP.RAIN && Bp === SP.RAIN) return 'rainrain';
  if (A === SP.RAIN || Bp === SP.RAIN) {
    const other = A === SP.RAIN ? b : a;
    if (other.sp === SP.NONE) return 'raincolor';
    return 'rainspecial';
  }
  /* A paw carries what it is swapped with to the cell it pounces on:
     a rocket fires along there, a bomb goes off there, and two paws are
     three, each landing with its own cross. */
  if (A === SP.PAW || Bp === SP.PAW) {
    const other = A === SP.PAW ? Bp : A;
    return other === SP.PAW ? 'pawpaw' : other === SP.BOMB ? 'pawbomb' : 'pawrow';
  }
  if ((A === SP.ROW || A === SP.COL) && (Bp === SP.ROW || Bp === SP.COL)) return 'cross';
  if (A === SP.BOMB && Bp === SP.BOMB) return 'bigbomb';
  /* A bomb and a rocket, and only that pair. This line used to read
     "a bomb and anything", which reached a bomb beside a plain tile too:
     the swap was legal with no match in it, and it cleared three rows
     and three columns — the bomb-and-rocket blast — out of one special.
     Found by playing level 9 on a phone, 30 Sep 2026. Nothing else in
     the game agreed it was a move (swapMakesMatch, hasMove, the hint,
     the solver every budget was fitted with), so every bomb on the board
     was a free nuke the difficulty numbers had never seen. A bomb beside
     a plain tile needs a match now, like a rocket does. */
  if ((A === SP.BOMB && (Bp === SP.ROW || Bp === SP.COL)) ||
      (Bp === SP.BOMB && (A === SP.ROW || A === SP.COL))) return 'rowbomb';
  return null;
}
async function runCombo(kind, a, b) {
  const _ep = levelEpoch();
  const B = G.B;
  const ca = B.cell[a[0]][a[1]], cb = B.cell[b[0]][b[1]];
  const ta = ca.tile, tb = cb.tile;
  const keys = new Set();
  const at = b;                              // the destination cell is the epicentre
  G.shake = Math.max(G.shake, 9);
  if (kind === 'rainrain') {
    eachCell(B, (cell, r, c) => { if (cell.tile) keys.add(r + ':' + c); });
    SFX.rainbow(); G.flash = .9;
  } else if (kind === 'raincolor') {
    const other = ta.sp === SP.RAIN ? tb : ta;
    const type = other.type >= 0 ? other.type : commonType(B);
    tilesOfType(B, type).forEach(([r, c]) => keys.add(r + ':' + c));
    keys.add(a[0] + ':' + a[1]); keys.add(b[0] + ':' + b[1]);
    SFX.rainbow(); G.flash = .6;
  } else if (kind === 'rainspecial') {
    const other = ta.sp === SP.RAIN ? tb : ta;
    /* the colour of the special you swapped in, the way the rainbow-onto-
       plain case below already reads it. This took the board's most
       common colour instead, so the one combo a player sets up on
       purpose fired on a colour they had not chosen. */
    const type = other.type >= 0 ? other.type : commonType(B);
    tilesOfType(B, type).forEach(([r, c]) => {
      const t = B.cell[r][c].tile;
      if (t) { t.sp = other.sp === SP.BOMB || other.sp === SP.PAW ? other.sp : (Math.random() < .5 ? SP.ROW : SP.COL); t.jiggle = 1; }
    });
    SFX.rainbow(); G.flash = .8;
    await wait(pace(280));
    if (stale(_ep)) return;
    keys.add(a[0] + ':' + a[1]); keys.add(b[0] + ':' + b[1]);
    tilesOfType(B, type).forEach(([r, c]) => keys.add(r + ':' + c));
  } else if (kind === 'cross') {
    for (let i = 0; i < B.w; i++) keys.add(at[0] + ':' + i);
    for (let i = 0; i < B.h; i++) keys.add(i + ':' + at[1]);
    beam(at[0], at[1], 'h'); beam(at[0], at[1], 'v');
    SFX.rocket();
  } else if (kind === 'rowbomb') {
    for (let d = -1; d <= 1; d++) {
      for (let i = 0; i < B.w; i++) keys.add((at[0] + d) + ':' + i);
      for (let i = 0; i < B.h; i++) keys.add(i + ':' + (at[1] + d));
    }
    beam(at[0], at[1], 'h'); beam(at[0], at[1], 'v');
    SFX.bomb();
  } else if (kind === 'bigbomb') {
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) keys.add((at[0] + dr) + ':' + (at[1] + dc));
    ring(at[0], at[1], PAL.accent);
    SFX.bomb();
  }
  let carry = null;
  if (kind === 'pawpaw' || kind === 'pawbomb' || kind === 'pawrow') {
    const other = ta.sp === SP.PAW ? tb : ta;
    carry = { kind, sp: other.sp, type: other.type >= 0 ? other.type : ta.type };
    pawCross(at[0], at[1]).forEach(k => keys.add(k));
    const [sx, sy] = cellFX(at[0], at[1]);
    FX.blast(sx, sy, G.cell, slotGem(carry.type));
    SFX.whoosh();
  }
  /* the two combo pieces are spent */
  if (ta) ta.sp = SP.NONE;
  if (tb) tb.sp = SP.NONE;
  await blastWaves(keys, 2);
  if (stale(_ep)) return;
  if (carry) {
    /* and then they fly: one, or three for two paws, each to its own cell */
    G.B.wants = G.goals.filter(g => g.have < g.need).map(g => [g.kind, g.arg]);
    const [sx, sy] = cellFX(at[0], at[1]);
    const taken = new Set(pawCross(at[0], at[1]));
    const land = [];
    for (let i = 0; i < (carry.kind === 'pawpaw' ? 3 : 1); i++) {
      const to = pawTarget(G.B, taken);
      if (!to) break;
      taken.add(to[0] + ':' + to[1]);
      land.push(to);
      FX.pounce(sx, sy, cellX(to[1]) + G.cell / 2, cellY(to[0]) + G.cell / 2, G.cell, slotGem(carry.type), PAW_FLIGHT());
    }
    if (land.length) {
      await wait(PAW_FLIGHT());
      if (stale(_ep)) return;
      const hit = new Set();
      land.forEach(([r, c]) => {
        const ks = carry.kind === 'pawpaw' ? pawCross(r, c)
          : specialKeys(G.B, r, c, carry.sp, carry.type);
        ks.forEach(k => hit.add(k));
      });
      G.shake = Math.max(G.shake, 7);
      await blastWaves(hit, 3);
      if (stale(_ep)) return;
    }
  }
  await settleBoard();
  if (stale(_ep)) return;
  await resolveBoard(null);
  if (stale(_ep)) return;
}

/* A bramble patch takes one more cell every BRAMBLE_EVERY moves, which
   is the rule the reference sheet states and the rule the difficulty was
   measured against — 59% clear at 44% three-star over the generated run.

   The comment here used to describe a different rule: that the patch
   only creeps on a move where nothing was cut. Nothing implemented it.
   `G.cutThisMove` was written in three places, read in none, and sat
   next to the spread looking exactly like the condition on it. A rule
   that is only in the comment is worse than no comment, so it is gone
   rather than half-built — if it is ever wanted, brambles have 47% of
   their move budget spare and the numbers would have to move with it. */
/* The hills push earth up between moves.

   Unlike the bramble this runs whether or not the level has a molehill
   goal: a hill on a board is a hill on a board, and a level that put one
   there as a hazard rather than as a target should still have to deal
   with it. */
async function workMoles() {
  const _ep = levelEpoch();
  if (G.over || !G.B) return;
  if (moleCount(G.B) === 0) return;
  const pushed = moleTick(G.B);
  if (!pushed.length) return;
  pushed.forEach(rc => {
    ring(rc[0], rc[1], '#8A6A44');
    burst(rc[0], rc[1], '#6B4A2C', 7, .8);
  });
  SFX.mud(G.B ? (pushed[0][1] / Math.max(1, G.B.w - 1)) * 1.6 - .8 : 0);
  buzzOften(HAP.crack, 140);
  say(T('a11y_mole_pushed', { n: pushed.length }));
  /* a mud goal counts what is on the board, so earth arriving moves it
     the wrong way and the player has to be shown that */
  const g = G.goals.find(x => x.kind === GK.MUD);
  if (g) syncGoals(G.goals.indexOf(g));
  /* the render loop redraws every frame, so there is nothing to repaint
     here — only a beat, so the earth is seen arriving rather than being
     found already there */
  await wait(reduceMotion() ? 30 : pace(160));
  if (stale(_ep)) return;
}

async function creepBrambles() {
  const _ep = levelEpoch();
  if (G.over) return;
  const goal = G.goals.find(g => g.kind === GK.BRAMBLE);
  if (!goal || brambleCount(G.B) === 0) return;
  G.creepTick = (G.creepTick || 0) + 1;
  if (G.creepTick % BRAMBLE_EVERY !== 0) return;
  const at = spreadBramble(G.B);
  if (!at) return;
  const g = G.goals.find(x => x.kind === GK.BRAMBLE);
  if (g) g.have = clamp(g.need - brambleCount(G.B), 0, g.need);
  syncGoals(G.goals.indexOf(g));
  ring(at[0], at[1], '#4E7A42');
  burst(at[0], at[1], '#2E4A2A', 6, .7);
  SFX.creak(G.B ? (at[1] / Math.max(1, G.B.w - 1)) * 1.6 - .8 : 0);
  say(T('a11y_bramble_grew'));
  await wait(reduceMotion() ? 30 : pace(160));
  if (stale(_ep)) return;
}

/* The mice run. Every one still loose takes a step, and if the goal
   wants more than are on the board another comes out. */
async function workMice() {
  const _ep = levelEpoch();
  if (G.over || !G.B) return;
  const goal = G.goals.find(g => g.kind === GK.MOUSE);
  if (!goal) return;
  const t0 = performance.now();
  G.mouseHops = {};
  mouseTick(G.B).forEach(m => { G.mouseHops[m[2] + ':' + m[3]] = { r: m[0], c: m[1], t0: t0 }; });
  const wantOut = Math.min(MICE_IN_PLAY, goal.need - goal.have);
  let guard = 0;
  while (mouseCount(G.B) < wantOut && guard++ < MICE_IN_PLAY) {
    const cell = mousePlace(G.B);
    if (!cell) break;
    ring(cell.r, cell.c, '#C2BBB2');
  }
  if (Object.keys(G.mouseHops).length) await wait(reduceMotion() ? 20 : pace(130));
  if (stale(_ep)) return;
}
/* The hungry faces count down. One that reaches nought eats
   HUNGRY_COST moves and is an ordinary tile again; and every so many
   moves another face gets hungry, so the clock never leaves the board. */
async function workHungry() {
  const _ep = levelEpoch();
  const rule = G.def && G.def.hungry;
  if (G.over || !G.B || !rule) return;
  const starved = hungryTick(G.B);
  if (starved.length) {
    starved.forEach(rc => {
      ring(rc[0], rc[1], PAL.rose);
      burst(rc[0], rc[1], PAL.rose, 10, 1);
      cellFloat(rc[0], rc[1], '-' + HUNGRY_COST, PAL.rose, 22);
    });
    G.moves = Math.max(0, G.moves - HUNGRY_COST * starved.length);
    G.shake = Math.max(G.shake, 6);
    SFX.bad();
    buzz(HAP.no);
    say(T('a11y_hungry_ate', { n: HUNGRY_COST * starved.length }));
    syncHud();
  }
  G.hungryN = (G.hungryN || 0) + 1;
  if (G.hungryN % rule.every === 0 && hungryCount(G.B) < rule.n + 1) {
    const cell = hungryPlace(G.B, rule.t);
    if (cell) ring(cell.r, cell.c, PAL.accent);
  }
  if (starved.length) { await wait(reduceMotion() ? 30 : pace(220)); if (stale(_ep)) return; }
}

/* ---------------- perils (a trial, 12 Dec 2026) ----------------

   The board had dangers in it, brambles and moles and hungry faces,
   and every one of them was a counter on a tile: nothing on the screen
   was in trouble. A peril is the other kind, the one the genre's rescue
   levels are made of. The player's own animal stands on the rim of the
   tray, something comes for it a little every move, and the moves that
   push it back are not quite the moves the goal wants, so every move is
   the goal or the animal. Four of them, each asking for a different
   part of the board:

     flood    water comes up from the bottom; rows under it are held
              (canSwap reads B.water) and a tile cleared at the
              waterline lets some out. Asks for the bottom.
     frost    ice creeps in from the corners, a cell or two a move, on
              the board's own ice (a frozen tile cannot be swapped, a
              match beside it cracks it). Asks for the edges.
     dark     the lamp over the board dims every move and only the
              tiles inside its circle can be seen; every tile cleared
              brings a little light back. Asks for big matches.
     balloon  the animal is held up by balloons and drifts higher every
              move; its leash hangs into one column, and a tile cleared
              in that column pulls it down. The wind moves the column.
              Asks for one column.
     balance  the animal is on a plank on a log; the wind leans on it
              and a lean feeds itself, and a tile cleared on the high
              half of the board weighs it back. Asks for one side, and
              the side changes when the wind does.
     raft     the animal is on a raft drifting down a river to a fall;
              a tile cleared on the board's top two rows is a stroke of
              the paddle. Asks for the top.
     fuse     a fuse round the rim of the tray burns toward the crate of
              fireworks the animal sits on; a tile cleared next to the
              spark pushes it back. Asks for a point that keeps moving.

   Laid over an ordinary level (opts.peril, or ?peril=frost on the
   address for the trial, ?flood still meaning the water) rather than
   being a kind of level of its own, so there is no table to fit yet.
   The level is dealt PERIL.moves more moves than it had, so the peril
   and not the counter is its clock. */
/* Retuned for the clock and the rescue board on 12 Dec 2026, after
   Emre's first plays ("biraz zor olmuş"): with the goal switched off,
   the sim's bot, which never aims at the danger, is caught at a median
   of move 21-28 (about a minute at 2.5 s a move; raft 39, fuse 15
   before the last nudge) and reaches the 90,000 points at about 15. */
const PERIL = {
  moves: 30,
  /* THE CLOCK. Royal Match's rescue levels (King's Nightmare, watched
     12 Dec 2026) run on a minute of real time over a plain four-colour
     board with one bar to fill, and the minute is the whole of the
     tension. Ours keeps its seven dangers and runs them on time too:
     the danger takes a step every `beat` seconds the board is idle (a
     cascade stops the clock), the level opens with `grace` seconds
     before the first one, and the simulator, which has no clock, takes
     `simBeats` steps a move — about 3.5 s a move, a person's pace.
     At a step every 2.2 s, played on the real clock by a player who
     picks a good move (design/flood/playtest.js, 14 Dec), one who thought
     1.5-3 s a move won 14 rescues of 14, and one who thought 3-5 s, as
     anyone meeting a danger for the first time does, lost 12 of 14,
     the raft in 33 seconds. */
  beat: 3.0, grace: 4, simBeats: 1.1, hitCap: 6,
  /* At an even 3.2 s the quick player was never in danger (the raft
     peaked at 10%, the dark at 0) while the slow one, thinking 4.5-6 s a
     move, still lost 10 of 14. So the danger comes on briskly and slows
     as it nears the animal: a step takes beat * (1 + ease * k * k) at
     progress k, half as long again by the end. The last stretch is the
     longest, and that is where a rescue is won or lost. */
  ease: .75,
  /* and a quick player pushed the dark and the raft back faster than
     they came on (peaks of 0% and 10%): their give-back is cut, dark
     gain .045 -> .035, raft paddle .018 -> .013 */
  /* the board a rescue is played on: its own, small and plain, with a
     score to reach instead of the level's goals (rescueDef) */
  board: { w: 8, h: 8, types: 4, goal: 90000 },
  /* rows of water from the bottom; the animal is reached at floodMax,
     which leaves the top row dry to the last */
  flood: { start: 1.6, rise: .52, drain: .075, carry: 3.5, top: .45 },
  /* cells frozen at the start, cells frozen a move, the share of the
     board that freezes the animal, and the cells a carry-on melts */
  frost: { seed: 5, spread: 2.2, limit: .4, carry: 10 },
  /* the lamp's reach in cells from the middle of the board */
  dark: { start: 4.6, fade: .35, gain: .035, min: 1.4, carry: 2, full: 6.5 },
  /* rows the animal is lifted; max is the top of the lane */
  balloon: { start: .6, rise: .45, tug: .1, max: 5.5, carry: 2.6, drift: 3 },
  /* the lean, -1 to 1, lost at either end; push is the wind's every
     move, wobble how much a lean adds to itself, fix what a tile on the
     high side takes off, gust how often the wind may turn */
  balance: { push: .155, wobble: .1, fix: .03, gust: 4, carry: .35 },
  /* how far down the river, 0 to the fall at 1 */
  raft: { start: .1, current: .1, paddle: .013, carry: .45 },
  /* cells of fuse burnt a move, cells a tile beside the spark puts back,
     how near the spark counts as beside it, and a carry-on's worth */
  fuse: { burn: 1.45, douse: .6, near: 2, carry: 6 }
};
const FLOOD = PERIL.flood;
const PERIL_KINDS = ['flood', 'frost', 'dark', 'balloon', 'balance', 'raft', 'fuse'];
const PERIL_TEXT = {
  flood: { title: 'flood_title', sub: 'flood_sub', lost: 'flood_lost', tip: 'flood_tip', carry: 'flood_carry' },
  frost: { title: 'frost_title', sub: 'frost_sub', lost: 'frost_lost', tip: 'frost_tip', carry: 'frost_carry' },
  dark: { title: 'dark_title', sub: 'dark_sub', lost: 'dark_lost', tip: 'dark_tip', carry: 'dark_carry' },
  balloon: { title: 'balloon_title', sub: 'balloon_sub', lost: 'balloon_lost', tip: 'balloon_tip', carry: 'balloon_carry' },
  balance: { title: 'balance_title', sub: 'balance_sub', lost: 'balance_lost', tip: 'balance_tip', carry: 'balance_carry' },
  raft: { title: 'raft_title', sub: 'raft_sub', lost: 'raft_lost', tip: 'raft_tip', carry: 'raft_carry' },
  fuse: { title: 'fuse_title', sub: 'fuse_sub', lost: 'fuse_lost', tip: 'fuse_tip', carry: 'fuse_carry' }
};
let PERIL_TRIAL = (() => {
  if (typeof location === 'undefined') return null;
  const q = location.search + location.hash;
  const m = /[?&#]peril=(flood|frost|dark|balloon|balance|raft|fuse)\b/.exec(q);
  return m ? m[1] : /[?&#]flood\b/.test(q) ? 'flood' : null;
})();
function perilKind() { return (G.def && G.def.peril) || null; }
function perilOn() { return !!perilKind(); }
function floodOn() { return perilKind() === 'flood'; }
function perilText(part) { const k = perilKind(); return k ? PERIL_TEXT[k][part] : ''; }
function floodMax() { return G.B ? G.B.h - FLOOD.top : 9; }
/* the first row held, which canSwap reads. Held from two rows under
   the surface, not one: holding every row the water touched left a board
   two rows tall in the last third of the level, and the take of 12 Dec
   showed the shuffle toast four times in ten moves. The row just under
   the surface can still be played, and is where the water is let out. */
function floodSync() {
  if (!G.B) return;
  G.B.water = floodOn() ? clamp(Math.ceil(G.B.h - G.flood + 2), 0, G.B.h) : null;
}

/* ---- frost ---- */
function frostOk(x) {
  return !!(x && !x.hole && x.crate === 0 && x.mole === 0 && x.ice === 0 && !x.mouse &&
    x.tile && x.tile.type >= 0 && x.tile.sp === SP.NONE && !x.tile.dying && !x.tile.hungry);
}
function frostShare() {
  if (!G.B) return 0;
  let n = 0, all = 0;
  eachCell(G.B, x => { if (x.hole) return; all++; if (x.frost && x.ice > 0) n++; });
  return all ? n / all : 0;
}
function frostFreeze(x, r, c) {
  x.ice = 1; x.frost = 1;
  if (typeof document !== 'undefined') { ring(r, c, '#CFEFFF'); burst(r, c, '#E8F8FF', 5, .7); }
}
/* the cells the frost reaches next: free cells beside frozen ones, the
   ones with more frozen neighbours first so it grows in patches rather
   than lines; a corner when none is frozen, since it keeps coming */
function frostSpread(n) {
  const B = G.B;
  for (let i = 0; i < n; i++) {
    const cand = [];
    eachCell(B, (x, r, c) => {
      if (!frostOk(x)) return;
      let near = 0;
      [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].forEach(([a, b]) => { const y = B.cell[a] && B.cell[a][b]; if (y && y.frost && y.ice > 0) near++; });
      if (near) cand.push([x, r, c, near]);
    });
    if (!cand.length) {
      const corners = [[B.h - 1, 0], [B.h - 1, B.w - 1], [0, 0], [0, B.w - 1]].filter(([r, c]) => frostOk(B.cell[r][c]));
      if (!corners.length) return;
      const [r, c] = corners[Math.floor(Math.random() * corners.length)];
      frostFreeze(B.cell[r][c], r, c);
      continue;
    }
    let sum = 0; cand.forEach(e => { sum += e[3] * e[3]; });
    let pick = Math.random() * sum, e = cand[0];
    for (const x of cand) { pick -= x[3] * x[3]; if (pick <= 0) { e = x; break; } }
    frostFreeze(e[0], e[1], e[2]);
  }
}
function frostSeed() {
  const B = G.B;
  const corners = [[B.h - 1, 0], [B.h - 1, B.w - 1], [0, 0], [0, B.w - 1]];
  corners.forEach(([r, c]) => { if (frostOk(B.cell[r][c])) frostFreeze(B.cell[r][c], r, c); });
  frostSpread(Math.max(0, PERIL.frost.seed - 4));
}
function frostMelt(n) {
  const all = [];
  eachCell(G.B, (x, r, c) => { if (x.frost && x.ice > 0) all.push([x, r, c]); });
  shuffleArr(all);
  all.slice(0, n).forEach(([x, r, c]) => { x.ice = 0; x.frost = 0; if (typeof document !== 'undefined') burst(r, c, '#E8F8FF', 5, .8); });
}

/* ---- the peril, whichever it is ---- */
function perilStart(res) {
  G.pFace = null;
  const kind = perilKind();
  const v = res && res.perilV != null ? res.perilV : null;
  G.perilLost = false; G.perilWon = 0; G.perilAt = 0; G.perilKick = 0; G.perilMoves = 0;
  G.beatT = -PERIL.grace; G.beatAcc = 0; G.perilClock = false; G.perilSecs = -1; G.hitLeft = PERIL.hitCap;
  G.flood = kind === 'flood' ? (v != null ? v : FLOOD.start) : 0;
  G.floodShow = G.flood;
  G.light = kind === 'dark' ? (v != null ? v : PERIL.dark.start) : 0;
  G.lightShow = G.light;
  G.lift = kind === 'balloon' ? (v != null ? v : PERIL.balloon.start) : 0;
  G.liftShow = G.lift;
  G.ropeC = G.B ? (res && res.ropeC != null ? res.ropeC : Math.floor(G.B.w / 2)) : 0;
  G.ropeShow = G.ropeC;
  G.tilt = kind === 'balance' ? (v != null ? v : 0) : 0; G.tiltShow = G.tilt;
  G.wind = res && res.wind ? res.wind : (Math.random() < .5 ? -1 : 1);
  G.drift = kind === 'raft' ? (v != null ? v : PERIL.raft.start) : 0; G.driftShow = G.drift;
  G.fusePath = kind === 'fuse' && G.B ? fusePath(G.B) : null;
  G.spark = kind === 'fuse' ? (v != null ? v : 0) : 0; G.sparkShow = G.spark; G.fuseBoom = 0;
  G.snow = []; G.floodBubbles = []; G.motes = []; G.frostAcc = 0; G.gusts = []; G.spray = []; G.pfx = [];
  if (kind === 'frost' && G.B) {
    if (res && res.frost) res.frost.forEach(([r, c]) => { const x = G.B.cell[r] && G.B.cell[r][c]; if (x && x.ice > 0) x.frost = 1; });
    else frostSeed();
  }
  floodSync();
}
function perilSave() {
  const kind = perilKind();
  if (!kind) return {};
  const v = { flood: G.flood, dark: G.light, balloon: G.lift, balance: G.tilt, raft: G.drift, fuse: G.spark }[kind];
  const o = { peril: kind, perilV: v == null ? null : v, ropeC: G.ropeC, wind: G.wind };
  if (kind === 'frost') { o.frost = []; eachCell(G.B, (x, r, c) => { if (x.frost && x.ice > 0) o.frost.push([r, c]); }); }
  return o;
}
/* how far it has come, nought at the start to one where it is lost */
function perilProgress() {
  switch (perilKind()) {
    case 'flood': return clamp(G.flood / floodMax(), 0, 1);
    case 'frost': return clamp(frostShare() / PERIL.frost.limit, 0, 1);
    case 'dark': return clamp((PERIL.dark.start - G.light) / (PERIL.dark.start - PERIL.dark.min), 0, 1);
    case 'balloon': return clamp(G.lift / PERIL.balloon.max, 0, 1);
    case 'balance': return clamp(Math.abs(G.tilt), 0, 1);
    case 'raft': return clamp(G.drift, 0, 1);
    case 'fuse': return clamp(G.spark / fuseEnd(), 0, 1);
  }
  return 0;
}
/* how near the animal it is: nought until the last stretch, then up to one */
function perilDanger() {
  switch (perilKind()) {
    case 'flood': return clamp((G.flood - (floodMax() - 3)) / 3, 0, 1);
    case 'frost': return clamp((frostShare() / PERIL.frost.limit - .45) / .55, 0, 1);
    case 'dark': return clamp((3.2 - G.light) / (3.2 - PERIL.dark.min), 0, 1);
    case 'balloon': return clamp((G.lift - (PERIL.balloon.max - 2.6)) / 2.6, 0, 1);
    case 'balance': return clamp((Math.abs(G.tilt) - .45) / .55, 0, 1);
    case 'raft': return clamp((G.drift - .55) / .45, 0, 1);
    case 'fuse': return clamp((G.spark - (fuseEnd() - 7)) / 7, 0, 1);
  }
  return 0;
}
function perilReached() {
  switch (perilKind()) {
    case 'flood': return G.flood >= floodMax();
    case 'frost': return frostShare() >= PERIL.frost.limit;
    case 'dark': return G.light <= PERIL.dark.min;
    case 'balloon': return G.lift >= PERIL.balloon.max;
    case 'balance': return Math.abs(G.tilt) >= 1;
    case 'raft': return G.drift >= 1;
    case 'fuse': return G.spark >= fuseEnd();
  }
  return false;
}
/* a tile cleared (hitCell): what it does to the peril */
function perilHit(B, r, c) {
  /* A move pushes the danger back at most `hitCap` tiles' worth. On the
     four-colour rescue board one swap can cascade through twenty tiles,
     and uncapped it was the cascades rather than where the player
     matched that decided the level: the same bot lost one flood at move
     21 and survived the next past 99 (12 Dec 2026). */
  if (!(G.hitLeft > 0)) return;
  const was = G.hitLeft;
  G.hitLeft--;
  if (!perilHitKind(B, r, c)) G.hitLeft = was;
}
function perilHitKind(B, r, c) {
  switch (perilKind()) {
    case 'flood':
      /* a tile cleared under the water or on the row above it lets some out */
      if (B.water != null && r >= B.h - G.flood - 1.5) {
        G.flood = Math.max(0, G.flood - FLOOD.drain);
        G.perilKick = Math.min(1, G.perilKick + .12);
        if (typeof document !== 'undefined') burst(r, c, '#8FD3F2', 5, .8);
        return true;
      }
      break;
    case 'dark':
      G.light = Math.min(PERIL.dark.full, G.light + PERIL.dark.gain);
      G.perilKick = Math.min(1, G.perilKick + .06);
      return true;
    case 'balloon':
      if (c === G.ropeC) {
        G.lift = Math.max(0, G.lift - PERIL.balloon.tug);
        G.perilKick = Math.min(1, G.perilKick + .2);
        if (typeof document !== 'undefined') burst(r, c, '#FF9DBB', 5, .8);
        return true;
      }
      break;
    case 'balance':
      if (balanceHigh(c)) {
        const sg = Math.sign(G.tilt);
        G.tilt -= sg * PERIL.balance.fix;
        if (Math.sign(G.tilt) !== sg) G.tilt = sg * -.02;
        G.perilKick = Math.min(1, G.perilKick + .1);
        if (typeof document !== 'undefined') burst(r, c, '#FFD65A', 4, .7);
        return true;
      }
      break;
    case 'raft':
      if (r <= 1) {
        G.drift = Math.max(-.05, G.drift - PERIL.raft.paddle * (r === 0 ? 1.5 : 1));
        G.perilKick = Math.min(1, G.perilKick + .1);
        if (typeof document !== 'undefined') burst(r, c, '#9EE3FF', 4, .7);
        return true;
      }
      break;
    case 'fuse': {
      const i = fuseIndex(r, c);
      if (i >= 0 && Math.abs(i - G.spark) <= PERIL.fuse.near) {
        G.spark = Math.max(0, G.spark - PERIL.fuse.douse);
        G.perilKick = Math.min(1, G.perilKick + .2);
        if (typeof document !== 'undefined') burst(r, c, '#BFE6FF', 6, .9);
        return true;
      }
      break;
    }
  }
  return false;
}
/* after every move, before checkEnd: it comes on */
/* After a move. On a phone the clock moves the danger (perilTick) and a
   move does nothing to it; the simulator has no clock and takes its
   steps here. */
async function workPeril() {
  const _ep = levelEpoch();
  if (!perilKind() || G.over || !G.B || G.perilClock) return;
  G.beatAcc += PERIL.simBeats / perilBeatLen() * PERIL.beat;
  let stepped = false;
  while (G.beatAcc >= 1 && !perilReached()) { G.beatAcc -= 1; perilStep(); stepped = true; }
  if (!stepped) return;
  await wait(reduceMotion() ? 30 : pace(260));
  if (stale(_ep)) return;
  /* resolveBoard looked for a dead board before the peril moved, and a
     row going under or a cell freezing can take the last move with it */
  if (!perilReached() && !hasMove(G.B)) {
    toast(T('g_shuffle'), 'shuffle');
    await doShuffleQuiet();
  }
}
/* Between moves, on the clock: a step every PERIL.beat seconds while the
   board is still and nothing is open over it. */
function perilTick(dt) {
  if (!perilOn() || G.over || !G.B || G.perilWon) return;
  if (G.busy || (typeof document !== 'undefined' && (document.hidden || modalUp()))) return;
  G.perilClock = true;
  G.beatT += Math.min(dt, .25);
  const len = perilBeatLen();
  if (G.beatT >= len) {
    G.beatT -= len;
    perilStep();
    if (perilReached()) { checkEnd(); return; }
    if (!hasMove(G.B)) {
      G.busy = true;
      const _ep = levelEpoch();
      toast(T('g_shuffle'), 'shuffle');
      doShuffleQuiet().then(() => { if (!stale(_ep)) G.busy = false; });
    }
  }
  perilClockHud();
}
/* seconds to the next step: longer the nearer the animal */
function perilBeatLen() {
  const k = perilProgress();
  /* The first rescue of all (level 9) on a slower clock: it is met in
     the first sitting by somebody who has never seen one, and a slow
     thinker lost five in fourteen at the ordinary beat (14 Dec). The
     danger should be felt there, not paid for. */
  const first = G.n === PERIL_FIRST && !(SAVE.stars && SAVE.stars[G.n]) ? 1.4 : 1;
  return PERIL.beat * first * (1 + PERIL.ease * k * k);
}
function modalUp() {
  const m = document.getElementById('modals');
  return !!(m && m.children.length) || !!document.querySelector('.coach, .tutorial');
}
/* The moves box is a dial on a rescue: how far the danger has come,
   filling from green to red. Not seconds: the seconds left "if nothing
   is done" read 0:21 on a frost that the bot survived to move 26, since
   every match beside the ice gives some back — a countdown that keeps
   jumping up is not a clock anyone can read. The dial jumps back too,
   and says so in green. */
function perilClockHud() {
  if (typeof document === 'undefined') return;
  const p = Math.round(perilProgress() * 100) / 100;
  if (p === G.perilSecs) return;
  const back = G.perilSecs >= 0 && p < G.perilSecs - .015;
  G.perilSecs = p;
  const n = $('#movesN'), box = $('#movesBox');
  if (!n || !box) return;
  const col = p > .75 ? 'var(--rose)' : p > .45 ? 'var(--accent)' : 'var(--sage)';
  n.innerHTML = '<svg class="dial" viewBox="0 0 36 36" aria-hidden="true">' +
    '<circle cx="18" cy="18" r="14" fill="none" stroke="var(--line-soft)" stroke-width="6"/>' +
    '<circle cx="18" cy="18" r="14" fill="none" stroke="' + col + '" stroke-width="6" stroke-linecap="round" ' +
    'stroke-dasharray="' + (Math.max(.001, p) * 87.96).toFixed(1) + ' 87.96" transform="rotate(-90 18 18)"/></svg>';
  box.classList.toggle('low', p > .8);
  if (back) { box.classList.remove('gain'); void box.offsetWidth; box.classList.add('gain'); setTimeout(() => box.classList.remove('gain'), 600); }
}
/* one step of the danger */
function perilStep() {
  const kind = perilKind();
  if (!kind || G.over || !G.B) return;
  G.perilMoves++;
  if (kind === 'flood') {
    G.flood = Math.min(floodMax() + .01, G.flood + FLOOD.rise);
    floodSync();
    SFX.gurgle(perilDanger());
  } else if (kind === 'frost') {
    /* the spread may be a fraction: the rest is carried to the next move */
    G.frostAcc = (G.frostAcc || 0) + PERIL.frost.spread;
    const n = Math.floor(G.frostAcc);
    G.frostAcc -= n;
    frostSpread(n);
    SFX.ice(0);
  } else if (kind === 'dark') {
    G.light = Math.max(0, G.light - PERIL.dark.fade);
    SFX.creak(0);
  } else if (kind === 'balloon') {
    const P = PERIL.balloon;
    G.lift = Math.min(P.max + .01, G.lift + P.rise);
    /* the wind takes the leash a column over every few moves, never off
       the board and never onto a column that is all holes at the top */
    if (G.perilMoves % P.drift === 0) {
      const opts = [G.ropeC - 1, G.ropeC + 1].filter(c => c >= 0 && c < G.B.w && G.B.cell.some(row => !row[c].hole));
      if (opts.length) G.ropeC = opts[Math.floor(Math.random() * opts.length)];
    }
    SFX.whoosh(0);
  } else if (kind === 'balance') {
    const P = PERIL.balance;
    /* the wind may turn every few moves, a little better than evens:
       the side that helps changes with it, which is the reading the
       level asks for */
    if (G.perilMoves % P.gust === 0 && Math.random() < .55) G.wind = -G.wind;
    G.tilt = clamp(G.tilt + G.wind * P.push + G.tilt * P.wobble, -1.01, 1.01);
    SFX.creak(0);
  } else if (kind === 'raft') {
    const P = PERIL.raft;
    /* it ran faster the further down it got, 1.4 times at the fall, and
       a slow player was over it in 33 seconds; now only a little */
    G.drift = Math.min(1.01, G.drift + P.current * (1 + Math.max(0, G.drift) * .15));
    SFX.gurgle(.25);
  } else if (kind === 'fuse') {
    G.spark = Math.min(fuseEnd() + .01, G.spark + PERIL.fuse.burn);
    SFX.fizz(perilDanger());
  }
  const k = perilDanger();
  G.perilKick = Math.min(1, G.perilKick + .35);
  if (k > .3) SFX.tension(k);
  if (k > .6) buzz(HAP.no);
}
/* A rescue is played on a board of its own (PERIL.board): plain, four
   colours, one score to reach. With the level's own goals on top the
   danger was a second level at once — level 30's 20 brambles and 10,000
   points under a flood was won 4 times in 8 by the bot (12 Dec 2026). */
function rescueDef(def, kind) {
  const R = PERIL.board;
  return Object.assign({}, def, {
    w: R.w, h: R.h, types: R.types, map: null, deal: null, bones: null, toy: null, hungry: null,
    goals: [[GK.SCORE, 0, R.goal]], base: R.goal, moves: 999, peril: kind, rescue: true
  });
}
/* the level won: it goes away */
function perilWin() {
  const kind = perilKind();
  if (!kind) return;
  G.perilWon = performance.now();
  if (kind === 'flood') { G.flood = 0; floodSync(); }
  if (kind === 'frost') eachCell(G.B, (x, r, c) => { if (x.frost && x.ice > 0) { x.ice = 0; x.frost = 0; burst(r, c, '#E8F8FF', 4, .7); } });
  if (kind === 'dark') G.light = PERIL.dark.full;
  if (kind === 'balloon') G.lift = 0;
  if (kind === 'balance') G.tilt = 0;
  if (kind === 'raft') G.drift = -.08;
}
/* a carry-on after the peril won pushes it well back, and keeps the
   moves the level still had */
function perilCarry() {
  if (!G.perilLost) return;
  const kind = perilKind();
  G.perilLost = false; G.perilAt = 0;
  G.moves = Math.max(G.moves, G.perilMovesLeft || 0);
  if (kind === 'flood') { G.flood = Math.max(FLOOD.start, G.flood - FLOOD.carry); floodSync(); SFX.splash(); }
  if (kind === 'frost') { frostMelt(PERIL.frost.carry); SFX.ice(0); }
  if (kind === 'dark') { G.light = Math.max(PERIL.dark.start, G.light + PERIL.dark.carry); SFX.chargeReady(); }
  if (kind === 'balloon') { G.lift = Math.max(0, G.lift - PERIL.balloon.carry); SFX.whoosh(0); }
  if (kind === 'balance') { G.tilt *= PERIL.balance.carry; G.wind = -Math.sign(G.tilt || 1); SFX.creak(0); }
  if (kind === 'raft') { G.drift = Math.max(0, G.drift - PERIL.raft.carry); SFX.splash(); }
  if (kind === 'fuse') { G.spark = Math.max(0, G.spark - PERIL.fuse.carry); G.fuseBoom = 0; G.pfx = []; SFX.splash(); }
}
/* the moment it is lost, before the card */
function perilLoseSound() {
  const kind = perilKind();
  if (kind === 'flood') SFX.splash();
  else if (kind === 'frost') SFX.ice(0);
  else if (kind === 'balloon' || kind === 'balance') SFX.whoosh(0);
  else if (kind === 'raft') SFX.splash();
  else if (kind === 'fuse') { SFX.rocket(0); SFX.bomb(0); }
  else SFX.creak(0);
}
function perilSplash() {
  if (typeof document === 'undefined') return;
  const wrap = $('#boardWrap');
  const pet = activePet();
  if (!wrap || !pet) return;
  const old = $('.hardSplash', wrap);
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'hardSplash peril ' + perilKind();
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<b>' + T(perilText('title'), { name: pet.name }) + '</b><small>' + T(perilText('sub')) + '</small>';
  wrap.appendChild(el);
  say(T(perilText('title'), { name: pet.name }) + '. ' + T(perilText('sub')));
  if (floodOn()) SFX.gurgle(.4); else SFX.tension(.4);
  setTimeout(() => el.remove(), reduceMotion() ? 1800 : 2600);
}
/* The canvas a peril is drawn on spans the whole of the board's band,
   lane and all, so it can come up past the tray to the animal; it lies
   over the board, which is what makes a held row look held. */
function perilLayout(wrap, cv) {
  const fc = $('#peril');
  if (!fc) return;
  if (!perilOn()) { fc.style.display = 'none'; G.perilCtx = null; return; }
  fc.style.display = 'block';
  G.perilW = wrap.clientWidth; G.perilH = wrap.clientHeight;
  G.perilCtx = fitCanvas(fc, G.perilW, G.perilH);
  const a = cv.getBoundingClientRect(), b = wrap.getBoundingClientRect();
  G.perilBX = a.left - b.left; G.perilBY = a.top - b.top;
  G.floodBubbles = []; G.snow = []; G.motes = [];
}

/* ---- drawing ---- */
function drawPeril(dt) {
  const c = G.perilCtx;
  if (!c || !perilOn() || !G.B) return;
  const kind = perilKind();
  const cell = G.cell;
  const top = G.perilBY + G.oy;
  /* never taller than the band above the board (cell * 1.3 was a floor,
     and on a short wide screen it was taller than the band); on the
     balloons a third smaller, so there is sky for it to be lifted into */
  const share = perilKind() === 'balloon' ? .64 : .9;
  const petH = Math.min(clamp((top - 6) * share, cell * 1.3, cell * 3.2), (top - 6) * share);
  const P = {
    c, kind, dt, cell, B: G.B, W: G.perilW, H: G.perilH, t: performance.now() / 1000, calm: reduceMotion(),
    top, bx: G.perilBX + G.ox, k: perilDanger(), lost: G.perilLost,
    won: G.perilWon ? (performance.now() - G.perilWon) / 1000 : -1,
    petH, s: petH / 1.78, x: G.perilBX + G.ox + G.boardW / 2, feet: top - 4, tint: null, shadow: true, sweat: true
  };
  G.perilKick = Math.max(0, (G.perilKick || 0) - dt * 1.3);
  c.clearRect(0, 0, P.W, P.H);
  if (kind === 'dark') drawDark(P);
  if (kind === 'frost') frostTint(P);
  /* the leash goes behind the animal, so it is seen to hang from it */
  if (kind === 'balloon') { balloonPlace(P); drawBalloons(P); drawLeash(P); }
  if (kind === 'balance') balancePlace(P);
  if (kind === 'raft') raftPlace(P);
  if (kind === 'fuse') fusePlace(P);
  drawPerilPet(P);
  if (kind === 'flood') drawFloodWater(P);
  if (kind === 'frost') drawFrost(P);
  if (kind === 'balance') drawWind(P);
  if (kind === 'raft') drawFallSpray(P);
  if (kind === 'fuse') drawSpark(P);
  if (kind !== 'dark') drawPerilAlarm(P);
  else perilBeat(P);
}
/* What the animal's face and body are doing this frame.

   It had one face for each stretch of the danger — calm under a third,
   scared over it — and so it stood through a whole rescue showing one
   picture, whatever the player did. Now it answers them:

     the danger steps forward      a start: scared face, a jump, a squash
     a match pushes it back        relief: the laugh and a little hop
     a cascade of three or more    the laugh, bouncing
     the dial a third of the way   glances at it, scared for half a second
                                   every three, the head turned its way
     past six tenths               scared, breathing fast
     won / lost                    the laugh with blinks / scared

   and it blinks on a clock of its own, a tenth of a second at a time
   and now and then twice. Every change of face is faded (faceLayers), so
   these read as one face moving rather than slides. */
function perilFace(P) {
  const { t, won, lost, s, dt } = P;
  /* read off the dial, not the danger: the danger (perilDanger) is the
     last stretch only, and on it the animal stayed calm while the dial
     the player watches went from green to amber — filmed, the face did
     not change for the first ten seconds of a flood */
  const k = Math.max(P.k, perilProgress());
  const R = G.pFace || (G.pFace = { k: k, react: '', rt: 9, blinkT: 1.5, blinkOn: 0, chain: 0, glance: 2.5, band: .25 });
  /* reactions, from what changed since the last frame. A start is for
     each new stretch it comes (a seventh of the dial), not every step,
     which at one a beat was a twitch */
  if (won < 0 && !lost) {
    if (k < R.k - .006 && !(R.react === 'relief' && R.rt < .5)) { R.react = 'relief'; R.rt = 0; R.band = Math.max(.25, k + .05); }
    else if (k > R.band + .14) { R.react = 'gasp'; R.rt = 0; R.band = k; }
    if ((G.chain || 0) >= 3 && G.chain > R.chain && R.react !== 'gasp') { R.react = 'cheer'; R.rt = 0; }
  }
  R.k = k; R.chain = G.chain || 0;
  R.rt += dt;
  /* a blink of its own: a tenth of a second, one time in four a double */
  R.blinkT -= dt;
  if (R.blinkT <= 0) { R.blinkOn = .11; R.blinkT = Math.random() < .25 ? .22 : 1.6 + Math.random() * 2.8; }
  R.blinkOn = Math.max(0, R.blinkOn - dt);
  const blink = R.blinkOn > 0;
  const out = { face: 'idle', dx: 0, dy: 0, sq: 0, tilt: Math.sin(t * .8) * .018 };
  const hop = (u, h) => Math.max(0, Math.sin(Math.min(1, u) * Math.PI)) * s * h;
  if (won >= 0) {
    out.face = blink && won > .6 ? 'blink' : 'cheer';
    out.dy = Math.abs(Math.sin(won * 7)) * s * .34 * Math.max(0, 1 - won / 2.4);
    out.sq = -Math.cos(won * 14) * .04 * Math.max(0, 1 - won / 2.4);
    out.tilt = Math.sin(won * 5) * .03;
    return out;
  }
  if (lost) {
    out.face = P.kind === 'flood' || P.kind === 'dark' ? 'blink' : 'scared';
    return out;
  }
  if (R.react === 'gasp' && R.rt < .5) {
    const u = R.rt / .5;
    out.face = 'scared';
    out.dy = hop(u * 1.6, .16);
    out.sq = u < .15 ? .08 * (u / .15) : .08 * Math.max(0, 1 - (u - .15) / .5) * -1;
    out.tilt = -.025 * (1 - u);
    return out;
  }
  if ((R.react === 'relief' && R.rt < .85) || (R.react === 'cheer' && R.rt < 1.1)) {
    const span = R.react === 'relief' ? .85 : 1.1, u = R.rt / span;
    out.face = 'cheer';
    /* crouch, then up: the squash leads the hop by a few frames */
    out.sq = u < .12 ? .06 * (u / .12) : -.04 * Math.sin(Math.min(1, (u - .12) / .5) * Math.PI);
    out.dy = R.react === 'cheer' ? Math.abs(Math.sin(R.rt * 9)) * s * .14 * (1 - u) : hop((u - .1) / .55, .12);
    out.tilt = Math.sin(R.rt * 5) * .03 * (1 - u);
    return out;
  }
  if (k > .6) { out.face = blink ? 'blink' : 'scared'; return out; }
  if (k > .3) {
    /* glances at it: half a second scared, every three or so */
    R.glance -= dt;
    if (R.glance < -.55) R.glance = 2.2 + Math.random() * 1.6;
    const look = R.glance < 0;
    out.face = look ? 'scared' : blink ? 'blink' : 'idle';
    out.tilt += look ? .045 : 0;
    return out;
  }
  out.face = blink ? 'blink' : 'idle';
  return out;
}
/* the animal, on the rim of the tray, as tall as the lane above the
   board allows; it trembles as the danger nears, sweats, and calls out */
function drawPerilPet(P) {
  const pet = activePet();
  if (!pet) return;
  const { c, s, t, k, won, lost, calm } = P;
  const F = perilFace(P);
  let dx = F.dx, dy = F.dy, tilt = F.tilt;
  const shake = P.kind === 'frost' ? 1.8 : 1;
  if (won < 0 && !lost && !calm) {
    /* A shiver, not a rattle. At 31 and 43 a second the head was shaken
       about like a toy (Emre: "kafalar dandik sallanmasın"); slower and a
       quarter as far it reads as an animal that is cold or frightened,
       and only once the danger is properly near. */
    const sh = Math.max(0, k - .35) / .65;
    dx += Math.sin(t * 17) * sh * s * .012 * shake;
    tilt += Math.sin(t * 13) * sh * .012 * shake;
  }
  const o = { mouth: F.face === 'cheer' ? 'open' : 'smile', blink: F.face === 'blink' ? 1 : 0, mood: F.face === 'scared' ? 'scared' : '',
    headTilt: tilt, breath: Math.sin(t * (2.4 + k * 3)) * .5 + .5, shadow: P.shadow };
  P.sq = F.sq;
  const spec = specOfPet(pet);
  const ox = P.x + dx, oy = P.feet - .96 * s - dy;
  /* turned about its paws, when it stands on something that tips */
  const turn = (ctx, fn) => { ctx.save(); ctx.translate(ox, P.feet - dy); if (P.rot) ctx.rotate(P.rot); if (P.sq) ctx.scale(1 + P.sq, 1 - P.sq); ctx.translate(-ox, -(P.feet - dy)); fn(); ctx.restore(); };
  if (!P.tint) {
    turn(c, () => { c.save(); c.translate(ox, oy); drawBody(c, spec, s, o); c.restore(); });
  } else {
    /* tinted on a canvas of its own, so the tint lands on the animal only */
    const dpr = pixelRatio();
    const w = Math.ceil(s * 2.6), h = Math.ceil(s * 2.6), ay = h * .45;
    const cv = G.perilPetCv || (G.perilPetCv = document.createElement('canvas'));
    if (cv.width !== Math.ceil(w * dpr) || cv.height !== Math.ceil(h * dpr)) { cv.width = Math.ceil(w * dpr); cv.height = Math.ceil(h * dpr); }
    const g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.save(); g.translate(w / 2, ay); drawBody(g, spec, s, o); g.restore();
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = P.tint; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    turn(c, () => c.drawImage(cv, ox - w / 2, oy - ay, w, h));
  }
  const headY = P.feet - dy - P.petH * .74;
  P.headY = headY;
  /* sweat flung off either side once it is near, and a call for help
     over its head when it is nearer still */
  if (P.sweat && k > .2 && won < 0 && !lost) {
    for (let i = 0; i < 2; i++) {
      const ph = (t * 1.5 + i * .5) % 1, side = i ? 1 : -1, r = s * .07;
      c.save();
      c.globalAlpha = (1 - ph) * Math.min(1, (k - .2) * 3);
      c.translate(ox + side * (s * .5 + ph * s * .25), headY - s * .2 + ph * s * .3);
      c.beginPath();
      c.moveTo(0, -r * 1.7);
      c.quadraticCurveTo(r * 1.1, 0, 0, r);
      c.quadraticCurveTo(-r * 1.1, 0, 0, -r * 1.7);
      c.fillStyle = '#A8DDF7'; c.fill();
      c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
      c.restore();
    }
  }
  if (k > .45 && won < 0 && !lost) {
    const br = s * .2 * (1 + Math.sin(t * 10) * .07);
    const qx = ox + s * .62, qy = headY - s * .52;
    c.save();
    c.beginPath(); c.arc(qx, qy, br, 0, Math.PI * 2);
    c.fillStyle = '#FFFFFF'; c.fill();
    c.lineWidth = Math.max(1.5, s * .03); c.strokeStyle = 'rgba(58,36,22,.7)'; c.stroke();
    c.fillStyle = PAL.rose;
    c.font = '900 ' + Math.round(br * 1.5) + 'px Grandstander, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('!', qx, qy + br * .06);
    c.restore();
  }
  P.px = ox;
}
/* the edges of the screen go red with a heartbeat as it closes in */
function drawPerilAlarm(P) {
  const { c, k, won, W, H, t } = P;
  if (k <= .2 || won >= 0) return;
  const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * (.9 + k * .6))), 8);
  const a = (.22 + .34 * beat) * k;
  const vg = c.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .32, W / 2, H * .5, Math.max(W, H) * .78);
  vg.addColorStop(0, 'rgba(220,40,60,0)');
  vg.addColorStop(1, 'rgba(220,40,60,' + a.toFixed(3) + ')');
  c.fillStyle = vg;
  c.fillRect(0, 0, W, H);
  perilBeat(P);
}
function perilBeat(P) {
  if (P.k > .5 && P.won < 0 && !G.over) {
    G.perilBeat = (G.perilBeat || 0) - P.dt;
    if (G.perilBeat <= 0) { SFX.tension(P.k); G.perilBeat = 1.2 - P.k * .45; }
  }
}

/* -- the water -- */
/* not drawWater: 26-scene.js has one for the canal, and with two the
   later won, so every board on the canal stretch threw drawing its scene */
function drawFloodWater(P) {
  const { c, W, H, B, cell, t, calm, k, won, top, bx, dt } = P;
  /* where the water is drawn: it eases toward the level, goes over the
     animal's head when the level is lost, and away when it is won */
  let target = G.flood;
  if (G.perilLost && G.perilAt) target = B.h + P.petH / cell + .7;
  if (won >= 0) target = -1.5;
  G.floodShow += (target - G.floodShow) * Math.min(1, dt * (won >= 0 ? 2.2 : G.perilLost ? 1.4 : 3));
  const sy = top + (B.h - G.floodShow) * cell;
  const amp = (calm ? 1 : 2.2 + k * 2.4) + G.perilKick * (calm ? 2 : 6);
  const wave = x => Math.sin(x * .028 + t * 2.1) * amp + Math.sin(x * .071 - t * 1.4) * amp * .45;

  /* the rows that are held lie darker, so the eye can tell them from the
     row the water has only just reached */
  if (B.water != null && B.water < B.h && won < 0) {
    const hy = Math.max(sy, top + B.water * cell);
    c.fillStyle = 'rgba(12,40,92,.20)';
    c.fillRect(bx, hy, G.boardW, top + B.h * cell - hy);
  }
  /* the dry row above the water, faintly lit: a tile cleared there lets water out too */
  if (B.water != null && won < 0 && !G.perilLost && sy > top) {
    const ry = Math.max(top, sy - cell);
    const g = c.createLinearGradient(0, ry, 0, Math.max(ry + 1, sy));
    g.addColorStop(0, 'rgba(190,235,255,0)');
    g.addColorStop(1, 'rgba(190,235,255,' + (.16 + Math.sin(t * 3) * .05) + ')');
    c.fillStyle = g;
    c.fillRect(bx, ry, G.boardW, Math.max(0, sy - ry));
  }
  if (sy >= H + 12) return;
  c.save();
  c.beginPath();
  c.moveTo(-4, H + 4);
  for (let x = -4; x <= W + 12; x += 8) c.lineTo(x, sy + wave(x));
  c.lineTo(W + 12, H + 4);
  c.closePath();
  const g = c.createLinearGradient(0, sy - 6, 0, Math.max(sy + 60, H));
  g.addColorStop(0, 'rgba(160,220,248,.50)');
  g.addColorStop(.10, 'rgba(95,178,232,.38)');
  g.addColorStop(1, 'rgba(28,92,178,.56)');
  c.fillStyle = g;
  c.fill();
  c.clip();
  /* light moving on the water */
  if (!calm) {
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(205,240,255,.11)';
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const yy = sy + 16 + i * cell * .72 + Math.sin(t * .9 + i) * 6;
      if (yy > H + 10) break;
      c.beginPath();
      for (let x = -10; x <= W + 14; x += 14) {
        const y = yy + Math.sin(x * .05 + t * 1.6 + i * 1.3) * 5 + Math.sin(x * .013 - t * .7 + i) * 7;
        if (x === -10) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
  }
  /* bubbles, more of them as it gets near */
  const bub = G.floodBubbles || (G.floodBubbles = []);
  if (!calm && Math.random() < dt * (7 + k * 14)) {
    bub.push({ x: Math.random() * W, y: H + 6, r: 1.4 + Math.random() * 3.2, v: 26 + Math.random() * 40, ph: Math.random() * 6 });
  }
  if (G.perilLost && G.perilAt && Math.random() < dt * 30) {
    bub.push({ x: P.x + (Math.random() - .5) * P.s, y: P.headY, r: 2 + Math.random() * 4, v: 50 + Math.random() * 40, ph: 0 });
  }
  for (let i = bub.length - 1; i >= 0; i--) {
    const b = bub[i];
    b.y -= b.v * dt;
    const bxw = b.x + Math.sin(t * 3 + b.ph) * 3;
    if (b.y < sy + wave(bxw) + 2) { bub.splice(i, 1); continue; }
    c.beginPath(); c.arc(bxw, b.y, b.r, 0, Math.PI * 2);
    c.lineWidth = 1; c.strokeStyle = 'rgba(255,255,255,.55)'; c.stroke();
    c.beginPath(); c.arc(bxw - b.r * .35, b.y - b.r * .35, b.r * .3, 0, Math.PI * 2);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.fill();
  }
  c.restore();
  /* the surface itself */
  c.save();
  c.beginPath();
  for (let x = -4; x <= W + 12; x += 8) { const y = sy + wave(x); if (x === -4) c.moveTo(x, y); else c.lineTo(x, y); }
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 7; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2.2; c.stroke();
  /* flecks of foam riding it */
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 14; i++) {
    const fx = ((i * 97.3 + t * (14 + (i % 3) * 7)) % (W + 40)) - 20;
    c.beginPath(); c.arc(fx, sy + wave(fx) - .5, 1.2 + (i % 3) * .6, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

/* -- the frost -- */
function frostTint(P) {
  /* the animal goes pale blue as the board freezes, solid when lost */
  const share = P.won >= 0 ? 0 : clamp(frostShare() / PERIL.frost.limit, 0, 1);
  G.frostShow = (G.frostShow || 0) + ((P.lost ? 1 : share) - (G.frostShow || 0)) * Math.min(1, P.dt * 3);
  const a = .06 + G.frostShow * .42;
  if (G.frostShow > .03) P.tint = 'rgba(176,222,255,' + a.toFixed(3) + ')';
  P.sweat = false;
}
function drawFrost(P) {
  const { c, W, H, t, calm, dt, won, lost, bx, top, cell, B } = P;
  const f = G.frostShow || 0;
  /* rime on the inside of the tray, thicker as more of it freezes */
  if (won < 0) {
    const bw = G.boardW, bh = B.h * cell, d = cell * (.5 + f * 1.1);
    const edge = (x0, y0, x1, y1, gx0, gy0, gx1, gy1) => {
      const g = c.createLinearGradient(gx0, gy0, gx1, gy1);
      g.addColorStop(0, 'rgba(232,248,255,' + (.25 + f * .45).toFixed(3) + ')');
      g.addColorStop(1, 'rgba(232,248,255,0)');
      c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    };
    edge(bx, top, bx + d, top + bh, bx, 0, bx + d, 0);
    edge(bx + bw - d, top, bx + bw, top + bh, bx + bw, 0, bx + bw - d, 0);
    edge(bx, top + bh - d, bx + bw, top + bh, 0, top + bh, 0, top + bh - d);
    edge(bx, top, bx + bw, top + d * .7, 0, top, 0, top + d * .7);
    /* a glint on every frozen cell, so the frost reads as frost and not
       as the level's own ice */
    c.save();
    c.globalCompositeOperation = 'lighter';
    eachCell(B, (x, r, cc) => {
      if (!(x.frost && x.ice > 0)) return;
      const cx = bx + (cc + .5) * cell, cy = top + (r + .5) * cell;
      const tw = .5 + .5 * Math.sin(t * 2.3 + r * 1.7 + cc * 2.9);
      c.strokeStyle = 'rgba(255,255,255,' + (.25 + tw * .45).toFixed(3) + ')';
      c.lineWidth = 1.4;
      const L = cell * (.12 + tw * .08), ax = cx + cell * .24, ay = cy - cell * .24;
      c.beginPath(); c.moveTo(ax - L, ay); c.lineTo(ax + L, ay); c.moveTo(ax, ay - L); c.lineTo(ax, ay + L); c.stroke();
    });
    c.restore();
  }
  /* snow, heavier as it gets colder; none once it is won */
  const snow = G.snow || (G.snow = []);
  const rate = won >= 0 ? 0 : calm ? 0 : 10 + f * 40;
  if (Math.random() < dt * rate) snow.push({ x: Math.random() * (W + 60) - 30, y: -6, r: 1 + Math.random() * 2.4, v: 22 + Math.random() * 30, ph: Math.random() * 6 });
  c.fillStyle = 'rgba(255,255,255,.9)';
  for (let i = snow.length - 1; i >= 0; i--) {
    const s = snow[i];
    s.y += s.v * dt; s.x += (Math.sin(t * 1.3 + s.ph) * 12 - 8 - f * 14) * dt;
    if (s.y > H + 6) { snow.splice(i, 1); continue; }
    c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
  }
  /* breath: a puff at the mouth every second or so */
  if (won < 0 && !lost && !calm && P.headY != null) {
    const ph = (t * .8) % 1;
    c.save();
    c.globalAlpha = (1 - ph) * .7;
    c.fillStyle = '#FFFFFF';
    const mx = P.px + P.s * .22 + ph * P.s * .35, my = P.headY + P.s * .12 - ph * P.s * .2;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(mx + i * P.s * .07, my - i * P.s * .04, P.s * (.05 + ph * .08) * (1 - i * .2), 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  /* frozen solid: a block of ice round the animal */
  if (lost && G.perilAt) {
    const a = clamp((performance.now() - G.perilAt) / 600, 0, 1);
    const w = P.s * 1.5, h = P.petH * 1.04, x0 = P.px - w / 2, y0 = P.feet - h;
    c.save();
    c.globalAlpha = a;
    c.fillStyle = 'rgba(190,232,255,.45)';
    rr(c, x0, y0, w, h, P.s * .16); c.fill();
    c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.9)'; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0 + w * .16, y0 + h * .12); c.lineTo(x0 + w * .16, y0 + h * .42); c.stroke();
    c.beginPath(); c.moveTo(x0 + w * .26, y0 + h * .1); c.lineTo(x0 + w * .26, y0 + h * .2); c.stroke();
    c.restore();
  }
}

/* -- the dark -- */
function drawDark(P) {
  const { c, W, H, dt, t, calm, won, lost, bx, top, cell, B, k } = P;
  let target = G.light;
  if (lost && G.perilAt) target = 0;
  if (won >= 0) target = PERIL.dark.full * 2.2;
  G.lightShow += (target - G.lightShow) * Math.min(1, dt * (won >= 0 ? 1.6 : 3));
  const cx = bx + G.boardW / 2, cy = top + B.h * cell / 2;
  const flick = calm ? 1 : 1 + (Math.sin(t * 13) * .5 + Math.sin(t * 29) * .5) * (.012 + k * .035);
  const R = Math.max(0, G.lightShow) * cell * flick;
  const dark = won >= 0 ? Math.max(0, .9 - won * .5) : .9;
  if (dark <= 0) return;
  const dpr = pixelRatio();
  const cv = G.darkCv || (G.darkCv = document.createElement('canvas'));
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(8,10,32,' + dark.toFixed(3) + ')';
  g.fillRect(0, 0, W, H);
  if (R > 1) {
    g.globalCompositeOperation = 'destination-out';
    const hole = g.createRadialGradient(cx, cy, R * .55, cx, cy, R * 1.12);
    hole.addColorStop(0, 'rgba(0,0,0,1)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hole;
    g.fillRect(0, 0, W, H);
  }
  c.drawImage(cv, 0, 0, W, H);
  /* the lamp's warmth in the circle, and dust turning in it */
  if (R > 1) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    const warm = c.createRadialGradient(cx, cy, 0, cx, cy, R);
    warm.addColorStop(0, 'rgba(255,196,120,.10)');
    warm.addColorStop(1, 'rgba(255,196,120,0)');
    c.fillStyle = warm; c.fillRect(0, 0, W, H);
    if (!calm) {
      const motes = G.motes || (G.motes = []);
      while (motes.length < 26) motes.push({ a: Math.random() * 6.3, d: Math.random(), v: .1 + Math.random() * .25, r: .8 + Math.random() * 1.4 });
      c.fillStyle = 'rgba(255,236,200,.55)';
      motes.forEach(m => {
        m.a += m.v * dt;
        const x = cx + Math.cos(m.a) * m.d * R * .9, y = cy + Math.sin(m.a * 1.3) * m.d * R * .9;
        c.beginPath(); c.arc(x, y, m.r, 0, Math.PI * 2); c.fill();
      });
    }
    c.restore();
  }
  /* the animal sits outside the light: shown dim, as much as the circle
     falls short of it */
  const petY = P.feet - P.petH * .5;
  const dist = Math.hypot(P.x - cx, petY - cy);
  const shade = clamp((dist - R * .7) / (cell * 2), 0, 1) * dark;
  if (shade > .03) P.tint = 'rgba(8,10,32,' + (shade * .62).toFixed(3) + ')';
}

/* -- the balloons -- */
function balloonPlace(P) {
  const { dt, won, lost, cell } = P;
  const B = PERIL.balloon;
  let target = G.lift;
  if (lost && G.perilAt) target = B.max * 2.2;
  if (won >= 0) target = 0;
  G.liftShow += (target - G.liftShow) * Math.min(1, dt * (lost ? 1.1 : 2.6));
  G.ropeShow += (G.ropeC - G.ropeShow) * Math.min(1, dt * 2.2);
  /* no higher than its ears reach the top of the scene: lifted a cell
     at least, it went off the top on a short screen and the score bar
     took its head (1024x768, 13 Dec) */
  const most = Math.max(0, P.feet - P.petH * 1.04 - 4);
  P.lifted = G.liftShow / B.max * most;
  P.colX = P.bx + (G.ropeShow + .5) * cell;
  P.x = P.colX + (P.calm ? 0 : Math.sin(P.t * 1.1) * P.s * .12 * Math.min(1, G.liftShow));
  P.rim = P.feet;
  P.feet -= P.lifted;
  P.shadow = P.lifted < 2;
  /* a shadow left on the rim, smaller as it goes up */
  if (!P.shadow) {
    const a = clamp(1 - P.lifted / most, 0, 1);
    P.c.fillStyle = 'rgba(42,30,18,' + (.16 * a).toFixed(3) + ')';
    ellipse(P.c, P.x, P.rim - .02 * P.s, P.s * .5 * (.4 + .6 * a), P.s * .09 * (.4 + .6 * a)); P.c.fill();
  }
}
function drawBalloons(P) {
  const { c, s, t, won, calm } = P;
  const cols = ['#FF6F91', '#FFC94D', '#6EC6FF', '#9B8CFF'];
  /* the balloons let go of when it is won, rising off on their own */
  const away = won >= 0 ? won * won * 160 : 0;
  const anchorX = P.x, anchorY = P.feet - P.petH * .62;
  const R = s * .34;
  const at = [[-.5, -1.25], [.48, -1.4], [0, -1.85], [-.04, -.95]];
  c.save();
  at.forEach(([ax, ay], i) => {
    const sw = calm ? 0 : Math.sin(t * 1.4 + i * 1.7) * s * .06;
    const bx = anchorX + ax * s + sw, by = P.feet - P.petH + ay * s - away;
    /* the string */
    c.strokeStyle = 'rgba(90,70,60,.7)'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(bx, by + R * 1.12);
    c.quadraticCurveTo(bx + sw * 2, (by + anchorY) / 2, won >= 0 ? bx : anchorX, won >= 0 ? by + R * 3 : anchorY);
    c.stroke();
    /* the balloon */
    const g = c.createRadialGradient(bx - R * .35, by - R * .4, R * .1, bx, by, R * 1.15);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(.25, cols[i]);
    g.addColorStop(1, shade(cols[i], -.28));
    c.fillStyle = g;
    c.beginPath(); c.ellipse(bx, by, R * .92, R * 1.08, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(bx - R * .12, by + R * 1.14); c.lineTo(bx + R * .12, by + R * 1.14); c.lineTo(bx, by + R * 1.0); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.beginPath(); c.ellipse(bx - R * .35, by - R * .42, R * .14, R * .24, -.5, 0, Math.PI * 2); c.fill();
  });
  c.restore();
}
/* the leash from the collar to the board, and the column it pulls on */
function drawLeash(P) {
  const { c, s, t, won, lost, cell, top, B, calm } = P;
  if (won > 1.2) return;
  const colX = P.colX;
  const fade = won >= 0 ? 1 - won / 1.2 : 1;
  c.save();
  c.globalAlpha = fade;
  /* the column, lit and ringed, with marks running down it */
  if (!lost) {
    const x0 = P.bx + G.ropeShow * cell, h = B.h * cell;
    const a = .16 + .08 * Math.sin(t * 4) + G.perilKick * .2;
    c.fillStyle = 'rgba(255,110,160,' + a.toFixed(3) + ')';
    rr(c, x0 + 1, top + 1, cell - 2, h - 2, cell * .22); c.fill();
    c.lineWidth = 3; c.strokeStyle = 'rgba(255,90,145,' + (.55 + .3 * Math.sin(t * 4)).toFixed(3) + ')'; c.stroke();
    c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,.85)'; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 3; i++) {
      const ph = ((calm ? 0 : t * .9) + i / 3) % 1;
      const y = top + ph * h;
      c.globalAlpha = fade * Math.sin(ph * Math.PI) * .8;
      c.beginPath(); c.moveTo(colX - cell * .16, y); c.lineTo(colX + cell * .16, y); c.lineTo(colX, y + cell * .16); c.closePath(); c.fill();
    }
    c.globalAlpha = fade;
  }
  /* the leash: slack when low, taut when high */
  const fromX = P.px != null ? P.px : P.x, fromY = P.feet - P.petH * .42;
  const toY = lost ? fromY + cell * 2 : top + cell * .3;
  const slack = Math.max(0, 1 - G.liftShow / 2) * cell * .8;
  c.strokeStyle = '#C0392B'; c.lineWidth = Math.max(2, s * .05); c.lineCap = 'round';
  c.beginPath(); c.moveTo(fromX, fromY);
  c.quadraticCurveTo((fromX + colX) / 2 + slack, (fromY + toY) / 2 + slack, colX, toY);
  c.stroke();
  c.restore();
}

/* -- the plank (balance) --
   A plank on a log on the rim of the tray, the animal on it. The wind
   leans on it every move and a lean feeds itself; a tile cleared on the
   high half of the board weighs that side back down. */
function balanceHigh(c) {
  /* the half that helps: the high side, which is the one opposite the lean */
  const w = G.B.w, mid = (w - 1) / 2;
  if (Math.abs(G.tilt) < .06 || c === mid) return false;
  return G.tilt > 0 ? c < mid : c > mid;
}
function balancePlace(P) {
  const { c, cell, top, dt, t, won, lost, calm } = P;
  let target = won >= 0 ? 0 : G.tilt;
  G.tiltShow += (target - G.tiltShow) * Math.min(1, dt * 4);
  const wob = calm ? 0 : Math.sin(t * 3.1) * .025 * (1 + Math.abs(G.tiltShow));
  const ang = clamp(G.tiltShow, -1.1, 1.1) * .36 + wob;
  const cx = P.bx + G.boardW / 2;
  const logR = cell * .3, thick = Math.max(6, cell * .17);
  const L = Math.min(G.boardW * .74, cell * 6.4);
  const pivotY = top - 3 - logR * 2;
  /* the half of the board that pulls it level, lit */
  if (won < 0 && !lost && Math.abs(G.tilt) >= .06) {
    const left = G.tilt > 0, hw = G.boardW / 2, h = P.B.h * cell;
    const x0 = left ? P.bx : P.bx + hw;
    const g = c.createLinearGradient(left ? x0 : x0 + hw, 0, left ? x0 + hw : x0, 0);
    const a = .2 + .08 * Math.sin(t * 4) + G.perilKick * .15 + Math.abs(G.tilt) * .15;
    g.addColorStop(0, 'rgba(255,214,90,' + a.toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,214,90,0)');
    c.fillStyle = g; c.fillRect(x0, top, hw, h);
    /* arrows pressing down on that side */
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 2; i++) {
      const ph = ((calm ? 0 : t * .8) + i / 2) % 1;
      const ax = x0 + hw * (left ? .3 : .7), ay = top + ph * h;
      c.globalAlpha = Math.sin(ph * Math.PI) * .75;
      c.beginPath(); c.moveTo(ax - cell * .2, ay); c.lineTo(ax + cell * .2, ay); c.lineTo(ax, ay + cell * .2); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* the log */
  const lg = c.createRadialGradient(cx - logR * .3, pivotY + logR * .7, logR * .1, cx, pivotY + logR, logR);
  lg.addColorStop(0, '#C98B52'); lg.addColorStop(1, '#7A4A26');
  c.fillStyle = lg;
  c.beginPath(); c.arc(cx, pivotY + logR, logR, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(70,40,18,.55)'; c.lineWidth = 1.2;
  c.beginPath(); c.arc(cx, pivotY + logR, logR * .62, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(cx, pivotY + logR, logR * .28, 0, Math.PI * 2); c.stroke();
  /* the plank */
  c.save();
  c.translate(cx, pivotY);
  c.rotate(ang);
  const pg = c.createLinearGradient(0, -thick, 0, 0);
  pg.addColorStop(0, '#E2B27A'); pg.addColorStop(1, '#A86E3C');
  c.fillStyle = pg;
  rr(c, -L / 2, -thick, L, thick, thick * .4); c.fill();
  c.strokeStyle = 'rgba(90,52,22,.6)'; c.lineWidth = 1.2; c.stroke();
  c.strokeStyle = 'rgba(120,72,34,.35)';
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-L / 2 + 6, -thick * i / 4); c.lineTo(L / 2 - 6, -thick * i / 4 + (i % 2 ? 1 : -1)); c.stroke(); }
  c.restore();
  /* where the animal stands: slid toward the low end */
  let u = clamp(G.tiltShow, -1.1, 1.1) * L * .3;
  let fx = cx + Math.cos(ang) * u + Math.sin(ang) * thick;
  let fy = pivotY + Math.sin(ang) * u - Math.cos(ang) * thick;
  P.rot = ang;
  if (lost && G.perilAt) {
    /* off the end and down */
    const f = (performance.now() - G.perilAt) / 1000, side = G.tilt >= 0 ? 1 : -1;
    const slide = Math.min(f / .35, 1);
    u += side * (L * .5 - Math.abs(u)) * slide;
    fx = cx + Math.cos(ang) * u; fy = pivotY + Math.sin(ang) * u - thick;
    const fall = Math.max(0, f - .35);
    fx += side * fall * cell * 2.2;
    fy += fall * fall * 1400;
    P.rot = ang + side * fall * 4;
  }
  P.x = fx; P.feet = fy;
  P.shadow = false;
}
/* the wind: streaks across the lane, faster and thicker as it leans */
function drawWind(P) {
  const { c, W, top, t, calm, dt, won } = P;
  if (calm || won >= 0) return;
  const pts = G.gusts || (G.gusts = []);
  const dir = G.wind || 1, k = .4 + Math.abs(G.tilt);
  if (Math.random() < dt * (6 + k * 10)) pts.push({ x: dir > 0 ? -60 : W + 60, y: Math.random() * (top - 8), v: (220 + Math.random() * 160) * dir * k, len: 30 + Math.random() * 50, ph: Math.random() * 6 });
  c.save();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineCap = 'round';
  for (let i = pts.length - 1; i >= 0; i--) {
    const g = pts[i];
    g.x += g.v * dt;
    if (g.x < -120 || g.x > W + 120) { pts.splice(i, 1); continue; }
    const y = g.y + Math.sin(t * 3 + g.ph) * 4;
    c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(g.x, y);
    c.quadraticCurveTo(g.x - dir * g.len * .5, y - 5, g.x - dir * g.len, y + 2);
    c.stroke();
  }
  /* and a leaf or two tumbling with it */
  for (let i = 0; i < 3; i++) {
    const ph = ((t * (.35 + i * .07) * dir) + i * .37) % 1, x = (dir > 0 ? ph : 1 + ph) * (W + 40) - 20;
    const y = top * (.2 + i * .22) + Math.sin(t * 4 + i) * 10;
    c.save(); c.translate(x, y); c.rotate(t * 5 + i);
    c.fillStyle = ['#8DBF4E', '#D9A441', '#B5D36A'][i];
    c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.restore();
}

/* -- the raft --
   A river runs along the foot of the lane, over a fall at its right
   end, and the animal is on a raft drifting down it. A tile cleared on
   the board's top two rows is a stroke of the paddle back upstream. */
function raftPlace(P) {
  const { c, W, cell, top, dt, t, won, lost, calm } = P;
  const riverH = clamp(cell * 1.15, 26, top * .34);
  const sy = top - 4 - riverH * .55;                 /* the water's surface */
  P.riverY = sy; P.riverH = riverH;
  let target = won >= 0 ? -.08 : G.drift;
  G.driftShow += (target - G.driftShow) * Math.min(1, dt * 3);
  const lip = W - cell * .55;
  const x0 = P.bx + cell * .9;
  /* the river */
  const flow = calm ? 0 : t * (40 + G.drift * 60);
  const g = c.createLinearGradient(0, sy - 6, 0, top);
  g.addColorStop(0, 'rgba(120,200,240,.92)'); g.addColorStop(1, 'rgba(40,120,190,.95)');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-4, top - 2);
  for (let x = -4; x <= lip + 2; x += 8) c.lineTo(x, sy + Math.sin(x * .05 - flow * .05) * 2);
  /* the lip of the fall, and the drop past it */
  c.quadraticCurveTo(lip + cell * .25, sy, lip + cell * .35, sy + riverH);
  c.lineTo(lip + cell * .35, top - 2);
  c.lineTo(-4, top - 2);
  c.closePath(); c.fill();
  c.save();
  c.clip();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const x = ((i * 53 + flow * (1 + (i % 3) * .3)) % (lip + 40)) - 30;
    const y = sy + 4 + (i % 4) * riverH * .18;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 14 + (i % 3) * 6, y); c.stroke();
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2;
  c.beginPath();
  for (let x = -4; x <= lip; x += 8) { const y = sy + Math.sin(x * .05 - flow * .05) * 2; if (x === -4) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
  /* the fall: the water going over the lip in white streaks, and the
     rocks it pours between, so the end of the river reads as an edge */
  const fx0 = lip - 2, fw = W - fx0 + 4, fh = top - sy + cell * .2;
  const fg = c.createLinearGradient(fx0, 0, W, 0);
  fg.addColorStop(0, 'rgba(110,190,235,.95)'); fg.addColorStop(1, 'rgba(200,236,255,.95)');
  c.fillStyle = fg; c.fillRect(fx0, sy, fw, fh);
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.6;
  for (let i = 0; i < 5; i++) {
    const x = fx0 + 3 + i * fw / 5, ph = ((calm ? 0 : t * 1.8) + i * .37) % 1;
    c.beginPath(); c.moveTo(x, sy + ph * fh * .6); c.lineTo(x, sy + ph * fh * .6 + fh * .4); c.stroke();
  }
  c.fillStyle = '#7D7468';
  [[lip - cell * .25, top - 4, cell * .32], [W - cell * .1, top - 2, cell * .36]].forEach(([x, y, r]) => {
    c.beginPath(); c.ellipse(x, y, r, r * .62, 0, Math.PI, Math.PI * 2); c.fill();
  });
  /* a warning post on the bank before it */
  const wx = lip - cell * .9, wy = sy - riverH * .1;
  c.fillStyle = '#8A5A30'; c.fillRect(wx - 1.5, wy - cell * .9, 3, cell * .9);
  c.save(); c.translate(wx, wy - cell * .95); c.rotate(Math.PI / 4);
  c.fillStyle = '#FFC93C'; rr(c, -cell * .2, -cell * .2, cell * .4, cell * .4, 3); c.fill();
  c.strokeStyle = '#3A2A1A'; c.lineWidth = 1.5; c.stroke();
  c.restore();
  c.fillStyle = '#3A2A1A'; c.font = '900 ' + Math.round(cell * .3) + 'px Grandstander, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', wx, wy - cell * .93);
  /* the rows that paddle, lit, with marks running upstream */
  if (won < 0 && !lost) {
    const a = .12 + .07 * Math.sin(t * 4) + G.perilKick * .18;
    const g2 = c.createLinearGradient(0, top, 0, top + cell * 2);
    g2.addColorStop(0, 'rgba(120,220,255,' + (a * 1.6).toFixed(3) + ')');
    g2.addColorStop(1, 'rgba(120,220,255,0)');
    c.fillStyle = g2; c.fillRect(P.bx, top, G.boardW, cell * 2);
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 3; i++) {
      const ph = ((calm ? 0 : t * .6) + i / 3) % 1;
      const ax = P.bx + G.boardW * (1 - ph), ay = top + cell * .5;
      c.globalAlpha = Math.sin(ph * Math.PI) * .8;
      c.beginPath(); c.moveTo(ax, ay - cell * .18); c.lineTo(ax, ay + cell * .18); c.lineTo(ax - cell * .2, ay); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  }
  /* the raft */
  let rx = x0 + clamp(G.driftShow, -.1, 1) * (lip - cell * .3 - x0);
  let ry = sy + (calm ? 0 : Math.sin(t * 2.6) * 1.6);
  let rot = calm ? 0 : Math.sin(t * 2.1) * .04 + G.drift * .03;
  if (lost && G.perilAt) {
    const f = (performance.now() - G.perilAt) / 1000;
    rx = Math.max(rx, lip) + f * cell * 2;
    ry += Math.max(0, f - .15) ** 2 * 1300;
    rot += f * 2.2;
  }
  const rw = P.s * 2.1, rh = Math.max(7, P.s * .3);
  c.save();
  c.translate(rx, ry); c.rotate(rot);
  const wg = c.createLinearGradient(0, -rh * .4, 0, rh * .6);
  wg.addColorStop(0, '#D6A26A'); wg.addColorStop(1, '#8A5A30');
  c.fillStyle = wg;
  rr(c, -rw / 2, -rh * .45, rw, rh, rh * .45); c.fill();
  c.strokeStyle = 'rgba(80,46,20,.6)'; c.lineWidth = 1.2; c.stroke();
  for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-rw / 2 + rw * i / 5, -rh * .45); c.lineTo(-rw / 2 + rw * i / 5, rh * .55); c.stroke(); }
  c.strokeStyle = '#E8D7B0'; c.lineWidth = 2;
  [-.3, .3].forEach(k => { c.beginPath(); c.moveTo(rw * k, -rh * .45); c.lineTo(rw * k, rh * .55); c.stroke(); });
  c.restore();
  P.x = rx + Math.sin(rot) * rh * .45; P.feet = ry - rh * .45; P.rot = rot; P.shadow = false;
}
function drawFallSpray(P) {
  const { c, W, cell, t, calm, dt } = P;
  if (calm || P.riverY == null) return;
  const lip = W - cell * .55;
  const sp = G.spray || (G.spray = []);
  if (Math.random() < dt * 55) sp.push({ x: lip + Math.random() * cell * .6, y: P.top - 4, vx: (Math.random() - .4) * 40, vy: -40 - Math.random() * 70, life: 1 });
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = sp.length - 1; i >= 0; i--) {
    const p = sp[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; p.life -= dt * 1.2;
    if (p.life <= 0) { sp.splice(i, 1); continue; }
    c.globalAlpha = p.life * .8;
    c.beginPath(); c.arc(p.x, p.y, 2 + (1 - p.life) * 4, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

/* -- the fuse --
   A fuse laid round the rim of the tray, from the bottom left corner,
   along the bottom, up the right side and along the top to a crate of
   fireworks the animal is sitting on. The spark walks along it every
   move; a tile cleared next to the spark pushes it back. */
function fusePath(B) {
  const p = [];
  for (let c = 0; c < B.w; c++) p.push([B.h - 1, c]);
  for (let r = B.h - 2; r >= 0; r--) p.push([r, B.w - 1]);
  for (let c = B.w - 2; c >= Math.floor(B.w / 2); c--) p.push([0, c]);
  return p;
}
function fuseIndex(r, c) {
  const p = G.fusePath;
  if (!p) return -1;
  for (let i = 0; i < p.length; i++) if (p[i][0] === r && p[i][1] === c) return i;
  return -1;
}
function fuseEnd() { return G.fusePath ? G.fusePath.length - 1 : 18; }
/* a point on the rim outside path cell i, and between cells by fraction */
function fusePoint(P, f) {
  const path = G.fusePath, n = path.length;
  const i = clamp(Math.floor(f), 0, n - 1), j = Math.min(n - 1, i + 1), u = clamp(f - i, 0, 1);
  const at = k => {
    const [r, c] = path[k], off = Math.min(P.cell * .2, 9);
    const x = P.bx + (c + .5) * P.cell, y = P.top + (r + .5) * P.cell;
    if (k < G.B.w) return [x, P.top + G.B.h * P.cell + off];
    if (k < G.B.w + G.B.h - 1) return [P.bx + G.boardW + off, y];
    return [x, P.top - off];
  };
  const a = at(i), b = at(j);
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
function fusePlace(P) {
  const { c, cell, t, won, lost, dt, calm, s } = P;
  if (!G.fusePath) return;
  G.sparkShow += (G.spark - G.sparkShow) * Math.min(1, dt * 4);
  const end = fuseEnd();
  /* the tiles next to the spark, ringed: clear these */
  if (won < 0 && !lost) {
    G.fusePath.forEach(([r, cc], i) => {
      if (Math.abs(i - G.spark) > PERIL.fuse.near) return;
      const x = P.bx + (cc + .5) * cell, y = P.top + (r + .5) * cell;
      const a = .45 + .3 * Math.sin(t * 8 + i);
      c.strokeStyle = 'rgba(255,150,40,' + a.toFixed(3) + ')'; c.lineWidth = 3;
      rr(c, x - cell * .46, y - cell * .46, cell * .92, cell * .92, cell * .2); c.stroke();
    });
  }
  /* the fuse: spent behind the spark, rope ahead of it */
  const step = .25;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(60,50,45,.55)'; c.lineWidth = 2;
  c.setLineDash([2, 4]);
  c.beginPath();
  for (let f = 0; f <= G.sparkShow; f += step) { const [x, y] = fusePoint(P, f); if (f === 0) c.moveTo(x, y); else c.lineTo(x, y); }
  c.stroke();
  c.setLineDash([]);
  const rope = (w, col) => {
    c.strokeStyle = col; c.lineWidth = w;
    c.beginPath();
    let first = true;
    for (let f = G.sparkShow; f <= end + .001; f += step) { const [x, y] = fusePoint(P, Math.min(f, end)); if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y); }
    c.stroke();
  };
  rope(5, '#6B4A2A'); rope(3, '#D9B27C');
  /* the crate at the end, under the animal, with rockets in it */
  const cx = P.x, cw = s * 1.5, ch = s * .55, cy = P.top - 3 - ch;
  const rk = [['#E8505B', -.42, 1.25], ['#4FA3E3', .42, 1.1], ['#F2C14E', 0, 1.45]];
  if (!(lost && G.perilAt)) rk.forEach(([col, dx, hh]) => {
    const x = cx + dx * cw * .9, h = s * hh, w = s * .2;
    c.fillStyle = col; rr(c, x - w / 2, cy - h, w, h, w * .3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x - w / 2, cy - h * .6, w, h * .1);
    c.fillStyle = shade(col, -.25);
    c.beginPath(); c.moveTo(x - w * .7, cy - h); c.lineTo(x + w * .7, cy - h); c.lineTo(x, cy - h - w * 1.3); c.closePath(); c.fill();
  });
  const bg = c.createLinearGradient(0, cy, 0, cy + ch);
  bg.addColorStop(0, '#D9443F'); bg.addColorStop(1, '#9C2A2A');
  c.fillStyle = bg; rr(c, cx - cw / 2, cy, cw, ch, ch * .18); c.fill();
  c.strokeStyle = 'rgba(80,20,20,.6)'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = '#FFD45A';
  const st = ch * .32, sx = cx, sy2 = cy + ch / 2;
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? st * .45 : st; c.lineTo(sx + Math.cos(a) * rr2, sy2 + Math.sin(a) * rr2); }
  c.closePath(); c.fill();
  P.feet = cy + 1;
  P.shadow = false;
  if (lost && G.perilAt) {
    const f = (performance.now() - G.perilAt) / 1000;
    P.feet -= f * f * 1600 + f * 200;
    P.rot = f * 6;
    if (f < 1.2) P.tint = 'rgba(40,30,30,' + Math.min(.55, f * 2).toFixed(3) + ')';
  }
}
/* the spark itself, with what it throws off, over everything */
function drawSpark(P) {
  const { c, dt, t, won, lost, calm } = P;
  if (!G.fusePath) return;
  const pf = G.pfx || (G.pfx = []);
  if (won < 0 && !lost) {
    const [x, y] = fusePoint(P, G.sparkShow);
    const fl = 1 + (calm ? 0 : Math.sin(t * 40) * .2);
    const g = c.createRadialGradient(x, y, 0, x, y, 16 * fl);
    g.addColorStop(0, 'rgba(255,255,220,1)'); g.addColorStop(.3, 'rgba(255,200,60,.9)'); g.addColorStop(1, 'rgba(255,120,20,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 16 * fl, 0, Math.PI * 2); c.fill();
    if (!calm && Math.random() < dt * 60) {
      const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90;
      pf.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: .5 + Math.random() * .4, col: Math.random() < .5 ? '#FFE27A' : '#FF9B3D', r: 1.4 });
    }
  }
  /* the crate going up, once: fireworks over the lane */
  if (lost && G.perilAt && !G.fuseBoom) {
    G.fuseBoom = 1;
    const cols = ['#FF5D73', '#FFD45A', '#5CC8FF', '#9B8CFF', '#7BE07B'];
    for (let b = 0; b < 4; b++) {
      const bx = P.x + (b - 1.5) * P.s * 1.3, by = P.top - P.petH * (1 + b % 2 * .6);
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * Math.PI * 2, v = 90 + Math.random() * 70;
        pf.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1 + Math.random() * .5, col: cols[(b + i) % cols.length], r: 2.2 });
      }
    }
  }
  if (won >= 0 && won < 2.5 && !calm && Math.random() < dt * 2.5) {
    const cols = ['#FF5D73', '#FFD45A', '#5CC8FF', '#9B8CFF'];
    const bx = P.bx + Math.random() * G.boardW, by = P.top * (.15 + Math.random() * .4), col = cols[Math.floor(Math.random() * 4)];
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, v = 70 + Math.random() * 50; pf.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1.1, col, r: 2 }); }
  }
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = pf.length - 1; i >= 0; i--) {
    const p = pf[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; p.vx *= 1 - dt * .8; p.life -= dt;
    if (p.life <= 0) { pf.splice(i, 1); continue; }
    c.globalAlpha = Math.min(1, p.life * 1.5);
    c.fillStyle = p.col;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.globalAlpha = 1;
}

function spendMove() {
  G.moves = Math.max(0, G.moves - 1);
  G.made = (G.made || 0) + 1;
  /* the first legal move of a new player's game, and how long it took */
  if (G.n === 1 && G.made === 1 && !(SAVE.stars && SAVE.stars[1])) {
    track('first_move', { sec: Math.round((now() - G.startedAt) / 1000), touches: G.touches, bad: G.badSwaps, guided: G.guide ? 1 : 0 });
  }
  if (G.guide) {
    G.guide.left--; G.guide.move = null;
    if (G.guide.left <= 0) G.guide = null;
  }
  /* the last three moves get their own low note */
  if (G.moves > 0 && G.moves <= 3) SFX.tension(1 - (G.moves - 1) / 3);
  const el = $('#movesBox');
  el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  syncHud();
}

async function tryMove(a, b) {
  const _ep = levelEpoch();
  G.hitLeft = PERIL.hitCap;
  /* No moves, no move. Nothing here asked, so a level resumed with the
     last move already paid for (see the snapshot below) took that move
     again on the old board and a fresh refill, every relaunch — spendMove
     clamps at nought and the level never ended. */
  /* A swap made while the board is still settling is kept, once, and
     played the moment it comes to rest — if it is still a swap by then.
     It used to be dropped without a sound, so a player moving at the
     speed of their own eyes had every second move ignored and learned
     to wait for the game. Only the latest is kept, and only for the
     length of one settle: a queue of three would be the game playing
     moves the player had stopped meaning. */
  if (G.busy && !G.over && !G.finale && G.moves > 0) { G.queued = { a: a, b: b, at: performance.now() }; return; }
  if (G.busy || G.over || G.moves <= 0) return;
  if (!canSwap(G.B, a, b)) { SFX.bad(); return; }
  G.busy = true; moleFresh(G.B);
  G.queued = null;
  G.sel = null;
  const ca = G.B.cell[a[0]][a[1]], cb = G.B.cell[b[0]][b[1]];
  const ta = ca.tile, tb = cb.tile;
  const combo = comboOf(ta, tb);
  const legal = combo || swapMakesMatch(G.B, a, b);
  /* the board as it was, to be written with this move already paid for:
     see below, after spendMove */
  const before = legal ? snapshotLevel() : null;

  swapTiles(G.B, a, b);
  setTarget(ta, b[1], b[0], .17 * SNAP);
  setTarget(tb, a[1], a[0], .17 * SNAP);
  SFX.swap();
  /* Not yet. This fired before the board had said whether the swap was
     legal, so a move it refused felt in the hand exactly like one it
     took — the one moment the player most needs telling apart. */
  buzz(legal ? HAP.swap : HAP.no);
  await wait(pace(180));
  if (stale(_ep)) return;

  if (!legal) {
    G.badSwaps = (G.badSwaps || 0) + 1;
    swapTiles(G.B, a, b);
    setTarget(ta, a[1], a[0], .17);
    setTarget(tb, b[1], b[0], .17);
    ta.jiggle = .8; tb.jiggle = .8;
    SFX.bad();
    await wait(190);
    if (stale(_ep)) return;
    G.busy = false;
    return;
  }
  spendMove();
  /* The level was only written once a move had finished cascading, so
     swiping the app away mid-cascade brought back the board from before
     the move with the move unspent — and a reseeded refill, which made
     it a free undo and a free reroll. Reproduced on a phone, 30 Sep 2026.
     The move is charged the moment it is played now: a kill mid-cascade
     resumes the old board one move poorer, which is what the player
     would have had if the phone had not rung. */
  if (before) { before.moves = G.moves; before.made = G.made; SAVE.inLevel = before; persist(true); }
  if (combo) await runCombo(combo, a, b);
  else await resolveBoard([a, b]);
  if (stale(_ep)) return;
  await creepBrambles();
  await workMoles();
  await workMice();
  await workHungry();
  await workPeril();
  paintWalk();
  if (stale(_ep)) return;
  G.busy = false;
  checkEnd();
  /* the move the player made while this one was landing */
  const q = G.queued;
  G.queued = null;
  if (q && !G.over && G.moves > 0 && performance.now() - q.at < 1400 &&
      canSwap(G.B, q.a, q.b) && (comboOf(G.B.cell[q.a[0]][q.a[1]].tile, G.B.cell[q.b[0]][q.b[1]].tile) || swapMakesMatch(G.B, q.a, q.b))) {
    tryMove(q.a, q.b);
  }
}

/* ---------------- pet ability ---------------- */
async function firePetAbility() {
  const _ep = levelEpoch();
  const pet = activePet();
  if (!pet || G.busy || G.over || G.charge < 100) return;
  G.busy = true; moleFresh(G.B);
  G.charge = 0;
  /* An ability's own clears must not refill the meter that paid for it.
     They did, and firing costs no move — so a chorus that took out three
     crosses handed back seventy-six percent of its own cost for free,
     and a lucky board could have handed back all of it. You charge the
     meter by playing, not by spending it. */
  G.spending = true;
  syncHud();
  petVoice(pet, 1);
  buzz([12, 40, 18]);   /* the ability: a wind-up and a release */
  G.petMood = 'act'; G.petMoodT = 1.2;
  G.flash = .35;
  const stage = petStageIdx(pet);
  const kind = petBreed(pet).ability;
  const B = G.B;
  const goalType = primaryGoalType();
  const keys = new Set();
  /* where the pet is going to land */
  let epi = null;

  if (kind === 'pounce') {
    const spots = pickSpots(goalType, abilityStep('pounce', stage));
    epi = spots[0];
    spots.forEach(([r, c]) => {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) keys.add((r + dr) + ':' + (c + dc));
      ring(r, c, PAL.accent);
    });
    SFX.bomb();
  } else if (kind === 'dig') {
    const blockers = [];
    eachCell(B, (cell, r, c) => { if (cell.crate > 0 || cell.mud > 0 || cell.ice > 0 || cell.bram > 0) blockers.push([r, c]); });
    shuffleArr(blockers);
    const dug = blockers.slice(0, abilityStep('dig', stage));
    dug.forEach(([r, c]) => keys.add(r + ':' + c));
    if (!blockers.length) {
      const fall = pickSpots(goalType, 3 + stage);
      epi = fall[0];
      fall.forEach(([r, c]) => keys.add(r + ':' + c));
    } else epi = dug[0];
    SFX.crate();
  } else if (kind === 'shadow') {
    const spots = [];
    eachCell(B, (cell, r, c) => { if (cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && cell.ice === 0) spots.push([r, c]); });
    shuffleArr(spots);
    const lit = spots.slice(0, abilityStep('shadow', stage));
    epi = lit[0];
    abilityLaunch(epi);
    await wait(240);
    if (stale(_ep)) return;
    lit.forEach(([r, c]) => {
      const t = B.cell[r][c].tile;
      t.sp = Math.random() < .5 ? SP.ROW : SP.COL;
      t.jiggle = 1; t.scale = .5;
      ring(r, c, slotGem(t.type));
    });
    SFX.select();
    await wait(420);
    if (stale(_ep)) return;
    G.busy = false; G.spending = false;
    checkEnd();
    return;
  } else if (kind === 'fetch') {
    /* through pickSpots, so a board holding fewer of the wanted colour
       than the card promises still gets the number the card promises */
    const fetched = pickSpots(goalType, abilityStep('fetch', stage));
    epi = fetched[0];
    fetched.forEach(([r, c]) => keys.add(r + ':' + c));
    SFX.rocket();
  } else if (kind === 'chorus') {
    const spots = pickSpots(goalType, abilityStep('chorus', stage));
    epi = spots[0];
    spots.forEach(([r, c]) => {
      for (let i = 0; i < B.w; i++) keys.add(r + ':' + i);
      for (let i = 0; i < B.h; i++) keys.add(i + ':' + c);
      beam(r, c, 'h'); beam(r, c, 'v');
    });
    SFX.rocket();
  } else if (kind === 'snuffle') {
    const sniffed = snuffleSpots(goalType, abilityStep('snuffle', stage));
    epi = sniffed[0];
    abilityLaunch(epi);
    await wait(240);
    if (stale(_ep)) return;
    sniffed.forEach(([r, c]) => {
      const t = B.cell[r][c].tile;
      t.type = goalType; t.jiggle = 1; t.scale = .6;
      burst(r, c, BREEDS[goalType].gem, 6, .8);
    });
    SFX.select();
    await wait(400);
    if (stale(_ep)) return;
    await resolveBoard(null);
    if (stale(_ep)) return;
    G.busy = false; G.spending = false;
    checkEnd();
    return;
  }
  /* the pet gets its beat before the board answers it */
  abilityLaunch(epi);
  await wait(240);
  if (stale(_ep)) return;
  await blastWaves(keys, 2);
  if (stale(_ep)) return;
  await settleBoard();
  if (stale(_ep)) return;
  await resolveBoard(null);
  if (stale(_ep)) return;
  G.busy = false; G.spending = false;
  checkEnd();
}
/* Which tile the pet is charged by and aims at on this board. The
   breed while the board deals it; the tile beside it when it does not,
   so no ability is ever pointed at a colour that is not in play.

   `types` is optional because the level card has to answer this before
   there is a board to ask. Answering it separately is exactly how the
   card came to promise one animal and the board charge on another, so
   there is one of these now and the card calls it. */
function favType(types) {
  const pet = activePet();
  /* the slot the pet is standing in, not its breed index: with the cast
     putting your own first, those are no longer the same number */
  return favTypeFor(pet ? castSlot(pet.breed) : 0,
    types === undefined ? (G.B ? G.B.types : 0) : types);
}
/* "Sniffs out tiles and turns them into what you actually need."

   It used to paint n random tiles the wanted colour and hope three of
   them landed in a line. On a quiet board they did not, and a grown
   pet's whole meter went on a move that cleared nothing — the one
   ability in the game that could visibly do nothing at all.

   It lays a run of three first, chosen where it costs the fewest
   conversions, so the move always clears something; then it spends what
   is left of its budget beside tiles of that colour, which is where the
   next match is. Convertible means an open cell holding an ordinary
   tile: never a basket, never one under frost. */
function snuffleSpots(type, n) {
  const B = G.B;
  const canTake = (r, c) => {
    const cell = openCell(B, r, c);
    return !!(cell && cell.tile && cell.tile.type >= 0 && cell.ice === 0);
  };
  const out = [], seen = new Set();
  const take = (r, c) => {
    const k = r + ':' + c;
    if (out.length >= n || seen.has(k) || !canTake(r, c)) return;
    if (B.cell[r][c].tile.type === type) return;      // already what we want
    seen.add(k); out.push([r, c]);
  };
  /* the cheapest run of three */
  const runs = [];
  eachCell(B, (cell, r, c) => {
    runs.push([[r, c], [r, c + 1], [r, c + 2]]);
    runs.push([[r, c], [r + 1, c], [r + 2, c]]);
  });
  shuffleArr(runs);
  let best = null, bestCost = 1e9;
  runs.forEach(run => {
    let cost = 0;
    for (let i = 0; i < 3; i++) {
      const [r, c] = run[i];
      if (!canTake(r, c)) return;
      if (B.cell[r][c].tile.type !== type) cost++;
    }
    if (cost >= 1 && cost <= n && cost < bestCost) { bestCost = cost; best = run; }
  });
  if (best) best.forEach(([r, c]) => take(r, c));
  /* then next to what is already that colour, then anywhere */
  const near = [], far = [];
  eachCell(B, (cell, r, c) => {
    if (!canTake(r, c) || cell.tile.type === type) return;
    const touches = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
      .some(([r2, c2]) => { const o = openCell(B, r2, c2); return o && o.tile && o.tile.type === type; });
    (touches ? near : far).push([r, c]);
  });
  shuffleArr(near); shuffleArr(far);
  near.concat(far).forEach(([r, c]) => take(r, c));
  return out;
}
function primaryGoalType() {
  const g = G.goals.find(x => x.kind === GK.COLLECT && x.have < x.need);
  if (g) return g.arg;
  return activePet() ? favType() : commonType(G.B);
}
/* Every ability card promises a number — "Pounce · 3 tiles" — so the
   ability has to find that many. This used to take whatever tiles of
   the wanted colour were lying about and then top up from random
   interior cells, giving up on the first one that came back a hole: on
   a board with a few blockers in the middle a grown pet regularly
   pounced once for a card that said three. It fills up from the tiles
   that are actually there now, and only runs short when the board is. */
function pickSpots(type, n) {
  const list = tilesOfType(G.B, type);
  shuffleArr(list);
  const out = list.slice(0, n);
  if (out.length >= n) return out;
  const rest = [];
  eachCell(G.B, (cell, r, c) => {
    if (cell.hole || cell.crate > 0 || cell.ice > 0) return;
    if (!cell.tile || cell.tile.type < 0) return;
    if (cell.tile.type === type) return;              // already taken above
    rest.push([r, c]);
  });
  shuffleArr(rest);
  return out.concat(rest.slice(0, n - out.length));
}
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } }

/* ---------------- win / lose ---------------- */
const isDaily = () => G.n === DAILY_LEVEL;
function goalsMet() {
  return G.goals.every(g => {
    /* brambles are judged by what is left on the board: one that grew
       back is one still to cut, however many have been cut before */
    if (g.kind === GK.BRAMBLE) return brambleCount(G.B) === 0;
    return (g.kind === GK.SCORE ? G.score : g.have) >= g.need;
  });
}
/* A level whose only goal is a score is the one case where the goal and
   the star metric are the same quantity. Ending it the moment the target
   is passed leaves the stars to whatever the last cascade added, so it
   plays out its moves instead: the chip fills, and the rest is what
   decides two stars from three. */
function scoreOnlyLevel() {
  return G.goals.length > 0 && G.goals.every(g => g.kind === GK.SCORE);
}
function checkEnd() {
  if (G.over) return;
  if (goalsMet()) {
    if (scoreOnlyLevel() && G.moves > 0 && !perilOn()) { keepLevel(); return; }      /* keep going for the stars */
    G.over = true; dropLevel(); EV.emit('goal'); finishWin(); return;
  }
  if (perilOn() && perilReached()) {
    G.over = true; G.perilLost = true; G.perilMovesLeft = G.moves;
    dropLevel();
    finishLose();
    return;
  }
  if (G.moves <= 0) {
    G.over = true;
    dropLevel();
    if (scoreOnlyLevel() && goalsMet()) { EV.emit('goal'); finishWin(); } else finishLose();
    return;
  }
  /* still going: this is the board the next launch will find */
  keepLevel();
}

function hardSplash(superHard) {
  if (typeof document === 'undefined') return;
  const wrap = $('#boardWrap');
  if (!wrap) return;
  const old = $('.hardSplash', wrap);
  if (old) old.remove();
  const el = document.createElement('div');
  el.className = 'hardSplash' + (superHard ? ' super' : '');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="hs-ic">' + IC.flame + (superHard ? IC.flame : '') + '</span><b>' +
    (superHard ? T('g_gate') : T('g_hard')) + '</b><small>' + T(superHard ? 'hard_splash_super' : 'hard_splash') + '</small>';
  wrap.appendChild(el);
  say((superHard ? T('g_gate') : T('g_hard')) + '. ' + T(superHard ? 'hard_splash_super' : 'hard_splash'));
  SFX.tension(superHard ? 1 : .6);
  buzz(HAP.no);
  setTimeout(() => el.remove(), reduceMotion() ? 1400 : 2100);
}
/* one entry in the player's form per first attempt (adaptMoves) */
function closeForm(won) {
  if (!G.formOpen) return;
  G.formOpen = false;
  if (scoreOnlyLevel()) return;
  noteForm(won && !(G.extras || 0), G.moves / Math.max(1, G.budget || G.def.moves));
}
async function finishWin() {
  const _ep = levelEpoch();
  G.busy = true;
  closeForm(true);
  track('level_win', { n: G.n, left: G.moves, score: G.score,
    stars: G.starsEarned, chain: G.bestChain, secs: (now() - (G.startedAt || now())) / 1000 });
  SFX.win();
  buzz(HAP.win);
  if (perilOn()) perilWin();
  FX.sweep(G.ox, G.oy, G.boardW, G.boardH, { ttl: .9, col: '#FFFFFF', a: .5 });
  FX.confetti(G.ox + G.boardW / 2, G.oy - 10, G.boardW, G.oy + G.boardH - G.cell * .2, 70);
  FX.punchZoom(1.2);
  const pet = activePet();
  if (pet) { G.petMood = 'happy'; G.petMoodT = 3; petVoice(pet, 1.05); }
  await wait(420);
  if (stale(_ep)) return;
  /* Leftover moves turn into fireworks — a score level has already spent
     its own, which is the point of letting it run on.

     They used to go three at a time, each batch a full cascade at
     playing speed, and the results card arrived 12 to 38 seconds after
     the last move depending on how many moves were left — the better
     the play, the longer the wait. One volley now: every leftover move
     becomes a special at once, lit in a ripple so the eye can count
     them, then the whole lot goes up together and the cascade that
     follows runs at the finale tempo (see pace). A second volley only
     if there were more moves than plain tiles to put them on. A tap on
     the board hurries all of it. */
  G.finale = true;
  G.finaleSkip = false;
  /* a level with a peril is dealt thirty moves it was never meant to
     spend (PERIL.moves): the peril is its clock, so only a handful go up */
  let left = perilOn() ? 0 : G.moves;
  let volley = 0;
  while (left > 0 && volley++ < 2) {
    const spots = [];
    eachCell(G.B, (cell, r, c) => { if (cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && !cell.tile.dying) spots.push([r, c]); });
    if (!spots.length) break;
    shuffleArr(spots);
    const take = Math.min(left, spots.length);
    for (let i = 0; i < take; i++) {
      const [r, c] = spots[i];
      const t = G.B.cell[r][c].tile;
      t.sp = Math.random() < .35 ? SP.BOMB : (Math.random() < .5 ? SP.ROW : SP.COL);
      t.jiggle = 1;
      t.scale = .55;
      if (i < 14) ring(r, c, PAL.accent);
      /* lit one after another rather than all in the same frame */
      if (i < take - 1 && i < 24) await wait(pace(Math.max(18, 260 / take)));
      if (stale(_ep)) return;
    }
    left -= take;
    G.moves = left;
    syncHud();
    SFX.chargeReady();
    await wait(pace(300));
    if (stale(_ep)) return;
    const keys = new Set();
    eachCell(G.B, (cell, r, c) => { if (cell.tile && cell.tile.sp !== SP.NONE) keys.add(r + ':' + c); });
    G.shake = 13;
    G.flash = Math.max(G.flash, .6);
    SFX.bomb();
    await blastWaves(keys, 3, false);
    if (stale(_ep)) return;
    await settleBoard();
    if (stale(_ep)) return;
    await resolveBoard(null);
    if (stale(_ep)) return;
  }
  G.finale = false;
  await wait(360);
  if (stale(_ep)) return;
  /* the board says the level was won. What that looks like is not
     the board's business, and used to be: this called straight into
     the results sheet in 60-ui.js. */
  EV.emit('won');
}
async function finishLose() {
  const _ep = levelEpoch();
  G.busy = true;
  closeForm(false);
  /* `short` is the share of the goal still outstanding: a level
     people lose at 5% is tuned, one they lose at 60% is a wall. */
  const need = G.goals.reduce((a, g) => a + g.need, 0);
  const have = G.goals.reduce((a, g) => a + Math.min(g.have, g.need), 0);
  track('level_lose', { n: G.n, score: G.score, short: need ? 1 - have / need : 0,
    secs: (now() - (G.startedAt || now())) / 1000 });
  SFX.lose();
  buzz(HAP.lose);
  const pet = activePet();
  if (pet) { G.petMood = 'sad'; G.petMoodT = 3; }
  /* the peril takes the animal before the card comes up */
  if (G.perilLost) { G.perilAt = performance.now(); perilLoseSound(); await wait(reduceMotion() ? 400 : 1500); if (stale(_ep)) return; }
  await wait(600);
  if (stale(_ep)) return;
  EV.emit('lost');
}

/* ---------------- render ---------------- */
function gameLoopStart() {
  if (G.running) return;
  G.running = true;
  G.lastT = performance.now();
  const pace = pacer();
  const loop = t => {
    if (!G.running) return;
    G.raf = requestAnimationFrame(loop);
    if (!paced(pace, t)) return;
    const raw = (t - G.lastT) / 1000;
    const dt = Math.min(.05, raw);
    G.lastT = t;
    /* the real gap, before the clamp hides it: the effects layer scales
       itself down on a device that is not keeping up */
    FX.load(raw);
    perfWatch(raw);
    busyWatch(dt);
    renderGame(dt);
  };
  G.raf = requestAnimationFrame(loop);
}
function gameLoopStop() {
  G.running = false;
  if (G.raf) cancelAnimationFrame(G.raf);
  G.raf = null;
}

function renderGame(dt) {
  /* same guard as the room: a board sized against a zero-height layout
     would stay at the minimum cell size until something forced a resize */
  const wrap = $('#boardWrap');
  if (wrap && G.B) {
    const want = boardCellFor(wrap, G.B);
    if (want > 0 && want !== G.cell) layoutBoard();
  }
  const c = G.ctx;
  if (!c || !G.B) return;
  const B = G.B;
  FX.step(dt);
  c.save();
  c.clearRect(0, 0, G.cw, G.ch);
  /* the old shake counter feeds the trauma camera */
  if (G.shake > 0) { FX.shake(Math.min(.55, G.shake * .05)); G.shake = 0; }
  c.translate(G.cw / 2, G.ch / 2);
  camApply(c);
  c.translate(-G.cw / 2, -G.ch / 2);

  /* the tray the board sits in */
  stampTray(c);

  /* cells */
  eachCell(B, (cell, r, c2) => {
    const x = cellX(c2) + G.cell / 2, y = cellY(r) + G.cell / 2;
    if (cell.hole) return;
    drawCellBed(c, x, y, G.cell - 3, cell, (r + c2) % 2 === 0);
    if (cell.mud > 0) {
      /* full cell, so it shows around the tile's rounded corners */
      drawBlocker(c, 'mud', x, y, G.cell, cell.mud);
    }
    if (cell.bram > 0) {
      drawBlocker(c, 'bram', x, y, G.cell, cell.bram);
    }
  });

  /* clip tiles to the board */
  c.save();
  rr(c, G.ox - 4, G.oy - 4, G.boardW + 8, G.boardH + 8, 16);
  c.clip();

  /* tiles */
  const drawT = [];
  eachCell(B, (cell, r, c2) => {
    if (cell.tile) { stepTile(cell.tile, dt); drawT.push({ t: cell.tile, cell, r, c: c2 }); }
  });
  drawT.sort((a, b2) => (a.t.dying ? 1 : 0) - (b2.t.dying ? 1 : 0));
  const tsec = performance.now() / 1000;
  const selKey = G.sel ? G.sel[0] + ':' + G.sel[1] : null;
  drawT.forEach(({ t, cell, r, c: cc }) => {
    /* an explosion nearby shoves the tile off its cell for a beat */
    const d = displace(t.x, t.y);
    const picked = selKey === r + ':' + cc;
    /* a resting board still breathes, a hair, out of phase per tile */
    const bob = (t.tw || t.dying) ? 0 : idleBob(t, tsec);
    const lift = picked ? .10 : 0;
    const px = G.ox + (t.x + d[0]) * G.cell + G.cell / 2;
    let py = G.oy + (t.y + d[1] + bob - lift) * G.cell + G.cell / 2;
    let sc = t.scale * (1 + d[2] * .25) * (picked ? 1.07 : 1);
    let sx = 1, sy = 1, rot = 0;
    let alpha = 1;
    if (t.dying > 0) {
      const k = clamp((t.dying - (t.dieDelay || 0)), 0, 1);
      sc = t.scale * popScale(k);
      alpha = popAlpha(k);
      /* it jumps. popScale() alone swells the tile in place, which is a
         balloon inflating; a hop off the floor with a tilt in it is a
         small animal being pleased with itself. Sine over the first
         two thirds, so it is back down before it fades out. */
      const hop = Math.sin(Math.min(1, k / .66) * Math.PI);
      py -= hop * G.cell * .22;
      rot = Math.sin(k * 9.2) * .10 * (1 - k);
    }
    if (t.jiggle > 0) {
      /* squash on impact, then wobble out — volume stays put, so it
         widens as it flattens instead of just getting smaller */
      const q = Math.sin(t.jiggle * 13) * .17 * t.jiggle;
      sx = 1 + q; sy = 1 - q;
    }
    if (sc <= .01 || alpha <= .01) return;
    /* the shadow it drops into its own cell, and further when lifted */
    if (!t.dying) {
      drawTileShadow(c, G.ox + (t.x + d[0]) * G.cell + G.cell / 2,
        G.oy + (t.y + d[1]) * G.cell + G.cell / 2, G.cell, picked ? 1 : 0);
    }
    c.save();
    c.globalAlpha = alpha;
    c.translate(px, py);
    if (rot) c.rotate(rot);
    c.scale(sc * sx, sc * sy);
    if (t.type === PUP) {
      /* a slot, not a breed: paintPup resolves through the cast now, so
         handing it a breed index shows whoever happens to stand in the
         slot with that number — the basket held a Siamese for a player
         walking a Pug */
      paintPup(c, G.cell * .94, activePet() ? castSlot(activePet().breed) : 0);
    } else {
      /* A tile that has just been matched grins and jumps before it
         goes. The board was a grid of identical polite smiles clearing
         in silence; this is the half-second where the thing you did
         lands, and it costs one more cached sprite per breed. */
      const sp = tileSprite(t.type, t.sp, G.cell * .90, SAVE.settings.marks,
        t.blinkT > 0 && !t.dying, t.dying > 0);
      const w = sp._w;
      c.drawImage(sp, -w / 2, -w / 2, w, w);
      if (t.dying > 0) {
        const dk = clamp(t.dying - (t.dieDelay || 0), 0, 1);
        if (dk < .4) {
          c.save();
          c.globalCompositeOperation = 'lighter';
          c.globalAlpha = (1 - dk / .4) * .75;
          c.drawImage(sp, -w / 2, -w / 2, w, w);
          c.restore();
        }
      } else if (t.sp !== SP.NONE) {
        drawTileFx(c, t.type, t.sp, G.cell * .90, tsec, t.id);
      }
      /* a hungry face: its bowl, and the moves it will wait, which is
         the whole of the mechanic and so is never cached */
      if (t.hungry > 0 && !t.dying) {
        const soon = t.hungry <= 2;
        c.save(); c.translate(-G.cell * .24, G.cell * .27); paintBowl(c, G.cell * .62); c.restore();
        const hr = G.cell * .18, hx = G.cell * .27, hy = -G.cell * .27;
        c.beginPath(); c.arc(hx, hy, hr * (soon ? 1 + Math.sin(tsec * 9) * .08 : 1), 0, Math.PI * 2);
        c.fillStyle = soon ? PAL.rose : rgba('#F6EADA', .96);
        c.fill();
        c.lineWidth = Math.max(1, G.cell * .024);
        c.strokeStyle = rgba('#3A2A18', .45); c.stroke();
        c.fillStyle = soon ? '#FFFFFF' : '#3A2A18';
        c.font = '800 ' + Math.round(G.cell * .25) + 'px Grandstander, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(String(t.hungry), hx, hy + G.cell * .015);
      }
    }
    c.restore();
    /* ice on top */
    if (cell.ice > 0) {
      drawBlocker(c, 'ice', cellX(cc) + G.cell / 2, cellY(r) + G.cell / 2, G.cell * .96);
    }
  });

  /* thorns lie over the tile they have grown across */
  eachCell(B, (cell, r, c2) => {
    if (cell.bram > 0 && cell.tile) {
      drawBlocker(c, 'bramOver', cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell * .96);
    }
  });

  /* muddy cells say so over the tile as well, or the layer is invisible */
  eachCell(B, (cell, r, c2) => {
    if (cell.mud > 0 && cell.tile) {
      drawBlocker(c, 'mudOver', cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell * .96, cell.mud);
    }
  });

  /* a bone shows through the mud it lies under: a thing to dig for has
     to be seen to be there */
  eachCell(B, (cell, r, c2) => {
    if (cell.bone && cell.mud > 0) {
      c.save();
      c.translate(cellX(c2) + G.cell * .30, cellY(r) + G.cell * .72);
      paintBone(c, G.cell * .62);
      c.restore();
    }
  });

  /* crates sit above everything in their cell */
  eachCell(B, (cell, r, c2) => {
    if (cell.crate > 0) {
      drawBlocker(c, 'crate', cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell * .96, cell.crate);
      /* a toy box wears the face it opens to */
      if (cell.crateT) {
        const x = cellX(c2) + G.cell / 2, y = cellY(r) + G.cell / 2;
        c.save();
        c.beginPath(); c.arc(x, y, G.cell * .32, 0, Math.PI * 2);
        c.fillStyle = rgba('#FFF8EC', .94); c.fill();
        c.lineWidth = Math.max(1, G.cell * .03); c.strokeStyle = rgba('#3A2416', .55); c.stroke();
        const sp = tileSprite(cell.crateT - 1, SP.NONE, G.cell * .58, SAVE.settings.marks, false, false);
        c.drawImage(sp, x - sp._w / 2, y - sp._w / 2, sp._w, sp._w);
        c.restore();
      }
    }
    /* a mouse, on the corner of its tile so the tile can still be read;
       it hops from where it was for a fifth of a second after a move */
    if (cell.mouse) {
      let mx = cellX(c2) + G.cell * .70, my = cellY(r) + G.cell * .30;
      const hop = G.mouseHops && G.mouseHops[r + ':' + c2];
      if (hop) {
        const k = clamp((performance.now() - hop.t0) / 200, 0, 1);
        if (k < 1) {
          const e2 = 1 - (1 - k) * (1 - k);
          mx += (hop.c - c2) * G.cell * (1 - e2);
          my += (hop.r - r) * G.cell * (1 - e2) - Math.sin(k * Math.PI) * G.cell * .22;
        }
      }
      c.save();
      c.translate(mx, my + Math.sin(tsec * 5 + r * 1.7 + c2) * G.cell * .015);
      /* a pale disc behind it: grey on a purple tile at forty pixels was
         a smudge, seen on the first screenshot of level 201 */
      c.beginPath(); c.arc(0, G.cell * .02, G.cell * .27, 0, Math.PI * 2);
      c.fillStyle = rgba('#FFF8EC', .9); c.fill();
      c.lineWidth = Math.max(1, G.cell * .028); c.strokeStyle = rgba('#3A2416', .5); c.stroke();
      paintMouse(c, G.cell * .84);
      c.restore();
    }
    /* Molehills, and the number that makes them worth caring about.

       The mound is a cached sprite; the count is not, because it changes
       every move and is the entire point. It sits in a pale disc so it
       reads against turned earth, and it goes warm on the last move
       before something is pushed up — the one frame where a player
       should feel like doing something about it. */
    if (cell.mole > 0) {
      const x = cellX(c2) + G.cell / 2, y = cellY(r) + G.cell / 2;
      drawBlocker(c, 'mole', x, y, G.cell * .96, cell.mole);
      const left = cell.moleT;
      const soon = left <= 1;
      const rr = G.cell * .17;
      c.save();
      c.beginPath(); c.arc(x, y + G.cell * .22, rr, 0, Math.PI * 2);
      c.fillStyle = soon ? PAL.accent : rgba('#F6EADA', .92);
      c.fill();
      c.lineWidth = Math.max(1, G.cell * .022);
      c.strokeStyle = rgba('#3A2A18', soon ? .5 : .3); c.stroke();
      c.fillStyle = soon ? inkOn(PAL.accent) : '#3A2A18';
      c.font = '800 ' + Math.round(G.cell * .24) + 'px Grandstander, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(left), x, y + G.cell * .235);
      c.restore();
    }
  });

  /* selection + hint */
  if (G.sel) {
    const [r, c2] = G.sel;
    drawSelectRing(c, cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell, tsec, PAL.accent);
  }
  /* keyboard cursor: a dashed square that is clearly not the selection */
  if (G.keyMode && G.cursor) {
    const [r, c2] = G.cursor;
    c.save();
    c.strokeStyle = PAL.text;
    c.globalAlpha = .55 + Math.sin(tsec * 4) * .2;
    c.lineWidth = Math.max(2, G.cell * .05);
    c.setLineDash([G.cell * .18, G.cell * .12]);
    rr(c, cellX(c2) + 3, cellY(r) + 3, G.cell - 6, G.cell - 6, G.cell * .26);
    c.stroke();
    c.restore();
  }
  if (G.guide && G.guide.move && !G.busy && !G.over) drawGuideVeil(c, G.guide, tsec);
  if (G.hint && !G.busy && !G.over) {
    G.hint.forEach(([r, c2]) => {
      drawHintRing(c, cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell, tsec, PAL.sage);
    });
    /* on the first three levels the hint is performed, not just marked */
    if (G.n > 0 && G.n <= 3) drawGuide(c, G.hint, tsec);
  }
  if (G.armedFirst) {
    const [r, c2] = G.armedFirst;
    drawSelectRing(c, cellX(c2) + G.cell / 2, cellY(r) + G.cell / 2, G.cell, tsec, PAL.rose);
  }

  /* beams */
  G.beams = G.beams.filter(b => {
    b.life += dt;
    const k = b.life / b.max;
    if (k >= 1) return false;
    const a = Math.sin(k * Math.PI);
    c.save();
    c.globalAlpha = a * .8;
    const grad = b.dir === 'h'
      ? c.createLinearGradient(G.ox, 0, G.ox + G.boardW, 0)
      : c.createLinearGradient(0, G.oy, 0, G.oy + G.boardH);
    grad.addColorStop(0, rgba(PAL.accent, 0));
    grad.addColorStop(.5, '#FFFFFF');
    grad.addColorStop(1, rgba(PAL.accent, 0));
    c.fillStyle = grad;
    const thick = G.cell * (.2 + a * .5);
    if (b.dir === 'h') c.fillRect(G.ox, cellY(b.r) + G.cell / 2 - thick / 2, G.boardW, thick);
    else c.fillRect(cellX(b.c) + G.cell / 2 - thick / 2, G.oy, thick, G.boardH);
    c.restore();
    return true;
  });
  c.restore(); /* end clip */

  /* "here it is": the specials the player bought, or the run and the pet
     gave, ring gold three times once the board has dealt in. A rocket
     drawn on a tile among sixty-four is easy to miss, and a thing paid
     for that cannot be found reads as a thing not given. */
  if (G.giftShow > 0 && !G.busy && G.giftCells && !G.guide) {
    G.giftShow -= dt; G.giftBeat -= dt;
    if (G.giftBeat <= 0) {
      G.giftBeat = .8;
      G.giftCells.forEach(([r, cc]) => { const cl = G.B.cell[r] && G.B.cell[r][cc]; if (cl && cl.tile && cl.tile.sp) ring(r, cc, '#FFC94D'); });
    }
  }
  /* rings */
  G.rings = G.rings.filter(rg => {
    rg.life += dt;
    const k = rg.life / rg.max;
    if (k >= 1) return false;
    c.save();
    c.globalAlpha = (1 - k) * .8;
    c.strokeStyle = rg.col; c.lineWidth = G.cell * .12 * (1 - k) + 1.5;
    c.beginPath();
    c.arc(rg.x, rg.y, G.cell * (.25 + k * 1.1), 0, Math.PI * 2);
    c.stroke();
    c.restore();
    return true;
  });
  /* particles */
  G.particles = G.particles.filter(p => {
    p.life += dt;
    const k = p.life / p.max;
    if (k >= 1) return false;
    p.x += p.vx; p.y += p.vy;
    p.vy += G.cell * .012;
    p.vx *= .985;
    c.save();
    c.globalAlpha = 1 - k * k;
    c.fillStyle = p.col;
    if (p.shape === 'star') {
      c.translate(p.x, p.y); c.rotate(p.life * 7);
      c.fillRect(-p.size / 2, -p.size / 6, p.size, p.size / 3);
      c.fillRect(-p.size / 6, -p.size / 2, p.size / 3, p.size);
    } else {
      c.beginPath(); c.arc(p.x, p.y, p.size * (1 - k * .55), 0, Math.PI * 2); c.fill();
    }
    c.restore();
    return true;
  });
  /* the physics layer draws last: debris, sparks, floating numbers.
     One pass, not one per blend mode — the pool is scanned once and
     the composite flips per particle. */
  FX.draw(c);
  FX.drawBands(c);
  /* the pet lands on top of the debris it just made, under the numbers */
  stepLeap(dt);
  drawLeap(c);
  FX.drawText(c);

  /* the last few moves get warmer and start to breathe */
  if (!G.over && G.moves <= 3 && G.moves > 0) {
    const beat = (performance.now() / 1000) % 1.1;
    c.save();
    c.globalAlpha = .10 + .10 * Math.max(0, Math.sin(beat / 1.1 * Math.PI));
    const vg = c.createRadialGradient(G.cw / 2, G.ch / 2, Math.min(G.cw, G.ch) * .3,
      G.cw / 2, G.ch / 2, Math.max(G.cw, G.ch) * .7);
    vg.addColorStop(0, rgba(PAL.rose, 0));
    vg.addColorStop(1, rgba(PAL.rose, 1));
    c.fillStyle = vg;
    c.fillRect(0, 0, G.cw, G.ch);
    c.restore();
  }

  /* white flash on the big ones */
  if (G.flash > 0) {
    c.save();
    /* reduced motion took the shake and the zoom out and left the
       full-board white flash in; with it on, the flash is a glow */
    c.globalAlpha = G.flash * (reduceMotion() ? .08 : .5);
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, G.cw, G.ch);
    c.restore();
    G.flash = Math.max(0, G.flash - dt * 2.2);
  }
  c.restore();

  /* idle hint. Sooner on the opening levels: a person who has never
     played this has stopped because they do not know what a move looks
     like yet, and five seconds of that is a first session ending. */
  if (G.guide && !G.busy && !G.over) {
    /* the led move is there at once and stays until it is played */
    if (!G.guide.move) { G.guide.move = bestHint(); G.guide.at = performance.now() / 1000; }
    if (!G.guide.move) G.guide = null;       /* a board with no move: shuffled under us; let it be */
    else { G.hint = G.guide.move; G.hintAt = G.guide.at; }
  } else if (!G.busy && !G.over) {
    G.hintT += dt;
    if (G.hintT > (G.n > 0 && G.n <= 5 ? 3 : 5) && !G.hint) { G.hint = bestHint(); G.hintAt = performance.now() / 1000; }
  } else { G.hint = null; }

  drawCompanion(dt);
  perilTick(dt);
  drawPeril(dt);
}

/* The best move on the board, not a move on the board.

   A player who has stopped for five seconds has stopped because they
   cannot see anything. Pointing them at a plain three while a five sits
   two rows down is worse than useless: it is the game telling them that
   what they could not find is all there was.

   Every legal swap is tried on the real board and put straight back —
   findMatches() does not mutate, and the swap is undone before anything
   else can see it. Scored by how much it clears, with a special worth
   more than its size and anything touching a goal worth more again.
   Sixty-odd swaps once, five seconds after the player went quiet. */
function hintScore(a, b) {
  const ca = G.B.cell[a[0]][a[1]], cb = G.B.cell[b[0]][b[1]];
  if (!ca || !cb || !ca.tile || !cb.tile) return -1;
  /* two specials together, or anything with a rainbow, beats any match */
  if (ca.tile.sp === SP.RAIN || cb.tile.sp === SP.RAIN) return 200;
  if (ca.tile.sp !== SP.NONE && cb.tile.sp !== SP.NONE) return 180;
  let best = 0, wanted = 0;
  const collect = G.goals.filter(g => g.kind === GK.COLLECT && g.have < g.need).map(g => g.arg);
  const open = k => G.goals.some(g => g.kind === k && g.have < g.need);
  const want = { bramble: open(GK.BRAMBLE), mole: open(GK.MOLE), rescue: open(GK.RESCUE) };
  /* The swap happens on the live board, so putting it back is not
     optional and not conditional. Anything thrown in between would
     otherwise leave two tiles transposed with no move having been made. */
  swapTiles(G.B, a, b);
  try {
    findMatches(G.B).forEach(run => {
      /* A group from findMatches carries maxH and maxV, never `len`.
         This read `run.len`, which is undefined, so `best` stayed at
         zero and the shape bonus below never fired: for as long as the
         hint has existed it has pointed at a plain three while a four
         or a five sat elsewhere on the board — exactly the failure the
         comment above says it was written to avoid. Found by following
         the hint move for move through level one and losing at 26/34. */
      /* a square makes a paw: between a three and a four */
      const len = Math.max(run.maxH || 0, run.maxV || 0, run.sq ? 3.5 : 0);
      if (len > best) best = len;
      run.cells.forEach(([r2, c2]) => {
        const cell = openCell(G.B, r2, c2);
        if (!cell) return;
        if (cell.mud) wanted += 3;
        if (cell.tile && collect.indexOf(cell.tile.type) >= 0) wanted += 1;
        /* The hint knew three goals — collect, mud, crate — and pointed
           at any tidy three on every other kind of board. Followed move
           for move on a phone, it lost level 14 at 11 of 18 brambles,
           a level the solver clears every time. The four it did not
           know are weighted as test/_solver.js's human policy weighs
           them, since that is the player every budget was fitted to. */
        if (want.bramble && cell.bram > 0) wanted += 4;
        /* and the four the run holds back, by the same weights */
        if (cell.bone && cell.mud > 0) wanted += 5;
        if (cell.mouse) wanted += 9;
        if (cell.tile && cell.tile.hungry > 0) wanted += cell.tile.hungry <= 3 ? 14 : 7;
        const runType = cell.tile ? cell.tile.type : -1;
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(d => {
          const nb = G.B.cell[r2 + d[0]] && G.B.cell[r2 + d[0]][c2 + d[1]];
          if (!nb || nb.hole) return;
          /* a match beside a crate is what breaks the crate. This read
             openCell, which answers null for a crate cell, so the bonus
             had never once fired. */
          if (nb.crate && crateOpens(nb, runType)) wanted += 2;
          if (want.mole && nb.mole > 0) wanted += 4;
          /* a basket rides down on whatever is cleared beneath it */
          if (want.rescue && d[0] === -1 && nb.tile && nb.tile.type === PUP) wanted += 6;
        });
      });
    });
  } finally {
    swapTiles(G.B, a, b);
  }
  /* four and five in a row make specials, which are worth more than the
     one extra tile they clear */
  const shape = best >= 5 ? 40 : best >= 4 ? 18 : best;
  return shape + wanted;
}
/* The hint is due now. The tutorial card has just closed on a board the
   player has never touched, and the idle wait is for somebody who has
   stopped, not somebody who has not started. */
function nudgeHint() {
  if (!G.over) G.hintT = 99;
}

/* The hint, performed: a hand presses the first tile, slides it onto
   the second, lets go, and does it again. Two seconds a cycle, held at
   the start so the eye finds the hand before it moves. With motion
   reduced it rests at the midpoint, pressed, which still says which
   two tiles and which way. */
function drawGuide(c, hint, tsec) {
  const [a, b] = hint;
  const ax = cellX(a[1]) + G.cell / 2, ay = cellY(a[0]) + G.cell / 2;
  const bx = cellX(b[1]) + G.cell / 2, by = cellY(b[0]) + G.cell / 2;
  const cycle = 2, k = ((tsec - G.hintAt) % cycle) / cycle;
  let u, press, alpha = 1;
  if (k < .24) { u = 0; press = k / .24; }
  else if (k < .64) { u = (k - .24) / .4; u = u * u * (3 - 2 * u); press = 1; }
  else if (k < .82) { u = 1; press = 1 - (k - .64) / .18; }
  else { u = 1; press = 0; alpha = 1 - (k - .82) / .18; }
  if (reduceMotion()) { u = .5; press = 1; alpha = 1; }
  drawGuideHand(c, ax + (bx - ax) * u + G.cell * .04, ay + (by - ay) * u + G.cell * .06, G.cell * .92, press, alpha);
}

/* The led move (G.guide, see startLevel): everything but the two tiles
   goes dark, the two are held in a lit pill, and one line of words sits
   on the dark part of the board away from them. On the first-run
   screenshot the hint was a pale ring the width of a tile line on a
   7x7 of bright faces, with three booster buttons below it; this is the
   one thing on the screen. A wrong swipe makes the pill flash and the
   words shake, rather than nothing happening. */
function drawGuideVeil(c, gd, tsec) {
  const [a, b] = gd.move;
  const s = G.cell;
  const x0 = cellX(0), y0 = cellY(0), w = G.B.w * s, h = G.B.h * s;
  const px = cellX(Math.min(a[1], b[1])) + s * .04, py = cellY(Math.min(a[0], b[0])) + s * .04;
  const pw = (Math.abs(a[1] - b[1]) + 1) * s - s * .08, ph = (Math.abs(a[0] - b[0]) + 1) * s - s * .08;
  const since = tsec - gd.at;
  const fade = reduceMotion() ? 1 : Math.min(1, since / .35);
  const nudge = gd.nudge ? Math.max(0, 1 - (tsec - gd.nudge) / .6) : 0;
  c.save();
  /* the dark, with the pill cut out of it: both outlines in one path
     (rr starts a path of its own, so it cannot draw the pair) */
  const outline = (x, y, ww, hh, r) => {
    r = Math.min(r, ww / 2, hh / 2);
    c.moveTo(x + r, y);
    c.arcTo(x + ww, y, x + ww, y + hh, r); c.arcTo(x + ww, y + hh, x, y + hh, r);
    c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + ww, y, r);
    c.closePath();
  };
  c.beginPath();
  outline(x0 - s * .06, y0 - s * .06, w + s * .12, h + s * .12, s * .3);
  outline(px, py, pw, ph, s * .26);
  c.fillStyle = rgba('#120C06', .62 * fade);
  c.fill('evenodd');
  /* the pill's edge, warm, breathing; red for a moment after a wrong swipe */
  const breathe = reduceMotion() ? .7 : .55 + .35 * Math.sin(tsec * 4.2);
  c.lineWidth = Math.max(2, s * .07);
  c.strokeStyle = nudge > 0 ? rgba('#E8604C', .5 + .5 * nudge) : rgba('#FFD36B', breathe * fade);
  rr(c, px, py, pw, ph, s * .26); c.stroke();
  /* the words: on the half of the board the move is not in */
  const isRocket = [a, b].some(([r, c2]) => { const t = G.B.cell[r][c2].tile; return t && (t.sp === SP.ROW || t.sp === SP.COL); });
  const text = T(isRocket ? 'guide_fire' : 'guide_swap');
  const fs = Math.max(13, Math.round(s * .34));
  c.font = '800 ' + fs + 'px Grandstander, sans-serif';
  const maxW = w * .86;
  const words = text.split(' '), lines = [];
  let line = '';
  words.forEach(wd => {
    const t = line ? line + ' ' + wd : wd;
    if (c.measureText(t).width > maxW && line) { lines.push(line); line = wd; } else line = t;
  });
  if (line) lines.push(line);
  const lh = fs * 1.22;
  const bw = Math.min(w * .94, Math.max(...lines.map(l => c.measureText(l).width)) + fs * 1.6);
  const bh = lines.length * lh + fs * .9;
  const moveMid = (Math.min(a[0], b[0]) + Math.max(a[0], b[0]) + 1) / 2;
  const below = moveMid < G.B.h / 2;
  let by = below ? py + ph + s * .55 : py - s * .55 - bh;
  by = Math.max(y0 + s * .1, Math.min(y0 + h - bh - s * .1, by));
  const shake = nudge > 0 && !reduceMotion() ? Math.sin((tsec - gd.nudge) * 48) * s * .08 * nudge : 0;
  const bx = x0 + (w - bw) / 2 + shake;
  c.globalAlpha = fade;
  c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = s * .2; c.shadowOffsetY = s * .06;
  c.fillStyle = '#FFF3E4';
  rr(c, bx, by, bw, bh, s * .24); c.fill();
  c.shadowColor = 'transparent';
  c.lineWidth = Math.max(1.5, s * .04); c.strokeStyle = '#2A2118';
  rr(c, bx, by, bw, bh, s * .24); c.stroke();
  c.fillStyle = '#2A2118';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, bx + bw / 2, by + fs * .45 + lh * (i + .5)));
  c.restore();
}
/* Is this swap the one being led? Either way round. */
function guideAllows(a, b) {
  const m = G.guide && G.guide.move;
  if (!m) return true;
  const same = (p, q) => p[0] === q[0] && p[1] === q[1];
  return (same(a, m[0]) && same(b, m[1])) || (same(a, m[1]) && same(b, m[0]));
}
function guideRefuse() {
  if (G.guide) G.guide.nudge = performance.now() / 1000;
  G.badSwaps = (G.badSwaps || 0) + 1;
  SFX.bad(); buzz(HAP.no);
}

function bestHint() {
  const moves = allMoves(G.B);
  if (!moves.length) return null;
  let best = null, bestScore = -1;
  moves.forEach(m => {
    const v = hintScore(m[0], m[1]);
    if (v > bestScore) { bestScore = v; best = m; }
  });
  return best;
}

/* the pet on the rail, watching */
function drawCompanion(dt) {
  /* Every other frame. The face is fourteen gradients on a fifty-pixel
     canvas, and at sixty a second it was the most expensive still thing
     on the play screen; at thirty, a bob of a pixel and a blink read no
     differently. The skipped frame's time is carried forward, so the
     blink clock keeps true time. The pet's own move is the one moment
     the face is fast, and it is drawn every frame. */
  G.compDt = (G.compDt || 0) + dt;
  G.compFrame = (G.compFrame || 0) + 1;
  if ((G.compFrame & 1) && G.petMood !== 'act') return;
  dt = G.compDt; G.compDt = 0;
  const c = G.compCtx;
  const pet = activePet();
  if (!c || !pet) return;
  c.clearRect(0, 0, 50, 50);
  G.blinkT -= dt;
  if (G.blinkT < 0) { G.blink = 1; G.blinkT = rnd(2.2, 5.4); }
  if (G.blink > 0) G.blink = Math.max(0, G.blink - dt * 7);
  if (G.petMoodT > 0) G.petMoodT -= dt; else G.petMood = 'idle';
  /* It answers the board as the rescue animal does (perilFace): a
     cascade of three or more is a laugh, and with three moves or fewer
     left on a level still being played it glances up worried, half a
     second in every two or so. It had a face for winning, losing and its
     own move, and for the whole of the level between it smiled. */
  if ((G.chain || 0) >= 3 && G.chain > (G.compChain || 0) && G.petMood === 'idle') { G.petMood = 'happy'; G.petMoodT = .9; }
  G.compChain = G.chain || 0;
  const tight = !G.over && !perilOn() && G.moves > 0 && G.moves <= 3 && G.petMood === 'idle';
  G.compGlance = (G.compGlance === undefined ? 1 : G.compGlance) - dt;
  if (G.compGlance < -.5) G.compGlance = 1.4 + Math.random() * 1.2;
  const worried = tight && G.compGlance < 0;
  const t = performance.now() / 1000;
  const spec = specOfPet(pet);
  const ready = G.charge >= 100;
  let bob = Math.sin(t * 2.1) * 1.1;
  let tilt = Math.sin(t * .7) * .02;
  let mouth = 'smile';
  if (G.petMood === 'happy' || ready) { bob = Math.abs(Math.sin(t * 7)) * -3.4; mouth = 'open'; }
  if (G.petMood === 'act') { bob = -4; mouth = 'open'; tilt = Math.sin(t * 9) * .06; }
  if (G.petMood === 'sad') { bob = 2; tilt = .16; }
  if (worried) tilt += .06;
  c.save();
  /* 28 at 30 filled the fifty-pixel box, and a laugh's hop (bob -3.4)
     took the ears off at the top */
  c.translate(25, 31 + bob);
  c.rotate(tilt);
  drawFace(c, spec, 25, {
    /* shut while the blink is past its first third: the old test held it
       shut for 17 ms, under one frame at the thirty this is drawn at, so
       the rail pet had in practice never blinked */
    blink: G.blink > .3 ? 1 : 0,
    mood: G.petMood === 'sad' || worried ? 'scared' : '',
    mouth,
    eyeDir: [clamp(Math.sin(t * .9) * 1.4, -1, 1), G.petMood === 'sad' ? .6 : .25]
  });
  c.restore();
}

/* ---------------- input ---------------- */
function boardPos(ev) {
  const cv = $('#board');
  const rect = cv.getBoundingClientRect();
  const x = (ev.clientX - rect.left) - G.ox;
  const y = (ev.clientY - rect.top) - G.oy;
  const c = Math.floor(x / G.cell), r = Math.floor(y / G.cell);
  if (r < 0 || c < 0 || r >= G.B.h || c >= G.B.w) return null;
  return [r, c, x, y];
}
/* ============================================================
   Keyboard play

   The board is a canvas, so none of it is reachable by tab or readable
   by a screen reader on its own. This gives it a cursor, a spoken
   description of whatever the cursor is on, and a running commentary of
   moves left, score and goals.

   Arrows move · Enter/Space picks up · arrow then swaps · Escape drops
   H hint · P pet ability · S read the state out
   ============================================================ */

let sayTimer = null;
function say(text, assertive) {
  const el = $(assertive ? '#liveAssertive' : '#live');
  if (!el) return;
  /* the same string twice running is not re-announced unless it changes,
     so a space is toggled on the end to force it */
  clearTimeout(sayTimer);
  sayTimer = setTimeout(() => {
    el.textContent = (el.textContent === text) ? text + ' ' : text;
  }, 30);
}

/* what is in a cell, in words */
function describeCell(r, c) {
  const B = G.B;
  if (!B || r < 0 || c < 0 || r >= B.h || c >= B.w) return T('a11y_hole');
  const cell = B.cell[r][c];
  if (cell.hole) return T('a11y_hole');
  if (cell.crate > 0) return T('a11y_crate', { n: cell.crate });
  const t = cell.tile;
  let what;
  if (!t) what = T('a11y_empty');
  else if (t.type === PUP) what = T('a11y_basket');
  else if (t.sp === SP.RAIN) what = T('a11y_rainbow');
  else {
    what = breedName(t.type);
    if (t.sp === SP.ROW) what = T('a11y_rocket_h', { what });
    else if (t.sp === SP.COL) what = T('a11y_rocket_v', { what });
    else if (t.sp === SP.BOMB) what = T('a11y_bomb', { what });
    else if (t.sp === SP.PAW) what = T('a11y_paw', { what });
  }
  const extra = [];
  if (cell.ice > 0) extra.push(T('a11y_ice'));
  if (cell.mud > 0) extra.push(T('a11y_mud', { n: cell.mud }));
  if (cell.bram > 0) extra.push(T('a11y_bramble'));
  if (cell.mole > 0) extra.push(T('a11y_mole', { n: cell.moleT }));
  return what + (extra.length ? ', ' + extra.join(', ') : '');
}
function sayCell(r, c) {
  if (!G.B) return;
  say(T('a11y_cell', {
    what: describeCell(r, c),
    r: r + 1, rows: G.B.h, c: c + 1, cols: G.B.w
  }));
}
function goalWords() {
  return G.goals.map(g => {
    let label;
    if (g.kind === GK.SCORE) label = T('g_score');
    else if (g.kind === GK.COLLECT) label = breedName(g.arg);
    else if (g.kind === GK.CRATE) label = T('goal_crate', { n: g.need });
    else if (g.kind === GK.MUD) label = T('goal_mud', { n: g.need });
    else if (g.kind === GK.BRAMBLE) label = T('goal_bramble', { n: g.need });
    /* a molehill goal fell through to the rescue line and was read out
       as pups to walk home */
    else if (g.kind === GK.MOLE) label = T('goal_mole', { n: g.need });
    else label = T('goal_rescue', { n: g.need });
    const have = g.kind === GK.SCORE ? G.score : g.have;
    return T('a11y_goal_line', { label, have: fmt(Math.min(have, g.need)), need: fmt(g.need) });
  }).join('. ');
}
function sayState(assertive) {
  say(T('a11y_state', { moves: G.moves, score: fmt(G.score), goals: goalWords() }), assertive);
}

/* the first open cell at or after a position, walking in one direction */
function nextOpen(r, c, dr, dc) {
  const B = G.B;
  for (let i = 0; i < Math.max(B.w, B.h); i++) {
    r += dr; c += dc;
    if (r < 0 || c < 0 || r >= B.h || c >= B.w) return null;
    if (openCell(B, r, c)) return [r, c];
  }
  return null;
}
function firstOpen() {
  const B = G.B;
  for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) if (openCell(B, r, c)) return [r, c];
  return null;
}

function onBoardKey(ev) {
  if (!G.B || G.over) return;
  /* a sheet is over the board: the keys belong to it, not to us */
  if (sheetIsOpen()) return;
  const k = ev.key;
  const dirs = {
    ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
    w: [-1, 0], s: [1, 0], a: [0, -1], d: [0, 1],
    W: [-1, 0], S: [1, 0], A: [0, -1], D: [0, 1]
  };

  /* keys that work whether or not a cursor is up */
  if (k === 'h' || k === 'H') {
    ev.preventDefault();
    const moves = allMoves(G.B);
    if (!moves.length) { say(T('g_shuffle')); return; }
    G.hint = pick(moves);
    G.hintT = 0;
    const [a] = G.hint;
    G.cursor = [a[0], a[1]];
    G.keyMode = true;
    sayCell(a[0], a[1]);
    return;
  }
  if (k === 'p' || k === 'P') {
    ev.preventDefault();
    if (G.charge >= 100) firePetAbility();
    else say(chargeHint(activePet()).replace(/<[^>]*>/g, ''));
    return;
  }
  if (k === 'S' && ev.shiftKey) { ev.preventDefault(); sayState(true); return; }
  if (k === '?' || (k === '/' && ev.shiftKey)) { ev.preventDefault(); keyboardHelp(); return; }

  if (!dirs[k] && k !== 'Enter' && k !== ' ' && k !== 'Escape' && k !== 'Spacebar') return;
  ev.preventDefault();
  if (G.busy) return;

  /* first keypress puts the cursor on the board */
  if (!G.cursor) {
    G.cursor = firstOpen();
    G.keyMode = true;
    if (G.cursor) sayCell(G.cursor[0], G.cursor[1]);
    return;
  }
  G.keyMode = true;
  const [cr, cc] = G.cursor;

  if (k === 'Escape') {
    if (G.sel) { G.sel = null; say(T('a11y_dropped')); SFX.tap(); }
    return;
  }
  if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
    const cell = openCell(G.B, cr, cc);
    if (!cell || !cell.tile) { SFX.bad(); return; }
    if (G.sel && G.sel[0] === cr && G.sel[1] === cc) {
      G.sel = null; say(T('a11y_dropped')); SFX.tap(); return;
    }
    if (G.sel) {                       /* second pick: swap if adjacent */
      const d = Math.abs(G.sel[0] - cr) + Math.abs(G.sel[1] - cc);
      if (d === 1) { attemptKeySwap(G.sel, [cr, cc]); return; }
    }
    if (cell.ice > 0 || cell.tile.type === PUP) { SFX.bad(); say(T('a11y_nomatch')); return; }
    G.sel = [cr, cc];
    SFX.select();
    say(T('a11y_picked', { what: describeCell(cr, cc) }));
    return;
  }

  const [dr, dc] = dirs[k];
  /* with a tile in hand an arrow means "swap that way" */
  if (G.sel && G.sel[0] === cr && G.sel[1] === cc) {
    const target = [cr + dr, cc + dc];
    if (!openCell(G.B, target[0], target[1])) { SFX.bad(); say(T('a11y_edge')); return; }
    attemptKeySwap([cr, cc], target);
    return;
  }
  const nxt = nextOpen(cr, cc, dr, dc);
  if (!nxt) { SFX.bad(); say(T('a11y_edge')); return; }
  G.cursor = nxt;
  SFX.tap();
  sayCell(nxt[0], nxt[1]);
}

async function attemptKeySwap(a, b) {
  const _ep = levelEpoch();
  const before = G.moves;
  G.cursor = [b[0], b[1]];
  await tryMove(a, b);
  if (stale(_ep)) return;
  G.sel = null;
  if (G.moves === before && !G.over) say(T('a11y_nomatch'));
  else if (!G.over) sayState();
}

function keyboardHelp() {
  const m = modal(
    '<h2>' + T('a11y_help_t') + '</h2>' +
    '<p style="text-align:left">' + T('a11y_help') + '</p>' +
    '<button class="btn primary wide" id="khOk">' + T('ok') + '</button>'
  );
  $('#khOk', m.el).addEventListener('click', m.close);
}

function bindBoard() {
  const cv = $('#board');
  let start = null, moved = false;

  const down = ev => {
    /* a tap during the fireworks is somebody who has seen enough */
    if (G.finale) { G.finaleSkip = true; return; }
    /* Every touch of a new player's first board is counted, and the
       first one is told, busy or not: on 17 Dec the events could not say
       whether the five who never moved had touched the board at all. */
    if (G.B && G.n === 1 && !(SAVE.stars && SAVE.stars[1])) {
      G.touches = (G.touches || 0) + 1;
      if (G.touches === 1) track('first_touch', { sec: Math.round((now() - G.startedAt) / 1000), busy: G.busy ? 1 : 0, over: G.over ? 1 : 0, guide: G.guide ? 1 : 0 });
    }
    if (G.busy || G.over || !G.B) return;
    audioResume();
    const p = boardPos(ev);
    if (!p) return;
    /* capture keeps a drag alive if the finger leaves the canvas, but it
       throws if the pointer has already been released — and this is the
       first line of the handler, so an exception here would swallow the
       whole interaction */
    try { cv.setPointerCapture && cv.setPointerCapture(ev.pointerId); } catch (e) { /* no live pointer */ }
    start = { r: p[0], c: p[1], x: ev.clientX, y: ev.clientY };
    moved = false;
    if (!G.guide) { G.hintT = 0; G.hint = null; }

    if (G.armed === 'hammer') { useHammer(p[0], p[1]); start = null; return; }
    if (G.armed === 'swap') {
      if (!G.armedFirst) {
        if (openCell(G.B, p[0], p[1]) && G.B.cell[p[0]][p[1]].tile) { G.armedFirst = [p[0], p[1]]; SFX.select(); }
      } else {
        const a = G.armedFirst, b = [p[0], p[1]];
        if (a[0] === b[0] && a[1] === b[1]) { G.armedFirst = null; }
        else if (canSwap(G.B, a, b)) useFreeSwap(a, b);
        else SFX.bad();
      }
      start = null; return;
    }
    const cell = openCell(G.B, p[0], p[1]);
    if (!cell || !cell.tile) return;
    if (G.sel && (Math.abs(G.sel[0] - p[0]) + Math.abs(G.sel[1] - p[1])) === 1) {
      if (guideAllows(G.sel, [p[0], p[1]])) tryMove(G.sel, [p[0], p[1]]);
      else { G.sel = null; guideRefuse(); }
      start = null;
      return;
    }
    /* while a move is led, only its two tiles can be picked up */
    if (G.guide && G.guide.move && !G.guide.move.some(q => q[0] === p[0] && q[1] === p[1])) {
      G.sel = null; start = { r: p[0], c: p[1], x: ev.clientX, y: ev.clientY, refused: true };
      return;
    }
    G.sel = [p[0], p[1]];
    SFX.tap();
  };
  const move = ev => {
    if (!start || G.busy || G.over) return;
    const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
    const th = Math.max(12, G.cell * .34);
    if (!moved && (Math.abs(dx) > th || Math.abs(dy) > th)) {
      moved = true;
      let b;
      if (Math.abs(dx) > Math.abs(dy)) b = [start.r, start.c + (dx > 0 ? 1 : -1)];
      else b = [start.r + (dy > 0 ? 1 : -1), start.c];
      if (start.refused || !guideAllows([start.r, start.c], b)) guideRefuse();
      else if (openCell(G.B, b[0], b[1])) tryMove([start.r, start.c], b);
      else SFX.bad();
      start = null;
    }
  };
  const up = () => {
    /* a tap on a tile the led move is not about: say so on release, so
       a drag that turns out to be the right one is not refused first */
    if (start && start.refused && !moved) guideRefuse();
    start = null;
  };
  cv.addEventListener('keydown', onBoardKey);
  /* a pointer press hides the keyboard cursor again */
  cv.addEventListener('pointerdown', () => { G.keyMode = false; });
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  $('#companion').addEventListener('click', () => {
    audioResume();
    if (G.charge >= 100) firePetAbility();
    else { const p = activePet(); if (p) { petVoice(p, .95); toast(chargeHint(p), 'paw'); } }
  });
}
