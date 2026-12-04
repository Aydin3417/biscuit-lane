/* The rules, played through the real 40-game.js rather than a copy.

   Every other headless harness here carries its own resolve loop, and
   that is how the molehill goal shipped broken: the solver's counter had
   a `mole` field and the game's did not, so every test said level 76
   was fine while no player could win it. This loads the game's own file
   with the document stubbed out and plays moves through tryMove, so what
   it checks is what a player gets.

     node test/game-rules.js
*/
/* the stubs and the loading live in test/_game.js, shared with
   test/all-levels.js, which plays every level through the same file */
const { ctx, run, vm } = require('./_game.js').loadGame();

/* A board the test controls. Two colours in a checker never line up, so
   nothing clears unless the test says so; refills are random, so it is
   painted again before every move. A move is then set up as a row of
   three at (row, c0..c0+2), completed by swapping the tile below its
   right end up into it. */
vm.runInContext(`
  globalThis.__levelDef = levelDef;
  globalThis.__level = function (def) {
    def._fixed = true;
    levelDef = () => JSON.parse(JSON.stringify(def));
    startLevel(def.n, {});
    G.busy = false;
  };
  globalThis.__paint = function () {
    eachCell(G.B, (cell, r, c) => { if (cell.tile) { cell.tile.type = 3 + ((r + c) % 2); cell.tile.sp = SP.NONE; } });
  };
  globalThis.__three = function (row, c0) {
    __paint();
    const B = G.B;
    B.cell[row][c0].tile.type = 0; B.cell[row][c0 + 1].tile.type = 0;
    B.cell[row][c0 + 2].tile.type = 1; B.cell[row + 1][c0 + 2].tile.type = 0;
    return [[row + 1, c0 + 2], [row, c0 + 2]];
  };
`, ctx);

const ok = [], problems = [];
const check = (cond, good, bad) => (cond ? ok : problems).push(cond ? good : bad);

