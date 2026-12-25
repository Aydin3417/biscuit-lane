/* ============================================================
   10 — game data: breeds, abilities, goods, levels
   ============================================================ */

/* Tile / breed identities. Index === tile type on the board.
   Gem colour is fixed per type so the board stays readable no
   matter which coat a player picks for their own pet. */
const BREEDS = [
  {
    id: 'marmalade', species: 'cat', gem: '#F2843C', gem2: '#C85E1E',
    /* How each breed sounds. Every cat used to be one meow and every dog
       one bark, told apart by the stage's pitch alone, so six animals
       had two voices. `pitch` scales the fundamental, `formant` the
       vowel — a bigger head is a lower vowel — and `len` the length. */
    voice: { pitch: .9, formant: .92, len: 1.15 },
    en: 'Marmalade', tr: 'Marmelat',
    enDesc: 'Ginger tabby. Opinionated.', trDesc: 'Sarı tekir. Fikirleri var.',
    fur: '#F0954B', fur2: '#D6742E', belly: '#FBE0C2',
    ear: 'triangle', face: 'cat', mark: 'tabby', pip: 'fish',
    eyes: '#7ABF63',
    coats: [
      { id: 'ginger', en: 'Ginger', tr: 'Turuncu', fur: '#F0954B', fur2: '#D6742E', belly: '#FBE0C2' },
      { id: 'cream', en: 'Cream', tr: 'Krem', fur: '#F3D9B0', fur2: '#DCBB88', belly: '#FDF2E1' },
      { id: 'smoke', en: 'Smoke', tr: 'Duman', fur: '#9AA4B0', fur2: '#77828F', belly: '#E2E7EC' }
    ],
    ability: 'pounce'
  },
  {
    id: 'beagle', species: 'dog', gem: '#4E9EDE', gem2: '#2F72AC',
    voice: { pitch: .95, len: 1.25 },
    en: 'Beagle', tr: 'Beagle',
    enDesc: 'Nose first, questions later.', trDesc: 'Önce burun, sonra soru.',
    fur: '#C98B4E', fur2: '#9A6532', belly: '#F7EEDF',
    ear: 'droop', face: 'dog', mark: 'patch', pip: 'bone',
    eyes: '#5B3A22',
    coats: [
      { id: 'tri', en: 'Tricolour', tr: 'Üç renk', fur: '#C98B4E', fur2: '#9A6532', belly: '#F7EEDF' },
      { id: 'lemon', en: 'Lemon', tr: 'Limon', fur: '#E8CB92', fur2: '#C6A468', belly: '#FBF4E4' },
      { id: 'choc', en: 'Chocolate', tr: 'Kakao', fur: '#8A5A3B', fur2: '#5F3B24', belly: '#E6D3BE' }
    ],
    ability: 'dig'
  },
  {
    id: 'void', species: 'cat', gem: '#8E6FD6', gem2: '#6647B0',
    voice: { pitch: 1.14, formant: 1.08, len: .78 },
    en: 'Sable', tr: 'Karagöz',
    enDesc: 'Two eyes in a dark room.', trDesc: 'Karanlıkta iki göz.',
    fur: '#3B3550', fur2: '#262238', belly: '#4E4768',
    ear: 'round', face: 'cat', mark: 'none', pip: 'moon',
    eyes: '#9FE86B',
    coats: [
      { id: 'ink', en: 'Ink', tr: 'Mürekkep', fur: '#3B3550', fur2: '#262238', belly: '#4E4768' },
      { id: 'tuxedo', en: 'Tuxedo', tr: 'Smokin', fur: '#33303F', fur2: '#1F1D28', belly: '#F4F1EA' },
      { id: 'blue', en: 'Russian blue', tr: 'Gri mavi', fur: '#6E7B93', fur2: '#4F5B70', belly: '#B9C4D4' }
    ],
    ability: 'shadow'
  },
  {
    id: 'retriever', species: 'dog', gem: '#F0C243', gem2: '#C39A20',
    voice: { pitch: .8, len: 1.15 },
    en: 'Retriever', tr: 'Golden',
    enDesc: 'Loves you. Loves everyone.', trDesc: 'Seni seviyor. Herkesi seviyor.',
    fur: '#EBBE7A', fur2: '#C99A50', belly: '#FAEDD6',
    ear: 'flop', face: 'dog', mark: 'none', pip: 'star', tongue: true,
    eyes: '#5A3A20',
    coats: [
      { id: 'golden', en: 'Golden', tr: 'Altın', fur: '#EBBE7A', fur2: '#C99A50', belly: '#FAEDD6' },
      { id: 'red', en: 'Red', tr: 'Kızıl', fur: '#C87F45', fur2: '#9E5D2C', belly: '#EDD3B2' },
      { id: 'cream', en: 'Pale', tr: 'Açık', fur: '#F4E3C4', fur2: '#D6C09A', belly: '#FDF7EC' }
    ],
    ability: 'fetch'
  },
  {
    id: 'siamese', species: 'cat', gem: '#4FBF95', gem2: '#2E8E6B',
    voice: { pitch: 1.0, formant: 1.2, len: 1.4 },
    en: 'Siamese', tr: 'Siyam',
    enDesc: 'Will tell you about it.', trDesc: 'Sana bunu anlatacak.',
    fur: '#EFDFC4', fur2: '#5C4736', belly: '#FBF3E4',
    ear: 'tall', face: 'cat', mark: 'points', pip: 'leaf',
    eyes: '#5FB8DC',
    coats: [
      { id: 'seal', en: 'Seal point', tr: 'Koyu', fur: '#EFDFC4', fur2: '#5C4736', belly: '#FBF3E4' },
      { id: 'blue', en: 'Blue point', tr: 'Mavi', fur: '#EDE9E2', fur2: '#6C7887', belly: '#FAF8F5' },
      { id: 'choc', en: 'Chocolate', tr: 'Kakao', fur: '#F0E0C8', fur2: '#7A5238', belly: '#FBF3E5' }
    ],
    ability: 'chorus'
  },
  {
    id: 'pug', species: 'dog', gem: '#EE7C97', gem2: '#C4506C',
    voice: { pitch: 1.3, len: .7 },
    en: 'Pug', tr: 'Pug',
    enDesc: 'Breathes like a small kettle.', trDesc: 'Küçük bir çaydanlık gibi soluyor.',
    fur: '#E3C48D', fur2: '#3A3028', belly: '#F5E6C9',
    ear: 'button', face: 'flat', mark: 'mask', pip: 'heart', tongue: true,
    eyes: '#2E2419',
    coats: [
      { id: 'fawn', en: 'Fawn', tr: 'Bej', fur: '#E3C48D', fur2: '#3A3028', belly: '#F5E6C9' },
      { id: 'black', en: 'Black', tr: 'Siyah', fur: '#40382F', fur2: '#221D17', belly: '#574D41' },
      { id: 'apricot', en: 'Apricot', tr: 'Kayısı', fur: '#EFB985', fur2: '#3A3028', belly: '#F9DCBC' }
    ],
    ability: 'snuffle'
  }
];

const EYE_COLORS = [
  { id: 'green', hex: '#7ABF63' }, { id: 'amber', hex: '#E0A73C' },
  { id: 'blue', hex: '#5FB8DC' }, { id: 'copper', hex: '#B5623A' },
  { id: 'hazel', hex: '#8A6A3A' }, { id: 'grey', hex: '#8E98A6' }
];

/* ---------- the coats nobody ever saw ----------

   Every breed above carries three coats and six eye colours, all of them
   drawn, all of them working. A player meets them once — on the sheet
   that adopts the animal — picks one, and never sees the other two
   again. Eighteen coats in the game, six of them ever displayed.

   That is the answer to the thing test/economy.js has been complaining
   about for two months. The shop runs out of things to want around the
   fourth week; coins keep arriving and there is nothing left to spend
   them on, which quietly ends the reason to clear the next level. Every
   fix for that so far has been more colours of something — four more
   collars, six more room themes — and they work, but a room theme is not
   what a player in a pet game is trying to buy.

   Changing the animal is. It costs no new art, because the art has been
   in the file since the first week, and it is per-animal rather than
   per-house: six pets is twelve coats a player might want instead of one
   theme they might. Priced above a hat and below a room, because that is
   what it is — bigger than a thing they are wearing, smaller than the
   place they live.

   The coat and eyes an animal was adopted with are theirs, and always
   were. Nothing anybody already had is behind this. */
const GROOM = { coat: 220, eye: 120 };

/* ---------- the stretches of the lane ----------

   The lane was sixty levels arranged as a corridor. It already had a
   rhythm — isGate() marks every tenth — but nothing on the screen said
   where you were or what you were walking toward, so the middle of the
   game read as flat however well the curve underneath it was tuned. A
   player with no destination has no reason to want the next one.

   Six named stretches of ten, each with its own ground. The tint is the
   part that does the work: the lane visibly changes colour under you as
   you cross into a new one, which is the difference between a corridor
   and a journey, and it costs one gradient stop rather than a screen.

   Past sixty the run is generated and so are the names — it keeps
   walking, and says which time round it is.

   `day` and `dusk` are the ground the lane is drawn on, light and dark.
   They stay close in value on purpose: this is a puzzle board's
   backdrop, and a stretch that shouts is a stretch you stop looking
   past. */
const CHAPTERS = [
  { id: 'doorstep', en: 'The Doorstep',    tr: 'Kapı Önü',      day: '#B7CE95', dusk: '#20301F' },
  { id: 'allot',    en: 'The Allotments',  tr: 'Bostanlar',     day: '#C8CE8E', dusk: '#2A3220' },
  { id: 'common',   en: 'The Common',      tr: 'Çayır',         day: '#A9CE9E', dusk: '#1E3226' },
  { id: 'canal',    en: 'The Canal Path',  tr: 'Kanal Yolu',    day: '#9CC8B4', dusk: '#1B3030' },
  { id: 'orchard',  en: 'The Old Orchard', tr: 'Eski Bahçe',    day: '#CDC08D', dusk: '#302B1E' },
  { id: 'home',     en: 'Home Again',      tr: 'Eve Dönüş',     day: '#C6BE9E', dusk: '#2B2A22' }
];
/* which stretch a level belongs to, and how far into it. BLOCK lives in
   11-design.js, which is read after this one — the bundle is one scope
   and these are only ever called after boot, so the reference resolves. */
function chapterIdx(n) { return Math.floor((Math.max(1, n) - 1) / BLOCK); }
function chapterOf(n) { return CHAPTERS[chapterIdx(n) % CHAPTERS.length]; }
/* how many times round the lane this is; 0 for the authored sixty */
function chapterLap(n) { return Math.floor(chapterIdx(n) / CHAPTERS.length); }
function chapterName(n) {
  const ch = chapterOf(n);
  const lap = chapterLap(n);
  const base = loc(ch);
  return lap ? base + ' ' + (lap + 1) : base;
}
/* the first level of the stretch this one is in, and the last */
function chapterFirst(n) { return chapterIdx(n) * BLOCK + 1; }
function chapterLast(n) { return chapterFirst(n) + BLOCK - 1; }
/* the ground a stretch is drawn on, in whichever theme is up */
/* The caller passes the time of day rather than this table reaching
   into the palette: a list of chapters should not know that a dusk
   theme exists, only that each of its stretches has two grounds. */
function chapterGround(n, dusk) { const ch = chapterOf(n); return dusk ? ch.dusk : ch.day; }

/* ---------- somebody to bring home ----------

   The lane had places and no reason to walk it. Ten levels were a
   stretch with a name and a gate at the end, and what waited behind the
   gate was a chest. The games this one sits beside give every block of
   levels something that is restored, opened or rescued by it; here the
   whole premise is animals that come home with you, and the lane had
   none on it.

   So every stretch has one. A line on the home card says where it has
   been seen, the gate's own card says who is behind it, and clearing
   the gate brings it home: a card with its portrait and what it did
   next, and a place on the family page's wall. It is not a seventh
   breed to raise — the six you adopt are the game, and a hundred pets
   to feed would be a chore — it is the reason the gate was worth it.

   Two tales for each of the six places, taken in turn as the lane comes
   round again, and fifty names, so a hundred stretches each have a
   different animal even where they share a tale. Who was brought home
   is read from the gates already cleared, so a save from before this
   has its wall filled in. */
const STRAY_NAMES = ['Pamuk', 'Biscuit', 'Zeytin', 'Mango', 'Fındık', 'Pepper', 'Boncuk', 'Olive', 'Tarçın', 'Mochi',
  'Duman', 'Peanut', 'Karamel', 'Juniper', 'Lokum', 'Clover', 'Badem', 'Pickle', 'Şeker', 'Maple',
  'Köfte', 'Nutmeg', 'Paşa', 'Tofu', 'Minnoş', 'Sprout', 'Çakıl', 'Waffle', 'Limon', 'Button',
  'Fıstık', 'Truffle', 'Bulut', 'Ginger', 'Kestane', 'Noodle', 'Tüy', 'Pumpkin', 'Gece', 'Marble',
  'Susam', 'Fig', 'Çıtır', 'Dumpling', 'Yumak', 'Basil', 'Kömür', 'Toffee', 'Ponçik', 'Acorn'];
const STRAY_TALES = {
  doorstep: [
    { where: { en: 'Somebody small has been sleeping in the flowerpot by the gate.', tr: 'Kapının yanındaki saksıda minik biri uyuyup duruyor.' },
      home:  { en: '{name} came out of the flowerpot for the last biscuit and has not left since.', tr: '{name} son bisküvi için saksıdan çıktı, bir daha da gitmedi.' } },
    { where: { en: 'A pair of eyes watches the step from under the neighbour\'s car.', tr: 'Komşunun arabasının altından bir çift göz kapıyı izliyor.' },
      home:  { en: '{name} decided the step was warmer than the car.', tr: '{name} kapı önünün arabadan daha sıcak olduğuna karar verdi.' } }
  ],
  allot: [
    { where: { en: 'Something has been stealing beans from the allotments. It has a tail.', tr: 'Bostandan biri fasulye aşırıyor. Kuyruğu var.' },
      home:  { en: '{name} traded the bean rows for a bowl with a name on it.', tr: '{name} fasulye sıralarını üstünde adı yazan bir mama kabına değişti.' } },
    { where: { en: 'There are paw prints in the wet cement by the shed.', tr: 'Kulübenin yanındaki ıslak betonda pati izleri var.' },
      home:  { en: '{name} left prints all the way to your door.', tr: '{name} senin kapına kadar iz bıraktı.' } }
  ],
  common: [
    { where: { en: 'A little one keeps chasing the sheep on the common, and losing.', tr: 'Çayırda bir ufaklık koyunları kovalayıp duruyor; hep kaybediyor.' },
      home:  { en: '{name} gave up on sheep. You are easier to herd.', tr: '{name} koyunlardan vazgeçti. Seni gütmek daha kolay.' } },
    { where: { en: 'The scarecrow has a lodger this week.', tr: 'Korkuluğun bu hafta bir kiracısı var.' },
      home:  { en: '{name} moved out of the scarecrow\'s coat and into the warm.', tr: '{name} korkuluğun ceketinden çıkıp sıcak eve taşındı.' } }
  ],
  canal: [
    { where: { en: 'Something is shivering under the footbridge on the canal path.', tr: 'Kanal yolundaki köprünün altında biri titriyor.' },
      home:  { en: '{name} crossed the bridge at last, to your side of it.', tr: '{name} sonunda köprüyü geçti; senin tarafına.' } },
    { where: { en: 'Somebody rides the coal barge up and down and never gets off.', tr: 'Biri kömür mavnasıyla bir aşağı bir yukarı gidiyor, hiç inmiyor.' },
      home:  { en: '{name} got off at your stop.', tr: '{name} senin durağında indi.' } }
  ],
  orchard: [
    { where: { en: 'Someone is stuck up the oldest apple tree, pretending not to be.', tr: 'En yaşlı elma ağacında biri mahsur kalmış, ama belli etmiyor.' },
      home:  { en: '{name} came down for you, and only for you.', tr: '{name} ağaçtan senin için indi; sadece senin için.' } },
    { where: { en: 'The windfalls keep being rolled into a pile by somebody unseen.', tr: 'Yere düşen elmaları görünmeyen biri bir yere yığıyor.' },
      home:  { en: '{name} brought you the best apple. It has tooth marks.', tr: '{name} sana en güzel elmayı getirdi. Üstünde diş izi var.' } }
  ],
  home: [
    { where: { en: 'A wet nose has been pressed to the bakery window all morning.', tr: 'Sabahtan beri fırının camına ıslak bir burun yapışmış.' },
      home:  { en: '{name} followed the smell of biscuits all the way home.', tr: '{name} bisküvi kokusunu eve kadar takip etti.' } },
    { where: { en: 'Someone has been following you since the corner, three steps behind.', tr: 'Köşeden beri biri üç adım arkandan geliyor.' },
      home:  { en: '{name} stopped pretending not to follow you.', tr: '{name} seni takip etmiyormuş gibi yapmayı bıraktı.' } }
  ]
};
/* the stray of the stretch level n is on; k counts stretches from 0 */
function strayOf(k) {
  const first = k * BLOCK + 1;
  const ch = chapterOf(first), lap = chapterLap(first);
  const breed = (k * 5 + 2) % BREEDS.length;
  return {
    k: k, gate: (k + 1) * BLOCK, breed: breed,
    coat: (1 + Math.floor(k / BREEDS.length)) % BREEDS[breed].coats.length,
    name: STRAY_NAMES[k % STRAY_NAMES.length],
    tale: STRAY_TALES[ch.id][lap % 2]
  };
}
function strayAt(n) { return strayOf(chapterIdx(n)); }

/* ---------- abilities ---------- */
const ABILITIES = {
  pounce: {
    steps: [1, 2, 3], enUnit: ['tile', 'tiles'], trUnit: 'taş',
    en: 'Pounce', tr: 'Zıpla',
    enDesc: 'Lands on a goal tile and blows open everything around it.',
    trDesc: 'Bir hedef taşın üstüne atlar, etrafındaki her şeyi patlatır.'
  },
  dig: {
    steps: [4, 7, 10], enUnit: ['blocker', 'blockers'], trUnit: 'engel',
    en: 'Dig', tr: 'Eşele',
    enDesc: 'Tears through crates, mud and ice wherever they are.',
    trDesc: 'Kasaları, çamuru ve buzu nerede olursa olsun parçalar.'
  },
  shadow: {
    steps: [2, 3, 4], enUnit: ['rocket', 'rockets'], trUnit: 'roket',
    en: 'Shadow', tr: 'Gölge',
    enDesc: 'Leaves rockets behind on tiles you did not expect.',
    trDesc: 'Rastgele taşların üstüne roket bırakır.'
  },
  fetch: {
    steps: [4, 6, 8], enUnit: ['tile', 'tiles'], trUnit: 'taş',
    en: 'Fetch', tr: 'Getir',
    enDesc: 'Runs off and brings back goal tiles from all over the board.',
    trDesc: 'Tahtanın her yerinden hedef taşları toplayıp getirir.'
  },
  chorus: {
    steps: [1, 2, 3], enUnit: ['cross', 'crosses'], trUnit: 'artı',
    en: 'Chorus', tr: 'Miyav',
    enDesc: 'One long yowl clears a whole row and column.',
    trDesc: 'Uzun bir miyavla bir satırı ve bir sütunu temizler.'
  },
  snuffle: {
    steps: [4, 6, 8], enUnit: ['tile', 'tiles'], trUnit: 'taş',
    en: 'Snuffle', tr: 'Kokla',
    enDesc: 'Sniffs out tiles and turns them into what you actually need.',
    trDesc: 'Taşları koklar, ihtiyacın olan taşa çevirir.'
  }
};
/* extra moves a stage is worth, and the last word on it: this is the
   only unbounded reward the game had, and it retuned every level. */
