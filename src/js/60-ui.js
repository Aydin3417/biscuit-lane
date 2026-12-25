/* ============================================================
   60 — screens, shop, family, modals, onboarding
   ============================================================ */
let SCREEN = 'home';
const TABS = [
  { id: 'home', icon: 'home', key: 'tab_home' },
  { id: 'map', icon: 'play', key: 'tab_play' },
  { id: 'shop', icon: 'shop', key: 'tab_shop' },
  { id: 'family', icon: 'paw', key: 'tab_family' }
];

function buildTabs() {
  const bar = $('#tabbar');
  bar.innerHTML = '';
  TABS.forEach(t => {
    const b = document.createElement('button');
    b.className = 'tab';
    b.dataset.id = t.id;
    b.innerHTML = IC[t.icon] + '<span>' + T(t.key) + '</span>';
    b.addEventListener('click', () => { audioResume(); SFX.tap(); setScreen(t.id); });
    bar.appendChild(b);
  });
  syncTabs();
}
function syncTabs() {
  $$('#tabbar .tab').forEach(b => b.classList.toggle('on', b.dataset.id === SCREEN));
  const home = $('#tabbar .tab[data-id="home"]');
  if (home) {
    const old = $('.badge', home);
    if (old) old.remove();
    if (giftReady()) {
      const s = document.createElement('span');
      s.className = 'badge';
      s.textContent = '1';
      home.appendChild(s);
    }
  }
}
function setScreen(name) {
  if (name === SCREEN) return;
  /* a breath of air between rooms; into the board is a rise, out of
     it is a fall, so the ear knows which way you went */
  if (SCREEN) SFX.swish(name === 'game');
  SCREEN = name;
  EV.emit('screen', name);
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 'scr-' + name));
  /* nap time is a board of its own, played the way a level is: no top
     bar, no tabs, the whole height for the cushions */
  const inGame = name === 'game' || name === 'nap';
  $('#topbar').style.display = inGame ? 'none' : '';
  $('#tabbar').style.display = inGame ? 'none' : '';
  if (name === 'home') { renderHome(); roomLayout(); roomStart(); } else roomStop();
  if (name === 'game') {
    layoutBoard(); gameLoopStart();
    /* so the arrow keys reach the board straight away */
    setTimeout(() => { const b = $('#board'); if (b) b.focus({ preventScroll: true }); }, 60);
  } else gameLoopStop();
  if (name === 'map') { mapLayout(); scrollMapToCurrent(true); }
  /* the nap screen lays itself out when its puzzle arrives (openNap in
     62-nap-ui.js): there is no board to measure at this point */
  if (name === 'shop') renderShop();
  if (name === 'family') renderFamily();
  syncTabs();
  syncPurse();
}

/* ---------------- top bar ---------------- */
/* fmtTime counts minutes and seconds, which is right for one heart and
   wrong for three hours of them: "180:00" reads as a score */
function fmtClock(ms) {
  if (ms < 60 * MIN) return fmtTime(ms);
  const s = Math.ceil(ms / 1000);
  return Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
/* "1 h", "30 min" — how long a stretch of unlimited hearts is */
function durText(min) {
  return min >= 60 && min % 60 === 0 ? T('dur_h', { n: min / 60 }) : T('dur_m', { n: min });
}
function syncPurse() {
  heartTick();
  const h = $('#chipHearts');
  const inT = heartsIn();
  if (heartsInfinite()) {
    h.innerHTML = IC.heart + '<span class="num">∞</span><span class="sub num">' + fmtClock(infiniteLeft()) + '</span>';
    h.title = T('inf_chip');
    heartClockStart();
  } else {
    h.innerHTML = IC.heart + '<span class="num">' + SAVE.hearts + '</span>' +
      (SAVE.hearts >= HEART_MAX ? '' : '<span class="sub num">' + fmtTime(inT) + '</span>');
    h.title = '';
  }
  /* the + says what the chip does when tapped: both open a way to get more */
  const plus = '<span class="plus" aria-hidden="true">+</span>';
  $('#chipCoins').innerHTML = IC.coin + '<span class="num">' + fmtPurse(SAVE.coins) + '</span>' + plus;
  $('#chipTreats').innerHTML = IC.treat + '<span class="num">' + fmtPurse(SAVE.treats) + '</span>' + plus;
  syncWallets();
}

/* WHAT YOU HAVE, WHERE YOU ARE ASKED TO PAY (1.6).

   The purse lives in the top bar, and the top bar is hidden in a level.
   So the one card in the game that asks for coins or treats while the
   player is deciding — five more moves on a lost level, 500 coins or 9
   treats — asked without showing either number, and the coin purse and
   the treat store opened over it did the same. The owner, 26 Nov 2026:
   "how many treats and coins I have, we can't see". Every card that
   names a price now carries the wallet, every copy is redrawn by
   syncPurse, and a price button the wallet cannot cover says so by
   dimming its price (data-cost-coins / data-cost-treats). */
function walletInner() {
  return `<span class="wl">${T('wallet_have')}</span>
    <span class="w coin">${IC.coin}<b class="num">${fmt(SAVE.coins)}</b></span>
    <span class="w treat">${IC.treat}<b class="num">${fmt(SAVE.treats)}</b></span>`;
}
function walletHtml() { return `<div class="wallet">${walletInner()}</div>`; }
function syncWallets() {
  $$('.wallet').forEach(w => { w.innerHTML = walletInner(); });
  $$('[data-cost-coins]').forEach(b => b.classList.toggle('short', SAVE.coins < +b.dataset.costCoins));
  $$('[data-cost-treats]').forEach(b => b.classList.toggle('short', SAVE.treats < +b.dataset.costTreats));
}

/* What the interface answers to.

   These four used to be calls made from underneath: the board called
   showWin(), the save called syncPurse(), the lane called
   openLevelIntro(). Every one of them was a lower layer deciding what
   the screen should do. They are subscriptions now, and the direction
   of the arrow is the whole point — nothing below this file names
   anything in it. */
EV.on('purse', syncPurse);
EV.on('goal', commitWin);
EV.on('won', showWin);
EV.on('lost', showLose);
EV.on('lane', openLevelIntro);


/* ---------------- the season book ---------------- */

/* One reward as a chip. Everything on the track is one of six things, so
   this is a switch rather than a system; a seventh kind would be a sign
   the track had grown a mechanic rather than a reward. */
function passChip(r) {
  if (!r) return '';
  if (r.coins) return `<span class="reward" style="color:var(--accent-strong)">${IC.coin}+${r.coins}</span>`;
  if (r.treats) return `<span class="reward" style="color:var(--plum)">${IC.treat}+${r.treats}</span>`;
  if (r.infinite) return `<span class="reward" style="color:var(--rose)">${IC.heart}∞ ${durText(r.infinite)}</span>`;
  const named = r.food ? FOODS.find(x => x.id === r.food)
    : r.boost ? BOOSTERS.find(x => x.id === r.boost)
      : r.hat ? HATS.find(x => x.id === r.hat)
        : r.collar ? COLLARS.find(x => x.id === r.collar)
          : r.keepsake ? KEEPSAKES.find(x => x.id === r.keepsake)
            : r.theme ? ROOM_THEMES.find(x => x.id === r.theme) : null;
  return `<span class="reward">${goodName(named || {})}</span>`;
}

/* How many rewards are sitting there unclaimed, which is the only number
   the home card needs and the reason it is worth a badge. */
function passWaiting() {
  let n = 0;
  for (let i = 0; i < PASS_TRACK.length; i++) {
    if (passClaimable(i, false)) n++;
    if (passClaimable(i, true)) n++;
  }
  return n;
}

function passSheet() {
  const draw = () => {
    const p = passState();
    const tier = passTier(p.stamps);
    const into = p.stamps - tier * PASS.per;
    return `
    <span style="color:var(--accent-strong);width:48px;height:48px;align-self:center">${IC.star}</span>
    <h2>${T('pass_t')}</h2>
    <p style="color:var(--text-dim)">${T('pass_sub', { n: tier, c: PASS.tiers, d: seasonDaysLeft(seasonStart()) })}</p>
    <div class="goalItem" style="align-items:center">
      <span class="t"><b>${T('pass_stamps', { n: p.stamps, c: PASS.tiers * PASS.per })}</b>
        <span style="display:block;height:6px;border-radius:3px;background:var(--surface-3);overflow:hidden;margin-top:6px">
          <span style="display:block;height:100%;width:${Math.round(Math.min(1, tier >= PASS.tiers ? 1 : into / PASS.per) * 100)}%;background:var(--accent)"></span>
        </span></span>
    </div>
    ${p.paid ? `<p style="color:var(--sage-ink,var(--text-dim))">${T('pass_have')}</p>`
      /* NO PRICED BUTTON WITHOUT A STORE BEHIND IT.

         The treat sheet has refused to do this from the beginning, and
         says why in its own comment: three priced rows that all answer
         "the shop is shut" is worse than no rows, because the player
         taps one, is told no, and stops trusting the next thing the game
         offers. The book was added later and did not get the rule. It
         drew a live-looking "Get the book · $4.99" in a build with no
         till, and tapping it did nothing at all — worse than being told
         no, because storeShut() opens a modal, a modal opened over a
         sheet waits in a queue, and the queue is invisible. Found on a
         phone by pressing the only button on the screen.

         Same shape as the too-late case below it: the track is still
         drawn, because a season is worth seeing whether or not it can be
         bought, and the free column pays out either way. */
      : !BILLING.ready() ? `<p style="color:var(--text-faint);font-size:var(--t-micro);line-height:1.5">${T('pass_noshop')}</p>`
      /* No button when the book could not return what the pack beside it
         costs. */
      : !passWorthBuying() ? `<p style="color:var(--text-faint);font-size:var(--t-micro);line-height:1.5">${T('pass_late')}</p>`
      : `<button class="btn primary wide" id="pBuy">${T('pass_buy')} · ${BILLING.price(PASS.sku, PASS.usd)}</button>`}
    <div class="passTrack">
      <div class="passHead"><span></span><span>${T('pass_free')}</span><span>${T('pass_paid')}</span></div>
      ${PASS_TRACK.map((row, i) => {
        const reached = tier > i;
        const cell = (paid) => {
          const can = passClaimable(i, paid);
          const took = p.claimed[(paid ? 'p' : 'f') + i];
          /* The book's column has to look shut until it is bought.
             Drawn the same as the free one it reads as a reward being
             withheld for no stated reason, which is the one way a track
             like this feels like a swindle rather than an offer. */
          const shut = paid && !p.paid;
          return `<span class="pc ${took ? 'took' : can ? 'can' : shut ? 'shut' : ''}">
            ${passChip(row[paid ? 'paid' : 'free'])}
            ${can ? `<button class="btn sm" data-take="${i}" data-paid="${paid ? 1 : 0}">${T('pass_take')}</button>` : ''}
          </span>`;
        };
        return `<div class="passRow ${reached ? 'on' : ''}">
          <span class="pn">${i + 1}</span>${cell(false)}${cell(true)}
        </div>`;
      }).join('')}
    </div>
    <p style="font-size:var(--t-micro);color:var(--text-faint);line-height:1.5">${T('pass_why')}</p>
    <button class="btn ghost wide" id="pOk">${T('close')}</button>`;
  };

  const m = modal(draw());
  const wire = () => {
    $$('[data-take]', m.el).forEach(b => b.addEventListener('click', () => {
      const got = passClaim(+b.dataset.take, b.dataset.paid === '1');
      if (!got) return;
      if (got.infinite) toast(T('inf_granted', { t: durText(got.infinite) }), 'heart');
      SFX.coin(); buzz(10); syncPurse();
      m.el.innerHTML = draw(); wire();
    }));
    const buy = $('#pBuy', m.el);
    if (buy) buy.addEventListener('click', async () => {
      /* Same rule as everything else that costs money: if there is no
         store behind this build, say so plainly rather than leaving a
         button that does nothing. */
      if (!BILLING.ready()) { storeShut(); return; }
      buy.disabled = true;
      track('buy_try', { sku: PASS.sku });
      /* `buy` resolves to an object whichever way it went, so the test
         has to be on `r.ok` and not on `r`. It was on `r`, and every
         refusal the store can produce — a cancelled sheet most of all —
         is an object, so this button handed over a four-pound season
         book to anybody who opened the payment sheet and changed their
         mind. Granting goes through grantPurchase now, which is the one
         function that writes a purchase into a save. */
      const r = await BILLING.buy(PASS.sku);
      if (!r.ok) {
        buy.disabled = false;
        track('buy_fail', { why: r.why || 'unknown' });
        if (r.why === 'nostore') { storeShut(); return; }
        if (r.why === 'pending') { toast(T('store_pending'), 'treat'); return; }
        if (r.why !== 'cancelled') { SFX.bad(); toast(T('store_failed'), 'treat'); }
        return;
      }
      track('buy_ok', { sku: PASS.sku });
      /* Written into the save first, handed back to the store second.

         The order is the whole point. A purchase the store has closed and
         the save never recorded is money taken for nothing, and it can
         never be claimed afterwards, because a consumed purchase is in
         nobody's queue. The other way round, a kill between the two
         leaves it open, the next launch finds it, and the transaction id
         stops it paying twice. */
      grantPurchase('pass', 'pass', r.receipt && r.receipt.transactionId);
      BILLING.settle(r.receipt);
      SFX.win();
      toast(T('pass_bought'), 'check');
      m.el.innerHTML = draw(); wire();
    });
    $('#pOk', m.el).addEventListener('click', m.close);
  };
  wire();
}

/* ---------------- home ---------------- */
function heroGift() {
  return `
    <button class="card todayTile giftCard" id="giftCard">
      <span class="gi">${IC.gift}</span>
      <span class="gt">
        <b>${T('home_visit_ready')}</b>
        <small>${T('daily_today', { what: giftSummary(giftFor(giftDay())) })}${SAVE.streak ? ' · ' + T('home_streak', { n: SAVE.streak }) : ''}</small>
      </span>
      <span class="btn sm">${T('home_collect')}</span>
    </button>`;
}
function renderHome() {
  const pet = activePet();
  const pad = $('#homePad');
  if (!pet) { pad.innerHTML = ''; return; }
  $('#petName').textContent = pet.name;
  $('#petMeta').textContent = breedName(pet.breed) + ' · ' + T('ui_bond') + ' ' + pet.bond;
  $('#petStage').textContent = stageName(pet);

  const perks = perksFor(pet);
  /* Each care button carries the bar it fills.

     The care card was four labelled bars and, under them, four buttons
     in the same four colours — the same four facts said twice, and the
     tallest thing on the screen the app opens on. Every button answers
     exactly one bar (feed, fullness; play, joy; wash, clean; sleep,
     energy), so the bar now sits in its button and the card is one row.
     The number is still there for a screen reader, and on the family
     screen for anybody who wants it. */
  const meter = val => `<i class="meter" aria-hidden="true"><i style="width:${clamp(val, 0, 100)}%"></i></i>`;
  const said = (key, val) => `aria-label="${T(key)} ${Math.round(val)}"`;

  const foodCount = FOODS.reduce((a, f) => a + (SAVE.food[f.id] || 0), 0);
  const bondPct = (pet.bondXp / bondNeed(pet.bond)) * 100;

  /* The screen the app opens on opens the game. Everything the card
     says is what the level card would say a tap later, so pressing it
     is never a surprise. */
  const nextN = SAVE.reached;
  const nextDef = levelDef(nextN);
  const nextBest = SAVE.scores[nextN] || 0;
  const heroCard = `
    <button class="card hero playHero" id="goPlay">
      <span class="ph-l">
        <span class="eyebrow">${T('home_next')}</span>
        <b>${T('lvl_intro', { n: nextN })}</b>
        <small>${nextDef.goals.map(g => goalLine({ kind: g[0], arg: g[1], need: g[2] })).join(' · ')}</small>
        ${nextBest ? `<span class="pill info ph-best">${IC.star}${T('map_best', { n: fmt(nextBest) })}</span>` : ''}
        ${SAVE.winRun > 0 && !SAVE.stars[nextN] ? `<span class="pill warn ph-best">${IC.flame}${T('run_on', { n: SAVE.winRun })}</span>` : ''}
        ${(() => { const k = nextChest(nextN) - nextN; return `<span class="pill info ph-best">${IC.gift}${k === 0 ? T('chest_here') : T(k === 1 ? 'chest_in1' : 'chest_in', { n: k })}</span>`; })()}
        ${(() => { const s = strayAt(nextN); return strayHome(s.k) ? '' : `<span class="ph-stray"><canvas data-face="${s.breed}" data-coat="${s.coat}" width="30" height="30"></canvas><span>${locText(s.tale.where)}</span></span>`; })()}
      </span>
    </button>`;

  /* The thing the player came to do goes first, and the two smaller
     errands sit side by side under it rather than continuing the column.
     Four full-width cards stacked in a row is the shape of a settings
     screen; it gives the eye no idea which one matters. */
  /* The two errands wait until the player has a few levels behind
     them. A brand-new player was offered "Clean 58 muddy tiles" as a
     daily walk before level four had shown them what mud is, and a
     season book at tier nought with a button that had nothing to take.
     Ten ideas on the first screen is how a first minute ends; the lane
     is the first screen's whole job. */
  const settled = SAVE.reached >= 5;
  /* Nap time from the third level: by then the lane has shown what the
     game is, and a player who has met their pet once wants to see it
     again somewhere the hearts do not reach. */
  const napOn = SAVE.reached >= tuneNapFrom() || (SAVE.nap && SAVE.nap.solved > 0);
  /* TODAY, IN ONE STRIP. The errands of the day — the basket, the nap,
     the walk, the season book — were a full-width card and then a grid
     of tiles under it, and with the care panel, the streak and the bond
     card below them the screen the game opens on was nine panels tall
     (photographed 31 Oct 2026). They are one row now, swiped sideways,
     under a heading that says what they have in common: the thing you
     came to do stays the first thing on the screen, and the rest of the
     day is one glance under it rather than a scroll. */
  /* a line from the server, when the build is older than it should be:
     TUNE.notice() is empty for everyone else */
  const notice = typeof TUNE !== 'undefined' ? TUNE.notice() : '';
  pad.innerHTML = `
    ${notice ? `<div class="card quiet pad16 tuneNotice">${IC.info}<span>${notice}</span></div>` : ''}
    ${projectCardHtml()}
    ${heroCard}
    <div class="todaySec">
    <div class="sectitle"><h3>${T('home_today')}</h3></div>
    <div class="todayStrip">
    ${settled && evOpen() ? eventCardsHtml() : ''}
    ${giftReady() ? heroGift() : ''}
    ${napOn ? napHomeCard() : ''}
    ${!settled ? '' : (() => {
      const d = dailyState();
      const def = dailyLevel(SAVE.reached);
      return `
      <button class="card todayTile dailyCard" id="dailyCard">
        <span class="di">${IC.paw}</span>
        <span class="dt">
          <b>${T('daily_walk')}</b>
          <small>${d.done
        ? T('daily_walk_done') + (d.best ? ' · ' + T('daily_walk_best', { n: fmt(d.best) }) : '')
        : def.goals.map(g => goalLine({ kind: g[0], arg: g[1], need: g[2] })).join(' · ')}</small>
          ${d.streak > 1 ? `<span class="pill warn" style="margin-top:5px">${IC.flame}${T('daily_walk_streak', { n: d.streak })}</span>` : ''}
        </span>
        <span class="btn sm">${d.done ? T('daily_walk_again') : T('daily_walk_go')}</span>
      </button>`;
    })()}
    ${!settled ? '' : (() => {
      const p = passState();
      const tier = passTier(p.stamps);
      const waiting = passWaiting();
      return `
      <button class="card todayTile passCard" id="passCard">
        <span class="di" style="color:var(--accent-strong)">${IC.star}</span>
        <span class="dt">
          <b>${T('pass_t')}</b>
          <small>${T('pass_sub', { n: tier, c: PASS.tiers, d: seasonDaysLeft(seasonStart()) })}</small>
          ${waiting ? `<span class="pill warn" style="margin-top:5px">${T('pass_ready', { n: waiting })}</span>` : ''}
        </span>
        <span class="btn sm">${waiting ? T('pass_take') : T('pass_open')}</span>
      </button>`;
    })()}
    </div>
    </div>

    <div class="card pad16" style="display:flex;flex-direction:column;gap:13px">
      <div class="sectitle"><h3>${T('home_care')}</h3><span class="hint">${moodLine(pet)}</span></div>
      <div class="careRow">
        <button class="care ${pet.food < 55 ? 'hot' : ''} ${foodCount ? '' : 'dim'}" id="careFeed" style="--tint:var(--accent)" ${said('st_food', pet.food)}>
          ${IC.bowl}<span>${T('care_feed')}</span>${meter(pet.food)}<span class="cost">${foodCount}</span></button>
        <button class="care ${pet.joy < 55 ? 'hot' : ''} ${pet.asleep ? 'dim' : ''}" id="carePlay" style="--tint:var(--rose)" ${said('st_joy', pet.joy)}>
          ${IC.ball}<span>${T('care_play')}</span>${meter(pet.joy)}<span class="cost">−${pet.energy < 25 ? 3 : 8} ${T('st_energy').toLowerCase()}</span></button>
        <button class="care ${pet.clean < 55 ? 'hot' : ''} ${pet.asleep ? 'dim' : ''}" id="careWash" style="--tint:var(--sky)" ${said('st_clean', pet.clean)}>
          ${IC.bath}<span>${T('care_wash')}</span>${meter(pet.clean)}<span class="cost">&nbsp;</span></button>
        <button class="care ${(pet.energy < 30 && !pet.asleep) || (pet.asleep && pet.energy >= 95) ? 'hot' : ''}" id="careSleep" style="--tint:var(--sage)" ${said('st_energy', pet.energy)}>
          ${pet.asleep ? IC.sun : IC.moon}<span>${pet.asleep ? T('care_wake') : T('care_sleep')}</span>${meter(pet.energy)}<span class="cost">&nbsp;</span></button>
      </div>
      ${SAVE.reached < 6 ? `<div style="font-size:var(--t-micro);color:var(--text-faint);text-align:center">${T('home_care_hint')}</div>` : ''}
    </div>

    ${giftReady() ? '' : `
    <div class="card quiet pad16 giftWait" id="giftWait">
      <span class="gi">${IC.flame}</span>
      <span class="gt">
        <b>${T('home_streak', { n: SAVE.streak })}</b>
        <small>${T('daily_tomorrow', { what: giftSummary(giftFor(giftDayNext())) })}</small>
      </span>
      ${giftLadder(giftDayNext())}
    </div>`}

    <div class="card quiet pad16" style="display:flex;flex-direction:column;gap:10px">
      <div class="sectitle"><h3>${T('home_bond', { name: pet.name })}</h3>
        <span class="hint">${T('home_bond_hint', { lv: pet.bond, have: fmtXp(pet.bondXp), need: bondNeed(pet.bond) })}</span></div>
      <div class="bar"><i style="width:${bondPct}%;background:linear-gradient(90deg,var(--rose),var(--accent))"></i></div>
      ${/* Who they are, once they are somebody. The paragraph saying a
           trait has not settled yet was the longest thing on the screen
           the app opens on, for every new player, and the pet's own card
           on the family page says it in full. */ ''}
      ${pet.trait ? `<div style="font-size:var(--t-small)"><b style="font-family:Grandstander,sans-serif">${traitName(pet.trait)}.</b>
         <span style="color:var(--text-dim)">${traitDesc(pet.trait)}</span></div>` : ''}
      <div class="eyebrow" style="margin-top:2px">${T('home_perk')}</div>
      ${perks.length
      ? '<div style="display:flex;gap:6px;flex-wrap:wrap">' + perks.map(p => `<span class="pill ok">${IC.check}${perkLabel(p)}</span>`).join('') + '</div>'
      : `<div style="font-size:var(--t-small);color:var(--text-faint)">${T('home_perk_none', { name: pet.name })}</div>`}
    </div>

  `;

  bindProjectCard(pad);
  /* the face of whoever is lost on this stretch, on the card that says so */
  const ps = $('.ph-stray', pad);
  if (ps) paintArtCanvases(ps);
  if (napOn) napHomeBind(pad);
  const gc = $('#giftCard'); if (gc) gc.addEventListener('click', openDailyGift);
  const dc = $('#dailyCard'); if (dc) dc.addEventListener('click', startDailyWalk);
  const pc = $('#passCard'); if (pc) pc.addEventListener('click', passSheet);
  $$('[data-event]', pad).forEach(c => c.addEventListener('click', () => { SFX.tap(); eventsSheet(); }));
  $$('.eventCard', pad).forEach(c => paintArtCanvases(c));
  $('#careFeed').addEventListener('click', openFeed);
  $('#carePlay').addEventListener('click', carePlay);
  $('#careWash').addEventListener('click', careWash);
  $('#careSleep').addEventListener('click', careSleep);
  const go = () => {
    /* the same route "Carry on" takes at the end of a level: the lane
       underneath, then the card for where you are */
    /* walked past the first job: counted, and not asked again */
    if (HOME_COACH === 'task') { SAVE.seen.home = 2; persist(); track('meet_home_skip', {}); }
    if (HOME_COACH !== 'feed') HOME_COACH = null;
    SFX.tap();
    setScreen('map');
    mapLayout();
    scrollMapToCurrent(true);
    setTimeout(() => openLevelIntro(SAVE.reached), 240);
  };
  $('#goPlay').addEventListener('click', go);
  /* The thing the screen is for, always in reach: a strip of its own
     between the cards and the tab bar, the way the games this one sits
     beside keep their Play. It was a sticky bar inside the scrolling
     cards, and on a 375-point phone it sat on top of them — the room,
     the house jobs and the key pressed into each other, with a card's
     edge showing round the button. Outside the scroller nothing can
     pass behind it. */
  const foot = $('#homeFoot');
  foot.innerHTML = `<button class="btn primary big wide" id="playBar">${IC.play}${T('lvl_intro', { n: nextN })}${tierOf(nextN) ? ` <span class="tierChip ${tierOf(nextN)}">${IC.flame}${T(tierOf(nextN) === 'super' ? 'g_gate' : 'g_hard')}</span>` : ''}${nextN > 0 && nextN !== DAILY_LEVEL && perilAt(nextN) ? ` <span class="tierChip rescue">${IC.heart}${T('rescue_chip')}</span>` : ''}</button>`;
  $('#playBar', foot).addEventListener('click', go);
  homeCoach(pad, pet, foodCount);
}
/* THE HOUSE AND THE ANIMAL, MET ONCE EACH.

   "Carry on" takes a new player from level 1 to level 7 without the
   home screen ever coming up, and the one line that mentions it is
   "+1 ★ for the house" on a card they are about to dismiss. Played as a
   clean install on 22 Dec 2026, it was possible to be eight levels in
   and never have seen the room, the jobs the stars pay for, or the four
   needs that decide the next level's bonus — which is everything this
   game has that the one beside it on the shelf has not.

   So two moments, each once, neither a card and neither a wall:

     the room   after the second level is won, "Carry on" goes home
                instead of to level 3, with the first job's button
                ringed and a line over it. One tap lays the rug, the
                animal says so, and the ring moves to the big button
                that was always there — which is also the way past, for
                a player who would rather play.
     the bowl   the first time home is opened with the animal hungry
                enough to have lost its two moves (food under 70), the
                Feed button is ringed with the reason beside it. Not at
                a fixed level: a new animal is full for hours, and
                teaching "feed me for a bonus" to somebody whose animal
                already has the bonus teaches nothing.

   HOME_COACH is where the ring is. It lives in memory only; the save
   keeps `seen.home` and `seen.care`, so a relaunch never repeats one. */
let HOME_COACH = null;
function meetHomeDue(n) {
  if (SAVE.seen.home || n === DAILY_LEVEL || n < 2 || (SAVE.reached || 1) > OPENING) return false;
  const h = homeState(), p = currentProject();
  if (!p || Object.keys(h.done).length) return false;
  const t = p.tasks.find(x => !h.done[x.id]);
  return !!t && h.stars >= t.cost;
}
function meetHome(n) {
  SAVE.seen.home = 1; persist();
  HOME_COACH = 'task';
  track('meet_home', { n: n });
  gameLoopStop();
  setScreen('home');
  renderHome();
  const sc = $('#scr-home .scroller');
  if (sc) sc.scrollTop = 0;
}
function homeCoach(pad, pet, foodCount) {
  /* the job was done with the ring on it */
  if (HOME_COACH === 'task' && Object.keys(homeState().done).length) {
    HOME_COACH = 'play';
    SAVE.seen.home = 2; persist();
    track('meet_home_done', {});
    setTimeout(() => { if (SCREEN === 'home') showMood(T('meet_home_done', { name: pet.name })); }, 900);
  }
  let fresh = false;
  if (!HOME_COACH && !SAVE.seen.care && SAVE.reached > 3 && pet.food < 70 && foodCount > 0 && !pet.asleep) {
    HOME_COACH = 'feed'; fresh = true;
    SAVE.seen.care = 1; persist();
    track('meet_care', { food: Math.round(pet.food) });
  }
  if (!HOME_COACH) return;
  const tip = (text, cls) => `<p class="coachTip ${cls || ''}">${text}</p>`;
  if (HOME_COACH === 'task') {
    const b = $('[data-task].primary', pad);
    if (!b) { HOME_COACH = null; return; }
    b.classList.add('coachPulse');
    b.closest('.task').insertAdjacentHTML('beforebegin', tip(T('meet_home_tip', { name: pet.name })));
  } else if (HOME_COACH === 'play') {
    const b = $('#playBar');
    if (b) b.classList.add('coachPulse');
  } else if (HOME_COACH === 'feed') {
    const b = $('#careFeed'), row = $('.careRow', pad);
    if (!b || !row) { HOME_COACH = null; return; }
    b.classList.add('coachPulse');
    row.insertAdjacentHTML('beforebegin', tip(T('meet_care_tip', { name: pet.name })));
    /* looked up again when the time comes: the home screen is drawn afresh
       by anything that changes it, and the row found above is by then a
       row that is no longer on the page */
    if (fresh) setTimeout(() => {
      const r = $('#homePad .careRow');
      if (SCREEN === 'home' && HOME_COACH === 'feed' && !sheetIsOpen() && r) r.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 700);
  }
}
function showMood(text) {
  const b = $('#moodBubble');
  b.textContent = text;
  b.style.left = clamp(ROOM.px * ROOM.w - 40, 12, ROOM.w - 210) + 'px';
  b.style.top = (ROOM.h * .32) + 'px';
  b.classList.add('on');
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove('on'), 2600);
}
function afterCare(pet, moodKey, bondXp, careKind) {
  track('care', { kind: careKind || 'none', bond: pet ? pet.bond : 0 });
  if (HOME_COACH === 'feed' && careKind === 'feed') { HOME_COACH = null; track('meet_care_done', {}); }
  const grew = addBond(pet, bondXp);
  const newTrait = careKind ? bumpCare(pet, careKind) : null;
  pet.lastCare = now();
  persist();
  renderHome();
  showMood(T(moodKey));
  if (grew) setTimeout(() => stageUpModal(pet), 500);
  else if (newTrait) setTimeout(() => traitModal(pet), 500);
  const won = checkBadges();
  if (won.length) setTimeout(() => badgeModal(won), grew || newTrait ? 1400 : 500);
  syncPurse();
}
function openFeed() {
  const pet = activePet();
  if (pet.asleep) { SFX.bad(); toast(T('home_asleep', { name: pet.name }), 'paw'); return; }
  const owned = FOODS.filter(f => (SAVE.food[f.id] || 0) > 0);
  if (!owned.length) { SFX.bad(); toast(T('home_no_food'), 'bowl'); return; }
  SFX.tap();
  const m = modal(`
    <h2>${T('care_feed')}</h2>
    <div class="grid2" id="feedGrid">
      ${owned.map(f => `
        <button class="good" data-id="${f.id}">
          <div class="art"><canvas data-art="${f.id}" width="84" height="84"></canvas></div>
          <div class="nm">${goodName(f)}</div>
          <div class="ds">+${f.food} ${T('st_food').toLowerCase()} · +${f.joy} ${T('st_joy').toLowerCase()}</div>
          <span class="pill info" style="align-self:center">x${SAVE.food[f.id]}</span>
        </button>`).join('')}
    </div>
    <button class="btn ghost" id="feedCancel">${T('cancel')}</button>
  `);
  paintArtCanvases(m.el);
  $$('#feedGrid .good', m.el).forEach(b => b.addEventListener('click', () => {
    const f = FOODS.find(x => x.id === b.dataset.id);
    SAVE.food[f.id]--;
    pet.food = clamp(pet.food + f.food, 0, 100);
    pet.joy = clamp(pet.joy + f.joy, 0, 100);
    pet.clean = clamp(pet.clean - 4, 0, 100);
    if (pet.asleep) pet.asleep = false;
    m.close();
    roomAct('eat', 3);
    SFX.eat();
    setTimeout(() => petVoice(pet, 1.05), 900);
    afterCare(pet, 'mood_fed', 1, 'feed');
  }));
  $('#feedCancel', m.el).addEventListener('click', m.close);
}
function carePlay() {
  const pet = activePet();
  /* say why, rather than ignoring the tap */
  if (pet.asleep) { SFX.bad(); toast(T('home_asleep', { name: pet.name }), 'paw'); return; }
  const toy = bestOwnedToy();
  if (!toy && !Object.keys(SAVE.toys || {}).length) { SFX.bad(); toast(T('home_no_toys'), 'ball'); return; }
  /* A tired pet plays anyway, just not for long. Refusing outright was a
     dead end: joy can only be raised by playing, playing was gated on
     energy, and energy has no in-session remedy at all — so a pet that
     ran down stayed miserable for good however hard the player tried. */
  const tired = pet.energy < 25;
  const joy = Math.round((toy ? toy.joy : 10) * (tired ? .45 : 1));
  pet.joy = clamp(pet.joy + joy, 0, 100);
  pet.energy = clamp(pet.energy - (tired ? 3 : 8), 0, 100);
  pet.clean = clamp(pet.clean - 6, 0, 100);
  pet.food = clamp(pet.food - 3, 0, 100);
  roomAct('play', 3);
  petVoice(pet, tired ? .95 : 1.15);
  afterCare(pet, tired ? 'mood_tired_play' : 'mood_played', tired ? 1 : 2, 'play');
}
function careWash() {
  const pet = activePet();
  if (pet.asleep) { SFX.bad(); toast(T('home_asleep', { name: pet.name }), 'paw'); return; }
  pet.clean = 100;
  pet.joy = clamp(pet.joy + (petBreed(pet).species === 'cat' ? -6 : 5), 0, 100);
  pet.energy = clamp(pet.energy - 4, 0, 100);
  roomAct('wash', 3);
  SFX.splash();
  setTimeout(() => petVoice(pet, petBreed(pet).species === 'cat' ? .85 : 1.1), 700);
  afterCare(pet, 'mood_washed', 1, 'wash');
}
function careSleep() {
  const pet = activePet();
  pet.asleep = !pet.asleep;
  roomAct('idle', .1);
  let newTrait = null;
  if (pet.asleep) { SFX.snore(); newTrait = bumpCare(pet, 'sleep'); } else petVoice(pet, 1);
  persist();
  renderHome();
  showMood(pet.asleep ? T('mood_sleeping') : T('mood_content'));
  if (newTrait) setTimeout(() => traitModal(pet), 500);
  const won = checkBadges();
  if (won.length) setTimeout(() => badgeModal(won), newTrait ? 1400 : 500);
  syncPurse();
}
function bindRoomTap() {
  $('#room').addEventListener('click', () => {
    const pet = activePet();
    if (!pet) return;
    audioResume();
    if (pet.asleep) { showMood(T('mood_sleeping')); SFX.snore(); return; }
    if (now() - pet.lastPet < 2500) { showMood(moodLine(pet)); return; }
    pet.lastPet = now();
    pet.joy = clamp(pet.joy + 3, 0, 100);
    roomAct('pet', 2);
    if (petBreed(pet).species === 'cat') SFX.purr(); else petVoice(pet, 1.1);
    afterCare(pet, 'mood_pet', .34);
  });
}
function stageUpModal(pet) {
  SFX.levelup();
  /* the ability got stronger with the stage — say by how much, because
     nothing else in the game ever would */
  const kind = petBreed(pet).ability;
  const st = petStageIdx(pet);
  const nowTxt = abilityPowerText(kind, st);
  const wasN = abilityStep(kind, Math.max(0, st - 1));
  const grewBy = (nowTxt && wasN && abilityStep(kind, st) !== wasN)
    ? T('ab_grew', { now: nowTxt, was: wasN })
    : abilityDesc(pet);
  const m = modal(`
    <canvas id="suArt" width="260" height="260" style="width:130px;height:130px;align-self:center"></canvas>
    <h2>${T('home_stage_up', { name: pet.name })}</h2>
    <p>${T('home_stage_up_sub', { stage: stagePhrase(pet) })}</p>
    <div class="goalItem"><canvas width="64" height="64" data-face="${pet.breed}"></canvas>
      <span class="t"><b>${abilityName(pet)}</b>${grewBy}</span></div>
    <button class="btn primary wide" id="suOk">${T('ok')}</button>
  `);
  const cv = $('#suArt', m.el);
  const c = fitCanvas(cv, 130, 130);
  const spec = specOfPet(pet);
  const now = STAGE_BUILD[clamp(petStageIdx(pet), 0, STAGE_BUILD.length - 1)];
  const was = STAGE_BUILD[clamp(petStageIdx(pet) - 1, 0, STAGE_BUILD.length - 1)];

  /* the sparks that come off it as it settles */
  const spark = [];
  const frame = (build, glow) => {
    c.save();
    c.clearRect(0, 0, 130, 130);
    c.translate(65, 40);
    if (glow > 0) {
      const g = c.createRadialGradient(0, 34, 4, 0, 34, 62);
      g.addColorStop(0, rgba(PAL.accent, .34 * glow));
      g.addColorStop(1, rgba(PAL.accent, 0));
      c.fillStyle = g;
      ellipse(c, 0, 34, 62, 62); c.fill();
    }
    drawBody(c, Object.assign({}, spec, { build: build }), 62, { mouth: 'open' });
    spark.forEach(p2 => {
      if (p2.life <= 0) return;
      c.fillStyle = rgba('#FFF3D6', Math.min(1, p2.life * 1.6));
      ellipse(c, p2.x, p2.y, p2.r, p2.r); c.fill();
    });
    c.restore();
  };

  if (reduceMotion()) {
    frame(now, 0);
  } else {
    const lerpBuild = (a, b, t) => ({
      k: lerp(a.k, b.k, t), sx: lerp(a.sx, b.sx, t),
      sy: lerp(a.sy, b.sy, t), head: lerp(a.head, b.head, t)
    });
    const T0 = performance.now(), DUR = 1150;
    let popped = false;
    const step = () => {
      if (!m.el.isConnected) return;
      const e = clamp((performance.now() - T0) / DUR, 0, 1);
      let build, glow = 0;
      if (e < .16) {
        /* gathers itself first */
        const q = e / .16;
        build = { k: was.k * (1 - .05 * Math.sin(q * Math.PI)), sx: was.sx * (1 + .05 * Math.sin(q * Math.PI)),
                  sy: was.sy * (1 - .07 * Math.sin(q * Math.PI)), head: was.head };
      } else if (e < .62) {
        const q = (e - .16) / .46;
        /* ease out with a little overshoot, so it lands like a body */
        const o = 1 + 2.2 * Math.pow(q - 1, 3) + 1.2 * Math.pow(q - 1, 2);
        build = lerpBuild(was, now, o);
        glow = Math.sin(q * Math.PI) * .9;
        if (!popped && q > .5) {
          popped = true;
          SFX.star();
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + Math.random() * .3;
            spark.push({ x: Math.sin(a) * 8, y: 34 + Math.cos(a) * 8,
                         vx: Math.sin(a) * rnd(46, 82), vy: Math.cos(a) * rnd(46, 82) - 22,
                         r: rnd(1.4, 3), life: rnd(.5, .9) });
          }
        }
      } else {
        build = now; glow = clamp((1 - e) / .38, 0, 1) * .35;
      }
      const dt = 1 / 60;
      spark.forEach(p2 => { p2.life -= dt; p2.x += p2.vx * dt; p2.y += p2.vy * dt; p2.vy += 96 * dt; });
      frame(build, glow);
      if (e < 1) requestAnimationFrame(step);
    };
    frame(was, 0);
    requestAnimationFrame(step);
  }

  paintArtCanvases(m.el);
  $('#suOk', m.el).addEventListener('click', m.close);
}

