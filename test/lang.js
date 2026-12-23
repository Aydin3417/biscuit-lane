/* The first screen speaks the phone's language.

     node test/lang.js

   For three months it did not. freshSave() gave every new save
   `lang: 'en'`, boot() read that as a choice the player had made, and
   the branch that asks the phone never ran: a clean install on a
   Turkish, Brazilian or German phone opened the adoption screen and led
   the first level's two moves in English, while the string tables held
   seven languages. Nothing caught it because every tool in this
   repository opens the game with Playwright's default locale, which is
   en-US — the one locale for which the bug and the fix look the same.

   So this opens a clean profile per locale and reads what a person
   could read (innerText, never textContent: the inline script carries
   every string in every language, see test/till-live.js), and then asks
   the other half of the question — that a player who is already
   playing, in whatever language their save names, is left exactly
   where they were. */
const fs = require('fs');
const path = require('path');
const { launch, at, serve } = require('../tools/_pw.js');

const ROOT = path.join(__dirname, '..');
const SAVE_KEY = 'pawtika-v1';

/* What each language calls the three things a new player meets first:
   the adoption heading, its one button, and the score label over the
   first board. Read from the tables the game is built from, so a
   reworded string moves the test with it.

   The label and not the led move's own words ("Swipe this tile…"),
   because those are painted on the board's canvas and innerText cannot
   see a canvas. They come out of the same T() the label does, and
   tools/firstrun.js photographs them. */
const WORDS = (() => {
  const out = {};
  const base = fs.readFileSync(path.join(ROOT, 'src', 'js', '05-i18n.js'), 'utf8');
  const pick = (key, nth) => {
    const all = [...base.matchAll(new RegExp('\\b' + key + ":\\s*'((?:[^'\\\\]|\\\\.)*)'", 'g'))];
    if (all.length < 2) throw new Error('05-i18n.js: ' + key + ' not found twice');
    return all[nth][1].replace(/\\'/g, "'");
  };
  ['en', 'tr'].forEach((l, i) => { out[l] = ['onb_hi', 'onb_go', 'g_score'].map(k => pick(k, i)); });
  ['de', 'es', 'fr', 'it', 'pt'].forEach(l => {
    const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'l10n', l + '.json'), 'utf8')).strings;
    out[l] = ['onb_hi', 'onb_go', 'g_score'].map(k => {
      if (!j[k]) throw new Error(l + '.json: ' + k + ' missing');
      return j[k];
    });
  });
  return out;
})();

/* phone -> what the game should speak. `list` is navigator.languages
   where it differs from the single locale. */
const PHONES = [
  { locale: 'en-US', want: 'en' }, { locale: 'en-GB', want: 'en' },
  { locale: 'tr-TR', want: 'tr' },
  { locale: 'es-ES', want: 'es' }, { locale: 'es-MX', want: 'es' }, { locale: 'es-419', want: 'es' },
  { locale: 'de-DE', want: 'de' }, { locale: 'fr-FR', want: 'fr' }, { locale: 'it-IT', want: 'it' },
  { locale: 'pt-BR', want: 'pt' }, { locale: 'pt-PT', want: 'pt' },
  /* languages the game does not speak */
  { locale: 'ja-JP', want: 'en' }, { locale: 'ar-SA', want: 'en' }, { locale: 'ru-RU', want: 'en' },
  /* the phone's second language, when the first is not spoken */
  { locale: 'ku-TR', list: ['ku', 'tr-TR', 'en'], want: 'tr' },
  { locale: 'ca-ES', list: ['ca-ES', 'es-ES'], want: 'es' },
  { locale: 'ja-JP', list: ['ja', 'zh-Hans'], want: 'en' },
  /* underscores, as some Android builds write them */
  { locale: 'pt-BR', list: ['pt_BR'], want: 'pt' }
];

let passed = 0, failed = 0;
const ok = (cond, what) => {
  if (cond) { passed++; return; }
  failed++; console.log('  ✗ ' + what);
};

/* Case is folded: the board's labels are set in capitals by the
   stylesheet and innerText reports them as drawn. Folded in the page's
   own language, because Turkish capitals do not fold the English way. */
const shows = (page, text) => page.evaluate(t => {
  const lang = document.documentElement.lang || 'en';
  const n = s => String(s).replace(/\s+/g, ' ').trim().toLocaleLowerCase(lang);
  return n(document.body.innerText).indexOf(n(t)) >= 0;
}, text);

