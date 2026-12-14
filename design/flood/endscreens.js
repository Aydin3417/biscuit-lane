/* The end-of-level cards (win and lose, an ordinary level and a rescue)
   at every size a phone or tablet comes in, measured every 120 ms for
   three seconds so the hop and the entrance are caught: for each frame,
   how far the pet's canvas runs past the card's visible box and past the
   window, and whether the canvas's own edge rows have paint on them (a
   head cut by its own box). Shots of the worst frame of each.
     node endscreens.js <out dir> */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'endscreens';
fs.mkdirSync(OUT, { recursive: true });
const SIZES = [[360, 640], [375, 667], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1280, 800]];
const CASES = [
  { tag: 'win24', n: 24, end: 'win' },
  { tag: 'lose24', n: 24, end: 'lose' },
  { tag: 'win25', n: 25, end: 'win' },
  { tag: 'lose25', n: 25, end: 'lose' },
];
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  const rows = [];
  try {
    for (const [w, h] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const p = await ctx.newPage();
      p.on('pageerror', e => errs.push(w + 'x' + h + ': ' + e.message));
      await p.goto(at('/pawtika.html'), { waitUntil: 'load' });
      await p.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
      await p.evaluate(() => {
        const S = BL.save;
        S.pets = [BL.makePet(0, 0, 0, 'Marmelat')]; S.activePet = S.pets[0].id;
        S.reached = 25; for (let i = 1; i < 25; i++) S.stars[i] = 3;
        S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
        BL.persist(true); BL.setLang('tr');
      });
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
      await p.waitForTimeout(1200);
      for (const cs of CASES) {
        await p.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; });
        await p.evaluate(n => { BL.setScreen('game'); BL.startLevel(n, { perks: [] }); BL.layoutBoard(); }, cs.n);
        await p.waitForTimeout(1500);
        await p.evaluate(end => { BL.game.over = true; if (end === 'win') BL.showWin(); else BL.showLose(); }, cs.end);
        let worst = { score: -1 };
        for (let f = 0; f < 26; f++) {
          await p.waitForTimeout(120);
          const m = await p.evaluate(() => {
            const cv = document.querySelector('#modals .winPet canvas');
            if (!cv) return null;
            const sh = cv.closest('.sheet');
            const r = cv.getBoundingClientRect(), s = sh.getBoundingClientRect();
            /* paint on the canvas's own top and side rows: the head cut by its box */
            const c = cv.getContext('2d'), W = cv.width, H = cv.height;
            const row = (y) => { const d = c.getImageData(0, y, W, 1).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
            const col = (x) => { const d = c.getImageData(x, 0, 1, H).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) n++; return n; };
            return {
              overCardTop: Math.round(s.top - r.top), overWinTop: Math.round(-r.top), overWinBot: Math.round(s.bottom - innerHeight),
              cardScrolls: sh.scrollHeight > sh.clientHeight + 1, scrollTop: sh.scrollTop,
              edgeTop: row(0) + row(1), edgeL: col(0), edgeR: col(W - 1), edgeBot: row(H - 1)
            };
          });
          if (!m) continue;
          const score = Math.max(m.overCardTop, m.overWinTop, 0) * 10 + m.edgeTop + m.edgeL + m.edgeR + m.edgeBot;
          if (score > worst.score) {
            worst = Object.assign({ score, f }, m);
            await p.screenshot({ path: path.join(OUT, `${w}x${h}-${cs.tag}.png`) });
          }
        }
        rows.push(`${(w + 'x' + h).padEnd(10)} ${cs.tag.padEnd(7)} overCard ${worst.overCardTop} overWin ${worst.overWinTop} edges t${worst.edgeTop} b${worst.edgeBot} l${worst.edgeL} r${worst.edgeR} scrolls ${worst.cardScrolls} cutBottom ${worst.overWinBot}`);
      }
      await ctx.close();
    }
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(rows.join('\n'));
    console.log(errs.length ? errs.join('\n') : 'ok, no page errors');
  }
})();
