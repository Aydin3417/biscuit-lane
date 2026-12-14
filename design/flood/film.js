/* A short sped-up take of each peril in the real build, for showing.
   node film.js <out dir> [kinds]
   Real moves from the game's own hint; the peril set to come on faster
   so the danger arrives inside half a minute, and the goals topped up
   once it is near, so each take ends on a close save. */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'film';
const KINDS = (process.argv[3] || 'flood,frost,dark,balloon,balance,raft,fuse').split(',');
fs.mkdirSync(OUT, { recursive: true });
const FAST = { flood: { rise: .8 }, frost: { spread: 2.6 }, dark: { fade: .75 }, balloon: { rise: .75 }, balance: { push: .26 }, raft: { current: .13 }, fuse: { burn: 1.9 } };
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    for (const kind of KINDS) {
      const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: { width: 430, height: 932 } } });
      const p = await ctx.newPage();
      p.on('pageerror', e => errs.push(kind + ': ' + e.message));
      await p.goto(at('/pawtika.html'), { waitUntil: 'load' });
      await p.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
      await p.evaluate(() => {
        BL.save.pets = [BL.makePet(0, 0, 0, 'Marmelat'), BL.makePet(1, 0, 0, 'Fındık')];
        BL.save.activePet = BL.save.pets[0].id;
        const S = BL.save; S.reached = 12; for (let i = 1; i < 12; i++) S.stars[i] = 3;
        S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
        BL.persist(true); BL.setLang('tr');
      });
      await p.reload({ waitUntil: 'load' });
      await p.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
      await p.waitForTimeout(1500);
      const t0 = Date.now();
      await p.evaluate(([k, f]) => {
        Object.assign(BL.peril.P[k], f);
        const m = document.getElementById('modals'); if (m) m.innerHTML = '';
        document.querySelectorAll('.veil').forEach(v => v.remove());
        BL.startLevel(5, { perks: [], peril: k }); BL.setScreen('game'); BL.layoutBoard();
      }, [kind, FAST[kind]]);
      await p.waitForTimeout(3300);
      for (let i = 0; i < 40; i++) {
        await p.waitForFunction(() => !BL.game.busy, null, { timeout: 20000 }).catch(() => {});
        if (await p.evaluate(() => BL.game.over)) break;
        if (await p.evaluate(() => BL.peril.progress() > .72))
          await p.evaluate(() => { const G = BL.game; G.goals.forEach(g => { g.have = Math.max(g.have, g.need - 2); }); BL.syncGoals(); });
        const ok = await p.evaluate(async () => { const m = BL.bestHint(); if (!m) return false; await BL.tryMove(m[0], m[1]); return true; });
        if (!ok) break;
        await p.waitForTimeout(550);
      }
      await p.waitForTimeout(3000);
      const v = p.video();
      await ctx.close();
      if (v) fs.renameSync(await v.path(), path.join(OUT, kind + '.webm'));
      fs.writeFileSync(path.join(OUT, kind + '.start'), String((t0 - 0) && 1.6));
    }
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
  }
  console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'ok, no page errors');
})().catch(e => { console.error(e.stack); process.exit(1); });
