/* ============================================================
   30 — match-3 engine. Pure board logic; no drawing here.
   ============================================================ */
const PUP = -1;
let tileSeq = 1;

function mkTile(type, sp) {
  return {
    id: tileSeq++, type, sp: sp || SP.NONE,
    x: 0, y: 0, tx: 0, ty: 0,
    scale: 1, alpha: 1, rot: 0,
    dying: 0, born: 0, vy: 0, fallFrom: null,
    jiggle: 0,
    /* moves left before a hungry face eats two of the player's (see
       hungryTick); 0 on every ordinary tile */
    hungry: 0
  };
}

function makeBoard(def, seed) {
  const rng = mulberry(seed || (def.n * 104729 + 17));
  const B = {
    w: def.w, h: def.h, types: def.types, def,
    cell: [], rng, exits: []
  };
  for (let r = 0; r < def.h; r++) {
    const row = [];
    for (let c = 0; c < def.w; c++) {
      row.push({ hole: false, crate: 0, mud: 0, ice: 0, bram: 0, mole: 0, moleT: 0, bone: 0, mouse: 0, crateT: 0, tile: null, r, c });
    }
    B.cell.push(row);
  }
  if (def.map) {
    for (let r = 0; r < def.h && r < def.map.length; r++) {
      const line = def.map[r];
      for (let c = 0; c < def.w && c < line.length; c++) {
        const ch = line[c], cell = B.cell[r][c];
        if (ch === '#') cell.hole = true;
        else if (ch === 'c') cell.crate = 1;
        else if (ch === 'C') cell.crate = 2;
        else if (ch === 'm') cell.mud = 1;
        else if (ch === 'M') cell.mud = 2;
        else if (ch === 'i') cell.ice = 1;
        else if (ch === 'v') cell.bram = 1;
        /* a molehill: o is one layer of earth over it, O is two */
        else if (ch === 'o') { cell.mole = 2; cell.moleT = MOLE_EVERY; }
        else if (ch === 'O') { cell.mole = 3; cell.moleT = MOLE_EVERY; }
        /* a toy box: a crate that opens only to its own animal's matches.
           t/T belong to the level's first toy colour, u/U to its second */
        else if (ch === 't' || ch === 'T' || ch === 'u' || ch === 'U') {
          cell.crate = (ch === 'T' || ch === 'U') ? 2 : 1;
          const toy = def.toy || [0, 1];
          cell.crateT = ((ch === 't' || ch === 'T') ? toy[0] : toy[1]) + 1;
        }
      }
    }
  }
  /* bones lie under the mud: each is a list of cells, and every one of
     them has to be clean before it can be lifted out */
  (def.bones || []).forEach((cells, i) => cells.forEach(rc => {
    const cell = B.cell[rc[0]] && B.cell[rc[0]][rc[1]];
    if (!cell || cell.hole) return;
    cell.bone = i + 1;
    if (cell.mud < 1) cell.mud = 1;
  }));
  /* bottom exit of each column, for walking pups home */
  for (let c = 0; c < B.w; c++) {
    let e = -1;
    for (let r = B.h - 1; r >= 0; r--) {
      const cell = B.cell[r][c];
      if (!cell.hole && cell.crate === 0) { e = r; break; }
    }
    B.exits.push(e);
  }
  /* a patch may creep back to a little over the size it started, and no
     further — otherwise a couple of unlucky moves bury the whole board */
  B.bramStart = 0;
  eachCell(B, cell => { if (cell.bram > 0) B.bramStart++; });
  fillBoard(B);
  /* A board laid out by hand (level 1 since 1.6.1): a row of digits per
     row, one tile type each, '.' for a tile left to the dealer. Laid over
     the dealt board rather than instead of it, so everything fillBoard
     sets up on a tile stays as it was; test/game-rules.js holds the one
     there is to a board with no match on it and a four waiting. */
  if (def.deal) {
    def.deal.forEach((line, r) => {
      for (let c = 0; c < line.length; c++) {
        const t = +line[c], cell = B.cell[r] && B.cell[r][c];
        if (line[c] !== '.' && cell && cell.tile && t < B.types) cell.tile.type = t;
      }
    });
  }
  return B;
}

