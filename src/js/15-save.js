/* ============================================================
   15 — persistence
   ============================================================ */
const SAVE_KEY = 'pawtika-v1';
const HEART_MAX = 5;
/* Twelve minutes meant a full set came back in an hour, which is short
   enough that nobody ever met the wall: you lost a heart, wandered to
   the room for a minute, and it was already on its way back. A gate
   nobody meets is a gate that costs the player nothing and is worth
   nothing — and everything downstream of it, the refill and the store
   behind that, was being sold against a wait that never happened.
   Twenty-five puts a full set at just over two hours. */
const HEART_REFILL = ECON.heartRefillMin * MIN;
let SAVE = null;

function freshSave() {
  return {
    v: SAVE_VERSION,
    created: now(),
    adWins: 0,                // wins since the last between-levels video (19-ads.js)
    lastSeen: now(),
    install: 0,               // random, made on first boot, forgotten with the save
    coins: 120,
    treats: 6,
    hearts: HEART_MAX, heartHeld: false,
    heartAt: now(),
    stars: {},                 // levelNumber -> 1..3
    scores: {},                // levelNumber -> best score seen there
    reached: 1,                // highest unlocked level
    pets: [],
    activePet: null,
    food: { kibble: 3, tuna: 1, stew: 0, cake: 0 },
    toys: {},
    boosters: { moves: 1, hammer: 2, swap: 1, shuffle: 1 },
    hats: { none: 1 },
    collars: { none: 1 },
    /* coats and eye colours unlocked, beyond the ones each animal was
       adopted wearing — see GROOM in 10-data.js. Keyed 'breedId:coatId'
       and by eye id, because both outlive any particular pet: sell a
       colour once and every animal in the house can wear it. */
    coats: {},
    eyes: {},
    furniture: {},
    roomThemes: { oat: 1 },
    room: { theme: 'oat', placed: [] },
    streak: 0,
    lastGift: 0,
    seen: {},                  // tutorial flags
    /* `notify` starts false and is only ever set by the player answering
       the system's own dialog — see 16-notify.js. Defaulting it true
       would have the settings screen showing a switch that is on while
       nothing can actually be delivered. */
    /* `lang` starts empty, and empty means "nobody has chosen yet": boot
       reads the phone's own language and writes it here. It started as
       'en', which boot took for a choice — so the branch that asks the
       phone never ran, and every new player on a Turkish, Brazilian or
       German phone met the adoption screen and the first level's led
       moves in English, with seven languages sitting in the file. Found
       on 22 Dec 2026 by opening a clean profile with a tr-TR locale. */
    settings: { sound: true, music: true, haptics: true, lang: '', theme: 'auto', marks: false, telemetry: true, notify: false },
    badges: {},
    daily: { day: 0, done: false, best: 0, streak: 0 },
    jar: { fill: 0, opened: 0 },   // the treat jar, filled by playing
    /* id -> 1, except the photograph, which keeps the animal it is of */
    keepsakes: {},
    /* rewarded video, one a day each; rolls over with the gift ladder */
    ads: { day: 0, used: {} },
    /* the season book: stamps this season, and what has been taken */
    pass: { season: -1, stamps: 0, paid: false, claimed: {} },
    /* asked once, ever — see maybeAskForAReview in 60-ui.js */
    rated: { asked: 0, said: 0 },
    /* transactionId -> 1, for every store purchase already written into
       this save. A purchase is handed back to the store only after it is
       granted, so a kill between the two leaves it open and the next
       launch reports it again; this is how that launch knows it has
       already paid. */
    granted: {},
    /* the welcome pack is sold once per player — see STARTER in 10-data.js */
    starter: { bought: false },
    /* until when a lost level costs no heart — see heartsInfinite */
    infiniteUntil: 0,
    /* nap time — see 62-nap-ui.js. `no` is the next rung of the ladder,
       `cur` the board in play, kept so the back button loses nothing */
    nap: { no: 1, solved: 0, seen: false, best: {}, day: { day: 0, done: false, time: 0, clean: false, streak: 0 }, cur: null },
    /* the last live-tuning file that validated, as { at, data } — see
       14-tune.js. Kept so that a phone with no signal plays the same game
       it played with one, rather than snapping back to the compiled
       numbers; null until the first fetch lands */
    tune: null,
    /* the win streak: first clears in a row, see WIN_RUN */
    winRun: 0,
    stats: { played: 0, cleared: 0, bestCombo: 0, tilesPopped: 0, rescued: 0, cared: 0, biggestClear: 0 }
  };
}

/* Anything that survives a reload has to survive a schema change too:
   a save written by an older build is merged onto a fresh one, every pet
   is filled in with the fields it may predate, and any value that could
   have been corrupted is put back inside its legal range. A save that
   cannot be read is replaced rather than allowed to crash the boot. */
const SAVE_VERSION = 2;
/* what a build calls itself when it reports anything. Bumped by hand,
   with android/app/build.gradle's versionName, so a crash from an old
   install is not read as one from the current one. */
const APP_VERSION = '1.7.7';

function migrate(d) {
  const v = d.v || 1;
  if (v < 2) {
    /* v2 gave pets a trait and the player an achievement ledger */
    /* runs before healPet, so entries here may still be junk */
    (Array.isArray(d.pets) ? d.pets : []).forEach(p => {
      if (p && typeof p === 'object' && p.trait === undefined) p.trait = null;
    });
    d.badges = d.badges || {};
  }
  /* Both of these are new in this build and neither is version-gated:
     an older save simply has not got them, and a player who already
     turned telemetry off must not have it turned back on by an
     upgrade. */
  if (typeof d.install !== 'number' || !d.install) d.install = 0;
  if (d.settings && d.settings.telemetry === undefined) d.settings.telemetry = true;
  d.v = SAVE_VERSION;
  return d;
}

/* one pet, with every field a current build expects */
function healPet(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
  const fresh = makePet(0, 0, 0, undefined);
  const out = Object.assign(fresh, p);
  out.breed = clamp(Math.round(+out.breed || 0), 0, BREEDS.length - 1);
  const coats = BREEDS[out.breed].coats;
  out.coat = clamp(Math.round(+out.coat || 0), 0, coats.length - 1);
  out.eye = clamp(Math.round(+out.eye || 0), 0, EYE_COLORS.length - 1);
  ['food', 'joy', 'clean', 'energy'].forEach(k => {
    const n = +out[k];
    out[k] = isFinite(n) ? clamp(n, 0, 100) : 60;
  });
  out.bond = Math.max(0, Math.round(+out.bond || 0));
  out.bondXp = Math.max(0, Math.round((+out.bondXp || 0) * 100) / 100);
  /* a recovered entry with no readable name is named after its breed
     rather than left blank */
  /* and a save from an older build, or one somebody edited by hand,
     gets the same treatment on the way in */
  out.name = cleanName(out.name) || breedName(out.breed);
  out.asleep = !!out.asleep;
  out.care = Object.assign({ feed: 0, play: 0, wash: 0, sleep: 0 }, out.care || {});
  Object.keys(out.care).forEach(k => { out.care[k] = Math.max(0, Math.round(+out.care[k] || 0)); });
  if (out.trait !== null && !TRAITS[out.trait]) out.trait = null;
  if (!HATS.some(h => h.id === out.hat)) out.hat = 'none';
  if (!COLLARS.some(c => c.id === out.collar)) out.collar = 'none';
  if (!out.id) out.id = 'p' + (now() % 1000000) + '_' + (petIdSeq++);
  return out;
}

/* ---------- the game used to be called something else ----------

   Renaming a game renames its storage keys, and a storage key is where
   the save lives. Nobody outside this machine has ever run the old build,
   so this rescues exactly one person's progress — but it costs four lines
   and the alternative is a game that opens on an empty room and cannot
   say why.

   Once only, and only into an empty slot: if there is already a save
   under the new name, the old one is the stale copy and is dropped
   rather than allowed to overwrite anything. The old keys are removed
   either way, so this does not leave a second copy of somebody's save
   sitting in the browser forever.

   Safe to delete in a version or two — but not before the first store
   release, because until then the only installs that exist are the ones
   that predate the name.

   Each module carries its own old key rather than one table carrying
   them all: the event buffer's is in 18-telemetry.js, because a table
   here naming a constant declared three files further down is how a save
   layer comes to depend on the telemetry layer. */
