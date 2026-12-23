/* ============================================================
   70 — boot, ambience, resize, lifecycle
   ============================================================ */
/* Ambience behind the app frame: dust and the odd paw print,
   drifting up past the phone. Owned here, not by the scene layer. */
const AMB = { ctx: null, w: 0, h: 0, list: [], raf: null, last: 0 };
/* The motes drift in the stage around the app frame, and on a phone the
   frame is the whole screen: they were a full-screen canvas at the
   screen's pixel ratio, cleared and redrawn on every frame, behind an
   opaque frame, the whole time the game was open. Nobody had ever seen
   one on a phone. They run only where some of the stage shows. */
function motesWanted() {
  if (reduceMotion()) return false;
  const f = $('.frame');
  if (!f) return false;
  return f.offsetWidth < window.innerWidth - 8 || f.offsetHeight < window.innerHeight - 8;
}
function motesSync() {
  if (motesWanted()) {
    if (!AMB.raf) { AMB.last = performance.now(); AMB.raf = requestAnimationFrame(motesLoop); }
  } else if (AMB.raf) {
    cancelAnimationFrame(AMB.raf); AMB.raf = null;
    if (AMB.ctx) AMB.ctx.clearRect(0, 0, AMB.w, AMB.h);
  }
}
function motesLayout() {
  const cv = $('#motes');
  const w = window.innerWidth, h = window.innerHeight;
  AMB.w = w; AMB.h = h;
  AMB.ctx = fitCanvas(cv, w, h);
  const want = w > 900 ? 28 : 16;
  AMB.list.length = 0;
  for (let i = 0; i < want; i++) {
    AMB.list.push({
      x: Math.random() * w, y: Math.random() * h,
      s: rnd(4, 13), sp: rnd(6, 17), a: rnd(.05, .16),
      rot: rnd(0, 6.3), spin: rnd(-.4, .4), drift: rnd(0, 6.3),
      paw: Math.random() < .42
    });
  }
}
function motesLoop(t) {
  const c = AMB.ctx;
  if (!c) return;
  const dt = Math.min(.05, (t - AMB.last) / 1000);
  AMB.last = t;
  c.clearRect(0, 0, AMB.w, AMB.h);
  const col = PAL.dark ? '#F6EDE0' : '#7A5A3A';
  AMB.list.forEach(m => {
    m.y -= m.sp * dt;
    m.rot += m.spin * dt;
    m.drift += dt;
    if (m.y < -22) { m.y = AMB.h + 22; m.x = Math.random() * AMB.w; }
    c.save();
    c.globalAlpha = m.a;
    c.translate(m.x + Math.sin(m.drift * .6) * 9, m.y);
    c.rotate(m.rot);
    c.fillStyle = col;
    if (m.paw) {
      const r = m.s * .3;
      ellipse(c, 0, r * .6, r * .95, r * 1.15); c.fill();
      [-1, 1].forEach(sx => { ellipse(c, sx * r * 1.15, -r * .55, r * .42, r * .58); c.fill(); });
      [-1, 1].forEach(sx => { ellipse(c, sx * r * .42, -r * 1.35, r * .42, r * .58); c.fill(); });
    } else {
      ellipse(c, 0, 0, m.s * .3, m.s * .3); c.fill();
    }
    c.restore();
  });
  AMB.raf = requestAnimationFrame(motesLoop);
}

let resizeT = null;
function onResize() {
  if (resizeT) clearTimeout(resizeT);
  resizeT = setTimeout(() => {
    motesLayout();
    motesSync();
    readPalette();
    clearSprites();
    if (SCREEN === 'home') roomLayout();
    if (SCREEN === 'map') { mapLayout(); scrollMapToCurrent(true); }
    if (SCREEN === 'game') layoutBoard();
    paintLogo();
  }, 140);
}

