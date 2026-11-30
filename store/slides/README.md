# App Store screenshots

Eight slides, in seven languages, at the one size the App Store asks an iPhone app for: **1320 × 2868** (iPhone 6.9"). Upload `screenshots/en/phone63/01.png … 08.png` (1206 × 2622, from `resize63.py`) to the required "medium display" slot and `screenshots/en/phone/…` (1320 × 2868) to the optional "large display" slot, for English (U.S.); the same from `tr/`, `es/`, `de/`, `fr/`, `pt/` and `it/` for each of those localisations, in that order. English (U.K.) inherits the U.S. set.

English and Turkish copy is written in `slides.html`. The other five come from `store/l10n/<lang>.json` — the whole product page for that language (name, subtitle, promotional text, keywords, description, what is new, and the eight slides' copy), written from `tools/store-source.js`'s gathering of the English and held to App Store Connect's limits by `tools/store-check.js`. `capture.js` hands their slide copy to the page as `raw/copy.js`; `node store/slides/capture.js de` captures one language.

| File | What it is |
|---|---|
| `capture.js` | Photographs the real game at an iPhone's point size (393 × 798, 3x) in the seven states the slides use, and draws each animal alone with the game's own `drawBody`. Writes `raw/`. |
| `slides.html` | The slides: a headline, a phone frame and a background around those photographs. Open it in a browser to see all seven; `#tr` for Turkish, `#en-3` for one slide alone. |
| `render.py` | Photographs each slide with headless Edge or Chrome, flattens to RGB, checks the exact size, and builds a contact sheet per language. Writes `screenshots/`. |

```bash
node store/slides/capture.js
python store/slides/render.py
```

`raw/` is not in the repository: `capture.js` remakes it in a minute, and `slides.html` shows nothing until it has. Run both again after any change to how the game looks; run only the second after a change to the copy.

## The slides

| # | Headline (EN) | Headline (TR) | Screen shown |
|---|---|---|---|
| 1 | Match 3 with **your own pets** | **Kendi hayvanlarınla** üçlü eşleştirme | Level 9 the instant two rockets cross, the board still full, shown 1.3x; two laurels: 1000+ levels, plays offline |
| 2 | Adopt cats and dogs, **watch them grow** | Kedi, köpek sahiplen, **büyümelerini izle** | The room alone, drawn taller (no house jobs, no tab bar), two more animals standing under it |
| 3 | Pick who comes **home with you** | Eve kim gelecek, **sen seç** | The breed picker: six animals, which at search size is six faces |
| 4 | A puzzle lane that **keeps on going** | Hiç bitmeyen bir **bulmaca yolu** | The map around level 34, where the next hard levels show their flame |
| 5 | A cosy logic puzzle, **a new one daily** | Sakin bir mantık bulmacası, **her gün yenisi** | Nap time, a board two-thirds put to bed |
| 6 | Decorate a **cozy** room for them | Onlara **sıcacık** bir oda döşe | The shop's furniture shelf |
| 7 | **A gift on the step,** a walk to take | **Her gün bir hediye,** her gün yeni bölüm | The daily basket and its seven-day ladder |
| 8 | Three stars and **one happy cat** | Üç yıldız ve **mutlu bir kedi** | The win card |

Since 1.6.1 (1 Dec 2026) the three a search result shows are the burst, the room without its menus, and the six animals; nap time moved to fifth, because to somebody searching "cat game" in Brazil a pastel logic grid in third place said nothing about the game they were looking for. Since 1.6 the first slide is a moment rather than a board at rest — in a search result the old one was a grid of small faces — and the room with its animals large is second. Nap time moved to third and stays in the three a search result shows; it was second from 1.3.0: the cat logic puzzle is what the chart's top free game was being found by, and the second picture is the last one most people see. The first, third and fourth carry the words of the store name and subtitle (match 3, pets, adopt, cats, dogs, puzzle), because those are the three the search results show and the App Store reads the text in them.

## Every claim, against the build

Guideline 2.3 asks that screenshots show the app as it is. Each screen is a photograph of the game, so the pictures cannot drift; these are the sentences.

| Claim | True because |
|---|---|
| "The cats and dogs on the board are the ones you adopt and raise" | The board's tile faces are the player's own animals (`castOf`, 15-save.js) |
| "A happy pet brings extra moves" | `perksFor`: a fed pet adds moves at the start of a level |
| "Hundreds of levels" / "keeps on going" | Sixty hand-built levels, then a generated run that does not end |
| "Mud, crates, brambles and baskets" | Four of the seven goal kinds, all met in the first fourteen levels |
| "Boards of every shape" | Eight outlines (`silhouette`, 10-data.js): 22 lane levels cut by hand and seven run boards in ten, since 1.3.0 |
| "Hard levels that pay extra" | `isHard` levels are marked on the map and the card and pay `ECON.hardPay` (1.5x) on the first clear, since 1.3.0 |
| "Three cats, three dogs … its own special move" | `BREEDS` and `ABILITIES`, six of each |
| "Rugs, armchairs, cat towers, hats and collars, all earned by playing" | All priced in coins, and coins are only earned (or converted from treats) |
| "A daily basket that grows for seven days, and a fresh level every morning" | The gift ladder and the daily walk |
| "1000+ levels" (laurel) | Levels 1-1000 are built and each fitted on the real game (13-run-fit.js), and the run goes on past them |
| "Plays offline" (laurel and slide 8) | Nothing is fetched to play; videos, anonymous play data and purchase checks need a connection and the game runs without them |
| "No ad ever breaks into the middle of a level" | Rewarded videos are asked for; the one interstitial (since 1.3.0) plays only between levels, after a win, never on install day and never for a payer (ADS.breakDue, 19-ads.js) |

Nothing shown is behind a purchase.

## iPhone only, until 1.6

Since 1.6 the project targets iPhone and iPad (`TARGETED_DEVICE_FAMILY = "1,2"`, see the main README), so the next submission needs the iPad set; until then, what follows was true. The app targeted iPhone alone (`TARGETED_DEVICE_FAMILY = 1`). On a wide screen the game is a 468-point frame in the middle of the display, which on a 13" iPad is under half the width, and it has never been seen on one. An iPad owner can still install it and it runs as an iPhone app. Going universal later is a setting; going back after shipping universal is not allowed, so this is the direction that can be undone. `capture.js all` and `render.py pad` still make the iPad set for the day the layout is worth showing.