const OLD_SAVE_KEY = 'biscuit-lane-v1';
function adoptOldName() {
  try {
    const old = localStorage.getItem(OLD_SAVE_KEY);
    if (!old) return;
    if (!localStorage.getItem(SAVE_KEY)) localStorage.setItem(SAVE_KEY, old);
    localStorage.removeItem(OLD_SAVE_KEY);
  } catch (e) { /* private mode: there was nothing to carry over anyway */ }
}

/* Can this window keep anything? Written once at boot, because the
   answer does not change and asking costs a write. */
let storageWorks = null;
function canStore() {
  if (storageWorks !== null) return storageWorks;
  try {
    const probe = SAVE_KEY + ':probe';
    localStorage.setItem(probe, '1');
    storageWorks = localStorage.getItem(probe) === '1';
    localStorage.removeItem(probe);
  } catch (e) {
    storageWorks = false;
  }
  return storageWorks;
}

/* ============================================================
   the copy the operating system will not throw away
   ============================================================

   Everything above this keeps the save in localStorage, which is the
   right first answer: it is synchronous, it works in every browser, and
   it costs nothing. It is also, inside a native shell, the wrong last
   answer.

   A Capacitor app is a WebView, and a WebView's localStorage is website
   data as far as the operating system is concerned. iOS treats it that
   way: WKWebView's store lives under Library/WebKit and the system is
   entitled to evict it when the device is short of space. It does not
   ask, it does not warn, and the app that comes back has never been
   played. On Android it is steadier, but "clear cache" in some cleaner
   apps takes it, and an uninstall certainly does.

   For a game that has taken money, "your save is gone" is not a bug
   report, it is a refund and a one-star review that is entirely fair.

   So: localStorage stays the working copy, and a second copy goes
   somewhere the OS treats as the app's own — Preferences, which is
   NSUserDefaults on iOS and SharedPreferences on Android, both of which
   are backed up and neither of which is evicted. Nothing here is on the
   critical path. The vault is asked once at boot, written behind the
   working copy, and on the web it does not exist at all: no plugin, no
   bridge, `recover()` resolves having done nothing, and the shipped
   file still has no dependency in it. */
const VAULT = {
  plugin: null,
  last: 0,
  /* A native round trip per keystroke-frequency save is waste. The
     working copy is already written on every persist; this one only has
     to be no more than a minute behind it, and an immediate persist —
     which is what a purchase, a level ending and the app being put in a
     pocket all do — pushes it through regardless. */
  every: 60000,

  ready() {
    if (this.plugin) return true;
    const P = (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins) || null;
    if (!P) return false;
    this.plugin = P.Preferences || P.Storage || null;
    return !!this.plugin;
  },

  /* Called once, before the save is read. Resolves to the vault's copy
     if it holds one, and to null in every other case — no plugin, no
     copy, unreadable copy. The caller decides what to do with it, which
     is the only reason this does not just write into SAVE itself. */
  async recover() {
    if (!this.ready()) return null;
    try {
      const r = await this.plugin.get({ key: SAVE_KEY });
      const raw = r && r.value;
      if (!raw) return null;
      const d = JSON.parse(raw);
      return d && typeof d === 'object' ? d : null;
    } catch (e) { return null; }
  },

  write(json, force) {
    if (!this.ready()) return;
    const t = now();
    if (!force && t - this.last < this.every) return;
    this.last = t;
    try { this.plugin.set({ key: SAVE_KEY, value: json }); } catch (e) { }
  },

  clear() {
    if (!this.ready()) return;
    try { this.plugin.remove({ key: SAVE_KEY }); } catch (e) { }
  }
};

/* Which of the two copies is the one to play from.

   `lastSeen` is stamped on every write, so it is the honest comparison,
   and the vault only wins when it is genuinely ahead. That matters more
   than it sounds: a player who reinstalls onto a device whose vault
   survived should get their save back, and a player whose vault is a
   fortnight stale because they have been playing the web version on the
   same phone should not have a fortnight taken off them. Equal goes to
   the working copy, which is the one the game has been writing to. */
function vaultRecover(mirror) {
  if (!mirror) return;
  let here = null;
  try { here = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { here = null; }
  /* Which copy is newer was decided by lastSeen, the wall clock at the
     last write. A phone whose clock ran ahead stamped the vault in the
     future, and once the clock was put right the genuinely newer local
     save lost to it on the next launch — progress rolled back. The write
     count only ever goes up; the clock breaks ties, and saves from before
     the count existed. */
  const tw = +mirror.writes || 0, ow = here ? (+here.writes || 0) : -1;
  if (tw || ow > 0) { if (tw <= ow) return; }
  else {
    const theirs = +mirror.lastSeen || 0;
    const ours = here ? (+here.lastSeen || 0) : -1;
    if (theirs <= ours) return;
  }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(mirror)); } catch (e) { }
}

function loadSave() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
  if (!raw) { SAVE = freshSave(); return false; }
  try {
    const d = migrate(JSON.parse(raw));
    const base = freshSave();
    SAVE = Object.assign(base, d);
    /* before anything below asks the time: see CLOCK_FLOOR, 00-util.js */
    const seenBefore = +SAVE.maxSeen || 0;
    SAVE.maxSeen = clockSeen(seenBefore);
    SAVE.settings = Object.assign(freshSave().settings, d.settings || {});
    SAVE.room = Object.assign({ theme: 'oat', placed: [] }, d.room || {});
    SAVE.stats = Object.assign(freshSave().stats, d.stats || {});
    SAVE.badges = Object.assign({}, d.badges || {});
    SAVE.daily = Object.assign({ day: 0, done: false, best: 0, streak: 0 }, d.daily || {});
    SAVE.jar = Object.assign({ fill: 0, opened: 0 }, d.jar || {});
    SAVE.jar.fill = clamp(Math.round(+SAVE.jar.fill || 0), 0, JAR.cap);
    SAVE.keepsakes = Object.assign({}, d.keepsakes || {});
    SAVE.rated = Object.assign({ asked: 0, said: 0 }, d.rated || {});
    SAVE.granted = Object.assign({}, d.granted || {});
    SAVE.starter = Object.assign({ bought: false }, d.starter || {});
    SAVE.infiniteUntil = +d.infiniteUntil || 0;
    /* A clock wound back more than three days is trusted (see
       CLOCK_FLOOR), and unlimited hearts end at an absolute time — so the
       hour of a biscuit tin, with the clock set back ten days, lasted 241
       hours. Reproduced on 30 Oct 2026. What was left when the clock was
       last seen honestly is what is left now. */
    if (seenBefore && Date.now() < seenBefore - 3 * DAY && SAVE.infiniteUntil > seenBefore) {
      SAVE.infiniteUntil = Date.now() + (SAVE.infiniteUntil - seenBefore);
    } else if (seenBefore && Date.now() < seenBefore - 3 * DAY) {
      SAVE.infiniteUntil = Math.min(SAVE.infiniteUntil, Date.now());
    }
    SAVE.winRun = Math.max(0, +d.winRun || 0);
    SAVE.coats = Object.assign({}, d.coats || {});
    SAVE.eyes = Object.assign({}, d.eyes || {});
    SAVE.ads = Object.assign({ day: 0, used: {} }, d.ads || {});
    SAVE.pass = Object.assign({ season: -1, stamps: 0, paid: false, claimed: {} }, d.pass || {});
    SAVE.pass.stamps = Math.max(0, Math.round(+SAVE.pass.stamps || 0));

    SAVE.pets = (Array.isArray(d.pets) ? d.pets : []).map(healPet).filter(Boolean);
    /* Whatever every animal in the house is already wearing is owned,
       whether or not it was ever paid for. A save from before the
       grooming shelf existed has six pets in six coats and an empty
       table, and the alternative is a game that opens by telling a
       player the animal they have had for a month is wearing something
       they do not own. */
    SAVE.pets.forEach(p => lookUnlock(p.breed, p.coat, p.eye));
    if (!SAVE.pets.some(p => p.id === SAVE.activePet)) {
      SAVE.activePet = SAVE.pets.length ? SAVE.pets[0].id : null;
      CAST = null;   /* the walker leads the cast, so a repaired one rebuilds it */
    }
    /* currencies and counters can only be sane numbers */
    SAVE.coins = Math.max(0, Math.round(+SAVE.coins || 0));
    SAVE.treats = Math.max(0, Math.round(+SAVE.treats || 0));
    SAVE.hearts = clamp(Math.round(+SAVE.hearts || 0), 0, HEART_MAX);
    SAVE.reached = clamp(Math.round(+SAVE.reached || 1), 1, 9999);
    if (!SAVE.stars || typeof SAVE.stars !== 'object') SAVE.stars = {};
    if (!SAVE.scores || typeof SAVE.scores !== 'object') SAVE.scores = {};
    Object.keys(SAVE.stars).forEach(k => {
      const n = clamp(Math.round(+SAVE.stars[k] || 0), 0, 3);
      if (n) SAVE.stars[k] = n; else delete SAVE.stars[k];
    });
    /* a room theme or placed item removed from the game must not linger */
    if (!ROOM_THEMES.some(t => t.id === SAVE.room.theme)) SAVE.room.theme = 'oat';
    SAVE.room.placed = (SAVE.room.placed || []).filter(id => FURNITURE.some(f => f.id === id));
    if (!isFinite(SAVE.heartAt)) SAVE.heartAt = now();
    if (!isFinite(SAVE.lastSeen)) SAVE.lastSeen = now();
    /* a wall clock that has moved backwards leaves these in the future,
       which would freeze the hearts until real time caught up */
    if (SAVE.heartAt > now()) SAVE.heartAt = now();
    if (SAVE.lastSeen > now()) SAVE.lastSeen = now();

    return SAVE.pets.length > 0;
  } catch (e) {
    /* The blob is kept under its own key rather than left to be
       overwritten by the fresh save that follows: nothing can be
       repaired from a save that no longer exists, and the next
       persist() would have replaced it. The player is told once. */
    try { localStorage.setItem(SAVE_KEY + '.broken', raw); } catch (e2) { /* nothing to keep it in */ }
    SAVE_BROKEN = true;
    SAVE = freshSave();
    return false;
  }
}