/* ---------------- installed on a phone ----------------

   Three small things that decide whether this reads as a game you keep
   or a page you happened to open.

   The status bar takes the game's own background, so the strip above
   the top bar is the same colour as the top bar rather than white — and
   it follows Day and Dusk, because a dark game under a cream status bar
   looks like a bug.

   The service worker is a sibling file, so it is only there when the
   game is served rather than opened as a single file. Registration is
   wrapped: on file:// it throws, on a bare artifact host it 404s, and
   neither is a reason for anything to go wrong.

   And an installed app has no address bar to go back to, so the pull to
   refresh that Android puts on a scrollable page is a way to lose a
   level and nothing else. The layout is fixed, so it is already gone —
   this only stops the double-tap zoom that survives it. */
function themeColorSync() {
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    if (bg) m.setAttribute('content', bg);
  }
  /* On a phone the meta tag decides nothing: the status bar belongs to
     the system, and Capacitor's generated activity left it an opaque
     grey shelf above a cream game. The app draws behind the bars now, so
     the game's own background fills them — but the icons in them are
     drawn by Android, which cannot read a canvas and has to be told
     which way round this is. One boolean, through the one interface the
     activity exposes; absent in a browser, where the meta tag is the
     whole story. */
  try {
    if (window.BLBars && window.BLBars.light) window.BLBars.light(!PAL.dark);
  } catch (e) { /* not on a phone, or an older shell */ }
}

/* When the game is one file with nothing beside it — which is how it is
   most often handed to somebody — the manifest and the icon are simply
   not there. The game does not care; it 404s them and runs. But iOS will
   still add it to a home screen from the meta tags alone, and it would
   use a screenshot of the page as the icon.

   So if the real files are missing, both are rebuilt at runtime from the
   same drawLogo() that paints the top bar: the icon as a data URI, the
   manifest as a blob, which is same-origin and so allowed where a data
   URI would not be. Costs nothing when the files are there, and nothing
   in the file when they are not.

   What this cannot do is offline. A service worker has to be fetched
   from a real same-origin path; there is no way to register one from a
   blob. Offline needs the game to be served, and that is the honest
   limit of a single file. */
function standInIcon(px) {
  try {
    const cv = document.createElement('canvas');
    cv.width = px; cv.height = px;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, px);
    g.addColorStop(0, '#F6E3C4'); g.addColorStop(1, '#E2C79E');
    c.fillStyle = g; c.fillRect(0, 0, px, px);
    const pad = px * .11;
    c.translate(pad, pad);
    drawLogo(c, px - pad * 2);
    return cv.toDataURL('image/png');
  } catch (e) { return null; }
}
function standInApp() {
  const icon = standInIcon(180);
  if (icon) {
    const link = document.querySelector('link[rel="apple-touch-icon"]');
    if (link) link.href = icon;
  }
  const big = standInIcon(512);
  const man = document.querySelector('link[rel="manifest"]');
  if (!man || !big) return;
  try {
    const body = {
      name: 'Pawtika', short_name: 'Pawtika',
      start_url: location.href, scope: './', display: 'standalone',
      orientation: 'portrait', background_color: '#F6EADA', theme_color: '#F6EADA',
      icons: [{ src: big, sizes: '512x512', type: 'image/png', purpose: 'any maskable' }]
    };
    man.href = URL.createObjectURL(new Blob([JSON.stringify(body)], { type: 'application/manifest+json' }));
  } catch (e) { /* the meta tags alone still work */ }
}

function installApp() {
  themeColorSync();
  /* only if the real ones are not being served */
  const man = document.querySelector('link[rel="manifest"]');
  if (man) {
    fetch(man.href, { method: 'GET' })
      .then(r => { if (!r.ok) standInApp(); })
      .catch(() => standInApp());
  }
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => { /* not served with one */ });
    });
  }
  /* iOS fires a second tap as a zoom if two land inside 300ms, which on
     a board of 42px cells is an ordinary pair of matches */
  let lastTap = 0;
  document.addEventListener('touchend', e => {
    const t = Date.now();
    if (t - lastTap < 320) e.preventDefault();
    lastTap = t;
  }, { passive: false });
  /* two fingers on a puzzle board is never a pinch */
  document.addEventListener('gesturestart', e => e.preventDefault());
}

/* The first of the phone's languages that the game speaks, or English.
   Codes arrive as 'tr', 'tr-TR', 'pt_BR', 'es-419': the language is the
   part before the first separator. */
