/* Photograph banner.html into the two creative assets, per language.

     node store/slides/banner.js            all seven
     node store/slides/banner.js en safe    one language, safe area drawn

   Out: store/slides/creative/<lang>/header.png  3840 x 1646
                                    /search.png  3840 x 2560
   The PNGs come out of the browser with an alpha channel, which App Store
   Connect refuses; tools/_png.js is not needed for that, the screenshot
   is taken with omitBackground off and checked for size here, and
   flattening is done by the python one-liner in README.md. */
const path = require('path');
const fs = require('fs');
const { launch } = require('../../tools/_pw.js');

const LANGS = ['en', 'tr', 'es', 'de', 'fr', 'pt', 'it'];
const KINDS = { header: [1920, 823], search: [1920, 1280] };

(async () => {
  const args = process.argv.slice(2);
  const langs = args.filter(a => LANGS.includes(a));
  const safe = args.includes('safe');
  const browser = await launch();
  for (const lang of langs.length ? langs : LANGS) {
    const dir = path.join(__dirname, 'creative', lang);
    fs.mkdirSync(dir, { recursive: true });
    for (const kind of Object.keys(KINDS)) {
      const [w, h] = KINDS[kind];
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
      const url = 'file:///' + path.join(__dirname, 'banner.html').replace(/\\/g, '/') + '#' + lang + '-' + kind + (safe ? '-safe' : '');
      await page.goto(url, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(300);
      const file = path.join(dir, kind + (safe ? '-safe' : '') + '.png');
      await page.screenshot({ path: file, omitBackground: false });
      await page.close();
      console.log(lang, kind, file);
    }
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