let saveTimer = null;
let SAVE_WIPED = false;          /* once the player resets, never write again */
let SAVE_BROKEN = false;         /* the save on disk could not be read this launch */
function persist(immediate) {
  if (SAVE_WIPED) return;
  if (saveTimer) clearTimeout(saveTimer);
  const doIt = () => {
    saveTimer = null;
    SAVE.lastSeen = now();
    /* a count of writes, which no clock can move — see vaultRecover */
    SAVE.writes = (SAVE.writes || 0) + 1;
    SAVE.maxSeen = clockSeen(Math.max(SAVE.maxSeen || 0, Date.now()));
    const json = JSON.stringify(SAVE);
    try { localStorage.setItem(SAVE_KEY, json); } catch (e) { /* private mode */ }
    /* and behind it, the copy the system will not evict. An immediate
       persist is the game saying this one matters — a purchase, a level
       ending, the app going into a pocket — so those go through the
       throttle rather than waiting behind it. */
    VAULT.write(json, !!immediate);
    /* and to whoever keeps a copy elsewhere (iCloud, 54-native.js) */
    EV.emit('saved', { json, immediate: !!immediate });
  };
  if (immediate) doIt(); else saveTimer = setTimeout(doIt, 400);
}
function wipeSave() {
  SAVE_WIPED = true;
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try { localStorage.removeItem(SAVE_KEY); } catch (e) { }
  /* Both copies, or the next boot recovers the save the player just
     asked the game to forget. */
  VAULT.clear();
}

/* ---------- hearts ---------- */
function heartTick() {
  /* the clock can move while the game is open, too */
  if (SAVE.heartAt > now()) SAVE.heartAt = now();
  if (SAVE.hearts >= HEART_MAX) { SAVE.heartAt = now(); return; }
  const elapsed = now() - SAVE.heartAt;
  if (elapsed >= HEART_REFILL) {
    const before = SAVE.hearts;
    const gained = Math.floor(elapsed / HEART_REFILL);
    SAVE.hearts = Math.min(HEART_MAX, SAVE.hearts + gained);
    SAVE.heartAt = SAVE.hearts >= HEART_MAX ? now() : SAVE.heartAt + gained * HEART_REFILL;
    persist();
    /* announced from the one place hearts go up, because plenty of
       things call this and whoever is waiting should hear about it */
    if (SAVE.hearts > before) onHeartArrived();
  }
}
/* A heart timer that stands still reads as broken. This runs only while
   one is missing, and stops itself the moment they are full. */
let heartTimer = null;
function heartClockStart() {
  if (heartTimer) return;
  heartTimer = setInterval(() => {
    if (SAVE.hearts >= HEART_MAX && !heartsInfinite()) { heartClockStop(); EV.emit('purse'); return; }
    heartTick();
    EV.emit('purse');
  }, 1000);
}
function heartClockStop() {
  if (heartTimer) { clearInterval(heartTimer); heartTimer = null; }
}
/* whatever wants to know; the sheet replaces this while it is open */
let onHeartArrived = () => { };

function heartsIn() {
  if (SAVE.hearts >= HEART_MAX) return 0;
  return Math.max(0, HEART_REFILL - (now() - SAVE.heartAt));
}
/* A level of the opening the player has not cleared yet: its tries are
   free (OPENING, 11-design.js). Cleared once, it costs what every level
   costs, so the opening cannot be farmed for anything. */
function inOpening(n) { return n > 0 && n <= OPENING && n !== DAILY_LEVEL && !(SAVE.stars && SAVE.stars[n]); }
function spendHeart(free) {
  heartTick();
  /* `free`: an attempt that costs nothing and so holds nothing — the
     opening's first tries (inOpening, above). Said by the caller,
     which knows the level; this file does not. */
  if (free || heartsInfinite()) { SAVE.heartHeld = false; persist(); return true; }
  if (SAVE.hearts <= 0) return false;
  heartClockStart();
  if (SAVE.hearts === HEART_MAX) SAVE.heartAt = now();
  SAVE.hearts--;
  SAVE.heartHeld = true;
  persist();
  return true;
}
/* THE HEART THIS ATTEMPT IS HOLDING.

   A win gave a heart back and a quit gave a heart back, and neither
   asked whether one had been taken. The daily walk costs nothing, so
   opening it and walking away paid a heart every time: played on a
   phone on 30 Sep 2026, an empty purse went 2 -> 3 -> 4 -> 5 in half a
   minute, and the unlimited hours sold in the larger packs refilled the
   purse the same way with every level cleared inside them. The meter
   everything is sold against was optional.

   So an attempt carries a flag saying whether it paid, written with the
   save so a resumed level still knows, and only a paid attempt gets
   anything back. The flag is spent on the way out whatever happens —
   returned on a win or an untouched quit, kept by the game on a loss. */
function returnHeart() {
  if (!SAVE.heartHeld) return false;
  SAVE.heartHeld = false;
  if (SAVE.hearts < HEART_MAX) {
    SAVE.hearts++;
    /* the clock only restarts from a full purse, so a refund must not
       move it — clearing a level while waiting would otherwise push the
       next free heart further away */
    if (SAVE.hearts >= HEART_MAX) SAVE.heartAt = now();
  }
  return true;
}
function forfeitHeart() { SAVE.heartHeld = false; }

