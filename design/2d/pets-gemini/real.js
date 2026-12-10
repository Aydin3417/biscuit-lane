/* The pictures inside the real build (pawtika.html), not a hooked copy.
   node real.js <out dir> [hats|c1|c2|eyes]
   hats: every pet wears a hat and a collar, to check they sit on the pictures.
   c1, c2: every pet in its second or third coat. eyes: every pet with a bought eye colour. */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const [OUT, MODE] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

async function setup(page, mode) {
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.evaluate(mode => {
    const names = ['Marmelat', 'Fındık', 'Karagöz', 'Bal', 'Mavi', 'Pofuduk'];
    const coat = mode === 'c1' ? 1 : mode === 'c2' ? 2 : 0;
    /* blue, amber, copper, grey, green, hazel: none of them the breed's own */
    const EYES = [2, 1, 3, 5, 0, 4];
    BL.save.pets = names.map((n, i) => BL.makePet(i, coat, mode === 'eyes' ? EYES[i] : i === 4 ? 2 : 0, n));
    if (mode === 'hats') {
      const H = ['crown', 'party', 'beanie', 'chef', 'flower', 'party'];
      const C = ['red', 'teal', 'gold', 'plum', 'bandana', 'red'];
      BL.save.pets.forEach((p, i) => { p.hat = H[i]; if (C.length) p.collar = C[i % C.length]; });
    }
    BL.save.activePet = BL.save.pets[0].id;
    const S = BL.save; S.reached = 34; S.coins = 1240; S.treats = 11;
    for (let i = 1; i < 34; i++) S.stars[i] = 2 + (i % 2);
    S.settings.theme = 'light';
    BL.persist(true);
  }, mode);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
  /* the pictures decode on a timer after load; the bundle's scope is closed to us */
  await page.waitForTimeout(2500);
}
const clear = page => page.evaluate(() => {
  const m = document.getElementById('modals'); if (m) m.innerHTML = '';
  document.querySelectorAll('.veil').forEach(v => v.remove());
});
async function board(page, n) {
  await page.evaluate(n => { BL.startLevel(n, { perks: [] }); BL.setScreen('game'); BL.layoutBoard(); }, n);
  await page.waitForTimeout(600); await clear(page);
  await page.evaluate(() => { BL.fast = true; });
  await page.waitForFunction(() => { const G = BL.game; return G && G.B && !G.busy; }, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.evaluate(() => { BL.fast = false; });
  await page.waitForTimeout(400); await clear(page);
}

(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
    await setup(page, MODE);
    for (const n of [4, 22]) {
      await board(page, n);
      await page.screenshot({ path: path.join(OUT, 'board-' + n + '.png') });
    }
    for (const scr of ['home', 'family']) {
      await page.evaluate(scr => { BL.setScreen(scr); if (scr === 'home') BL.renderHome(); }, scr);
      await page.waitForTimeout(1500); await clear(page);
      await page.screenshot({ path: path.join(OUT, scr + '.png') });
    }
    await page.close();
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
  }
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'ok, no page errors');
})().catch(e => { console.error(e.stack); process.exit(1); });
