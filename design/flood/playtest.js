/* Every rescue played on its real clock in the real build, by a player
   who picks a good move (bestHint) and thinks between moves the way a
   person does: a quick one 1.5-3 s, a slow one 3-5 s. For each game:
   won or lost, seconds, moves, the danger's peak, how often it was
   pushed back, shuffles, and errors; stills of the first game of each.
     node playtest.js <out dir> [kinds] [games] */
const fs = require('fs');
const path = require('path');
const ROOT = 'C:/Users/yldze/Documents/candyGame';
const { launch, at, serve } = require(ROOT + '/tools/_pw.js');
const OUT = process.argv[2] || 'playtest';
const AT = { flood: 15, frost: 25, balloon: 35, raft: 45, dark: 55, balance: 62, fuse: 65 };
const KINDS = (process.argv[3] || Object.keys(AT).join(',')).split(',');
const GAMES = +process.argv[4] || 4;
fs.mkdirSync(OUT, { recursive: true });
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

async function playKind(browser, kind, lines) {
  const ctx = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(at('/pawtika.html'), { waitUntil: 'load' });
  await p.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await p.evaluate(n => {
    const S = BL.save; S.pets = [BL.makePet(0, 0, 0, 'Marmelat')]; S.activePet = S.pets[0].id;
    S.reached = n; for (let i = 1; i < n; i++) S.stars[i] = 3; S.hearts = 5;
    S.settings.theme = 'light'; S.seen = Object.assign(S.seen || {}, { intro: 1 });
    BL.persist(true); BL.setLang('tr');
  }, AT[kind]);
  await p.reload({ waitUntil: 'load' });
  await p.waitForFunction(() => window.BL && BL.save.pets.length, null, { timeout: 20000 });
  await p.waitForTimeout(1500);
  for (let g = 0; g < GAMES; g++) {
    const pace = ['quick', 'medium', 'slow'][g % 3];
    await p.evaluate(([n, g]) => {
      document.getElementById('modals').innerHTML = '';
      BL.setScreen('game'); BL.startLevel(n, { perks: [], reseed: g }); BL.layoutBoard();
    }, [AT[kind], g]);
    await p.waitForTimeout(400);
    await p.evaluate(() => { document.getElementById('modals').innerHTML = ''; document.querySelectorAll('.coach,.tutorial').forEach(e => e.remove()); });
    const t0 = Date.now();
    let moves = 0, peak = 0, backs = 0, last = 0, shotMid = false, shuffles = 0;
    const shot = name => g === 0 ? p.screenshot({ path: path.join(OUT, `${kind}-${name}.png`) }) : null;
    await p.waitForTimeout(1200); await shot('1-start');
    while (Date.now() - t0 < 240000) {
      const st = await p.evaluate(() => {
        const G = BL.game, m = document.getElementById('modals');
        if (m && m.children.length && !G.over) m.innerHTML = '';
        const sh = [...document.querySelectorAll('.toast')].some(t => /karıştır|shuffl/i.test(t.textContent));
        return { over: G.over, busy: G.busy, k: BL.peril.progress(), sh };
      });
      if (st.sh) shuffles++;
      peak = Math.max(peak, st.k);
      if (st.k < last - .03) backs++;
      last = st.k;
      if (!shotMid && st.k > .6) { shotMid = true; await shot('2-danger'); }
      if (st.over) break;
      if (st.busy) { await p.waitForTimeout(120); continue; }
      await p.waitForTimeout(Math.round(pace === 'quick' ? 1500 + rnd() * 1500 : pace === 'medium' ? 3000 + rnd() * 1500 : 4500 + rnd() * 1500));
      const did = await p.evaluate(async () => {
        const G = BL.game; if (G.over || G.busy) return false;
        const m = BL.bestHint(); if (!m) return false;
        BL.tryMove(m[0], m[1]); return true;
      });
      if (did) moves++;
    }
    const secs = Math.round((Date.now() - t0) / 1000);
    await p.waitForTimeout(2600);
    const end = await p.evaluate(() => {
      const G = BL.game; const sc = G.goals && G.goals[0];
      return { lost: !!G.perilLost, have: sc ? sc.have : 0, need: sc ? sc.need : 0, over: G.over };
    });
    await shot('3-end');
    const res = end.lost ? 'LOST' : end.over ? 'won ' : 'TIMEOUT';
    lines.push(`${kind.padEnd(8)} ${pace.padEnd(6)} ${res} ${String(secs).padStart(3)}s ${String(moves).padStart(3)} moves  peak ${Math.round(peak * 100)}%  pushed back ${backs}x  shuffles ${shuffles}  score ${end.have}/${end.need}`);
  }
  if (errs.length) lines.push(kind + ' ERRORS: ' + [...new Set(errs)].join(' | '));
  await ctx.close();
}
(async () => {
  const srv = await serve();
  const browser = await launch();
  const lines = [];
  try {
    const queue = KINDS.slice();
    const lane = async () => { while (queue.length) await playKind(browser, queue.shift(), lines); };
    await Promise.all([lane(), lane(), lane()]);
  } finally {
    await browser.close();
    if (srv && srv.stop) srv.stop();
    console.log(lines.sort().join('\n'));
  }
})().catch(e => { console.error(e.stack); process.exit(1); });