/* ---------- a budget that follows the player ----------

   Every move budget in the game is fitted to one player: the one in
   test/_solver.js who scores what a match visibly does and cannot see
   a cascade coming. That is the right player to fit to — it is about
   where a person new to the genre plays — and it is the wrong game for
   anybody who has played a hundred match-3 levels before, who meets
   the same budget a third of it unspent. The owner's report two weeks
   after launch was exactly that, and both readings of it are true at
   once, so the answer is not one curve but two ends of one:

     a player who keeps winning first time with room to spare is dealt
     fewer moves on a level they have not cleared, up to eighteen
     percent fewer, in proportion to how much room they have been
     leaving; and

     a player who has failed the same level three times is dealt one
     more move for each further failure, up to four (three on a gate),
     because the fourth attempt at a wall is where people uninstall.

   The form is the last ten first attempts at levels not yet cleared:
   won or not, and the share of the budget left when the goal was met.
   Score-only levels play their moves out, so they say nothing and are
   not counted; a win bought with a carry-on counts as a loss, because
   it was one. Every reading is local and clamped, the floor is the
   live-tuning floor, and the whole thing can be switched off or scaled
   from the tuning file (tuneAdapt) without a build. */
const FORM_KEEP = 10, FORM_MIN = 6, ADAPT_CUT_MAX = .18;
function noteForm(won, spare) {
  if (!SAVE.form) SAVE.form = [];
  SAVE.form.push({ w: won ? 1 : 0, s: won ? Math.round(clamp(spare, 0, 1) * 100) / 100 : 0 });
  if (SAVE.form.length > FORM_KEEP) SAVE.form.splice(0, SAVE.form.length - FORM_KEEP);
}
function formOf() {
  const f = SAVE.form || [];
  const wins = f.filter(x => x.w);
  return {
    n: f.length,
    W: f.length ? wins.length / f.length : 0,
    S: wins.length ? wins.reduce((a, x) => a + x.s, 0) / wins.length : 0
  };
}
/* The change to level n's budget: negative for a player in form,
   positive for one stuck here. `fails` is how many attempts at this
   level came before the one about to be played. */
function adaptMoves(n, base, fails) {
  const rule = tuneAdapt();
  if (!rule.on || n === DAILY_LEVEL || (SAVE.stars && SAVE.stars[n])) return 0;
  /* The opening, lost once: three more moves, then four, then five (1.7.3).
     The form below is never read here (it needs FORM_MIN first tries),
     and the help after three losses came from level 15 on — so a new
     player who lost level 4 or 9 met the same board with the same budget
     until they left. Of 41 new iOS players in the month to 17 Dec, 7
     reached level 3 and 3 level 5. Never a cut here, only help. */
  /* To 30 since 23 Dec 2026, when the hard levels moved out to 37: the
     first thirty are the ones a new player meets in the first two days,
     and the help that begins at the first loss should cover all of them
     rather than stop at 14. */
  if (n <= 30) return n >= 2 && fails >= 1 ? Math.min(5, 2 + fails) : 0;
  const k = rule.k || 1;
  if (fails >= 3) {
    const help = Math.min(isGate(n) ? 3 : 4, fails - 2);
    return Math.round(help * k);
  }
  const F = formOf();
  if (fails >= 2 || F.n < FORM_MIN || F.W < .75 || F.S < .22) return 0;
  const frac = clamp(((F.S - .18) * .6 + (F.W - .75) * .2) * k, 0, ADAPT_CUT_MAX);
  const cut = Math.round(base * frac);
  return -Math.min(cut, Math.max(0, base - TUNE_MOVES_FLOOR));
}

/* ---------- unlimited hearts ----------

   A stretch of time in which starting a level costs nothing. It is sold
   inside the larger packs and the welcome pack, and the book hands out
   two hours of it in three pieces. Time stacks: a second hour bought
   inside the first begins where the first ends, not where it was bought.

   The heart count itself is left alone while it runs, so nothing that
   was waiting on it — a regen clock, a reminder — has to learn about it;
   spendHeart simply does not take one. */
function heartsInfinite() {
  return (SAVE.infiniteUntil || 0) > now();
}
function infiniteLeft() {
  return Math.max(0, (SAVE.infiniteUntil || 0) - now());
}
function grantInfinite(minutes) {
  if (!(minutes > 0)) return;
  SAVE.infiniteUntil = Math.max(now(), SAVE.infiniteUntil || 0) + minutes * MIN;
}

/* ---------- pets ---------- */
let petIdSeq = 1;
function makePet(breedIdx, coatIdx, eyeIdx, name) {
  const b = BREEDS[breedIdx];
  return {
    id: 'p' + (now() % 1000000) + '_' + (petIdSeq++),
    breed: breedIdx,
    coat: coatIdx || 0,
    eye: eyeIdx === undefined ? EYE_COLORS.findIndex(e => e.hex === b.eyes) : eyeIdx,
    /* Cleaned here as well as at every call site.

       All three places that make a pet already run cleanName over what
       the player typed, so nothing reaches this line dirty today. But
       the name goes into innerHTML in nineteen places — four directly
       and fifteen through T(), which substitutes into a template string
       — and a pet called "<3" is a perfectly ordinary thing to want.
       One line here is cheaper than nineteen escapes that have to be
       remembered every time somebody adds a twentieth. */
    name: cleanName(name) || loc(b),
    born: now(),
    food: 78, joy: 82, clean: 88, energy: 74,
    bond: 0, bondXp: 0,
    asleep: false,
    hat: 'none', collar: 'none',
    /* how they were looked after — decides their trait at bond 3 */
    care: { feed: 0, play: 0, wash: 0, sleep: 0 },
    trait: null,
    lastCare: now(),
    lastPet: 0
  };
}
/* ---------- what an animal is allowed to look like ----------

   Two tables, both keyed by the thing rather than by the pet, because a
   colour outlives the animal wearing it: pay for Russian blue once and
   every Sable in the house can wear it, the same way a gold collar
   works. The coat key carries the breed because "cream" means a
   different colour on a Marmalade than on a Retriever.

   What an animal was adopted in is always theirs. That is not a
   generosity, it is the only way this can be added to a game people are
   already playing without taking something off them. */
function coatKey(breedIdx, coatIdx) { return BREEDS[breedIdx].id + ':' + coatIdx; }
function coatOwned(breedIdx, coatIdx) {
  return !!(SAVE.coats && SAVE.coats[coatKey(breedIdx, coatIdx)]);
}
function eyeOwned(eyeIdx) {
  const e = EYE_COLORS[eyeIdx];
  return !!(e && SAVE.eyes && SAVE.eyes[e.id]);
}
function lookUnlock(breedIdx, coatIdx, eyeIdx) {
  if (!SAVE.coats) SAVE.coats = {};
  if (!SAVE.eyes) SAVE.eyes = {};
  SAVE.coats[coatKey(breedIdx, coatIdx)] = 1;
  const e = EYE_COLORS[eyeIdx];
  if (e) SAVE.eyes[e.id] = 1;
}

function activePet() {
  if (!SAVE.pets.length) return null;
  return SAVE.pets.find(p => p.id === SAVE.activePet) || SAVE.pets[0];
}
function petBreed(p) { return BREEDS[p.breed]; }
/* ---------------- the cast ----------------

   The premise of this game is that the animals on the board are the
   animals you keep. For a long time that was simply not true: every
   player saw the same six stock breeds in the same six slots, whatever
   was upstairs, forever. The pet sat on a rail beside the board handing
   out buffs, and you could have replaced it with a power-up meter
   without losing anything. Adoption was a change of portrait.

   So a level's tile types are slots now, not breeds, and the cast says
   who stands in each. Your own come first, in the order you took them
   in; the rest of the lane fills the slots behind them. A player with
   one pet plays a board with one friend and five strangers on it, and
   the board fills with their own as they go — and the face on the tile
   is their pet's face, in the coat they chose for it, not the breed's
   stock coat.

   None of this touches how many types a level has, so every difficulty
   figure measured against the old board still holds. */
let CAST = null;
let CAST_SIG = '';

