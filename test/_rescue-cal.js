/* calibration for the rescue board: score per move and when each danger wins, goal off */
const { loadGame } = require('./_game.js');
const { humanMove } = require('./_solver.js');
const { ctx, vm } = loadGame();
const X = vm.runInContext('({ G, startLevel, tryMove, PERIL, mulberry, perilProgress })', ctx);
const { G, startLevel, tryMove, PERIL, mulberry } = X;
PERIL.board.goal = 1e9;
process.argv.slice(3).forEach(kv => { const [k, v] = kv.split('='); const [a, b] = k.split('.'); PERIL[a][b] = +v; });
(async () => {
  for (const kind of (process.argv[2] || 'flood,frost,dark,balloon,balance,raft,fuse').split(',')) {
    const at = { 10: [], 15: [], 20: [], 25: [] }, death = [];
    for (let g = 0; g < 10; g++) {
      ctx.Math.random = mulberry((g * 7331 + 11) >>> 0);
      startLevel(25, { peril: kind, reseed: g });
      G.busy = false;
      let turns = 0;
      while (!G.over && turns++ < 80) {
        const m = humanMove(G.B, G.goals); if (!m) break;
        await tryMove(m[0], m[1]);
        if (at[G.made]) at[G.made].push(G.score);
      }
      death.push(G.perilLost ? G.made : 99);
    }
    const med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : '-';
    console.log(kind, 'score@10/15/20/25', [10, 15, 20, 25].map(k => med(at[k])).join(' / '), ' lost at move (median)', med(death), JSON.stringify(death));
  }
})().catch(e => { console.error(e.stack); process.exit(1); });
