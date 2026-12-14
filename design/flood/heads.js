/* Every place a head is drawn, each canvas shot on its own at twice the
   pixels, to find the ones where an ear or a chin runs off its box.
     node heads.js <out dir> */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'heads';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(at('/pawtika.html'), { waitUntil: 'load' });
    await p.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
    await p.evaluate(() => {
      const S = BL.save;
      S.pets = [0, 1, 2, 3, 4, 5].map(b => BL.makePet(b, 0, 0, 'Pati' + b)); S.activePet = S.pets[0].id;
      S.reached = 25; for (let i = 1; i < 25; i++) S.stars[i] = 3;
      S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
      BL.persist(true); BL.setLang('tr');
    });
    await p.reload({ waitUntil: 'load' });
    await p.waitForFunction(() => window.BL && BL.save.pets.length === 6, null, { timeout: 20000 });
    await p.waitForTimeout(1500);
    const clear = () => p.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; });
    let i = 0;
    const shootAll = async (label, sel) => {
      const els = await p.$$(sel);
      for (const el of els) {
        const box = await el.boundingBox();
        if (!box || box.width < 8) continue;
        await el.screenshot({ path: path.join(OUT, String(++i).padStart(3, '0') + '-' + label + '.png') });
      }
    };
    await clear();
    await p.evaluate(() => BL.setScreen('home')); await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(OUT, '000-home.png') });
    await shootAll('home', '#scr-home canvas[data-face], #scr-home canvas[data-body]');
    await p.evaluate(() => BL.setScreen('family')); await p.waitForTimeout(1000);
    await p.screenshot({ path: path.join(OUT, '000-family.png') });
    await shootAll('family', '.screen.on canvas[data-face], .screen.on canvas[data-body]');
    await p.evaluate(() => BL.setScreen('map')); await p.waitForTimeout(1200);
    await p.screenshot({ path: path.join(OUT, '000-map.png') });
    await p.evaluate(() => BL.openLevelIntro(24)); await p.waitForTimeout(1500);
    await shootAll('card24', '#modals canvas');
    await clear();
    await p.evaluate(() => BL.openLevelIntro(25)); await p.waitForTimeout(1500);
    await shootAll('rescuecard', '#modals canvas');
    await clear();
    await p.evaluate(() => { BL.setScreen('game'); BL.startLevel(24, { perks: [] }); BL.layoutBoard(); }); await p.waitForTimeout(2500);
    await shootAll('rail', '#scr-game canvas:not(#board):not(#scene)');
    await p.evaluate(() => { BL.game.over = true; BL.showWin(); }); await p.waitForTimeout(2000);
    await shootAll('win', '#modals canvas');
    await clear();
    await p.evaluate(() => { BL.game.over = true; BL.showLose(); }); await p.waitForTimeout(2000);
    await shootAll('lose', '#modals canvas');
    await ctx.close();
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(errs.length ? errs.join('\n') : 'ok, no page errors');
  }
})();
