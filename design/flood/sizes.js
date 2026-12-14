/* Every screen a pet is on, at every size a phone or tablet comes in,
   to find the ones where the animal runs off its frame.
     node sizes.js <out dir> */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'sizes';
fs.mkdirSync(OUT, { recursive: true });
const SIZES = (process.argv[3] ? JSON.parse(process.argv[3]) : [[360, 640], [375, 667], [390, 844], [430, 932], [600, 800], [768, 1024], [1024, 768], [1280, 720]]);
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    for (const [w, h] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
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
      await p.waitForTimeout(1500);
      const clear = () => p.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; });
      const tag = w + 'x' + h;
      await clear();
      await p.evaluate(() => BL.setScreen('home'));
      await p.waitForTimeout(1200);
      await p.screenshot({ path: path.join(OUT, tag + '-1home.png') });
      await p.evaluate(() => BL.openLevelIntro(25));
      await p.waitForTimeout(1500);
      await p.screenshot({ path: path.join(OUT, tag + '-2card.png') });
      await clear();
      for (const k of ['flood', 'balloon']) {
        await p.evaluate(kind => { BL.setScreen('game'); BL.startLevel(25, { perks: [], peril: kind }); BL.layoutBoard(); }, k);
        await p.waitForTimeout(2200);
        /* the danger far along, so what is drawn is at its biggest */
        await p.evaluate(() => { for (let i = 0; i < 14; i++) BL.peril.step && BL.peril.step(); });
        await p.waitForTimeout(1500);
        await p.screenshot({ path: path.join(OUT, tag + '-3' + k + '.png') });
      }
      await p.evaluate(() => { BL.game.over = true; BL.showWin(); });
      await p.waitForTimeout(2200);
      await p.screenshot({ path: path.join(OUT, tag + '-4win.png') });
      await ctx.close();
    }
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(errs.length ? errs.join('\n') : 'ok, no page errors');
  }
})();