function openCell(B, r, c) {
  if (r < 0 || c < 0 || r >= B.h || c >= B.w) return null;
  const cell = B.cell[r][c];
  return (cell.hole || cell.crate > 0 || cell.mole > 0) ? null : cell;
}
function tileAt(B, r, c) {
  const cell = openCell(B, r, c);
  return cell ? cell.tile : null;
}
function eachCell(B, fn) {
  for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) fn(B.cell[r][c], r, c);
}

function fillBoard(B) {
  eachCell(B, (cell, r, c) => {
    if (cell.hole || cell.crate > 0 || cell.mole > 0) return;
    let t, guard = 0;
    do {
      t = Math.floor(B.rng() * B.types);
      guard++;
    } while (guard < 40 && wouldMatch(B, r, c, t));
    cell.tile = mkTile(t);
    cell.tile.x = c; cell.tile.y = r; cell.tile.tx = c; cell.tile.ty = r;
  });
  ensureMove(B);
}
function wouldMatch(B, r, c, t) {
  const g = (rr2, cc) => { const cell = openCell(B, rr2, cc); return cell && cell.tile ? cell.tile.type : -9; };
  if (g(r, c - 1) === t && g(r, c - 2) === t) return true;
  if (g(r - 1, c) === t && g(r - 2, c) === t) return true;
  /* and the square (1.6): filled left to right and top down, the only
     square a new tile can close is the one above and to its left. Without
     this one board in ten was dealt with four of a kind already sitting
     in a 2x2 — test/sim.js, "board starts with a match", 35 of 360 */
  if (g(r - 1, c) === t && g(r, c - 1) === t && g(r - 1, c - 1) === t) return true;
  return false;
}
/* Does the tile at (r, c) sit in any match: a line of three through it
   either way, or one of the four squares it is a corner of. */
function matchAt(B, r, c) {
  const t0 = plainTile(B, r, c);
  if (!t0) return false;
  const same = (rr, cc) => { const t = plainTile(B, rr, cc); return !!t && t.type === t0.type; };
  let h = 1, v = 1;
  for (let k = c - 1; same(r, k); k--) h++;
  for (let k = c + 1; same(r, k); k++) h++;
  for (let k = r - 1; same(k, c); k--) v++;
  for (let k = r + 1; same(k, c); k++) v++;
  if (h >= 3 || v >= 3) return true;
  for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    if (same(r + dr, c) && same(r, c + dc) && same(r + dr, c + dc)) return true;
  }
  return false;
}
/* A BOARD THAT ALWAYS HAS A MOVE.

   Every shuffle in the game was "permute the colours, up to forty
   times, until there is a move" — and then carry on whether there was
   one or not. A permutation keeps the colour count and cannot touch the
   tiles under ice, the specials or the pups, so a board choked by ice
   and crates can have no arrangement with a move in it, and the level
   then sat there: no move to make, so none to spend, so never won and
   never lost. The solver's copy of the loop simply never ended.

   Forty permutations still come first, because they keep the board the
   player was looking at. Then the plain tiles are dealt fresh colours,
   which changes the count. And if even that finds nothing — a board so
   blocked that no two swappable tiles can ever line up — one plain tile
   becomes a rainbow, which is legal beside anything it can trade with.
   Returns whether the board now has a move. */
function ensureMove(B) {
  let guard = 0;
  while (!hasMove(B) && guard++ < 40) shuffleTypes(B);
  for (let k = 0; k < 40 && !hasMove(B); k++) {
    eachCell(B, cell => {
      if (cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE) cell.tile.type = Math.floor(B.rng() * B.types);
    });
    clearAccidental(B);
  }
  if (hasMove(B)) return true;
  const spots = [];
  /* not under the flood's water, where it could not be swapped */
  eachCell(B, (cell, r) => { if (cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE && !cell.ice && (B.water == null || r < B.water)) spots.push(cell); });
  if (spots.length) spots[Math.floor(B.rng() * spots.length)].tile.sp = SP.RAIN;
  return hasMove(B);
}
function clearAccidental(B) {
  let guard = 0;
  while (findMatches(B).length && guard++ < 60) {
    findMatches(B).forEach(g => {
      const cell = B.cell[g.cells[0][0]][g.cells[0][1]];
      if (cell.tile && cell.tile.type >= 0) cell.tile.type = (cell.tile.type + 1 + Math.floor(B.rng() * (B.types - 1))) % B.types;
    });
  }
}
function shuffleTypes(B) {
  const list = [];
  eachCell(B, cell => { if (cell.tile && cell.tile.type >= 0 && cell.tile.sp === SP.NONE) list.push(cell.tile); });
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(B.rng() * (i + 1));
    const t = list[i].type; list[i].type = list[j].type; list[j].type = t;
  }
  /* clear accidental matches: each group loses one tile to a colour that
     makes no match where it stands. It used to take any other colour,
     which with squares in the count often made the next match, and sixty
     rounds of that sometimes ran out with the board still holding one. */
  let guard = 0;
  while (findMatches(B).length && guard++ < 60) {
    findMatches(B).forEach(g => {
      const [r, c] = g.cells[Math.floor(B.rng() * g.cells.length)];
      const cell = B.cell[r][c];
      if (!cell.tile || cell.tile.type < 0 || cell.tile.sp !== SP.NONE) return;
      const was = cell.tile.type, start = Math.floor(B.rng() * B.types);
      for (let k = 0; k < B.types; k++) {
        const t = (start + k) % B.types;
        if (t === was) continue;
        cell.tile.type = t;
        if (!matchAt(B, r, c)) return;
      }
    });
  }
}

