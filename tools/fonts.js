/* Put the typefaces inside the file.

   The game claims to be one self-contained page that works offline, and
   for everything it draws that is true — every animal and every sound is
   made at runtime. The typefaces were the exception: two `<link>` tags
   to fonts.googleapis.com, fetched over the network on first paint.

   That is three separate problems wearing one hat.

   It breaks the promise. An app installed from a store and opened for
   the first time without a connection falls back to whatever sans-serif
   the phone has, and a game whose whole first impression is warmth and
   hand-drawn roundness opens in Roboto.

   It is a privacy disclosure. A font request carries the player's IP
   address to a third party, which for an offline single-player game with
   no accounts and no telemetry is the only thing that ever leaves the
   device — and the only reason the store listing would have to mention
   anybody else at all.

   And it is slow where it hurts: a render-blocking stylesheet on a
   cold cache, before the first frame.

   So the faces are subset to the characters this game actually uses —
   read out of the string tables rather than guessed at — and embedded.
   Grandstander and Karla are both under the SIL Open Font License, which
   permits this; the licence text travels with them.

     node tools/fonts.js          fetch, subset, write src/fonts.css
     node tools/fonts.js --check  report what is embedded, fetch nothing
*/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const os = require('os');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'src', 'fonts.css');

/* The faces the stylesheet actually asks for. Karla's italic was in the
   request and is used nowhere — there is not one font-style:italic in
   the whole stylesheet — so it is not carried. */
const FACES = [
  ['Grandstander', 400], ['Grandstander', 600], ['Grandstander', 700], ['Grandstander', 800],
  ['Karla', 400], ['Karla', 500], ['Karla', 700]
];

/* Every character the game can put on screen, gathered from the places
   it can come from. Subsetting to a guessed alphabet is how a Turkish
   player meets a missing ğ. */
function charset() {
  const chars = new Set();
  const add = s => { for (const ch of String(s)) chars.add(ch); };

  const srcDir = path.join(ROOT, 'src', 'js');
  for (const f of fs.readdirSync(srcDir)) {
    const text = fs.readFileSync(path.join(srcDir, f), 'utf8');
    /* every single- and double-quoted literal and every template chunk:
       wider than the strings alone, which is the safe direction */
    (text.match(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g) || []).forEach(add);
  }
  ['body.html', 'head.html', 'style.css'].forEach(f => {
    const p = path.join(ROOT, 'src', f);
    if (fs.existsSync(p)) add(fs.readFileSync(p, 'utf8'));
  });

  /* and the ones a player types: a pet name can be anything, so the
     Latin and Turkish alphabets go in whole rather than only the letters
     that happen to appear in the shipped copy */
  add(LETTERS);
  add(' !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~');
  add('·×—–…’‘“”€₺');

  /* keep it to what a font can hold: no control characters, no
     astral-plane emoji (the game draws its own icons) */
  const out = [];
  chars.forEach(ch => {
    const cp = ch.codePointAt(0);
    if (cp < 0x20 || cp === 0x7f) return;
    if (cp > 0x2fff) return;
    out.push(ch);
  });
  return out.sort().join('');
}

/* The letters no face may be without: the alphabets of the seven
   languages the game speaks, and the digits. Everything else charset()
   gathers is wanted; these are owed, and the run fails without them —
   see covers() below for what happened while nothing checked. */
const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' +
  'çğıöşüÇĞİÖŞÜâîû' +
  /* the five languages added on 15 Nov 2026, whole, for the same reason
     as the Turkish ones: a pet called Señor Müller has to be drawable */
  'áàâäãåçéèêëíìîïñóòôöõúùûüýÿœæßÁÀÂÄÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝŒÆ¿¡«»„‚ºª' +
  '0123456789';

const CSS_URL = (fam, w) =>
  'https://fonts.googleapis.com/css2?family=' + fam + ':wght@' + w + '&display=swap';

/* THE WHOLE FACE, NOT A SLICE OF IT.

   This asked as a modern browser, was handed the face cut into woff2
   slices by script, and kept "the last, which is the widest". The last
   is `latin`, the narrowest: U+0000-00FF and a few strays, of which
   dotless ı happens to be one. ğ, ş, İ, Ğ and Ş live in `latin-ext`,
   the slice before it, and were never downloaded. The subsetter was
   then asked for them, did not have them, and said nothing — so from
   the day the faces were embedded every one of those five letters was
   drawn by the phone's own sans-serif in the middle of a Grandstander
   word. Measured on 22 Dec 2026 in all seven faces; "Sandığa" and
   "ŞEKERLEME" on the home screen were the ones that gave it away.

   A user agent too old for woff2 is sent one TrueType file holding
   every script the face has, which is what a subsetter wants to be
   given. Same family version, same outlines, same metrics as the
   slices — they are cut from it. */
const UA = 'Mozilla/4.0';