async function open(browser, phone, save) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: phone.locale, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  if (phone.list) {
    await page.addInitScript(list => {
      Object.defineProperty(navigator, 'languages', { get: () => list });
      Object.defineProperty(navigator, 'language', { get: () => list[0] });
    }, phone.list);
  }
  if (save) {
    /* only on the first load: a reload must find what the game wrote */
    await page.addInitScript(args => {
      if (!localStorage.getItem(args.key)) localStorage.setItem(args.key, args.json);
    }, { key: SAVE_KEY, json: save });
  }
  await page.goto(at('/pawtika.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}

const state = page => page.evaluate(() => ({
  lang: BL.save.settings.lang, html: document.documentElement.lang, pets: BL.save.pets.length
}));

(async () => {
  const srv = await serve();
  const browser = await launch();

  /* ---- a clean install, phone by phone ---- */
  for (const phone of PHONES) {
    const label = (phone.list ? '[' + phone.list.join(', ') + ']' : phone.locale) + ' -> ' + phone.want;
    const { ctx, page, errors } = await open(browser, phone);
    const s = await state(page);
    const [hi, go, score] = WORDS[phone.want];
    ok(s.lang === phone.want, label + ': the save says ' + JSON.stringify(s.lang));
    ok(s.html === phone.want, label + ': <html lang> is ' + JSON.stringify(s.html));
    ok(s.pets === 0, label + ': a clean profile has no pet yet');
    ok(await shows(page, hi), label + ': the adoption heading is not "' + hi + '"');
    ok(await shows(page, go), label + ': the button is not "' + go + '"');
    /* no other language's heading may be on the same screen */
    for (const other of Object.keys(WORDS)) {
      if (other === phone.want || WORDS[other][0] === hi) continue;
      ok(!(await shows(page, WORDS[other][0])), label + ': also shows the ' + other + ' heading');
    }
    /* into level 1: the led move speaks the same language */
    await page.evaluate(text => {
      const n = s => String(s).replace(/\s+/g, ' ').trim();
      const b = [...document.querySelectorAll('button')].find(x => n(x.innerText) === n(text));
      if (b) b.click();
    }, go);
    await page.waitForFunction(() => BL.screen === 'game' && BL.game && BL.game.guide, null, { timeout: 15000 })
      .catch(() => {});
    await page.waitForTimeout(500);
    ok(await page.evaluate(() => BL.screen === 'game' && BL.game.n === 1), label + ': the button did not open level 1');
    ok(await shows(page, score), label + ': the board does not say "' + score + '"');
    /* and it is still that language after the app is closed and opened */
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
    ok((await state(page)).lang === phone.want, label + ': the language did not survive a relaunch');
    ok(errors.length === 0, label + ': page errors — ' + errors.join(' | '));
    await ctx.close();
  }

  /* ---- somebody who is already playing ----

     A save made by the game itself, so that it is a real one: adopt on
     an English phone, then hand copies of it to a Turkish phone with
     the language field set each way a save in the wild can have it. */
  const made = await open(browser, { locale: 'en-US' });
  const base = JSON.parse(await made.page.evaluate(() => {
    BL.save.pets = [BL.makePet(0, 0, 0, 'Biscuit')];
    BL.save.activePet = BL.save.pets[0].id;
    BL.save.reached = 9; BL.save.coins = 432;
    for (let i = 1; i < 9; i++) BL.save.stars[i] = 3;
    BL.persist(true);
    return localStorage.getItem('pawtika-v1');
  }));
  await made.ctx.close();
  ok(base && base.settings && base.settings.lang === 'en', 'the English phone wrote lang "en" into its save');

  const withLang = v => {
    const d = JSON.parse(JSON.stringify(base));
    if (v === undefined) delete d.settings.lang; else d.settings.lang = v;
    return JSON.stringify(d);
  };
  const KEPT = [
    /* the save every player has had until now, and a choice of English
       made in Settings: the game cannot tell them apart, so both stay */
    { lang: 'en', phone: 'tr-TR', want: 'en', why: 'a save that says English stays English on a Turkish phone' },
    { lang: 'de', phone: 'tr-TR', want: 'de', why: 'a choice of German stays German on a Turkish phone' },
    { lang: 'tr', phone: 'en-US', want: 'tr', why: 'a choice of Turkish stays Turkish on an English phone' },
    { lang: 'pt', phone: 'ja-JP', want: 'pt', why: 'a choice of Portuguese stays on a phone the game does not speak' },
    /* saves with no usable language ask the phone, as a new one does */
    { lang: '', phone: 'tr-TR', want: 'tr', why: 'an empty language asks the phone' },
    { lang: undefined, phone: 'fr-FR', want: 'fr', why: 'a save with no language field asks the phone' },
    { lang: 'xx', phone: 'it-IT', want: 'it', why: 'a language the game does not speak asks the phone' }
  ];
  for (const k of KEPT) {
    const { ctx, page, errors } = await open(browser, { locale: k.phone }, withLang(k.lang));
    const s = await state(page);
    ok(s.lang === k.want && s.html === k.want, k.why + ' (got ' + JSON.stringify(s.lang) + ')');
    /* nothing else in the save was touched on the way */
    const kept = await page.evaluate(() => ({
      pets: BL.save.pets.length, name: BL.save.pets[0] && BL.save.pets[0].name,
      reached: BL.save.reached, coins: BL.save.coins, stars: Object.keys(BL.save.stars).length
    }));
    /* coins only ever go up on a launch (a badge the stars earned pays on
       the first one), so the purse is held to a floor, not a figure */
    ok(kept.pets === 1 && kept.name === 'Biscuit' && kept.reached === 9 && kept.coins >= 432 && kept.stars === 8,
      k.why + ': the rest of the save changed — ' + JSON.stringify(kept));
    ok(errors.length === 0, k.why + ': page errors — ' + errors.join(' | '));
    await ctx.close();
  }

  /* ---- a choice made in Settings outlives the phone's opinion ---- */
  {
    const { ctx, page } = await open(browser, { locale: 'tr-TR' });
    ok((await state(page)).lang === 'tr', 'Settings: starts in Turkish on a Turkish phone');
    await page.evaluate(() => BL.setLang('en'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.BL && window.BL.save, null, { timeout: 20000 });
    ok((await state(page)).lang === 'en', 'Settings: English chosen on a Turkish phone is still English after a relaunch');
    ok(await shows(page, WORDS.en[0]), 'Settings: and the adoption screen is in English');
    await ctx.close();
  }

  await browser.close();
  srv.stop();
  console.log('language: ' + passed + ' passed, ' + failed + ' failed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
