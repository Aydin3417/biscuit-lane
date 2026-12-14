/* the screens a player sees most, for a text audit: home, map, level card,
   game, win, lose, shop, family (Turkish) */
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'design/flood/screens';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const srv = await serve(); const browser = await launch(); const errs = [];
  const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1.5 });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.evaluate(() => {
    BL.save.pets = [BL.makePet(0, 0, 0, 'Marmelat'), BL.makePet(1, 0, 0, 'Fındık')]; BL.save.activePet = BL.save.pets[0].id;
    const S = BL.save; S.reached = 15; for (let i = 1; i < 15; i++) S.stars[i] = 3; S.winRun = 3;
    S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 }); BL.persist(true); BL.setLang('tr');
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
  const shot = async n => { await page.waitForTimeout(700); await page.screenshot({ path: OUT + '/' + n + '.png' }); };
  const clear = () => page.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; document.querySelectorAll('.veil').forEach(v => v.remove()); });
  await shot('0-first');
  await clear();
  for (const s of ['home', 'map', 'shop', 'family']) { await page.evaluate(s => BL.setScreen(s), s); await shot('1-' + s); }
  await page.evaluate(() => BL.openLevelIntro(15)); await shot('2-card');
  await clear();
  await page.evaluate(() => { BL.startLevel(14, { perks: [] }); BL.setScreen('game'); BL.layoutBoard(); });
  await page.waitForTimeout(3000); await clear(); await shot('3-game');
  await page.evaluate(() => BL.showLose && BL.showLose()); await shot('4-lose');
  await clear();
  await page.evaluate(() => BL.showWin && BL.showWin(3)); await shot('5-win');
  await clear();
  await page.evaluate(() => BL.openSettings()); await shot('6-settings');
  await browser.close(); if (srv && srv.stop) srv.stop();
  console.log(errs.length ? errs.join('\n') : 'ok');
})();