async function fetchFace(fam, weight) {
  const css = await (await fetch(CSS_URL(fam, weight), { headers: { 'User-Agent': UA } })).text();
  const urls = css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.ttf/g) || [];
  if (urls.length !== 1) throw new Error(fam + ' ' + weight + ': tek bir ttf bekleniyordu, ' + urls.length + ' geldi');
  const res = await fetch(urls[0], { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(fam + ' ' + weight + ': ' + res.status);
  return Buffer.from(await res.arrayBuffer());
}

let PY = 'python3';
try { execFileSync(PY, ['--version'], { stdio: 'pipe' }); } catch (e) { PY = 'python'; }
function subset(buf, chars) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-font-'));
  const inFile = path.join(tmp, 'in.ttf');
  const outFile = path.join(tmp, 'out.woff2');
  const txtFile = path.join(tmp, 'chars.txt');
  fs.writeFileSync(inFile, buf);
  fs.writeFileSync(txtFile, chars, 'utf8');
  /* python3 where there is one; Windows installs it as python */
  execFileSync(PY, ['-m', 'fontTools.subset', inFile,
    '--text-file=' + txtFile,
    '--flavor=woff2',
    '--layout-features=kern,liga',
    '--output-file=' + outFile], { stdio: 'pipe' });
  const out = fs.readFileSync(outFile);
  fs.rmSync(tmp, { recursive: true, force: true });
  return out;
}

/* Which of these characters a font cannot draw.

   fontTools.subset drops a character it has no glyph for and exits
   nought, which is the right default for a subsetter and the reason
   the missing Turkish letters went unseen for months. So the answer is
   read back out of the file that will actually be embedded, not out of
   the request that was made for it. */
function missing(buf, chars) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bl-font-'));
  const file = path.join(tmp, 'face.bin');
  fs.writeFileSync(file, buf);
  const out = execFileSync(PY, ['-c',
    'import sys, json\nfrom fontTools.ttLib import TTFont\n' +
    'print(json.dumps(sorted(TTFont(sys.argv[1]).getBestCmap().keys())))', file],
    { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
  fs.rmSync(tmp, { recursive: true, force: true });
  const has = new Set(JSON.parse(out));
  return [...chars].filter(ch => !has.has(ch.codePointAt(0)));
}
const hex = list => list.map(ch => ch + ' U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(', ');

/* The faces as they sit in src/fonts.css, decoded. */
function embedded() {
  const css = fs.readFileSync(OUT, 'utf8');
  const out = [];
  const re = /@font-face\{font-family:"([^"]+)";font-style:normal;font-weight:(\d+);[^}]*?base64,([A-Za-z0-9+\/=]+)\)/g;
  let m;
  while ((m = re.exec(css))) out.push({ fam: m[1], weight: +m[2], buf: Buffer.from(m[3], 'base64') });
  return out;
}

(async () => {
  if (process.argv.includes('--check')) {
    if (!fs.existsSync(OUT)) { console.log('src/fonts.css yok'); process.exit(1); }
    const css = fs.readFileSync(OUT, 'utf8');
    const faces = embedded();
    console.log(faces.length + ' yüz gömülü, ' + Math.round(css.length / 1024) + ' KB');
    /* and what they can draw: fetches nothing, so it can be run anywhere
       python and fontTools are, to ask whether the file in the tree is
       still whole */
    let bad = faces.length !== FACES.length;
    for (const f of faces) {
      const gone = missing(f.buf, LETTERS);
      if (gone.length) { bad = true; console.log('  ' + f.fam + ' ' + f.weight + ' çizemiyor: ' + hex(gone)); }
    }
    if (bad) { console.log('eksik harf ya da yüz var'); process.exit(1); }
    console.log('yedi dilin bütün harfleri her yüzde var');
    return;
  }

  const chars = charset();
  console.log(chars.length + ' karakter alt kümesi');

  let css = '/* Generated by tools/fonts.js — do not edit by hand.\n\n' +
    '   Grandstander and Karla, subset to the ' + chars.length + ' characters this\n' +
    '   game can display and embedded so the first frame needs no network.\n' +
    '   Both are under the SIL Open Font License 1.1, which permits\n' +
    '   embedding and redistribution; the fonts are unmodified apart from\n' +
    '   having glyphs removed.\n\n' +
    '   Regenerate with: node tools/fonts.js */\n';

  let total = 0;
  for (const [fam, weight] of FACES) {
    const raw = await fetchFace(fam, weight);
    const small = subset(raw, chars);
    /* a letter of one of the seven alphabets is a failure; anything else
       the face simply does not have (Karla has no lira sign) is said
       out loud and left to the fallback it always had */
    const gone = missing(small, chars);
    const owed = gone.filter(ch => LETTERS.includes(ch));
    if (owed.length) throw new Error(fam + ' ' + weight + ' şu harfleri çizemiyor: ' + hex(owed));
    if (gone.length) console.log('  ' + fam + ' ' + weight + ' yüzünde yok (yedek yazı tipine düşer): ' + hex(gone));
    total += small.length;
    console.log('  ' + fam.padEnd(14) + weight + '   ' +
      String(Math.round(raw.length / 1024)).padStart(4) + ' KB -> ' +
      String(Math.round(small.length / 1024)).padStart(3) + ' KB');
    css += '\n@font-face{font-family:"' + fam + '";font-style:normal;font-weight:' + weight +
      ';font-display:swap;src:url(data:font/woff2;base64,' +
      small.toString('base64') + ') format("woff2")}\n';
  }

  fs.writeFileSync(OUT, css);
  console.log('\n' + FACES.length + ' yüz, ' + Math.round(total / 1024) + ' KB ham, ' +
    Math.round(css.length / 1024) + ' KB base64 ile');
  console.log('src/fonts.css yazıldı');
})().catch(e => { console.error(e.message); process.exit(1); });