/* helper: paint any <canvas data-art> / data-face / data-tile inside a container

   askSize() exists because cv.width is not the size anybody wrote in the
   markup after the first paint: fitCanvas() sets the backing store to
   size x dpr. Reading it back and passing it in again squares the device
   pixel ratio every time the screen re-renders — 56, then 112, then 224 —
   and the family screen's pet grew until it pushed its own name out of
   the row. The size asked for is remembered on the element instead. */
function askSize(cv, fallback) {
  if (cv.dataset.px === undefined) cv.dataset.px = cv.width || fallback;
  return +cv.dataset.px;
}
const GOOD_FIT = new Map();
function goodFit(id, px) {
  const key = id + '|' + px;
  if (GOOD_FIT.has(key)) return GOOD_FIT.get(key);
  let k = 1.32;
  try {
    const W = px * 3, cv = document.createElement('canvas');
    cv.width = cv.height = W;
    const c = cv.getContext('2d');
    c.translate(W / 2, W / 2);
    paintGood(c, id, px);
    const d = c.getImageData(0, 0, W, W).data;
    let ext = 0;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      if (d[(y * W + x) * 4 + 3] > 24) ext = Math.max(ext, Math.abs(x - W / 2), Math.abs(y - W / 2));
    }
    /* the widest reach from the centre, kept inside 46% of the box */
    if (ext > 0) k = Math.min(1.32, px * .46 / ext);
  } catch (e) { /* a canvas that cannot be read back keeps the old size */ }
  GOOD_FIT.set(key, k);
  return k;
}
/* The animals' pictures decode a beat after the page is up, and a card
   painted in that beat kept the drawn animal for as long as it was on
   screen: the very first screen a new player sees, the six breeds to
   choose from, showed the old drawings while the coat picker one tap
   later had the pictures (Emre on his iPhone, 15 Dec; tools/firstrun.js
   shows it on every cold open). When a pet picture lands, every static
   portrait and body on screen is painted again, once per burst. */
let artRepaintT = 0;
EV.on('art', key => {
  if (!/^pet-/.test(key) || typeof document === 'undefined') return;
  clearTimeout(artRepaintT);
  artRepaintT = setTimeout(() => {
    $$('canvas[data-face]').forEach(cv => { if (!cv._live) paintFaceCanvas(cv); });
    $$('canvas[data-body]').forEach(cv => { if (!cv._live) paintBodyCanvas(cv); });
  }, 60);
});
function paintArtCanvases(root) {
  $$('canvas[data-art]', root).forEach(cv => {
    const px = askSize(cv, 54);
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px / 2);
    /* a shadow under it, so the thing is standing in the niche rather
       than hanging in the middle of a card */
    c.save();
    c.fillStyle = rgba('#3A2A16', .13);
    ellipse(c, 0, px * .30, px * .21, px * .045); c.fill();
    c.restore();
    /* The drawings are laid out inside about six tenths of their box,
       and filling more of it is the difference between a good and an
       icon — so they were all drawn a third larger. Not all of them
       were six tenths: the ball of yarn ran off the right of its card
       and the tuna lost the top of its tin (seen on a phone-sized
       shop, 14 Nov 2026). Each is now measured once and scaled to fill
       the box without leaving it. */
    const k = goodFit(cv.dataset.art, px);
    c.save(); c.scale(k, k);
    paintGood(c, cv.dataset.art, px);
    c.restore();
  });
  $$('canvas[data-face]', root).forEach(cv => paintFaceCanvas(cv));
  $$('canvas[data-body]', root).forEach(cv => paintBodyCanvas(cv));
  if (root && root.closest && root.closest('#modals')) liveCards();
  paintArtRest(root);
}
/* a canvas made ready to paint again: sized once, cleared after */
function petCanvasCtx(cv, px, L) {
  const d = pixelRatio();
  if (!L || cv.width !== Math.round(px * d)) return fitCanvas(cv, px, px);
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, px, px);
  return c;
}
/* a portrait canvas; L is the live state, when the card it is on is up */
function paintFaceCanvas(cv, L) {
  {
    const px = askSize(cv, 64);
    const c = petCanvasCtx(cv, px, L);
    /* The face fills its box. At .42 of it, with the ears counted, a
       portrait was a third of the card it sat in — the family list, the
       adoption cards and the first screen all showed a small animal in
       a lot of cream (photographed 31 Oct 2026). A head is about 1.35
       of its size from ear tip to chin and sits a fifth of that below
       the middle, so it is centred by that. */
    /* .54 filled the box to its edges, and a laugh, which lands with a
       little pop now (faceLayers), took the tips of the ears off */
    const fs = px * .50;
    c.translate(px / 2, px / 2 + fs * .22);
    const idx = +cv.dataset.face;
    const coat = cv.dataset.coat !== undefined ? BREEDS[idx].coats[+cv.dataset.coat] : null;
    if (L) { c.translate(0, -L.bob * fs); c.rotate(L.tilt); }
    drawFace(c, Object.assign(specOf(idx, coat, cv.dataset.eye), { hat: cv.dataset.hat, collar: cv.dataset.collar }), fs,
      { mouth: L && L.cheer ? 'open' : 'smile', blink: L && L.blink ? 1 : 0 });
  }
}
function paintBodyCanvas(cv, L) {
  {
    const px = askSize(cv, 64);
    const c = petCanvasCtx(cv, px, L);
    /* a list row wants a small pet in a lot of air; the win sheet wants
       the pet to be the picture. data-scale lets the caller say which */
    const k = +(cv.dataset.scale || 1);
    /* a row's pet was drawn at .40 and hung from .14, which put its ears
       above the box and left a small body in the middle of a big one */
    const rowK = k > 1 ? 1 : 1.12;
    /* The card's pet (k > 1) was drawn at .62 of its box from a head line
       at .20, and a sitting picture reaches .46 of its size above that
       line: the ears ran off the top of the win, lose and rescue cards
       (measured on all six breeds, 13 Dec), and a hop took more. It is
       now at most .56 of the box, hung so the ears clear the top with
       room for the hop and the paws and shadow clear the bottom. */
    const big = k > 1 ? Math.min(px * .40 * k, px * .56) : 0;
    c.translate(px / 2, k > 1 ? px * .08 + big * .58 : px * .33);
    const idx = +cv.dataset.body;
    const coat = cv.dataset.coat !== undefined ? BREEDS[idx].coats[+cv.dataset.coat] : null;
    const sz = k > 1 ? big : px * .40 * k * rowK;
    if (L) {
      /* hops and squashes about the paws, which are .96 of a size down */
      c.translate(0, .96 * sz - L.bob * sz);
      c.scale(1 + L.sq, 1 - L.sq);
      c.translate(0, -.96 * sz);
    }
    drawBody(c, Object.assign(specOf(idx, coat, cv.dataset.eye),
      { hat: cv.dataset.hat, collar: cv.dataset.collar, stage: +(cv.dataset.stage || 0) }), sz,
      L ? { mouth: L.cheer ? 'open' : (cv.dataset.mouth === 'open' ? 'smile' : cv.dataset.mouth || 'smile'),
            mood: L.scared ? 'scared' : (cv.dataset.mood === 'scared' ? '' : cv.dataset.mood || undefined),
            blink: L.blink ? 1 : 0, headTilt: L.tilt, breath: L.breath, shadow: !L.bob }
        : { mouth: cv.dataset.mouth || 'smile', mood: cv.dataset.mood || undefined });
  }
}
/* The animal on a card that is up moves.

   Painted once, the pet on the win card, the lose card and the rescue
   card was a photograph beside an animal that, a second before, had
   been jumping about in the scene above the board. On a card that is up
   it now blinks on a clock of its own; a happy one laughs and hops
   every couple of seconds, a scared one trembles and glances away and
   back, a calm one now and then breaks into a smile. Twenty frames a
   second is plenty for a blink and a hop, and only the cards in
   #modals are kept moving: the lists on the home screen stay pictures.
   The loop stops itself when the last card goes. */
let liveCardsOn = false;
function liveCards() {
  if (liveCardsOn || typeof requestAnimationFrame !== 'function' || reduceMotion()) return;
  liveCardsOn = true;
  let last = 0;
  const step = now => {
    const cvs = $$('#modals canvas[data-body], #modals canvas[data-face]');
    if (!cvs.length) { liveCardsOn = false; return; }
    requestAnimationFrame(step);
    if (last && now - last < 48) return;
    const dt = last ? Math.min(.1, (now - last) / 1000) : 0;
    last = now;
    const t = now / 1000;
    cvs.forEach(cv => {
      const L = cv._live || (cv._live = { blinkT: .6 + Math.random() * 1.5, blinkOn: 0, beat: .5 + Math.random(), u: 9, ph: Math.random() * 6 });
      const want = cv.dataset.mood === 'happy' || cv.dataset.mouth === 'open' ? 'happy' : cv.dataset.mood === 'scared' ? 'scared' : 'calm';
      L.blinkT -= dt;
      if (L.blinkT <= 0) { L.blinkOn = .11; L.blinkT = Math.random() < .25 ? .22 : 1.8 + Math.random() * 2.6; }
      L.blinkOn = Math.max(0, L.blinkOn - dt);
      L.beat -= dt; L.u += dt;
      if (L.beat <= 0) { L.u = 0; L.beat = want === 'happy' ? 1.6 + Math.random() : want === 'scared' ? 1.8 + Math.random() * 1.4 : 4 + Math.random() * 3; }
      L.blink = L.blinkOn > 0; L.cheer = false; L.scared = false;
      L.bob = 0; L.sq = 0; L.tilt = Math.sin(t * .9 + L.ph) * .015; L.breath = Math.sin(t * 2.4 + L.ph) * .5 + .5;
      if (want === 'happy') {
        L.cheer = !L.blink;
        const u = L.u / .6;
        if (u < 1) {
          /* crouch, then up */
          /* a hop of .16 of a size, stretched 5% at its top, put the ear
             tips through the top of the win card's box on every size
             measured (design/flood/endscreens.js, 13 Dec) */
          L.sq = u < .18 ? .06 * u / .18 : -.03 * Math.sin((u - .18) / .82 * Math.PI);
          L.bob = u < .18 ? 0 : Math.sin((u - .18) / .82 * Math.PI) * .10;
          L.tilt += Math.sin(u * Math.PI * 2) * .025;
        }
      } else if (want === 'scared') {
        L.scared = !L.blink;
        L.tilt += Math.sin(t * 11 + L.ph) * .006;
        /* looks away and back */
        if (L.u < .7) L.tilt += Math.sin(L.u / .7 * Math.PI) * .05;
        L.breath = Math.sin(t * 6 + L.ph) * .5 + .5;
      } else if (L.u < 1.1) {
        L.cheer = !L.blink;
        L.tilt += Math.sin(L.u / 1.1 * Math.PI) * .03;
      }
      if (cv.dataset.face !== undefined) paintFaceCanvas(cv, L); else paintBodyCanvas(cv, L);
    });
  };
  requestAnimationFrame(step);
}
function paintArtRest(root) {
  $$('canvas[data-tile]', root).forEach(cv => {
    const px = askSize(cv, 44);
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px / 2);
    paintTile(c, +cv.dataset.tile, SP.NONE, px * .9, SAVE.settings.marks);
  });
  $$('canvas[data-room]', root).forEach(cv => {
    const px = askSize(cv, 54);
    const c = fitCanvas(cv, px, px);
    drawFurniturePreview(c, cv.dataset.room, px);
  });
  /* A hat or collar canvas is a *preview*: the active pet wearing the
     thing, so you can see it before you buy it. A canvas that already
     says which body to draw is not one of those — and the family list's
     rows carry all three attributes, because a row states the pet's
     breed and also what it is wearing.

     Without :not([data-body]) those rows match here too, and each one
     is painted three times: once as itself, then twice more as the
     active pet. The last write won, so every pet in the family list was
     drawn as whichever pet was on the board. Two canvases, byte for
     byte identical, with the right breed in their own data attributes. */
  /* nor a portrait: the level card's pet carries data-hat too, and was
     repainted here as a small preview face over its own */
  $$('canvas[data-hat]:not([data-body]):not([data-face])', root).forEach(cv => {
    const px = askSize(cv, 54);
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px * .62);
    const pet = activePet();
    drawFace(c, Object.assign(specOfPet(pet), { hat: cv.dataset.hat, collar: 'none' }), px * .34, { mouth: 'smile' });
  });
  $$('canvas[data-collar]:not([data-body]):not([data-face])', root).forEach(cv => {
    const px = askSize(cv, 54);
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px * .18);
    const pet = activePet();
    drawBody(c, Object.assign(specOfPet(pet), { hat: 'none', collar: cv.dataset.collar }), px * .36, { mouth: 'smile' });
  });
}
/* Shop thumbnail for one piece of furniture. The room scene draws each
   piece with its own routine, so the preview calls the same ones rather
   than staging a whole room. */
/* A piece drawn from a picture (the bed, the armchair) is blank until
   its image has decoded, and a thumbnail painted in the first second
   after launch stayed blank: the house card on the home screen showed
   an empty square where the bed should be. When a picture arrives, the
   thumbnails on the screen in front of you are painted again. */