const STAGE_MOVES = [0, 1, 2];
/* how a pet is built at each stage: overall size, then the squash that
   makes a young one squat. Applied in drawBody, about the floor line. */
const STAGE_BUILD = [
  { k: .80, sx: 1.07, sy: .94, head: .045 },
  { k: .91, sx: 1.03, sy: .98, head: .018 },
  { k: 1,   sx: 1,    sy: 1,   head: 0 }
];
const STAGES = [
  /* en/tr are the label; the phrase is what goes in a sentence */
  { id: 'baby', en: 'Kitten', enDog: 'Puppy', tr: 'Yavru', bond: 0,
    ph: 'a kitten', phDog: 'a puppy', phTr: 'bir yavru' },
  { id: 'young', en: 'Young', enDog: 'Young', tr: 'Genç', bond: 6,
    ph: 'a young cat', phDog: 'a young dog', phTr: 'genç' },
  { id: 'adult', en: 'Grown', enDog: 'Grown', tr: 'Yetişkin', bond: 14,
    ph: 'all grown up', phDog: 'all grown up', phTr: 'koca bir yetişkin' }
];

/* ---------- the economy, in one table ----------

   Every payout and every price used to be a literal at the place it was
   spent: the level reward inside showWin, the walk inside dailyDone, the
   heart refill inside the sheet that sells it. test/economy.js could not
   read any of them, so it kept its own copies and guarded them by
   searching the source for the exact line — which caught drift by
   failing, loudly, every time anyone touched a number.

   The two columns have to be read together or neither means anything.
   They are one table now, and the simulation reads the real values. */
const ECON = {
  /* what a cleared level pays. Halved from (30, 22, /1400): the old
     curve paid about 113 coins for a three-starred level and the whole
     catalogue is 10,023, so a month of ordinary play bought everything
     the game sells twice over and kept 13,826 in change. */
  /* Down by a sixth on 25 Sep 2026, with the shelf halved (BADGES): a new
     player played through by tools/firstrun.js held 1,657 coins after ten
     levels and five minutes, a second animal in the first session and
     all six by day 14 in test/economy.js, and a month ended with four
     thousand coins and nothing left to spend them on. See README, "The
     money meant nothing by the second week". */
  /* And by a third again on 30 Sep 2026, by the owner's call to run the
     money tight but fair. A month of ordinary play still earned 18,285
     coins against a 17,533-coin catalogue: every hat, room and animal
     the game sells was bought inside thirty days, so nothing priced in
     coins was ever a reason to come back, or to open the treat store. The
     booster prices go up with it, below, and treats can now be turned
     into coins (COIN_PURSES) — so the player who wants the room finished
     sooner has somewhere to go, and the one who does not still gets there
     by playing. test/economy.js prints the month before and after. */
  winBase: 10, winPerStar: 7, winPerScore: 3600,
  /* and what it pays the second time. A cleared level paid full price
     forever, which made the best coin-per-minute in the game "replay
     level 3", and made every price downstream a fiction. Beating your
     own score still pays, because that is a reason to go back that
     isn't farming. */
  replayRate: .10, replayBestRate: .25,

  dailyWalkCoins: 55, dailyWalkTreats: 1,
  /* treats on the gift ladder: day 4 and day 7 only, 1 and 3. Was day
     3, 6 and 7 for 2, 2 and 5 — nine a week, on top of fourteen from
     the walk. */
  giftTreats: { 4: 1, 7: 2 },
  /* the two bounded ones. These are paid once per level, so they are
     capped by how much game there is rather than by how long you play,
     and they are the reward for playing well rather than for showing
     up. Kept, but the every-fifth bonus comes down from 2. */
  /* Measured, once test/economy.js could see hearts: free treat income
     came to six a day, and this table was written for five. The gap is
     the whole reason the carry-on offer was a formality — a month of
     ordinary play earned 179 treats against the 162 it wanted, so the
     nine-treat decision was never a decision.

     The milestone moves from every fifth level to every tenth, which is
     where most of the excess was, and the seventh-day gift comes down by
     one. Three stars still pays: that one is for playing well, and it is
     the last treat income to touch. */
  /* THREE STARS PAY A TREAT ON A GATE, AND ONLY THERE.

     Re-measured with the game's own heart rule and each level's own clear
     rate: free income still covered the carry-on often enough that the
     offer was a formality for half the month, and three stars on an
     ordinary level was the largest single source of it. A treat is the
     currency that ends a wall, so it is paid at the walls: three-starring
     a gate is the hardest thing in a block, and it still pays. */
  threeStarTreats: 0, threeStarTreatsGate: 1, milestoneTreats: 1, milestoneEvery: 10, chestCoins: 30,

  /* thirty, which is the genre's number: a full set in two and a half
     hours rather than two. It only matters to somebody who has lost five
     levels, because a win gives its heart back. */
  heartRefillMin: 30,
  /* the sinks. Nine treats to carry on is Candy Crush's number for the
     same offer, and at roughly five treats a day of free income it is a
     real decision rather than a formality — the old price was 2, which
     is not a decision, and 3 for a full set of hearts meant the wait
     never had to be waited. */
  continueTreats: 9, continueMoves: 5,
  /* A second carry-on, at a higher price. Five moves is not always enough,
     and the moment it is not is the moment a player most wants to finish
     — so there is a second offer, once, and it costs what the genre
     charges for the second: close to double. There is no third. */
  continueTreats2: 18,
  /* AND IN COINS (1.4). Carrying on was treats only, so the one moment a
     player most wants to spend could not be paid with the money the game
     gives them, and coins piled up with less to buy once the furniture
     went to the house project (52-project.js). Five hundred is about a
     dozen first clears' pay — dear enough to be a decision, near enough
     to be reached — and a second carry-on costs nearly double, as the
     treat price does. */
  continueCoins: 500, continueCoins2: 900,
  /* Was twelve, against a player who is holding seven at the moment
     the pool empties — which made it not an offer but a wall with a
     price written on it. Nine is the carry-on price, and a player who
     has just been stopped should be looking at a number they recognise. */
  /* Twelve. Nine matched the carry-on so the number would be familiar,
     but a full set of hearts is five attempts and a carry-on is one — they
     were never the same size of thing. */
  heartRefillTreats: 12,
  /* and the gate on the offer. An extra five moves at 20% of the goal
     is not an offer, it is a sale of a lost level — the player finds
     that out after paying, once, and then never trusts the button
     again. Below this the card does not carry it at all. */
  /* Lowered from .70 on 30 Sep 2026. At seven tenths the offer reached a
     player only when the level was nearly done, and test/economy.js had
     it offered fifteen times in a month — the one real sink in the game,
     shown to almost nobody. At half the goal, five moves still finishes
     a board more often than not (the moves are worth more on a board
     that is half cleared, not less), so the offer is still honest: it is
     not sold to somebody who is a long way off. */
  continueAt: .50,
  /* what a rewarded video carries on with: three moves, where nine treats
     buy five. The video is the free way through, and it should be the
     smaller one, or nobody would ever pay for the other. */
  adMoves: 3,
  /* the first clear of a hard level, and of a super-hard one (tierOf,
     11-design.js): paid for being warned about */
  hardPay: 1.5,
  superPay: 2
};

/* ---------- where this game lives, once it lives anywhere ----------

   Two links, and everything that needs one is switched off until it has
   one. That is deliberate: a "rate us" button that opens a 404 and a
   "tell a friend" that shares a dead address are both worse than no
   button at all, and both are the kind of thing that ships because
   somebody meant to come back to it.

   The Play address is deterministic — it is the applicationId in
   android/app/build.gradle and nothing else — so it is filled in here
   and will start working the day the listing goes live. Apple's is a
   number App Store Connect assigns when the app record is created; it
   was blank until the record existed, and is filled in below.

   `storeLink()` is the only reader. Nothing in the game asks which
   platform it is on to decide whether to offer a share; it asks this,
   and gets null when there is nowhere to send anybody. */
const STORE_LINKS = {
  play: 'https://play.google.com/store/apps/details?id=com.pawtika.game',
  /* the number App Store Connect gave the app record (Apple ID
     6818820766, read off the App Information page on 4 Oct 2026). The
     address answers only once the app is on sale; until then a share
     from iOS leads to a page that is not there yet. */
  apple: 'https://apps.apple.com/app/id6818820766',
  /* where privacy.html is hosted. Both stores ask for this address, and
     settings links to it once it is filled in (App Store Review 5.1.1
     wants the policy reachable from inside the app as well). */
  privacy: 'https://aydin3417.github.io/biscuit-lane/privacy.html'
};
/* Whether this is the app or the web page. Asked here rather than
   reading 75-native.js's `NATIVE`, because that file is the last one
   loaded and the interface would then be naming something below it —
   see test/deps.js, which calls that a cycle and is right to. */
function nativeShell() {
  return !!(typeof window !== 'undefined' && window.Capacitor &&
    window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}
/* ---------- the one server ----------

   Two things a game that earns money cannot do from the phone alone:
   know how players are getting on, and know that a purchase is real.
   Both go to one small Supabase project (server/supabase/ in this
   repository): an analytics intake and a purchase check, and nothing
   else — no accounts, no saves, no names.

   Empty, both are off and the game is exactly what it was before this
   existed: events stay in the ring buffer on the phone, and purchases
   are granted on the store's word. Fill in the project URL and its
   publishable (anon) key — both are public by design, the database is
   closed to them by row-level security — and the next build sends. */
const BACKEND = {
  /* the "Pawtika" organisation's project, Ireland (eu-west-1); schema and
     both functions deployed 3 Oct 2026 */
  url: 'https://emkdfbpzlreozepcoykn.supabase.co',
  key: 'sb_publishable_gGZirwhi9sDI68ZV12XBgw_67aqkVJe'
};
/* Not from a developer's machine. The test suites and the dev tools play
   whole levels on localhost, and every one of them would otherwise land in
   the same table as the players — a level funnel with a solver in it. The
   app on a phone is also served from "localhost" (capacitor://localhost,
   https://localhost), which is why the shell is asked first; a browser on
   localhost sends only when pawtika-debug says so. */
function backendOn() {
  if (!(BACKEND.url && BACKEND.key)) return false;
  if (nativeShell()) return true;
  try {
    const h = location.hostname;
    if (h === 'localhost' || h === '127.0.0.1' || h === '') return localStorage.getItem('pawtika-debug') === '1';
  } catch (e) { return false; }
  return true;
}
function backendCall(fn, body) {
  return fetch(BACKEND.url.replace(/\/$/, '') + '/functions/v1/' + fn, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: BACKEND.key, Authorization: 'Bearer ' + BACKEND.key },
    body: JSON.stringify(body),
    /* the telemetry batch is sent as the app goes to the background, and
       a request the page has not finished can be dropped when iOS
       suspends it; keepalive lets it outlive the page (64 KB cap, and a
       batch of 120 events is well under it) */
    keepalive: fn === 'track'
  });
}
/* 'ios', 'android' or 'web' — for the few things that differ by store */
function nativePlatform() {
  const C = typeof window !== 'undefined' && window.Capacitor;
  return C && C.getPlatform ? C.getPlatform() : 'web';
}
function storeLink() {
  const ios = typeof window !== 'undefined' && window.Capacitor &&
    window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios';
  const url = ios ? STORE_LINKS.apple : STORE_LINKS.play;
  return url || null;
}

/* ---------- what is for sale ----------

   Prices are the sizes the genre has settled on, and they are not the
   point of the design: the point is that a player who never opens this
   file can still finish everything in it, slower. The jar below is the
   one I would keep if I could keep only one.

   `usd` is a fallback label only. A live store reports the real price in
   the player's own currency, and that is what gets shown — a hardcoded
   dollar figure is wrong in most of the world, and wrong by a lot in
   Turkey, where it also ages badly month to month. */
/* THE TWO LARGER SIZES, and what they must not do.

   The shop stopped at $4.99, which is a ceiling rather than a price
   list. test/economy.js has a player on twenty-four levels a day
   running dry and refilling ten times a month, and the only thing on
   sale for them was the same paper bag again. So there are two more
   sizes, and each gives more treats for the dollar than the one below
   it — 20, 22, 24 and 26 — which is what makes a bigger size an honest
   offer rather than a bigger bill. The star moves to the largest,
   because that is where the best rate among the packs now is.

   None of them reaches the jar. The jar is 33 a dollar and stays the
   best rate in the game, for the reason written above it: those are
   treats the player filled by playing, and a pack is only ever the
   second-best way to get them. test/till.js holds all of this to the
   arithmetic, so a price change that breaks it fails a test rather
   than a promise. */
const TREAT_PACKS = [
  { id: 'pocket', sku: 'treats_pocket_40', treats: 40, usd: '$1.99', en: 'Pocketful', tr: 'Bir avuç' },
  { id: 'bag', sku: 'treats_bag_110', treats: 110, usd: '$4.99', en: 'Paper bag', tr: 'Torba' },
  { id: 'tin', sku: 'treats_tin_240', treats: 240, usd: '$9.99', en: 'Biscuit tin', tr: 'Kutu', infinite: 60 },
  { id: 'sack', sku: 'treats_sack_520', treats: 520, usd: '$19.99', en: 'Feed sack', tr: 'Çuval', best: true, infinite: 180 }
];

/* ---------- coins for treats ----------

   Coins could only be earned by playing, and treats could not be turned
   into them, so the thing most players actually want to hurry — the
   room, the second animal, a booster before a wall — had no way to be
   hurried. With the coin faucet cut by a third (ECON, 30 Sep 2026) that
   would only have been a slower game, so the purse is the other half of
   the same change: every size gives more coins per treat than the one
   below it, and the smallest is still a fair trade (twenty treats for
   about nine levels' worth of first-clear coins). */
const COIN_PURSES = [
  { id: 'handful', treats: 20, coins: 350, en: 'A handful', tr: 'Bir avuç' },
  { id: 'pouch', treats: 50, coins: 950, en: 'A pouch', tr: 'Bir kese' },
  { id: 'chest', treats: 120, coins: 2500, en: 'A strongbox', tr: 'Bir kasa', best: true }
];

/* ---------- the welcome pack ----------

   Once per player, and the only thing in the shop with a limit on it.

   The first purchase is the hard one. Somebody who has never paid for
   anything in a game is being asked for a card by a stranger, and every
   later offer is easier than that one — so the first offer is the best
   one, and it says plainly what it is. Nothing in it expires, nothing
   counts down, and it is shown only inside the treat sheet, which the
   player opened themselves: at the chip, or at the lose card when they
   were short for the carry-on. It is not a popup. A pack that ambushes
   somebody on the map buys one sale and loses the second.

   What is in it, and why that much. Sixty treats is thirty a dollar,
   better than any pack and still short of the jar. The boosters are the
   ones a stuck level wants — three +5 move starts, three hammers, two
   shuffles — which is six hundred coins at shop prices, about ten
   three-starred levels of income, handed over once. Generous on
   purpose, and harmless for the same reason: there is one of it, and
   the months after it are the months the economy file measures.

   It is a consumable like everything else here, and "once" is kept by
   the save rather than by the store: a reinstall is a new player and is
   offered it again. */
const STARTER = {
  sku: 'starter_pack', usd: '$1.99',
  treats: 60,
  boosters: { moves: 3, hammer: 3, shuffle: 2 },
  /* an hour in which a lost level costs no heart — the thing a first-week
     player runs into first, handed over before they run into it */
  infinite: 60
};

/* ---------- the season book ----------

   The one part of this file that sells engagement rather than relief.

   Everything else the game charges for is bought at a moment of wanting
   something now: nine treats because the level was nearly won, three
   pounds because the jar is full. Those moments were rare here on purpose
   — a cared-for pet cleared the run nearly nine times in ten and hearts
   never ran dry — and the run is harder by a dose now (11-design.js), but
   a shop whose whole stock is "you lost" is still a thin shop, which is
   why the book exists.

   The book is that third thing, and it is the format the genre settled
   on because it is the only one that pays for playing rather than for
   failing: stamps come from clearing levels, the track pays out either
   way, and the paid side is bought once and then earned. Nobody is ever
   sold a way past a board.

   THE NUMBERS, and why each one.

   A season is four weeks because that is how long a habit survives being
   named. Thirty tiers at nine stamps is 270; ordinary play — six levels
   a day, most of them cleared, the walk taken — earns about ten a day,
   so 280 in a season. The player who plays the way this game expects
   finishes it with a couple of days spare. That is deliberate and it is
   the difference between a pass and a con: a track nobody reaches is a
   track sold on a promise it never meant.

   The paid side is 4.99 against a 4.99 pack of 110 treats. It holds a
   hundred and twenty, plus the cosmetics, and it takes a month of
   playing to collect. A pass has to beat the pack it sits next to,
   because the pack only asks for money and the pass asks for the month
   as well. */
const SEASON_DAYS = 28;
const SEASON_EPOCH = 20454;      /* a Monday, so seasons start on one */
const PASS = {
  sku: 'season_book', usd: '$4.99',
  tiers: 30, per: 9,
  /* what play is worth, before any of it is spent */
  stamps: { clear: 1, threeStar: 1, walk: 2, gate: 5 }
};

/* The track. `free` is paid to everybody, `paid` only once the book is
   bought — and then for every tier already reached, which is the whole
   reason anybody buys one in the third week rather than the first. */
const PASS_TRACK = [
  /* THE FREE COLUMN WAS PAYING FOR THE SHOP.

     Measured once test/economy.js could finally see this table: 2,516
     coins a season, 7,748 over three months — against a catalogue that
     costs 12,073 to buy outright. The free side of the book was handing
     over two thirds of everything the game sells, on top of an income
     that already outran the shop, and the result was the shop running
     dry on day twenty-three instead of day twenty-eight. A reward that
     buys what the player was going to buy anyway is not felt as a
     reward; it is only felt later, as a shop with nothing in it.

     Rebalanced towards things that get used up rather than banked. A tin
     of stew is eaten, a hammer is thrown at a level and gone; a hundred
     coins sits in the purse and quietly shortens the game. Same number
     of tiers, same rhythm, about half the standing value. */
  /* THE PAID COLUMN WAS A COLUMN OF THINGS THE SHOP ALREADY SOLD.

     Its collars cost forty coins next door and its hats ninety and one
     hundred and eighty, so apart from the treats it offered nothing a
     player could not already have — and the treats came to 114 against
     110 in the bag at the same price. Now it carries what money buys
     nowhere else: three collars and two rooms that exist only here, and
     two hours of unlimited hearts in three pieces. The last three treat
     tiers go from eight to ten, so the column holds 120 and still beats
     the pack beside it, which is the rule the book is sold under. */
  { free: { coins: 60 },                 paid: { treats: 3 } },
  { free: { food: 'kibble' },            paid: { treats: 3 } },
  { free: { boost: 'shuffle' },          paid: { infinite: 30 } },
  { free: { treats: 1 },                 paid: { treats: 4 } },
  { free: { coins: 70 },                 paid: { collar: 'amber' } },
  { free: { food: 'tuna' },              paid: { treats: 4 } },
  { free: { food: 'kibble' },            paid: { treats: 4 } },
  { free: { boost: 'hammer' },           paid: { treats: 5 } },
  { free: { coins: 75 },                 paid: { theme: 'harbour' } },
  { free: { treats: 2 },                 paid: { treats: 5 } },
  { free: { food: 'kibble' },            paid: { treats: 5 } },
  { free: { food: 'stew' },              paid: { infinite: 30 } },
  { free: { coins: 80 },                 paid: { treats: 5 } },
  { free: { boost: 'moves' },            paid: { treats: 6 } },
  { free: { food: 'kibble' },            paid: { collar: 'jade' } },
  { free: { treats: 1 },                 paid: { treats: 6 } },
  { free: { coins: 85 },                 paid: { treats: 6 } },
  { free: { food: 'tuna' },              paid: { keepsake: 'paw' } },
  { free: { food: 'kibble' },            paid: { treats: 6 } },
  { free: { coins: 90 },                 paid: { treats: 7 } },
  { free: { boost: 'hammer' },           paid: { theme: 'meadow' } },
  { free: { treats: 2 },                 paid: { treats: 7 } },
  { free: { food: 'kibble' },            paid: { treats: 7 } },
  { free: { coins: 95 },                 paid: { treats: 7 } },
  { free: { food: 'stew' },              paid: { collar: 'starry' } },
  { free: { food: 'tuna' },              paid: { treats: 10 } },
  { free: { coins: 100 },                paid: { treats: 10 } },
  { free: { treats: 2 },                 paid: { treats: 10 } },
  { free: { boost: 'shuffle' },          paid: { infinite: 60 } },
  { free: { coins: 110 },                paid: { keepsake: 'photo' } }
];

