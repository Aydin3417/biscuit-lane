/* A take of the rescue animal's faces, for showing: a real rescue in the
   real build, played by the game's own hint, filmed for twenty-odd
   seconds so the start at each step, the relief at each push-back and
   the blinks are all in it.   node faces.js <out dir> [kind] [level] */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'faces';
const KIND = process.argv[3] || 'balloon';
const LVL = +process.argv[4] || 35;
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
    await p.evaluate((n) => {
      BL.save.pets = [BL.makePet(0, 0, 0, 'Marmelat')];
      BL.save.activePet = BL.save.pets[0].id;
      const S = BL.save; S.reached = n; for (let i = 1; i < n; i++) S.stars[i] = 3;
      S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
      BL.persist(true); BL.setLang('tr');
    }, LVL);
    await p.reload({ waitUntil: 'load' });
    await p.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
    await p.waitForTimeout(1200);
    await p.evaluate(([n, k]) => {
      const m = document.getElementById('modals'); if (m) m.innerHTML = '';
      document.querySelectorAll('.veil').forEach(v => v.remove());
      try { BL.setScreen('game'); BL.startLevel(n, { perks: [], peril: k }); BL.layoutBoard(); } catch (e) { return e.stack; }
    }, [LVL, KIND]).then(r => r && console.log('STACK', r));
    const t0 = Date.now();
    /* first nothing, so the danger comes on (glances, then a start at
       each step, then scared); then the save, move after move */
    for (let w = +process.argv[5] || 0; w > 0; w -= 2000) {
      await p.waitForTimeout(2000);
      console.log('t', ((Date.now() - t0) / 1000).toFixed(0), await p.evaluate(() => JSON.stringify({ k: +BL.peril.progress().toFixed(2), busy: BL.game.busy, modal: document.querySelectorAll('#modals > *, .coach, .tutorial').length, cls: [...document.querySelectorAll('#modals > *, .coach, .tutorial')].map(e => e.className).join(' ') })));
    }
    while (Date.now() - t0 < 26000) {
      await p.waitForFunction(() => !BL.game.busy, null, { timeout: 20000 }).catch(() => {});
      if (await p.evaluate(() => BL.game.over)) break;
      /* two moves, then a pause, so the danger steps in between */
      await p.evaluate(async () => { const m = BL.bestHint(); if (m) await BL.tryMove(m[0], m[1]); });
      await p.waitForTimeout(900);
    }
    await p.waitForTimeout(2500);
    const v = p.video();
    await ctx.close();
    if (v) fs.renameSync(await v.path(), path.join(OUT, KIND + '.webm'));
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(errs.length ? errs.join('\n') : 'ok, no page errors');
  }
})();