function castRebuild() {
  const mine = [];
  const pets = (typeof SAVE === 'object' && SAVE && SAVE.pets) ? SAVE.pets : [];
  /* The one you are walking with leads.

     Not vanity: a level with five types only shows the first five slots,
     so with six pets the sixth stood in a slot no board ever drew. You
     could take that pet down the lane and its own face would not be on
     the board — and the charge meter, which wants the slot its breed is
     in, quietly fell back to slot 0 and told you to match somebody
     else's pet. Putting the walker first makes that impossible to
     arrange, and it means switching pets visibly changes the board. */
  const walker = pets.filter(p => p && p.id === SAVE.activePet)[0];
  if (walker) mine.push(walker.breed);
  pets.forEach(p => { if (p && mine.indexOf(p.breed) < 0) mine.push(p.breed); });
  const rest = [];
  for (let i = 0; i < BREEDS.length; i++) if (mine.indexOf(i) < 0) rest.push(i);
  CAST = mine.concat(rest);
  /* the signature is what the tile sprites are cached against: a coat
     changed in the shop has to reach the board */
  CAST_SIG = CAST.join('') + '|' + pets.map(p => p.breed + ':' + p.coat + ':' + p.eye).join(',');
  return CAST;
}
function castOf() { return CAST || castRebuild(); }
/* which breed stands in a board slot */
function castBreed(slot) {
  const c = castOf();
  const i = Math.max(0, Math.round(+slot || 0));
  return c[i % c.length];
}
/* the pet standing in it, if it is one of yours */
function castPet(slot) {
  const b = castBreed(slot);
  const pets = (typeof SAVE === 'object' && SAVE && SAVE.pets) ? SAVE.pets : [];
  for (let i = 0; i < pets.length; i++) if (pets[i].breed === b) return pets[i];
  return null;
}
/* the slot a breed is standing in — what the charge meter wants */
function castSlot(breed) {
  const c = castOf();
  const i = c.indexOf(Math.max(0, Math.round(+breed || 0)));
  return i < 0 ? 0 : i;
}
function castName(slot) { return breedName(castBreed(slot)); }
/* the board asks 10-data which breed rides a slot; this is the answer */
useCast(castBreed);
/* a pet arriving or leaving, or a coat bought, changes the board */
function castChanged() {
  const was = CAST_SIG;
  castRebuild();
  /* the art keeps a sprite per breed, so a household that changed is a
     cache that is wrong. The save does not know that, and should not. */
  if (was !== CAST_SIG) EV.emit('cast');
  return was !== CAST_SIG;
}

function petCoat(p) { const b = petBreed(p); return b.coats[p.coat] || b.coats[0]; }
function petEye(p) { return (EYE_COLORS[p.eye] || { hex: petBreed(p).eyes }).hex; }
function petStageIdx(p) {
  let s = 0;
  for (let i = 0; i < STAGES.length; i++) if (p.bond >= STAGES[i].bond) s = i;
  return s;
}
function stageName(p) {
  const st = STAGES[petStageIdx(p)];
  if (LANG === 'tr') return st.tr;
  return xl(petBreed(p).species === 'dog' ? st.enDog : st.en);
}
function stagePhrase(p) {
  const st = STAGES[petStageIdx(p)];
  if (LANG === 'tr') return st.phTr;
  return xl(petBreed(p).species === 'dog' ? st.phDog : st.ph);
}
/* The player's own words are the only strings in the game that end up
   in markup without having been written by us, so they are cleaned once,
   here, rather than escaped at each of the dozen places they are read. */
function cleanName(v) {
  const src = String(v == null ? '' : v);
  let out = '';
  for (let i = 0; i < src.length; i++) {
    const c = src.charCodeAt(i);
    /* < > & " ' — written as codes because a quote inside a regex
       literal is enough to confuse anything that strips strings, and
       test/check.js is one of those things */
    if (c === 60 || c === 62 || c === 38 || c === 34 || c === 39) continue;
    out += src[i];
  }
  return out.trim().slice(0, 14);
}
function breedName(i) { return loc(BREEDS[i]); }
function breedDesc(i) { return loc(BREEDS[i], 'Desc'); }
function abilityOf(p) { return ABILITIES[petBreed(p).ability]; }
function abilityName(p) { return loc(abilityOf(p)); }
function abilityDesc(p) { return loc(abilityOf(p), 'Desc'); }
/* how far the ability reaches at a given stage, and how to say it */
function abilityStep(kind, stage) {
  const a = ABILITIES[kind];
  if (!a || !a.steps) return 0;
  return a.steps[clamp(stage, 0, a.steps.length - 1)];
}
function abilityPowerText(kind, stage) {
  const a = ABILITIES[kind];
  const n = abilityStep(kind, stage);
  if (!a || !n) return '';
  if (LANG === 'tr') return n + ' ' + a.trUnit;
  return n + ' ' + xl(a.enUnit[n === 1 ? 0 : 1]);
}
function abilityPower(p) {
  if (!p) return '';
  return abilityPowerText(petBreed(p).ability, petStageIdx(p));
}
function goodName(g) { return loc(g); }
function goodDesc(g) { return loc(g, 'Desc'); }

/* bond levels needed: 4, 6, 8, 10 ... */
function bondNeed(level) { return 4 + level * 2; }
function addBond(p, xp) {
  if (!p) return false;
  /* Petting is worth .34 — a third of a proper care action, on purpose.
     Three of them is 1.0200000000000002 in binary floating point, and
     the home card printed that number in full: "Level 5 ·
     1.0200000000000002/14 to next". Rounded on the way in, so the error
     can never compound across a save's lifetime rather than being tidied
     up at each of the places that read it. */
  p.bondXp = Math.round((p.bondXp + xp) * 100) / 100;
  let grew = false;
  const before = petStageIdx(p);
  while (p.bondXp >= bondNeed(p.bond)) {
    p.bondXp -= bondNeed(p.bond);
    p.bond++;
  }
  if (petStageIdx(p) > before) grew = true;
  persist();
  return grew;
}

/* ---------- traits ----------
   Whichever kind of care a pet got most of becomes who they are, once
   there is enough of a bond for it to have meant something. */
function bumpCare(p, kind) {
  if (!p) return null;
  p.care = p.care || { feed: 0, play: 0, wash: 0, sleep: 0 };
  if (p.care[kind] !== undefined) p.care[kind]++;
  SAVE.stats.cared = (SAVE.stats.cared || 0) + 1;
  return settleTrait(p);
}
function settleTrait(p) {
  if (!p || p.trait || p.bond < TRAIT_AT_BOND) return null;
  const map = { feed: 'greedy', play: 'playful', wash: 'tidy', sleep: 'dozy' };
  let best = null, bestN = 0;
  Object.keys(map).forEach(k => {
    const n = (p.care && p.care[k]) || 0;
    if (n > bestN) { bestN = n; best = map[k]; }
  });
  if (!best || bestN < TRAIT_AT_CARE) return null;   /* not enough of a pattern yet */
  p.trait = best;
  persist();
  return best;
}
/* what a trait is worth on the board */
function traitOf(p) { return p && p.trait ? p.trait : null; }
function traitCoinScale(p) { return traitOf(p) === 'greedy' ? 1.15 : 1; }
function traitChargeScale(p) { return traitOf(p) === 'playful' ? 1.25 : 1; }
function traitMoveBonus(p) { return traitOf(p) === 'tidy' ? 1 : 0; }
function traitDecayScale(p) { return traitOf(p) === 'dozy' ? 0.75 : 1; }

/* ---------- the shelf ----------
   Every badge reads its own progress from the save, so unlocking is just
   a sweep. Returns whatever became true since the last sweep. */
function badgeProgress(b) {
  try { return b.at(SAVE) || 0; } catch (e) { return 0; }
}
function checkBadges() {
  const won = [];
  BADGES.forEach(b => {
    if (SAVE.badges[b.id]) return;
    if (badgeProgress(b) >= b.of) {
      SAVE.badges[b.id] = now();
      if (b.coins) SAVE.coins += b.coins;
      if (b.treats) SAVE.treats += b.treats;
      won.push(b);
    }
  });
  if (won.length) persist(true);
  return won;
}
function badgesWon() { return BADGES.filter(b => SAVE.badges[b.id]).length; }