EV.on('repaint', () => {
  ['#scr-home.on .projCard', '#scr-shop.on'].forEach(sel => { const r = $(sel); if (r) paintArtCanvases(r); });
});
function drawFurniturePreview(c, id, px) {
  const th = ROOM_THEMES.find(x => x.id === SAVE.room.theme) || ROOM_THEMES[0];
  const cx = px / 2, base = px * .78;
  const pic = roomThing(id);
  if (pic && pic.at) {
    /* as tall as the box allows, unless that makes it wider than it */
    const im = typeof artImage === 'function' ? artImage('cut-' + id) : null;
    const k = im ? im.naturalWidth / im.naturalHeight : 1;
    const h = Math.min(px * .66, px * .84 / k);
    drawPiecePicture(c, 'cut-' + id, cx, px * .5 + h / 2, h);
    return;
  }
  c.save();
  switch (id) {
    case 'rug': drawRug(c, cx, px * .62, px * .84, px * .34, th); break;
    case 'plant': drawFern(c, cx, base, px * .5, 0); break;
    case 'shelf': drawShelf(c, cx, px * .5, px * .78); break;
    case 'poster': drawPoster(c, cx, px * .44, px * .5, activePet()); break;
    /* a faint glow only: at full warmth the falloff is wider than the
       thumbnail and gets cropped into a visible square */
    case 'lamp': drawLamp(c, cx, base, px * .46, .22, 0); break;
    case 'tower': drawTower(c, cx, base, px * .5, px * .62); break;
    case 'window': drawFeeder(c, cx, px * .42, px * .42, 0); break;
    case 'basket': drawBasket(c, cx, px * .66, px * .5); break;
    /* the three keepsakes preview against the animal you have now, which
       is the honest preview: it is what you would be buying a picture of */
    case 'photo': drawPhoto(c, cx, px * .46, px * .46,
      (SAVE.keepsakes && SAVE.keepsakes.photo) || activePet()); break;
    case 'paw': {
      const pk = activePet();
      drawPawPlaque(c, cx, px * .52, px * .42, pk && pk.name, pk && specOfPet(pk));
      break;
    }
  }
  c.restore();
}

/* ---------------- traits and the shelf ---------------- */
function traitModal(pet) {
  SFX.levelup();
  const m = modal(`
    <canvas id="trArt" width="130" height="130" style="width:130px;height:130px;align-self:center"></canvas>
    <h2>${T('trait_t', { trait: traitName(pet.trait) })}</h2>
    <p>${T('trait_sub', { name: pet.name, how: traitHow(pet.trait).toLowerCase(), what: traitDesc(pet.trait) })}</p>
    <button class="btn primary wide" id="trOk">${T('ok')}</button>
  `);
  const c = fitCanvas($('#trArt', m.el), 130, 130);
  c.translate(65, 16);
  drawBody(c, specOfPet(pet), 58, { mouth: 'open' });
  $('#trOk', m.el).addEventListener('click', m.close);
}

function badgeModal(list) {
  if (!list || !list.length) return;
  SFX.star(2);
  const rows = list.map(b => `
    <div class="goalItem">
      <span class="rosette fam-${b.fam}">${IC[b.icon] || IC.crown}</span>
      <span class="t"><b>${badgeName(b)}</b>${badgeDesc(b)}</span>
      <span class="pill warn">${b.coins ? '+' + b.coins : ''}${b.treats ? ' +' + b.treats + IC.treat : ''}</span>
    </div>`).join('');
  const m = modal(`
    <span style="color:var(--accent-strong);width:52px;height:52px;align-self:center">${IC.crown}</span>
    <h2>${T('shelf_won')}</h2>
    <div class="goalList">${rows}</div>
    <button class="btn primary wide" id="bdOk">${T('ok')}</button>
  `);
  $('#bdOk', m.el).addEventListener('click', () => { m.close(); syncPurse(); if (SCREEN === 'family') renderFamily(); });
}

/* THE SHELF WAS THIRTY-TWO GREY BOXES.

   On a new save every cell was the same padlock at half opacity with a
   name and "0 / 30" under it, and what a badge asked of you was in a
   title attribute, which a phone never shows. So the page said there
   were things to win and not one word about how. Now what is won comes
   first in its colours; then the three nearest to done, each saying
   what it wants with a bar for how far along it is; and the rest folded
   away, each in its own picture rather than a lock, so the shelf shows
   what it will hold rather than how much of it is locked. */
function shelfHtml() {
  const have = badgesWon();
  const at = b => Math.min(badgeProgress(b), b.of);
  const won = BADGES.filter(b => SAVE.badges[b.id]);
  const left = BADGES.filter(b => !SAVE.badges[b.id])
    .map(b => ({ b, k: at(b) / b.of }))
    .sort((x, y) => y.k - x.k || x.b.of - y.b.of)
    .map(x => x.b);
  const near = left.slice(0, 3), rest = left.slice(3);
  const cell = b => `<div class="trophy got">
      <span class="bi rosette fam-${b.fam}">${IC[b.icon] || IC.crown}</span>
      <span class="bn">${badgeName(b)}</span>
      <span class="bp">${badgeDesc(b)}</span>
    </div>`;
  const row = b => `<div class="nearRow">
      <span class="rosette fam-${b.fam} dim">${IC[b.icon] || IC.crown}</span>
      <span class="t"><b>${badgeName(b)}</b><span>${badgeDesc(b)}</span>
        <span class="bar"><i style="width:${Math.round(at(b) / b.of * 100)}%"></i></span></span>
      <span class="n">${at(b)}/${b.of}</span>
    </div>`;
  const ghost = b => `<div class="trophy">
      <span class="bi rosette locked">${IC[b.icon] || IC.crown}</span>
      <span class="bn">${badgeName(b)}</span>
      <span class="bp">${badgeDesc(b)}</span>
      <span class="bp num">${at(b)} / ${b.of}</span>
    </div>`;
  return `
    <div class="sectitle"><h3>${T('shelf_t')}</h3>
      <span class="hint">${T('shelf_sub', { have, all: BADGES.length })}</span></div>
    ${won.length ? `<div class="trophyGrid">${won.map(cell).join('')}</div>` : ''}
    ${near.length ? `<div class="eyebrow shelfNext">${T('shelf_next')}</div><div class="card nearList">${near.map(row).join('')}</div>` : ''}
    ${rest.length ? `<details class="shelfRest"><summary class="btn ghost wide">${T('shelf_rest', { n: rest.length })}</summary>
      <div class="trophyGrid">${rest.map(ghost).join('')}</div></details>` : ''}`;
}

/* ---------------- shop ---------------- */
let SHOP_TAB = 'care';
function renderShop() {
  const pad = $('#shopPad');
  /* Three, not five.

     Food and toys are the same errand — things the pet gets through —
     and hats, collars, furniture and themes are all the same question of
     how the place looks. Five tabs made a shop of thirty-odd items feel
     like a filing cabinet, and the player had to guess which drawer a
     collar was in. */
  const tabs = [
    ['care', T('shop_care')], ['boost', T('shop_boost')], ['look', T('shop_look')]
  ];
  let body = '';
  if (SHOP_TAB === 'boost') body = shopBoost();
  else if (SHOP_TAB === 'look') body = shopStyle() + shopRoom();
  else body = freeTreatsHtml() + dealHtml() + shopFood() + shopToys() + packHtml();

  pad.innerHTML = `
    <div class="tabs">${tabs.map(t => `<button data-t="${t[0]}" class="${SHOP_TAB === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
    ${body}
    <div class="card quiet pad16" style="text-align:center">
      <div class="eyebrow" style="margin-bottom:6px">${T('shop_treats_t')}</div>
      <div style="font-size:var(--t-small);color:var(--text-faint);line-height:1.5">${T('shop_treats_s')}</div>
    </div>`;
  $$('.tabs button', pad).forEach(b => b.addEventListener('click', () => { SFX.uiTick(); SHOP_TAB = b.dataset.t; renderShop(); }));
  paintArtCanvases(pad);
  $$('[data-buy]', pad).forEach(b => b.addEventListener('click', () => buyThing(b.dataset.buy, b.dataset.kind)));
  $$('[data-equip]', pad).forEach(b => b.addEventListener('click', () => equipThing(b.dataset.equip, b.dataset.kind)));
  const db = $('#dealBuy', pad); if (db) db.addEventListener('click', buyDeal);
  const ft = $('#freeTreats', pad); if (ft) ft.addEventListener('click', watchForTreats);
  const pg = $('#packGo', pad); if (pg) pg.addEventListener('click', () => { SFX.tap(); treatStore(); });
  /* the deal's clock runs while the shop is the screen, and stops itself after */
  clearInterval(renderShop.tick);
  renderShop.tick = setInterval(() => { const el = $('#dealClock'); if (!el || SCREEN !== 'shop') { clearInterval(renderShop.tick); return; } el.textContent = dealLeft(); }, 1000);
  syncPurse();
}
function priceTag(cost, treat) {
  return `<span style="display:inline-flex;align-items:center;gap:4px">${treat ? IC.treat : IC.coin}<span class="num">${cost}</span></span>`;
}
/* A toy card has always ended "+26 joy" and a food card ended with the
   joke and nothing else, so there was no way to tell stew from kibble
   but the price. Same shape for both now. */
function foodEffect(f) {
  /* what it does, as two badges a glance can read: the bowl for how full,
     the heart for how happy. It was "+26 fullness, +2 joy" in grey at
     the end of the joke, which is a spreadsheet cell, not a shop */
  const bits = [];
  if (f.food) bits.push(`<span class="fx food" title="${T('st_food')}">${IC.bowl}+${f.food}</span>`);
  if (f.joy) bits.push(`<span class="fx joy" title="${T('st_joy')}">${IC.heart}+${f.joy}</span>`);
  return bits.length ? '<span class="fxRow">' + bits.join('') + '</span>' : '';
}
/* ---------- the deal of the day ----------

   One thing, forty per cent off, until midnight, the same for everybody
   on the same day. It is the oldest reason a shop gets opened every day,
   and it costs nothing a player was not going to be offered anyway: the
   food comes three to a deal and the boosters two, so it is also the
   cheapest way to stock up. Bought once a day. */
function dealOfDay() {
  const day = dayNumber();
  const pool = [].concat(
    FOODS.filter(f => !f.treat).map(f => ({ kind: 'food', item: f, qty: 3 })),
    BOOSTERS.map(b => ({ kind: 'boost', item: b, qty: 2 })),
    TOYS.filter(t => !SAVE.toys[t.id]).map(t => ({ kind: 'toy', item: t, qty: 1 })));
  const pick = pool[(day * 7919) % pool.length];
  const full = pick.item.cost * pick.qty;
  return Object.assign({ day, full, price: Math.round(full * .6), bought: !!(SAVE.deal && SAVE.deal.day === day) }, pick);
}
function dealLeft() {
  const d = new Date(now()); const mid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
  const s = Math.max(0, Math.floor((mid - now()) / 1000));
  const p = n => String(n).padStart(2, '0');
  return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60);
}
/* Treats for a video, where they can be seen (1.5). The same slot and
   the same three a day as the earn-treats sheet, which only a player
   who had run out ever opened. Drawn only with a video ready, like
   every other video button. */
function freeTreatsHtml() {
  if (!ADS.offer('treat')) return '';
  return `<div class="card freeCard">
    <span class="freeIc">${IC.treat}</span>
    <span class="t"><b>${T('free_t')}</b><small>${T('free_s', { n: ADS.treatReward, left: ADS.left('treat') })}</small></span>
    ${adCta('freeTreats', { treats: ADS.treatReward }, T('ad_daily', { n: ADS.treatReward }))}
  </div>`;
}
async function watchForTreats(e) {
  const b = e.currentTarget;
  b.disabled = true;
  if (!await ADS.show('treat')) { b.disabled = false; SFX.bad(); return; }
  SAVE.treats += ADS.treatReward;
  persist(true);
  await adPayoff(b, { treats: ADS.treatReward });
  if (SCREEN === 'shop') renderShop();
}

/* ---------- the video button, and what it pays (1.6) ----------

   Every rewarded video was a plain blue pill in small type — "Watch a
   video: +36 coins and a treat" — the same size as Cancel, and after the
   video the reward arrived as a toast while the number on the card
   stayed what it was. The genre draws this button as the brightest thing
   on the card with the prize as its headline, and pays it where the
   player can watch it land; ours read as small print, and the server
   agreed: 0 rewards in 168 requests before 1.3, and the double on the
   win card was taken twice in fifteen offers (ADS.caps, 1.5).

   One shape for every slot now, so a player who has met it once knows it
   anywhere: a play badge, the prize in big numerals with its icon, one
   small line saying it is a video and free, and a tag for a multiplier.
   The old sentence stays as the accessible name. `gain` is what the
   video gives, in the same words adPayoff takes. */
const AD_ICON = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.6 5.6c0-1 1.1-1.6 2-1.1l8.4 5.4c.8.5.8 1.7 0 2.2l-8.4 5.4c-.9.6-2-.1-2-1.1z" transform="translate(-1.4 1.6)"/></svg>';
function adGainBits(gain) {
  const bits = [];
  if (gain.coins) bits.push(['coin', IC.coin, '+' + fmt(gain.coins)]);
  if (gain.treats) bits.push(['treat', IC.treat, '+' + gain.treats]);
  if (gain.hearts) bits.push(['heart', IC.heart, '+' + gain.hearts]);
  if (gain.moves) bits.push(['move', IC.plusmove, '+' + gain.moves + ' ' + T('lose_moves')]);
  if (gain.rocket) bits.push(['rocket', IC.rocket, '+' + gain.rocket]);
  return bits;
}
function adCta(id, gain, aria, tag) {
  const label = String(aria || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<button class="adCta" id="${id}" aria-label="${label}">
    <span class="adPlay" aria-hidden="true">${AD_ICON}</span>
    <span class="adBody">
      <span class="adGain">${adGainBits(gain).map(([k, ic, t]) => `<span class="g ${k}">${ic}<b class="num">${t}</b></span>`).join('')}</span>
      <small>${T('ad_cta')}</small>
    </span>
    ${tag ? `<span class="adTag">${tag}</span>` : ''}
    <span class="adShine" aria-hidden="true"></span>
  </button>`;
}
/* A number on a card running from one value to another, eased, after a
   delay; `done` when it gets there. */
function countUp(el, a, b, dur, delay, fmtFn, done) {
  if (!el) return;
  const f = fmtFn || (v => String(v));
  if (reduceMotion()) { el.textContent = f(b); if (done) done(); return; }
  const t0 = performance.now() + (delay || 0);
  const step = t => {
    if (!el.isConnected) return;
    const k = clamp((t - t0) / dur, 0, 1);
    el.textContent = f(Math.round(a + (b - a) * (1 - Math.pow(1 - k, 3))));
    if (k < 1) requestAnimationFrame(step); else if (done) done();
  };
  requestAnimationFrame(step);
}
/* The same button made after the card is up (ADS.later). */
function adCtaEl(id, gain, aria, tag) {
  const d = document.createElement('div');
  d.innerHTML = adCta(id, gain, aria, tag);
  return d.firstElementChild;
}

/* What a watched video looks like from the outside: the button turns
   into a receipt, the prize bursts out of it, and what can be counted
   flies to the purse it belongs in and lands with a tick each — the
   purse counting up rather than changing in one frame. The save has
   already been written by the caller; this only shows it. Resolves when
   the last piece has landed, so a card that closes after it closes on
   the player's new total rather than in the middle of it. */
function adPayoff(btn, gain, opts) {
  opts = opts || {};
  const bits = adGainBits(gain);
  const calm = reduceMotion();
  buzz(HAP.win);
  SFX.levelup();
  if (btn && btn.isConnected) {
    btn.classList.add('paid');
    btn.disabled = true;
    const play = btn.querySelector('.adPlay');
    if (play) play.innerHTML = IC.check;
    const small = btn.querySelector('.adBody small');
    if (small) small.textContent = opts.note || T('ad_got');
  }
  const from = btn && btn.isConnected ? btn.getBoundingClientRect() : null;
  if (!from || calm) { syncPurse(); return Promise.resolve(); }
  const cx = from.left + from.width / 2, cy = from.top + from.height / 2;

  /* the prize, said once and large, above the button */
  const pop = document.createElement('div');
  pop.className = 'adPop';
  pop.innerHTML = bits.map(([k, ic, t]) => `<span class="g ${k}">${ic}<b class="num">${t}</b></span>`).join('');
  pop.style.left = cx + 'px'; pop.style.top = from.top + 'px';
  document.body.appendChild(pop);
  setTimeout(() => pop.remove(), 1500);

  /* a ring of sparks off the button itself */
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('i');
    s.className = 'adSpark';
    const a = (i / 14) * Math.PI * 2, d = 60 + Math.random() * 50;
    s.style.left = cx + 'px'; s.style.top = cy + 'px';
    s.style.setProperty('--dx', Math.cos(a) * d + 'px');
    s.style.setProperty('--dy', Math.sin(a) * d * .7 + 'px');
    s.style.setProperty('--hue', ['#FFD34E', '#FF8FB1', '#7FD3FF', '#9BE58B'][i % 4]);
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 800);
  }

  /* the countable part flies home */
  const purse = { coin: '#chipCoins', treat: '#chipTreats', heart: '#chipHearts', move: '#movesBox' };
  const flights = [];
  bits.forEach(([k, ic], bi) => {
    const chip = (opts.to && opts.to[k]) || (purse[k] && $(purse[k]));
    const r = chip && chip.isConnected ? chip.getBoundingClientRect() : null;
    /* nothing on screen to land in (the purse is hidden during a level):
       the burst above the button is the whole payoff */
    if (!r || !r.width || r.bottom < 0) return;
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const n = k === 'coin' ? 10 : k === 'treat' ? Math.min(6, Math.max(3, gain.treats || 0)) : 3;
    for (let i = 0; i < n; i++) {
      const f = document.createElement('span');
      f.className = 'adFly ' + k;
      f.innerHTML = ic;
      document.body.appendChild(f);
      const sx = cx + (Math.random() - .5) * from.width * .5, sy = cy + (Math.random() - .5) * 20;
      const mx = sx + (Math.random() - .5) * 160, my = sy - 70 - Math.random() * 90;
      const delay = 180 + bi * 140 + i * 55;
      const anim = f.animate([
        { transform: `translate(${sx}px,${sy}px) scale(.3)`, opacity: 0 },
        { transform: `translate(${mx}px,${my}px) scale(1.25)`, opacity: 1, offset: .35 },
        { transform: `translate(${tx}px,${ty}px) scale(.7)`, opacity: 1 }
      ], { duration: 760, delay, easing: 'ease-in-out', fill: 'both' });
      flights.push(anim.finished.then(() => {
        f.remove();
        if (chip) { chip.classList.remove('adBump'); void chip.offsetWidth; chip.classList.add('adBump'); }
        if (i % 2 === 0) SFX.coin();
      }, () => f.remove()));
    }
  });
  /* the purse counts up as the pieces land */
  const before = { coin: SAVE.coins - (gain.coins || 0), treat: SAVE.treats - (gain.treats || 0) };
  const t0 = performance.now() + 420, dur = 700;
  const count = t => {
    const k = clamp((t - t0) / dur, 0, 1);
    if (gain.coins && $('#chipCoins .num')) $('#chipCoins .num').textContent = fmtPurse(Math.round(before.coin + gain.coins * k));
    if (gain.treats && $('#chipTreats .num')) $('#chipTreats .num').textContent = fmtPurse(Math.round(before.treat + gain.treats * k));
    if (k < 1) requestAnimationFrame(count);
  };
  requestAnimationFrame(count);
  return Promise.all(flights).then(() => syncPurse());
}
/* ---------- the week's events, drawn (rules in 53-events.js) ---------- */
function evLeftText() {
  const ms = evLeftMs();
  const d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60;
  return T('ev_left', { t: d ? T('dur_d', { n: d }) + (h ? ' ' + T('dur_h', { n: h }) : '') : h ? T('dur_h', { n: h }) : T('dur_m', { n: Math.max(1, m) }) });
}
function evCollectNext(st) { return EV_COLLECT_TIERS[Math.min(st.tiers, EV_COLLECT_TIERS.length - 1)]; }
function eventCardsHtml() {
  const st = evState();
  const b = evBreed(st.week);
  const next = evCollectNext(st);
  const doneAll = st.tiers >= EV_COLLECT_TIERS.length;
  const pct = doneAll ? 100 : Math.round(Math.min(1, st.got / next.need) * 100);
  const race = evRaceOn() ? `
    <button class="card todayTile eventCard race" data-event="race">
      <span class="di" style="color:var(--rose)">${IC.flame}</span>
      <span class="dt">
        <b>${T('ev_race_t')}</b>
        <small>${st.raced ? T('ev_done') : T('ev_race_s', { n: EV_RACE.need })}</small>
        <span class="evBar"><i style="width:${Math.round(Math.min(1, st.run / EV_RACE.need) * 100)}%"></i><em>${st.raced ? EV_RACE.need : st.run} / ${EV_RACE.need}</em></span>
        <span class="evLeft">${IC.flame}${evLeftText()}</span>
      </span>
    </button>` : '';
  return `
    <button class="card todayTile eventCard" data-event="collect">
      <span class="di"><canvas data-face="${b}" width="40" height="40"></canvas></span>
      <span class="dt">
        <b>${T('ev_collect_t', { breed: breedName(b) })}</b>
        <small>${doneAll ? T('ev_done') : T('ev_collect_s', { breed: breedName(b) })}</small>
        <span class="evBar"><i style="width:${pct}%"></i><em>${doneAll ? next.need : st.got} / ${next.need}</em></span>
        <span class="evLeft">${IC.flame}${evLeftText()}</span>
      </span>
    </button>${race}`;
}
function eventsSheet() {
  const st = evState();
  const b = evBreed(st.week);
  const tierRow = (t, i) => `<div class="evTier${st.tiers > i ? ' got' : ''}">
      <span class="n num">${t.need}</span>
      <span class="w">${evPrizeLine(t)}</span>
      <span class="s">${st.tiers > i ? IC.check : ''}</span>
    </div>`;
  const m = modal(`
    <span style="color:var(--accent-strong);width:52px;height:52px;align-self:center">${IC.star}</span>
    <h2>${T('ev_title')}</h2>
    <p class="evLeftBig">${evLeftText()}</p>
    <div class="evBlock">
      <div class="evHead"><canvas data-face="${b}" width="44" height="44"></canvas>
        <span><b>${T('ev_collect_t', { breed: breedName(b) })}</b><small>${T('ev_collect_s', { breed: breedName(b) })} · <span class="num">${st.got}</span></small></span></div>
      ${EV_COLLECT_TIERS.map(tierRow).join('')}
    </div>
    <div class="evBlock${evRaceOn() ? '' : ' soon'}">
      <div class="evHead"><span class="flameDot">${IC.flame}</span>
        <span><b>${T('ev_race_t')}</b><small>${evRaceOn() ? T('ev_race_s', { n: EV_RACE.need }) : T('ev_race_soon')}</small></span></div>
      <div class="evTier${st.raced ? ' got' : ''}">
        <span class="n num">${evRaceOn() ? (st.raced ? EV_RACE.need : st.run) + ' / ' + EV_RACE.need : EV_RACE.need}</span>
        <span class="w">${evPrizeLine(EV_RACE)}</span>
        <span class="s">${st.raced ? IC.check : ''}</span>
      </div>
    </div>
    ${KIT.ready() ? `<button class="btn sky wide" id="evBoard">${IC.crown}${T('gc_week')}</button>` : ''}
    <button class="btn primary wide" id="evOk">${T('ok')}</button>
  `);
  paintArtCanvases(m.el);
  $('#evOk', m.el).addEventListener('click', m.close);
  const eb = $('#evBoard', m.el);
  if (eb) eb.addEventListener('click', () => { SFX.tap(); KIT.show(GC_BOARDS.week); });
}
/* iCloud holds a game further on than this phone's (54-native.js):
   say how far, and take it only on a yes */
function cloudOffer(theirs) {
  const m = modal(`
    <span style="color:var(--sky);width:52px;height:52px;align-self:center">${IC.home}</span>
    <h2>${T('cloud_t')}</h2>
    <p>${T('cloud_s', { n: Math.max(1, (+theirs.reached || 1) - 1), here: Math.max(0, (SAVE.reached || 1) - 1) })}</p>
    <div class="row">
      <button class="btn ghost" id="clNo">${T('cloud_no')}</button>
      <button class="btn primary" id="clYes">${T('cloud_yes')}</button>
    </div>
  `, { dismissable: false });
  /* On a new phone the first thing up is the welcome, which sits above
     every sheet — and the one player this question is for would have had
     to adopt a new animal before seeing it. Above the welcome, then. */
  const host = $('#modals'), onb = $('#onb');
  const lift = onb && onb.classList.contains('on');
  if (lift) host.style.zIndex = '90';
  $('#clNo', m.el).addEventListener('click', () => { track('cloud_keep', {}); m.close(); if (lift) host.style.zIndex = ''; });
  $('#clYes', m.el).addEventListener('click', () => { m.close(); takeCloudSave(theirs); });
}
function dealHtml() {
  const d = dealOfDay();
  const art = d.kind === 'boost' ? `<span class="dealIcon">${IC[d.item.icon]}</span>` : `<canvas data-art="${d.item.id}" width="96" height="96"></canvas>`;
  return `<div class="dealWrap"><span class="ribbon gold">${T('deal_t')}</span></div>
  <div class="card deal ${d.bought ? 'bought' : ''}">
    <div class="dealArt">${art}</div>
    <div class="dealBody">
      <b>${goodName(d.item)}${d.qty > 1 ? ' ×' + d.qty : ''}</b>
      ${d.kind === 'food' ? foodEffect(d.item) : d.item.joy ? foodEffect({ joy: d.item.joy }) : ''}
      <span class="dealClock"><span id="dealClock">${dealLeft()}</span></span>
      ${d.bought ? `<span class="pill ok">${IC.check}${T('deal_bought')}</span>`
        : `<button class="btn sm price" id="dealBuy">${priceTag(d.price)}<s class="was">${d.full}</s></button>`}
    </div>
    <span class="dealBadge">-40%</span>
  </div>`;
}
function buyDeal() {
  const d = dealOfDay();
  if (d.bought) return;
  if (SAVE.coins < d.price) { SFX.bad(); coinPurse(d.price - SAVE.coins); return; }
  SAVE.coins -= d.price;
  if (d.kind === 'food') SAVE.food[d.item.id] = (SAVE.food[d.item.id] || 0) + d.qty;
  else if (d.kind === 'boost') SAVE.boosters[d.item.id] = (SAVE.boosters[d.item.id] || 0) + d.qty;
  else SAVE.toys[d.item.id] = 1;
  SAVE.deal = { day: d.day };
  track('deal', { kind: d.kind, id: d.item.id, price: d.price });
  SFX.coin(); buzz(10);
  toast(T('shop_bought', { item: goodName(d.item) }), 'check');
  persist(true); renderShop(); syncPurse();
}
/* the welcome pack, for as long as it is on offer: the treat store sells
   it, this only says it is there, in the place a player is already
   looking at prices */