/* Which season it is, and how far through. Both are worked out from the
   date rather than stored, so a save that has been shut for two months
   comes back into the right one instead of resuming a season that
   ended.

   THE SEASON IS THE PLAYER'S, NOT THE CALENDAR'S, and that took a
   screenshot to notice. Both of these read from a fixed epoch — a
   Monday in 2026 — so every player in the world was in the same season
   at the same time, which is how a game with no leaderboard, no friends
   list and nothing shared between two people ends up with a synchronised
   clock nobody can see the point of.

   What it cost: an install lands uniformly across the twenty-eight days,
   so half of them arrive with under a fortnight left, and the home
   screen offers those players a thirty-tier book — two hundred and
   seventy stamps, four weeks of ordinary play — with eleven days to
   finish it. On the day I looked the game was reading "Tier 6 of 30 · 3
   days left" and the buy button was live underneath it. Anybody who took
   that offer would have been right to ask for their money back.

   Anchored to the player's own first day instead, everybody gets
   twenty-eight of them. The book is worth the same to the person who
   installed this morning as to the one who installed a fortnight ago,
   which is the only version of this offer that is not a lottery on
   install date. `start` is that day, and the epoch below is what these
   fall back to for anyone asking about the calendar rather than a save —
   test/economy.js does, and it has no player. */
function seasonNo(start, dayNo) {
  const d = dayNo === undefined ? dayNumber() : dayNo;
  const s = start === undefined ? SEASON_EPOCH : start;
  return Math.floor((d - s) / SEASON_DAYS);
}
function seasonDaysLeft(start, dayNo) {
  const d = dayNo === undefined ? dayNumber() : dayNo;
  const s = start === undefined ? SEASON_EPOCH : start;
  return SEASON_DAYS - (((d - s) % SEASON_DAYS) + SEASON_DAYS) % SEASON_DAYS;
}
/* Tier reached, capped: stamps past the end of the track are not lost so
   much as simply not worth anything, which is what every one of these
   does and what stops the last week being dead time for anybody ahead. */
function passTier(stamps) {
  return Math.min(PASS.tiers, Math.floor((stamps || 0) / PASS.per));
}

/* What the book would hand over if it were bought right now: everything
   on the paid side up to the tier already reached, counted in treats.

   The same arithmetic the jar does, for the same reason. The jar refuses
   to be opened before it holds more than the pack beside it costs,
   because an offer that is worse than the one next to it is only ever
   taken by somebody who did not check. The book sits next to a hundred
   and ten treats for the same money and has the same duty.

   Only treats are counted. The paid track also carries collars, hats and
   a keepsake, and they are worth something — but they are worth
   something to a player who wanted them, and this number exists to
   answer "would this be a bad deal for somebody who did not". Undercounting
   is the safe direction. */
function passBanked(stamps) {
  const tier = passTier(stamps);
  let treats = 0;
  for (let i = 0; i < tier && i < PASS_TRACK.length; i++) treats += PASS_TRACK[i].paid.treats || 0;
  return treats;
}

/* ---------- the treat jar ----------

   A jar on the shelf that fills while you play and is opened for money.
   It is the friendliest thing in this file by a distance: it cannot be
   bought before it has been earned, the number in it is the player's own
   play rather than a price, and nothing is taken away from anyone who
   never opens it — the jar simply stops filling when full.

   It is also the only offer here that gets better the longer you have
   been playing, which is the opposite of how a difficulty paywall
   works, and it is why this is the one I would keep.

   It was 2 a level into a jar of 150, which is seventy-five levels —
   twelve and a half days at the rate this game is actually played, and
   six moments in three months. That is not a jar on a shelf, it is an
   offer that turns up twice a season, and for anybody who never opens it
   the thing fills once and then sits there for good. At 3 into 100 it
   comes round every thirty-four levels, call it a week, which is the
   rhythm the mechanic is for: something you notice filling.

   The size is also the price. A hundred treats for the jar's money
   against a hundred and ten for two-thirds more is deliberately the best
   rate in the game, because the jar is the offer you earned and the
   packs are the offer you did not. */
/* Four a level now, which fills it in twenty-five levels rather than
   thirty-four: the jar is the fairest offer in the game — treats the
   player filled by playing — so it is the one that should come round most
   often, rather than the one that comes round least. */
const JAR = { perLevel: 4, cap: 100, sku: 'treat_jar', usd: '$2.99' };

/* ---------- the chest at the gate ----------

   Every tenth level already paid a treat the first time through, and the
   map marked it with a treat pip the size of a star. The genre's leaders
   put a chest on the map instead, a few levels ahead of the player where
   it can be seen coming, because "two more levels to the chest" is the
   sentence that turns one more level into three.

   The treat stays — the chest holds it — and adds a booster and a few
   coins. The booster rotates through the four so a player meets each of
   them for free before being asked to buy one. The coins are few on
   purpose: the economy was cut on 25 Sep 2026 because coins meant
   nothing, and forty a block is under one cleared level's worth. */
const CHEST_BOOSTERS = ['hammer', 'shuffle', 'moves', 'swap'];
function gateChest(n) {
  return {
    coins: ECON.chestCoins,
    treats: ECON.milestoneTreats,
    booster: CHEST_BOOSTERS[Math.floor(n / ECON.milestoneEvery - 1) % CHEST_BOOSTERS.length]
  };
}

/* ---------- a run of good days ----------

   The win streak, the mechanic the genre's leaders settled on: clear a
   new level and the next one starts with something already on the
   board, clear that and it starts with more, lose and it is gone. It is
   the one reward that is about the next level rather than the last, and
   the loss it puts on the table is what makes the carry-on a real
   decision — which is why a carry-on bought keeps the run alive.

   Only a level cleared for the first time adds to it; a replay can
   neither build it nor break it, or the fastest way to a full run would
   be level three, four times. The daily walk is outside it for the same
   reason it is outside the stars.

   Measured before it was switched on (test/streak.js, levels 61-160,
   eight games a level, bare pet), clear rate by beat at runs 0 to 3:
   relief 73/79/84/90%, middle 70/70/76/80%, run-up 57/64/65/65%, gate
   46/59/65/71%. The gate was the problem: at a full run the wall at the
   end of every block was gone. So a gate is given one gift fewer than
   the run has earned. Measured again with that rule, the gate reads
   44/43/53/73% and is still the hardest level in its block at every
   run; the 73 against 65 is inside the noise of eighty games. The lane
   (1-60) moves less, 84% bare to 92% at a full run, because it was
   already easy. How often a player arrives at a gate on a full run is
   the product of the three first-try clears before it, about a third at
   the run's own rates, which is what keeps this a reward rather than a
   retune of every level. */
const WIN_RUN = [
  [],
  ['rocket'],
  ['rocket', 'rocket'],
  ['rocket', 'rocket', 'bomb']
];
function winRunGifts(run, gate) { return WIN_RUN[clamp((run || 0) - (gate ? 1 : 0), 0, WIN_RUN.length - 1)]; }

/* ---------- goods ---------- */
const FOODS = [
  { id: 'kibble', en: 'Kibble', tr: 'Mama', cost: 12, food: 26, joy: 2, art: 'kibble', enDesc: 'The everyday stuff.', trDesc: 'Günlük mama.' },
  { id: 'tuna', en: 'Tuna flakes', tr: 'Ton balığı', cost: 34, food: 46, joy: 9, art: 'tuna', enDesc: 'Opens a door across the whole house.', trDesc: 'Kapağı açılınca evin her yerinden koşarak gelirler.' },
  { id: 'stew', en: 'Beef stew', tr: 'Etli güveç', cost: 62, food: 74, joy: 14, art: 'stew', enDesc: 'A proper dinner.', trDesc: 'Doğru dürüst bir akşam yemeği.' },
  { id: 'cake', en: 'Carrot cake', tr: 'Havuçlu kek', cost: 3, treat: true, food: 55, joy: 40, art: 'cake', enDesc: 'For a very good day.', trDesc: 'Çok iyi bir gün için.' }
];
const TOYS = [
  { id: 'yarn', en: 'Ball of yarn', tr: 'Yün yumağı', cost: 45, joy: 18, art: 'yarn', enDesc: 'Rolls under the sofa immediately.', trDesc: 'Anında kanepenin altına kaçar.' },
  { id: 'tennis', en: 'Tennis ball', tr: 'Tenis topu', cost: 70, joy: 26, art: 'tennis', enDesc: 'Comes back damp.', trDesc: 'Islak geri gelir.' },
  { id: 'wand', en: 'Feather wand', tr: 'Tüylü olta', cost: 110, joy: 34, art: 'wand', enDesc: 'Turns any cat into a lunatic.', trDesc: 'Her kediyi delirtir.' },
  { id: 'puzzle', en: 'Puzzle box', tr: 'Bulmaca kutusu', cost: 165, joy: 42, art: 'puzzle', enDesc: 'Twenty minutes of quiet.', trDesc: 'Yirmi dakikalık sessizlik.' }
];
const BOOSTERS = [
  /* Priced for the month in which coins stop having anywhere to go: the
     catalogue runs out around day forty, and a booster that costs nothing
     that matters is not a booster anybody decides to use. */
  { id: 'moves', en: '+5 moves', tr: '+5 hamle', cost: 220, icon: 'plusmove', enDesc: 'Five extra moves before the level starts.', trDesc: 'Bölüm başlamadan beş hamle ekler.' },
  { id: 'hammer', en: 'Hammer', tr: 'Çekiç', cost: 170, icon: 'hammer', enDesc: 'Smash any single tile or blocker.', trDesc: 'Tek bir taşı ya da engeli kırar.' },
  { id: 'swap', en: 'Free swap', tr: 'Yer değiştir', cost: 190, icon: 'swap', enDesc: 'Swap any two tiles, anywhere, for free.', trDesc: 'İstediğin iki taşın yerini hamle harcamadan değiştirir.' },
  { id: 'shuffle', en: 'Shuffle', tr: 'Karıştır', cost: 150, icon: 'shuffle', enDesc: 'Reshuffle the board without spending a move.', trDesc: 'Hamle harcamadan tahtayı karıştırır.' },
  /* START BOOSTERS (1.5), chosen on the level card and lying on the board
     when it deals in, the way the genre sells its first help. Coins had
     one thing a player chose before a level (+5 moves) and the owner's
     question was where coins should go; these are dearer than the moves
     because each does more than five moves do on most boards: a rocket
     clears a line, a bomb a three-by-three, a star a whole colour. */
  { id: 'rocket', en: 'Start rocket', tr: 'Başlangıç roketi', cost: 180, icon: 'rocket', pre: true, enDesc: 'A rocket on the board when the level begins.', trDesc: 'Bölüm başlarken tahtada bir roket.' },
  { id: 'bomb', en: 'Start bomb', tr: 'Başlangıç bombası', cost: 240, icon: 'bomb', pre: true, enDesc: 'A bomb on the board when the level begins.', trDesc: 'Bölüm başlarken tahtada bir bomba.' },
  { id: 'star', en: 'Start star', tr: 'Başlangıç yıldızı', cost: 320, icon: 'rainbow', pre: true, enDesc: 'A star on the board: swap it to clear a whole colour.', trDesc: 'Tahtada bir yıldız: yerini değiştir, bir rengin hepsi gitsin.' }
];
/* what the level card offers, in the order it shows them */
const PRE_BOOSTERS = ['moves', 'rocket', 'bomb', 'star'];
const HATS = [
  { id: 'none', en: 'No hat', tr: 'Yok', cost: 0, art: 'none' },
  { id: 'party', en: 'Party hat', tr: 'Parti şapkası', cost: 60, art: 'party' },
  { id: 'beanie', en: 'Wool beanie', tr: 'Yün bere', cost: 90, art: 'beanie' },
  { id: 'flower', en: 'Daisy', tr: 'Papatya', cost: 75, art: 'flower' },
  { id: 'crown', en: 'Tin crown', tr: 'Teneke taç', cost: 240, art: 'crown' },
  { id: 'chef', en: 'Chef hat', tr: 'Aşçı külahı', cost: 180, art: 'chef' }
];
const COLLARS = [
  { id: 'none', en: 'Bare neck', tr: 'Yok', cost: 0, hex: null },
  { id: 'red', en: 'Red collar', tr: 'Kırmızı tasma', cost: 40, hex: '#D2536A' },
  { id: 'teal', en: 'Teal collar', tr: 'Camgöbeği tasma', cost: 40, hex: '#3E9E9E' },
  { id: 'gold', en: 'Gold collar', tr: 'Altın tasma', cost: 130, hex: '#E0A73C' },
  { id: 'plum', en: 'Plum collar', tr: 'Mor tasma', cost: 40, hex: '#7E62A8' },
  { id: 'bandana', en: 'Bandana', tr: 'Bandana', cost: 95, hex: '#E07A4B', bandana: true },
  /* four more, same reason as the themes above: a collar is one colour
     and a player with six animals wants six of them */
  { id: 'moss',   en: 'Moss collar',    tr: 'Yosun tasma',   cost: 40,  hex: '#7A9463' },
  { id: 'sky',    en: 'Sky collar',     tr: 'Gök tasma',     cost: 40,  hex: '#6FA8D6' },
  { id: 'rose',   en: 'Rose collar',    tr: 'Gül tasma',     cost: 40,  hex: '#E09BB0' },
  { id: 'silver', en: 'Silver collar',  tr: 'Gümüş tasma',   cost: 130, hex: '#B9C2CC' },
  /* Three that are never for sale. The book's paid column used to carry
     collars the shop sold for forty coins, which made it a column of
     things the player could already have. These exist only there; the
     shop lists them once owned, and buyThing refuses `book` outright. */
  { id: 'amber',  en: 'Amber collar',   tr: 'Kehribar tasma', cost: 0, hex: '#E8923A', book: true },
  { id: 'jade',   en: 'Jade collar',    tr: 'Yeşim tasma',    cost: 0, hex: '#2F9C7A', book: true },
  { id: 'starry', en: 'Starry bandana', tr: 'Yıldızlı bandana', cost: 0, hex: '#3C4E8C', bandana: true, book: true }
];
const FURNITURE = [
  { id: 'rug', en: 'Round rug', tr: 'Yuvarlak halı', cost: 80, slot: 'floor', enDesc: 'Warm spot by the window.', trDesc: 'Pencere önünde sıcak bir yer.' },
  { id: 'plant', en: 'Fern', tr: 'Eğrelti otu', cost: 65, slot: 'left', enDesc: 'Will be chewed within a week.', trDesc: 'Bir hafta içinde kemirilecek.' },
  { id: 'shelf', en: 'Shelf', tr: 'Raf', cost: 120, slot: 'wall', enDesc: 'Holds three things and a cat.', trDesc: 'Üç eşya ve bir kedi taşır.' },
  { id: 'lamp', en: 'Floor lamp', tr: 'Lambader', cost: 140, slot: 'right', enDesc: 'Turns the room to evening.', trDesc: 'Odayı akşama çevirir.' },
  { id: 'tower', en: 'Cat tower', tr: 'Kedi kulesi', cost: 260, slot: 'right', enDesc: 'The high ground.', trDesc: 'Evin en yüksek yeri.' },
  { id: 'window', en: 'Bird feeder', tr: 'Kuş yemliği', cost: 190, slot: 'wall', enDesc: 'Television for pets.', trDesc: 'Hayvanlar için televizyon.' },
  { id: 'basket', en: 'Toy basket', tr: 'Oyuncak sepeti', cost: 100, slot: 'left', enDesc: 'Everything ends up on the floor anyway.', trDesc: 'Nasılsa hepsi yere dökülüyor.' },
  { id: 'poster', en: 'Framed print', tr: 'Çerçeveli baskı', cost: 110, slot: 'wall', enDesc: 'A very good dog, painted badly.', trDesc: 'Çok iyi bir köpek, kötü çizilmiş.' },
  /* The pieces below are pictures rather than drawings (art/,
     tools/art-embed.js), and each says where it stands: `at` is
     [x as a share of the room's width, y as a share of the floor from
     the skirting (0) to the front edge (1), height as a share of the
     room]. A `wall` piece puts its top edge y of the way down from the
     ceiling to the skirting instead. Two new slots came with them: `bed`, on the floor
     to the front right, and `top`, across the top of the wall. */
  { id: 'armchair', en: 'Armchair', tr: 'Koltuk', cost: 220, slot: 'chair', at: [.27, .16, .28], enDesc: 'Theirs now. It was never really yours.', trDesc: 'Artık onun. Zaten hiç senin olmadı.' },
  { id: 'beanbag', en: 'Beanbag', tr: 'Armut koltuk', cost: 160, slot: 'chair', at: [.27, .22, .19], enDesc: 'Shaped like whoever sat in it last.', trDesc: 'Son oturanın şeklini alır.' },
  { id: 'rocker', en: 'Rocking chair', tr: 'Sallanan sandalye', cost: 240, slot: 'chair', at: [.27, .14, .31], enDesc: 'Creaks at exactly the wrong moment.', trDesc: 'Tam yanlış anda gıcırdar.' },
  { id: 'cactus', en: 'Cactus', tr: 'Kaktüs', cost: 70, slot: 'left', at: [.11, .30, .17], enDesc: 'The one plant nobody chews twice.', trDesc: 'Kimsenin iki kez kemirmediği bitki.' },
  { id: 'toychest', en: 'Toy chest', tr: 'Oyuncak sandığı', cost: 150, slot: 'left', at: [.34, .32, .16], enDesc: 'Tidy for about four minutes.', trDesc: 'Yaklaşık dört dakika toplu durur.' },
  { id: 'monstera', en: 'Monstera', tr: 'Deve tabanı', cost: 180, slot: 'right', at: [.89, .40, .38], enDesc: 'Grows a leaf every time you look away.', trDesc: 'Arkanı döndükçe bir yaprak çıkarır.' },
  { id: 'bookcase', en: 'Bookcase', tr: 'Kitaplık', cost: 200, slot: 'right', at: [.86, .20, .36], enDesc: 'The top shelf is already taken.', trDesc: 'En üst raf çoktan kapıldı.' },
  { id: 'fishbowl', en: 'Fishbowl', tr: 'Akvaryum', cost: 210, slot: 'right', at: [.90, .36, .26], enDesc: 'The only show everyone agrees on.', trDesc: 'Herkesin anlaştığı tek dizi.' },
  { id: 'petbed', en: 'Pet bed', tr: 'Minder yatak', cost: 130, slot: 'bed', at: [.70, .86, .13], enDesc: 'Ignored in favour of the box it came in.', trDesc: 'Kutusu daha çok ilgi görür.' },
  { id: 'kennel', en: 'Kennel', tr: 'Kulübe', cost: 260, slot: 'bed', at: [.66, .30, .27], enDesc: 'Indoors, which is rather the point.', trDesc: 'Hem de evin içinde.' },
  { id: 'bunting', en: 'Bunting', tr: 'Flama', cost: 90, slot: 'top', wall: true, at: [.5, .16, .14], enDesc: 'Every day is a small occasion.', trDesc: 'Her gün küçük bir kutlama.' },
  { id: 'lights', en: 'Fairy lights', tr: 'Işık zinciri', cost: 120, slot: 'top', wall: true, glow: true, at: [.5, .15, .12], enDesc: 'Best after dark.', trDesc: 'En güzeli hava kararınca.' }
];
/* ---------- keepsakes ----------

   The one part of the shop coins cannot reach, and not because a price
   says so: a keepsake is made out of the save. The photograph is of this
   animal at the stage it is today, the tag carries the name the player
   typed, the blanket is woven in its own coat. There is no catalogue
   entry to earn, because none of these objects exists until a particular
   player's animal does.

   That is why they are the right thing to price in treats. Everything
   else in this file is a thing the game has and the player is working
   towards; these are things only the player has. Priced so that somebody
   who never pays a penny gets one about every week of ordinary play,
   which is the shape of the whole economy in one line: money buys the
   wait, never the thing. */