/* ---------- pet decay ----------

   Rates are per hour and come in two sets, because an animal curled up
   asleep is not spending itself at the same rate as one pacing the rug.
   They are tuned around a once-a-day visit: a full day away should leave
   a pet hungry and dull, not annihilated. Emptying every bar in
   nineteen hours only taught players that the room could not be won. */
const DECAY = {
  awake: { food: 3.4, joy: 2.6, clean: 2.4, energy: -4.4 },
  asleep: { food: 1.2, joy: 0.9, clean: 1.0, energy: 16 }
};
const SLEEPY = 20;                 // nods off on its own below this
const MAX_OFFLINE = 30 * HOUR;
const STEP = 1;                    // hours per simulated slice

/* Stepped rather than multiplied out, for two reasons. A pet that runs
   out of energy mid-absence has to be able to fall asleep and start
   recovering — one flat multiply can never model a state change. And the
   neglect penalty below has to be charged for the hours the pet was
   actually hungry: applied to the whole gap at the end-state, as it was,
   a pet that dipped under 15 in the last minute of a day away was billed
   for the entire day. */
function simulatePet(p, ms) {
  if (!p) return;
  let h = Math.min(ms, MAX_OFFLINE) / HOUR * traitDecayScale(p);
  if (h <= 0) return;
  while (h > 0) {
    const dt = Math.min(h, STEP);
    h -= dt;
    const d = p.asleep ? DECAY.asleep : DECAY.awake;
    p.food = clamp(p.food - d.food * dt, 0, 100);
    p.clean = clamp(p.clean - d.clean * dt, 0, 100);
    p.joy = clamp(p.joy - d.joy * dt, 0, 100);
    p.energy = clamp(p.energy + d.energy * dt, 0, 100);
    /* neglect nudges joy down a little faster, for these hours only */
    if (p.food < 15) p.joy = clamp(p.joy - 2 * dt, 0, 100);
    if (p.clean < 15) p.joy = clamp(p.joy - 1.5 * dt, 0, 100);
    /* Animals sleep when they are tired, and a pet that has slept its
       fill stays curled up until somebody comes and wakes it. Both
       halves matter. Without the first, a pet left alone stands awake
       for thirty hours burning energy it has no way to recover, and
       arrives flat however well it is looked after. Without the second,
       it wakes the moment it tops up and starts spending again, so how
       rested you find it comes down to what hour you happened to open
       the app — the one stat the player could not influence at all. */
    if (!p.asleep && p.energy <= SLEEPY) p.asleep = true;
  }
}
function catchUpPets() {
  const gap = now() - (SAVE.lastSeen || now());
  if (gap < MIN) return;
  SAVE.pets.forEach(p => {
    simulatePet(p, gap);
    /* You are what wakes it. A pet that has slept its fill gets up when
       somebody comes home, which is both how animals behave and the only
       way the room stays a room: leave it to wake itself and a
       once-a-day player finds a sleeping animal every single time. One
       still short of rested stays down, which is worth seeing. */
    if (p.asleep && p.energy >= 100) p.asleep = false;
  });
  SAVE.lastSeen = now();
  persist();
}

/* ---------- mood ---------- */
function moodOf(p) {
  if (!p) return 'content';
  if (p.asleep) return 'sleeping';
  if (p.food < 26) return 'hungry';
  if (p.clean < 26) return 'dirty';
  if (p.energy < 22) return 'tired';
  if (p.joy < 26) return 'bored';
  const avg = (p.food + p.joy + p.clean + p.energy) / 4;
  if (avg > 78) return 'happy';
  if (p.joy < 45) return 'lonely';
  return 'content';
}
function moodLine(p) { return T('mood_' + moodOf(p)); }

/* ---------- perks: care feeds directly into the board ---------- */
function perksFor(p) {
  const out = [];
  if (!p) return out;
  if (p.food >= 70) out.push({ id: 'moves', en: '+2 moves', tr: '+2 hamle', v: 2 });
  if (p.joy >= 70) out.push({ id: 'charge', en: 'Starts 35% charged', tr: 'Özel güç %35 dolu başlar', v: 35 });
  if (p.clean >= 70) out.push({ id: 'score', en: '+12% score', tr: '+%12 puan', v: .12 });
  if (p.energy >= 70) out.push({ id: 'gift', en: 'A rocket on the board', tr: 'Tahtada bir roket', v: 1 });
  const tidy = traitMoveBonus(p);
  if (tidy) out.push({ id: 'trait', en: '+' + tidy + ' move (' + traitName(p.trait) + ')', tr: '+' + tidy + ' hamle (' + traitName(p.trait) + ')', v: tidy,
    key: 'perk_trait_move', vars: { n: tidy, trait: traitName(p.trait) } });
  /* the other three do just as much and used to say nothing. These are
     read out, not applied: each one is already applied where it belongs. */
  const nm = traitOf(p) ? traitName(p.trait) : '';
  if (traitOf(p) === 'greedy') {
    out.push({ id: 'traitnote', v: 0,
      en: '+' + Math.round((traitCoinScale(p) - 1) * 100) + '% coins (' + nm + ')',
      tr: '+%' + Math.round((traitCoinScale(p) - 1) * 100) + ' altın (' + nm + ')',
      key: 'perk_trait_coins', vars: { n: Math.round((traitCoinScale(p) - 1) * 100), trait: nm } });
  }
  if (traitOf(p) === 'playful') {
    out.push({ id: 'traitnote', v: 0,
      en: 'Charges ' + Math.round((traitChargeScale(p) - 1) * 100) + '% faster (' + nm + ')',
      tr: '%' + Math.round((traitChargeScale(p) - 1) * 100) + ' daha hızlı dolar (' + nm + ')',
      key: 'perk_trait_charge', vars: { n: Math.round((traitChargeScale(p) - 1) * 100), trait: nm } });
  }
  if (traitOf(p) === 'dozy') {
    out.push({ id: 'traitnote', v: 0,
      en: 'Slower to go hungry (' + nm + ')',
      tr: 'Daha geç acıkır (' + nm + ')',
      key: 'perk_trait_dozy', vars: { trait: nm } });
  }
  /* Tied to the stages, and capped there. Bond itself has no ceiling,
     and an uncapped move bonus quietly retunes every level in the game
     — measured, it took the clear rate from 76% to 88%. */
  const bonusMoves = STAGE_MOVES[clamp(petStageIdx(p), 0, STAGE_MOVES.length - 1)];
  if (bonusMoves > 0) {
    const label = stageName(p).toLowerCase();
    out.push({
      id: 'bondmoves',
      en: '+' + bonusMoves + (bonusMoves === 1 ? ' move' : ' moves') + ' (' + label + ')',
      tr: '+' + bonusMoves + ' hamle (' + label + ')',
      v: bonusMoves
    });
  }
  return out;
}
/* A perk made of a number and a trait's name is put together in the
   source for English and Turkish, and cannot be looked up by its
   English in any other language: those take it whole from the table. */
function perkLabel(perk) {
  if (perk.key && LANG !== 'en' && LANG !== 'tr') return T(perk.key, perk.vars);
  return loc(perk);
}
/* The card used to print every perk end to end, which read as a run-on
   sentence and said "+2 moves" twice — once for a full belly and once
   for the pet's stage — as though they were separate things. Move
   bonuses are one number to the player, so they are added up. */
function perkChips(perks) {
  const moveIds = { moves: 1, bondmoves: 1, trait: 1 };
  let moves = 0;
  const out = [];
  perks.forEach(p => {
    if (moveIds[p.id]) { moves += p.v; return; }
    if (p.id === 'traitnote') return;
    out.push(perkLabel(p));
  });
  if (moves) out.unshift(T(moves > 1 ? 'perk_moves' : 'perk_move', { n: moves }));
  return out;
}

/* ---------- the jar ----------
   State, so it lives with the rest of the state. The store that charges
   for any of it is 17-billing, and it knows about these; they do not
   know about it. */
