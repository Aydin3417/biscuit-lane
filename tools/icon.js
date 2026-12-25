/* Dev-only: render the app's icon to every size the two stores and the
   web app ask for.

     node tools/icon.js

   Writes icons/, the Android launcher set across five densities, and the
   Xcode asset set. Also writes src/js/02-logo.js, which the build inlines
   so the game draws the same picture in its own top bar.

   ---------------------------------------------------------------
   THE ICON IS THE BASKET ON THE STEP NOW (25 Dec 2026)

   It was a paw-shaped handheld with two pixel animals in its screen,
   cropped out of a banner (design/pawtika.jpg, which still holds the
   wordmark). Three things were wrong with it, and none of them was the
   drawing. It promised a virtual-pet toy and opened on a match-3: an
   audit brief written by somebody who had only seen the store page
   listed Tamagotchi and Pou as the competition. There is no pixel art
   and no handheld anywhere in the game. And at the sixty points a
   search result gives it, it read as a pink shape — in the month to
   17 Dec, 1.8% of the people shown the card tapped it, while 17% of
   those who then saw the page installed. The page was not the leak.

   The owner asked for something that says who we are rather than a
   plain animal face, and chose this one out of five put side by side
   at that size (design/icon-2026-12/sheet.png): Marmalade looking out
   of a wicker basket. It is the game's own first sentence — "Someone
   left a basket on the step" — and the adoption that sentence begins is
   the one thing here the other games on the shelf do not have. The face
   is still most of the picture, which is what a small icon needs.

   WHAT COMES IN AND WHAT IS DONE TO IT. design/icon-master.png is a
   1024 square, full bleed, the basket cropped by its bottom edge, on a
   sky blue that is flat at all four edges (measured: 100,183,237 within
   five in every corner and along the top and sides). That flatness is
   what the rest of this file leans on:

     - where the whole square is wanted (the iOS icon, the web icons,
       Android's legacy square) the picture is only resized;

     - where a launcher will cut a circle or a squircle out of it (the
       maskable web icon, Android's round and adaptive icons) the
       picture is drawn smaller on a field of that same blue, standing
       on the bottom edge as it does in the original, so the ears stay
       inside the cut and nothing shows where the picture ends;

     - where it sits on somebody else's ground (the launch screens, the
       top bar) it is a rounded tile, the way an icon looks on a home
       screen, because a hard blue square on the game's cream is a
       sticker nobody trimmed.

   A canvas is the only image resizer in this toolchain, and a good one:
   Chromium's drawImage with high smoothing is a proper filter. So the
   work is done in a page, as it always was here. */
const path = require('path');
const fs = require('fs');
const PW = require('./_pw.js');

const SRC = path.join(__dirname, '..', 'design', 'icon-master.png');

/* Maskable icons are cropped to a circle on some launchers and to a
   squircle on others, so what matters has to sit inside the middle 80%.
   At nine tenths, standing on the bottom edge, the ear tips are 368 px
   from the centre of a 1024 icon and the cut is at 410. */
const SIZES = [[512, 'any'], [192, 'any'], [512, 'maskable'], [180, 'apple']];
const MASKED = 0.9;

/* ---------- and the same picture, for the Android launcher ----------

   A generated Capacitor project ships with Capacitor's own logo, which
   is what a player would have found on their home screen. The web
   manifest icons above cannot simply be copied there: Android wants a
   legacy square, a pre-rounded copy for launchers that ask for one, and
   an adaptive foreground on a 108dp canvas whose outer fifth the system
   is free to crop, mask or animate.

   Densities are the usual ladder — mdpi is 1x, and 48dp of launcher
   icon is 48px there and 192px at xxxhdpi. */
const DENSITIES = [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]];
const LEGACY_DP = 48, ADAPTIVE_DP = 108;
/* The adaptive foreground. The middle 72 of 108dp is the only part
   guaranteed to survive the mask, so the picture is drawn at seven
   tenths of the canvas: the ears are then .28 of the canvas from the
   centre and the window's edge is at .33. Round it is a tile of .78,
   wider than the window, so in a launcher its edge is never seen — the
   background colour behind it is the same blue — and on the launch
   screen, which draws this same bitmap on cream (drawable/splash.xml),
   it is the icon as the player just tapped it. The picture stands on
   the tile's own bottom edge (.89 = .5 + .78 / 2), as it stands on the
   bottom of every other icon here: at .86 the first sheet showed three
   pixels of stretched basket along the foot of the launch-screen tile. */