const KEEPSAKES = [
  { id: 'photo', en: 'Photograph', tr: 'Fotoğraf', cost: 40, treat: true, slot: 'wall',
    enDesc: 'Framed, exactly as they are today.', trDesc: 'Tam bugünkü haliyle, çerçevede.' },
  { id: 'paw', en: 'Paw print', tr: 'Pati izi', cost: 40, treat: true, slot: 'wall',
    enDesc: 'Pressed into clay, name and all.', trDesc: 'Kile basılmış, adı da yazılı.' }
];

/* Both tables furnish the same room, so anything that places an object
   has to be able to find it in either. */
function roomThing(id) {
  return FURNITURE.find(f => f.id === id) || KEEPSAKES.find(k => k.id === id) || null;
}

const ROOM_THEMES = [
  { id: 'oat', en: 'Oat', tr: 'Yulaf', cost: 0, wall: '#E4D3B8', wall2: '#D3BE9E', floor: '#C79A6A' },
  { id: 'sage', en: 'Sage', tr: 'Adaçayı', cost: 150, wall: '#BFD3C1', wall2: '#A5BCA8', floor: '#B08A62' },
  { id: 'blush', en: 'Blush', tr: 'Pudra', cost: 150, wall: '#EBC9C6', wall2: '#D6ACA9', floor: '#C09070' },
  { id: 'night', en: 'Deep blue', tr: 'Gece mavisi', cost: 220, wall: '#3D4C66', wall2: '#2E3A50', floor: '#6A5240' },
  /* The shop ran out of things to want on day 28 of an ordinary month,
     which is a content problem wearing a currency problem's clothes.
     Themes are the cheapest honest answer: they are three colours each,
     they change the whole room, and the room is the screen a player
     looks at between every level. Priced above the first four, because
     by the time these are reachable a cleared level pays the same and
     there is nothing else left to spend it on. */
  { id: 'clay',    en: 'Terracotta', tr: 'Kiremit',     cost: 260, wall: '#E0BBA4', wall2: '#C79A82', floor: '#A9714E' },
  { id: 'mint',    en: 'Mint',       tr: 'Nane',        cost: 260, wall: '#C6DCCE', wall2: '#A8C4B4', floor: '#B69370' },
  { id: 'plumroom',en: 'Damson',     tr: 'Mürdüm',      cost: 300, wall: '#C7B3D4', wall2: '#A894B8', floor: '#8E6C58' },
  { id: 'ink',     en: 'Ink',        tr: 'Mürekkep',    cost: 340, wall: '#3A4048', wall2: '#2B3037', floor: '#5A4C42' },
  { id: 'butter',  en: 'Buttermilk', tr: 'Ayran',       cost: 300, wall: '#F0DFB4', wall2: '#DCC694', floor: '#C0996B' },
  { id: 'moss',    en: 'Moss',       tr: 'Yosun',       cost: 340, wall: '#9FB08A', wall2: '#849474', floor: '#7E6A4E' },
  /* two rooms only the book gives, for the same reason as the collars */
  { id: 'harbour', en: 'Harbour',    tr: 'Liman',       cost: 0, wall: '#A9C6D4', wall2: '#8FAEBE', floor: '#8A6A52', book: true },
  { id: 'meadow',  en: 'Meadow',     tr: 'Çayır',       cost: 0, wall: '#D2E1B8', wall2: '#B8CC99', floor: '#A47C54', book: true }
];

/* How many baskets ride the board at once on a rescue level. A pup only
   drops a row when something below it in its column clears — about one
   row per move — so with three in play a five-pup goal cost fifty moves.
   Five in flight keeps the goal honest without changing the mechanic. */
const PUPS_IN_PLAY = 5;

/* ---------- traits ----------
   A pet's trait is not rolled at adoption, it is earned: whichever way
   you look after them most becomes who they are, and it pays back into
   the board. Settled once they reach bond level 3. */
const TRAITS = {
  greedy: {
    en: 'Greedy', tr: 'Obur',
    enDesc: 'Fed more than anything else. Finds an extra coin in everything.',
    trDesc: 'En çok o yedi. Bölümlerden daha fazla altın kazandırır.',
    enHow: 'Fed the most', trHow: 'en çok yedirildi'
  },
  playful: {
    en: 'Playful', tr: 'Oyuncu',
    enDesc: 'Played with constantly. Their move charges faster.',
    trDesc: 'Çok oyun oynadı. Özel gücü daha hızlı dolar.',
    enHow: 'Played with the most', trHow: 'en çok oynandı'
  },
  tidy: {
    en: 'Tidy', tr: 'Titiz',
    enDesc: 'Washed more than any cat would like. Worth an extra move.',
    trDesc: 'Çok yıkandı. Her bölüme +1 hamle getirir.',
    enHow: 'Washed the most', trHow: 'en çok yıkandı'
  },
  dozy: {
    en: 'Dozy', tr: 'Uykucu',
    enDesc: 'Slept through most of it. Everything fades more slowly.',
    trDesc: 'Çok uyudu. Tokluğu ve neşesi daha yavaş azalır.',
    enHow: 'Slept the most', trHow: 'en çok uyudu'
  }
};
const TRAIT_AT_BOND = 3;
/* and the other half of the gate, which the card never mentioned:
   a bond alone settles nothing without a pattern of care behind it */
const TRAIT_AT_CARE = 3;

/* ---------- the shelf ----------
   Each one reads straight off the save, so nothing has to be recorded
   twice. `at` returns the current figure, `of` the figure that earns it. */
/* Every coin figure on the shelf was halved on 25 Sep 2026. The shelf
   paid 6,000 coins in all, more than a quarter of a month's income, and
   the early badges all land in the first session: ten levels in, the
   first clear, ten clears, ten three-stars and two thousand tiles had
   paid about a thousand coins between them. The treats are unchanged. */
const BADGES = [
  {
    id: 'first', icon: 'paw', fam: 'lane', en: 'First one home', tr: 'İlk geçiş',
    enDesc: 'Clear a level.', trDesc: 'Bir bölüm geç.',
    of: 1, at: s => s.stats.cleared, coins: 15
  },
  {
    id: 'ten', icon: 'play', fam: 'lane', en: 'Getting the hang of it', tr: 'Eli alıştı',
    enDesc: 'Clear ten levels.', trDesc: 'On bölüm geç.',
    of: 10, at: s => s.stats.cleared, coins: 40
  },
  {
    id: 'thirty', icon: 'home', fam: 'lane', en: 'Lane regular', tr: 'Sokağın müdavimi',
    enDesc: 'Clear thirty levels.', trDesc: 'Otuz bölüm geç.',
    of: 30, at: s => s.stats.cleared, coins: 100, treats: 2
  },
  {
    id: 'star3', icon: 'star', fam: 'star', en: 'Perfectionist', tr: 'Mükemmeliyetçi',
    enDesc: 'Take three stars from a level.', trDesc: 'Bir bölümden üç yıldız al.',
    of: 1, at: s => Object.values(s.stars).filter(v => v >= 3).length, coins: 20
  },
  {
    id: 'star3x10', icon: 'sparkle', fam: 'star', en: 'Ten perfect runs', tr: 'On kusursuz geçiş',
    enDesc: 'Three-star ten levels.', trDesc: 'On bölümü üç yıldızla geç.',
    of: 10, at: s => Object.values(s.stars).filter(v => v >= 3).length, coins: 85, treats: 2
  },
  {
    /* Six, not five, and forty tiles, not thirty.

       Played from an empty save through the real interface, level one
       paid four badges at once — this one, the thirty-tile one, the
       three-star one and "first one home" — because a seven-by-seven
       board dealing five colours cascades six deep on its own and clears
       thirty tiles in a move nobody planned. A badge handed over for a
       thing that happened to the player is not a badge. A six-chain is
       one move in a hundred and fourteen on plain matches (test/chains.js),
       which is rare enough to be noticed and common enough to arrive. */
    id: 'combo5', icon: 'flame', fam: 'feat', en: 'Snowball', tr: 'Çığ',
    enDesc: 'Set off a six-chain cascade.', trDesc: 'Tek hamlede 6 zincirleme patlama yap.',
    of: 6, at: s => s.stats.bestCombo, coins: 25
  },
  {
    id: 'combo8', icon: 'bolt', fam: 'feat', en: 'Avalanche', tr: 'Heyelan',
    enDesc: 'Set off an eight-chain cascade.', trDesc: 'Tek hamlede 8 zincirleme patlama yap.',
    of: 8, at: s => s.stats.bestCombo, coins: 70, treats: 1
  },
  {
    id: 'big30', icon: 'hammer', fam: 'feat', en: 'One good move', tr: 'Tek iyi hamle',
    enDesc: 'Clear forty tiles in a single move.', trDesc: 'Tek hamlede kırk taş temizle.',
    of: 40, at: s => s.stats.biggestClear, coins: 50
  },
  {
    id: 'pop2k', icon: 'shuffle', fam: 'feat', en: 'Two thousand faces', tr: 'İki bin taş',
    enDesc: 'Clear two thousand tiles in total.', trDesc: 'Toplam iki bin taş temizle.',
    of: 2000, at: s => s.stats.tilesPopped, coins: 65
  },
  {
    id: 'rescue10', icon: 'heart', fam: 'lane', en: 'Ten walked home', tr: 'On tanesi evde',
    enDesc: 'Walk ten baskets to the door.', trDesc: 'On yavruyu aşağı indir.',
    of: 10, at: s => s.stats.rescued, coins: 60, treats: 1
  },
  {
    id: 'family2', icon: 'paw', fam: 'family', en: 'Company', tr: 'Arkadaş',
    enDesc: 'Adopt a second pet.', trDesc: 'İkinci bir hayvan sahiplen.',
    of: 2, at: s => s.pets.length, coins: 35
  },
  {
    id: 'family4', icon: 'home', fam: 'family', en: 'A full house', tr: 'Ev doldu',
    enDesc: 'Have four pets at home.', trDesc: 'Evde dört hayvan olsun.',
    of: 4, at: s => s.pets.length, coins: 100, treats: 2
  },
  {
    id: 'family6', icon: 'crown', fam: 'family', en: 'Everybody', tr: 'Herkes burada',
    enDesc: 'Adopt every breed on the lane.', trDesc: 'Sokaktaki her cinsi sahiplen.',
    of: 6, at: s => s.pets.length, coins: 195, treats: 5
  },
  {
    id: 'bond5', icon: 'heart', fam: 'family', en: 'Inseparable', tr: 'Ayrılmaz',
    enDesc: 'Reach bond level five with any pet.', trDesc: 'Bir hayvanla dostluğu 5. seviyeye çıkar.',
    of: 5, at: s => s.pets.reduce((m, p) => Math.max(m, p.bond), 0), coins: 50
  },
  {
    id: 'bond12', icon: 'star', fam: 'family', en: 'Grown up together', tr: 'Birlikte büyüdük',
    enDesc: 'Reach bond level twelve.', trDesc: 'Dostluğu 12. seviyeye çıkar.',
    of: 12, at: s => s.pets.reduce((m, p) => Math.max(m, p.bond), 0), coins: 130, treats: 3
  },
  {
    id: 'care100', icon: 'bowl', fam: 'care', en: 'Devoted', tr: 'Kendini adamış',
    enDesc: 'Look after your pets a hundred times.', trDesc: 'Hayvanlarınla yüz kez ilgilen.',
    of: 100, at: s => s.stats.cared, coins: 85, treats: 1
  },
  {
    id: 'streak7', icon: 'flame', fam: 'care', en: 'A week of it', tr: 'Bir hafta boyunca',
    enDesc: 'Come back seven days running.', trDesc: 'Yedi gün üst üste gel.',
    of: 7, at: s => s.streak, coins: 70, treats: 3
  },
  {
    id: 'walk7', icon: 'ball', fam: 'care', en: 'Seven walks', tr: 'Yedi gün',
    enDesc: 'Finish the daily walk seven days running.', trDesc: 'Günün bölümünü yedi gün üst üste oyna.',
    of: 7, at: s => (s.daily && s.daily.streak) || 0, coins: 100, treats: 3
  },
  {
    id: 'decor', icon: 'brush', fam: 'care', en: 'Interior decorator', tr: 'İç mimar',
    enDesc: 'Own five things for the room.', trDesc: 'Oda için beş eşyan olsun.',
    of: 5, at: s => Object.keys(s.furniture || {}).length, coins: 60
  },
  /* the catalogue was eight pieces when the badge above was written, so
     five was most of it; at twenty, a house that is actually full is a
     month of coins and worth a shelf of its own */
  {
    id: 'fullhouse', icon: 'brush', fam: 'care', en: 'Every corner filled', tr: 'Dolu bir ev',
    enDesc: 'Own fifteen things for the room.', trDesc: 'Oda için on beş eşyan olsun.',
    of: 15, at: s => Object.keys(s.furniture || {}).length, coins: 130, treats: 3
  },

  /* ---- the second tier ----

     The shelf held nineteen and every one of them was an early-game
     count: clear a level, clear ten, clear thirty. A player past level
     fifty had nothing left on it, which is the wrong shape for the only
     collection in the game — the shelf should still be filling on the
     day the levels run out.

     These are for playing well rather than for playing more. Most of
     them read a `stats` figure that was already being kept and had
     nothing looking at it. */
  {
    id: 'chain7', icon: 'star', fam: 'lane', en: 'One thing led to another', tr: 'Biri diğerini getirdi',
    enDesc: 'Reach a seven-deep cascade.', trDesc: 'Tek hamlede 7 zincirleme patlama yap.',
    of: 7, at: s => s.stats.bestCombo, coins: 25,  treats: 1
  },
  {
    id: 'lane60', icon: 'home', fam: 'lane', en: 'The whole lane', tr: 'Yolun sonu',
    enDesc: 'Clear all sixty levels down the lane.', trDesc: 'Yoldaki altmış bölümün hepsini geç.',
    /* only the authored sixty count: a player deep into the generated
       run has more keys than that and would otherwise be handed this
       for levels it is not about */
    of: 60, at: s => Object.keys(s.stars || {}).filter(k => +k <= 60).length, coins: 65, treats: 2
  },
  {
    id: 'run100', icon: 'play', fam: 'lane', en: 'Past the hundred', tr: 'Yüzü geçti',
    enDesc: 'Reach level one hundred.', trDesc: 'Yüzüncü bölüme ulaş.',
    of: 100, at: s => s.reached, coins: 50, treats: 2
  },
  {
    id: 'star30', icon: 'star', fam: 'lane', en: 'Thirty perfect', tr: 'Otuz kusursuz',
    enDesc: 'Three-star thirty levels.', trDesc: 'Otuz bölümü üç yıldızla bitir.',
    of: 30, at: s => Object.keys(s.stars || {}).filter(k => s.stars[k] >= 3).length, coins: 40, treats: 1
  },
  {
    id: 'pop50k', icon: 'paw', fam: 'lane', en: 'Fifty thousand faces', tr: 'Elli bin taş',
    enDesc: 'Clear fifty thousand tiles.', trDesc: 'Elli bin taş patlat.',
    of: 50000, at: s => s.stats.tilesPopped, coins: 35, treats: 1
  },
  {
    id: 'rescue50', icon: 'ball', fam: 'lane', en: 'Nobody left behind', tr: 'Kimse geride kalmadı',
    enDesc: 'Bring fifty puppies safely down.', trDesc: 'Elli yavruyu sağ salim indir.',
    of: 50, at: s => s.stats.rescued, coins: 35,  treats: 1
  },
  {
    id: 'family3', icon: 'paw', fam: 'care', en: 'Three\'s company', tr: 'Kalabalık ev',
    enDesc: 'Have three animals at home.', trDesc: 'Evde üç hayvanın olsun.',
    of: 3, at: s => (s.pets || []).length, coins: 35, treats: 1
  },
  {
    /* This carried the id `family6`, the same as the crown badge above,
       so checkBadges paid the crown and then found this one already in
       the save and skipped it: six pets showed two badges on the shelf
       and paid for one. It asks for something different now — six
       animals and all of them looked after — which is what a badge in
       the care family should be about. */
    id: 'allcared', icon: 'home', fam: 'care', en: 'All six home', tr: 'Altısı da evde',
    enDesc: 'Six animals, every one of them fed today.', trDesc: 'Altı hayvan, hepsi bugün yedirilmiş.',
    of: 6, at: s => (s.pets || []).filter(p => p.food >= 60).length, coins: 65, treats: 3
  },
  {
    id: 'grown2', icon: 'flame', fam: 'care', en: 'Raised them right', tr: 'İyi büyüttün',
    enDesc: 'Raise two animals to grown.', trDesc: 'İki hayvanı yetişkinliğe getir.',
    of: 2, at: s => (s.pets || []).filter(p => p && p.bond >= 12).length, coins: 40, treats: 1
  },
  {
    id: 'traits2', icon: 'brush', fam: 'care', en: 'Two of a kind', tr: 'İki ayrı karakter',
    enDesc: 'Settle two animals into a character.', trDesc: 'İki hayvanın karakteri belli olsun.',
    of: 2, at: s => (s.pets || []).filter(p => p && p.trait).length, coins: 25,  treats: 1
  },
  {
    id: 'care300', icon: 'bath', fam: 'care', en: 'Never once forgotten', tr: 'Hiç unutulmadı',
    enDesc: 'Look after them three hundred times.', trDesc: 'Onlara üç yüz kez bak.',
    of: 300, at: s => s.stats.cared, coins: 35, treats: 1
  },
  {
    id: 'streak30', icon: 'flame', fam: 'care', en: 'A month of it', tr: 'Bir ay boyunca',
    enDesc: 'Come back thirty days running.', trDesc: 'Otuz gün üst üste gel.',
    of: 30, at: s => s.streak, coins: 50, treats: 3
  }
];
function badgeName(b) { return loc(b); }
function badgeDesc(b) { return loc(b, 'Desc'); }
function traitName(id) { return loc(TRAITS[id]); }
function traitDesc(id) { return loc(TRAITS[id], 'Desc'); }
function traitHow(id) { return loc(TRAITS[id], 'How'); }