function jarState() {
  if (!SAVE.jar) SAVE.jar = { fill: 0, opened: 0 };
  return SAVE.jar;
}
/* called from the win card, once per cleared level */
function jarAdd(n) {
  const j = jarState();
  if (j.fill >= JAR.cap) return false;
  const before = j.fill;
  j.fill = Math.min(JAR.cap, j.fill + (n || JAR.perLevel));
  return j.fill > before;
}
function jarFull() { return jarState().fill >= JAR.cap; }

/* What the object is made of, recorded at the moment it is bought.

   The photograph is the only one that has to be: a tag reads the name
   off the pet every time it is drawn and a blanket reads the coat, so
   those two follow the animal as it changes. A photograph that quietly
   updated itself to the animal's current stage would not be a
   photograph — the whole point is that it is of the kitten, after the
   kitten has grown up. */
function keepsakeOf(id) {
  const p = activePet();
  if (id !== 'photo' || !p) return 1;
  return { breed: p.breed, coat: p.coat, eye: p.eye, hat: p.hat,
           collar: p.collar, stage: petStageIdx(p), name: p.name, bond: p.bond };
}
/* ---------- the season book ----------

   Stamps are earned in one function so that there is one place to look
   when the rate is wrong, and the season rolls over here rather than at
   boot: a save opened after a two-month gap has to land in the season it
   is actually in, not resume the one it left. Unclaimed tiers go with
   the old season, which is what a season is. */
/* The day this player's seasons are counted from: their first.

   A save older than the change has no `created` worth trusting to the
   day — it does, but a save restored from a backup can carry a date the
   phone has since disagreed with — so it is clamped to today. A start in
   the future would put the player in season -1 and hand them a book that
   never ends. */
function seasonStart() {
  const today = dayNumber();
  return Math.min(today, dayNumber(SAVE.created || Date.now()));
}
function passState() {
  if (!SAVE.pass) SAVE.pass = { season: -1, stamps: 0, paid: false, claimed: {} };
  const now = seasonNo(seasonStart());
  if (SAVE.pass.season !== now) {
    /* Whatever the old season still owed is paid before it goes.

       Claiming was a "Take" per tier, and a rollover threw away every
       tier that had not been tapped — the free column and, for somebody
       who had bought the book, the paid one, which is money handed over
       for rewards that were then deleted for not being collected in
       time. Reached is earned; it is granted now, not forfeited. */
    const old = SAVE.pass;
    if (old.season >= 0 && typeof PASS_TRACK !== 'undefined') {
      const tier = passTier(old.stamps);
      for (let i = 0; i < Math.min(tier, PASS_TRACK.length); i++) {
        if (!old.claimed['f' + i]) grantReward(PASS_TRACK[i].free);
        if (old.paid && !old.claimed['p' + i]) grantReward(PASS_TRACK[i].paid);
      }
    }
    SAVE.pass = { season: now, stamps: 0, paid: false, claimed: {} };
  }
  return SAVE.pass;
}
function passStamp(kind, n) {
  const p = passState();
  const worth = PASS.stamps[kind] || 0;
  if (!worth) return 0;
  const got = worth * (n || 1);
  p.stamps += got;
  return got;
}
/* Whether the book is worth what it costs, from where this player is
   standing today.

   The rule is the jar's rule: nothing in this game is offered for money
   when the thing next to it, for the same money, is better. The jar
   refuses to open until it holds more than a pack; the book refuses to
   be sold until the paid side would return more treats than the pack it
   sits beside. Everything else the book carries — the collars, the hats,
   the keepsake, the month of having something to come back to — is on
   top of a number that already stands on its own.

   Projected at the player's own pace rather than at the designer's,
   because the designer's pace is an average of people who are not this
   one. Before there is enough of a week to have a pace, the track's own
   design rate stands in: it is drawn to be finished in a season, and a
   player on their second day should be taken at the game's word rather
   than judged on two days of stamps. */
function passWorthBuying() {
  const p = passState();
  const left = seasonDaysLeft(seasonStart());
  const gone = SEASON_DAYS - left;
  const designed = PASS.tiers * PASS.per / SEASON_DAYS;
  const rate = gone >= 5 ? p.stamps / gone : designed;
  const projected = p.stamps + rate * left;
  /* the largest pack at or under the price of the book, which is the pack
     beside it. This took the largest pack of all, which was the same one
     while nothing cost more than the book; with a $19.99 size on sale no
     season would ever have been worth buying, and the book would never have
     been offered again. test/till.js caught it before it shipped. */
  const price = s => parseFloat(String(s).replace(/[^0-9.]/g, ""));
  const pack = TREAT_PACKS.filter(x => price(x.usd) <= price(PASS.usd))
    .reduce((m, x) => Math.max(m, x.treats), 0);
  return passBanked(projected) >= pack;
}

/* Whether a reward is there to be taken: the tier has been reached, it
   has not been taken already, and — for the paid column — the book has
   been bought. Buying it in the last week hands over every paid reward
   back to tier one, which is the only reason anybody buys one late. */
function passClaimable(i, paid) {
  const p = passState();
  if (i >= PASS_TRACK.length || passTier(p.stamps) <= i) return false;
  if (paid && !p.paid) return false;
  return !p.claimed[(paid ? 'p' : 'f') + i];
}
function passClaim(i, paid) {
  if (!passClaimable(i, paid)) return null;
  const p = passState();
  const r = PASS_TRACK[i][paid ? 'paid' : 'free'];
  p.claimed[(paid ? 'p' : 'f') + i] = 1;
  grantReward(r);
  persist(true);
  return r;
}
/* One reward, whatever kind it is. A cosmetic somebody already owns is
   paid as treats instead: a track that hands a player their own hat back
   is worse than one that hands them nothing, because it looks like the
   game lost count. */
function grantReward(r) {
  if (!r) return;
  if (r.coins) SAVE.coins += r.coins;
  if (r.treats) SAVE.treats += r.treats;
  if (r.food) SAVE.food[r.food] = (SAVE.food[r.food] || 0) + 1;
  if (r.boost) SAVE.boosters[r.boost] = (SAVE.boosters[r.boost] || 0) + 1;
  if (r.hat) { if (SAVE.hats[r.hat]) SAVE.treats += 4; else SAVE.hats[r.hat] = 1; }
  if (r.collar) { if (SAVE.collars[r.collar]) SAVE.treats += 4; else SAVE.collars[r.collar] = 1; }
  if (r.keepsake) {
    if (SAVE.keepsakes[r.keepsake]) SAVE.treats += 20;
    else SAVE.keepsakes[r.keepsake] = keepsakeOf(r.keepsake);
  }
  if (r.theme) { if (SAVE.roomThemes[r.theme]) SAVE.treats += 4; else SAVE.roomThemes[r.theme] = 1; }
  if (r.infinite) grantInfinite(r.infinite);
}

/* ---------- granting ----------

   Kept apart from BILLING.buy so there is one function that adds treats
   to a save and it is called from one place, after a receipt.

   The season book used to be the exception: it was granted inline in the
   sheet that sold it, three lines that set a flag. Being the exception
   is how it came to be the one purchase in the game that paid out on a
   cancelled sheet — the store's `buy` returns an object and the sheet
   tested it for truthiness, so `{ ok: false, why: 'cancelled' }` read as
   a sale. The treat store next to it had always tested `r.ok` and was
   never wrong. That is the argument for one door rather than two, and
   the book comes through this one now. */
