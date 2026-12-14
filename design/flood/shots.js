/* The flood trial in the real build (pawtika.html).
   node shots.js <out dir> [video]
   Stills: the opening banner, the water rising, the animal in danger, a
   win and a loss. With "video" it also films a sped-up game: real moves
   chosen by the game's own hint, the water set to rise faster so the
   danger arrives within a minute, and the goal topped up near the end so
   the take finishes on a close win. */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const [OUT, MODE] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });
const LEVEL = 5;

async function setup(page) {
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.evaluate(() => {
    BL.save.pets = [BL.makePet(0, 0, 0, 'Marmelat'), BL.makePet(1, 0, 0, 'Fındık')];
    BL.save.activePet = BL.save.pets[0].id;
    const S = BL.save; S.reached = 12; S.coins = 1240; S.treats = 11;
    for (let i = 1; i < 12; i++) S.stars[i] = 3;
    S.settings.theme = 'light';
    S.seen = Object.assign(S.seen || {}, { intro: 1 });
    BL.persist(true);
    BL.setLang('tr');
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
}
const clear = page => page.evaluate(() => {
  const m = document.getElementById('modals'); if (m) m.innerHTML = '';
  document.querySelectorAll('.veil').forEach(v => v.remove());
});
async function start(page) {
  await page.evaluate(n => { BL.startLevel(n, { perks: [], flood: true }); BL.setScreen('game'); BL.layoutBoard(); }, LEVEL);
  await page.waitForTimeout(300); await clear(page);
}
const move = page => page.evaluate(async () => {
  const G = BL.game;
  if (G.over || G.busy) return false;
  const m = BL.bestHint();
  if (!m) return false;
  await BL.tryMove(m[0], m[1]);
  return true;
});
const setWater = (page, rows) => page.evaluate(r => { const G = BL.game; G.flood = r; BL.flood.sync(); }, rows);
const waitIdle = page => page.waitForFunction(() => { const G = BL.game; return G && !G.busy; }, null, { timeout: 20000 }).catch(() => {});

(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    /* ---- stills ---- */
    const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
    await setup(page);
    await start(page);
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(OUT, '1-banner.png') });
    await page.waitForTimeout(2400); await waitIdle(page);
    for (let i = 0; i < 3; i++) { await move(page); await waitIdle(page); await page.waitForTimeout(500); }
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(OUT, '2-rising.png') });
    await setWater(page, 7.2);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: path.join(OUT, '3-danger.png') });
    /* a win: the goal one short, and a move to finish it */
    await waitIdle(page);
    await page.evaluate(() => { const G = BL.game; G.goals.forEach(g => { g.have = Math.max(g.have, g.need - 1); }); BL.syncGoals(); });
    await move(page);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT, '4-saved.png') });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, '5-saved-later.png') });
    /* a loss: the water one move off the top */
    await start(page);
    await page.waitForTimeout(3300); await waitIdle(page); await clear(page);
    await setWater(page, 7.9);
    await page.evaluate(() => { BL.flood.F.rise = 1.2; });
    await page.waitForTimeout(1200);
    await move(page);
    await page.waitForTimeout(1300);
    await page.screenshot({ path: path.join(OUT, '6-drowned.png') });
    await page.waitForTimeout(2200);
    await page.screenshot({ path: path.join(OUT, '7-lose-card.png') });
    await page.close();

    /* ---- the film ---- */
    if (MODE === 'video') {
      const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: { width: 430, height: 932 } } });
      const vp = await ctx.newPage();
      vp.on('pageerror', e => errs.push(e.message));
      await vp.goto(at('/pawtika.html'), { waitUntil: 'load' });
      await setup(vp);
      await vp.evaluate(() => { BL.flood.F.rise = .75; });
      await start(vp);
      await vp.waitForTimeout(3200); await waitIdle(vp);
      for (let i = 0; i < 40; i++) {
        const k = await vp.evaluate(() => BL.flood.danger());
        if (k > .6) await vp.evaluate(() => { const G = BL.game; G.goals.forEach(g => { g.have = Math.max(g.have, g.need - 2); }); BL.syncGoals(); });
        if (!(await move(vp))) break;
        await waitIdle(vp);
        await vp.waitForTimeout(650);
        if (await vp.evaluate(() => BL.game.over)) break;
      }
      await vp.waitForTimeout(3500);
      const v = vp.video();
      await ctx.close();
      if (v) fs.renameSync(await v.path(), path.join(OUT, 'flood-demo.webm'));
    }
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'ok, no page errors');
})().catch(e => { console.error(e.stack); process.exit(1); });