function packHtml() {
  if (!SAVE.starter || SAVE.starter.bought) return '';
  const b = STARTER.boosters;
  return `<div class="card pack">
    <span class="packTag">${T('pack_tag')}</span>
    <b class="packT">${T('pack_t')}</b>
    <div class="packRow">
      <span>${IC.treat}<i>${STARTER.treats}</i></span>
      <span>${IC.plusmove}<i>×${b.moves}</i></span>
      <span>${IC.hammer}<i>×${b.hammer}</i></span>
      <span>${IC.shuffle}<i>×${b.shuffle}</i></span>
      <span>${IC.heart}<i>${STARTER.infinite}′</i></span>
    </div>
    <button class="btn gold wide" id="packGo">${T('pack_go')}</button>
  </div>`;
}
function shopFood() {
  return `<div class="sectitle"><h3>${T('shop_food')}</h3></div>
  <div class="grid2">${FOODS.map(f => `
    <div class="good">
      <div class="art"><canvas data-art="${f.id}" width="66" height="66"></canvas>
        ${(SAVE.food[f.id] || 0) ? `<span class="stock" title="${T('shop_have', { n: SAVE.food[f.id] })}">&times;${SAVE.food[f.id]}</span>` : ''}</div>
      <div class="nm">${goodName(f)}</div>
      ${foodEffect(f)}
      <button class="btn sm ${f.treat ? 'plum' : 'price'}" data-buy="${f.id}" data-kind="food">${priceTag(f.cost, f.treat)}</button>
    </div>`).join('')}</div>`;
}
function shopToys() {
  return `<div class="sectitle"><h3>${T('shop_toys')}</h3><span class="hint">${T('shop_toys_hint')}</span></div>
  <div class="grid2">${TOYS.map(t => {
    const owned = !!SAVE.toys[t.id];
    return `<div class="good ${owned ? 'owned' : ''}">
      <div class="art"><canvas data-art="${t.id}" width="84" height="84"></canvas></div>
      <div class="nm">${goodName(t)}</div>
      ${foodEffect({ joy: t.joy })}
      ${owned ? `<span class="pill ok" style="align-self:flex-start">${IC.check}${T('shop_owned')}</span>`
        : `<button class="btn sm price" data-buy="${t.id}" data-kind="toy">${priceTag(t.cost)}</button>`}
    </div>`;
  }).join('')}</div>`;
}
function shopBoost() {
  return `<div class="sectitle"><h3>${T('shop_boost')}</h3></div>
  <div class="grid2">${BOOSTERS.map(b => `
    <div class="good">
      <div class="art" style="color:var(--accent-strong)"><span style="display:block;width:54px;height:54px">${IC[b.icon]}</span>
        ${(SAVE.boosters[b.id] || 0) ? `<span class="stock" title="${T('shop_have', { n: SAVE.boosters[b.id] })}">&times;${SAVE.boosters[b.id]}</span>` : ''}</div>
      <div class="nm">${goodName(b)}</div>
      <div class="ds">${goodDesc(b)}</div>
      <button class="btn sm price" data-buy="${b.id}" data-kind="boost">${priceTag(b.cost)}</button>
    </div>`).join('')}</div>`;
}
function shopStyle() {
  const pet = activePet();
  return `
  <div class="sectitle"><h3>${T('shop_hats')}</h3><span class="hint">${pet ? pet.name : ''}</span></div>
  <div class="grid3">${HATS.map(h => {
    const owned = !!SAVE.hats[h.id];
    const worn = pet && pet.hat === h.id;
    return `<div class="good ${worn ? 'owned' : ''}" style="padding:9px 7px">
      <div class="art"><canvas data-hat="${h.id}" width="64" height="64"></canvas></div>
      <div class="nm" style="font-size:var(--t-micro);text-align:center">${goodName(h)}</div>
      ${owned
        ? `<button class="btn sm ${worn ? 'ghost' : ''}" data-equip="${h.id}" data-kind="hat">${worn ? T('shop_worn') : T('shop_wear')}</button>`
        : `<button class="btn sm price" data-buy="${h.id}" data-kind="hat">${T('shop_buy')} ${priceTag(h.cost)}</button>`}
    </div>`;
  }).join('')}</div>
  <div class="sectitle"><h3>${T('shop_collars')}</h3></div>
  <div class="grid3">${COLLARS.filter(h => !h.book || SAVE.collars[h.id]).map(h => {
    const owned = !!SAVE.collars[h.id];
    const worn = pet && pet.collar === h.id;
    return `<div class="good ${worn ? 'owned' : ''}" style="padding:9px 7px">
      <div class="art"><canvas data-collar="${h.id}" width="64" height="64"></canvas></div>
      <div class="nm" style="font-size:var(--t-micro);text-align:center">${goodName(h)}</div>
      ${owned
        ? `<button class="btn sm ${worn ? 'ghost' : ''}" data-equip="${h.id}" data-kind="collar">${worn ? T('shop_worn') : T('shop_wear')}</button>`
        : `<button class="btn sm price" data-buy="${h.id}" data-kind="collar">${T('shop_buy')} ${priceTag(h.cost)}</button>`}
    </div>`;
  }).join('')}</div>`;
}
function shopRoom() {
  return `
  <div class="sectitle"><h3>${T('shop_things')}</h3></div>
  <p class="shopNote">${T('shop_things_project')}</p>
  <div class="grid2">${FURNITURE.filter(f => SAVE.furniture[f.id]).map(f => {
    const owned = !!SAVE.furniture[f.id];
    const placed = SAVE.room.placed.indexOf(f.id) >= 0;
    return `<div class="good ${placed ? 'owned' : ''}">
      <div class="art"><canvas data-room="${f.id}" width="82" height="74"></canvas></div>
      <div class="nm">${goodName(f)}</div>
      ${owned
        ? `<button class="btn sm ${placed ? 'ghost' : ''}" data-equip="${f.id}" data-kind="furniture">${placed ? T('shop_placed') : T('shop_place')}</button>`
        : `<button class="btn sm price" data-buy="${f.id}" data-kind="furniture">${T('shop_buy')} ${priceTag(f.cost)}</button>`}
    </div>`;
  }).join('')}</div>
  <div class="sectitle"><h3>${T('shop_keeps')}</h3>
    <span class="hint">${T('shop_keeps_hint')}</span></div>
  <div class="grid2">${KEEPSAKES.map(k => {
    const owned = !!SAVE.keepsakes[k.id];
    const placed = SAVE.room.placed.indexOf(k.id) >= 0;
    return `<div class="good ${placed ? 'owned' : ''}">
      <div class="art"><canvas data-room="${k.id}" width="82" height="74"></canvas></div>
      <div class="nm">${goodName(k)}</div>
      ${owned
        ? `<button class="btn sm ${placed ? 'ghost' : ''}" data-equip="${k.id}" data-kind="furniture">${placed ? T('shop_placed') : T('shop_place')}</button>`
        : `<button class="btn sm price" data-buy="${k.id}" data-kind="keepsake">${T('shop_buy')} ${priceTag(k.cost, true)}</button>`}
    </div>`;
  }).join('')}</div>
  <div class="sectitle"><h3>${T('shop_walls')}</h3></div>
  <div class="grid2">${ROOM_THEMES.filter(t => (!t.book && !projectTheme(t.id)) || SAVE.roomThemes[t.id]).map(t => {
    const owned = !!SAVE.roomThemes[t.id];
    const on = SAVE.room.theme === t.id;
    return `<div class="good ${on ? 'owned' : ''}">
      <div class="art"><span style="display:block;width:52px;height:40px;border-radius:9px;background:linear-gradient(160deg,${t.wall},${t.wall2} 60%,${t.floor} 60%)"></span></div>
      <div class="nm">${goodName(t)}</div>
      ${owned
        ? `<button class="btn sm ${on ? 'ghost' : ''}" data-equip="${t.id}" data-kind="theme">${on ? T('shop_placed') : T('shop_place')}</button>`
        : `<button class="btn sm price" data-buy="${t.id}" data-kind="theme">${T('shop_buy')} ${priceTag(t.cost)}</button>`}
    </div>`;
  }).join('')}</div>`;
}
function buyThing(id, kind) {
  audioResume();
  const table = { food: FOODS, toy: TOYS, boost: BOOSTERS, hat: HATS, collar: COLLARS,
                  furniture: FURNITURE, theme: ROOM_THEMES, keepsake: KEEPSAKES };
  const item = table[kind].find(x => x.id === id);
  if (!item) return;
  /* only ever given by the book; priced at nothing because it is not for sale */
  if (item.book) return;
  /* one of a kind: taking the coins twice for a single hat is theft */
  const once = { toy: SAVE.toys, hat: SAVE.hats, collar: SAVE.collars,
                 furniture: SAVE.furniture, theme: SAVE.roomThemes,
                 keepsake: SAVE.keepsakes }[kind];
  if (once && once[id]) return;
  if (item.treat) {
    if (SAVE.treats < item.cost) { SFX.bad(); toast(T('toast_treats'), 'treat'); return; }
    SAVE.treats -= item.cost;
  } else {
    if (SAVE.coins < item.cost) { SFX.bad(); coinPurse(item.cost - SAVE.coins); return; }
    SAVE.coins -= item.cost;
  }
  if (kind === 'food') SAVE.food[id] = (SAVE.food[id] || 0) + 1;
  else if (kind === 'toy') SAVE.toys[id] = 1;
  else if (kind === 'boost') SAVE.boosters[id] = (SAVE.boosters[id] || 0) + 1;
  else if (kind === 'hat') { SAVE.hats[id] = 1; equipThing(id, 'hat', true); }
  else if (kind === 'collar') { SAVE.collars[id] = 1; equipThing(id, 'collar', true); }
  else if (kind === 'furniture') { SAVE.furniture[id] = 1; equipThing(id, 'furniture', true); }
  else if (kind === 'theme') { SAVE.roomThemes[id] = 1; equipThing(id, 'theme', true); }
  else if (kind === 'keepsake') { SAVE.keepsakes[id] = keepsakeOf(id); equipThing(id, 'furniture', true); }
  SFX.coin();
  buzz(10);
  toast(T('shop_bought', { item: goodName(item) }), 'check');
  persist(true);
  renderShop();
  syncPurse();
}
function equipThing(id, kind, quiet) {
  const pet = activePet();
  if (kind === 'hat' && pet) pet.hat = pet.hat === id ? 'none' : id;
  if (kind === 'collar' && pet) pet.collar = pet.collar === id ? 'none' : id;
  if (kind === 'furniture') {
    const i = SAVE.room.placed.indexOf(id);
    if (i >= 0) SAVE.room.placed.splice(i, 1);
    else {
      const slot = roomThing(id).slot;
      SAVE.room.placed = SAVE.room.placed.filter(x => {
        const o = roomThing(x);
        return !o || o.slot !== slot || slot === 'wall';
      });
      SAVE.room.placed.push(id);
    }
  }
  if (kind === 'theme') SAVE.room.theme = id;
  if (!quiet) SFX.select();
  persist(true);
  if (!quiet) renderShop();
}

/* ---------------- family ---------------- */
/* Left where it was, on purpose.

   This curve was briefly steepened — cheap at the front, dear at the
   back — to stretch an adoption arc that was finishing inside a week.
   That was the right diagnosis of the wrong half: the arc was short
   because the faucet was wide, and the faucet has since been closed at
   the source (halved payout, a tenth for a replay, real prices on the
   treat sinks). test/economy.js is calibrated against these numbers and
   the tighter faucet together, so changing them here without
   re-measuring would be trading a verified balance for an opinion. */
const ADOPT_COST = [0, 350, 700, 1200, 1800, 2600];
const ADOPT_LEVEL = [0, 5, 12, 20, 28, 36];
/* Order matters here more than it looks.

   The shelf used to sit between the pets and the adopt card, which put
   the one thing this screen exists to let you do — bring another animal
   home — underneath nineteen trophy cards. On a phone that is most of a
   minute of scrolling past things you have already done to reach the
   thing you have not. The family comes first now, then who you could
   add to it, then what you have won. */
function renderFamily() {
  const pad = $('#familyPad');
  const ownedBreeds = SAVE.pets.map(p => p.breed);
  const nextIdx = SAVE.pets.length;
  const cost = ADOPT_COST[Math.min(nextIdx, ADOPT_COST.length - 1)];
  const need = ADOPT_LEVEL[Math.min(nextIdx, ADOPT_LEVEL.length - 1)];
  const canAdopt = nextIdx < BREEDS.length;

  pad.innerHTML = `
    <div class="sectitle"><h3>${T('fam_title')}</h3><span class="hint">${SAVE.pets.length}/${BREEDS.length}</span></div>
    ${SAVE.pets.map(p => {
    const active = p.id === (activePet() || {}).id;
    return `<button class="card petrow ${active ? 'active' : ''}" data-pet="${p.id}">
        <canvas data-body="${p.breed}" data-coat="${p.coat}" data-eye="${petEye(p)}" data-hat="${p.hat}" data-collar="${p.collar}" data-stage="${petStageIdx(p)}" width="68" height="68"></canvas>
        <span class="info" style="text-align:left">
          <span class="nm">${p.name}</span>
          <span class="br">${breedName(p.breed)} · ${stageName(p)} · ${T('ui_bond_l')} ${p.bond}</span>
          <span class="statPills">
            <span class="pill ${p.food > 55 ? 'ok' : p.food > 25 ? 'warn' : 'bad'}" title="${T('st_food')}">${IC.bowl}${Math.round(p.food)}</span>
            <span class="pill ${p.joy > 55 ? 'ok' : p.joy > 25 ? 'warn' : 'bad'}" title="${T('st_joy')}">${IC.heart}${Math.round(p.joy)}</span>
            <span class="pill ${p.clean > 55 ? 'ok' : p.clean > 25 ? 'warn' : 'bad'}" title="${T('st_clean')}">${IC.bath}${Math.round(p.clean)}</span>
          </span>
        </span>
        ${active ? `<span class="pill warn">${T('fam_active')}</span>` : `<span class="pill info">${IC.paw}</span>`}
      </button>`;
  }).join('')}

    ${canAdopt ? `
    <div class="card pad16" style="display:flex;flex-direction:column;gap:11px">
      <div class="sectitle"><h3>${T('fam_adopt')}</h3></div>
      <div class="grid3">
        ${BREEDS.map((b, i) => ownedBreeds.indexOf(i) >= 0 ? '' : `
          <button class="choice" data-adopt="${i}" style="padding:10px 6px">
            <canvas data-face="${i}" width="64" height="64"></canvas>
            <span class="nm" style="font-size:var(--t-small)">${breedName(i)}</span>
          </button>`).join('')}
      </div>
      <div style="display:flex;align-items:center;gap:8px;justify-content:center;font-size:var(--t-small);font-weight:700">
        ${SAVE.reached >= need
        ? `<span class="pill warn">${T('fam_cost', { n: cost })}</span>`
        : `<span class="pill bad">${IC.lock}${T('fam_locked', { n: need })}</span>`}
      </div>
    </div>` : ''}

    ${strayWallHtml()}

    ${shelfHtml()}

    ${storeLink() ? `<button class="btn ghost wide" id="famShare">${T('share_btn')}</button>` : ''}
  `;
  paintArtCanvases(pad);
  $$('[data-pet]', pad).forEach(b => b.addEventListener('click', () => openPetSheet(b.dataset.pet)));
  $$('[data-adopt]', pad).forEach(b => b.addEventListener('click', () => tryAdopt(+b.dataset.adopt, cost, need)));
  $$('[data-stray]', pad).forEach(b => b.addEventListener('click', () => { SFX.tap(); strayModal(strayOf(+b.dataset.stray), true); }));
  /* On the family page rather than in settings: what somebody wants to
     show a friend is the animals, and this is the page they are on when
     they are looking at them. Absent entirely until there is a listing
     to link to. */
  const sh = $('#famShare', pad);
  if (sh) sh.addEventListener('click', () => { SFX.tap(); sharePets(); });
}
function openPetSheet(id) {
  const p = SAVE.pets.find(x => x.id === id);
  if (!p) return;
  SFX.tap();
  const isActive = p.id === (activePet() || {}).id;
  const m = modal(`
    <canvas id="psArt" width="150" height="150" style="width:150px;height:150px;align-self:center"></canvas>
    <h2>${p.name}</h2>
    <p>${breedName(p.breed)} · ${stageName(p)}</p>
    <div class="goalItem">
      <!-- A slot, not a breed index. paintTile takes the board position
           and asks the cast which animal rides it, and the cast puts the
           player's own first — so once you own anything, breed 2 is not
           slot 2. This card said "Charges on Sable" beside a Beagle tile
           for every player with a pet, which is every player. favType()
           in 40-game.js carries the same warning in a comment; this is
           the place that had not read it. -->
      <canvas data-tile="${castSlot(p.breed)}" width="34" height="34"></canvas>
      <span class="t"><b>${T('fam_fav')}</b>${breedName(p.breed)}</span>
    </div>
    <div class="goalItem">
      <span style="width:32px;display:grid;place-items:center;color:var(--accent-strong)">${IC.sparkle}</span>
      <span class="t"><b>${abilityName(p)} · ${abilityPower(p)}</b>${abilityDesc(p)}</span>
    </div>
    <div class="goalItem">
      <span style="width:32px;display:grid;place-items:center;color:var(--rose)">${IC.heart}</span>
      <span class="t">${p.trait
        ? '<b>' + traitName(p.trait) + '</b>' + traitDesc(p.trait)
        : '<b>' + T('trait_none') + '</b>' + T('trait_pending', { n: TRAIT_AT_BOND, c: TRAIT_AT_CARE })}</span>
    </div>
    <div class="row">
      ${isActive ? '' : `<button class="btn primary" id="psActive">${T('fam_setactive')}</button>`}
      <button class="btn" id="psRename">${T('fam_rename')}</button>
    </div>
    <button class="btn wide" id="psGroom">${T('fam_groom')}</button>
    <button class="btn ghost wide" id="psClose">${T('close')}</button>
  `);
  const c = fitCanvas($('#psArt', m.el), 150, 150);
  c.translate(75, 20);
  drawBody(c, specOfPet(p), 68, { mouth: 'smile' });
  paintArtCanvases(m.el);
  $('#psGroom', m.el).addEventListener('click', () => { m.close(); groomSheet(p.id); });
  const act = $('#psActive', m.el);
  if (act) act.addEventListener('click', () => {
    SAVE.activePet = p.id; castChanged(); persist(true); m.close();
    renderFamily(); renderHome();
    petVoice(p, 1); toast(T('fam_active'), 'paw');
  });
  $('#psRename', m.el).addEventListener('click', () => { m.close(); renameSheet(p); });
  $('#psClose', m.el).addEventListener('click', m.close);
}
function renameSheet(p) {
  const m = modal(`
    <h2>${T('fam_rename')}</h2>
    <input class="field" id="rnField" maxlength="14" value="${p.name.replace(/"/g, '')}">
    <div class="row"><button class="btn ghost" id="rnCancel">${T('cancel')}</button>
    <button class="btn primary" id="rnOk">${T('ok')}</button></div>
  `);
  const f = $('#rnField', m.el);
  const okBtn = $('#rnOk', m.el);
  setTimeout(() => { f.focus(); f.select(); }, 120);
  /* nothing to save is not something to press */
  const sync = () => { okBtn.disabled = !cleanName(f.value); };
  f.addEventListener('input', sync);
  sync();
  const done = () => {
    const v = cleanName(f.value);
    if (!v) return;
    p.name = v;
    persist(true); m.close(); renderFamily(); renderHome();
  };
  okBtn.addEventListener('click', done);
  $('#rnCancel', m.el).addEventListener('click', m.close);
  f.addEventListener('keydown', e => { if (e.key === 'Enter') done(); });
}
function tryAdopt(breedIdx, cost, need) {
  if (SAVE.reached < need) { SFX.bad(); toast(T('fam_locked', { n: need }), 'lock'); return; }
  if (SAVE.coins < cost) { SFX.bad(); coinPurse(cost - SAVE.coins); return; }
  SFX.tap();
  customiseSheet(breedIdx, (coat, eye, name) => {
    SAVE.coins -= cost;
    track('adopt', { breed: breedIdx, owned: SAVE.pets.length });
    const p = makePet(breedIdx, coat, eye, name);
    /* what they arrived in is theirs, and the grooming shelf has to know
       it before it draws a price on the coat they are wearing */
    lookUnlock(breedIdx, coat, eye);
    SAVE.pets.push(p);
    /* the lane fills with your own: one fewer stranger on every board
       from here on, and this one wearing the coat you just picked */
    castChanged();
    persist(true);
    SFX.levelup();
    petVoice(p, 1.1);
    toast(T('fam_adopted', { name: p.name }), 'heart');
    const won = checkBadges();
    if (won.length) setTimeout(() => badgeModal(won), 700);
    renderFamily();
    syncPurse();
  });
}
/* shared coat/eye/name picker, used by adoption and, with `o`, by the
   card after the first win (maybeDress): what the pet wears now is
   chosen to start with, and the other button keeps it (`done` with kept) */
function customiseSheet(breedIdx, done, o) {
  o = o || {};
  let coat = o.coat || 0, eye = o.eye !== undefined ? o.eye : EYE_COLORS.findIndex(e => e.hex === BREEDS[breedIdx].eyes);
  if (eye < 0) eye = 0;
  const names = NAME_POOL[BREEDS[breedIdx].species];
  const m = modal(`
    <h2>${o.title || breedName(breedIdx)}</h2>
    <canvas id="csArt" width="144" height="144" style="width:144px;height:144px;align-self:center"></canvas>
    <div class="eyebrow">${T('onb_coat')}</div>
    <div class="choiceGrid" id="csCoats" style="grid-template-columns:repeat(3,1fr)"></div>
    <div class="eyebrow">${T('onb_eyes')}</div>
    <div class="swatches" id="csEyes"></div>
    <div class="eyebrow">${T('onb_name')}</div>
    <input class="field" id="csName" maxlength="14" placeholder="${T('onb_placeholder')}" value="${o.name || ''}">
    <div class="nameSuggest" id="csSuggest">${names.filter(n => n !== o.name).slice(0, 5).map(n => `<button data-n="${n}">${n}</button>`).join('')}</div>
    <div class="row"><button class="btn ghost" id="csCancel">${o.cancel || T('cancel')}</button>
    <button class="btn primary" id="csOk">${o.ok || T('onb_done')}</button></div>
  `, o.keepIsDone ? { dismissable: false } : undefined);
  /* The animal is a picture now, and a picture at size s spans .445 s
     above its origin to 1.01 s below and 1.15 s across (measured on all
     six breeds, 20 Dec 2026). Drawn at 64 from y 16, as the drawn pet
     was, its ears were cut 12px short at the top and the 60px under its
     paws were empty: a tester's screenshot of the card after the first
     win showed a small animal over a hole. At 92 from y 44 it runs 3px
     to 137px of a 144px box and 106px across. */
  const art = () => {
    const c = fitCanvas($('#csArt', m.el), 144, 144);
    c.translate(72, 44);
    drawBody(c, specOf(breedIdx, BREEDS[breedIdx].coats[coat], EYE_COLORS[eye].hex), 92, { mouth: 'smile' });
  };
  $('#csCoats', m.el).innerHTML = BREEDS[breedIdx].coats.map((co, i) => `
    <button class="choice ${i === coat ? 'on' : ''}" data-coat="${i}" style="padding:9px 4px">
      <canvas data-face="${breedIdx}" data-coat="${i}" width="46" height="46"></canvas>
      <span class="nm" style="font-size:var(--t-micro)">${loc(co)}</span>
    </button>`).join('');
  $('#csEyes', m.el).innerHTML = EYE_COLORS.map((e, i) =>
    `<button class="sw ${i === eye ? 'on' : ''}" data-eye="${i}" aria-label="${T('eye_' + e.id)}" title="${T('eye_' + e.id)}" style="background:${e.hex}"></button>`).join('');
  paintArtCanvases(m.el); art();
  $$('[data-coat]', m.el).forEach(b => b.addEventListener('click', () => {
    coat = +b.dataset.coat; SFX.tap();
    $$('[data-coat]', m.el).forEach(x => x.classList.toggle('on', x === b));
    art();
  }));
  $$('[data-eye]', m.el).forEach(b => b.addEventListener('click', () => {
    eye = +b.dataset.eye; SFX.tap();
    $$('[data-eye]', m.el).forEach(x => x.classList.toggle('on', x === b));
    art();
  }));
  $$('#csSuggest button', m.el).forEach(b => b.addEventListener('click', () => { $('#csName', m.el).value = b.dataset.n; SFX.tap(); }));
  $('#csCancel', m.el).addEventListener('click', () => { m.close(); if (o.keepIsDone) done(o.coat, o.eye, o.name, true); });
  $('#csOk', m.el).addEventListener('click', () => {
    const nm = cleanName($('#csName', m.el).value) || pick(names);
    m.close();
    done(coat, eye, nm);
  });
}
/* ---------------- being asked what you think ----------------

   A store listing with no ratings on it does not get installed, and a
   game that never asks does not get rated: the people who bother
   unprompted are overwhelmingly the ones who came to complain. This game
   had no prompt at all, which is not neutrality — it is a listing that
   scores worse than the game does.

   Three rules, and they are the whole difference between this and the
   thing everybody hates:

     ASK ONCE. Ever. Not once a version, not once a month. `rated.asked`
     is written the first time and never cleared, and there is no path
     through here that asks a second time.

     ASK AFTER A GOOD MOMENT, NOT DURING ONE. Three stars on a level they
     had not cleared before, fifteen levels in, on a save that has
     already seen a dozen clears. Somebody who has just lost is not being
     asked what they think of the game.

     ASK THE QUESTION FIRST. The two-step is not a trick to filter out
     bad reviews — anybody who wants to leave one can, from the listing,
     without this. It is that "would you rate us" and "how are you
     finding it" are different questions, and sending somebody who is not
     enjoying it to a five-star form is how you get a one-star answer to
     a question you did not ask.

   And it is switched off entirely until there is a listing to send
   anybody to. See STORE_LINKS. */
/* THE QUESTION IS NO LONGER A FILTER. It asked "how are you finding
   it?" and only "I am enjoying it" led to the store, which is review
   gating by name: Apple's 5.6.1 and Google's policy both refuse an app
   that sends only the happy players to rate it. Read in the 30 Oct 2026
   review. Now it asks the one thing it wants — a rating — and both
   answers are honoured the same way; the store's own form is where
   somebody unhappy says so. */
/* THE STORE'S OWN SHEET, WHERE THERE IS ONE. A rating that takes two
   taps and never leaves the game is given far more often than one that
   opens the store page — Meowdoku! carries 771 thousand of them — and
   the system decides itself whether to show it (Apple: three times a
   year at most), so there is no question of ours in front of it to gate
   anything. It is asked at a moment that is already good: a first
   three-star clear from level three, or a third nap put to bed. Once,
   and once more two months later for somebody still playing. */