/* ---------------- match finding ---------------- */
/* A rainbow is not a colour.

   It is drawn without one and it fires on whatever it is swapped with,
   but it kept the type of the run it was born from, so three of that
   colour in a line with the rainbow among them matched — and set the
   rainbow off on a colour the player never chose and could not see.
   Its birth colour is no longer anybody's business: it is swapped, or it
   is hit by another special, and nothing else moves it. Both the game
   and the solver read this function, so the difficulty numbers already
   count it. */
function plainTile(B, r, c) {
  const t = tileAt(B, r, c);
  return (!t || t.type < 0 || t.sp === SP.RAIN) ? null : t;
}
function findMatches(B) {
  const runs = [];
  /* horizontal */
  for (let r = 0; r < B.h; r++) {
    let c = 0;
    while (c < B.w) {
      const t0 = plainTile(B, r, c);
      if (!t0) { c++; continue; }
      let k = c + 1;
      while (k < B.w) {
        const t = plainTile(B, r, k);
        if (!t || t.type !== t0.type) break;
        k++;
      }
      if (k - c >= 3) {
        const cells = [];
        for (let i = c; i < k; i++) cells.push([r, i]);
        runs.push({ cells, dir: 'h', type: t0.type, len: k - c });
      }
      c = Math.max(k, c + 1);
    }
  }
  /* vertical */
  for (let c = 0; c < B.w; c++) {
    let r = 0;
    while (r < B.h) {
      const t0 = plainTile(B, r, c);
      if (!t0) { r++; continue; }
      let k = r + 1;
      while (k < B.h) {
        const t = plainTile(B, k, c);
        if (!t || t.type !== t0.type) break;
        k++;
      }
      if (k - r >= 3) {
        const cells = [];
        for (let i = r; i < k; i++) cells.push([i, c]);
        runs.push({ cells, dir: 'v', type: t0.type, len: k - r });
      }
      r = Math.max(k, r + 1);
    }
  }
  /* four of a kind in a square (1.6).

     A 2x2 block is a match of its own, the way the genre has had it
     since the square started making the piece that flies to the goal.
     It holds no line of three, so nothing above ever saw it: the
     player who lined up a square watched four of a kind sit there. Each
     square is a run of its own here; two squares sharing a side merge
     below into one group like any other runs that touch. */
  for (let r = 0; r + 1 < B.h; r++) {
    for (let c = 0; c + 1 < B.w; c++) {
      const t0 = plainTile(B, r, c);
      if (!t0) continue;
      const a = plainTile(B, r, c + 1), b = plainTile(B, r + 1, c), d = plainTile(B, r + 1, c + 1);
      if (!a || !b || !d || a.type !== t0.type || b.type !== t0.type || d.type !== t0.type) continue;
      runs.push({ cells: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]], dir: 'sq', type: t0.type, len: 2 });
    }
  }
  if (!runs.length) return [];

  /* merge runs that share a cell */
  const owner = new Map();
  const groups = [];
  runs.forEach(run => {
    let g = null;
    run.cells.forEach(([r, c]) => {
      const o = owner.get(r + ':' + c);
      if (o !== undefined && (g === null || o < g)) g = o;
    });
    if (g === null) {
      g = groups.length;
      groups.push({ cells: [], type: run.type, maxH: 0, maxV: 0, sq: false, keys: new Set() });
    }
    const G = groups[g];
    if (run.dir === 'sq') G.sq = true;
    else if (run.dir === 'h') G.maxH = Math.max(G.maxH, run.len);
    else G.maxV = Math.max(G.maxV, run.len);
    run.cells.forEach(([r, c]) => {
      const key = r + ':' + c;
      if (!G.keys.has(key)) { G.keys.add(key); G.cells.push([r, c]); }
      owner.set(key, g);
    });
  });
  /* second pass merges chains that only linked transitively */
  const merged = [];
  const seen = new Set();
  groups.forEach((G, i) => {
    if (seen.has(i)) return;
    let acc = G;
    for (let j = i + 1; j < groups.length; j++) {
      if (seen.has(j)) continue;
      const H = groups[j];
      if (H.type !== acc.type) continue;
      let touch = false;
      for (const k of H.keys) if (acc.keys.has(k)) { touch = true; break; }
      if (touch) {
        seen.add(j);
        acc = {
          cells: acc.cells.concat(H.cells.filter(([r, c]) => !acc.keys.has(r + ':' + c))),
          type: acc.type,
          maxH: Math.max(acc.maxH, H.maxH),
          maxV: Math.max(acc.maxV, H.maxV),
          sq: acc.sq || H.sq,
          keys: new Set([...acc.keys, ...H.keys])
        };
      }
    }
    merged.push(acc);
  });
  return merged;
}

