/* A peril (the flood, frost, the dark, the balloons), played through
   the real 40-game.js by the solver's human policy, which knows nothing
   about it: it plays the goal, so what it measures is a player who has
   not yet learned what pushes the peril back.

     node test/peril.js <kind> [games] [levels, e.g. 5,12,30] [key=value ...]

   key=value sets one of PERIL[kind]'s numbers for the run, e.g. rise=.6 */
const { loadGame } = require('./_game.js');
const { humanMove } = require('./_solver.js');
const kind = process.argv[2] || 'flood';
const games = +process.argv[3] || 20;
const levels = (process.argv[4] || '5,12,30').split(',').map(Number);
const { ctx, vm } = loadGame();
const X = vm.runInContext('({ G, startLevel, tryMove, PERIL, mulberry, perilProgress })', ctx);
const { G, startLevel, tryMove, PERIL, mulberry, perilProgress } = X;
process.argv.slice(5).forEach(kv => { const [k, v] = kv.split('='); PERIL[kind][k] = +v; });
const events = vm.runInContext('__events', ctx);
const tick = () => new Promise(r => setImmediate(r));
(async () => {
  for (const n of levels) {
    let won = 0, lost = 0, ran = 0, peak = 0, made = 0, near = 0;
    for (let g = 0; g < games; g++) {
      ctx.Math.random = mulberry((n * 50021 + g * 7331) >>> 0);
      events.length = 0;
      startLevel(n, { peril: kind, reseed: g });
      G.busy = false;
      let top = 0, turns = 0;
      while (!G.over && turns++ < 120) {
        const m = humanMove(G.B, G.goals);
        if (!m) break;
        await tryMove(m[0], m[1]);
        top = Math.max(top, perilProgress());
      }
      await tick();
      made += G.made;
      peak += top;
      if (events.includes('goal')) { won++; if (top > .8) near++; }
      else if (G.perilLost) lost++; else ran++;
    }
    console.log(kind + ' level ' + n + ': won ' + won + '/' + games + ' (' + near + ' past 80%)' +
      ', lost to it ' + lost + ', out of moves ' + ran + ', peak ' + Math.round(peak / games * 100) + '%, moves ' + (made / games).toFixed(1) +
      '  ' + JSON.stringify(PERIL[kind]));
  }
})().catch(e => { console.error(e.stack); process.exit(1); });