/* ---------- the pet's favourite tile ---------- */
/* The one thing joining the two halves of this game is that matching
   your own pet's breed charges its move. There are six breeds, and a
   level may deal five colours: twelve of the sixty handcrafted levels
   do, along with every generated level in the first two tiers and half
   the daily walks. A pug on one of those was charging at the slow rate
   for the whole level while being told to match a tile that was not
   there. Measured by `test/charge.js` over those twelve levels, the
   meter filled 3.19 times for every other breed and 1.06 times for the
   pug — a third of the pet moves, on a third of the early lane, decided
   by which animal you liked the look of in onboarding.

   Worse than the rate: `primaryGoalType` handed the same number to the
   abilities, so on a level with no collect goal a retriever's Fetch
   found no tiles and did nothing at all, and a pug's Snuffle painted
   tiles a colour the board can never deal again.

   So the favourite is the breed while the breed is dealt, and the tile
   beside it when it is not. Every reader goes through here, and the
   interface says which tile it landed on rather than assuming. */
/* The breed standing in a board slot, and its colours. A slot's look
   follows whoever is in it rather than the slot number: the cast is a
   permutation of the same six breeds, so all six gem colours and all six
   silhouettes are still on the board and still unique — a Pug is a pink
   clover on every board there has ever been, it is just that whether
   there is a Pug on your board at all depends on who you have taken in. */
/* The household lives in the save, which loads after this file, so the
   save installs the real answer on its way past. What is left here is
   the identity permutation: what a player with no pets yet sees, and
   what the headless harness measures against. The old line asked
   `typeof castBreed === 'function'` — a module checking whether its own
   dependency exists, which is a listener being called by hand. */
let castFor = null;
function useCast(fn) { castFor = fn; }
function slotBreed(slot) {
  return castFor ? castFor(slot)
    : Math.max(0, Math.round(+slot || 0)) % BREEDS.length;
}
function slotGem(slot) {
  const b = BREEDS[slotBreed(slot)];
  return b ? b.gem : '#888888';
}
function favTypeFor(breed, types) {
  const b = Math.max(0, Math.round(+breed || 0));
  if (!(types > 0)) return b;
  return b < types ? b : b % types;
}
/* what a tile is worth to the meter: its own breed, and anything else */
const CHARGE_FAV = 4.2, CHARGE_OTHER = .55;

/* ---------- goal kinds ---------- */
const GK = { SCORE: 'score', COLLECT: 'collect', CRATE: 'crate', MUD: 'mud', RESCUE: 'rescue', BRAMBLE: 'bramble', MOLE: 'mole', BONE: 'bone', MOUSE: 'mouse' };
/* how many cells a bramble patch may ever cover, as a share of the
   open board — without this a bad run could strangle the level */
const BRAMBLE_CAP = 0.42;
/* a bramble takes one more cell every this many moves — the single dial
   that decides whether the patch is a chore or a race */
const BRAMBLE_EVERY = 2;

/* Level maps: '.' open · '#' hole · 'c'/'C' crate 1-2hp
   'm'/'M' mud 1-2hp · 'i' iced tile                       */
/* Numbers here are measured, not guessed: test/tune.js plays each level
   with a solver and reports how many moves a strong player needs. Goals
   and budgets are set so that lands near 72% of the budget — room to
   recover from a bad board, and no level that ends on move three.

   Yield per move, from those runs: a 5-colour board clears ~11 tiles a
   move, a 6-colour board ~8.7. A targeted colour arrives ~1.9/move at 5
   colours, ~1.4 at 6. Crates break ~0.8/move, mud clears ~1.3/move, and
   a basket needs ~11 moves to reach the floor — which is why rescue
   counts are small and their budgets generous. */
/* Numbers here are measured, not guessed. test/tune.js plays each level
   with a solver and reports the moves a strong player needs; test/ai.js
   then reports clear rates. Goals and budgets are set so a good player
   needs roughly 72% of the budget.

   Yield per move, from those runs: a 5-colour board clears ~11 tiles a
   move, a 6-colour board ~8.7; a targeted colour arrives ~1.9/move at 5
   colours and ~1.4 at 6; crates break ~2/move when clustered, mud clears
   ~1.3/move, and a basket needs several moves to reach the floor.

   One hard rule: a rescue level must never block a column. Holes, ice and
   full-width crate rows all stop a basket falling, and levels that mixed
   them with a rescue goal measured at 0-20% clear. Mud is the safe
   obstacle there — it sits under the tile and never blocks the drop. */
/* One measured rule, learned the expensive way and worth stating before
   the table rather than after it: a rescue level cannot carry a second
   goal at full size.

   Measured at a budget of 1.18x, the six levels in this lane that could
   not be cleared even seventy percent of the time with thirty-five
   percent more moves were all rescues with something stacked on top, or
   crates with a rescue stacked on top. Dropping exactly one basket:

     level 20  rescue 2 + score      41% -> 70%
     level 35  crate 12 + rescue 2   59% -> 90%
     level 49  rescue 3 + score      53% -> 65%   (3 -> 2)
     level 59  rescue 2 + 2 collects 63% -> 83%

   Shrinking the *other* goal instead barely moved any of them, and
   shrinking a bramble goal moved nothing at all — what makes a bramble
   level hard is the regrowth, not the count, so its goal is not a
   difficulty lever and must not be used as one.

   Levels 20, 35 and 49 are one basket lighter for that reason. Level 59
   was left alone: it sits at the run-up before a gate, where sixty-seven
   percent is what it is supposed to be. */
const LEVELS = [
  /* The opening is not a difficulty band, it is an introduction. A
     level measured at 75-83% is an ordinary level of this lane and a
     coin flip for somebody who has never swapped a tile, has no
     boosters, no perks and no stage moves, and has just been asked to
     name an animal. The first three carry a real cushion; the curve
     descends from level 4, where it already did. */
  /* LEVEL ONE WAS WHERE HALF THE GAME'S PLAYERS LEFT IT.

     Measured on 4 Dec 2026 from the live events: of 19 iOS players who
     started level 1, 9 finished it, and of those 9, 5 went on to reach
     level 10. The first level took a median 106 seconds to clear: 27
     moves (29 with the pet's perk) to collect 34 faces, every one of
     them a plain three, the first rocket two levels away. The bot in
     tools/firstrun.js clears it in 24 seconds, which is why nothing here
     ever noticed.

     Now it is 15 moves for 12, on a board laid out by hand (`deal`,
     makeBoard). The hint's first move is a four, the four makes a rocket,
     and the hint's second move sets the rocket off; on the refill that
     follows, the hint makes a rainbow and a bomb. Followed move for move
     it is cleared in six. Played by the scratch harness 300 times:
     a player who goes after the goal clears it 99% of the time in a
     median 6 moves, one who swaps at random 87%, against 95% and 62%
     for the old board at 20 and 23 moves. */
  {
    n: 1, w: 7, h: 7, types: 5, moves: 15, goals: [[GK.COLLECT, 0, 12]], base: 8000, want: 0.99, tut: 'swap',
    deal: ['3412341', '2143012', '4320234', '0020130', '3102041', '1431203', '1234123']
  },
  { n: 2, w: 7, h: 7, types: 5, moves: 25, goals: [[GK.COLLECT, 3, 33], [GK.COLLECT, 1, 28]], base: 10700, want: 0.95 },
  /* A score goal is the one kind of level a person cannot plan: nothing
     on the board says which swap is worth more, so the only strategy is
     to keep matching and hope the cascade is kind. Measured with the
     player who cannot see cascades (test/_solver.js), the two score
     levels in the opening were the two worst things in it — level 3
     cleared 30% and level 9 cleared 3%, against 100% and 92% for the
     solver that could — and the first gate carried a score goal on top
     of a rescue. All three are collect goals now, which a person can
     look at and go after. The score levels that remain sit past level
     35, where a player has specials to make and knows it. */
  { n: 3, w: 7, h: 8, types: 5, moves: 27, goals: [[GK.COLLECT, 2, 30]], base: 9500, want: 1, tut: 'special' },
  {
    n: 4, w: 7, h: 8, types: 5, moves: 18, goals: [[GK.MUD, 0, 76]], base: 10000, want: 0.95,
    map: ['.......', 'MMMMMMM', 'MMMMMMM', 'MMMMMMM', 'MMMMMMM', 'MMMMMMM', 'MMMMMMM', '.......']
  },
  { n: 5, w: 8, h: 8, types: 5, moves: 29, goals: [[GK.COLLECT, 2, 50], [GK.COLLECT, 4, 40]], base: 16600, want: 0.95 },
  {
    n: 6, w: 8, h: 8, types: 5, moves: 17, goals: [[GK.CRATE, 0, 28]], base: 7200, want: 0.95,
    map: ['..cccc..', '.cc..cc.', 'cc....cc', 'c......c', 'c......c', 'cc....cc', '.cc..cc.', '..cccc..']
  },
  { n: 7, w: 8, h: 8, types: 5, moves: 30, goals: [[GK.RESCUE, 0, 2]], base: 8700, want: 0.95, tut: 'rescue' },
  {
    n: 8, w: 8, h: 8, types: 5, moves: 38, goals: [[GK.COLLECT, 4, 60], [GK.MUD, 0, 16]], base: 19000, want: 0.95,
    map: ['........', '.mmmmmm.', '.m....m.', '.m....m.', '.m....m.', '.m....m.', '.mmmmmm.', '........']
  },
  {
    n: 9, w: 8, h: 8, types: 5, moves: 22, goals: [[GK.COLLECT, 1, 34], [GK.COLLECT, 4, 28]], base: 11200, want: 0.83,
    map: ['##....##', '#......#', '........', '........', '........', '........', '#......#', '##....##']
  },
  {
    n: 10, w: 8, h: 9, types: 5, moves: 42, goals: [[GK.COLLECT, 1, 82], [GK.COLLECT, 3, 64]], base: 25900, want: 0.92,
    map: ['##....##', '#......#', '........', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 11, w: 8, h: 9, types: 6, moves: 32, goals: [[GK.CRATE, 0, 28]], base: 9200, want: 0.97,
    map: ['..cccc..', '.cc..cc.', 'cc....cc', 'c......c', '........', 'c......c', 'cc....cc', '.cc..cc.', '..cccc..']
  },
  {
    n: 12, w: 8, h: 9, types: 5, moves: 28, goals: [[GK.RESCUE, 0, 2], [GK.COLLECT, 0, 44]], base: 14600, want: 0.9,
    map: ['#......#', '........', '........', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 13, w: 8, h: 8, types: 6, moves: 16, goals: [[GK.MUD, 0, 24]], base: 6800, want: 0.81,
    map: ['MMMM....', 'MMMM....', '........', '........', '........', '........', '....MMMM', '....MMMM']
  },
  {
    n: 14, w: 8, h: 9, types: 6, moves: 46, goals: [[GK.BRAMBLE, 0, 18]], base: 9700, want: 0.94, tut: 'bramble',
    map: ['........', '........', '.vvvvvv.', '.vvvvvv.', '.vvvvvv.', '........', '........', '........', '........']
  },
  {
    n: 15, w: 8, h: 9, types: 5, moves: 29, goals: [[GK.COLLECT, 4, 60], [GK.CRATE, 0, 16]], base: 18200, want: 0.86,
    map: ['..c..c..', '.cc..cc.', '........', '.c....c.', '........', '.c....c.', '........', '.cc..cc.', '..c..c..']
  },
  {
    n: 16, w: 8, h: 9, types: 6, moves: 35, goals: [[GK.RESCUE, 0, 2], [GK.MUD, 0, 16]], base: 12000, want: 0.97,
    map: ['........', '...mm...', '..mmmm..', '.mmmmmm.', 'mmmmmmmm', '.mmmmmm.', '..mmmm..', '...mm...', '........']
  },
  {
    n: 17, w: 8, h: 9, types: 6, moves: 31, goals: [[GK.MUD, 0, 22], [GK.COLLECT, 2, 32]], base: 12000, want: 0.83,
    map: ['........', '.mmmmmm.', '.m....m.', '.m....m.', '.m....m.', '.m....m.', '.m....m.', '.mmmmmm.', '........']
  },
  {
    n: 18, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.CRATE, 0, 16]], base: 11700, want: 0.82,
    map: ['C......C', '........', '..cccc..', '..c..c..', '..c..c..', '..cccc..', '........', 'C......C', '........']
  },
  {
    n: 19, w: 8, h: 9, types: 6, moves: 38, goals: [[GK.COLLECT, 0, 40], [GK.COLLECT, 2, 34], [GK.COLLECT, 5, 29]], base: 15100, want: 0.78,
    map: ['####..##', '###....#', '##......', '#.......', '........', '........', '........', '........', '........']
  },
  {
    n: 20, w: 8, h: 9, types: 6, moves: 27, goals: [[GK.RESCUE, 0, 1], [GK.COLLECT, 3, 26]], base: 10500, want: 0.71,
    map: ['..####..', '..####..', '........', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 21, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.MUD, 0, 24]], base: 9900, want: 0.9,
    map: ['........', '........', 'mmmmmmmm', '........', 'mmmmmmmm', '........', 'mmmmmmmm', '........', '........']
  },
  {
    n: 22, w: 8, h: 9, types: 6, moves: 27, goals: [[GK.CRATE, 0, 12], [GK.COLLECT, 3, 34]], base: 13100, want: 0.85,
    map: ['..CCCC..', '........', '.c....c.', '..c..c..', '..c..c..', '........', '.c....c.', '........', '........']
  },
  {
    n: 23, w: 8, h: 9, types: 6, moves: 33, goals: [[GK.RESCUE, 0, 2], [GK.MUD, 0, 8]], base: 11000, want: 0.91,
    map: ['........', '.m....m.', '..m..m..', '...mm...', '........', '...mm...', '..m..m..', '.m....m.', '........']
  },
  {
    n: 24, w: 8, h: 9, types: 6, moves: 37, goals: [[GK.BRAMBLE, 0, 28]], base: 12800, want: 0.74,
    map: ['........', '.vv..vv.', '.vvvvvv.', '.vv..vv.', '........', '.vv..vv.', '.vvvvvv.', '.vv..vv.', '........']
  },
  {
    n: 25, w: 8, h: 9, types: 6, moves: 24, goals: [[GK.MUD, 0, 26], [GK.CRATE, 0, 8]], base: 9700, want: 0.81,
    map: ['mmmmmmmm', 'm.c..c.m', 'm......m', 'm..cc..m', 'm..cc..m', 'm......m', 'm.c..c.m', 'mmmmmmmm', '........']
  },
  {
    n: 26, w: 8, h: 9, types: 6, moves: 29, goals: [[GK.COLLECT, 1, 20], [GK.RESCUE, 0, 2]], base: 9800, want: 0.82,
    map: ['##....##', '#......#', '#......#', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 27, w: 8, h: 9, types: 6, moves: 28, goals: [[GK.CRATE, 0, 22]], base: 9100, want: 0.78,
    map: ['CC....CC', 'C......C', '..cccc..', '..c..c..', '..c..c..', '..cccc..', 'C......C', 'CC....CC', '........']
  },
  {
    n: 28, w: 8, h: 9, types: 6, moves: 33, goals: [[GK.MUD, 0, 32], [GK.COLLECT, 4, 24]], base: 11600, want: 0.77,
    map: ['MMMMMMMM', 'MMMMMMMM', '........', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 29, w: 8, h: 9, types: 6, moves: 28, goals: [[GK.RESCUE, 0, 2], [GK.COLLECT, 5, 18]], base: 8700, want: 0.75,
    map: ['.######.', '.######.', '..####..', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 30, w: 8, h: 9, types: 6, moves: 26, goals: [[GK.BRAMBLE, 0, 20], [GK.SCORE, 0, 10000]], base: 10600, want: 0.64,
    map: ['........', '........', '.vvvvvv.', '.v....v.', '.v....v.', '.v....v.', '.vvvvvv.', '........', '........']
  },
  {
    n: 31, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.CRATE, 0, 10], [GK.MUD, 0, 20]], base: 7700, want: 0.91,
    map: ['mccccccm', 'm......m', 'm.mmmm.m', 'm......m', '........', 'm......m', 'm.mmmm.m', 'm......m', 'mccccccm']
  },
  {
    n: 32, w: 8, h: 9, types: 6, moves: 27, goals: [[GK.RESCUE, 0, 2], [GK.CRATE, 0, 8]], base: 10100, want: 0.82,
    map: ['........', '.c....c.', '........', '..c..c..', '........', '..c..c..', '........', '.c....c.', '........']
  },
  {
    n: 33, w: 8, h: 9, types: 6, moves: 38, goals: [[GK.COLLECT, 0, 42], [GK.COLLECT, 3, 36], [GK.COLLECT, 5, 30]], base: 15800, want: 0.75,
    map: ['.######.', '..####..', '...##...', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 34, w: 8, h: 9, types: 6, moves: 30, goals: [[GK.MUD, 0, 60]], base: 13000, want: 0.73,
    map: ['MMMMMMMM', 'M......M', 'M.mmmm.M', 'M.m..m.M', 'M.m..m.M', 'M.mmmm.M', 'M......M', 'MMMMMMMM', '........']
  },
  {
    n: 35, w: 8, h: 9, types: 6, moves: 21, goals: [[GK.CRATE, 0, 12], [GK.RESCUE, 0, 1]], base: 8600, want: 0.72,
    map: ['........', '.cc..cc.', '........', '..c..c..', '........', '..c..c..', '........', '.cc..cc.', '........']
  },
  {
    n: 36, w: 8, h: 9, types: 6, moves: 21, goals: [[GK.SCORE, 0, 16000]], base: 19300, want: 0.79,
    map: ['###..###', '##....##', '##....##', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 37, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.RESCUE, 0, 2], [GK.MUD, 0, 20]], base: 11400, want: 0.65,
    map: ['mmmmmmmm', '........', '..mmmm..', '........', '........', '........', '..mmmm..', '........', 'mmmmmmmm']
  },
  {
    n: 38, w: 8, h: 9, types: 6, moves: 30, goals: [[GK.CRATE, 0, 12], [GK.COLLECT, 2, 28]], base: 10600, want: 0.77,
    map: ['C.C..C.C', '........', 'iCiiiiCi', '........', '..CCCC..', '........', 'iCiiiiCi', '........', 'C.C..C.C']
  },
  {
    n: 39, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.MUD, 0, 34], [GK.CRATE, 0, 8], [GK.RESCUE, 0, 2]], base: 12500, want: 0.66,
    map: ['MMMMMMMM', 'Mc.cc.cM', 'M......M', 'M......M', 'M......M', 'M......M', 'M......M', 'Mc.cc.cM', 'MMMMMMMM']
  },
  {
    n: 40, w: 8, h: 9, types: 6, moves: 14, goals: [[GK.SCORE, 0, 10500], [GK.RESCUE, 0, 2]], base: 11100, want: 0.56,
    map: ['##....##', '##....##', '........', '........', '........', '........', '........', '........', '........']
  },

  /* ---- the lane keeps going: 41 to 60 ---- */
  {
    n: 41, w: 8, h: 9, types: 6, moves: 32, goals: [[GK.COLLECT, 0, 34], [GK.COLLECT, 3, 28]], base: 13300, want: 0.82,
    map: ['#.#..#.#', '#.#..#.#', '........', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 42, w: 8, h: 9, types: 6, moves: 30, goals: [[GK.BRAMBLE, 0, 20], [GK.COLLECT, 1, 26]], base: 11700, want: 0.7,
    map: ['........', '........', '..vvvv..', '.vvvvvv.', '.vvvvvv.', '..vvvv..', '........', '........', '........']
  },
  {
    n: 43, w: 8, h: 9, types: 6, moves: 19, goals: [[GK.CRATE, 0, 28]], base: 6100, want: 0.76,
    map: ['c......c', '.cccccc.', '.c....c.', '.c.cc.c.', '.c.cc.c.', '.c....c.', '.cccccc.', 'c......c', '........']
  },
  {
    n: 44, w: 8, h: 9, types: 6, moves: 34, goals: [[GK.MUD, 0, 14], [GK.RESCUE, 0, 2]], base: 7700, want: 0.69,
    map: ['........', '........', '..mmmm..', '.mmmmmm.', '.mmmmmm.', '..mmmm..', '........', '........', '........']
  },
  {
    n: 45, w: 8, h: 9, types: 6, moves: 20, goals: [[GK.SCORE, 0, 11200]], base: 13500, want: 0.68,
    map: ['##....##', '#......#', '........', '...##...', '...##...', '........', '#......#', '##....##', '........']
  },
  {
    n: 46, w: 8, h: 9, types: 6, moves: 18, goals: [[GK.BRAMBLE, 0, 14]], base: 6800, want: 0.74,
    map: ['........', '..vvvv..', '..v..v..', '..v..v..', '..v..v..', '..vvvv..', '........', '........', '........']
  },
  {
    n: 47, w: 8, h: 9, types: 6, moves: 28, goals: [[GK.COLLECT, 2, 34], [GK.COLLECT, 5, 28]], base: 12800, want: 0.74,
    map: ['........', '..iiii..', '........', '.i....i.', '.i....i.', '........', '..iiii..', '........', '........']
  },
  {
    n: 48, w: 8, h: 9, types: 6, moves: 24, goals: [[GK.BRAMBLE, 0, 16], [GK.CRATE, 0, 8]], base: 10400, want: 0.82,
    map: ['cc....cc', '........', '..vvvv..', '..vvvv..', '..vvvv..', '..vvvv..', '........', 'cc....cc', '........']
  },
  {
    n: 49, w: 8, h: 9, types: 6, moves: 21, goals: [[GK.RESCUE, 0, 2], [GK.SCORE, 0, 11000]], base: 11500, want: 0.6,
    map: ['########', '.###.###', '..#...#.', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 50, w: 8, h: 9, types: 6, moves: 16, goals: [[GK.MUD, 0, 40], [GK.CRATE, 0, 8], [GK.COLLECT, 0, 26]], base: 9200, want: 0.5,
    map: ['MMMMMMMM', 'M.cccc.M', 'M......M', 'M......M', 'M......M', 'M......M', 'M.cccc.M', 'MMMMMMMM', '........']
  },
  {
    n: 51, w: 8, h: 9, types: 6, moves: 29, goals: [[GK.COLLECT, 1, 32], [GK.COLLECT, 3, 28], [GK.COLLECT, 5, 24]], base: 12700, want: 0.79,
    map: ['###..###', '##....##', '#......#', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 52, w: 8, h: 9, types: 6, moves: 57, goals: [[GK.BRAMBLE, 0, 24]], base: 17100, want: 0.82,
    map: ['.vvvvvv.', '.vvvvvv.', '........', '........', '........', '........', '.vvvvvv.', '.vvvvvv.', '........']
  },
  {
    n: 53, w: 8, h: 9, types: 6, moves: 37, goals: [[GK.CRATE, 0, 12], [GK.COLLECT, 4, 28]], base: 15400, want: 0.78,
    map: ['iCiiiiCi', '........', '..CCCC..', '........', '........', '........', '..CCCC..', '........', 'iCiiiiCi']
  },
  {
    n: 54, w: 8, h: 9, types: 6, moves: 20, goals: [[GK.RESCUE, 0, 3]], base: 10800, want: 0.66,
    map: ['##....##', '##....##', '#......#', '#......#', '........', '........', '........', '........', '........']
  },
  {
    n: 55, w: 8, h: 9, types: 6, moves: 21, goals: [[GK.SCORE, 0, 16400]], base: 18800, want: 0.57,
    map: ['#####...', '####....', '###.....', '##......', '#.......', '........', '........', '........', '........']
  },
  {
    n: 56, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.MUD, 0, 38]], base: 7900, want: 0.7,
    map: ['mmmmmmmm', 'mmmmmmmm', 'mmmmmmmm', '........', '........', '........', 'mmmmmmmm', 'mmmmmmmm', '........']
  },
  {
    n: 57, w: 8, h: 9, types: 6, moves: 27, goals: [[GK.BRAMBLE, 0, 20], [GK.MUD, 0, 16]], base: 17200, want: 0.62,
    map: ['mmmmmmmm', '........', '..vvvv..', '.vvvvvv.', '.vvvvvv.', '..vvvv..', '........', 'mmmmmmmm', '........']
  },
  {
    n: 58, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.CRATE, 0, 30]], base: 6100, want: 0.67,
    map: ['CCCCCCCC', 'C......C', 'C.cccc.C', 'C.c..c.C', 'C.c..c.C', 'C.cccc.C', 'C......C', 'CCCCCCCC', '........']
  },
  {
    n: 59, w: 8, h: 9, types: 6, moves: 25, goals: [[GK.RESCUE, 0, 2], [GK.COLLECT, 0, 24], [GK.COLLECT, 4, 20]], base: 10400, want: 0.53,
    map: ['..####..', '...##...', '...##...', '........', '........', '........', '........', '........', '........']
  },
  {
    n: 60, w: 8, h: 9, types: 6, moves: 22, goals: [[GK.BRAMBLE, 0, 16], [GK.CRATE, 0, 8], [GK.COLLECT, 2, 38]], base: 12700, want: 0.43,
    map: ['mmmmmmmm', '.cc..cc.', '..vvvv..', '..vvvv..', '..vvvv..', '..vvvv..', '.cc..cc.', 'mmmmmmmm', '........']
  }
];