function specialFor(group) {
  if (group.maxH >= 5 || group.maxV >= 5) return SP.RAIN;
  if (group.maxH >= 3 && group.maxV >= 3) return SP.BOMB;
  if (group.maxH === 4) return SP.ROW;
  if (group.maxV === 4) return SP.COL;
  /* last: a square inside a longer shape makes the longer shape's piece */
  if (group.sq) return SP.PAW;
  return SP.NONE;
}

/* Where a paw lands (1.6).

   The paw clears the cross around itself and then pounces on one cell
   somewhere else on the board — the cell that does the most for what
   the level still wants. The game and the solver both ask this, so the
   difficulty numbers count the same pounce the player watches.

   What is wanted comes from B.wants, [[kind, arg], ...] for the goals
   not yet met, which the game and the harness write before every move;
   a board nobody wrote it on reads the level's goals instead. Ties go
   to B.rng, so a seeded game lands in the same place twice. `skip`
   is the cross the paw is already clearing: landing inside it would be
   a pounce on nothing. */
function pawTarget(B, skip) {
  const wants = B.wants || ((B.def && B.def.goals) || []).map(g => [g[0], g[1]]);
  const want = k => wants.some(w => w[0] === k);
  const collect = new Set(wants.filter(w => w[0] === GK.COLLECT).map(w => w[1]));
  let best = [], bestV = 0;
  for (let r = 0; r < B.h; r++) {
    for (let c = 0; c < B.w; c++) {
      const cell = B.cell[r][c];
      if (!cell || cell.hole || cell.mole > 0) continue;
      if (skip && skip.has(r + ':' + c)) continue;
      const t = cell.tile;
      if (t && t.type === PUP) continue;
      if (!t && !(cell.crate > 0)) continue;
      let v = 1;
      if (cell.crate > 0) v = want(GK.CRATE) ? 10 + (cell.crate === 1 ? 4 : 0) : 2;
      else if (cell.ice > 0) v = 3;
      else {
        if (cell.mud > 0 && want(GK.MUD)) v += 10;
        if (cell.mud > 0 && cell.bone && want(GK.BONE)) v += cell.mud === 1 ? 16 : 10;
        if (cell.bram > 0 && want(GK.BRAMBLE)) v += 10;
        if (cell.mouse && want(GK.MOUSE)) v += 12;
        if (collect.has(t.type)) v += 6;
        if (t.hungry > 0) v += t.hungry <= 3 ? 14 : 8;
        if (want(GK.MOLE) && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dr, dc]) => { const n = B.cell[r + dr] && B.cell[r + dr][c + dc]; return n && n.mole > 0; })) v += 9;
        if (want(GK.RESCUE)) { const up = B.cell[r - 1] && B.cell[r - 1][c]; if (up && up.tile && up.tile.type === PUP) v += 9; }
        if (t.sp !== SP.NONE) v += 2;
      }
      if (v > bestV) { bestV = v; best = [[r, c]]; }
      else if (v === bestV) best.push([r, c]);
    }
  }
  if (!best.length) return null;
  return best[Math.floor(B.rng() * best.length)];
}
/* the cross a paw clears where it stands */
function pawCross(r, c) {
  return [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].map(([dr, dc]) => (r + dr) + ':' + (c + dc));
}

