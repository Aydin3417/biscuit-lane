/* the level card and the home play bar for a rescue level */
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
(async () => {
  const srv = await serve(); const browser = await launch(); const errs = [];
  const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.evaluate(() => {
    BL.save.pets = [BL.makePet(0, 0, 0, 'Marmelat')]; BL.save.activePet = BL.save.pets[0].id;
    const S = BL.save; S.reached = 15; for (let i = 1; i < 15; i++) S.stars[i] = 3;
    S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 }); BL.persist(true); BL.setLang('tr');
  });
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { const m = document.getElementById('modals'); if (m) m.innerHTML = ''; document.querySelectorAll('.veil').forEach(v => v.remove()); BL.setScreen('home'); });
  await page.waitForTimeout(800);
  await page.screenshot({ path: 'out3/home.png' });
  await page.evaluate(() => BL.openLevelIntro(15));
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'out3/card.png' });
  await browser.close(); if (srv && srv.stop) srv.stop();
  console.log(errs.length ? errs.join('\n') : 'ok');
})();