function grantPurchase(kind, id, txId) {
  /* one transaction, one grant — see `granted` in freshSave */
  if (txId && SAVE.granted && SAVE.granted[txId]) return 0;
  const mark = () => { if (txId) (SAVE.granted || (SAVE.granted = {}))[txId] = 1; };
  if (kind === 'pack') {
    const p = TREAT_PACKS.find(x => x.id === id);
    if (!p) return 0;
    SAVE.treats += p.treats;
    if (p.infinite) grantInfinite(p.infinite);
    mark();
    persist(true);
    return p.treats;
  }
  if (kind === 'jar') {
    const j = jarState();
    /* The jar is only sold full, so a jar paid for is a full jar. Claimed
       on a save that no longer holds it — a reinstall, "start over", a
       purchase replayed after the jar was emptied some other way — it
       paid j.fill, which was nothing, and was still marked granted and
       handed back to the store: charged for an empty jar. */
    const got = Math.max(j.fill || 0, JAR.cap);
    SAVE.treats += got;
    j.fill = 0;
    j.opened = (j.opened || 0) + 1;
    mark();
    persist(true);
    return got;
  }
  if (kind === 'pass') {
    const p = passState();
    /* Already theirs. A second book in one season cannot be given, but
       it was paid for, and a paid sale that grants nothing gets closed
       by nobody and refunded by nobody. It is worth a paper bag of
       treats, which is what the same money buys in the shop. */
    if (p.paid) {
      if (!txId) return 0;
      const bag = TREAT_PACKS.find(x => x.id === 'bag');
      SAVE.treats += bag ? bag.treats : 110;
      mark();
      persist(true);
      return 1;
    }
    p.paid = true;
    mark();
    persist(true);
    return 1;
  }
  if (kind === 'starter') {
    /* "Once" is the treat sheet's rule, not this function's. A purchase
       that reached here was paid for and gets what it paid for, even in
       the case nobody can reach — and a second report of the same sale
       is the ledger's to refuse, above, not this branch's. */
    SAVE.treats += STARTER.treats;
    Object.keys(STARTER.boosters).forEach(k => {
      SAVE.boosters[k] = (SAVE.boosters[k] || 0) + STARTER.boosters[k];
    });
    SAVE.starter = { bought: true };
    if (STARTER.infinite) grantInfinite(STARTER.infinite);
    mark();
    persist(true);
    return STARTER.treats;
  }

  return 0;
}

/* ---------- a purchase that was paid for and never arrived ----------

   The app can be killed between the store saying yes and the save being
   written — a low-memory kill, a battery that ran out, a player who
   swiped the app away while the sheet was closing. The money is gone and
   the treats never came, and the player has no way to tell that story to
   anybody.

   The store still knows. Consumables sit in its queue until the app
   claims them, so the fix is to ask on every launch and grant whatever
   is outstanding. Nothing here can double-pay: every claim carries its
   transaction id, a granted id goes into the save in the same write as
   the treats, and the book checks `paid` before it sets it. The store
   is told a purchase is closed only after that write.

   This is also the whole of what the "restore a purchase" button does,
   which is why the button and the boot call the same function. */
function claimOutstanding(skus, receipts) {
  let n = 0;
  /* With transactions, each is claimed by its id, which is what makes a
     second report of the same purchase worth nothing. The bare list is
     what a store with no ids would hand back, and what the tests pass. */
  const claims = (receipts && receipts.length)
    ? receipts.reduce((out, tx) => out.concat(((tx && tx.products) || [])
        .map(p => ({ sku: p && p.id, tx: tx.transactionId }))), [])
    : (skus || []).map(sku => ({ sku: sku, tx: null }));
  claims.forEach(({ sku, tx }) => {
    const pack = TREAT_PACKS.find(p => p.sku === sku);
    if (pack) { n += grantPurchase('pack', pack.id, tx) ? 1 : 0; return; }
    if (sku === JAR.sku) { n += grantPurchase('jar', 'jar', tx) ? 1 : 0; return; }
    if (sku === STARTER.sku) { n += grantPurchase('starter', 'starter', tx) ? 1 : 0; return; }
    if (sku === PASS.sku) { n += grantPurchase('pass', 'pass', tx) ? 1 : 0; }
  });
  return n;
}

/* ---------- the daily walk ---------- */
function dailyState() {
  const today = dayNumber();
  if (SAVE.daily.day !== today) {
    /* a new day: yesterday's result is kept only as a streak */
    const wasYesterday = SAVE.daily.day === today - 1 && SAVE.daily.done;
    SAVE.daily = { day: today, done: false, best: 0, streak: wasYesterday ? SAVE.daily.streak : 0 };
    persist();
  }
  return SAVE.daily;
}
function dailyDone(score) {
  const d = dailyState();
  d.best = Math.max(d.best || 0, score);
  if (!d.done) {
    d.done = true;
    d.streak = (d.streak || 0) + 1;
    /* The walk paid 120 coins and 2 treats a day, forever, for four
       minutes of play. Over a month that alone is 3,600 coins and 60
       treats — most of a treat balance that nothing was asking for.
       It is still the best-paid four minutes in the game; it is no
       longer a salary. */
    const coins = tunePay('coin', ECON.dailyWalkCoins), treats = tunePay('treat', ECON.dailyWalkTreats);
    SAVE.coins += coins;
    SAVE.treats += treats;
    persist(true);
    return { coins, treats, first: true };
  }
  persist(true);
  return { first: false };
}

/* ---------- daily gift ---------- */
/* Days between the last basket and today, counted the way the walk
   counts them — dayNumber(), a local calendar date as an integer — and
   not by taking twenty-four hours off the clock. The night the clocks go
   forward is twenty-three hours long, and between midnight and one the
   old arithmetic put "yesterday" two dates back and reset a six-day
   streak to one. Reproduced with TZ=America/New_York. */
function giftDays() { return SAVE.lastGift ? dayNumber() - dayNumber(SAVE.lastGift) : 99; }
function giftReady() { return giftDays() >= 1; }
/* One missed day is forgiven. The streak holds across a gap of two
   calendar days — it simply does not climb for the day that was missed
   — and starts again after three. A week's streak was being lost to a
   single busy day, which is the one thing a streak must not do to the
   person who has kept it for six. */
function giftKeeps() { const d = giftDays(); return d >= 1 && d <= 2; }
/* The ladder, in one place. It used to live inside claimGift, which
   meant the sheet could only report what today held — and the day-7
   basket, five treats and a booster, was a week's worth of reason that
   nothing anywhere mentioned. The interface reads this table now, so
   what is promised and what is paid cannot drift apart. */
function giftFor(day) {
  /* 25 + 12 a day, from 40 + 18: the ladder cut by the same third as
     every other coin source on 30 Sep 2026 (ECON, 10-data.js) */
  const r = { coins: 25 + day * 12, treats: ECON.giftTreats[day] || 0, food: null, booster: null };
  if (day === 2 || day === 5) r.food = 'tuna';
  if (day === 4) r.food = 'stew';
  if (day === 3) r.booster = 'hammer';
  if (day === 6) r.booster = 'shuffle';
  if (day === 7) r.booster = 'moves';
  return r;
}
/* which rung the basket on the step is standing on, without taking it */
function giftDay() {
  return (((giftKeeps() ? SAVE.streak + 1 : 1) - 1) % 7) + 1;
}
/* and which one tomorrow's would be, which is the number a player who
   has already opened today's needs in order to come back */
function giftDayNext() { return (SAVE.streak % 7) + 1; }
function claimGift() {
  const day = giftDay();
  SAVE.streak = giftKeeps() ? SAVE.streak + 1 : 1;
  SAVE.lastGift = now();
  const reward = giftFor(day);
  SAVE.coins += reward.coins;
  SAVE.treats += reward.treats;
  if (reward.food) SAVE.food[reward.food] = (SAVE.food[reward.food] || 0) + 1;
  if (reward.booster) SAVE.boosters[reward.booster] = (SAVE.boosters[reward.booster] || 0) + 1;
  persist(true);
  return { reward, day };
}

/* Who has been brought home (see STRAY_TALES, 10-data.js). Read from
   the gates themselves rather than kept as a list: a gate cleared is an
   animal home, on this save and on one made before there were any. Kept
   here with the save it reads, beneath both the room that draws them
   and the family page that lists them. */
function strayHome(k) { return SAVE.stars[(k + 1) * BLOCK] > 0; }
function straysHome() {
  const out = [];
  const last = Math.floor(Math.max(0, SAVE.reached - 1) / BLOCK);
  for (let k = 0; k <= last; k++) if (strayHome(k)) out.push(k);
  return out;
}