/* Where a run's new special is born: the swapped cell if it is in the
   run, else the middle of the run — but never a cell that already holds
   a special. The birth cell is kept out of the blast and stamped after
   it, so a rocket swapped into a four used to be stamped over without
   firing: the player watched their rocket turn into a different one.
   It stays in the blast now like the rest of the run, and the new piece
   goes to the plain tile nearest the middle. A run with no plain tile
   left makes nothing. The game and the solver both ask this, so they
   cannot disagree about it. */
function specialCell(B, g, swapCells) {
  const plain = ([r, c]) => { const t = B.cell[r][c].tile; return !!t && t.sp === SP.NONE; };
  const inRun = ([r0, c0]) => g.cells.some(([r, c]) => r === r0 && c === c0);
  if (swapCells) for (const sc of swapCells) if (inRun(sc) && plain(sc)) return sc;
  const mid = Math.floor(g.cells.length / 2);
  const order = g.cells.map((p, i) => [Math.abs(i - mid), i, p]).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  for (const o of order) if (plain(o[2])) return o[2];
  return null;
}

/* ---------------- move detection ---------------- */
function canSwap(B, a, b) {
  const ca = openCell(B, a[0], a[1]), cb = openCell(B, b[0], b[1]);
  if (!ca || !cb || !ca.tile || !cb.tile) return false;
  if (ca.ice > 0 || cb.ice > 0) return false;
  if (ca.tile.type === PUP || cb.tile.type === PUP) return false;
  /* a flooded row is held the way ice holds a cell (the flood, 40-game.js):
     B.water is the first row under the surface, and unset on every other board */
  if (B.water != null && (a[0] >= B.water || b[0] >= B.water)) return false;
  return true;
}
function swapTiles(B, a, b) {
  const ca = B.cell[a[0]][a[1]], cb = B.cell[b[0]][b[1]];
  const t = ca.tile; ca.tile = cb.tile; cb.tile = t;
}
function swapMakesMatch(B, a, b) {
  const ca = B.cell[a[0]][a[1]], cb = B.cell[b[0]][b[1]];
  if (ca.tile.sp === SP.RAIN || cb.tile.sp === SP.RAIN) return true;
  if (ca.tile.sp !== SP.NONE && cb.tile.sp !== SP.NONE) return true;
  swapTiles(B, a, b);
  const m = findMatches(B).length > 0;
  swapTiles(B, a, b);
  return m;
}
function allMoves(B) {
  const out = [];
  for (let r = 0; r < B.h; r++) {
    for (let c = 0; c < B.w; c++) {
      [[r, c + 1], [r + 1, c]].forEach(n => {
        if (canSwap(B, [r, c], n) && swapMakesMatch(B, [r, c], n)) out.push([[r, c], n]);
      });
    }
  }
  return out;
}
function hasMove(B) {
  for (let r = 0; r < B.h; r++) {
    for (let c = 0; c < B.w; c++) {
      const n1 = [r, c + 1], n2 = [r + 1, c];
      if (canSwap(B, [r, c], n1) && swapMakesMatch(B, [r, c], n1)) return true;
      if (canSwap(B, [r, c], n2) && swapMakesMatch(B, [r, c], n2)) return true;
    }
  }
  return false;
}