/* Beyond the handcrafted run, keep going forever. */
/* How much mud and how many crates a map actually contains.
   'M' is two layers of mud; 'C' is a two-hit crate but still one crate. */
function mapStock(def) {
  let mud = 0, crate = 0, bram = 0;
  (def.map || []).forEach(row => {
    for (const ch of row) {
      if (ch === 'm') mud += 1;
      else if (ch === 'M') mud += 2;
      else if (ch === 'c' || ch === 'C' || ch === 't' || ch === 'T' || ch === 'u' || ch === 'U') crate += 1;
      else if (ch === 'v') bram += 1;
    }
  });
  return { mud, crate, bram };
}

/* A mud or crate goal can only ask for what the board holds. Asking for
   more makes the level literally uncompletable, so every definition is
   clamped to its own map on the way out — including generated ones. */
function normaliseGoals(def) {
  if (def._fixed) return def;
  const stock = mapStock(def);
  const goals = [];
  def.goals.forEach(g => {
    const [kind, arg, count] = g;
    if (kind === GK.BRAMBLE) {
      /* A bramble only spreads from another bramble, so once the patch is
         fully cut there is nothing left to grow — asking for more cuts
         than the patch holds can strand the level one short. The goal is
         "clear the patch"; the regrowth is what makes that hard.

         So the number is the patch, not the one the level asked for. It
         was min(asked, patch) while the win was every bramble gone, and
         in 27 of the 58 bramble levels in 1-400 the patch was the bigger:
         level 162 promised 11 cuts with 19 on the board, so the first
         eight cuts did not move the counter at all. The solver read the
         same counter; replayed at twenty games on 67, 77, 84, 95, 106
         and 162 with the whole patch asked for, no clear rate moved by
         more than five points, so the budgets stand. */
      if (stock.bram <= 0) return;
      goals.push([kind, arg, stock.bram]);
      return;
    }
    if (kind === GK.MUD || kind === GK.CRATE) {
      const have = kind === GK.MUD ? stock.mud : stock.crate;
      if (have <= 0) return;                       // nothing to clean: drop it
      goals.push([kind, arg, Math.min(count, have)]);
    } else goals.push(g);
  });
  if (!goals.length) goals.push([GK.SCORE, 0, def.base]);
  def.goals = goals;
  def._fixed = true;
  return def;
}

/* Densities tuned so a generated goal is worth setting: the clamp to
   map contents means a thin scattering becomes a two-move level. */
/* Each kind resolves at its own speed — crates go down about twice as
   fast as anything else — so the move budget belongs to the kind, not to
   the level number. Measured with test/ai.js over the 41-58 run. */
/* Each kind resolves at its own speed — crates go down about twice as
   fast as anything else — so the move budget belongs to the kind, not to
   the level number. These sit a little easier than the handcrafted run:
   the endless tail is somewhere to keep playing, not a difficulty wall.
   Measured with test/ai.js over the 41-70 run. */
/* the level the run stops repeating itself */
const MOLE_FROM = 76;

/* Mud and molehills were given budgets they could not lose on.

   The curve in 12-curve.js had a mud level clearing 92% at 0.55 of its
   22 moves and a hill level 93% at 0.55 of 36, so the lowest clear rate
   either could be steered to sat above almost every target the run
   draws, neither fitted, and 400 generated levels dealt one mud level
   and no molehill at all. Played on 22 Sep 2026 (the human solver, five
   maps, six games a budget): mud 6/8/10/12 moves cleared 7/23/53/70%,
   hills 8/11/14/18 cleared 37/57/73/73%. The base budgets now sit where
   1.0 of them is a coin flip, so the curve's window spans the run. */
const GEN = {
  mud:     { fill: .58, deep: .70, base: 8200,  moves: 11 },
  crate:   { fill: .46, deep: .38, base: 6400,  moves: 24 },
  bramble: { goal: n => 12 + n * 2, base: 11500, moves: 30 },
  collect: { base: 10500, moves: 30 },
  rescue:  { base: 10000, moves: 32 },
  score:   { base: 13400, moves: 30 },
  mole:    { base: 9800,  moves: 13 },
  /* the two goals the run holds back (30-engine.js). Their budgets are
     not modelled — there is no response curve for either — so these are
     only where the real-game fit starts from (test/real-fit.js) */
  bone:    { base: 8600,  moves: 22 },
  mouse:   { base: 9800,  moves: 22 }
};

/* WHERE THE LATER THINGS ARRIVE, AND HOW OFTEN THEY COME BACK.

   Each on the level after a gate, fifty levels apart: bones under the
   mud at 101, hungry faces at 151, mice at 201, toy boxes at 251.

   They are not cards in the deck (runDeck). A new card would reshuffle
   every hand dealt after it, and every one of those levels has a budget
   that was measured for the level it was. Instead a level here and
   there is taken out of the deck's hands by a die of its own: about one
   level in eight becomes a dig, and from 201 about one in eight a mouse
   hunt; a little over one in five of the rest carries hungry faces from
   151; and from 251 half the crate levels are toy boxes. Only the
   levels taken change, and only those are refitted. */
const BONE_FROM = 101, HUNGRY_FROM = 151, MOUSE_FROM = 201, TOY_FROM = 251;

/* ---------- boards somebody drew ----------

   The lane's sixty levels were laid out by hand and everything after
   them is dealt: a shape picked by a die, filled by another. A dealt
   board is fair and it is nobody's — nine hundred levels with no board
   in them a player would describe to somebody else. So the fifth level
   of every block, the breather the rhythm already puts there, is one of
   these: fourteen boards drawn as pictures, a paw print in mud, a heart
   of crates, a cat's head to play on. They come round again every
   hundred and forty levels, which is further apart than anybody
   remembers a board.

   A row is a map row in the engine's own letters. The kind says what
   the picture is made of; its goal is sized from the picture by the
   same arithmetic as any dealt level, and its budget is fitted the same
   way. A dig drawn for before the bones arrive (101) is a mud level on
   the same picture. */
const SIGNATURES = [
  { id: 'paw', kind: 'mud', map: [
    '........', '.m.mm.m.', '.m.mm.m.', '........', '..mmmm..', '.MMMMMM.', '.MMMMMM.', '..MMMM..', '........'] },
  { id: 'heart', kind: 'crate', map: [
    '#......#', '.cc..cc.', 'cCCccCCc', 'cCCCCCCc', '.cCCCCc.', '..cCCc..', '...cc...', '........', '#......#'] },
  { id: 'bone', kind: 'bone', map: [
    '........', 'mm....mm', 'mmmmmmmm', 'mmmmmmmm', 'mm....mm', '........', '.mmmmmm.', '.mmmmmm.', '........'] },
  { id: 'fish', kind: 'bramble', map: [
    '........', '........', '..vvv..v', '.vvvvvvv', '.vvvvvvv', '..vvv..v', '........', '........', '........'] },
  { id: 'diamond', kind: 'collect', map: [
    '###..###', '##....##', '#......#', '........', '........', '........', '#......#', '##....##', '###..###'] },
  { id: 'hourglass', kind: 'score', map: [
    '........', '........', '#......#', '##....##', '##....##', '#......#', '........', '........', '........'] },
  { id: 'frame', kind: 'crate', map: [
    '........', '.cccccc.', '.c....c.', '.c.CC.c.', '.c.CC.c.', '.c....c.', '.cccccc.', '........', '........'] },
  { id: 'butterfly', kind: 'mud', map: [
    '........', 'mm....mm', 'mmm..mmm', 'mmmMMmmm', '.mmMMmm.', 'mmmMMmmm', 'mmm..mmm', 'mm....mm', '........'] },
  { id: 'cat', kind: 'collect', map: [
    '..####..', '...##...', '........', '........', '........', '........', '........', '#......#', '##....##'] },
  { id: 'cross', kind: 'bramble', map: [
    '........', '...vv...', '...vv...', '.vvvvvv.', '.vvvvvv.', '...vv...', '...vv...', '........', '........'] },
  { id: 'stairs', kind: 'mud', map: [
    'm.......', 'mm......', 'mmm.....', 'mmmm....', '.mmmm...', '..mmmm..', '...mmmm.', '....mmmm', '.....mmm'] },
  { id: 'spiral', kind: 'crate', map: [
    '........', '.cccccc.', '......c.', '.cccc.c.', '.c..c.c.', '.c....c.', '.cccccc.', '........', '........'] },
  { id: 'islands', kind: 'collect', map: [
    '...##...', '...##...', '...##...', '........', '........', '........', '...##...', '...##...', '...##...'] },
  { id: 'plots', kind: 'bone', map: [
    '........', '.mm.mm..', '.mm.mm..', '........', '..mm.mm.', '..mm.mm.', '........', '.mm.mm..', '.mm.mm..'] }
];
function signatureFor(n) {
  if (n < RUN_START || (n - 1) % BLOCK !== 4) return null;
  const sig = SIGNATURES[Math.floor((n - RUN_START) / BLOCK) % SIGNATURES.length];
  /* a dig before the bones have arrived is a mud level on the same board */
  return sig.kind === GK.BONE && n < BONE_FROM ? { id: sig.id, kind: GK.MUD, map: sig.map } : sig;
}
function lateKind(n, dealt) {
  if (n < BONE_FROM) return dealt;
  if (n === BONE_FROM) return GK.BONE;
  if (n === MOUSE_FROM) return GK.MOUSE;
  if (n === TOY_FROM) return GK.CRATE;
  if (n === HUNGRY_FROM) return dealt === GK.RESCUE ? GK.COLLECT : dealt;
  /* the second roll, not the first: on consecutive seeds this generator's
     first number is not even — one level in five came up a mouse hunt
     where one in eight was asked for */
  const roll = mulberry((n * 2654435761) >>> 0); roll();
  const d = roll();
  if (n > MOUSE_FROM && d < .12) return GK.MOUSE;
  if (d >= .12 && d < .25) return GK.BONE;
  return dealt;
}
/* KINDS THAT CANNOT BE HARD.

   A mud level asks for a share of the mud its map holds, and a hill
   level for its three hills, and the cascade does most of either
   whatever the player does: fitted on the game on 17 Nov 2026, with the
   budget at its floor of eight and the work at three times the usual,
   sixteen of them still cleared 64-100% against targets near 50%, and
   a quarter of the hard and super-hard levels that had been dealt mud
   or a hill were free. So a level meant to stop people (tierOf,
   11-design.js) is never dealt either, and nor are those sixteen, or
   884 and 996, which the next fit found at 79% and 64% for 43% and 44%:
   they take crates or a collection instead, alternately, which the
   budget can steer. A seventeenth, 345, is the paw drawn in mud on a
   block's fifth level, the breather, and keeps its picture: the three
   mud pictures come round every hundred and forty levels. */
const TOO_EASY = [178, 188, 221, 298, 338, 394, 406, 428, 516, 518, 612, 613, 663, 793, 816, 856, 884, 996];
function hardenKind(n, kind) {
  if (kind !== GK.MUD && kind !== GK.MOLE) return kind;
  if (!tierOf(n) && TOO_EASY.indexOf(n) < 0) return kind;
  return n % 2 ? GK.CRATE : GK.COLLECT;
}
function lateHungry(n, kind) {
  if (n < HUNGRY_FROM || kind === GK.MOUSE) return null;
  if (n === TOY_FROM) return null;      /* one new thing to a level */
  const roll = mulberry((n * 2246822519) >>> 0); roll();
  if (n !== HUNGRY_FROM && roll() >= .22) return null;
  /* two on the board to begin with, nine and eleven moves of patience,
     and another every seventh move */
  return { n: 2, t: 9, every: 7 };
}
function lateToy(n, kind, types) {
  if (n < TOY_FROM || kind !== GK.CRATE) return null;
  const d = mulberry((n * 3266489917) >>> 0); d();
  if (n !== TOY_FROM && d() >= .5) return null;
  const a = Math.floor(d() * types);
  let b = Math.floor(d() * types);
  if (b === a) b = (b + 1) % types;
  return [a, b];
}

/* The sizes a generated board comes in. Every generated level was 8x9,
   against ten of the lane's sixty that are not; a smaller board cascades
   less and reads differently at a glance, and the fitted budget prices
   whatever difference that makes. 8x9 stays the common case. */
const RUN_SIZES = [[8, 9], [8, 9], [8, 9], [8, 8], [7, 9], [7, 8]];

/* Which kind of level the run deals next.

   A kind used to be rolled from whichever kinds could reach the level's
   target, and the kinds that could reach most targets won most rolls:
   collect was 116 of 285 levels from 76 on, and a player could meet
   the same goal four times running. Now the kinds are dealt like cards —
   each stretch of seven (six before the hills arrive) is one shuffled
   deck, and a level takes its card, or the next card that can reach its
   target. Every kind turns up about once a week of play, and the same
   goal twice in a row only where the target leaves no other choice. */
function runDeck(kinds, block) {
  const shuffle = b => {
    const d = kinds.slice(), rr = mulberry(b * 104729 + 17);
    for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); const t = d[i]; d[i] = d[j]; d[j] = t; }
    return d;
  };
  const d = shuffle(block);
  /* a deck that opens on the card the last one closed on would deal the
     same kind twice across the seam */
  if (block > 0 && d[0] === shuffle(block - 1)[d.length - 1]) { const t = d[0]; d[0] = d[1]; d[1] = t; }
  return d;
}

