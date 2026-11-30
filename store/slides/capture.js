/* The raw material for store/slides/slides.html: the real game, at an
   iPhone's own point size, in the states the slides talk about.

     node store/slides/capture.js          ->  store/slides/raw/

   The slides are a frame and a headline around these pictures and
   nothing else. Nothing in a slide is redrawn by hand — every screen is
   the game itself, set up the way tools/store.js sets it up (the same
   save, the same two animals), so a slide cannot promise a screen the
   build does not have.

   393 x 798 at 3x is an iPhone 6.9"-class screen less the status bar:
   the frame in the slide draws the island and the clock above it, where
   the phone's own safe area would be. The iPad set is 1032 x 1376 at 2x,
   the 13" screen whole. Each animal is also drawn alone on a clear
   canvas by the game's own drawBody, for the slides to sit one on top of
   the phone. */
const path = require('path');
const fs = require('fs');
const { launch, at, serve } = require('../../tools/_pw.js');

const OUT = path.join(__dirname, 'raw');
const DEVICES = [
  { id: 'phone', width: 393, height: 798, scale: 3 },
  { id: 'pad', width: 1032, height: 1336, scale: 2 }
];

async function setup(page) {
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.evaluate(() => {
    BL.save.pets = [BL.makePet(2, 1, 0, 'Marlow'), BL.makePet(0, 0, 0, 'Biscuit')];
    BL.save.activePet = BL.save.pets[0].id;
    BL.persist(true);
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save.pets.length);
  await page.evaluate(() => {
    const S = BL.save;
    S.reached = 34; S.coins = 1240; S.treats = 11; S.hearts = 5;
    const bs = Object.assign({}, S.stats || {});
    Object.assign(bs, { played: 41, cleared: 33, bestCombo: 6, tilesPopped: 5400, rescued: 12, cared: 60, biggestClear: 28 });
    S.stats = bs;
    BL.checkBadges();
    for (let i = 1; i < 34; i++) S.stars[i] = 2 + (i % 2);
    S.toys = { yarn: 1, tennis: 1 }; S.food = { kibble: 5, tuna: 2 };
    /* since 1.4 the room is the house project: the first room done but
       for its last job, which the sixth slide does in front of the camera */
    S.furniture = { rug: 1, plant: 1, petbed: 1, shelf: 1, armchair: 1, lamp: 1 };
    S.roomThemes = { oat: 1, blush: 1 };
    S.room = { theme: 'blush', placed: ['rug', 'plant', 'petbed', 'shelf', 'armchair', 'lamp'] };
    S.home = { stars: 6, earned: 22, chests: 0, done: { 'u-rug': 1, 'u-plant': 1, 'u-bed': 1, 'u-shelf': 1, 'u-paint': 1, 'u-chair': 1, 'u-lamp': 1 } };
    S.pets.forEach(p => { p.bond = 9; p.food = 88; p.joy = 84; p.clean = 90; p.energy = 80; p.asleep = false; });
    S.seen = { swap: 1, pet: 1, special: 1, bramble: 1, mole: 1, rescue: 1, crate: 1, mud: 1, ice: 1 };
    S.settings.theme = 'light';
    BL.persist(true);
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save.pets.length);
}

const clear = page => page.evaluate(() => {
  const m = document.getElementById('modals');
  if (m) m.innerHTML = '';
  document.querySelectorAll('.veil').forEach(v => v.remove());
  const t = document.getElementById('toasts');
  if (t) t.innerHTML = '';
});

async function settle(page) {
  await page.evaluate(() => { BL.fast = true; });
  await page.waitForFunction(() => {
    const G = window.BL && BL.game;
    if (!G || !G.B || G.busy) return false;
    for (let r = 0; r < G.B.h; r++) for (let c = 0; c < G.B.w; c++) {
      const cell = G.B.cell[r][c];
      if (cell.hole || cell.crate > 0 || cell.mole > 0) continue;
      if (!cell.tile) return false;
    }
    return true;
  }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.evaluate(() => { BL.fast = false; });
  await page.waitForTimeout(250);
}

/* English and Turkish are written in slides.html; the other five come
   from store/l10n/<lang>.json, and their slide copy is handed to the
   page as raw/copy.js so that slides.html stays a file one can open.
   A language named on the command line limits the run to it. */
const L10N = path.join(__dirname, '..', 'l10n');
const EXTRA = fs.existsSync(L10N) ? fs.readdirSync(L10N).filter(f => /^[a-z]{2}\.json$/.test(f)).map(f => f.slice(0, 2)) : [];
const ASKED = process.argv.slice(2).filter(a => /^[a-z]{2}$/.test(a));
const LANGS = ASKED.length ? ASKED : ['en', 'tr'].concat(EXTRA);
{
  const copy = {};
  EXTRA.forEach(l => { copy[l] = JSON.parse(fs.readFileSync(path.join(L10N, l + '.json'), 'utf8')).slides; });
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'copy.js'), 'window.SLIDE_COPY = ' + JSON.stringify(copy) + ';\n');
}

const SHOTS = [
  {
    /* The first picture since 1.6: the moment a rocket meets a bomb, on
       level 9's rounded board, with the board still full around it. The
       set's old first slide was a board at rest, which in a search result
       is a grid of small faces; what makes the genre's first picture work
       is the burst. Taken when a dozen tiles are swelling rather than at
       a fixed number of milliseconds, because a frame 20ms either side
       is a board at rest or a board half empty. */
    id: 'blast',
    now: true,
    go: async page => {
      await page.evaluate(() => { BL.startLevel(9, { perks: [] }); BL.setScreen('game'); BL.layoutBoard(); });
      await page.waitForTimeout(900);
      await clear(page);
      await settle(page);
      await page.evaluate(() => {
        const G = BL.game, B = G.B, SP = BL.SP;
        G.busy = false; G.hint = null; G.hintT = 0;
        G.score = Math.round((G.starTargets[0] + G.starTargets[1]) / 2);
        G.goals.forEach(g => { g.have = Math.round(g.need * .6); });
        G.charge = 70;
        const mid = Math.floor(B.h / 2), cands = [];
        for (let r = 1; r < B.h - 1; r++) for (let c = 1; c + 1 < B.w - 1; c++) {
          const a = B.cell[r][c], b = B.cell[r][c + 1];
          if (a.tile && b.tile && a.tile.type >= 0 && b.tile.type >= 0 && !a.ice && !b.ice) cands.push([Math.abs(r - mid) + Math.abs(c - B.w / 2), r, c]);
        }
        cands.sort((x, y) => x[0] - y[0]);
        const [, r, c] = cands[0];
        /* two rockets, not a rocket and a bomb: the bomb's three rows and
           three columns emptied a third of the board before the frame was
           taken, and in a search result that read as a board with a hole
           in it. Two rockets take one row and one column. */
        B.cell[r][c].tile.sp = SP.ROW; B.cell[r][c + 1].tile.sp = SP.COL;
        BL.syncStars(); BL.syncGoals(); BL.syncHud();
        window.__mv = [[r, c], [r, c + 1]];
      });
      await clear(page);
      await page.waitForTimeout(400);
      /* The iPad gets the board a moment before, with its specials waiting:
         every frame of the blast photographed at 1032 wide caught the
         refill falling through the cleared row, tiles drawn on top of
         tiles, which reads as a broken screen rather than a burst. */
      if (await page.evaluate(() => window.innerWidth > 700)) {
        await page.evaluate(() => {
          const B = BL.game.B, SP = BL.SP, [[r, c]] = window.__mv;
          [[r + 2, c - 1, SP.PAW], [r - 2, c + 2, SP.COL]].forEach(([rr, cc, sp]) => { const x = B.cell[rr] && B.cell[rr][cc]; if (x && x.tile && x.tile.type >= 0) x.tile.sp = sp; });
        });
        await page.waitForTimeout(600);
        return;
      }
      await page.evaluate(() => { BL.tryMove(window.__mv[0], window.__mv[1]); });
      await page.waitForFunction(() => {
        let n = 0;
        BL.game.B.cell.forEach(row => row.forEach(x => { if (x.tile && x.tile.dying > .05) n++; }));
        return n >= 8;
      }, null, { timeout: 5000, polling: 'raf' }).catch(() => {});
      await page.waitForTimeout(20);
    }
  },
  {
    id: 'board',
    go: async page => {
      await page.evaluate(() => { BL.startLevel(8, { perks: [] }); BL.setScreen('game'); BL.layoutBoard(); });
      await page.waitForTimeout(900);
      await clear(page);
      await settle(page);
      await page.evaluate(() => {
        const G = BL.game, SP = BL.SP;
        [[2, 1, SP.ROW], [4, 5, SP.BOMB], [6, 2, SP.COL], [5, 6, SP.ROW]].forEach(([r, c, sp]) => {
          const cell = G.B.cell[r] && G.B.cell[r][c];
          if (cell && cell.tile && cell.tile.type >= 0) cell.tile.sp = sp;
        });
        G.moves = Math.max(4, G.moves - 7);
        G.score = Math.round((G.starTargets[0] + G.starTargets[1]) / 2);
        G.goals.forEach(g => { g.have = Math.round(g.need * .55); });
        G.charge = 62;
        G.hintT = 0; G.hint = null;
        BL.syncStars(); BL.syncGoals(); BL.syncHud();
      });
    }
  },
  {
    id: 'room',
    go: async page => { await page.evaluate(() => { BL.setScreen('home'); BL.renderHome(); }); }
  },
  {
    /* The second slide since 1.6.1: the room alone, drawn taller, with
       the house jobs, the Play strip and the tab bar out of the picture.
       The whole home screen at search-result size was a room above a
       pile of cards, and the animals laid over the cards cut their words
       in half. The room's own drawing is untouched; it is given more
       height than the home screen can spare. */
    id: 'roomtall',
    go: async page => {
      await page.evaluate(() => { BL.setScreen('home'); BL.renderHome(); });
      await page.waitForTimeout(500);
      await page.evaluate(() => {
        document.querySelectorAll('#scr-home .scroller, #homeFoot, .tabbar, nav, #moodBubble').forEach(e => { e.style.display = 'none'; });
        const cv = document.getElementById('room');
        const wrap = cv.parentElement;
        wrap.style.flex = '1 1 auto';
        const R = BL.room, w = wrap.clientWidth;
        const h = Math.round(Math.min(w * 1.1, window.innerHeight * .62));
        R.w = w; R.h = h; R.ctx = BL.fitCanvas(cv, w, h);
      });
      await page.waitForTimeout(1200);
    }
  },
  {
    id: 'lane',
    go: async page => {
      await page.evaluate(() => {
        BL.setScreen('map');
        const w = document.getElementById('mapWrap');
        /* 39 near the top, so the two hard levels (37, 39) are in frame and
           the lane's far-end label above them is not, under the chip */
        const n = BL.map.nodes.find(x => x.n === 39);
        if (n && w) w.scrollTop = Math.max(0, n.y - w.clientHeight * 0.24);
      });
    }
  },
  {
    id: 'shop',
    keepModal: true,
    /* the house project's payoff: the first room's last job done, and the
       chest that finishes it, over the room it has just finished */
    go: async page => {
      await page.evaluate(() => { BL.setScreen('home'); BL.renderHome(); });
      await page.waitForTimeout(300);
      await page.evaluate(() => { const b = document.querySelector('[data-task]'); if (b) b.click(); });
      await page.waitForTimeout(2200);
      await page.evaluate(() => { const t = document.getElementById('toasts'); if (t) t.innerHTML = ''; });
    }
  },
  {
    /* nap time: today's board half put to bed, in Day */
    id: 'nap',
    go: async page => {
      await page.evaluate(() => {
        BL.save.nap = Object.assign(BL.save.nap || {}, { seen: true, solved: 9, no: 41 });
        BL.nap.open('l:40');
      });
      await page.waitForFunction(() => BL.nap.s.b && BL.nap.s.cell, null, { timeout: 30000 });
      await page.evaluate(() => {
        const S = BL.nap.s, b = S.b, n = b.n;
        for (let r = 0; r < n - 3; r++) S.st[r * n + b.sol[r]] = 2;
        for (let r = n - 3; r < n; r++) for (let c = 0; c < n; c++) if (c !== b.sol[r] && (r + c) % 3 === 0) S.st[r * n + c] = 1;
        S.t = 102000; S.runFrom = 0;
        BL.nap.refresh(); BL.nap.header();
      });
      await page.waitForTimeout(900);
    }
  },
  {
    id: 'gift',
    go: async page => {
      await page.evaluate(() => { BL.setScreen('home'); BL.renderHome(); BL.save.lastGift = 0; BL.save.streak = 3; BL.openDailyGift(); });
      await page.waitForTimeout(600);
    },
    keepModal: true
  },
  {
    id: 'win',
    go: async page => {
      await page.evaluate(() => { BL.startLevel(BL.save.reached, { perks: [] }); BL.setScreen('game'); BL.layoutBoard(); });
      await page.waitForTimeout(900);
      await clear(page);
      await settle(page);
      await page.evaluate(() => {
        const G = BL.game;
        G.score = G.starTargets[2] + 1840;
        G.moves = 0;
        BL.syncStars(); BL.syncHud();
        G.starsEarned = 3;
        BL.showWin();
      });
      await page.waitForTimeout(1600);
      await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
    },
    keepModal: true
  }
];

/* the six animals, alone, on nothing */
async function pets(page) {
  return page.evaluate(() => {
    const out = {};
    BL.BREEDS.forEach((b, i) => {
      const cv = document.createElement('canvas');
      const S = 600;
      cv.width = S; cv.height = S;
      const c = cv.getContext('2d');
      c.translate(S / 2, S * .3);
      BL.art.drawBody(c, BL.art.specOf(i, b.coats[0], b.eyes), S * .42, { mouth: i % 2 ? 'open' : 'smile' });
      /* trimmed to what was drawn, so a slide can stand it on an edge */
      const px = c.getImageData(0, 0, S, S).data;
      let x0 = S, y0 = S, x1 = 0, y1 = 0;
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (px[(y * S + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      const t = document.createElement('canvas');
      t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
      t.getContext('2d').drawImage(cv, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
      out[b.id || ('b' + i)] = t.toDataURL('image/png');
    });
    return out;
  });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const browser = await launch();
  /* the phone unless asked: the app ships for iPhone only (see README.md
     here), and the iPad captures are kept for the day that changes */
  const only = process.argv.slice(2).find(a => a === 'all' || a === 'pad' || a === 'phone') || 'phone';
  for (const dev of DEVICES) {
    if (only !== 'all' && only !== dev.id) continue;
    for (const lang of LANGS) {
      const ctx = await browser.newContext({
        viewport: { width: dev.width, height: dev.height },
        deviceScaleFactor: dev.scale, isMobile: true, hasTouch: true
      });
      const page = await ctx.newPage();
      await page.goto(at('/pawtika.html'), { waitUntil: 'load' });

      /* the breed picker first, on a game nobody has started */
      await page.waitForFunction(() => window.BL, null, { timeout: 20000 });
      await page.evaluate(l => { BL.setLang(l); }, lang);
      /* the picker is the first screen now (onboarding is two screens
         since 31 Oct 2026); a click here would show the coat screen */
      /* the picker was drawn before the language was set; choosing the
         first card draws it again in the right one */
      await page.evaluate(() => { const b = document.querySelector('[data-b="0"]'); if (b) b.click(); });
      await page.waitForTimeout(700);
      if (await page.$('.choiceGrid')) {
        await page.screenshot({ path: path.join(OUT, `${dev.id}-${lang}-breeds.png`) });
        console.log(`${dev.id}-${lang}-breeds`);
      }

      await setup(page);
      await page.evaluate(l => { BL.setLang(l); }, lang);
      if (dev.id === 'phone' && lang === 'en') {
        const p = await pets(page);
        Object.keys(p).forEach(k => fs.writeFileSync(path.join(OUT, `pet-${k}.png`), Buffer.from(p[k].split(',')[1], 'base64')));
        console.log('pets', Object.keys(p).join(' '));
      }
      for (const shot of SHOTS) {
        await clear(page);
        await shot.go(page);
        if (!shot.now) {
          await page.waitForTimeout(1000);
          if (!shot.keepModal) await clear(page);
          await page.waitForTimeout(200);
        }
        await page.screenshot({ path: path.join(OUT, `${dev.id}-${lang}-${shot.id}.png`) });
        /* a shot taken mid-move leaves the move running into the next one */
        if (shot.now) await page.waitForTimeout(2500);
        console.log(`${dev.id}-${lang}-${shot.id}`);
      }
      await ctx.close();
    }
  }
  await browser.close();
  srv.stop();
})().catch(e => { console.error(e); process.exit(1); });