function deviceLang() {
  let list = [];
  try {
    list = (navigator.languages && navigator.languages.length ? Array.from(navigator.languages) : [navigator.language]);
  } catch (e) { list = []; }
  for (let i = 0; i < list.length; i++) {
    const code = String(list[i] || '').toLowerCase().split(/[-_]/)[0];
    if (LANGS.some(l => l[0] === code)) return code;
  }
  return 'en';
}

function boot() {
  const had = loadSave();
  /* the live numbers: the save's copy now, today's when the fetch lands;
     before the map or a level card reads a budget — see 14-tune.js,
     which is told where the file is and where the copy lives here, so
     that it names neither the backend nor the save itself */
  TUNE.init({
    url: BACKEND.url.replace(/\/$/, '') + '/storage/v1/object/public/config/live.json',
    on: () => backendOn(),
    version: APP_VERSION,
    load: () => SAVE.tune,
    store: t => { SAVE.tune = t; persist(); },
  });
  castRebuild();          /* who stands in each board slot, before anything draws */
  /* the saved choice, or the phone's own language where the game speaks
     it, or English.

     A save that already names a language keeps it, whatever the phone
     says: it may be a choice made in Settings, and the game cannot tell
     that from the 'en' every save was born with before 22 Dec 2026 (see
     freshSave). So nobody who is already playing is moved; only a save
     with no language yet asks the phone.

     The phone's list is read in its own order, and the first language
     the game speaks wins — a phone set to Kurdish then Turkish gets
     Turkish, where reading only the first entry gave it English.
     WKWebView offers a single entry, the one iOS resolved against
     CFBundleLocalizations; Android offers the whole list. */
  if (SAVE.settings.lang && LANGS.some(l => l[0] === SAVE.settings.lang)) LANG = SAVE.settings.lang;
  else {
    LANG = deviceLang();
    SAVE.settings.lang = LANG;
  }
  numLocale(LANG);
  document.documentElement.lang = LANG;

  if (/Android/i.test(navigator.userAgent || '')) document.documentElement.classList.add('android');
  applyTheme();
  readPalette();
  installApp();
  motesLayout();
  motesSync();

  paintLogo();
  /* The mark is a picture now and a picture takes a frame to decode, so
     the first paint above uses the drawn paw. One repaint when it lands,
     and the top bar is the mark for the rest of the session. */
  if (LOGO_IMG && !logoReady()) LOGO_IMG.addEventListener('load', paintLogo, { once: true });
  $('#brandSub').textContent = T('brandSub');
  { const rt = $('#rotT'), rs = $('#rotS');
    if (rt) rt.textContent = T('rot_t');
    if (rs) rs.textContent = T('rot_s'); }
  buildTabs();
  napBindInput();
  napLabels();
  bindBoard();
  bindMap();
  bindRoomTap();
  $('#btnSettings').innerHTML = IC.gear;
  $('#btnSettings').addEventListener('click', () => { audioResume(); openSettings(); });
  $('#btnQuit').innerHTML = IC.back;
  $('#btnQuit').addEventListener('click', () => { SFX.tap(); confirmQuit(); });
  $('#chipHearts').addEventListener('click', () => { if (SAVE.hearts < HEART_MAX && !heartsInfinite()) noHeartsSheet(); });
  /* the chip explained what treats were and then stopped, which was the
     right card back when there was nothing to do about it */
  $('#chipTreats').addEventListener('click', () => { SFX.tap(); treatStore(); });
  $('#chipCoins').addEventListener('click', () => coinPurse());

  catchUpPets();
  heartTick();
  /* what these cost where the player actually is; the store's answer
     replaces the fallback labels whenever it arrives, and nothing waits
     on it */
  BILLING.refresh();
  /* and the videos, so that one is loaded by the time a card could offer
     it: a slot is only drawn when a video is ready (ADS.available) */
  if (ADS.ready()) ADS.init();
  /* Game Center, and a game further on in iCloud than on this phone */
  nativeBoot(cloudOffer);
  /* and, for a player who had not won level 1 at launch, both of them
     after that win, when the board has been left */
  EV.on('screen', s => { if (s !== 'game') nativeLate(); });
  /* tonight's cushions and the next rung, made off the main thread while
     the player is still looking at the room */
  if (SAVE.reached >= tuneNapFrom()) setTimeout(() => NAP.warm(), 2500);
  /* And, in the same breath, anything the store still says is owed.

     A purchase that was taken but never granted — the app killed between
     the sheet closing and the save being written — sits in the store's
     queue until somebody claims it. Waiting for the player to find the
     restore button means waiting for a player who has just been charged
     for nothing to go looking for a button, which is not a plan. Asked
     on every launch, it resolves before they notice. */
  BILLING.restore().then(r => {
    if (!r.ok || !r.skus.length) return;
    const n = claimOutstanding(r.skus, r.receipts);
    BILLING.settleAll(r.receipts);
    if (!n) return;
    syncPurse();
    track('restore_claimed', { n: n });
    toast(T('store_restored', { n: n }), 'check');
  });
  /* before anything else in boot can throw, so that if it does the
     handler is already listening */
  TRACK.init();
  track('boot', { reached: SAVE.reached, pets: SAVE.pets.length,
    day: Math.floor((now() - (SAVE.created || now())) / DAY) });
  syncPurse();
  /* a save carried over from an older build may already have earned
     things, so sweep once on load rather than waiting for the next win */
  const owed = checkBadges();
  if (owed.length) setTimeout(() => badgeModal(owed), 1200);

  /* The first touch of the glass, once.

     Two things wait on it. The vibration motor, which the browser will
     not start before a gesture and complains about in the console every
     time it is asked; and the audio context, which is created suspended
     and stays that way until something calls audioResume. */
  const wake = () => {
    markGesture();
    audioResume();
  };
  window.addEventListener('pointerdown', wake, { once: true });
  window.addEventListener('keydown', wake, { once: true });

  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const h = () => { if (SAVE.settings.theme === 'auto') applyTheme(); };
    mq.addEventListener ? mq.addEventListener('change', h) : mq.addListener(h);
  }
  /* auto turns over at eight in the evening and six in the morning */
  setInterval(() => {
    if (SAVE.settings.theme === 'auto' && (laneEvening() ? 'dark' : 'light') !== THEME_NOW) applyTheme();
  }, 60000);
  /* A phone in a pocket should not be running a game loop. The browser
     throttles rAF for a hidden tab anyway, but "throttled" is not
     "stopped", and an installed app spends a lot of its life in the
     background. Stopping them also fixes the first frame back: both
     loops take their timestamp when they start, so a loop left running
     across ten minutes in a pocket wakes up with a ten-minute gap to
     account for. */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      /* the comment on snapshotLevel promised a write at every hide and
         there was none; a board at rest is exactly the one to keep */
      if (SCREEN === 'game' && G.B && !G.busy && !G.over) keepLevel();
      persist(true);
      /* the context itself: a running
         AudioContext keeps an audio session open on some phones, and a
         cascade in flight would go on playing into the pocket */
      /* the tune first: its timer would go on scheduling bars into a
         suspended context and play them all at once on the way back */
      musicStop();
      try { if (AU.ctx && AU.ctx.state === 'running') AU.ctx.suspend(); } catch (e) { }
      /* The moment the queue can still be made right: the player has put
         the game down, and everything the two notifications are about —
         whether the hearts are empty, whether today's walk went untaken
         — is settled and will not change until they come back. */
      NOTIFY.sync();
      /* Where they were when they put it down (1.6.1). Until this the
         last thing a player who left mid-level sent was level_start, so
         "gave up on move 3" and "gave up one tile short" looked the
         same: half of level 1's players left that way and the events
         could not say where. */
      if (SCREEN === 'game' && G.B && !G.over) {
        const need = G.goals.reduce((s, g) => s + g.need, 0) || 1;
        const have = G.goals.reduce((s, g) => s + Math.min(g.have, g.need), 0);
        track('level_hide', { n: G.n, made: G.made || 0, left: G.moves, prog: have / need, sec: Math.round((now() - G.startedAt) / 1000), touches: G.touches || 0, bad: G.badSwaps || 0 });
      } else track('hide', { scr: SCREEN });
      /* the one moment a batch is worth sending: the player has
         stopped, so nothing is competing for the frame */
      TRACK.flush();
      gameLoopStop(); roomStop();
      /* the motes were the one loop that never stopped: a full-screen
         canvas repainted for nobody, in a pocket, on a battery */
      if (AMB.raf) { cancelAnimationFrame(AMB.raf); AMB.raf = null; }
    } else {
      try { if (AU.ctx && AU.ctx.state === 'suspended' && (SAVE.settings.sound || musicWanted())) AU.ctx.resume(); } catch (e) { }
      if (AU.ctx) musicSync();
      catchUpPets(); heartTick(); syncPurse(); syncTabs();
      ADS.resumed();
      if (SAVE.hearts < HEART_MAX || heartsInfinite()) heartClockStart();
      motesSync();
      if (SCREEN === 'home') { renderHome(); roomLayout(); roomStart(); }
      if (SCREEN === 'game') { layoutBoard(); gameLoopStart(); }
    }
  });
  window.addEventListener('beforeunload', () => persist(true));
  setInterval(() => {
    heartTick();
    if (SCREEN !== 'game') syncPurse();
  }, 1000);
  setInterval(() => {
    /* slow live decay while the app is open */
    SAVE.pets.forEach(p => simulatePet(p, 30000));
    SAVE.lastSeen = now();
    persist();
    if (SCREEN === 'home') renderHome();
  }, 30000);

  relabelControls();

  /* If the window refuses to store anything the game still plays, and a
     whole evening of it disappears when the tab closes. Say so once. */
  if (!canStore()) setTimeout(() => toast(T('no_save'), 'lock'), 1400);
  if (SAVE_BROKEN) setTimeout(() => toast(T('save_broken'), 'lock'), 1800);

  /* a heart on its way back gets a second hand from the start, not only
     after the player spends one */
  if (SAVE.hearts < HEART_MAX || heartsInfinite()) heartClockStart();

  /* first gesture starts the audio engine */
  const kick = () => { audioResume(); musicSync(); document.removeEventListener('pointerdown', kick); };
  document.addEventListener('pointerdown', kick);

  if (!had) {
    $('#topbar').style.visibility = 'hidden';
    $('#tabbar').style.visibility = 'hidden';
    runOnboarding();
    const watch = setInterval(() => {
      if (SAVE.pets.length) {
        clearInterval(watch);
        $('#topbar').style.visibility = '';
        $('#tabbar').style.visibility = '';
        syncPurse();
      }
    }, 300);
    SCREEN = '';
    setScreen('home');
  } else {
    SCREEN = '';
    setScreen('home');
    /* A level that was in progress when the app was last alive comes
       back first, before the gift or anything else: the player was in
       the middle of something, and the home screen is not where they
       left off. See snapshotLevel in 40-game.js. */
    /* a win committed and never shown: the app died during the
       fireworks. It counted — say so, once, rather than leaving the
       player to find a level unlocked with no memory of the card. */
    if (SAVE.unshownWin) {
      const wn = SAVE.unshownWin;
      SAVE.unshownWin = 0;
      persist();
      setTimeout(() => toast(T('win_kept', { n: wn })), 600);
    }
    const unfinished = levelToResume();
    if (unfinished) {
      setTimeout(() => { if (SCREEN === 'home' && !sheetIsOpen()) resumeLevel(unfinished); }, 350);
    } else if (giftReady()) {
      /* Only onto the home screen. The gift opens itself seven hundred
         milliseconds after boot, and a player who taps into a level
         faster than that used to meet it mid-board — and, with sheets
         queueing, meet the result of the level they just played behind
         it. Nothing is lost by not opening: the gift card stays on the
         home screen and the reward is not claimed until it is. */
      setTimeout(() => { if (SCREEN === 'home') openDailyGift(); }, 700);
    }
  }
}