function nativeReview() {
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  return P.InAppReview && P.InAppReview.requestReview ? P.InAppReview : null;
}
function maybeAskForAReview(why) {
  /* The app only. On the web this would be asking somebody playing in a
     browser to go and rate an Android app they have not installed, which
     is not a favour, it is a non sequitur. The share button below is
     different and stays: a link to the listing is a useful thing for a
     web player to send somebody. */
  if (!nativeShell()) return;
  if (!SAVE.rated) SAVE.rated = { asked: 0, said: 0 };
  const R = nativeReview();
  if (R) {
    const r = SAVE.rated;
    /* From the third level's three-star clear (reached 4), not the
       fifth's: on 17 Dec only 3 of 41 new players had got that far, so
       in two months almost nobody had been asked and the page still had
       no rating at all. */
    const ready = why === 'nap' ? (SAVE.nap && SAVE.nap.solved >= 3) : SAVE.reached >= 4;
    const again = r.asked && (r.n || 1) < 2 && now() - r.asked > 60 * DAY && SAVE.reached >= 25;
    if (!ready || (r.asked && !again)) return;
    r.asked = now(); r.n = (r.n || 0) + 1;
    persist(true);
    track('review_ask', { n: SAVE.reached, why: why || 'win', native: 1 });
    /* behind the win card's confetti, not on top of it */
    setTimeout(() => { try { R.requestReview(); } catch (e) { } }, 1600);
    return;
  }
  if (!storeLink()) return;
  if (SAVE.rated.asked) return;
  if (SAVE.reached < 15 || SAVE.stats.cleared < 12) return;
  SAVE.rated.asked = now();
  persist(true);
  track('review_ask', { n: SAVE.reached });
  /* behind the win card and its confetti, not on top of them */
  setTimeout(() => {
    const m = modal(`
      <span style="color:var(--accent-strong);width:48px;height:48px;align-self:center">${IC.star}</span>
      <h2>${T('rate_t')}</h2>
      <p style="color:var(--text-dim)">${T('rate_s')}</p>
      <button class="btn primary wide" id="rvYes">${T('rate_yes')}</button>
      <button class="btn ghost wide" id="rvNo">${T('rate_no')}</button>
    `);
    $('#rvYes', m.el).addEventListener('click', () => {
      SAVE.rated.said = 1; persist(true);
      track('review_yes');
      m.close();
      openStorePage();
    });
    $('#rvNo', m.el).addEventListener('click', () => {
      SAVE.rated.said = -1; persist(true);
      track('review_no');
      m.close();
      /* No form, no email, no "tell us more". Somebody who has just said
         they are not enjoying it has answered the question; asking them
         to write it down as well is asking for a favour immediately
         after being told no. */
      toast(T('rate_thanks'), 'heart');
    });
  }, 900);
}

/* The listing itself. A native in-app review sheet is better than this
   in every way — it never leaves the game — but it needs a plugin that
   is not installed, so it is tried by name first and this is what
   happens when it is not there. */
function openStorePage() {
  const url = storeLink();
  if (!url) return;
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  const R = P.InAppReview || P.RateApp || null;
  if (R && R.requestReview) { try { R.requestReview(); return; } catch (e) { } }
  try { window.open(url, '_blank', 'noopener'); } catch (e) { location.href = url; }
}

/* ---------------- telling somebody about it ----------------

   The room is the screenshot this game would be shared as — it is the
   one screen that is nobody else's, and a match-3 board is a match-3
   board. Sharing an image needs a filesystem plugin as well as a share
   one, and neither is installed; what is here is the sentence and the
   link, through whichever of the two share mechanisms the device has.

   Hidden, like the review prompt, until there is a link. */
function sharePets() {
  const url = storeLink();
  if (!url) return;
  const pet = activePet();
  const text = T('share_text', { name: (pet && pet.name) || T('brandSub') });
  track('share');
  const P = (window.Capacitor && window.Capacitor.Plugins) || {};
  if (P.Share && P.Share.share) {
    try { P.Share.share({ title: 'Pawtika', text: text, url: url }); return; } catch (e) { }
  }
  if (navigator.share) {
    navigator.share({ title: 'Pawtika', text: text, url: url }).catch(() => { });
    return;
  }
  /* Neither, which is most desktop browsers: put it on the clipboard and
     say so, rather than opening a sheet that is not there. */
  const line = text + ' ' + url;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(line).then(() => toast(T('share_copied'), 'check'), () => { });
  }
}

/* ---------------- grooming ----------------

   The picker above, minus the name and plus a price.

   It exists because eighteen coats and six eye colours have been in this
   game since the first week and a player sees three of the coats once,
   on the sheet that adopts the animal, and then never again. The room
   ran out of things to want in the fourth week; the animal never had
   any. This is the same art, sold.

   A locked colour is drawn, not hidden. Half the point of a shelf is
   seeing what is on it — and the preview is the animal you actually
   have, wearing the thing you are deciding about, which is the only
   honest way to sell a colour. */
function groomSheet(id) {
  const p = SAVE.pets.find(x => x.id === id);
  if (!p) return;
  SFX.tap();
  let coat = p.coat, eye = p.eye;
  const draw = () => `
    <h2>${T('groom_t')}</h2>
    <canvas id="grArt" width="150" height="150" style="width:150px;height:150px;align-self:center"></canvas>
    <p style="color:var(--text-dim)">${T('groom_s', { name: p.name })}</p>
    <div class="eyebrow">${T('onb_coat')}</div>
    <div class="choiceGrid" id="grCoats" style="grid-template-columns:repeat(3,1fr)">
      ${BREEDS[p.breed].coats.map((co, i) => {
        const own = coatOwned(p.breed, i);
        return `<button class="choice ${i === coat ? 'on' : ''}" data-coat="${i}" style="padding:9px 4px">
          <canvas data-face="${p.breed}" data-coat="${i}" width="46" height="46"></canvas>
          <span class="nm" style="font-size:var(--t-micro)">${loc(co)}</span>
          ${own ? '' : `<span class="pill warn" style="margin-top:3px">${T('fam_cost', { n: GROOM.coat })}</span>`}
        </button>`;
      }).join('')}
    </div>
    <div class="eyebrow">${T('onb_eyes')}</div>
    <div class="swatches" id="grEyes">
      ${EYE_COLORS.map((e, i) => `<button class="sw ${i === eye ? 'on' : ''} ${eyeOwned(i) ? '' : 'locked'}"
        data-eye="${i}" aria-label="${T('eye_' + e.id)}" title="${eyeOwned(i) ? T('eye_' + e.id) : T('eye_' + e.id) + ' · ' + T('fam_cost', { n: GROOM.eye })}"
        style="background:${e.hex}">${eyeOwned(i) ? '' : IC.lock}</button>`).join('')}
    </div>
    <button class="btn ghost wide" id="grClose">${T('close')}</button>`;

  const m = modal(draw());
  const wire = () => {
    const c = fitCanvas($('#grArt', m.el), 150, 150);
    c.translate(75, 20);
    /* the pet's own spec with the candidate colours dropped in, so the
       hat, the collar and the fact that they are still a kitten all
       survive the preview — this is the animal you have, not a stock one
       in the colour you are looking at */
    drawBody(c, Object.assign(
      specOf(p.breed, BREEDS[p.breed].coats[coat], EYE_COLORS[eye].hex),
      { hat: p.hat, collar: p.collar, stage: petStageIdx(p) }), 68, { mouth: 'smile' });
    paintArtCanvases(m.el);
    /* One handler for both rows: a colour is either already theirs, in
       which case it is worn now, or it is not, in which case it is
       bought and then worn. Nothing here has a separate buy button —
       tapping the thing you want is the whole interaction, and the price
       is on it before you tap. */
    const choose = (own, cost, set) => {
      if (!own) {
        if (SAVE.coins < cost) { SFX.bad(); coinPurse(cost - SAVE.coins); return; }
        SAVE.coins -= cost;
        SFX.coin();
      } else SFX.tap();
      set();
      p.coat = coat; p.eye = eye;
      lookUnlock(p.breed, coat, eye);
      /* the animal on the board wears what the animal upstairs wears */
      castChanged();
      persist(true); syncPurse();
      m.el.innerHTML = draw(); wire();
    };
    /* `button[data-coat]` and not `[data-coat]`: the swatch canvas inside
       each button carries the same attribute so paintArtCanvases can
       find it, and a bare attribute selector hands a click handler to
       both. On this sheet a click spends coins, so a listener that can
       fire twice for one tap is not a tidiness question. */
    $$('button[data-coat]', m.el).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.coat;
      choose(coatOwned(p.breed, i), GROOM.coat, () => { coat = i; });
    }));
    $$('button[data-eye]', m.el).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.eye;
      choose(eyeOwned(i), GROOM.eye, () => { eye = i; });
    }));
    $('#grClose', m.el).addEventListener('click', () => {
      m.close();
      renderFamily(); renderHome();
    });
  };
  wire();
}

const NAME_POOL = {
  cat: ['Biscuit', 'Olive', 'Pepper', 'Mochi', 'Saffron', 'Juniper', 'Tuna', 'Clove'],
  dog: ['Barley', 'Rusty', 'Maple', 'Otto', 'Pickle', 'Hazel', 'Bramble', 'Nugget']
};

/* ---------------- level intro / results ---------------- */
function goalLine(g) {
  if (g.kind === GK.SCORE) return T('goal_score', { n: fmt(g.need !== undefined ? g.need : g[2]) });
  const n = g.need !== undefined ? g.need : g[2];
  /* The breed goes inside the sentence, not after it. Glued on the end
     it reads "Collect 44 Marmalade" in English and "44 tane topla
     Marmelat" in Turkish, which is English word order wearing Turkish
     words. Each language orders its own sentence. */
  if (g.kind === GK.COLLECT)
    return T('goal_collect', { n, breed: castName(g.arg !== undefined ? g.arg : g[1]) });
  if (g.kind === GK.CRATE) return T('goal_crate', { n });
  if (g.kind === GK.MUD) return T('goal_mud', { n });
  if (g.kind === GK.BRAMBLE) return T('goal_bramble', { n });
  if (g.kind === GK.MOLE) return T('goal_mole', { n });
  if (g.kind === GK.RESCUE) return T('goal_rescue', { n });
  if (g.kind === GK.BONE) return T('goal_bone', { n });
  if (g.kind === GK.MOUSE) return T('goal_mouse', { n });
  return '';
}
function goalIconHtml(kind, arg) {
  if (kind === GK.COLLECT) return `<canvas data-tile="${arg}" width="34" height="34"></canvas>`;
  return `<canvas data-goalicon="${kind}" width="34" height="34"></canvas>`;
}
function paintGoalIcons(root) {
  $$('canvas[data-goalicon]', root).forEach(cv => {
    const px = 34;
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px / 2);
    const k = cv.dataset.goalicon;
    if (k === GK.CRATE) paintCrate(c, px * .9, 1);
    else if (k === GK.MUD) paintMud(c, px * .88, 1);
    else if (k === GK.BRAMBLE) { paintBramble(c, px * .9); paintBrambleOver(c, px * .9); }
    else if (k === GK.RESCUE) paintPup(c, px, 0);
    /* without this a molehill goal fell through to the star, and the lose
       card for level 76 read "★ 0 / 3" */
    else if (k === GK.MOLE) paintMole(c, px * .9, 2);
    else if (k === GK.BONE) paintBone(c, px * 1.25);
    else if (k === GK.MOUSE) paintMouse(c, px * 1.2);
    else { c.fillStyle = PAL.accent; c.save(); c.scale(px / 24, px / 24); c.translate(-12, -12); c.fill(new Path2D('m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4 6.2 20.5l1.1-6.5-4.7-4.6 6.5-.9z')); c.restore(); }
  });
}
/* The card is worth reading by level ten and is noise before it.

   A player opening this for the first time met a move budget, a collect
   goal, the pet's name, its ability, a blocker count, four perk chips,
   a charge line, a booster offer and a heart cost — about ten ideas,
   none of which mean anything yet, before a single swap. The steepest
   part of the whole game was minute one, and it was made of text.

   So the opening levels go straight to the board. The card starts
   carrying itself once the player has something to hang it on: the goal
   chips at 2, perks once a pet has a bond worth reading at 5, and the
   full card with its booster row from 8. Nothing is hidden that the
   player could act on — boosters below 8 are not yet owned, and the
   perks are applied whether or not the card lists them. */
const INTRO_FROM = 8;
/* the next gate whose chest has not been opened, at or after n */
function nextChest(n) {
  const g = Math.ceil(Math.max(1, n) / ECON.milestoneEvery) * ECON.milestoneEvery;
  return SAVE.stars[g] ? g + ECON.milestoneEvery : g;
}
/* what a chest holds, in words */
function chestLine(ch) {
  const b = BOOSTERS.find(x => x.id === ch.booster);
  return T('chest_holds', { c: ch.coins, t: ch.treats, b: goodName(b) });
}
/* what a run of n puts on the board, in words */
function runGiftLine(n, gate) {
  const g = winRunGifts(n, gate);
  if (!g.length) return T('run_gift_none');
  const rockets = g.filter(x => x === 'rocket').length, bombs = g.filter(x => x === 'bomb').length;
  if (bombs) return T('run_gift_rb', { r: rockets, b: bombs });
  return T(rockets === 1 ? 'run_gift_r1' : 'run_gift_r', { r: rockets });
}
/* one tile of the level card's start boosters: what it is, how many are
   owned, or its price when none are */
function preTileInner(id, on) {
  const b = BOOSTERS.find(x => x.id === id);
  const have = SAVE.boosters[id] || 0;
  return `<span class="pi">${IC[b.icon]}</span>
    ${on ? `<span class="ok">${IC.check}</span>` : have ? `<span class="ct num">${have}</span>` : `<span class="pp">${IC.coin}<span class="num">${b.cost}</span></span>`}
    <span class="pn">${goodName(b)}</span>`;
}
function preTileHtml(id) {
  return `<button class="preB" data-pre="${id}" aria-pressed="false" aria-label="${goodName(BOOSTERS.find(x => x.id === id))}">${preTileInner(id, false)}</button>`;
}
function preTileSet(t, on) {
  t.classList.toggle('on', on);
  t.setAttribute('aria-pressed', on ? 'true' : 'false');
  t.innerHTML = preTileInner(t.dataset.pre, on);
}
/* THE RESCUE CARD. A rescue is not a level to prepare for: no boosters,
   no goals to read, no heart. The animal, scared; what is happening to
   it in a line; and two buttons, the second of which walks past it —
   Royal Match offers the same skip on its King's Nightmare, and a
   danger a player may decline is one they come back to by choice. */
function openRescueIntro(n) {
  const kind = perilAt(n);
  const pet = activePet();
  const name = pet ? pet.name : '';
  SFX.tension(.5);
  const m = modal(`
    ${pet ? `<div class="winPet rescuePet ${kind}"><canvas data-body="${pet.breed}" data-coat="${pet.coat}"
      data-eye="${petEye(pet)}" data-hat="${pet.hat}" data-collar="${pet.collar}"
      data-stage="${petStageIdx(pet)}" data-scale="1.55" data-mouth="sad" data-mood="scared" width="132" height="132"></canvas></div>` : ''}
    <h2>${T(PERIL_TEXT[kind].title, { name: name })}</h2>
    <p style="color:var(--text-dim)">${T(PERIL_TEXT[kind].sub)}</p>
    <div class="row">
      <button class="btn ghost" id="rSkip">${T('rescue_skip')}</button>
      <button class="btn primary" id="rGo">${IC.heart}${T('rescue_go')}</button>
    </div>
  `);
  m.el.classList.add('rescueCard', kind);
  paintArtCanvases(m.el);
  $('#rGo', m.el).addEventListener('click', () => {
    m.close();
    track('rescue_start', { n: n, kind: kind });
    setScreen('game');
    startLevel(n, { perks: [] });
  });
  $('#rSkip', m.el).addEventListener('click', () => { m.close(); skipRescue(n); });
}
/* past it without playing: the lane moves on, the node keeps its face
   until the animal is saved (drawMapRescue, 50-room.js) */
function skipRescue(n) {
  track('rescue_skip', { n: n, kind: perilAt(n) });
  SAVE.reached = Math.max(SAVE.reached, n + 1);
  persist(true);
  if (SCREEN === 'game') { leaveLevel(); return; }
  if (SCREEN === 'home') renderHome();
  if (SCREEN === 'map') { mapLayout(); scrollMapToCurrent(true); }
  syncPurse();
}
function openLevelIntro(n) {
  heartTick();
  if (n !== DAILY_LEVEL && perilAt(n)) { openRescueIntro(n); return; }
  const def = levelDef(n);
  const pet = activePet();
  const perks = perksFor(pet);
  const chosen = {};
  if (SAVE.hearts <= 0 && !heartsInfinite() && !inOpening(n)) { noHeartsSheet(); return; }
  /* straight in, the first time through the opening levels. Everything
     the Start button does, in the same order — the heart is still spent,
     the screen still changes, and the level's own coach mark still
     runs. Skipping the card must not skip the level's cost. */
  if (n !== DAILY_LEVEL && n < INTRO_FROM && !SAVE.stars[n]) {
    if (!spendHeart(inOpening(n))) { noHeartsSheet(); return; }
    track('level_skip_intro', { n: n });
    syncPurse();
    setScreen('game');
    startLevel(n, { perks: perks });
    maybeTutorial(def);
    return;
  }

  /* every fifth level pays treats the first time, and used to do it
     without warning anyone it was going to */
  const firstTreats = (n !== DAILY_LEVEL && n % ECON.milestoneEvery === 0 && !SAVE.stars[n]) ? ECON.milestoneTreats : 0;
  /* a level not yet cleared and already tried: the second attempt is
     where being stuck starts, and three moves for a video is the help
     a stuck player actually wants (ADS.caps.retry) */
  const retryAd = n !== DAILY_LEVEL && !SAVE.stars[n] && ((SAVE.tries && SAVE.tries[n]) || 0) >= 1 && ADS.offer('retry');
  let adMoves = 0;
  /* Everyone else, on any level past the first few, is offered a rocket
     on the board for a video: the one card a winning player passes every
     time (ADS.caps.boost). Not alongside the three moves — one video
     button on a card, and the stuck player's is the better one. */
  const boostWanted = !retryAd && n !== DAILY_LEVEL && SAVE.reached >= 4;
  const boostAd = boostWanted && ADS.offer('boost');
  let adRockets = 0;

  const m = modal(`
    <div class="eyebrow">${chapterName(n)} · ${T('lvl_intro', { n })} · ${T('lvl_moves', { n: def.moves + (def.peril ? PERIL.moves : 0) + adaptMoves(n, def.moves, (SAVE.tries && SAVE.tries[n]) || 0) + (perks.reduce((a, p) => a + (p.id === 'moves' || p.id === 'bondmoves' || p.id === 'trait' ? p.v : 0), 0)) })}${SAVE.scores[n] ? ' · ' + T('map_best', { n: fmt(SAVE.scores[n]) }) : ''}${def.sig ? ' · ' + T('lvl_sig') : ''}</div>
    <h2>${T('lvl_goals')}</h2>
    ${def.gate ? `<div class="goalItem gateNote">
      <span style="width:32px;display:grid;place-items:center;color:var(--rose)">${IC.flame}</span>
      <span class="t"><b>${T('gate_t')}</b>${T('gate_s')}</span>
    </div>` : ''}
    ${n !== DAILY_LEVEL && def.gate && !SAVE.stars[n] ? (() => { const s = strayAt(n); return `<div class="goalItem strayNote">
      <canvas data-face="${s.breed}" data-coat="${s.coat}" width="44" height="44"></canvas>
      <span class="t"><b>${T('stray_gate_t')}</b>${T('stray_gate_s', { name: s.name })}</span>
    </div>`; })() : ''}
    ${def.peril && activePet() ? `<div class="goalItem rescueNote ${def.peril}">
      <span style="width:32px;display:grid;place-items:center;color:var(--sky, #3E9BD8)">${IC.heart}</span>
      <span class="t"><b>${T(PERIL_TEXT[def.peril].title, { name: activePet().name })}</b>${T(PERIL_TEXT[def.peril].sub)}</span>
    </div>` : ''}
    ${tierOf(n) && !SAVE.stars[n] ? `<div class="goalItem gateNote${isSuperHard(n) ? ' superNote' : ''}">
      <span style="width:32px;display:grid;place-items:center;color:var(${isSuperHard(n) ? '--plum' : '--rose'})">${IC.flame}</span>
      <span class="t"><b>${T(isSuperHard(n) ? 'super_t' : 'hard_t')}</b>${T('hard_s', { n: Math.round(((isSuperHard(n) ? ECON.superPay : ECON.hardPay) - 1) * 100) })}</span>
    </div>` : ''}
    ${n !== DAILY_LEVEL && !SAVE.stars[n] && SAVE.winRun > 0 ? `<div class="goalItem runNote">
      <span style="width:32px;display:grid;place-items:center;color:var(--rose)">${IC.flame}</span>
      <span class="t"><b>${T('run_on', { n: SAVE.winRun })}</b>${runGiftLine(SAVE.winRun, def.gate)}</span>
    </div>` : ''}
    ${firstTreats ? `<div class="goalItem runNote">
      <span style="width:32px;display:grid;place-items:center;color:var(--accent-strong)">${IC.gift}</span>
      <span class="t"><b>${T('chest_on_card')}</b>${chestLine(gateChest(n))}</span>
    </div>` : ''}
    <div class="goalList">
      ${def.goals.map(g => `<div class="goalItem">${goalIconHtml(g[0], g[1])}<span class="t"><b>${goalLine({ kind: g[0], arg: g[1], need: g[2] })}</b></span></div>`).join('')}
    </div>
    ${pet ? `
    <div class="goalItem" style="background:color-mix(in srgb,var(--accent) 10%, var(--surface-2))">
      <canvas data-face="${pet.breed}" data-coat="${pet.coat}" data-eye="${petEye(pet)}" data-hat="${pet.hat}" width="52" height="52"></canvas>
      <span class="t"><b>${pet.name} · ${abilityName(pet)} · ${abilityPower(pet)}</b>
      ${perks.length
        ? `<span class="perkchips">${perkChips(perks).map(x => `<span class="pill ok">${x}</span>`).join('')}</span>`
        : T('care_perks')}
</span>
    </div>` : ''}
    <div class="eyebrow">${T('lvl_boosters')}</div>
    <div class="preRow">${PRE_BOOSTERS.map(preTileHtml).join('')}</div>
    ${retryAd ? adCta('liAd', { moves: ADS.retryMoves }, T('ad_retry', { n: ADS.retryMoves })) : ''}
    ${boostAd ? adCta('liRocket', { rocket: 1 }, T('ad_rocket')) : ''}
    <div class="row sheetFoot">
      <button class="btn ghost" id="liCancel">${T('cancel')}</button>
      <button class="btn primary" id="liGo">${IC.heart}${T('lvl_start')}</button>
    </div>
  `);
  paintArtCanvases(m.el);
  paintGoalIcons(m.el);
  /* A start booster is picked by tapping it. One not owned shows its
     price, and the tap buys one with coins and picks it — the price was
     on the tile, so the tap is the decision; short of coins, the purse. */
  $$('[data-pre]', m.el).forEach(t => t.addEventListener('click', () => {
    const id = t.dataset.pre;
    if (chosen[id]) { chosen[id] = false; SFX.tap(); preTileSet(t, false); return; }
    if (!(SAVE.boosters[id] > 0)) {
      const b = BOOSTERS.find(x => x.id === id);
      if (SAVE.coins < b.cost) { SFX.bad(); coinPurse(b.cost - SAVE.coins); return; }
      SAVE.coins -= b.cost;
      SAVE.boosters[id] = (SAVE.boosters[id] || 0) + 1;
      persist(true); syncPurse(); SFX.coin();
      track('pre_buy', { id, n });
    } else SFX.tap();
    chosen[id] = true;
    preTileSet(t, true);
  }));
  const lia = $('#liAd', m.el);
  if (lia) lia.addEventListener('click', async () => {
    lia.disabled = true;
    if (!await ADS.show('retry')) { lia.disabled = false; SFX.bad(); return; }
    adMoves = ADS.retryMoves;
    adPayoff(lia, { moves: adMoves }, { note: T('ad_retry_on', { n: adMoves }) });
  });
  const bindRocket = lr => lr.addEventListener('click', async () => {
    if (adRockets) return;
    lr.disabled = true;
    if (!await ADS.show('boost')) { lr.disabled = false; SFX.bad(); return; }
    adRockets = 1;
    adPayoff(lr, { rocket: 1 }, { note: T('ad_rocket_on') });
  });
  if ($('#liRocket', m.el)) bindRocket($('#liRocket', m.el));
  else if (boostWanted) ADS.later('boost', () => {
    if (!m.el.isConnected || $('#liRocket', m.el) || $('#liAd', m.el)) return;
    const b = adCtaEl('liRocket', { rocket: 1 }, T('ad_rocket'));
    $('.sheetFoot', m.el).before(b);
    bindRocket(b);
  });
  $('#liCancel', m.el).addEventListener('click', m.close);
  let starting = false;
  $('#liGo', m.el).addEventListener('click', () => {
    /* hearts are the scarcest thing in the game; two taps in one frame
       used to cost two of them and start one level */
    if (starting) return;
    starting = true;
    if (!spendHeart(inOpening(n))) { m.close(); noHeartsSheet(); return; }
    const start = {};
    PRE_BOOSTERS.forEach(id => { if (chosen[id] && SAVE.boosters[id] > 0) { SAVE.boosters[id]--; if (id !== 'moves') start[id] = 1; } });
    if (PRE_BOOSTERS.some(id => chosen[id])) { persist(); track('pre_use', { n, ids: PRE_BOOSTERS.filter(id => chosen[id]).join('.') }); }
    m.close();
    syncPurse();
    setScreen('game');
    startLevel(n, { perks, extraMoves: (chosen.moves ? 5 : 0) + adMoves, adRockets, start });
    maybeTutorial(def);
  });
}
/* The one place money is asked for.

   Opened three ways and no others: the treat chip in the header, and the
   two moments the player has just been told no — out of moves near the
   end of a level, out of hearts. `why` is which of those it was, and it
   puts a line at the top saying what the treats would have done, because
   a store that opens without saying why it opened is an interruption.

   It charges only when a store is behind the build and has priced at
   least one product. Until then BILLING is not ready and this opens the
   sheet that says how treats are earned — the comment here used to say
   the prices still showed, after the code had stopped showing them. */
/* The coin purse: treats into coins, opened from the coin chip and from
   any purchase the player could not afford. A shortfall used to end in a
   toast saying so, which is a door with nothing behind it. */
/* `over`: opened from the out-of-moves card when the coins fall short,
   it queued behind a card that does not close by itself, and the tap on
   "+5 moves, 500 coins" did nothing a player could see — the same bug
   the treat store had and lost on 4 Oct 2026 (modal(), 00-util.js).
   Found 26 Nov 2026 while putting the wallet on that card. */
