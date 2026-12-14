/* Stills of every peril in the real build (pawtika.html).
   node perils.js <out dir> [kinds, e.g. frost,dark] 
   For each kind: the banner, early, in danger, won, lost, the lose card. */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'out2';
const KINDS = (process.argv[3] || 'flood,frost,dark,balloon').split(',');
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
const start = async (page, kind) => {
  await page.evaluate(([n, k]) => { BL.startLevel(n, { perks: [], peril: k }); BL.setScreen('game'); BL.layoutBoard(); }, [LEVEL, kind]);
  await page.waitForTimeout(300); await clear(page);
};
const move = page => page.evaluate(async () => {
  const G = BL.game;
  if (G.over || G.busy) return false;
  const m = BL.bestHint();
  if (!m) return false;
  await BL.tryMove(m[0], m[1]);
  return true;
});
const waitIdle = page => page.waitForFunction(() => { const G = BL.game; return G && !G.busy; }, null, { timeout: 20000 }).catch(() => {});
/* push the peril to "near" without playing it there */
const push = (page, kind, how) => page.evaluate(([k, how]) => {
  const G = BL.game, P = BL.peril.P;
  if (k === 'flood') { G.flood = how === 'lose' ? 8.4 : 7.2; BL.peril.sync(); }
  if (k === 'dark') { G.light = how === 'lose' ? 1.6 : 2.2; }
  if (k === 'balloon') { G.lift = how === 'lose' ? 5.3 : 4.4; }
  if (k === 'balance') { G.tilt = how === 'lose' ? .96 : .7; G.wind = 1; }
  if (k === 'raft') { G.drift = how === 'lose' ? .97 : .78; }
  if (k === 'fuse') { G.spark = how === 'lose' ? 17.5 : 14; }
  if (k === 'frost') {
    const want = how === 'lose' ? .385 : .33;
    let guard = 0;
    while (BL.peril.frostShare() < want && guard++ < 80) {
      const B = G.B, cand = [];
      for (let r = 0; r < B.h; r++) for (let c = 0; c < B.w; c++) {
        const x = B.cell[r][c];
        if (x.hole || x.ice || !x.tile || x.tile.type < 0 || x.tile.sp) continue;
        const near = [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].some(([a,b]) => B.cell[a] && B.cell[a][b] && B.cell[a][b].frost && B.cell[a][b].ice);
        if (near) cand.push(x);
      }
      if (!cand.length) break;
      const x = cand[Math.floor(Math.random() * cand.length)]; x.ice = 1; x.frost = 1;
    }
  }
}, [kind, how]);
(async () => {
  const srv = await serve();
  const browser = await launch();
  const errs = [];
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 });
    page.on('pageerror', e => errs.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
    await setup(page);
    for (const kind of KINDS) {
      const shot = name => page.screenshot({ path: path.join(OUT, kind + '-' + name + '.png') });
      await start(page, kind);
      await page.waitForTimeout(900); await shot('1-banner');
      await page.waitForTimeout(2400); await waitIdle(page);
      for (let i = 0; i < 3; i++) { await move(page); await waitIdle(page); await page.waitForTimeout(400); }
      await page.waitForTimeout(700); await shot('2-early');
      await push(page, kind, 'near'); await page.waitForTimeout(1500); await shot('3-danger');
      await waitIdle(page);
      await page.evaluate(() => { const G = BL.game; G.goals.forEach(g => { g.have = Math.max(g.have, g.need - 1); }); BL.syncGoals(); });
      for (let i = 0; i < 6 && !(await page.evaluate(() => BL.game.over)); i++) { await move(page); await waitIdle(page); }
      await page.waitForTimeout(300); await shot('4-won');
      await start(page, kind);
      await page.waitForTimeout(3300); await waitIdle(page); await clear(page);
      await push(page, kind, 'lose');
      await page.evaluate(k => { const P = BL.peril.P; if (k === 'flood') P.flood.rise = 1.2; if (k === 'dark') P.dark.fade = 1; if (k === 'balloon') P.balloon.rise = 1; if (k === 'frost') P.frost.spread = 8; if (k === 'balance') P.balance.push = .4; if (k === 'raft') P.raft.current = .2; if (k === 'fuse') P.fuse.burn = 4; }, kind);
      await page.waitForTimeout(600);
      await move(page); await page.waitForTimeout(1300); await shot('5-lost');
      await page.waitForTimeout(2300); await shot('6-card');
      await page.evaluate(() => { const P = BL.peril.P; P.flood.rise = .55; P.dark.fade = .48; P.balloon.rise = .45; P.frost.spread = 1.3; P.balance.push = .15; P.raft.current = .072; P.fuse.burn = 1.1; });
    }
    await page.close();
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
  }
  console.log(errs.length ? 'ERRORS\n' + [...new Set(errs)].join('\n') : 'ok, no page errors');
})().catch(e => { console.error(e.stack); process.exit(1); });
