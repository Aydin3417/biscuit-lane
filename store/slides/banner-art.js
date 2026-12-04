/* The pieces the header and search-result art is built from, drawn by the
   game at the size those two need.

     node store/slides/banner-art.js      ->  raw/big-pet-<breed>.png
                                              raw/tile-<n>.png

   capture.js draws the six animals at 600px for the slides, where they
   stand about 80 points tall. The product page header is 3840 wide and
   puts an animal at 700 to 900px, so they are drawn again here at 2000
   and trimmed, with the same drawBody and the same expressions. The
   tiles are the board's own pieces (paintTile): the six faces, the two
   rockets, the bomb, the rainbow and the paw. Nothing is redrawn by
   hand. */
const path = require('path');
const fs = require('fs');
const { launch, at, serve } = require('../../tools/_pw.js');

const OUT = path.join(__dirname, 'raw');

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve();
  const browser = await launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 800 } });
  await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && BL.art, null, { timeout: 20000 });
  const out = await page.evaluate(() => {
    const trim = cv => {
      const c = cv.getContext('2d'), W = cv.width, H = cv.height;
      const px = c.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3] > 30) {
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
      const t = document.createElement('canvas');
      t.width = x1 - x0 + 1; t.height = y1 - y0 + 1;
      t.getContext('2d').drawImage(cv, x0, y0, t.width, t.height, 0, 0, t.width, t.height);
      return t.toDataURL('image/png');
    };
    const res = {};
    BL.art.BREEDS.forEach((b, i) => {
      const S = 2000, cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const c = cv.getContext('2d');
      c.translate(S / 2, S * .3);
      BL.art.drawBody(c, BL.art.specOf(i, b.coats[0], b.eyes), S * .42, { mouth: i % 2 ? 'open' : 'smile' });
      res['big-pet-' + (b.id || i)] = trim(cv);
    });
    const SP = BL.SP;
    const tiles = [[0, SP.NONE], [1, SP.NONE], [2, SP.NONE], [3, SP.NONE], [4, SP.NONE], [5, SP.NONE],
      [0, SP.ROW], [3, SP.COL], [1, SP.BOMB], [0, SP.RAIN], [2, SP.PAW]];
    tiles.forEach(([t, sp], k) => {
      const S = 520, cv = document.createElement('canvas');
      cv.width = S; cv.height = S;
      const c = cv.getContext('2d');
      c.translate(S / 2, S / 2);
      BL.paintTile(c, t, sp, S * .78, false);
      res['tile-' + k] = trim(cv);
    });
    return res;
  });
  Object.keys(out).forEach(k => fs.writeFileSync(path.join(OUT, k + '.png'), Buffer.from(out[k].split(',')[1], 'base64')));
  console.log(Object.keys(out).join(' '));
  await browser.close();
  srv.stop();
})().catch(e => { console.error(e); process.exit(1); });