/* Tiles a move is worth, measured by playing: a solver on a five-colour
   board clears about eleven a move, on six about nine. Everything the
   generator asks for is worked back from these instead of guessed, and
   every one of them stops climbing at the top tier — a goal that grows
   without a ceiling is a level that eventually cannot be won. */
/* Targeted tiles a move turns up while you are chasing two colours,
   measured with the solver. The fifth colour is worth far more than its
   share of the board suggests, because a board with one colour fewer
   cascades much further, so these are two measurements rather than one
   formula: 26 moves on five colours delivers the 146 that level 10 asks
   for; 30 moves on six delivers about 60. */
/* The five-colour rate was measured with the solver that could see
   cascades. Re-measured on 22 Sep 2026 with the human one, on six
   five-colour run boards at eight games a budget, it delivers 4.4 of
   the two colours a move, and a collect goal built at 5.4 cleared 2% at
   its own budget and needed 1.6 times it to clear 71% — the fit was
   answering with fifty-four-move relief levels. At 3.6 the budget the
   model gives lands near its target and a breather stays short. */
const COLLECT_RATE = { 5: 3.6, 6: 2.0 };
function collectPair(moves, types, tier) {
  const rate = COLLECT_RATE[types] || COLLECT_RATE[6];
  const total = Math.round(moves * rate * (.90 + tier * .05));
  return [Math.round(total * .55), Math.round(total * .45)];
}

/* ---------- shapes for the generated levels ----------

   A generated map used to be a coin flip per cell, which is fair — the
   goals are worked out from whatever it produces — and shapeless. Sixty
   handcrafted levels have arrangements somebody chose, and then level 61
   is static. These are eight arrangements, picked by seed, so a
   generated board has a form you can read at a glance and plan against.

   Each returns the cells to fill. Coverage is kept between roughly a
   third and a half so the stock, and therefore the goal, stays sane. */
function shapeMask(name, w, h, r) {
  const on = new Set();
  const add = (y, x) => { if (y >= 0 && y < h && x >= 0 && x < w) on.add(y + ':' + x); };
  const cx = (w - 1) / 2, cy = (h - 1) / 2;
  if (name === 'bands') {
    const top = 1 + Math.floor(r() * 2);
    for (let y = top; y < h - 1; y += 3) for (let x = 0; x < w; x++) { add(y, x); add(y + 1, x); }
  } else if (name === 'columns') {
    const off = Math.floor(r() * 2);
    for (let x = off; x < w; x += 3) for (let y = 1; y < h - 1; y++) { add(y, x); add(y, x + 1); }
  } else if (name === 'diamond') {
    const rad = Math.min(w, h) * .52;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (Math.abs(x - cx) + Math.abs(y - cy) * 1.05 <= rad) add(y, x);
  } else if (name === 'ring') {
    const m = 1 + Math.floor(r() * 2);
    for (let y = m; y < h - m; y++) for (let x = m; x < w - m; x++)
      if (y === m || y === h - m - 1 || x === m || x === w - m - 1) { add(y, x); }
    for (let x = m; x < w - m; x++) { add(m + 1, x); add(h - m - 2, x); }
  } else if (name === 'corners') {
    const bw = Math.max(2, Math.round(w * .38)), bh = Math.max(2, Math.round(h * .30));
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      add(y + 1, x); add(y + 1, w - 1 - x);
      add(h - 2 - y, x); add(h - 2 - y, w - 1 - x);
    }
  } else if (name === 'checker') {
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++)
      if (((y >> 1) + (x >> 1)) % 2 === 0) add(y, x);
  } else if (name === 'wedge') {
    const flip = r() < .5;
    for (let y = 1; y < h - 1; y++) {
      const n = Math.round((y / (h - 1)) * w);
      for (let x = 0; x < n; x++) add(y, flip ? x : w - 1 - x);
    }
  } else {                                   /* blob */
    const bx = 2 + r() * (w - 4), by = 2.2 + r() * (h - 4.4);
    const rad = Math.min(w, h) * (.40 + r() * .10);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      if (Math.hypot(x - bx, (y - by) * .92) <= rad && r() < .93) add(y, x);
  }
  return on;
}
const SHAPES = ['bands', 'columns', 'diamond', 'ring', 'corners', 'checker', 'wedge', 'blob'];

/* ---------- the board's outline ----------

   Every board in the game had the outline of a rectangle. A third of
   them carried a few holes — three on the average one, scattered one
   cell at a time — which reads as damage rather than as a shape, and a
   player who knows the genre names that within a few levels as the
   thing that makes a game look cheap (14 Nov 2026, the owner's own
   words for it). The engine has always handled any outline: a hole is
   skipped by gravity, tiles slide diagonally past it, and a cell no
   column can reach is filled where it stands (settle, 30-engine.js).

   So these are outlines, cut from the edges inward, where they change
   the silhouette and not the flow down the middle. Each names the cells
   it removes; a cut only ever takes a plain cell ('.'), so no goal's
   stock changes, and it keeps clear of a molehill's or a crate's
   neighbours, which measured as the two places a missing cell moves a
   level's difficulty more than its budget does. Never on a rescue
   board: a basket has to fall the whole height of its column. */
function silhouette(name, w, h) {
  const out = [];
  const cut = (y, x) => { if (y >= 0 && y < h && x >= 0 && x < w) out.push([y, x]); };
  const mid = Math.floor((h - 1) / 2), R = w - 1, B = h - 1;
  if (name === 'notch') {          /* the two top corners clipped */
    cut(0, 0); cut(0, 1); cut(1, 0); cut(0, R); cut(0, R - 1); cut(1, R);
  } else if (name === 'corners') { /* all four corners rounded off */
    cut(0, 0); cut(0, R); cut(B, 0); cut(B, R); cut(1, 0); cut(1, R); cut(B - 1, 0); cut(B - 1, R);
  } else if (name === 'waist') {   /* pinched in at the middle */
    for (let y = mid - 1; y <= mid + 1; y++) { cut(y, 0); cut(y, R); }
    cut(mid, 1); cut(mid, R - 1);
  } else if (name === 'tower') {   /* a tower rising out of the top */
    const side = w >= 8 ? 2 : 1;
    for (let y = 0; y < 2; y++) for (let x = 0; x < side; x++) { cut(y, x); cut(y, R - x); }
  } else if (name === 'crown') {   /* crenellations along the top */
    for (let x = 0; x < w; x += 2) cut(0, x);
  } else if (name === 'steps') {   /* a staircase down one side */
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3 - y; x++) cut(y, x);
  } else if (name === 'heart') {   /* the game's own shape */
    cut(0, 0); cut(0, R);
    if (w % 2 === 0) { cut(0, w / 2 - 1); cut(0, w / 2); } else cut(0, (w - 1) / 2);
    for (let x = 0; x < 3; x++) { cut(B, x); cut(B, R - x); }
    for (let x = 0; x < 2; x++) { cut(B - 1, x); cut(B - 1, R - x); }
    cut(B - 2, 0); cut(B - 2, R);
  } else if (name === 'hollow') {  /* a well in the middle of the board */
    const cx = Math.floor((w - 1) / 2), cy = mid;
    cut(cy, cx); cut(cy, cx + 1); cut(cy + 1, cx); cut(cy + 1, cx + 1);
  }
  return out;
}
const SILHOUETTES = ['notch', 'corners', 'waist', 'tower', 'crown', 'steps', 'heart', 'hollow'];
/* Cut an outline into a map, in place. Returns how many cells went. */
function cutSilhouette(map, name, w, h) {
  if (!name) return 0;
  const near = (y, x, chars) => [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dy, dx]) => {
    const row = map[y + dy];
    return row && chars.indexOf(row[x + dx]) >= 0;
  });
  let n = 0;
  silhouette(name, w, h).forEach(([y, x]) => {
    if (map[y][x] !== '.' || near(y, x, 'oOcC')) return;
    map[y] = map[y].slice(0, x) + '#' + map[y].slice(x + 1);
    n++;
  });
  return n;
}
/* The authored lane, outlined by hand: the levels that had no holes and
   no baskets to walk, from the point the player has stopped learning
   the controls. The ones that already had a designed shape keep it. */
const LANE_OUTLINE = {
  8: 'heart', 11: 'crown', 13: 'notch', 15: 'waist', 17: 'tower', 18: 'corners',
  21: 'steps', 22: 'heart', 25: 'notch', 27: 'waist', 28: 'crown', 31: 'tower',
  34: 'heart', 38: 'corners', 43: 'steps', 46: 'waist', 47: 'heart', 50: 'crown',
  53: 'notch', 56: 'tower', 57: 'corners', 58: 'heart'
};
/* the run: seven boards in ten take an outline, by a die of their own so
   that every other roll the generator makes lands where it always did */
function runOutline(n, kind) {
  if (kind === GK.RESCUE) return null;
  const d = mulberry(n * 6007 + 3);
  if (d() < .3) return null;
  return SILHOUETTES[Math.floor(d() * SILHOUETTES.length)];
}

/* `ref` builds the level as it would be with no target at all: the
   generator's own move count, its own goal sizes, nothing solved for.

   That exists to break a circle. The response curves in 12-curve.js are
   measured by playing levels, and the generator reads those curves to
   decide how many moves a level gets — so measuring the generator's own
   output would be measuring the curve against itself, and the numbers
   would describe nothing. Calibration plays reference builds, which
   depend on no measurement, and the curve then says what a budget does
   *relative to that fixed point*. */