/* ---------------- gravity ---------------- */
/* Returns a list of {tile, fromR, fromC, toR, toC, spawn} describing what moved. */
function settle(B) {
  const moves = [];
  let changed = true, guard = 0;
  while (changed && guard++ < 40) {
    changed = false;
    /* 1. straight down */
    for (let c = 0; c < B.w; c++) {
      let write = B.h - 1;
      for (let r = B.h - 1; r >= 0; r--) {
        const cell = B.cell[r][c];
        if (cell.hole || cell.crate > 0 || cell.mole > 0 || cell.ice > 0) { write = r - 1; continue; }
        if (cell.tile) {
          if (write !== r && write >= 0) {
            const dst = B.cell[write][c];
            dst.tile = cell.tile; cell.tile = null;
            moves.push({ tile: dst.tile, fromR: r, fromC: c, toR: write, toC: c });
            changed = true;
          }
          write--;
        }
      }
    }
    /* 2. slide diagonally past blockers */
    for (let r = B.h - 1; r >= 1; r--) {
      for (let c = 0; c < B.w; c++) {
        const cell = openCell(B, r, c);
        if (!cell || cell.tile || cell.ice > 0) continue;
        const above = B.cell[r - 1][c];
        if (!above.hole && above.crate === 0 && above.mole === 0 && above.ice === 0 && above.tile) continue;
        for (const dc of (B.rng() < .5 ? [-1, 1] : [1, -1])) {
          const src = openCell(B, r - 1, c + dc);
          if (src && src.tile && src.ice === 0) {
            cell.tile = src.tile; src.tile = null;
            moves.push({ tile: cell.tile, fromR: r - 1, fromC: c + dc, toR: r, toC: c });
            changed = true;
            break;
          }
        }
      }
    }
    /* 3. spawn at the top of each column */
    for (let c = 0; c < B.w; c++) {
      let top = -1;
      for (let r = 0; r < B.h; r++) {
        const cell = B.cell[r][c];
        if (cell.hole || cell.crate > 0 || cell.mole > 0) continue;
        top = r; break;
      }
      if (top < 0) continue;
      const cell = B.cell[top][c];
      if (cell.tile || cell.ice > 0) continue;
      const t = mkTile(nextSpawnType(B));
      cell.tile = t;
      t.x = c; t.y = top - 1.15;
      moves.push({ tile: t, fromR: top - 1.15, fromC: c, toR: top, toC: c, spawn: true });
      changed = true;
    }
  }
  /* 4. anything still empty and unreachable simply appears */
  eachCell(B, (cell, r, c) => {
    if (cell.hole || cell.crate > 0 || cell.mole > 0 || cell.tile) return;
    const t = mkTile(nextSpawnType(B));
    t.x = c; t.y = r; t.scale = 0;
    cell.tile = t;
    moves.push({ tile: t, fromR: r, fromC: c, toR: r, toC: c, materialise: true });
  });
  return moves;
}
function nextSpawnType(B) {
  if (B.pupQueue > 0) { B.pupQueue--; return PUP; }
  return Math.floor(B.rng() * B.types);
}
/* One bramble creeps into a neighbouring cell. Called when the player
   went a whole move without cutting any: keep up and the patch holds
   still, fall behind and it takes more ground. Returns the cell taken. */
function spreadBramble(B) {
  const seeds = [], open = [];
  eachCell(B, (cell, r, c) => {
    if (cell.hole || cell.crate > 0) return;
    open.push(cell);
    if (cell.bram > 0) seeds.push([r, c]);
  });
  if (!seeds.length) return null;
  const covered = seeds.length;
  const cap = Math.min(Math.floor(open.length * BRAMBLE_CAP), (B.bramStart || 0) + 4);
  if (covered >= cap) return null;
  /* try a few seeds so a boxed-in one does not stall the spread */
  for (let i = 0; i < 12; i++) {
    const [r, c] = seeds[Math.floor(B.rng() * seeds.length)];
    const near = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
      .map(([a, b]) => openCell(B, a, b))
      .filter(x => x && x.bram === 0);
    if (near.length) {
      const cell = near[Math.floor(B.rng() * near.length)];
      cell.bram = 1;
      return [cell.r, cell.c];
    }
  }
  return null;
}
/* The molehill.

   Every other blocker in this game is patient. A crate waits, mud waits,
   ice waits; a bramble spreads, but it spreads slowly and everywhere at
   once, so it never asks the player to care about one square in
   particular.

   This one does. It counts down in plain sight, and at zero it pushes up
   a patch of earth on a neighbour and starts again. That is the decision
   it adds: carry on with the goal, or spend two moves now shutting the
   thing up. Nothing else on this board makes the player choose a place
   rather than a match.

   It is closed the way a crate is broken — by clearing a tile next to it
   — because a mechanic that needs a new verb is a mechanic that needs a
   tutorial nobody reads. */