(async () => {
  /* 1. a molehill closed by play moves its goal, and the level is won */
  const mole = await run(`
    __level({ n: 9001, w: 6, h: 6, types: 5, moves: 20, base: 1000, goals: [[GK.MOLE, 0, 1]],
      map: ['......', '......', '..o...', '......', '......', '......'] });
    const hill = G.B.cell[2][2];
    hill.moleT = 99;                       /* no earth pushed up mid-test */
    const layers0 = hill.mole;
    let m = __three(3, 1); await tryMove(m[0], m[1]);
    const layers1 = hill.mole, have1 = G.goals[0].have;
    m = __three(3, 1); await tryMove(m[0], m[1]);
    return { layers0, layers1, layers2: hill.mole, have1, have2: G.goals[0].have,
      met: goalsMet(), over: G.over, won: __events.includes('goal') };
  `);
  check(mole.layers0 === 2 && mole.layers1 === 1 && mole.layers2 === 0,
    'a hill loses one layer a move to a clear beside it (2, 1, 0)',
    'hill layers went ' + [mole.layers0, mole.layers1, mole.layers2].join(', ') + ', expected 2, 1, 0');
  check(mole.have1 === 0 && mole.have2 === 1,
    'closing the hill moves the molehill goal (0 then 1 of 1)',
    'molehill goal read ' + mole.have1 + ' then ' + mole.have2 + ', expected 0 then 1');
  check(mole.met && mole.over && mole.won,
    'goalsMet() is true and the level is won',
    'hill closed but goalsMet=' + mole.met + ' over=' + mole.over + ' won=' + mole.won);

  /* 2. a kill during the last move's cascade: the save written at the
     spend has no moves left, and the resumed level must end rather than
     take the move again */
  const last = await run(`
    __events.length = 0;
    let saved = null;
    persist = function () { if (SAVE.inLevel) saved = JSON.parse(JSON.stringify(SAVE.inLevel)); };
    __level({ n: 9002, w: 6, h: 6, types: 5, moves: 1, base: 999999, goals: [[GK.SCORE, 0, 999999]] });
    const m = __three(3, 1);
    saved = null;
    const p = tryMove(m[0], m[1]);
    await new Promise(r => setTimeout(r, 0));
    const atSpend = saved;               /* what a kill mid-cascade leaves */
    await p;
    const lostFirst = __events.includes('lost');
    /* relaunched and left alone: it has to end by itself */
    __events.length = 0;
    startLevel(atSpend.n, { resume: atSpend });
    const resumed = { moves: G.moves, over: G.over, made: G.made };
    await new Promise(r => setTimeout(r, 800));       /* the deal-in */
    const over = G.over, lost = __events.includes('lost');
    /* relaunched and swiped at straight away: the swap is refused */
    startLevel(atSpend.n, { resume: atSpend });
    G.busy = false;
    const m2 = allMoves(G.B)[0];
    await tryMove(m2[0], m2[1]);
    const madeAfter = G.made;
    return { snapMoves: atSpend.moves, lostFirst, resumed, madeAfter, over, lost };
  `);
  check(last.snapMoves === 0 && last.lostFirst && last.resumed.moves === 0 && !last.resumed.over,
    'the save at the last move\'s spend resumes with 0 moves, not yet over',
    'set-up did not reproduce: ' + JSON.stringify(last));
  check(last.madeAfter === last.resumed.made,
    'a swap with 0 moves left is refused',
    'a swap with 0 moves left was played (made ' + last.resumed.made + ' -> ' + last.madeAfter + ')');
  check(last.over && last.lost,
    'the resumed level with 0 moves ends in a loss once dealt in',
    'the resumed level with 0 moves sat there: over=' + last.over + ' lost=' + last.lost);

  /* 3. a rocket that is the swapped tile of a four fires, rather than
     being stamped over by the new rocket */
  const four = await run(`
    __level({ n: 9003, w: 6, h: 6, types: 5, moves: 20, base: 999999, goals: [[GK.SCORE, 0, 999999]] });
    __paint();
    const B = G.B;
    B.cell[2][0].tile.type = 0; B.cell[2][1].tile.type = 0; B.cell[2][2].tile.type = 1; B.cell[2][3].tile.type = 0;
    B.cell[3][2].tile.type = 0; B.cell[3][2].tile.sp = SP.COL;
    const ids = [0, 1, 4, 5].map(r => B.cell[r][2].tile.id);
    const fired = [];
    const real = specialKeys;
    specialKeys = function (B2, r, c, sp, t) { fired.push(sp); return real(B2, r, c, sp, t); };
    await tryMove([3, 2], [2, 2]);
    specialKeys = real;
    const left = [0, 1, 4, 5].filter(r => B.cell[r][2].tile && ids.includes(B.cell[r][2].tile.id)).length;
    return { fired, left };
  `);
  check(four.fired.includes(1) || four.fired.includes(2),
    'a rocket swapped into a four fires',
    'the rocket in the four never fired (specials fired: ' + JSON.stringify(four.fired) + ')');
  check(four.left === 0,
    'its column is cleared',
    four.left + ' of 4 tiles in the rocket\'s column untouched');

  /* 4. a hill chipped by the hammer can still be chipped by the next swap */
  const ham = await run(`
    __level({ n: 9004, w: 6, h: 6, types: 5, moves: 20, base: 999999, goals: [[GK.SCORE, 0, 999999]],
      map: ['......', '......', '..O...', '......', '......', '......'] });
    const hill = G.B.cell[2][2];
    hill.moleT = 99;
    __paint();
    const layers0 = hill.mole;
    await useHammer(2, 1);
    const layers1 = hill.mole;
    const m = __three(3, 1); await tryMove(m[0], m[1]);
    return { layers0, layers1, layers2: hill.mole };
  `);
  check(ham.layers0 === 3 && ham.layers1 === 2 && ham.layers2 === 1,
    'a hammer hit on a hill does not use up the next move\'s hit (3, 2, 1)',
    'hill layers went ' + [ham.layers0, ham.layers1, ham.layers2].join(', ') + ', expected 3, 2, 1');

  /* 5. the bramble goal asks for the patch, which is what winning takes */
  const bram = await run(`
    let levels = 0, wrong = [];
    for (let n = 1; n <= 400; n++) {
      const def = __levelDef(n);
      const g = def.goals.find(x => x[0] === GK.BRAMBLE);
      if (!g) continue;
      levels++;
      const onBoard = brambleCount(makeBoard(def, n * 104729));
      if (g[2] !== onBoard) wrong.push(n + ': ' + g[2] + ' asked, ' + onBoard + ' on the board');
    }
    return { levels, wrong };
  `);
  check(bram.levels > 0 && bram.wrong.length === 0,
    'every bramble goal in 1-400 asks for the whole patch (' + bram.levels + ' levels)',
    bram.wrong.length + ' of ' + bram.levels + ' bramble goals differ from the patch: ' + bram.wrong.slice(0, 5).join('; '));

  /* ---- the four things the run holds back (30-engine.js) ---- */

  /* a bone under two cells of mud, one of them two layers deep: it
     comes out when both are clean and not before */
  const bone = await run(`
    __events.length = 0;
    __level({ n: 9101, w: 6, h: 6, types: 5, moves: 20, base: 1000, goals: [[GK.BONE, 0, 1]],
      map: ['......', '......', '......', '.Mm...', '......', '......'], bones: [[[3, 1], [3, 2]]] });
    let m = __three(3, 1); await tryMove(m[0], m[1]);
    const have1 = G.goals[0].have, left1 = G.B.cell[3][1].bone;
    m = __three(3, 1); await tryMove(m[0], m[1]);
    return { have1, left1, have2: G.goals[0].have, left2: G.B.cell[3][1].bone, won: __events.includes('goal') };
  `);
  check(bone.have1 === 0 && bone.left1 === 1,
    'a bone with mud still over half of it stays buried',
    'after one move the bone goal read ' + bone.have1 + ' and the cell held bone ' + bone.left1);
  check(bone.have2 === 1 && bone.left2 === 0 && bone.won,
    'both cells clean digs it up, moves the goal and wins the level',
    'after two moves: goal ' + bone.have2 + ', bone ' + bone.left2 + ', won ' + bone.won);

  /* a mouse is caught by clearing the tile it sits on; one left loose
     runs to a cell beside it, and another comes out while the goal
     still wants more */
  const mouse = await run(`
    __events.length = 0;
    __level({ n: 9102, w: 6, h: 6, types: 5, moves: 20, base: 1000, goals: [[GK.MOUSE, 0, 3]] });
    const start = mouseCount(G.B);
    eachCell(G.B, x => { x.mouse = 0; });
    G.B.cell[3][2].mouse = 1; G.B.cell[0][0].mouse = 1;
    let m = __three(3, 1); await tryMove(m[0], m[1]);
    return { start, have: G.goals[0].have, stayed: G.B.cell[0][0].mouse, beside: (G.B.cell[0][1].mouse || 0) + (G.B.cell[1][0].mouse || 0),
      out: mouseCount(G.B) };
  `);
  check(mouse.start === 3, 'a mouse hunt opens with three mice out', 'opened with ' + mouse.start);
  check(mouse.have === 1, 'clearing the tile under a mouse catches it', 'goal read ' + mouse.have + ' after clearing its tile');
  check(mouse.stayed === 0 && mouse.beside === 1, 'a loose mouse runs to a cell beside it after the move',
    'the mouse at 0,0: stayed=' + mouse.stayed + ' beside=' + mouse.beside);
  check(mouse.out === 2, 'and one more comes out while two are still wanted', mouse.out + ' out, expected 2');

  /* a toy box opens to its own animal's match beside it and to no other */
  const toy = await run(`
    const box = toyOf => {
      __level({ n: 9103, w: 6, h: 6, types: 5, moves: 20, base: 1000, goals: [[GK.CRATE, 0, 1]], toy: toyOf,
        map: ['......', '......', '..t...', '......', '......', '......'] });
      return G.B.cell[2][2];
    };
    let cell = box([2, 1]);
    let m = __three(3, 1); await tryMove(m[0], m[1]);
    const wrong = { crate: cell.crate, have: G.goals[0].have };
    cell = box([0, 1]);
    m = __three(3, 1); await tryMove(m[0], m[1]);
    return { wrong, right: { crate: cell.crate, have: G.goals[0].have } };
  `);
  check(toy.wrong.crate === 1 && toy.wrong.have === 0, 'a toy box stays shut to another animal\'s match beside it',
    'the wrong animal left crate=' + toy.wrong.crate + ' goal=' + toy.wrong.have);
  check(toy.right.crate === 0 && toy.right.have === 1, 'and opens to its own', 'its own animal left crate=' + toy.right.crate + ' goal=' + toy.right.have);

  /* a hungry face counts down a move at a time, eats two moves at
     nought, and costs nothing if it is matched first */
  const hungry = await run(`
    __level({ n: 9104, w: 6, h: 6, types: 5, moves: 20, base: 999999, goals: [[GK.SCORE, 0, 999999]], hungry: { n: 1, t: 2, every: 99 } });
    const placed = hungryCount(G.B);
    eachCell(G.B, x => { if (x.tile) x.tile.hungry = 0; });
    G.B.cell[0][0].tile.hungry = 2;
    let m = __three(4, 1); await tryMove(m[0], m[1]);
    const after1 = { moves: G.moves, left: G.B.cell[0][0].tile.hungry };
    m = __three(4, 1); await tryMove(m[0], m[1]);
    const after2 = { moves: G.moves, left: G.B.cell[0][0].tile.hungry };
    __paint();
    G.B.cell[3][1].tile.hungry = 1;
    m = __three(3, 1); await tryMove(m[0], m[1]);
    return { placed, after1, after2, fed: G.moves, still: hungryCount(G.B) };
  `);
  check(hungry.placed === 1, 'a level with hungry faces opens with them on the board', 'opened with ' + hungry.placed);
  check(hungry.after1.moves === 19 && hungry.after1.left === 1, 'a hungry face waits one move fewer each move',
    'after one move: ' + JSON.stringify(hungry.after1));
  check(hungry.after2.moves === 16 && hungry.after2.left === 0, 'at nought it eats two moves and is an ordinary tile again',
    'after two moves: ' + JSON.stringify(hungry.after2));
  check(hungry.fed === 15 && hungry.still === 0, 'matched in time, it costs nothing', 'moves ' + hungry.fed + ', still hungry ' + hungry.still);

  /* 1.6: four in a square is a move, and it makes a paw */
  const square = await run(`
    __level({ n: 9201, w: 6, h: 6, types: 5, moves: 20, base: 999999, goals: [[GK.SCORE, 0, 999999]] });
    __paint();
    const B = G.B;
    B.cell[2][1].tile.type = 0; B.cell[2][2].tile.type = 0; B.cell[3][1].tile.type = 0;
    B.cell[3][2].tile.type = 1; B.cell[4][2].tile.type = 0;
    const legal = allMoves(B).some(m => (m[0][0] === 3 && m[0][1] === 2 && m[1][0] === 4 && m[1][1] === 2));
    const fired = [];
    const real = specialKeys;
    specialKeys = function (B2, r, c, sp, t) { fired.push(sp); return real(B2, r, c, sp, t); };
    await tryMove([4, 2], [3, 2]);
    specialKeys = real;
    let paws = 0;
    eachCell(B, x => { if (x.tile && x.tile.sp === SP.PAW) paws++; });
    return { legal, moves: G.moves, paws, fired };
  `);
  check(square.legal, 'a swap that makes a 2x2 square is a legal move', 'allMoves did not offer the square');
  check(square.moves === 19 && (square.paws === 1 || square.fired.includes(5)),
    'the square is played and leaves a paw on the board',
    'square move: ' + JSON.stringify(square));

  /* a paw set off goes for the goal: the one patch of mud on the board,
     far from where it stood */
  const pounce = await run(`
    __level({ n: 9202, w: 7, h: 7, types: 5, moves: 20, base: 999999, goals: [[GK.MUD, 0, 1]],
      map: ['......m', '.......', '.......', '.......', '.......', '.......', '.......'] });
    const m = __three(5, 0);
    G.B.cell[5][1].tile.sp = SP.PAW;
    const mud0 = G.B.cell[0][6].mud;
    await tryMove(m[0], m[1]);
    return { mud0, mud1: G.B.cell[0][6].mud, have: G.goals[0].have, won: __events.includes('goal') };
  `);
  check(pounce.mud0 === 1 && pounce.mud1 === 0 && pounce.have === 1,
    'a paw in a match pounces on the only mud on the board, six cells away',
    'paw pounce: ' + JSON.stringify(pounce));

  /* a paw swapped onto a rocket carries it: the rocket fires where the
     paw lands, not where it was */
  const carry = await run(`
    __events.length = 0;
    __level({ n: 9203, w: 7, h: 7, types: 5, moves: 20, base: 999999, goals: [[GK.MUD, 0, 1]],
      map: ['.......', '.......', '.......', '.......', '.......', '.......', 'm......'] });
    __paint();
    const B = G.B;
    B.cell[1][5].tile.sp = SP.PAW; B.cell[1][6].tile.sp = SP.ROW;
    const fired = [];
    const real = specialKeys;
    specialKeys = function (B2, r, c, sp, t) { fired.push([r, c, sp]); return real(B2, r, c, sp, t); };
    await tryMove([1, 5], [1, 6]);
    specialKeys = real;
    return { fired, mud: B.cell[6][0].mud, moves: G.moves };
  `);
  check(carry.moves === 19 && carry.mud === 0 && carry.fired.some(f => f[0] === 6 && f[2] === 1),
    'paw and rocket: the rocket fires along the row the paw lands on',
    'paw + rocket: ' + JSON.stringify(carry));

  /* Level 1 is laid out by hand (10-data.js, 1.6.1): nothing on it
     matches before the first move, the hint's first move is a four that
     makes a rocket, its second sets the rocket off, and the hint followed
     move for move clears it with moves to spare. If a change to the
     dealer, the matcher or the hint moves any of that, the first minute
     of the game has changed and this says so. */
  const first = await run(`
    levelDef = __levelDef;
    startLevel(1, {}); G.busy = false;
    const out = { startMatches: findMatches(G.B).length, moves0: G.moves, steps: [] };
    for (let i = 0; i < 20 && !G.over; i++) {
      const h = bestHint(); if (!h) break;
      const fired = []; const real = specialKeys;
      specialKeys = function (B2, r, c, sp, t) { fired.push(sp); return real(B2, r, c, sp, t); };
      await tryMove(h[0], h[1]);
      specialKeys = real;
      let made = 0; eachCell(G.B, cell => { if (cell.tile && (cell.tile.sp === SP.ROW || cell.tile.sp === SP.COL)) made++; });
      out.steps.push({ rockets: made, fired: fired.slice() });
    }
    out.won = goalsMet(); out.left = G.moves;
    return out;
  `);
  check(first.startMatches === 0, 'level 1 is dealt with nothing matching', 'level 1 starts with ' + first.startMatches + ' match(es)');
  check(first.steps[0] && first.steps[0].rockets === 1 && first.steps[1] && first.steps[1].fired.some(sp => sp === 1 || sp === 2),
    'level 1: the hint\'s first move makes a rocket and its second fires it',
    'level 1 opening went ' + JSON.stringify(first.steps.slice(0, 2)));
  check(first.won && first.steps.length <= 8,
    'level 1, the hint followed, is cleared in ' + first.steps.length + ' moves',
    'level 1 by the hint: won=' + first.won + ' in ' + first.steps.length + ' moves, ' + first.left + ' left');

  console.log('the rules, through the real game:');
  ok.forEach(s => console.log('  ok   ' + s));
  problems.forEach(s => console.log('  BAD  ' + s));
  console.log(problems.length ? '\n' + problems.length + ' problem(s)' : '\nthe rules hold');
  process.exitCode = problems.length ? 1 : 0;
})().catch(e => { console.error(e); process.exitCode = 1; });