function levelDef(n, ref, forceKind) {
  /* The daily used to be reached through here, which is how the level
     table came to read SAVE.reached. It is its own generator with its
     own seed — call dailyLevel() for it. Said out loud because the
     alternative is LEVELS[-2] and a TypeError three frames away. */
  if (n === DAILY_LEVEL) throw new Error('levelDef: the daily is dailyLevel(reached), not a level number');
  /* An authored level carries no gate flag of its own — the block
     rhythm is not the table's business — so it is stamped on the way
     out. Without this the lane's gates were marked on the map, which
     computes isGate itself, and not on the level card, which reads
     def.gate: the same level was a gate in one place and not in the
     other. */
  if (n <= LEVELS.length) {
    let def = normaliseGoals(LEVELS[n - 1]);
    if (LANE_OUTLINE[n]) {
      /* on a copy: the table's own row is handed out, and cutting it in
         place would cut it again on every call */
      const map = (def.map || Array.from({ length: def.h }, () => '.'.repeat(def.w))).slice();
      cutSilhouette(map, LANE_OUTLINE[n], def.w, def.h);
      def = Object.assign({}, def, { map });
    }
    def.gate = isGate(n);
    def.peril = perilAt(n);
    /* The live correction (14-tune.js), if there is one, goes on a copy:
       normaliseGoals hands back the table's own row, and adding to it in
       place would add again on every call. Untuned, the row itself. */
    const moves = tuneMoves(n, def.moves);
    return moves === def.moves ? def : Object.assign({}, def, { moves });
  }
  const r = mulberry(n * 7919);
  /* Molehills arrive part way through the run rather than at the start.

     Three hundred levels of the same six goal kinds is the run's real
     weakness, and a mechanic held back is worth more than a mechanic
     handed over: level seventy-six is a long way into a game, and
     something genuinely new turning up there is the difference between
     a run that continues and a run that repeats. Before that the lane
     has enough to teach. */
  const kinds = [GK.COLLECT, GK.MUD, GK.CRATE, GK.RESCUE, GK.SCORE, GK.BRAMBLE]
    .concat(n >= MOLE_FROM ? [GK.MOLE] : []);

  /* What this level is for comes before what it is made of.

     Measured, the goal kinds cannot all be made to feel the same way. A
     rescue tops out around eighty percent however many moves it is
     given — two baskets have to be walked the length of the board and
     that takes what it takes — and a bramble patch grows back, which
     puts a ceiling near seventy. Meanwhile a mud goal is a share of what
     the map holds, so it stays winnable about half the time even at half
     its budget.

     So the level's target is chosen first, and then a kind that can
     actually reach it. Rolling the kind first and hoping is how a relief
     level ends up being a bramble patch nobody can clear. */
  const want = targetClear(n);
  const keyOf = k => (k === GK.BRAMBLE ? 'bramble' : k);
  const fits = kinds.filter(k => {
    const rng = budgetRange(keyOf(k));
    /* Wider below than above: a kind that lands up to twelve points
       easier than the target is a relief level a little kinder than
       drawn; a kind that cannot reach the target from above is a wall.

       This widening was once credited with bringing mud and hills back
       into the run. It did not — counted on 22 Sep 2026 the run still
       dealt one mud level and no hill in 400, because both kinds cleared
       over 90% at their lowest budget and no window this side of that
       reaches them. What brought them back was their budgets (see GEN)
       and the deck below. */
    return want >= rng[0] - .12 && want <= rng[1] + .05;
  });
  const from = n >= MOLE_FROM ? MOLE_FROM : RUN_START;
  const deck = runDeck(kinds, Math.floor((n - from) / kinds.length));
  const at = (n - from) % kinds.length;
  let dealt = deck[at];
  for (let i = 0; i < deck.length; i++) {
    const k = deck[(at + i) % deck.length];
    if (fits.indexOf(k) >= 0) { dealt = k; break; }
  }
  /* The first level that can have a hill has one. The tutorial card for
     it waits on the first molehill level the player meets, and a
     mechanic held back to be the run's surprise should not then be left
     to a shuffle. */
  if (n === MOLE_FROM) dealt = GK.MOLE;
  /* a kind may be forced: test/calibrate.js measures how each kind answers
     its budget, and has to be able to build a mud level even while the
     curve it is about to replace says mud never fits */
  /* a drawn board says what it is made of; calibration and the reference
     build measure the generator, so they never see one */
  const sig = (ref || forceKind) ? null : signatureFor(n);
  const kind = forceKind || (sig ? sig.kind : hardenKind(n, lateKind(n, dealt)));
  r();                                  /* the roll the old pick spent, so the maps below keep their dice */
  const tier = Math.min(4, Math.floor((n - 40) / 12));
  const size = sig ? [sig.map[0].length, sig.map.length] : RUN_SIZES[Math.floor(mulberry(n * 3571)() * RUN_SIZES.length)];
  const w = size[0], h = size[1];
  /* The early tiers deal one colour fewer, which is how the handcrafted
     lane eases a player in — not by asking for less. Past them, so does
     the level straight after every gate: a five-colour board cascades
     far further than a six, so the breather the rhythm draws there looks
     and plays like one instead of being the same board with more moves
     on it. (Keyed to the beat rather than to the target: past level 150
     the ease has fallen far enough that no target in the run is above
     .8, and a threshold on the number dealt four such levels in 400.) */
  /* Not for the goals the cascade does for you. A mud level on five
     colours measured 100% at eight moves and twice its work, which is no
     level at all — mud, crates and hills are cleared by what falls, and
     five colours make everything fall. */
  const relief = n % BLOCK === 1 && [GK.MUD, GK.CRATE, GK.MOLE, GK.BONE].indexOf(kind) < 0;
  const types = tier <= 1 || relief ? 5 : 6;
  const key = kind === GK.BRAMBLE ? 'bramble' : kind;

  /* ---- how hard this level is meant to be, and how to get there ----

     The old line was `moves = a constant + (tier % 2)`, which is to say
     no level had an intended difficulty and the run was noise inside a
     band. targetClear(n) says what share of games this level is meant to
     be won; budgetFor() reads the measured response curve backwards and
     answers with a move budget.

     Some goals barely answer their budget at all — a mud level at half
     its moves still clears three times in five, because a mud goal is a
     share of what the map holds and the map is the same map. For those,
     whatever the budget could not reach is carried into the work: more
     mud, more crates, a wider patch. */
  const reach = budgetRange(key);
  /* aim off the target by the model's measured error — see MODEL_BIAS,
     which is re-measured whenever the player the curves were drawn
     with changes */
  const byMoves = clamp(want - MODEL_BIAS, reach[0], reach[1]);
  const mult = ref ? 1 : budgetFor(key, byMoves);
  /* what the budget could not do, the work has to. Positive means the
     level needs to be harder than the moves alone can make it. */
  const shortfall = byMoves - want;
  /* A fitted level may carry a work multiplier of its own as well, from
     13-run-fit.js: fourteen crate levels in three hundred still cleared
     nine times in ten at six tenths of their budget, because of where
     the crates lay, and with the budget at its floor the only lever
     left was more crates. */
  const workMult = (ref ? 1 : clamp(1 + shortfall * 1.6, .78, 1.34)) * ((!ref && fittedWork(n)) || 1);

  const baseMoves = (GEN[key] && GEN[key].moves ? GEN[key].moves : 28) + (tier % 2);
  /* The model's answer, unless the level has been measured directly.

     The response curves are one curve per kind, drawn through five
     levels of that kind; the level in front of the player is one map
     with one blob, one arrangement, one tier's score demand, and it
     answers its budget in its own way. Played out, the model missed the
     drawn target by twenty points on the average level and by fifty on
     the worst, in both directions. So the run is fitted the way the
     lane is — each level played at several budgets until it lands on
     its own target, the budget written down (13-run-fit.js) — and the
     model is what a level gets before it has been measured. The
     reference build never reads the fit: it is the fixed point the
     curves are measured against. */
  const fit = ref ? undefined : fittedMoves(n);
  const modelMoves = Math.max(8, Math.round(baseMoves * mult));
  const moves = fit || modelMoves;
  /* the stars are priced off the budget the level actually has */
  const budgetMult = fit ? fit / baseMoves : mult;

  /* a bramble patch is a blob, not a sprinkle: scattered single cells
     read as noise and give the spread nothing to work with */
  const blob = new Set();
  if (kind === GK.BRAMBLE) {
    const cx = 2 + r() * (w - 4), cy = 2.5 + r() * (h - 5);
    const rad = 2.15 + r() * .3 + tier * .12;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= rad && r() < .88) blob.add(y + ':' + x);
      }
    }
  }

  /* mud and crates take an arrangement rather than a sprinkle */
  const shaped = (kind === GK.MUD || kind === GK.CRATE || kind === GK.BONE)
    ? shapeMask(SHAPES[Math.floor(r() * SHAPES.length)], w, h, r)
    : null;

  /* Where the hills sit.

     Spread out and never touching, because two hills side by side heal
     each other's neighbourhood and the level stops being a race and
     starts being a wall. Kept off the top and bottom rows so tiles can
     still fall past them. */
  const hills = new Set();
  if (kind === GK.MOLE) {
    /* Two to four.

       Measured, five and six are not hard levels, they are walls: the
       first generated batch ran three to six hills and came out at
       nought to three percent cleared, because every hill heals every
       four moves and a player cannot be in six places at once. Three is
       where the mechanic is a race rather than a defeat. */
    /* Three, always.

       The count was two to four, and a hill is a large fraction of a
       level: three against four moved the clear rate further than the
       whole move budget did, so the budget could not steer. One number
       for the mechanic and one lever for the difficulty. */
    const wantHills = 3;
    let guard = 0;
    while (hills.size < wantHills && guard++ < 200) {
      /* Interior only.

         A hill is closed from beside it, so how hard it is depends
         entirely on how many sides it has. One against the right-hand
         wall has three neighbours and one in a corner has two, which
         made otherwise identical levels measure 34% and 88% — the same
         lesson the corner cells taught the mud and crate goals. Keeping
         every hill off the edges takes the variance out at the source
         instead of pricing it afterwards. */
      const y = 1 + Math.floor(r() * (h - 2));
      const x = 1 + Math.floor(r() * (w - 2));
      let clash = false;
      hills.forEach(k => {
        const [hy, hx] = k.split(':').map(Number);
        if (Math.abs(hy - y) <= 1 && Math.abs(hx - x) <= 1) clash = true;
      });
      if (!clash) hills.add(y + ':' + x);
    }
  }

  const map = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const v = r();
      if (kind === GK.BRAMBLE) {
        row += blob.has(y + ':' + x) ? 'v' : '.';
        continue;
      }
      /* Every hill the same depth.

         Three in ten were being built three layers deep, and a
         three-layer hill that heals is a different mechanic from a
         two-layer one: levels on almost the same budget measured 34% and
         100%. That was the third source of variance to come out of this
         goal, after the count and the edges, and the rule each time was
         the same — the mechanic is one thing and the move budget is the
         only lever, or the budget cannot steer. */
      if (kind === GK.MOLE && hills.has(y + ':' + x)) { row += 'o'; continue; }
      if (kind === GK.MUD && shaped.has(y + ':' + x)) { row += r() < GEN.mud.deep ? 'M' : 'm'; continue; }
      /* a dig is shallower than a mud level: the bones are the work */
      if (kind === GK.BONE && shaped.has(y + ':' + x)) { row += r() < .3 ? 'M' : 'm'; continue; }
      if (kind === GK.CRATE && shaped.has(y + ':' + x) && y > 0 && y < h - 1) {
        /* a goal counts crates, not hits, so a second layer is the only
           way to make one of them cost a move */
        row += r() < GEN.crate.deep ? 'C' : 'c';
        continue;
      }
      /* holes never appear on a rescue level: a basket cannot fall
         through one, and such levels measured at near-zero clear */
      /* a hole beside a crate can wall a column off entirely, so a
         crate level gets far fewer of them */
      const holeAt = kind === GK.CRATE ? .988 : .96;
      if (kind !== GK.RESCUE && v > holeAt && y > 1 && y < h - 2 && x > 0 && x < w - 1) { row += '#'; continue; }
      row += '.';
    }
    map.push(row);
  }

  /* A little frost, once the player has been shown what it is. Never on
     a rescue level — a basket cannot pass it — and never more than one
     to a column, so no column is ever walled off. */
  if (tier >= 2 && kind !== GK.RESCUE && r() < .42) {
    const want = 2 + Math.floor(r() * 4);
    const used = new Set();
    for (let t = 0, placed = 0; t < 40 && placed < want; t++) {
      const x = Math.floor(r() * w), y = 1 + Math.floor(r() * (h - 3));
      if (used.has(x)) continue;
      if (map[y][x] !== '.') continue;
      map[y] = map[y].slice(0, x) + 'i' + map[y].slice(x + 1);
      used.add(x);
      placed++;
    }
  }

  /* the goal is a share of what this particular map holds: the last few
     obstacles on a board cost many moves each, so asking for all of them
     turns the end of a level into a search */
  /* the outline last, over plain cells only, so the goal below is sized
     to exactly the stock it would have had */
  /* a drawn board replaces everything dealt above it, frost included */
  if (sig) { map.length = 0; sig.map.forEach(row => map.push(row)); }
  else cutSilhouette(map, runOutline(n, kind), w, h);

  /* Where the bones lie: pairs of muddy cells side by side or one above
     the other, none sharing a cell, three on the early digs and up to
     five later. Taken from every pair the map offers by the level's own
     dice, so the same level always buries them in the same place. */
  const bones = [];
  if (kind === GK.BONE) {
    const muddy = (y, x) => map[y] && (map[y][x] === 'm' || map[y][x] === 'M');
    const pairs = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!muddy(y, x)) continue;
      if (muddy(y, x + 1)) pairs.push([[y, x], [y, x + 1]]);
      if (muddy(y + 1, x)) pairs.push([[y, x], [y + 1, x]]);
    }
    for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = pairs[i]; pairs[i] = pairs[j]; pairs[j] = t; }
    const used = new Set();
    const wantBones = 3 + Math.min(2, Math.floor(tier / 2));
    for (const p of pairs) {
      if (bones.length >= wantBones) break;
      const k0 = p[0].join(':'), k1 = p[1].join(':');
      if (used.has(k0) || used.has(k1)) continue;
      used.add(k0); used.add(k1);
      bones.push(p);
    }
  }

  const stock = mapStock({ map });

  /* A goal is priced in work, not in cells.

     Two mud levels with the same count and the same budget measured at
     21% and 100%. The difference was where the mud was: a cell in a
     corner has two neighbours instead of four, so a match has to arrive
     along one of two lines rather than one of six, and it costs several
     times what an interior cell costs. Counting cells treats those as
     the same thing, so the per-kind response curve had more variance
     inside it than the move budget was moving.

     So each cell is weighted by how awkward it is to reach, the player
     is assumed to take the cheap ones first, and the goal is however
     many cells fit inside a work budget of `frac` per cell. On an even
     map that is exactly the old number; on a corner-heavy one the goal
     comes down, which is what stops it being a wall. */
  const cellCost = (y, x) => {
    const edgeY = (y === 0 || y === h - 1), edgeX = (x === 0 || x === w - 1);
    if (edgeY && edgeX) return 1.9;
    if (edgeY || edgeX) return 1.35;
    return 1;
  };
  const costsOf = chars => {
    const out = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (chars.indexOf(map[y][x]) >= 0) out.push(cellCost(y, x));
    }
    return out.sort((a, b) => a - b);
  };
  /* An absolute work budget, not a share of whatever the map happened to
     hold. The arrangements put anywhere between eighteen and thirty-six
     cells of mud on a board, and a goal set as a fraction of that
     inherited the whole spread — two mud levels with the same move
     budget measured at 21% and 100%. The budget the moves were solved
     for is a fixed amount of work, so the goal has to be one too. */
  const workShare = (chars, have, units) => {
    if (!have) return 0;
    const costs = costsOf(chars);
    let budget = units * workMult;
    let taken = 0;
    for (let i = 0; i < costs.length && budget >= costs[i]; i++) { budget -= costs[i]; taken++; }
    return Math.max(4, Math.min(have, taken));
  };

  const goals = [];
  let base;
  if (kind === GK.SCORE) {
    /* Eighty-one of the run's eighty-seven score goals were the same
       16,200, because the tier stops climbing at level 88 and nothing
       else moved the number. The fitted budget answers whatever the goal
       is, so the goal is free to vary; it varies by a fifth either way,
       in hundreds, and the stars are priced off it as before. */
    base = Math.round((GEN.score.base + tier * 700) * (.8 + r() * .4) / 100) * 100;
    goals.push([GK.SCORE, 0, base]);
  } else if (kind === GK.COLLECT) {
    const a = Math.floor(r() * types);
    let b = Math.floor(r() * types);
    if (b === a) b = (b + 1) % types;          /* two different colours */
    /* Sized to the model's budget, not the fitted one. The fit varies
       the budget against a fixed goal; a goal that grew with the budget
       would chase it — level 63 was fitted to 48 moves and 80%, then
       built with a 48-move goal on those 48 moves, and cleared 13%. */
    const pair = collectPair(modelMoves, types, tier);
    goals.push([GK.COLLECT, a, Math.round(pair[0] * workMult)]);
    goals.push([GK.COLLECT, b, Math.round(pair[1] * workMult)]);
    base = GEN.collect.base + tier * 500;
  } else if (kind === GK.MUD) {
    goals.push([GK.MUD, 0, workShare('mM', stock.mud, 28.5 + tier * 2)]);
    base = GEN.mud.base + tier * 400;
  } else if (kind === GK.CRATE) {
    goals.push([GK.CRATE, 0, workShare('cC', stock.crate, 15.5 + tier * 1.4)]);
    base = GEN.crate.base + tier * 400;
  } else if (kind === GK.RESCUE) {
    /* three baskets down a board nobody designed measured at 0% */
    goals.push([GK.RESCUE, 0, 2]);
    base = GEN.rescue.base + tier * 400;
  } else if (kind === GK.MOLE) {
    /* every hill on the board. Leaving one open means leaving the board
       getting worse, and a goal that lets the player ignore the whole
       mechanic teaches nobody what it is for. */
    goals.push([GK.MOLE, 0, hills.size]);
    base = GEN.mole.base + tier * 400;
  } else if (kind === GK.BONE) {
    /* every bone buried: a dig that leaves one in the ground is a dig
       nobody finished */
    goals.push([GK.BONE, 0, Math.max(1, bones.length)]);
    base = GEN.bone.base + tier * 400;
  } else if (kind === GK.MOUSE) {
    goals.push([GK.MOUSE, 0, 8 + tier]);
    base = GEN.mouse.base + tier * 400;
  } else {
    goals.push([GK.BRAMBLE, 0, Math.round(GEN.bramble.goal(tier) * workMult)]);
    base = GEN.bramble.base + tier * 400;
  }

  /* A second thing to do.

     Twenty-nine of the lane's sixty levels carry two or three goals and
     319 of the run's 400 carried one, so the lane taught the player to
     juggle and the run stopped asking. From the third tier, a third of
     the obstacle levels also want one colour gathered, sized at 1.3 a
     move of the model's budget on six colours (1.7 on five) and then
     taken down a fifth. That is a guess at what the board hands over
     without being chased, not a measurement; it is meant to tip the
     order of moves rather than become the level, and the fit prices
     whatever it actually does. The fitted budget prices it with everything else,
     and the work multiplier scales it, so a level the fit had to ease
     eases here too. */
  if (tier >= 2 && kind !== GK.SCORE && kind !== GK.COLLECT && r() < .34) {
    const perMove = types === 5 ? 1.7 : 1.3;
    goals.push([GK.COLLECT, Math.floor(r() * types), Math.max(10, Math.round(modelMoves * perMove * .8 * workMult))]);
  }

  /* The star targets are a score, and score is earned per move — a level
     given fifteen percent fewer moves cannot reach the same number, and
     three stars would quietly become unreachable. */
  if (!ref) base = Math.round(base * (.35 + .65 * budgetMult));

  /* the live correction last, after the goals were sized to the budget:
     it is a change to how much room the player has, not to the level */
  const def = { n, w, h, types, moves: tuneMoves(n, moves), goals, base, map, gate: isGate(n), peril: perilAt(n) };
  if (sig) def.sig = sig.id;
  if (bones.length) def.bones = bones;
  const hungry = (ref || sig) ? null : lateHungry(n, kind);
  if (hungry) def.hungry = hungry;
  /* toy boxes: the same crates, each given to one of two animals by the
     level's own dice. Done last, so the goal above was sized to the
     crates as crates. */
  const toy = (ref || sig) ? null : lateToy(n, kind, types);
  if (toy) {
    const d = mulberry(n * 7103 + 3);
    def.toy = toy;
    def.map = map.map(row => row.replace(/[cC]/g, ch => {
      const second = d() < .5;
      return ch === 'c' ? (second ? 'u' : 't') : (second ? 'U' : 'T');
    }));
  }
  return normaliseGoals(def);
}
/* ---------- the daily walk ----------
   Seeded from the date so everyone on a given day gets the same board,
   and sized against how far the player has actually got rather than a
   fixed difficulty. Free to attempt: it is the reason to come back. */
function dayNumber(t) {
  const d = new Date(t === undefined ? now() : t);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}
function dailyLevel(reached, dayNo) {
  const day = dayNo === undefined ? dayNumber() : dayNo;
  const r = mulberry(day * 2654435761 >>> 0);
  /* tier follows progress, so a new player is not handed a level 60 board */
  const tier = clamp(Math.floor((reached || 1) / 14), 0, 4);
  const kinds = [GK.COLLECT, GK.MUD, GK.CRATE, GK.RESCUE, GK.SCORE, GK.BRAMBLE]
    .concat((reached || 1) >= MOLE_FROM ? [GK.MOLE] : []);
  const kind = kinds[Math.floor(r() * kinds.length)];
  const h = 9, w = 8;
  const key = kind === GK.BRAMBLE ? 'bramble' : kind;

  /* The daily walk is a habit, not a challenge.

     It used to take the generator's default budget plus two, which meant
     its difficulty was whatever kind the day happened to roll: a
     collect level and a bramble patch given the same treatment are not
     the same level, and the measured spread between the easiest kind
     and the hardest is over sixty points. This is the one level that
     carries a streak — the only one where losing costs something that
     cannot be replayed — so it was also the worst place in the game for
     difficulty to be an accident.

     It is aimed now, at one number, every day, whatever it rolls.

     Some kinds cannot be brought up to the promise with moves alone: a
     rescue tops out near eighty percent however long it is given, and a
     bramble patch grows back. Where the ceiling is short, the goal
     comes down to meet it rather than the level pretending. */
  const reach = budgetRange(key);
  const aim = DAILY_CLEAR - MODEL_BIAS;
  const short = Math.max(0, aim - reach[1]);
  const goalEase = clamp(1 - short * 1.8, .55, 1);
  const mult = budgetFor(key, clamp(aim, reach[0], reach[1]));
  const moves = Math.max(12, Math.round((GEN[key] && GEN[key].moves ? GEN[key].moves : 28) * mult));
  const types = tier <= 1 ? 5 : 6;

  const blob = new Set();
  if (kind === GK.BRAMBLE) {
    const cx = 2 + r() * (w - 4), cy = 2.5 + r() * (h - 5);
    const rad = 2.1 + r() * .4 + tier * .2;   /* a longer lane means a wider patch */
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (Math.hypot(x - cx, y - cy) <= rad && r() < .9) blob.add(y + ':' + x);
    }
  }
  const shaped = (kind === GK.MUD || kind === GK.CRATE)
    ? shapeMask(SHAPES[Math.floor(r() * SHAPES.length)], w, h, r)
    : null;

  /* Where the hills sit.

     Spread out and never touching, because two hills side by side heal
     each other's neighbourhood and the level stops being a race and
     starts being a wall. Kept off the top and bottom rows so tiles can
     still fall past them. */
  const hills = new Set();
  if (kind === GK.MOLE) {
    /* Two to four.

       Measured, five and six are not hard levels, they are walls: the
       first generated batch ran three to six hills and came out at
       nought to three percent cleared, because every hill heals every
       four moves and a player cannot be in six places at once. Three is
       where the mechanic is a race rather than a defeat. */
    /* Three, always.

       The count was two to four, and a hill is a large fraction of a
       level: three against four moved the clear rate further than the
       whole move budget did, so the budget could not steer. One number
       for the mechanic and one lever for the difficulty. */
    const wantHills = 3;
    let guard = 0;
    while (hills.size < wantHills && guard++ < 200) {
      /* Interior only.

         A hill is closed from beside it, so how hard it is depends
         entirely on how many sides it has. One against the right-hand
         wall has three neighbours and one in a corner has two, which
         made otherwise identical levels measure 34% and 88% — the same
         lesson the corner cells taught the mud and crate goals. Keeping
         every hill off the edges takes the variance out at the source
         instead of pricing it afterwards. */
      const y = 1 + Math.floor(r() * (h - 2));
      const x = 1 + Math.floor(r() * (w - 2));
      let clash = false;
      hills.forEach(k => {
        const [hy, hx] = k.split(':').map(Number);
        if (Math.abs(hy - y) <= 1 && Math.abs(hx - x) <= 1) clash = true;
      });
      if (!clash) hills.add(y + ':' + x);
    }
  }

  const map = [];
  for (let y = 0; y < h; y++) {
    let row = '';
    for (let x = 0; x < w; x++) {
      const v = r();
      if (kind === GK.BRAMBLE) { row += blob.has(y + ':' + x) ? 'v' : '.'; continue; }
      /* Every hill the same depth.

         Three in ten were being built three layers deep, and a
         three-layer hill that heals is a different mechanic from a
         two-layer one: levels on almost the same budget measured 34% and
         100%. That was the third source of variance to come out of this
         goal, after the count and the edges, and the rule each time was
         the same — the mechanic is one thing and the move budget is the
         only lever, or the budget cannot steer. */
      if (kind === GK.MOLE && hills.has(y + ':' + x)) { row += 'o'; continue; }
      if (kind === GK.MUD && shaped.has(y + ':' + x)) { row += r() < GEN.mud.deep ? 'M' : 'm'; continue; }
      if (kind === GK.CRATE && shaped.has(y + ':' + x) && y > 0 && y < h - 1) {
        row += r() < GEN.crate.deep ? 'C' : 'c';
        continue;
      }
      const holeAt = kind === GK.CRATE ? .99 : .97;
      if (kind !== GK.RESCUE && v > holeAt && y > 1 && y < h - 2 && x > 0 && x < w - 1) { row += '#'; continue; }
      row += '.';
    }
    map.push(row);
  }
  const stock = mapStock({ map });
  const share = (have, frac) => Math.max(4, Math.round(have * frac));
  const goals = [];
  let base;
  if (kind === GK.SCORE) { base = 12000 + tier * 900; goals.push([GK.SCORE, 0, base]); }
  else if (kind === GK.COLLECT) {
    const a = Math.floor(r() * types);
    let b = Math.floor(r() * types); if (b === a) b = (b + 1) % types;
    const pair = collectPair(moves, types, tier);
    goals.push([GK.COLLECT, a, pair[0]]);
    goals.push([GK.COLLECT, b, pair[1]]);
    base = GEN.collect.base + tier * 500;
  }
  else if (kind === GK.MUD) {
    /* A share of the mud is the mistake the run's generator already
       corrected (workShare, above): the shaped boards hold 28 to 48 mud
       cells, most two layers deep, so the share asked for 33 to 76
       layers in twelve moves, and the mud walk cleared 29% of games
       against 81-100% for every other kind (test/all-levels.js, 31 Oct
       2026). The goal is a fixed amount of work now, 2.4 layers a move,
       which is what the run's own mud levels ask of a move; the board
       keeps its spread and the walk keeps its promise. */
    goals.push([GK.MUD, 0, Math.min(share(stock.mud, (.74 + tier * .05) * goalEase), Math.round(moves * 2.4))]);
    base = GEN.mud.base;
  }
  else if (kind === GK.MOLE) {
    /* every hill on the board, because leaving one open means leaving
       the board getting worse, and a goal that lets you ignore the
       mechanic teaches nobody anything */
    goals.push([GK.MOLE, 0, hills.size]);
    base = GEN.mole.base;
  }
  else if (kind === GK.CRATE) { goals.push([GK.CRATE, 0, share(stock.crate, (.68 + tier * .045) * goalEase)]); base = GEN.crate.base; }
  else if (kind === GK.RESCUE) { goals.push([GK.RESCUE, 0, Math.max(1, Math.round(2 * goalEase))]); base = GEN.rescue.base; }
  else { goals.push([GK.BRAMBLE, 0, Math.round(GEN.bramble.goal(tier) * goalEase)]); base = GEN.bramble.base; }

  /* stars follow the budget, as they do on a generated level: a longer
     level scores more, and a threshold that ignored that would hand out
     three stars for turning up */
  base = Math.round(base * (.35 + .65 * mult));

  return normaliseGoals({
    n: DAILY_LEVEL, daily: true, day, w, h, types, moves: tuneMoves('daily', moves), goals, base, map
  });
}
/* a level number no handcrafted level will ever use */
const DAILY_LEVEL = -1;

function starTargets(def) {
  const b = def.base;
  return [Math.round(b * .55), Math.round(b * .8), b];
}