function coinPurse(need) {
  SFX.tap();
  track('purse_open', { need: need || 0 });
  const m = modal(`
    <span style="color:var(--accent-strong);width:48px;height:48px;align-self:center">${IC.coin}</span>
    <h2>${T('purse_t')}</h2>
    ${walletHtml()}
    ${need ? `<p><b style="color:var(--accent-strong)">${T('purse_need', { n: fmt(need) })}</b></p>` : ''}
    <p style="color:var(--text-dim)">${T('purse_s')}</p>
    ${COIN_PURSES.map(p => `
      <div class="offer">
        <span class="ot"><b><span class="reward" style="color:var(--accent-strong)">${IC.coin}${fmt(p.coins)}</span>${p.best ? ' ★' : ''}</b><small>${locText(p)}</small></span>
        <button class="btn sm" data-purse="${p.id}" data-cost-treats="${p.treats}">${IC.treat}${p.treats}</button>
      </div>`).join('')}
    <button class="btn primary wide" id="puOk">${T('ok')}</button>
  `, { over: true });
  syncWallets();
  $$('[data-purse]', m.el).forEach(b => b.addEventListener('click', () => {
    const p = COIN_PURSES.find(x => x.id === b.dataset.purse);
    if (SAVE.treats < p.treats) { SFX.bad(); m.close(); treatStore('coins', p.treats); return; }
    SAVE.treats -= p.treats;
    SAVE.coins += p.coins;
    persist(true);
    track('purse_buy', { id: p.id });
    SFX.coin();
    syncPurse();
    m.close();
    toast(T('purse_done', { n: fmt(p.coins) }), 'coin');
    if (SCREEN === 'shop') renderShop();
  }));
  $('#puOk', m.el).addEventListener('click', m.close);
}
function treatStore(why, need, done) {
  const live = BILLING.ready();
  track('store_open', { why: why || 'chip', live: live });
  /* No store, nothing to sell. Three priced rows that all answer "the
     shop is shut" is worse than no rows: the player taps one, is told
     no, and stops trusting the next thing the game offers. Until a
     billing plugin is installed this says where treats come from, which
     is true and useful, and asks for nothing. */
  if (!live) { earnTreatsSheet(why, need, done); return; }
  const j = jarState();
  const reason = why === 'continue' ? T('store_why_continue', { n: need || ECON.continueTreats })
    : why === 'coins' ? T('store_why_coins', { n: need || COIN_PURSES[0].treats })
    : why === 'hearts' ? T('store_why_hearts', { n: ECON.heartRefillTreats }) : '';
  /* A row is drawn only for a product the store has priced. The pocket
     pack was declared in Play and never in App Store Connect, and its
     row showed "about $1.99" beside four real prices and answered "the
     shop is shut" when tapped. A product the store has not described is
     one it will not sell, so it is not offered. */
  const tag = (sku, usd) => {
    const p = BILLING.price(sku, null);
    return p ? p : `<span style="opacity:.75">${T('store_about', { p: usd })}</span>`;
  };
  const row = (id, kind, title, sub, btn, on) => `
    <div class="offer"${on ? ' style="opacity:.6"' : ''}>
      <span class="ot"><b>${title}</b><small>${sub}</small></span>
      ${on ? `<span class="btn sm" style="pointer-events:none">${IC.check}</span>`
      : `<button class="btn sm" data-pay="${id}" data-kind="${kind}">${btn}</button>`}
    </div>`;

  const m = modal(`
    <span style="color:var(--plum);width:48px;height:48px;align-self:center">${IC.treat}</span>
    <h2>${T('store_t')}</h2>
    ${walletHtml()}
    ${reason ? `<p><b style="color:var(--accent-strong)">${reason}</b></p>` : ''}
    <p style="color:var(--text-dim)">${T('store_s')}</p>
    ${SAVE.starter && SAVE.starter.bought || !BILLING.prices[STARTER.sku] ? '' : `
    <div class="offer" style="background:color-mix(in srgb,var(--accent) 12%, var(--surface-2))">
      <span class="ot"><b>${T('store_starter_t')}</b>
        <small>${T('store_starter_s', { n: STARTER.treats, m: STARTER.boosters.moves, h: STARTER.boosters.hammer, s: STARTER.boosters.shuffle, i: durText(STARTER.infinite) })}</small></span>
      <button class="btn primary sm" data-pay="starter" data-kind="starter">${tag(STARTER.sku, STARTER.usd)}</button>
    </div>`}

    ${!j.fill ? '' : jarFull() && !BILLING.prices[JAR.sku] ? '' : jarFull()
      ? row('jar', 'jar', T('store_jar_t'), T('store_jar_full', { n: j.fill }),
        `${T('store_jar_open')} · ${tag(JAR.sku, JAR.usd)}`)
      /* A jar that is not full has no button on it.

         It had one, at the full price, which meant a player could pay
         $2.99 for the sixty-eight treats in it on a day the same $2.99
         would have bought a hundred and fifty a fortnight later. That is
         a worse deal than the smallest pack and it is only ever taken by
         somebody who did not do the arithmetic — which is the precise
         thing I said this file would not do. So it fills in public and
         sells nothing until it is worth buying. */
      : `<div class="offer" style="opacity:.7">
          <span class="ot"><b>${T('store_jar_t')}</b>
            <small>${T('store_jar_s', { n: j.fill, c: JAR.cap })}</small>
            <span style="display:block;height:5px;border-radius:3px;background:var(--surface-3);overflow:hidden;margin-top:5px">
              <span style="display:block;height:100%;width:${Math.round(j.fill / JAR.cap * 100)}%;background:var(--plum)"></span>
            </span></span>
        </div>`}

    ${TREAT_PACKS.filter(p => BILLING.prices[p.sku]).map(p => row(p.id, 'pack',
      T('store_pack', { n: p.treats }) + (p.best ? ' ★' : ''),
      (locText(p)) + (p.infinite ? ' · ' + T('inf_for', { t: durText(p.infinite) }) : ''), tag(p.sku, p.usd))).join('')}

    ${live ? `<button class="btn ghost wide" id="stRestore"
      style="font-size:var(--t-micro)">${T('store_restore')}</button>` : ''}
    <button class="btn primary wide" id="stOk">${T('ok')}</button>
  `, { over: true, onClose: done });

  /* Every button lands here, and the grant is on the far side of a
     receipt. There is no path through this function that adds a treat
     because a store was missing. */
  $$('[data-pay]', m.el).forEach(b => b.addEventListener('click', async () => {
    if (!live) { SFX.bad(); storeShut(); return; }
    const kind = b.dataset.kind;
    const id = b.dataset.pay;
    const sku = kind === 'pack' ? TREAT_PACKS.find(x => x.id === id).sku
      : kind === 'starter' ? STARTER.sku
      : JAR.sku;
    b.disabled = true;
    track('buy_try', { sku: sku });
    const r = await BILLING.buy(sku);
    b.disabled = false;
    if (!r.ok) {
      track('buy_fail', { why: r.why || 'unknown' });
      if (r.why === 'nostore') { storeShut(); return; }
      if (r.why === 'pending') { toast(T('store_pending'), 'treat'); return; }
      if (r.why !== 'cancelled') { SFX.bad(); toast(T('store_failed'), 'treat'); }
      return;
    }
    track('buy_ok', { sku: sku });
    /* grant, then close — the season book's button says why that way round */
    const got = grantPurchase(kind, id, r.receipt && r.receipt.transactionId);
    BILLING.settle(r.receipt);
    SFX.coin();
    syncPurse();
    m.close();
    toast(kind === 'starter' ? T('store_starter_thanks') : T('store_thanks', { n: got }), 'treat');
  }));
  /* The button called restore and then threw the answer away, which made
     it a button that did nothing at all — the store handed back a list
     of what it still held and nobody read it. It grants now, and it says
     which of the two things happened, because "nothing came back" is a
     result and a silent button is not. */
  const rs = $('#stRestore', m.el);
  if (rs) rs.addEventListener('click', async () => {
    rs.disabled = true;
    const r = await BILLING.restore();
    rs.disabled = false;
    const n = r.ok ? claimOutstanding(r.skus, r.receipts) : 0;
    /* and close every one of them, including any the save already held —
       those are the ones a kill left open after the treats were written */
    if (r.ok) BILLING.settleAll(r.receipts);
    syncPurse();
    if (n) { SFX.coin(); m.close(); toast(T('store_restored', { n: n }), 'check'); }
    else toast(T('store_restore_none'), 'treat');
  });
  $('#stOk', m.el).addEventListener('click', m.close);
}
/* What the treat sheet becomes while there is no till.

   Everything in here the player can act on today: play a level, take the
   walk, come back tomorrow. No prices, no buttons that refuse. */
function earnTreatsSheet(why, need, done) {
  const j = jarState();
  const reason = why === 'continue' ? T('store_why_continue', { n: need || ECON.continueTreats })
    : why === 'hearts' ? T('store_why_hearts', { n: ECON.heartRefillTreats }) : '';
  const line = (icon, text) => `
    <div class="goalItem">
      <span style="width:32px;display:grid;place-items:center;color:var(--plum)">${icon}</span>
      <span class="t">${text}</span>
    </div>`;
  const m = modal(`
    <span style="color:var(--plum);width:48px;height:48px;align-self:center">${IC.treat}</span>
    <h2>${T('earn_t')}</h2>
    ${walletHtml()}
    ${reason ? `<p><b style="color:var(--accent-strong)">${reason}</b></p>` : ''}
    <p style="color:var(--text-dim)">${T('earn_s')}</p>
    ${line(IC.paw, T('earn_walk'))}
    ${line(IC.star, T('earn_star'))}
    ${line(IC.gift, T('earn_gift'))}
    ${j.fill ? line(IC.treat, T('earn_jar', { n: j.fill, c: JAR.cap })) : ''}
    ${ADS.offer('treat') ? adCta('etAd', { treats: ADS.treatReward }, T('ad_daily', { n: ADS.treatReward })) : ''}
    <button class="btn primary wide" id="etOk">${T('ok')}</button>
  `, { over: true, onClose: done });
  /* Listed under the ways to earn rather than above them, because it is
     one: the difference is that it costs half a minute instead of a
     level. Only drawn when a video could actually be shown, which today
     is never — see 19-ads.js. */
  const etAd = $('#etAd', m.el);
  if (etAd) etAd.addEventListener('click', async () => {
    etAd.disabled = true;
    if (!await ADS.show('treat')) { etAd.disabled = false; SFX.bad(); return; }
    SAVE.treats += ADS.treatReward;
    persist(true);
    await adPayoff(etAd, { treats: ADS.treatReward });
    m.close();
  });
  $('#etOk', m.el).addEventListener('click', m.close);
}
/* Said plainly, in its own card, rather than as a disabled button with
   no explanation — which reads as a bug rather than as a fact. */
/* A modal opened while a sheet is already up joins a queue and waits its
   turn — which is right for a badge or a level-up, and wrong for an
   answer to something the player just tapped. This one is always an
   answer. Called from inside a sheet it was appearing behind that sheet,
   silently, and the player saw a button do nothing.

   So: a toast when there is something in front, and the full card when
   there is not. The toast layers above sheets, which is why the store
   already uses one to say a purchase failed. */
function storeShut() {
  if (sheetIsOpen()) { toast(T('store_shut_t'), 'lock'); return; }
  const m = modal(`
    <h2>${T('store_shut_t')}</h2>
    <p>${T('store_shut_s')}</p>
    <button class="btn primary wide" id="ssOk">${T('ok')}</button>`);
  $('#ssOk', m.el).addEventListener('click', m.close);
}

function noHeartsSheet() {
  track('hearts_empty', { n: SAVE.reached });
  /* The one place in this game that asks to send a notification, and the
     only moment the answer is obviously yes: the player has just been
     told they cannot play for two hours.

     It used to put the system's own dialog up the instant this sheet
     opened, with nothing in the game having said why. On Android that
     dialog is shown twice per install and never again, and a question
     nobody expected is a question people say no to. So the sheet
     carries the offer in its own words, once, and the system asks only
     after the player has pressed it. */
  const offer = NOTIFY.ready() && !SAVE.settings.notify && !SAVE.notifyAsked;
  const line = () => T('lvl_no_hearts_sub', { m: HEART_REFILL / MIN, t: fmtTime(heartsIn()) });
  let tick = null;
  const m = modal(`
    <span style="color:var(--rose);width:52px;height:52px;align-self:center">${IC.heart}</span>
    <h2>${T('lvl_no_hearts')}</h2>
    <p id="nhLine">${line()}</p>
    <div class="row rowWrap">
      <button class="btn ghost" id="nhWait">${T('lvl_wait')}</button>
      <button class="btn primary" id="nhBuy">${T('lvl_buy_hearts', { n: ECON.heartRefillTreats })}</button>
    </div>
    ${ADS.offer('heart') ? adCta('nhAd', { hearts: 1 }, T('ad_heart')) : ''}
    ${offer ? `<button class="btn wide" id="nhNotify" style="margin-top:4px">${T('nh_notify')}</button>` : ''}
    <button class="btn wide" id="nhNap" style="margin-top:4px">${IC.moon}${T('nap_hearts')}</button>
  `, { onClose: () => { if (tick) clearInterval(tick); onHeartArrived = () => { }; } });
  /* The wait was the only thing on offer here. Nap time costs no
     hearts, so the sheet that says "you cannot play" now also says what
     you can. */
  $('#nhNap', m.el).addEventListener('click', () => {
    m.close();
    const d = napDayState();
    openNap(napEntry(d.done ? 'l:' + napSave().no : 'd:' + dayNumber()));
  });
  const nb = $('#nhNotify', m.el);
  if (nb) nb.addEventListener('click', () => {
    nb.disabled = true;
    SAVE.notifyAsked = true;
    persist(true);
    NOTIFY.ask().then(ok => {
      NOTIFY.sync();
      if (ok) toast(T('nh_notify_ok'), 'heart');
      if (nb.isConnected) nb.remove();
    });
  });

  /* the number has to move, or waiting looks like nothing happening */
  heartClockStart();
  tick = setInterval(() => {
    const el = $('#nhLine', m.el);
    if (!el || !el.isConnected) { clearInterval(tick); return; }
    el.textContent = line();
  }, 1000);
  /* and when one lands, stop asking the player to buy what they have */
  onHeartArrived = () => {
    m.close();
    syncPurse();
    SFX.coin();
    toast(T('lvl_heart_back'), 'heart');
  };
  /* one heart for a video, three a day: enough to finish an evening,
     never a way to stop the meter meaning anything */
  const nad = $('#nhAd', m.el);
  if (nad) nad.addEventListener('click', async () => {
    nad.disabled = true;
    if (!await ADS.show('heart')) { nad.disabled = false; SFX.bad(); return; }
    if (SAVE.hearts < HEART_MAX) SAVE.hearts++;
    if (SAVE.hearts >= HEART_MAX) SAVE.heartAt = now();
    persist(true);
    await adPayoff(nad, { hearts: 1 }, { note: T('lvl_heart_back') });
    m.close();
  });
  $('#nhWait', m.el).addEventListener('click', m.close);
  $('#nhBuy', m.el).addEventListener('click', () => {
    if (SAVE.treats < ECON.heartRefillTreats) { SFX.bad(); treatStore('hearts'); return; }
    SAVE.treats -= ECON.heartRefillTreats;
    track('hearts_refill', { n: SAVE.reached });
    SAVE.hearts = HEART_MAX;
    SAVE.heartAt = now();
    persist(true);
    SFX.coin();
    syncPurse();
    m.close();
  });
}
/* THE WIN IS WRITTEN WHEN IT HAPPENS.

   Everything a clear earns — the stars, the next level, the coins, the
   heart back — used to be written by showWin, which runs after the
   finale: the leftover moves going off as fireworks, a second volley
   of specials, the cascades after them. That is four or five seconds on
   a level finished with moves to spare, and checkEnd had already thrown
   away the snapshot that would have resumed it. Killed in that window
   (swiped away, a call, the OS reclaiming memory) the level came back
   uncleared with its heart spent. Tested on 30 Sep 2026: win, kill
   during the fireworks, relaunch — no stars, level locked.

   So checkEnd commits the result the moment the goal is met, with the
   score and stars as they stand, and persists it. The finale can only
   add to it: settleWin, called by the card, tops up whatever the extra
   score earned — a third star, the coins that go with it — and nothing
   is ever paid twice, because the committed result sits on G and in
   SAVE.unshownWin until the card has been drawn. */