/* Five moves, not four.

   At four the mechanic was on a knife edge: three self-healing hills
   need two hits each inside their own window, three times over, and at
   the budget the model chose that came to eighteen moves. Levels
   identical in size, tile count, hill count and budget then measured
   anywhere from 25% to 91% cleared, decided by nothing but where the
   three hills happened to land.

   That is not difficulty, it is a coin. One more move in the cycle is
   what turns the same idea into something a player can plan around and
   a budget can steer. */
const MOLE_EVERY = 5, MOLE_MAX = 3;

/* One layer a move, however big the match.

   A hill damaged per cleared cell is a hill that a single four-in-a-row
   beside it removes outright, which measured at a hundred percent
   cleared and made the countdown decoration. Capping it to one layer per
   move is what turns it into the thing it was built to be: something you
   have to come back to, on purpose, several moves running, while the
   clock on it runs.

   The cap is keyed on the board rather than on the cell so that a
   cascade — which is one move, resolved in several waves — cannot chip
   the same hill four times on the way down. */
function moleHit(B, cell) {
  if (!cell || cell.mole <= 0) return false;
  if (!B.moleHitThisMove) B.moleHitThisMove = new Set();
  const key = cell.r + ':' + cell.c;
  if (B.moleHitThisMove.has(key)) return false;
  B.moleHitThisMove.add(key);
  cell.mole--;
  return true;
}
/* The cap is one layer per action, and an action is more than a swap.
   The set was cleared only in moleTick, which runs after a swap, so a
   hill the hammer or the pet chipped between swaps was still in it when
   the next swap cleared the tile beside it, and that swap did nothing to
   the hill. Everything the player does on the board starts here. */
function moleFresh(B) {
  if (B) B.moleHitThisMove = null;
}

function moleCount(B) {
  let n = 0;
  for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) if (B.cell[r][c].mole > 0) n++;
  return n;
}

/* One tick for every hill still open. Returns the cells that threw up
   earth, so the caller can animate and announce them. */
function moleTick(B) {
  const pushed = [];
  B.moleHitThisMove = null;      /* a new move: every hill can be hit again */
  for (let r = 0; r < B.h; r++) {
    for (let c = 0; c < B.w; c++) {
      const cell = B.cell[r][c];
      if (cell.mole <= 0) continue;
      if (--cell.moleT > 0) continue;
      cell.moleT = MOLE_EVERY;
      /* Earth goes onto a neighbour that has none. A hill that piled the
         same square higher and higher would be a countdown the player
         could safely ignore after the first one. */
      const around = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
        .map(rc => B.cell[rc[0]] && B.cell[rc[0]][rc[1]])
        .filter(x => x && !x.hole && x.crate === 0 && x.mole === 0 && x.ice === 0);
      const clean = around.filter(x => x.mud === 0);
      const pool = clean.length ? clean : around.filter(x => x.mud < 2);
      if (!pool.length) continue;
      const pick = pool[Math.floor(B.rng() * pool.length)];
      pick.mud = Math.min(2, pick.mud + 1);
      /* And it digs itself back in.

         Without this the hill closed as a side effect of ordinary play:
         adjacent clears happen constantly on a full board, so three of
         them measured at a hundred percent cleared with a third of the
         moves spare. A blocker that deals with itself is not a decision,
         and the decision was the entire reason for building it.

         Now it is a race. Land the clears inside the countdown and the
         hill is gone; miss it and you are further back than when you
         started. Which is what makes a player stop and choose a square. */
      cell.mole = Math.min(MOLE_MAX, cell.mole + 1);
      pushed.push([pick.r, pick.c]);
    }
  }
  return pushed;
}

function brambleCount(B) {
  let n = 0;
  eachCell(B, cell => { if (cell.bram > 0) n++; });
  return n;
}

function commonType(B) {
  const count = new Array(B.types).fill(0);
  eachCell(B, cell => { if (cell.tile && cell.tile.type >= 0) count[cell.tile.type]++; });
  let best = 0;
  for (let i = 1; i < B.types; i++) if (count[i] > count[best]) best = i;
  return best;
}
function tilesOfType(B, type) {
  const out = [];
  eachCell(B, (cell, r, c) => { if (cell.tile && cell.tile.type === type) out.push([r, c]); });
  return out;
}

