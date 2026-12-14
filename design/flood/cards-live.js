/* The cards' animals, filmed: the rescue card, a win card and a lose
   card for each of the six breeds, three seconds each, so the blinks,
   hops and trembles can be seen and every breed's pictures are checked.
     node cards-live.js <out dir> */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'cards-live';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: { width: 430, height: 932 } } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.goto(at('/pawtika.html'), { waitUntil: 'load' });
    await p.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
    await p.evaluate(() => {
      const S = BL.save;
      S.pets = [0, 1, 2, 3, 4, 5].map(b => BL.makePet(b, b % 3, 0, 'Pati' + b));
      S.activePet = S.pets[0].id;
      S.reached = 25; for (let i = 1; i < 25; i++) S.stars[i] = 3;
      S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
      BL.persist(true); BL.setLang('tr');
    });
    await p.reload({ waitUntil: 'load' });
    await p.waitForFunction(() => window.BL && BL.save.pets.length === 6, null, { timeout: 20000 });
    await p.waitForTimeout(1500);
    const clear = () => p.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; });
    await clear();
    for (let b = 0; b < 6; b++) {
      await p.evaluate(i => { BL.save.activePet = BL.save.pets[i].id; BL.openLevelIntro(25); }, b);
      await p.waitForTimeout(2600);
      await p.screenshot({ path: path.join(OUT, 'rescue-' + b + '.png') });
      await clear();
      await p.evaluate(() => { BL.setScreen('game'); BL.startLevel(7, { perks: [] }); BL.layoutBoard(); });
      await p.waitForTimeout(400);
      await p.evaluate(() => { BL.game.over = true; BL.showWin(); });
      await p.waitForTimeout(3200);
      await p.screenshot({ path: path.join(OUT, 'win-' + b + '.png') });
      await clear();
      await p.evaluate(() => { BL.game.over = true; BL.showLose(); });
      await p.waitForTimeout(2600);
      await p.screenshot({ path: path.join(OUT, 'lose-' + b + '.png') });
      await clear();
      await p.evaluate(() => BL.setScreen('map'));
    }
    const v = p.video();
    await ctx.close();
    if (v) fs.renameSync(await v.path(), path.join(OUT, 'cards.webm'));
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(errs.length ? errs.join('\n') : 'ok, no page errors');
  }
})();