function commitWin() {
  if (G.won) return G.won;
  if (G.n === DAILY_LEVEL) {
    /* the walk's star for the house is paid here, not in dailyDone:
       the save sits under the house project and does not call up */
    const daily = dailyDone(G.score);
    if (daily.first) addHomeStars(1, 'daily');
    G.won = { daily };
    return G.won;
  }
  const n = G.n;
  const stars = Math.max(1, G.starsEarned);
  const first = !SAVE.stars[n];
  const prev = SAVE.stars[n] || 0;
  SAVE.stars[n] = Math.max(prev, stars);
  /* A level you have three-starred still has a number on it worth
     beating. Without somewhere to put that number, the only reason to
     replay was to farm coins — which is the least interesting reason. */
  const prevBest = SAVE.scores[n] || 0;
  const newBest = G.score > prevBest;
  if (newBest) SAVE.scores[n] = G.score;
  SAVE.reached = Math.max(SAVE.reached, n + 1);
  SAVE.stats.cleared++;
  /* Stamps for the season book. Only a level that had not been cleared
     before pays the gate bonus, and a replay pays nothing at all — the
     book is for getting further, and a track farmable on level three
     would be a track finished on the first evening. */
  if (first) {
    SAVE.winRun = (SAVE.winRun || 0) + 1;
    passStamp('clear');
    if (stars >= 3) passStamp('threeStar');
    if (isGate(n)) passStamp('gate');
    /* and the one good moment in the game worth asking a favour after */
    if (stars >= 3) maybeAskForAReview();
  }

  /* A heart back for clearing it.

     A heart was spent on every attempt, won or lost, and nothing gave it
     back. Played out as a first session — five levels, two and a half
     minutes — that put a new player at zero hearts and a twenty-five
     minute wait, and it did that whether they were good at the game or
     not. Somebody who cleared all five was locked out exactly as fast as
     somebody who failed all five.

     That is not what the meter is for. Hearts are a brake on repeated
     failure; every game in this genre takes a life for losing and none
     of them charges for winning. So winning returns it, and the meter
     only ever counts levels that beat you.

     The clock only restarts from a full purse, so a refund must not move
     it — otherwise clearing a level while waiting would push the next
     free heart further away. */
  returnHeart();
  /* A cleared level paid its full reward every time it was cleared, so
     the fastest coins in the game were on whichever early level you
     could three-star in ninety seconds — and a currency you can farm is
     not a currency. First clear pays in full; going back pays a tenth,
     or a quarter if you actually beat the number you left there. */
  const base = Math.round((ECON.winBase + stars * ECON.winPerStar
    + Math.floor(G.score / ECON.winPerScore)) * traitCoinScale(activePet()));
  /* a hard level pays half again the first time: warned about and paid
     for, it is a challenge rather than a wall (isHard) */
  const rate = first ? (isSuperHard(n) ? ECON.superPay : isHard(n) ? ECON.hardPay : 1) : (newBest ? ECON.replayBestRate : ECON.replayRate);
  const coins = tunePay('coin', Math.max(first ? 0 : 1, Math.round(base * rate)));
  let treats = 0;
  if (stars === 3 && prev < 3) treats += tunePay('treat', isGate(n) ? ECON.threeStarTreatsGate : ECON.threeStarTreats);
  /* the chest at a gate: its treat is counted on the card like any other,
     its coins and booster are shown when it opens, after the card */
  const chest = first && n % ECON.milestoneEvery === 0 ? gateChest(n) : null;
  if (chest) {
    treats += chest.treats;
    SAVE.coins += chest.coins;
    SAVE.boosters[chest.booster] = (SAVE.boosters[chest.booster] || 0) + 1;
  }
  /* and the jar takes its couple, on a replay as well: it is the one
     thing in the economy that is paid for time rather than progress,
     which is exactly why it is the offer I trust */
  const jarFilled = jarAdd();
  SAVE.coins += coins;
  SAVE.treats += treats;
  const pet = activePet();
  const bondXp = 2 + stars;
  const grew = pet ? addBond(pet, bondXp) : false;
  if (pet) { pet.joy = clamp(pet.joy + 6, 0, 100); pet.energy = clamp(pet.energy - 5, 0, 100); }
  persist(true);
  /* the house project's stars (52-project.js): a first clear only, priced by the tier */
  const homeStars = first ? starsForLevel(n) : 0;
  addHomeStars(homeStars, 'level');
  G.won = { n, stars, first, prev, prevBest, newBest, coins, treats, chest, jarFilled, grew, bondXp, homeStars, score: G.score, rate };
  SAVE.unshownWin = n;
  persist(true);
  return G.won;
}
/* what the fireworks added, paid on top of what was committed */
function settleWin() {
  const w = commitWin();
  const n = w.n;
  const stars = Math.max(1, G.starsEarned);
  if (stars > w.stars) {
    SAVE.stars[n] = Math.max(SAVE.stars[n] || 0, stars);
    if (stars >= 3 && w.stars < 3) {
      if (w.prev < 3) {
        const t = tunePay('treat', isGate(n) ? ECON.threeStarTreatsGate : ECON.threeStarTreats);
        w.treats += t; SAVE.treats += t;
      }
      if (w.first) { passStamp('threeStar'); maybeAskForAReview(); }
    }
    w.stars = stars;
  }
  if (G.score > w.score) {
    if (G.score > (SAVE.scores[n] || 0)) SAVE.scores[n] = G.score;
    const newBest = G.score > w.prevBest;
    const rate = w.first ? 1 : (newBest ? ECON.replayBestRate : ECON.replayRate);
    const base = Math.round((ECON.winBase + stars * ECON.winPerStar
      + Math.floor(G.score / ECON.winPerScore)) * traitCoinScale(activePet()));
    const coins = tunePay('coin', Math.max(w.first ? 0 : 1, Math.round(base * rate)));
    if (coins > w.coins) { SAVE.coins += coins - w.coins; w.coins = coins; }
    w.newBest = newBest;
    w.score = G.score;
  }
  SAVE.unshownWin = 0;
  persist(true);
  return w;
}
function showWin() {
  const n = G.n;
  say(T('a11y_cleared', { stars: Math.max(1, G.starsEarned) }), true);
  /* the daily walk is not a numbered level: no stars ledger, no unlock */
  if (n === DAILY_LEVEL) { showDailyResult(true); return; }
  const w = settleWin();
  const { stars, first, prevBest, newBest, coins, treats, chest, jarFilled, grew, bondXp, homeStars } = w;
  const pet = activePet();
  /* Badges earned by this clear go on this card, as one line. They were
     their own sheet behind it, and on a first session that was nine
     extra cards in thirteen levels — played on a phone, 30 Sep 2026 —
     each one a tap between the player and the next board. The shelf on
     the family page still shows them in full. */
  const wonBadges = checkBadges();
  const badgeCoins = wonBadges.reduce((a, b) => a + (b.coins || 0), 0);
  const badgeTreats = wonBadges.reduce((a, b) => a + (b.treats || 0), 0);

  /* THE FIRST FIVE CARDS SAY THREE THINGS.

     Level 1's card, read on 22 Dec 2026: three stars, coins, a house
     star, bond points, and "For the shelf: First one home, Perfectionist,
     One good move +85" — four kinds of reward and a shelf nobody had
     been shown, at the first win of a first sitting. Until level 5 a
     first clear shows the stars, the coins and the star for the house,
     which is the one the room is about to ask for (maybeMeetHome).
     Nothing is withheld: bond and badges are paid as before and the
     purse in the top bar counts them; they are only not itemised. */
  const plain = first && n > 0 && n <= 5;
  const m = modal(`
    ${pet ? `<div class="winPet"><canvas data-body="${pet.breed}" data-coat="${pet.coat}"
      data-eye="${petEye(pet)}" data-hat="${pet.hat}" data-collar="${pet.collar}"
      data-stage="${petStageIdx(pet)}" data-scale="1.55" data-mouth="open" data-mood="happy" width="116" height="116"></canvas></div>` : ''}
    <div class="starsRow">${[0, 1, 2].map(i => `<span class="s" data-i="${i}">${i < stars ? IC.star : IC.starOut}</span>`).join('')}</div>
    <h2>${G.def && G.def.peril && pet ? T('rescue_saved', { name: pet.name }) : T('win_t')}</h2>
    <p>${T('lvl_intro', { n })} · <span class="num" id="wScore">0</span></p>
    ${newBest && prevBest ? `<p style="color:var(--accent-strong)"><b>${T('win_new_best')}</b></p>`
      : prevBest ? `<p style="color:var(--text-dim)">${T('map_best', { n: fmt(prevBest) })}</p>` : ''}
    <div class="rewardRow">
      <span class="reward" id="wCoins" style="color:var(--accent-strong)">${IC.coin}<span class="num">+${coins}</span></span>
      ${treats ? `<span class="reward" style="color:var(--plum)">${IC.treat}+${treats}</span>` : ''}
      ${homeStars ? `<span class="reward homeStar"><span class="pstar" aria-hidden="true"></span>+${homeStars}</span>` : ''}
      ${plain ? '' : `<span class="reward" style="color:var(--sage)">${IC.paw}+${bondXp} ${T('win_bond')}</span>`}
    </div>
    ${homeStars ? `<p class="winHome">${T('win_home', { n: homeStars })}</p>` : ''}
    ${evOpen() && G.n > 0 && !plain ? (() => { const st = evState(); const nx = evCollectNext(st); return `<p class="winEvent">${T('ev_collect_t', { breed: breedName(evBreed(st.week)) })}: <b class="num">${Math.min(st.got, nx.need)} / ${nx.need}</b>${evRaceOn() && !st.raced ? ' · ' + T('ev_race_t') + ': <b class="num">' + st.run + ' / ' + EV_RACE.need + '</b>' : ''}</p>`; })() : ''}
    ${first && coins > 0 && ADS.offer('double') ? adCta('wDouble', { coins: coins * 2, treats: 1 }, T('ad_double', { n: coins * 2 }), '×3') : ''}
    ${wonBadges.length && !plain ? `<div class="goalItem winBadges"><span class="rosette fam-${wonBadges[0].fam}">${IC[wonBadges[0].icon] || IC.crown}</span>
      <span class="t"><b>${T('win_badges', { names: wonBadges.map(badgeName).join(', ') })}</b></span>
      <span class="pill warn">${badgeCoins ? '+' + badgeCoins : ''}${badgeTreats ? ' +' + badgeTreats + IC.treat : ''}</span></div>` : ''}
    ${jarFilled && jarFull() ? `<div class="offer">
      <span class="ot"><b>${T('store_jar_t')}</b>
        <small>${T('store_jar_full', { n: jarState().fill })}</small></span>
      <button class="btn sm" id="wJar">${T('store_jar_open')}</button>
    </div>` : ''}
    <div class="row">
      <button class="btn ghost" id="wMap">${T('to_map')}</button>
      <button class="btn primary" id="wNext">${T('keep_going')}</button>
    </div>
  `, { dismissable: false, onClose: () => { closedByHand = true; } });
  let closedByHand = false;
  paintArtCanvases(m.el);
  const wd = $('#wDouble', m.el);
  if (wd) wd.addEventListener('click', async () => {
    wd.disabled = true;
    if (!await ADS.show('double')) { wd.disabled = false; SFX.bad(); return; }
    /* three times the level's coins in all, and a treat: twice the coins
       was taken twice in fifteen offers (ADS.caps, 1.5) */
    SAVE.coins += coins * 2;
    SAVE.treats += 1;
    persist(true);
    /* the coins on the card itself go from what the level paid to three
       times it, as the flying ones land there */
    const wc = $('#wCoins', m.el);
    adPayoff(wd, { coins: coins * 2, treats: 1 }, { to: { coin: wc } });
    if (wc) countUp($('.num', wc), coins, coins * 3, 900, 420, v => '+' + fmt(v), () => wc.classList.add('adTripled'));
  });
  const wj = $('#wJar', m.el);
  if (wj) wj.addEventListener('click', () => { SFX.tap(); treatStore(); });
  $$('.starsRow .s', m.el).forEach((s, i) => {
    if (i < stars) setTimeout(() => { s.classList.add('pop'); SFX.star(i); }, 220 + i * 260);
    else s.classList.add('pop');
    if (i < stars) s.style.color = 'var(--accent)'; else s.style.color = 'var(--text-faint)';
  });
  /* The card used to open with the final score already printed and a
     body drawn once and left there. The number counts up now, over the
     time the stars take to land, and the animal jumps once the last one
     is in — the card answers the win instead of filing it. */
  const scoreEl = $('#wScore', m.el);
  const petCv = $('.winPet canvas', m.el);
  const tally = 220 + stars * 260 + 120;
  if (scoreEl && !reduceMotion()) {
    const t0 = performance.now();
    const tick = t => {
      const k = clamp((t - t0) / tally, 0, 1);
      scoreEl.textContent = fmt(G.score * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && scoreEl.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  } else if (scoreEl) scoreEl.textContent = fmt(G.score);
  if (petCv) setTimeout(() => { petCv.classList.add('hop'); const p2 = activePet(); if (p2) petVoice(p2, 1.15); }, tally);

  /* Whatever the win also earned — a stage, a badge — waits behind this
     card and shows when it closes. "Carry on" used to start the next
     level the moment the card went, so the badge for level one came up
     over the board of level two, and a stage-up modal could arrive with
     a cascade running underneath it. The next level starts when the
     shelf is clear. */
  const goOn = () => {
    /* once, after the second level: home first (meetHome, above) */
    if (meetHomeDue(n)) { meetHome(n); return; }
    gameLoopStop();
    setScreen('map');
    mapLayout();
    const start = () => { if (sheetIsOpen()) setTimeout(start, 140); else setTimeout(() => openLevelIntro(SAVE.reached), 200); };
    setTimeout(start, 120);
  };
  /* the break, if one is due, falls between this card and wherever the
     player was going: ADS.breakAfterWin holds every rule */
  let leaving = false;
  const off = fn => async () => {
    if (leaving) return;
    leaving = true;
    m.close();
    if (G.n !== DAILY_LEVEL) await ADS.breakAfterWin(G.n, !!(chest || grew));
    fn();
  };
  $('#wMap', m.el).addEventListener('click', off(leaveLevel));
  $('#wNext', m.el).addEventListener('click', off(goOn));
  syncPurse();
  /* queued now, not on a timer: a timer that fires after the player has
     already pressed Carry on lands on the wrong screen. Queued as the
     call rather than as the sheet, so the stage-up's fanfare and sparks
     start when it takes the screen and not under this card. */
  /* and only if this card was closed by one of its own buttons: a
     harness that pulls the veil out of the document leaves the queue
     holding a sheet that would otherwise surface behind whatever
     closes next */
  const later = fn => modalQueue.push(() => { if (closedByHand) fn(); });
  if (chest) later(() => chestModal(chest));
  if (first && isGate(n)) later(() => { track('stray', { k: chapterIdx(n) }); strayModal(strayAt(n)); });
  if (grew) later(() => stageUpModal(pet));
}
/* The chest, opened. Shut for a beat and shaking, then open with what
   was in it: the half second of not knowing is most of what a chest is. */
function strayWallHtml() {
  const home = straysHome();
  const nextK = home.length ? home[home.length - 1] + 1 : 0;
  const next = strayOf(strayHome(nextK) ? nextK + 1 : nextK);
  return `
    <div class="sectitle"><h3>${T('fam_friends')}</h3><span class="hint">${home.length}</span></div>
    <div class="strayWall">
      ${home.map(k => { const s = strayOf(k); return `<button class="stray" data-stray="${k}">
        <canvas data-face="${s.breed}" data-coat="${s.coat}" width="54" height="54"></canvas><span>${s.name}</span></button>`; }).join('')}
      <div class="stray waiting"><span class="q">?</span><span>${T('fam_friends_next', { n: next.gate })}</span></div>
    </div>`;
}
/* The card for an animal come home: who, from where, and what it did
   next. Opened after a gate's chest, and again from the wall. */
function strayModal(s, again) {
  if (!again) { SFX.levelup(); buzz(HAP.win); }
  const m = modal(`
    <div class="winPet"><canvas data-body="${s.breed}" data-coat="${s.coat}" data-stage="0" data-scale="1.55"
      data-mouth="open" data-mood="happy" width="116" height="116"></canvas></div>
    <div class="eyebrow">${chapterName(s.gate)}</div>
    <h2>${T('stray_home_t', { name: s.name })}</h2>
    <p>${locText(s.tale.home).split('{name}').join(s.name)}</p>
    <p style="color:var(--text-faint);font-size:var(--t-small)">${T('stray_wall', { n: straysHome().length })}</p>
    <button class="btn primary wide" id="stOk">${again ? T('close') : T('stray_ok')}</button>
  `);
  paintArtCanvases(m.el);
  $('#stOk', m.el).addEventListener('click', m.close);
}
function chestModal(ch) {
  const b = BOOSTERS.find(x => x.id === ch.booster);
  const m = modal(`
    <div class="chestPop"><canvas id="chCv" width="150" height="130"></canvas></div>
    <h2>${T('chest_t')}</h2>
    <div class="rewardRow chestLoot" style="opacity:0">
      <span class="reward" style="color:var(--accent-strong)">${IC.coin}+${ch.coins}</span>
      <span class="reward" style="color:var(--plum)">${IC.treat}+${ch.treats}</span>
      <span class="reward" style="color:var(--sage)">${IC[b.icon]}${goodName(b)}</span>
    </div>
    <p style="color:var(--text-dim)">${T('chest_next', { n: ECON.milestoneEvery })}</p>
    ${ADS.offer('chest') ? adCta('chAd', { coins: ch.coins, treats: ch.treats }, T('ad_twice'), '×2') : ''}
    <button class="btn primary wide" id="chOk">${T('ok')}</button>
  `);
  const cha = $('#chAd', m.el);
  if (cha) cha.addEventListener('click', async () => {
    cha.disabled = true;
    if (!await ADS.show('chest')) { cha.disabled = false; SFX.bad(); return; }
    SAVE.coins += ch.coins; SAVE.treats += ch.treats;
    persist(true);
    adPayoff(cha, { coins: ch.coins, treats: ch.treats }, { note: T('ad_twice_done') });
  });
  const cv = $('#chCv', m.el);
  const draw = (open, wob) => {
    const c = fitCanvas(cv, 150, 130);
    if (!c) return;
    c.clearRect(0, 0, 150, 130);
    c.save(); c.translate(75, 118); c.rotate(wob || 0); drawChest(c, 0, 0, 96, open); c.restore();
  };
  draw(false, 0);
  const t0 = performance.now(), shake = reduceMotion() ? 0 : 700;
  const tick = t => {
    if (!cv.isConnected) return;
    const k = t - t0;
    if (k < shake) { draw(false, Math.sin(k / 38) * .08 * (1 - k / shake)); requestAnimationFrame(tick); return; }
    draw(true, 0);
    SFX.win();
    buzz(HAP.win);
    const loot = $('.chestLoot', m.el);
    if (loot) { loot.style.transition = 'opacity .35s'; loot.style.opacity = '1'; }
  };
  requestAnimationFrame(tick);
  syncPurse();
  $('#chOk', m.el).addEventListener('click', m.close);
}
function showLose() {
  /* the weekend run broke on this loss: said once, on the card that caused it */
  if (SAVE.events && SAVE.events.broke) { SAVE.events.broke = false; setTimeout(() => toast(T('ev_race_lost'), 'flame'), 600); }
  say(T('a11y_failed'), true);
  if (G.n === DAILY_LEVEL) { showDailyResult(false); return; }
  const pet = activePet();
  /* What was left, rather than what was asked for.

     "You needed 6 mud" reads exactly the same at 34 of 40 as it does at
     2 of 40, and the difference between those two is the whole of
     whether the level is worth another heart. The card carried the ask
     and threw the progress away at the one moment a player is deciding
     whether to come back — so it shows the count it showed all level,
     and says so out loud when the answer was nearly yes. */
  const short = G.goals
    .map(g => {
      /* judged the way goalsMet judges it, or a bramble that grew back
         after the counter was full shows a finished bar on a lost level */
      let have = g.kind === GK.SCORE ? G.score : g.have;
      if (g.kind === GK.BRAMBLE) have = Math.max(0, g.need - brambleCount(G.B));
      return { g, have: Math.min(have, g.need) };
    })
    .filter(x => x.have < x.g.need);
  const close = short.length > 0 && short.every(x => x.have / x.g.need >= .8);
  /* Whether the level is worth carrying on with, which is a different
     question from whether the card should say "so close" — that one is
     about every goal being nearly done, this one is about the board as a
     whole. Five more moves finishes a board at eight tenths. It does not
     finish one at two, and offering it there sells a player a level that
     was already lost. They find that out after paying, once, and then
     the button is dead for the rest of the game. So below the line the
     card does not carry the offer at all. */
  const done = G.goals.reduce((a, g) => {
    const have = g.kind === GK.SCORE ? G.score
      : g.kind === GK.BRAMBLE ? Math.max(0, g.need - brambleCount(G.B)) : g.have;
    return a + Math.min(1, have / g.need);
  }, 0) / Math.max(1, G.goals.length);
  const worthCarryingOn = done >= ECON.continueAt;
  /* The subtitle used to read the shortfall back as a sentence:
     "You needed Walk 2 home, Score 9500." Goal lines are written as
     instructions — "Walk 2 home", "Collect 44 Sable" — and an
     instruction does not survive being used as a noun halfway through
     somebody else's sentence, in either language. It was also saying
     exactly what the list underneath says, only without the progress
     bars, which are the part worth reading. So it is a label now. */
  /* The goal that fell furthest short says what to do differently next
     time. A lost level used to end in a list of numbers and a kind word;
     nothing on the card told a player *why*, which is the difference
     between "I made a mistake" and "the game cheated". One line, by the
     kind of goal, in the reference sheet's own voice. */
  const worst = short.slice().sort((a, b) => (a.have / a.g.need) - (b.have / b.g.need))[0];
  const tip = G.perilLost ? T(perilText('tip')) : worst ? T('lose_tip_' + worst.g.kind) : '';
  /* the peril won, not the moves: the card says so, and the carry-on pushes it back */
  const carryLbl = G.perilLost ? T(perilText('carry')) : '+' + ECON.continueMoves + ' ' + T('lose_moves');
  /* the first carry-on at its price, the second at the higher one */
  const price = (G.extras || 0) === 0 ? ECON.continueTreats : ECON.continueTreats2;
  const coinPrice = (G.extras || 0) === 0 ? ECON.continueCoins : ECON.continueCoins2;
  const short2 = SAVE.treats < price;
  /* A new level lost ends the run, and the card says so before the
     player chooses, because the carry-on is what keeps it: the run is
     put down now and picked back up if they carry on. Put down rather
     than left standing, so a player who closes the app on this card has
     lost it the way everybody else does. */
  if (!SAVE.stars[G.n] && SAVE.winRun > 0) {
    G.runAtRisk = SAVE.winRun;
    SAVE.winRun = 0;
    persist(true);
  }
  const keepRun = () => { if (G.runAtRisk) { SAVE.winRun = G.runAtRisk; G.runAtRisk = 0; persist(true); } };
  /* THE OFFER LEADS THE CARD, by the owner's call (4 Oct 2026).

     It used to sit under the two buttons as a quiet dashed row with a
     grey Buy on it, below a large orange Try again — deliberately, so
     that the loudest thing on a lost level was not a price. That is a
     defensible card and it is also the one place in the game where a
     player has both the wish and the reason to spend, and it was the
     quietest thing on the screen. The carry-on is first now and takes
     the accent; Try again keeps its place and loses the colour. What
     keeps it honest has not moved: it is only drawn at half the goal or
     better (ECON.continueAt), the price is on the button, and the free
     ways out are beside it. */
  const offered = (G.extras || 0) < 2 && worthCarryingOn;
  const m = modal(`
    ${pet ? `<div class="winPet"><canvas data-body="${pet.breed}" data-coat="${pet.coat}"
      data-eye="${petEye(pet)}" data-hat="${pet.hat}" data-collar="${pet.collar}"
      data-stage="${petStageIdx(pet)}" data-scale="1.55" data-mouth="sad" data-mood="scared" class="sag" width="116" height="116"></canvas></div>`
      : `<span style="color:var(--text-faint);width:52px;height:52px;align-self:center">${IC.starOut}</span>`}
    <h2>${G.perilLost && pet ? T(perilText('lost'), { name: pet.name }) : T('lose_t')}</h2>
    <p>${close ? `<b style="color:var(--accent-strong)">${T('lose_close')}</b> ` : ''}<span style="color:var(--text-dim)">${T('lose_s')}</span></p>
    <div class="goalList">
      ${short.map(({ g, have }) => `<div class="goalItem">${goalIconHtml(g.kind, g.arg)}
        <span class="t"><b>${fmt(have)} / ${fmt(g.need)}</b>
        <span style="display:block;height:5px;border-radius:3px;background:var(--surface-3);overflow:hidden;margin-top:5px">
          <span style="display:block;height:100%;width:${Math.round(have / g.need * 100)}%;background:var(--accent)"></span>
        </span></span>
      </div>`).join('')}
    </div>
    ${tip ? `<p style="font-size:var(--t-micro);color:var(--text-dim);margin-top:-4px"><b style="color:var(--text)">${T('lose_why')}:</b> ${tip}</p>` : ''}
    ${G.runAtRisk ? `<div class="goalItem runNote">
      <span style="width:32px;display:grid;place-items:center;color:var(--rose)">${IC.flame}</span>
      <span class="t"><b>${T('run_lost', { n: G.runAtRisk })}</b>${(G.extras || 0) < 2 && worthCarryingOn ? T('run_lost_keep') : ''}</span>
    </div>` : ''}
    ${!offered ? '' : `
    ${walletHtml()}
    <div class="carryKeys">
      <button class="btn primary big" id="lCoins" data-cost-coins="${coinPrice}">${carryLbl} <span class="price">${IC.coin}${coinPrice}</span></button>
      <button class="btn plum big" id="lExtra" data-cost-treats="${price}">${carryLbl} <span class="price">${IC.treat}${price}</span></button>
    </div>
    <p class="carryNote" id="lExtraSub">${short2 ? T('lose_extra_short', { n: price, have: SAVE.treats }) : ''}</p>` + (!(G.extras || 0) && ADS.offer('carry') ? `
    ${adCta('lAd', { moves: ECON.adMoves }, T('ad_watch', { n: ECON.adMoves }) + ' · ' + T('ad_go'))}` : '')}
    <div class="row">
      <button class="btn ghost" id="lMap">${G.perilLost ? T('rescue_skip') : T('to_map')}</button>
      <button class="btn${offered ? '' : ' primary'}" id="lRetry">${T('retry')}</button>
    </div>
  `, { dismissable: false });
  paintGoalIcons(m.el);
  paintArtCanvases(m.el);
  syncWallets();
  const ex = $('#lExtra', m.el);
  if (ex) ex.addEventListener('click', () => {
    /* short of treats is the one moment the player actually wants the
       jar, so it opens there rather than being told no by a toast */
    /* short of treats: the store, on top of this card, and the line under
       the offer brought up to date when it closes */
    if (SAVE.treats < price) {
      SFX.bad();
      treatStore('continue', price, () => {
        const sub = $('#lExtraSub', m.el);
        if (sub) sub.textContent = SAVE.treats < price ? T('lose_extra_short', { n: price, have: SAVE.treats }) : T('lose_extra_sub', { n: price });
        syncPurse();
      });
      return;
    }
    SAVE.treats -= price; keepRun(); persist(true); syncPurse();
    track('continue_buy', { n: G.n, price: price, second: (G.extras || 0) ? 1 : 0 });
    m.close();
    carryOn();
  });
  /* the same five moves for coins; short of them, the coin purse opens */
  const ec = $('#lCoins', m.el);
  if (ec) ec.addEventListener('click', () => {
    if (SAVE.coins < coinPrice) { SFX.bad(); coinPurse(coinPrice - SAVE.coins); return; }
    SAVE.coins -= coinPrice; keepRun(); persist(true); syncPurse();
    track('continue_buy', { n: G.n, coins: coinPrice, second: (G.extras || 0) ? 1 : 0 });
    m.close();
    carryOn();
  });
  function carryOn() {
    G.extras = (G.extras || 0) + 1;
    G.over = false; G.busy = false;
    G.moves = ECON.continueMoves;
    perilCarry();
    syncHud();
    SFX.coin();
  }
  /* The same five moves, paid for with thirty seconds instead of nine
     treats. It is deliberately the second row rather than the first: a
     player holding treats should see the thing they already own before
     the thing that costs them their attention. */
  const ad = $('#lAd', m.el);
  if (ad) ad.addEventListener('click', async () => {
    ad.disabled = true;
    const won = await ADS.show('carry');
    if (!won) { ad.disabled = false; SFX.bad(); return; }
    keepRun();
    await adPayoff(ad, { moves: ECON.adMoves });
    m.close();
    G.extras = (G.extras || 0) + 1;
    G.over = false; G.busy = false;
    G.moves = ECON.adMoves;
    perilCarry();
    syncHud();
    SFX.coin();
  });
  /* The heart this attempt paid is lost when the player walks away from
     the card, not when it opens: a carry-on continues the same attempt,
     and a win after one gives the heart back like any other win. */
  /* a rescue lost is passed by or tried again, and neither costs a heart:
     none was paid for it (openRescueIntro) */
  const rescue = !!(G.def && G.def.peril);
  $('#lMap', m.el).addEventListener('click', () => {
    forfeitHeart(); m.close();
    if (rescue) skipRescue(G.n); else leaveLevel();
  });
  $('#lRetry', m.el).addEventListener('click', () => {
    m.close();
    forfeitHeart();
    if (rescue) { startLevel(G.n, { perks: [], reseed: Math.floor(Math.random() * 9999) }); return; }
    if (!spendHeart(inOpening(G.n))) { noHeartsSheet(); leaveLevel(); return; }
    syncPurse();
    const pet2 = activePet();
    startLevel(G.n, { perks: perksFor(pet2), reseed: Math.floor(Math.random() * 9999) });
  });
}
/* the level the last launch was in the middle of — see snapshotLevel */
function resumeLevel(s) {
  setScreen('game');
  startLevel(s.n, { resume: s });
  toast(T('lvl_resumed'), 'play');
}
function leaveLevel() {
  gameLoopStop();
  abandonLevel();
  dropLevel();
  setScreen('map');
  mapLayout();
  scrollMapToCurrent();
  syncPurse();
}
function confirmQuit() {
  if (G.over) { leaveLevel(); return; }
  /* walking away from a new level once it has been played is losing it,
     as far as the run is concerned; before the first move it is not */
  /* "played" is a move made, not moves below the budget: a pet that
     brings two extra moves put the count above the budget, so quitting
     after one or two moves used to end nothing and cost nothing */
  const played = (G.made || 0) > 0;
  const ends = G.n !== DAILY_LEVEL && !SAVE.stars[G.n] && SAVE.winRun > 0 && played;
  /* An untouched level gives its heart back; a played one keeps it. The
     refund used to be unconditional, which made the heart a charge only
     on players who played the last move instead of quitting before it —
     and, on the free daily walk, a heart printed on every exit. */
  const refund = !played && !!SAVE.heartHeld;
  const m = modal(`
    <h2>${T('g_quit_t')}</h2>
    <p>${T(refund ? 'g_quit_s' : SAVE.heartHeld ? 'g_quit_lose' : 'g_quit_free')}</p>
    ${ends ? `<p style="color:var(--rose)"><b>${T('run_quit', { n: SAVE.winRun })}</b></p>` : ''}
    <div class="row">
      <button class="btn primary" id="qNo">${T('g_quit_no')}</button>
      <button class="btn ghost" id="qYes">${T('g_quit_yes')}</button>
    </div>
  `);
  $('#qNo', m.el).addEventListener('click', m.close);
  $('#qYes', m.el).addEventListener('click', () => {
    m.close();
    track('level_quit', { n: G.n, left: G.moves, touches: G.touches || 0, bad: G.badSwaps || 0 });
    if (ends) SAVE.winRun = 0;
    evLost();
    if (refund) returnHeart(); else forfeitHeart();
    persist(true);
    leaveLevel();
  });
}

/* ---------------- the reference sheet ---------------- */
/* Draws the real pieces rather than describing them, so what is on the
   card is exactly what is on the board. */
function howToPlay() {
  SFX.tap();
  const row = (art, text) => `<div class="howRow"><span class="howArt">${art}</span><span class="howText">${text}</span></div>`;
  const tile = (sp, type) => `<canvas class="howTile" data-howtile="${type}" data-howsp="${sp}" width="40" height="40"></canvas>`;
  const pair = (a, b) => tile(a, 0) + '<span class="howPlus">+</span>' + tile(b, 1);
  const block = (kind) => `<canvas class="howTile" data-howblock="${kind}" width="40" height="40"></canvas>`;

  const m = modal(`
    <h2>${T('how_t')}</h2>
    <div class="eyebrow">${T('how_make')}</div>
    <div class="howList">
      ${row(tile(SP.ROW, 0), T('how_row4'))}
      ${row(tile(SP.BOMB, 3), T('how_LT'))}
      ${row(tile(SP.PAW, 2), T('how_sq'))}
      ${row(tile(SP.RAIN, 0), T('how_row5'))}
    </div>
    <div class="eyebrow">${T('how_pair')}</div>
    <div class="howList">
      ${row(pair(SP.ROW, SP.COL), T('how_rr'))}
      ${row(pair(SP.ROW, SP.BOMB), T('how_rb'))}
      ${row(pair(SP.BOMB, SP.BOMB), T('how_bb'))}
      ${row(pair(SP.PAW, SP.ROW), T('how_pw'))}
      ${row(pair(SP.RAIN, SP.ROW), T('how_sr'))}
      ${row(pair(SP.RAIN, SP.RAIN), T('how_ss'))}
    </div>
    <div class="eyebrow">${T('how_block')}</div>
    <div class="howList">
      ${row(block('crate'), T('how_crate'))}
      ${row(block('mud'), T('how_mud'))}
      ${row(block('ice'), T('how_ice'))}
      ${row(block('bram'), T('how_bram'))}
      ${row(block('pup'), T('how_basket'))}
    </div>
    <button class="btn primary wide" id="howOk">${T('ok')}</button>
  `);
  $$('canvas[data-howtile]', m.el).forEach(cv => {
    const px = 40;
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px / 2);
    paintTile(c, +cv.dataset.howtile, +cv.dataset.howsp, px * .9, SAVE.settings.marks);
  });
  $$('canvas[data-howblock]', m.el).forEach(cv => {
    const px = 40;
    const c = fitCanvas(cv, px, px);
    c.translate(px / 2, px / 2);
    const k = cv.dataset.howblock;
    if (k === 'crate') paintCrate(c, px * .9, 2);
    else if (k === 'mud') paintMud(c, px * .9, 2);
    else if (k === 'ice') { paintTile(c, 1, SP.NONE, px * .88, false); paintIce(c, px * .9); }
    else if (k === 'bram') { paintTile(c, 4, SP.NONE, px * .88, false); paintBrambleOver(c, px * .9); }
    else paintPup(c, px * .95, 0);
  });
  $('#howOk', m.el).addEventListener('click', m.close);
}

/* ---------------- the daily walk ---------------- */
/* Free of hearts, so it is always available; the same board for everyone
   on a given day; a streak of its own. */
function startDailyWalk() {
  audioResume();
  SFX.tap();
  const def = dailyLevel(SAVE.reached);
  const pet = activePet();
  const perks = perksFor(pet);
  const m = modal(`
    <div class="eyebrow">${T('daily_walk')}</div>
    <h2>${T('daily_walk_sub')}</h2>
    <div class="goalList">
      ${def.goals.map(g => `<div class="goalItem">${goalIconHtml(g[0], g[1])}<span class="t"><b>${goalLine({ kind: g[0], arg: g[1], need: g[2] })}</b>${T('lvl_moves', { n: def.moves })}</span></div>`).join('')}
    </div>
    ${dailyState().best ? `<p>${T('daily_walk_best', { n: fmt(dailyState().best) })}</p>` : ''}
    <div class="row">
      <button class="btn ghost" id="dwCancel">${T('cancel')}</button>
      <button class="btn primary" id="dwGo">${T('daily_walk_go')}</button>
    </div>
  `);
  paintArtCanvases(m.el);
  paintGoalIcons(m.el);
  $('#dwCancel', m.el).addEventListener('click', m.close);
  $('#dwGo', m.el).addEventListener('click', () => {
    m.close();
    /* free, so it holds no heart for a win or a quit to hand back */
    forfeitHeart();
    setScreen('game');
    startLevel(DAILY_LEVEL, { perks });
  });
}

function showDailyResult(won) {
  const d = dailyState();
  let reward = { first: false };
  /* committed when the goal was met; this second call only moves the
     best score up to whatever the fireworks added */
  if (won) { reward = commitWin().daily; dailyDone(G.score); }
  /* the walk stamps the book once a day, on the day it is first walked */
  if (reward.first) passStamp('walk');
  const stars = won ? Math.max(1, G.starsEarned) : 0;
  const pet = activePet();
  if (won) { SFX.win(); } else { SFX.lose(); }
  /* The second place the game offers its reminders, and the one most
     players will actually reach.

     The first is the out-of-hearts sheet, and measured (test/economy.js)
     a player on six levels a day runs out of hearts no times a month and
     one on twelve no times either — so the offer, and every reminder
     behind it, reached almost nobody. Having just walked for the first
     time is the other moment the answer is obviously yes: the walk is a
     daily thing, it pays, and a reminder about it is a reminder about
     something the player has just chosen to do. Same rule as the hearts
     sheet: the game asks in its own words, once, and the system dialog
     comes only after the player presses it. */
  const offer = won && reward.first && NOTIFY.ready() && !SAVE.settings.notify && !SAVE.notifyAsked;
  const m = modal(`
    <div class="starsRow">${[0, 1, 2].map(i => `<span class="s pop" style="color:${i < stars ? 'var(--accent)' : 'var(--text-faint)'}">${i < stars ? IC.star : IC.starOut}</span>`).join('')}</div>
    <h2>${won ? T('win_t') : T('lose_t')}</h2>
    <p>${T('daily_walk')} · <span class="num">${fmt(G.score)}</span></p>
    ${reward.first ? `<div class="rewardRow">
      <span class="reward" style="color:var(--accent-strong)">${IC.coin}+${reward.coins}</span>
      <span class="reward" style="color:var(--plum)">${IC.treat}+${reward.treats}</span></div>
      <p>${T('daily_first')}${d.streak > 1 ? ' · ' + T('daily_walk_streak', { n: d.streak }) : ''}</p>` : ''}
    ${d.best ? `<p>${T('daily_walk_best', { n: fmt(d.best) })}</p>` : ''}
    <div class="row">
      <button class="btn ghost" id="dwHome">${T('to_map')}</button>
      <button class="btn primary" id="dwAgain">${T('daily_walk_again')}</button>
    </div>
    ${offer ? `<button class="btn wide" id="dwNotify" style="margin-top:4px">${T('dw_notify')}</button>` : ''}
  `, { dismissable: false });
  const nb = $('#dwNotify', m.el);
  if (nb) nb.addEventListener('click', () => {
    nb.disabled = true;
    SAVE.notifyAsked = true;
    persist(true);
    NOTIFY.ask().then(ok => {
      NOTIFY.sync();
      if (ok) toast(T('dw_notify_ok'), 'paw');
      if (nb.isConnected) nb.remove();
    });
  });
  $('#dwHome', m.el).addEventListener('click', () => {
    m.close(); gameLoopStop(); G.over = true; setScreen('home'); renderHome(); syncPurse();
  });
  $('#dwAgain', m.el).addEventListener('click', () => {
    m.close();
    forfeitHeart();
    startLevel(DAILY_LEVEL, { perks: perksFor(activePet()) });
  });
  syncPurse();
  const won2 = checkBadges();
  if (won2.length) setTimeout(() => badgeModal(won2), 900);
}

/* ---------------- daily gift ---------------- */
/* one day of the ladder, drawn from the table the claim reads */
function giftIcon(r) {
  if (r.booster) { const b = BOOSTERS.find(x => x.id === r.booster); return IC[b.icon]; }
  if (r.treats) return IC.treat;
  if (r.food) return IC.bowl;
  return IC.coin;
}
/* the shortest honest sentence for a basket: the thing in it worth
   coming back for, not the whole inventory */
function giftSummary(r) {
  if (r.booster) { const b = BOOSTERS.find(x => x.id === r.booster); return goodName(b); }
  if (r.treats) return T('daily_n_treats', { n: r.treats });
  if (r.food) { const f = FOODS.find(x => x.id === r.food); return goodName(f); }
  return T('fam_cost', { n: r.coins });
}
function giftLadder(day) {
  let out = '<div class="ladder" aria-hidden="true">';
  for (let d = 1; d <= 7; d++) {
    const cls = d < day ? 'past' : d === day ? 'now' : 'fut';
    out += '<span class="d ' + cls + (d === 7 ? ' jack' : '') + '">'
      + '<i>' + (d < day ? IC.check : giftIcon(giftFor(d))) + '</i>'
      + '<b>' + d + '</b></span>';
  }
  return out + '</div>';
}
function openDailyGift() {
  if (!giftReady()) return;
  const day = giftDay();
  const { reward } = claimGift();
  track('gift', { day: day, streak: SAVE.streak });
  SFX.levelup();
  const bits = [];
  if (reward.coins) bits.push(`<span class="reward" style="color:var(--accent-strong)">${IC.coin}+${reward.coins}</span>`);
  if (reward.treats) bits.push(`<span class="reward" style="color:var(--plum)">${IC.treat}+${reward.treats}</span>`);
  if (reward.food) { const f = FOODS.find(x => x.id === reward.food); bits.push(`<span class="reward">${goodName(f)}</span>`); }
  if (reward.booster) { const b = BOOSTERS.find(x => x.id === reward.booster); bits.push(`<span class="reward" style="color:var(--sage)">${IC[b.icon]}${goodName(b)}</span>`); }
  const tom = day === 7 ? '' : T('daily_tomorrow', { what: giftSummary(giftFor(day + 1)) });
  const m = modal(`
    <span style="color:var(--accent-strong);width:56px;height:56px;align-self:center">${IC.gift}</span>
    <h2>${T('daily_t')}</h2>
    <div class="rewardRow">${bits.join('')}</div>
    <div class="divide"></div>
    <div class="eyebrow">${T('daily_ladder')}</div>
    ${giftLadder(day)}
    <p class="ladderNote">${tom || T('daily_best_day')}</p>
    ${(reward.coins || reward.treats) && ADS.offer('gift') ? adCta('dgAd', { coins: reward.coins || 0, treats: reward.treats || 0 }, T('ad_twice'), '×2') : ''}
    <button class="btn primary wide" id="dgOk">${T('daily_take')}</button>
  `, { dismissable: false });
  /* the same gift again for a video: the one moment every player who
     comes back meets, winning or not */
  const bindGiftAd = dga => dga.addEventListener('click', async () => {
    dga.disabled = true;
    if (!await ADS.show('gift')) { dga.disabled = false; SFX.bad(); return; }
    SAVE.coins += reward.coins || 0;
    SAVE.treats += reward.treats || 0;
    persist(true);
    adPayoff(dga, { coins: reward.coins || 0, treats: reward.treats || 0 }, { note: T('ad_twice_done') });
  });
  if ($('#dgAd', m.el)) bindGiftAd($('#dgAd', m.el));
  /* The gift opens at launch, which is before the first video has
     loaded: every one of its offers on the server was a miss (1.5). If
     one is on its way, the button arrives with it. */
  else if (reward.coins || reward.treats) ADS.later('gift', () => {
    if (!m.el.isConnected || $('#dgAd', m.el)) return;
    const b = adCtaEl('dgAd', { coins: reward.coins || 0, treats: reward.treats || 0 }, T('ad_twice'), '×2');
    $('#dgOk', m.el).before(b);
    bindGiftAd(b);
  });
  /* the rung you have just landed on arrives after the sheet does, so
     the eye is drawn to the week rather than to the coins */
  const nowPip = $('.ladder .d.now', m.el);
  if (nowPip) setTimeout(() => nowPip.classList.add('land'), 340);
  $('#dgOk', m.el).addEventListener('click', () => { m.close(); syncPurse(); renderHome(); syncTabs(); });
}

/* ---------------- settings ---------------- */
/* The one place the language changes. LANG is a module variable, so
   writing SAVE.settings.lang alone does nothing — which is how the
   layout test came to measure English twice. */
function setLang(code) {
  LANG = LANGS.some(l => l[0] === code) ? code : 'en';
  numLocale(LANG);
  document.documentElement.lang = LANG;
  SAVE.settings.lang = LANG;
  persist(true);
  /* Everything the language touches, moved from here.

     This used to relabel only the aria attributes, with a comment saying
     it was done here rather than at the call site so that a caller could
     not forget — which was half true, because the one caller then went
     on to call relabelEverything() itself and the visible tab bar came
     from that. Any other caller got a game in Turkish with an English
     tab bar underneath it, which is exactly what happened the first time
     a tool drove it.

     A promise a function makes in its own comment should be a promise it
     keeps. The DOM check is there because the language can be set before
     the interface exists. */
  relabelControls();
  if (typeof document !== 'undefined' && document.getElementById('tabbar')) {
    relabelEverything();
  }
  return LANG;
}
function openSettings() {
  SFX.tap();
  const row = (id, label, sub, on) => `
    <button class="switchRow" data-toggle="${id}">
      <span class="lb">${label}${sub ? `<small>${sub}</small>` : ''}</span>
      <span class="sw2 ${on ? 'on' : ''}"></span>
    </button><div class="divide"></div>`;
  /* THREE GROUPS, NOT ONE LIST. Eleven rows in one card, with the two
     things people actually change (sound, language) at opposite ends and
     the privacy link and reset below the fold, was a page to scroll
     rather than a panel to glance at (31 Oct 2026). Grouped by what
     the question is about, and the rarely-touched links are a row of
     small buttons rather than four full-width ones. */
  const m = modal(`
    <h2>${T('set_t')}</h2>
    <div class="eyebrow setEyebrow">${T('set_sec_game')}</div>
    <div class="card setCard">
      ${row('sound', T('set_sound'), '', SAVE.settings.sound)}
      ${row('music', T('set_music'), '', SAVE.settings.music !== false)}
      ${row('haptics', T('set_haptics'), '', SAVE.settings.haptics)}
      ${row('marks', T('set_marks'), '', SAVE.settings.marks)}
      ${NOTIFY.ready() ? row('notify', T('set_notify'), T('set_notify_s'), SAVE.settings.notify) : ''}
    </div>
    <div class="eyebrow setEyebrow">${T('set_sec_look')}</div>
    <div class="card setCard">
      <div class="switchRow themeRow">
        <span class="lb">${T('set_theme')}</span>
        <span class="seg" id="segTheme">
          <button data-th="auto" class="${SAVE.settings.theme === 'auto' ? 'on' : ''}">${T('set_auto')}</button>
          <button data-th="light" class="${SAVE.settings.theme === 'light' ? 'on' : ''}">${T('set_day')}</button>
          <button data-th="dark" class="${SAVE.settings.theme === 'dark' ? 'on' : ''}">${T('set_dusk')}</button>
        </span>
      </div>
      <div class="divide"></div>
      <div class="switchRow">
        <span class="lb">${T('set_lang')}</span>
      </div>
      <div class="langGrid" id="segLang">
        ${LANGS.map(l => `<button data-lang="${l[0]}" lang="${l[0]}" class="${LANG === l[0] ? 'on' : ''}">${l[1]}</button>`).join('')}
      </div>
    </div>
    <div class="eyebrow setEyebrow">${T('set_sec_data')}</div>
    <div class="card setCard">
      ${row('telemetry', T('set_data'), T('set_data_s'), SAVE.settings.telemetry !== false)}
    </div>
    <div class="setLinks">
      <button class="btn ghost sm" id="setHow">${T('how_open')}</button>
      ${KIT.ready() ? `<button class="btn ghost sm" id="setBoards">${IC.crown}${T('gc_boards')}</button>` : ''}
      ${touchOnly() ? '' : `<button class="btn ghost sm" id="setKeys">${T('a11y_help_t')}</button>`}
      ${STORE_LINKS.privacy ? `<a class="btn ghost sm" id="setPrivacy" href="${STORE_LINKS.privacy}" target="_blank" rel="noopener">${T('set_privacy')}</a>` : ''}
      ${ADS.privacyOptions ? `<button class="btn ghost sm" id="setAdChoices">${T('set_ad_choices')}</button>` : ''}
      <button class="btn ghost sm" id="setReset" style="color:var(--rose)">${T('set_reset')}</button>
    </div>
    <div class="setFoot">
      <span>${T('set_played')} <b class="num">${SAVE.stats.played}</b></span>
      <span>${T('set_cleared')} <b class="num">${SAVE.stats.cleared}</b></span>
      <span>${T('set_bestcombo')} <b class="num">x${SAVE.stats.bestCombo || 0}</b></span>
    </div>
    <div class="setFoot" style="opacity:.8">${T('set_credits')}</div>
    <button class="btn primary wide" id="setClose">${T('close')}</button>
  `);
  $$('[data-toggle]', m.el).forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.toggle;
    /* music is on for a save that has never said: it was added after
       those saves were made (20-audio.js) */
    if (k === 'music' && SAVE.settings.music === undefined) SAVE.settings.music = true;
    SAVE.settings[k] = !SAVE.settings[k];
    $('.sw2', b).classList.toggle('on', SAVE.settings[k]);
    persist(true);
    if (k === 'marks') { clearSprites(); G.goals && G.goals.forEach(paintGoalIcon); }
    if (k === 'sound' && SAVE.settings.sound) { audioResume(); SFX.select(); }
    if (k === 'music') { audioResume(); musicSync(); }
    if (k === 'haptics') buzz(14);
    /* Turning it on here is not the same as having permission: a player
       who declined the system dialog and then finds this switch would
       otherwise get a switch that says yes and delivers nothing. Ask
       first; the queue is rebuilt either way, which is also how turning
       it off cancels what is already scheduled. */
    if (k === 'notify') {
      if (SAVE.settings.notify) NOTIFY.ask().then(ok => {
        $('.sw2', b).classList.toggle('on', ok);
        NOTIFY.sync();
      });
      else NOTIFY.sync();
    }
    /* Off has to mean gone, not merely "no more from here" — otherwise
       the switch leaves the last three hundred events sitting there. */
    if (k === 'telemetry' && !SAVE.settings[k]) TRACK.clear();
  }));
  $$('#segTheme button', m.el).forEach(b => b.addEventListener('click', () => {
    SAVE.settings.theme = b.dataset.th;
    $$('#segTheme button', m.el).forEach(x => x.classList.toggle('on', x === b));
    persist(true); applyTheme(); SFX.tap();
  }));
  $$('#segLang button', m.el).forEach(b => b.addEventListener('click', () => {
    setLang(b.dataset.lang);      /* which relabels everything itself now */
    m.close();
    SFX.tap();
    setTimeout(openSettings, 60);
  }));
  $('#setHow', m.el).addEventListener('click', () => { m.close(); howToPlay(); });
  const sk = $('#setKeys', m.el);
  if (sk) sk.addEventListener('click', () => { m.close(); keyboardHelp(); });
  const sb = $('#setBoards', m.el); if (sb) sb.addEventListener('click', () => { SFX.tap(); KIT.show(''); });
  $('#setClose', m.el).addEventListener('click', m.close);
  /* The way back to the consent form, which Google requires wherever it
     required the form: a choice that cannot be changed is not one. */
  const ac = $('#setAdChoices', m.el);
  if (ac) ac.addEventListener('click', () => { m.close(); ADS.privacyChoices(); });
  $('#setReset', m.el).addEventListener('click', () => {
    const c2 = modal(`
      <h2>${T('set_reset_confirm')}</h2>
      <p>${T('set_reset_confirm_s')}</p>
      <div class="row">
        <button class="btn primary" id="rsNo">${T('set_reset_no')}</button>
        <button class="btn rose" id="rsYes">${T('set_reset_yes')}</button>
      </div>`);
    $('#rsNo', c2.el).addEventListener('click', c2.close);
    /* The event buffer is under its own localStorage key, so wiping the
       save alone would leave a log of the play somebody just asked to
       forget. It is cleared here rather than inside wipeSave so that the
       save layer stays below the telemetry one. */
    $('#rsYes', c2.el).addEventListener('click', () => {
      TRACK.clear(); wipeSave(); location.reload();
    });
  });
}
/* AUTO IS THE LANE'S CLOCK, NOT THE PHONE'S SETTING.

   It followed prefers-color-scheme, so every player whose phone is in
   dark mode — a setting made for mail and maps — got Dusk at noon: a
   rainy navy lane, navy panels, for good. Dusk is drawn as the lane
   in the evening, and the room upstairs already keeps the real hour
   (dayPhase, 26-scene.js), so the two disagreed with each other as
   well as with the window. Auto now means Day from six in the morning
   and Dusk from eight at night, checked again each minute; Day and
   Dusk in the settings still fix either. */