/* ============================================================
   Four things the run holds back until the player has been
   through a hundred levels, added 15 Nov 2026.

   The first fourteen levels teach every mechanic the game had, the
   seventy-sixth adds molehills, and then nine hundred levels were
   made of the same seven things. Each of these arrives on the level
   after a gate — 101, 151, 201, 251 — which is the softest level in
   its block, so the new thing is met where it can be looked at.

   The rules live here rather than in 40-game.js because two things
   play this board: the game, and the harness every budget is fitted
   with (test/_solver.js). A rule written once cannot be written
   differently the second time — the molehill goal shipped unwinnable
   exactly that way.
   ============================================================ */

/* ---- toy boxes (from 251) ----
   A crate with an animal's colour on it opens only to a match of that
   animal beside it. A blast opens any box: that is what makes a rocket
   worth setting up on a board of them. */
function crateOpens(cell, type) {
  return !cell.crateT || cell.crateT - 1 === type;
}

/* ---- buried bones (from 101) ----
   A bone lies under two cells of mud and comes out when both are
   clean. Called for a cell whose mud has just gone; answers whether
   that finished a bone, and lifts it if so. */
function boneDug(B, cell) {
  const id = cell.bone;
  if (!id) return false;
  let buried = false;
  eachCell(B, x => { if (x.bone === id && x.mud > 0) buried = true; });
  if (buried) return false;
  eachCell(B, x => { if (x.bone === id) x.bone = 0; });
  return true;
}

/* ---- mice (from 201) ----
   A mouse sits in a cell, on top of whatever tile is there, and is
   caught when that tile is cleared. After every move each one still
   loose runs to a cell beside it. MICE_IN_PLAY at a time; another
   comes out when one is caught and the goal still wants more. */
const MICE_IN_PLAY = 3;
function mouseSpot(cell) {
  return cell && !cell.hole && cell.crate === 0 && cell.mole === 0 && cell.ice === 0 && !cell.mouse &&
    cell.tile && cell.tile.type >= 0;
}
function mouseCount(B) {
  let n = 0;
  eachCell(B, x => { if (x.mouse) n++; });
  return n;
}
function mousePlace(B) {
  const spots = [];
  eachCell(B, x => { if (mouseSpot(x)) spots.push(x); });
  if (!spots.length) return null;
  const cell = spots[Math.floor(B.rng() * spots.length)];
  cell.mouse = 1;
  return cell;
}
/* every mouse one step; returns [[fromR, fromC, toR, toC], ...] */
function mouseTick(B) {
  const mice = [];
  eachCell(B, x => { if (x.mouse) mice.push(x); });
  const moved = [];
  mice.forEach(m => {
    const around = [[m.r - 1, m.c], [m.r + 1, m.c], [m.r, m.c - 1], [m.r, m.c + 1]]
      .map(rc => B.cell[rc[0]] && B.cell[rc[0]][rc[1]]).filter(mouseSpot);
    if (!around.length) return;
    const to = around[Math.floor(B.rng() * around.length)];
    m.mouse = 0; to.mouse = 1;
    moved.push([m.r, m.c, to.r, to.c]);
  });
  return moved;
}

/* ---- hungry faces (from 151) ----
   A tile with a bowl and a number on it. The number comes down by one
   with every move; match the tile before it reaches nought, or it
   eats HUNGRY_COST of the player's moves and goes back to being an
   ordinary tile. Not a goal: a clock laid over whatever the level is. */
const HUNGRY_COST = 2;
function hungryPlace(B, t) {
  const spots = [];
  eachCell(B, x => {
    if (x.hole || x.crate > 0 || x.mole > 0 || x.ice > 0 || x.mouse) return;
    if (x.tile && x.tile.type >= 0 && x.tile.sp === SP.NONE && !x.tile.hungry) spots.push(x);
  });
  if (!spots.length) return null;
  const cell = spots[Math.floor(B.rng() * spots.length)];
  cell.tile.hungry = t;
  return cell;
}
function hungryCount(B) {
  let n = 0;
  eachCell(B, x => { if (x.tile && x.tile.hungry > 0) n++; });
  return n;
}
/* one move has passed; returns the cells whose face has run out */
function hungryTick(B) {
  const out = [];
  eachCell(B, x => {
    const t = x.tile;
    if (!t || !(t.hungry > 0) || t.dying) return;
    if (--t.hungry === 0) out.push([x.r, x.c]);
  });
  return out;
}