const FG = { scale: 0.70, bottom: 0.89, tile: 0.78 };
/* the corner of a tile, as a share of its side: about what iOS cuts */
const TILE_R = 0.225;

(async () => {
  if (!fs.existsSync(SRC)) {
    console.error('no source picture at design/icon-master.png');
    process.exit(1);
  }
  const dataUrl = 'data:image/png;base64,' + fs.readFileSync(SRC).toString('base64');

  const server = await PW.serve();
  const browser = await PW.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
  await page.goto(PW.at('/pawtika.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.BL && window.BL.save);

  const flat = await page.evaluate(async ([url, tileR]) => {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (img.width !== img.height) throw new Error('the master must be square, this one is ' + img.width + ' x ' + img.height);
    window.__src = img;

    /* The blue the picture ends in, read off its own top corners rather
       than written down: a new master brings its own ground with it. */
    const probe = document.createElement('canvas');
    probe.width = probe.height = img.width;
    const pc = probe.getContext('2d');
    pc.drawImage(img, 0, 0);
    const k = Math.max(4, Math.round(img.width * .02));
    const sum = [0, 0, 0];
    [[0, 0], [img.width - k, 0]].forEach(([x, y]) => {
      const d = pc.getImageData(x, y, k, k).data;
      for (let i = 0; i < d.length; i += 4) { sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2]; }
    });
    const n = k * k * 2;
    const hex = v => Math.round(v / n).toString(16).padStart(2, '0');
    window.__flat = '#' + hex(sum[0]) + hex(sum[1]) + hex(sum[2]);

    const smooth = c => { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; };

    /* the whole picture, edge to edge */
    window.__full = (c, px) => { smooth(c); c.drawImage(window.__src, 0, 0, px, px); };

    /* The picture at `scale` of the square on a field of its own blue,
       centred sideways, its bottom edge at `bottom` of the height.

       Its top and sides are faded into the field over a few pixels: the
       edges are flat to within five levels, which the eye would still
       find as a line if it were a cut. Below the bottom edge, where
       there is any room, the last rows are drawn again stretched down —
       the basket carries on as basket and the sky as sky. That strip is
       outside every launcher's mask and is only ever seen for the
       instant an adaptive icon is dragged; it is there so that instant
       does not show a basket sawn off over blue. */
    window.__inset = (c, px, scale, bottom) => {
      const s = window.__src;
      const w = Math.max(1, Math.round(px * scale));
      const x = Math.round((px - w) / 2), y = Math.round(px * (bottom === undefined ? 1 : bottom)) - w;
      c.fillStyle = window.__flat;
      c.fillRect(0, 0, px, px);
      const off = document.createElement('canvas');
      off.width = off.height = w;
      const o = off.getContext('2d');
      smooth(o);
      o.drawImage(s, 0, 0, w, w);
      const f = Math.max(2, Math.round(w * .04));
      o.globalCompositeOperation = 'destination-in';
      [[0, 0, 0, f], [0, 0, f, 0], [w, 0, w - f, 0]].forEach(([x0, y0, x1, y1]) => {
        const g = o.createLinearGradient(x0, y0, x1, y1);
        g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)');
        o.fillStyle = g;
        o.fillRect(0, 0, w, w);
      });
      smooth(c);
      c.drawImage(off, x, y);
      if (y + w < px) c.drawImage(off, 0, w - 2, w, 2, x, y + w - 1, w, px - (y + w) + 1);
    };

    /* The picture as a rounded tile `frac` of the square across, on
       nothing: what an icon looks like on a home screen. `draw` paints
       the tile's own square (the whole picture by default). */
    window.__tile = (c, px, frac, r, draw) => {
      const w = Math.max(1, Math.round(px * frac));
      const off = document.createElement('canvas');
      off.width = off.height = draw ? px : w;
      const o = off.getContext('2d');
      if (draw) draw(o, px); else window.__full(o, w);
      const x = (px - w) / 2;
      c.save();
      c.beginPath();
      if (c.roundRect) c.roundRect(x, x, w, w, w * r); else c.rect(x, x, w, w);
      c.clip();
      if (draw) c.drawImage(off, 0, 0); else c.drawImage(off, x, x);
      c.restore();
    };
    return window.__flat;
  }, [dataUrl, TILE_R]);

  const out = {};
  for (const [px, kind] of SIZES) {
    out[kind + px] = await page.evaluate(([px, kind, masked]) => {
      const cv = document.createElement('canvas');
      cv.width = px; cv.height = px;
      const c = cv.getContext('2d');
      if (kind === 'maskable') window.__inset(c, px, masked, 1);
      else window.__full(c, px);
      return cv.toDataURL('image/png');
    }, [px, kind, MASKED]);
  }

  const droid = await page.evaluate(([densities, legacyDp, adaptiveDp, masked, fg, tileR]) => {
    const make = (px, how) => {
      const cv = document.createElement('canvas');
      cv.width = px; cv.height = px;
      const c = cv.getContext('2d');
      if (how === 'round') {
        c.save();
        c.beginPath(); c.arc(px / 2, px / 2, px / 2, 0, Math.PI * 2); c.clip();
        window.__inset(c, px, masked, 1);
        c.restore();
      } else if (how === 'fg') {
        /* transparent outside the tile: the adaptive background is a
           colour resource of the same blue, so in a launcher the two
           are one field, and on the launch screen the tile is all
           there is */
        window.__tile(c, px, fg.tile, tileR, (o, p) => window.__inset(o, p, fg.scale, fg.bottom));
      } else {
        window.__full(c, px);
      }
      return cv.toDataURL('image/png');
    };
    const out = {};
    densities.forEach(([name, k]) => {
      out[name] = {
        ic_launcher: make(Math.round(legacyDp * k), 'square'),
        ic_launcher_round: make(Math.round(legacyDp * k), 'round'),
        ic_launcher_foreground: make(Math.round(adaptiveDp * k), 'fg')
      };
    });
    return out;
  }, [DENSITIES, LEGACY_DP, ADAPTIVE_DP, MASKED, FG, TILE_R]);

  /* ---------- the mark the game itself draws ----------

     The top bar draws this, so the icon on the home screen and the mark
     above the board are the same picture. Written as a data URI into
     src/js/02-logo.js, which build.js inlines — the shipped page stays
     one file.

     128 is the size it is drawn at on the densest phone the top bar can
     be on, doubled. Anything larger is weight for nothing: this is a
     thirty-pixel mark. */
  const inGame = await page.evaluate(tileR => {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    window.__tile(cv.getContext('2d'), 128, 1, tileR);
    return cv.toDataURL('image/png');
  }, TILE_R);

  /* ---------- and the same picture again, for iOS ----------

     Xcode wants one 1024 icon and three copies of a launch image, all
     under Assets.xcassets with the filenames the generated Contents.json
     already names. A generated Capacitor project ships Capacitor's own
     logo in both slots, which is what would have gone to review.

     The icon is the whole square: iOS masks to a fixed squircle rather
     than letting a launcher choose, and the picture was composed for
     exactly that cut. */
  const iosDir = path.join(__dirname, '..', 'ios', 'App', 'App', 'Assets.xcassets');
  let ios = null;
  if (fs.existsSync(iosDir)) {
    ios = await page.evaluate(tileR => {
      const square = px => {
        const cv = document.createElement('canvas');
        cv.width = px; cv.height = px;
        window.__full(cv.getContext('2d'), px);
        return cv.toDataURL('image/png');
      };
      /* The splash is on the GAME's ground, not the icon's.

         The icon sits on its own blue because that is what it is for —
         being picked out of a grid of other icons. A launch screen is a
         different job: it is the half-second before the game, and the
         game is oat. Blue there means the player watches the screen
         change colour on every cold start, which reads as a stutter
         rather than as branding. Android does the same thing by a
         different route — see @color/splashBackground. */
      const splash = px => {
        const cv = document.createElement('canvas');
        cv.width = px; cv.height = px;
        const c = cv.getContext('2d');
        const g = c.createLinearGradient(0, 0, 0, px);
        g.addColorStop(0, '#F6E3C4'); g.addColorStop(1, '#E2C79E');
        c.fillStyle = g; c.fillRect(0, 0, px, px);
        /* a fifth of the square: it has to look deliberate on a tall
           phone and on a wide tablet, and only the middle is safe on
           both */
        window.__tile(c, px, 0.2, tileR);
        return cv.toDataURL('image/png');
      };
      return { icon: square(1024), splash: splash(2732) };
    }, TILE_R);
  }

  await browser.close();
  server.stop();

  if (ios) {
    /* without its alpha channel: the App Store refuses an icon that has
       one, and a canvas cannot export anything else (tools/_png.js) */
    const { opaquePng } = require('./_png.js');
    const put = (rel, url) => {
      const f = path.join(iosDir, rel);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, opaquePng(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')));
      return (fs.statSync(f).size / 1024).toFixed(0);
    };
    put('AppIcon.appiconset/AppIcon-512@2x.png', ios.icon);
    ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']
      .forEach(n => put('Splash.imageset/' + n, ios.splash));
    console.log('  ios: AppIcon 1024 and three launch images');
  } else {
    console.log('  ios/ not present — skipped the Xcode asset set');
  }

  /* Into src/js/ rather than src/, because build.js concatenates that
     directory and nothing else — and numbered 02 so the constant exists
     before any module that draws it. It is generated, it is data, and it
     is the one file in there nobody should ever open. */
  const logoJs = path.join(__dirname, '..', 'src', 'js', '02-logo.js');
  fs.writeFileSync(logoJs,
    '/* GENERATED by tools/icon.js from design/icon-master.png. Do not edit —\n' +
    '   run the tool again.\n\n' +
    '   The app\'s icon as a rounded tile, at the size the top bar draws it\n' +
    '   on the densest phone, doubled. Every store icon is this same\n' +
    '   picture at another size, so the mark above the board and the one on\n' +
    '   the home screen cannot drift apart. */\n' +
    'const LOGO_SRC = ' + JSON.stringify(inGame) + ';\n', 'utf8');
  console.log('  src/js/02-logo.js  ' + (fs.statSync(logoJs).size / 1024).toFixed(0) +
    ' KB inlined, ground ' + flat);

  const res = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
  if (fs.existsSync(res)) {
    let n = 0;
    Object.keys(droid).forEach(density => {
      const dir = path.join(res, 'mipmap-' + density);
      fs.mkdirSync(dir, { recursive: true });
      Object.keys(droid[density]).forEach(name => {
        const url = droid[density][name];
        fs.writeFileSync(path.join(dir, name + '.png'),
          Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
        n++;
      });
    });
    fs.writeFileSync(path.join(res, 'values', 'ic_launcher_background.xml'),
      '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n' +
      '    <color name="ic_launcher_background">' + flat + '</color>\n</resources>\n', 'utf8');
    ['drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml']
      .forEach(f => { try { fs.unlinkSync(path.join(res, f)); } catch (e) { } });
    console.log('  android launcher: ' + n + ' files across ' + DENSITIES.length + ' densities');
  } else {
    console.log('  android/ not present — skipped the launcher set');
  }

  const dir = path.join(__dirname, '..', 'icons');
  fs.mkdirSync(dir, { recursive: true });
  const names = { any512: 'icon-512.png', any192: 'icon-192.png',
                  maskable512: 'icon-maskable-512.png', apple180: 'apple-touch-icon.png' };
  Object.keys(out).forEach(k => {
    const b64 = out[k].slice(out[k].indexOf(',') + 1);
    const file = path.join(dir, names[k]);
    fs.writeFileSync(file, Buffer.from(b64, 'base64'));
    console.log('  ' + names[k] + '  ' + (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
  });
})().catch(e => { console.error(e.message || e); process.exit(1); });