function laneEvening() { const h = new Date().getHours(); return h >= 20 || h < 6; }
/* DAY, UNTIL THE OPENING IS BEHIND THEM (23 Dec 2026).

   Most installs happen in the evening, and Auto gave an evening install
   Dusk: a navy adoption screen, a navy board, and the first level's led
   move dimming that board a second time. Photographed side by side on
   22 Dec the two are not close — Day is the warm game on the store
   page, Dusk at first sight is a darker and older-looking one. So Auto
   keeps Day until the first ten levels are cleared, whatever the hour,
   and follows the lane's clock from then on. A player who picks Dusk in
   Settings gets Dusk at once: this reads Auto only. */
function autoTheme() { return laneEvening() && (SAVE.reached || 1) > OPENING ? 'dark' : 'light'; }
let THEME_NOW = null;
function applyTheme() {
  const t = SAVE.settings.theme;
  THEME_NOW = t === 'auto' ? autoTheme() : t;
  document.documentElement.setAttribute('data-theme', THEME_NOW);
  readPalette();
  themeColorSync();   /* the strip above the top bar follows Day and Dusk */
  clearSprites();
  paintLogo();
  if (SCREEN === 'map') drawMap();
  if (SCREEN === 'game') drawLevelScene();   /* the lane is painted once, so it has to be repainted here */
  if (G.goals && G.goals.length) G.goals.forEach(paintGoalIcon);
  if (SCREEN === 'shop') renderShop();
  if (SCREEN === 'family') renderFamily();
}
/* The labels only a screen reader hears. They live in the markup, so
   nothing else would ever change them. */
function relabelControls() {
  const set = (sel, key) => { const el = $(sel); if (el) el.setAttribute('aria-label', T(key)); };
  set('#btnSettings', 'aria_settings');
  set('#btnQuit', 'aria_quit');
  set('#companion', 'aria_ability');
  const b = $('#board');
  if (b) b.setAttribute('aria-label', T('a11y_help'));
}
function relabelEverything() {
  $('#brandSub').textContent = T('brandSub');
  const rt = $('#rotT'), rs = $('#rotS');
  if (rt) rt.textContent = T('rot_t');
  if (rs) rs.textContent = T('rot_s');
  relabelControls();
  buildTabs();
  napLabels();
  renderHome();
  if (SCREEN === 'shop') renderShop();
  if (SCREEN === 'family') renderFamily();
  if (SCREEN === 'map') mapLayout();
  syncHud();
}
function paintLogo() {
  const cv = $('#logo');
  const c = fitCanvas(cv, 30, 30);
  drawLogo(c, 30);
}

/* ---------------- tutorials ---------------- */
function maybeTutorial(def) {
  const pet = activePet();
  const steps = [];
  /* THE FIRST MINUTE HAD TWO CARDS IN IT BEFORE THE FIRST MOVE.

     "Drag one tile onto its neighbour" and then "your pet sits here",
     each a paragraph and a button, over a board nobody had touched.
     The swap is shown now rather than told: the hand that demonstrates
     it is put on the board at once, with one line underneath that goes
     away by itself. The pet waits for the second level, when there is
     something on the rail worth pointing at. And no level opens with
     more than one card — a mechanic introduced on this board comes first,
     anything else keeps until the next. */
  /* And the line went too (1.6.1). It was a toast, and toasts sit at the
     foot of the screen, which on a phone is the board's bottom two rows:
     for four and a half seconds it covered the tiles the hand was
     pointing at. The hand now works alone, and the words come only to
     somebody who has watched it for six seconds and not moved. */
  if (!SAVE.seen.swap) {
    SAVE.seen.swap = 1; persist();
    const ep = G.epoch;
    setTimeout(nudgeHint, 520);
    setTimeout(() => {
      /* the led move (G.guide, 1.7.3) has its words on the board itself */
      if (G.epoch === ep && !G.made && !G.over && !G.guide && SCREEN === 'game') toast(T('tut_swap') + ' ' + T('tut_match'), null, 4500);
    }, 6500);
    return;
  }
  if (def.tut === 'special' && !SAVE.seen.special) steps.push({ k: 'special', text: T('tut_special') });
  if (def.goals.some(g => g[0] === GK.BRAMBLE) && !SAVE.seen.bramble) {
    steps.push({ k: 'bramble', text: T('tut_bramble') });
  }
  /* Molehills turn up seventy-six levels in, so this is the one
     explanation a player meets when they already know how to play. It
     has to say the rule and the counter-move and nothing else. */
  if (def.goals.some(g => g[0] === GK.MOLE) && !SAVE.seen.mole) {
    steps.push({ k: 'mole', text: T('tut_mole'), art: 'mole' });
  }
  /* the four the run holds back (30-engine.js): one card each, the
     first time a board carries it */
  if (def.goals.some(g => g[0] === GK.BONE) && !SAVE.seen.bone) steps.push({ k: 'bone', text: T('tut_bone'), art: 'bone' });
  if (def.goals.some(g => g[0] === GK.MOUSE) && !SAVE.seen.mouse) steps.push({ k: 'mouse', text: T('tut_mouse'), art: 'mouse' });
  if (def.hungry && !SAVE.seen.hungry) steps.push({ k: 'hungry', text: T('tut_hungry', { n: HUNGRY_COST }), art: 'hungry' });
  if (def.toy && !SAVE.seen.toy) steps.push({ k: 'toy', text: T('tut_toy'), art: 'toy' });
  if (def.goals.some(g => g[0] === GK.RESCUE) && !SAVE.seen.rescue) {
    steps.push({ k: 'rescue', text: T('tut_rescue') });
  }
  /* the three that arrived with no explanation at all */
  const onMap = def.map ? def.map.join('') : '';
  const firstSight = (chars, key, text, art) => {
    if (SAVE.seen[key]) return;
    for (const ch of chars) if (onMap.indexOf(ch) >= 0) { steps.push({ k: key, text, art }); return; }
  };
  firstSight('cC', 'crate', T('how_crate'), 'crate');
  firstSight('mM', 'mud', T('how_mud'), 'mud');
  firstSight('i', 'ice', T('how_ice'), 'ice');
  if (!steps.length && !SAVE.seen.pet && pet) steps.push({ k: 'pet', text: T('tut_pet', { name: pet.name, breed: breedName(pet.breed) }) });
  if (!steps.length) return;
  steps.length = 1;
  let i = 0;
  const show = () => {
    /* the last card has just closed on a board the player has never
       touched; the hint, with its hand, is due now rather than after
       the idle wait */
    if (i >= steps.length) { nudgeHint(); return; }
    const s = steps[i++];
    SAVE.seen[s.k] = 1; persist();
    const m = modal(`
      <canvas id="tutArt" width="120" height="120" style="width:120px;height:120px;align-self:center"></canvas>
      <p style="font-size:var(--t-body);color:var(--text)">${s.text}</p>
      <button class="btn primary wide" id="tutOk">${T('tut_got')}</button>
    `, { dismissable: false });
    const c = fitCanvas($('#tutArt', m.el), 120, 120);
    if (s.art) {
      /* a card about a crate should show a crate */
      c.translate(60, 60);
      if (s.art === 'crate') paintCrate(c, 82, 2);
      else if (s.art === 'mud') paintMud(c, 82, 2);
      else if (s.art === 'mole') paintMole(c, 82, 2);
      else if (s.art === 'bone') { paintMud(c, 82, 1); paintBone(c, 96); }
      else if (s.art === 'mouse') paintMouse(c, 104);
      else if (s.art === 'hungry') { paintTile(c, 0, SP.NONE, 78, SAVE.settings.marks); c.translate(-20, 24); paintBowl(c, 56); }
      else if (s.art === 'toy') { paintCrate(c, 82, 1); c.scale(.5, .5); paintTile(c, 0, SP.NONE, 78, SAVE.settings.marks); }
      else { paintTile(c, 1, SP.NONE, 78, SAVE.settings.marks); paintIce(c, 82); }
    } else {
      c.translate(60, 18);
      if (pet) drawBody(c, specOfPet(pet), 54, { mouth: 'open' });
    }
    $('#tutOk', m.el).addEventListener('click', () => { m.close(); setTimeout(show, 180); });
  };
  setTimeout(show, 520);
}

/* ---------------- onboarding ----------------

   ONE SCREEN, NOT THREE (1.7.4). 1.7.0 asked for the breed, then the
   coat and the eyes, then the name on a welcome card, and only then
   opened level 1: in the month to 17 Dec, 41 new iOS players opened it,
   38 got through it, 34 started level 1 and 13 won it — the adoption was
   a minute of choosing for an animal nobody had played with yet. Now the
   breed is the one choice, because it is the face on the tiles, and the
   button under it is the first level. The coat, the eyes and the name
   are offered after the first win (maybeDress), when the animal has done
   something and the player has a reason to care what it looks like. */
function runOnboarding() {
  track('onb_open');
  $('#onb').classList.add('on');
  const card = $('#onbCard');
  let breedIdx = 0;
  const petVoiceBreed = i => { const b = BREEDS[i], v = b.voice || {}; if (b.species === 'cat') SFX.meow(1.25 * (v.pitch || 1), v); else SFX.bark(1.2 * (v.pitch || 1), v); };

  const render = () => {
    card.innerHTML = `
      <h1 style="font-size:var(--t-h2)">${T('onb_hi')}</h1>
      <p style="color:var(--text-dim);font-size:var(--t-small)">${T('onb_pick_sub')}</p>
      <div class="choiceGrid" style="grid-template-columns:repeat(3,1fr)">
        ${BREEDS.map((b, i) => `
          <button class="choice ${i === breedIdx ? 'on' : ''}" data-b="${i}">
            <canvas data-face="${i}" width="84" height="84"></canvas>
            <span class="nm">${breedName(i)}</span>
            <span class="ds">${breedDesc(i)}</span>
          </button>`).join('')}
      </div>
      <button class="btn primary wide" id="obNext">${T('onb_go')}</button>`;
    paintArtCanvases(card);
    $$('[data-b]', card).forEach(b => b.addEventListener('click', () => {
      breedIdx = +b.dataset.b;
      SFX.tap(); petVoiceBreed(breedIdx);
      render();
    }));
    $('#obNext').addEventListener('click', next);
  };
  let adopted = false;
  const next = () => {
    audioResume();
    SFX.tap();
    /* two taps in one frame would adopt twice */
    if (adopted) return;
    adopted = true;
    const eye = Math.max(0, EYE_COLORS.findIndex(e => e.hex === BREEDS[breedIdx].eyes));
    const p = makePet(breedIdx, 0, eye, pick(NAME_POOL[BREEDS[breedIdx].species]));
    lookUnlock(breedIdx, 0, eye);
    SAVE.pets = [p];
    SAVE.activePet = p.id;
    /* the look and the name are offered after level 1 is won */
    SAVE.dressDue = 1;
    castChanged();
    persist(true);
    track('onb_done', { breed: breedIdx });
    $('#onb').classList.remove('on');
    petVoiceBreed(breedIdx);
    renderHome();
    setScreen('map');
    setTimeout(() => openLevelIntro(1), 340);
  };
  render();
}
/* After the first win, on the first screen off the board: the coat, the
   eyes and the name the adoption used to ask for, free to choose for an
   animal that has just won something. Once; "keep" keeps what the
   adoption gave. Google's and Apple's prompts and Game Center wait for
   this card to close (nativeLate, 54-native.js). It opens inside
   setScreen, so the win card's "carry on" (goOn) finds a sheet open and
   waits for it before level 2. */
function maybeDress() {
  if (!SAVE.dressDue || !(SAVE.stars && SAVE.stars[1]) || SCREEN === 'game') return;
  if (sheetIsOpen() && document.querySelector('#csOk')) return;     /* already up */
  const p = activePet();
  if (!p) { SAVE.dressDue = 0; nativeLate(); return; }
  /* still owed while the card is up, so nativeLate waits for it, and a
     player who closes the app on it meets it again */
  track('dress_open');
  customiseSheet(p.breed, (coat, eye, name, kept) => {
    SAVE.dressDue = 0;
    persist(true);
    if (!kept) {
      const changed = { coat: coat !== p.coat ? 1 : 0, eye: eye !== p.eye ? 1 : 0, name: name !== p.name ? 1 : 0 };
      p.coat = coat; p.eye = eye; p.name = name;
      lookUnlock(p.breed, coat, eye);
      castChanged();
      persist(true);
      track('dress_done', changed);
      petVoice(p, 1.1);
      if (typeof renderHome === 'function') renderHome();
    } else track('dress_keep');
    nativeLate();
  }, { coat: p.coat, eye: p.eye, name: p.name, title: T('dress_title'), cancel: T('dress_keep'), ok: T('dress_ok'), keepIsDone: true });
}
EV.on('screen', s => { if (s !== 'game') maybeDress(); });