/* A small handle for debugging in the console, and the door every test
   harness comes in by. Not in the store build: it hands over the save and
   persist(), which in a debuggable WebView is "BL.save.treats = 1e6" typed
   into a console. The app on a phone gets it only if somebody who can
   already reach its storage asks for it (pawtika-debug = 1). */
const BL_OPEN = !nativeShell() || (() => { try { return localStorage.getItem('pawtika-debug') === '1'; } catch (e) { return false; } })();
if (BL_OPEN) window.BL = {
  set fast(v) { FAST_FORWARD = !!v; },
  get fast() { return FAST_FORWARD; },
  get save() { return SAVE; },
  get game() { return G; },
  get screen() { return SCREEN; },
  get room() { return ROOM; },
  get map() { return MAP; },
  /* the sound can only be measured by rebuilding it against an offline
     context, so the harness needs to be able to throw the graph away */
  audio: {
    get au() { return AU; },
    init: audioInit,
    reset() {
      try { if (AU.ctx && AU.ctx.close) AU.ctx.close(); } catch (e) { }
      try { musicStop(); } catch (e) { }
      AU.ctx = null; AU.master = null; AU.sfxBus = null; AU.musBus = null;
      AU.verb = null; AU.verbGain = null; AU.comp = null; AU.noise = null;
      AU.ready = false; AU.voices = 0;
      audioBroken = false;
    }
  },
  setScreen, startLevel, openLevelIntro, renderHome, renderShop, renderFamily,
  levelDef, findMatches, allMoves, hasMove, tryMove, canSwap, firePetAbility, persist, wipeSave,
  perksFor, activePet, makePet, healPet, loadSave, freshSave, BREEDS, LEVELS,
  checkBadges, badgesWon, badgeProgress, bumpCare, settleTrait, addBond,
  track, TRACK, ADS, earnTreatsSheet, EV, KIT,
  dailyState, dailyDone, dailyLevel, dayNumber, DAILY_LEVEL, startDailyWalk,
  setLang,
  /* the peril trial (40-game.js): its numbers, and where the level's one stands */
  peril: { get P() { return PERIL; }, sync: floodSync, danger: perilDanger, progress: perilProgress, reached: perilReached, kind: perilKind, frostShare, step: perilStep },
  /* nap time: the board in play, and the way in */
  nap: { get s() { return NS; }, open: openNap, make: napMake, level: napLevel, daily: napDaily, hint: napHint, refresh: napRefresh, header: napHeader },
  /* the drawing itself, so an art pass can render a sheet of every
     breed at any size instead of judging it through a screenshot */
  art: { drawFace, drawBody, specOf, tileSprite, get BREEDS() { return BREEDS; }, get STAGE_BUILD() { return STAGE_BUILD; } },
  openSettings, openDailyGift, keyboardHelp, howToPlay, badgeModal, traitModal, stageUpModal, noHeartsSheet, treatStore, confirmQuit,
  traitChargeScale, traitCoinScale, traitMoveBonus, traitDecayScale, BADGES, TRAITS,
  simulatePet, carePlay, careWash, careSleep, moodOf, DECAY, SLEEPY, petRig, syncGoals, drawLevelScene,
  castOf, castBreed, castSlot, castName, castRebuild, slotGem, slotBreed,
  popScale, popAlpha, showWin, showLose, bestHint, hintScore, drawLogo, syncStars, syncHud, SP, chestModal, gateChest,
  /* render entry points, so a frame can be forced without rAF */
  renderGame, renderRoom, drawMap, layoutBoard, mapLayout, roomLayout, applyTheme,
  paintTile, paintCrate, paintMud, paintPup, paintGood, drawFace, drawBody,
  specOf, specOfPet, fitCanvas, get PAL() { return PAL; }, FX, SFX,
  get faceScale() { return TILE_FACE; },
  set faceScale(v) { TILE_FACE = v; clearSprites(); }
};

/* One question before the save is read, and only one: does the app's own
   store hold a copy the WebView has lost? On the web there is no plugin
   and this resolves on the next microtask having done nothing, so the
   only thing it costs a browser is a tick. Rejection lands on `boot` as
   well — a vault that cannot be read must never be the reason a game
   does not start. */
function bootAfterVault() {
  /* Before anything reads a save: carry over one written under the name
     the game used to have. */
  adoptOldName();
  VAULT.recover().then(vaultRecover, () => { }).then(boot, boot);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAfterVault);
else bootAfterVault();
