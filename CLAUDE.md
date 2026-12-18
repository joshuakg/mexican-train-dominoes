# CLAUDE.md

Mexican Train Dominoes, earning through AdMob. Set up on 2026-12-14 from
`../minesweeper-mobile` (itself from `../tic-tac-toe-mobile`, the same
developer's live app) and built on the same stack and conventions: Expo SDK
57, React Native 0.86, styled-components, state in `@shipt/osmosis` stores.
**The game is playable** and on TestFlight as 0.1.0, not yet on a store
(`docs/releases/1.0.0.md` has what is left before 1.0.0). **1.0.0 launches
on the App Store only.** The
README covers setup, ads and privacy, and the build and release mechanics —
read the relevant section before touching builds, ads or native config.

## What the project is for

The third app toward a goal of $1k a month in ad revenue. Tic-tac-toe
showed that downloads alone don't get there, and the unit converter that a
utility opened for seconds earns nothing. Like Minesweeper, this app bets on
revenue per player: a long game, played mostly by older North American
adults, with a natural ad break between rounds. ROADMAP.md has the research
that chose it (219 searches scanned on 2026-12-14) and what that research
can't say; judge every proposal by what it does to revenue per player and to
search visibility, and keep changes small and low-risk.

The test that decides what comes next: once live, does a US install earn
several times what a tic-tac-toe install does in its first month?

## Where things live

- `ROADMAP.md` — why this game, the table of releases, backlog.
- `docs/releases/<version>.md` — one per release: plan, implementation notes,
  What's New, release checklist. `1.0.0.md` is the launch plan, with the
  proposed rules and the decisions still open.
- `docs/releases/_template.md` — where a new release doc starts.
- `docs/store-listing.md` — store copy that outlives a release. A skeleton
  so far: the keyword research and every field are still to do.
- `README.md` — setup, layout, ads and privacy, building and releasing,
  one-time setup. Not release history or store copy; those belong in `docs/`.
- `scripts/asc/` and `scripts/admob/` — App Store and AdMob metrics scripts;
  their data lands in `metrics/`, which is gitignored. See Metrics below.
- `scripts/icon.py` renders the app icon, a placeholder domino.
- `design-handoff/` — design handoffs from Claude Design (specs, mockups).
  Gitignored working material: never commit it or copy it wholesale into
  `docs/`; what's worth keeping goes into the release doc's implementation
  notes once built.
- `../minesweeper-mobile` — where to fetch what was left behind at setup:
  the Android screenshot script, the Play feature graphic, the rewarded
  ad, the daily board, streak reminders, the Classic themes.

## Releases

- **Every release is a store release**: each one is a minor, built and
  submitted, because an update on the store helps visibility. The exception
  is a bug fix, which can ship over the air as a patch. Don't plan features
  or tuning as an over-the-air patch.
- **Only a minor bump shows up on the store.** A minor is a store build; a
  patch ships over the air, never appears as an update, and must not change
  native code — a new Expo module, a native setting in `app.config.js`, an SDK
  bump. When in doubt, it is native and it is a minor.
- **Starting one:** copy the template to `docs/releases/X.Y.0.md` and add a
  row to the ROADMAP table. Keep the doc current as the release moves —
  status, checklist, implementation notes once the code is done.
- **What's New is required in every listing language**, on every release
  after the first. English (U.S.) only.
- **Store copy rules** (reasons in `docs/store-listing.md`): never claim the
  app collects no data — the privacy labels declare six data types through
  AdMob; no "kids" keyword or child-directed category, which brings stricter
  ad rules.
- **App Store Connect is filled in by script**, not by hand:
  `npm run release:asc -- 1.0.0` shows what would change, and `--apply`
  makes the changes. It stops while the listing lacks something it needs
  (the URLs, What's New, the screenshots).
  - **What it sets:** creates the version if need be, then name, subtitle,
    keywords, description, promotional text, the three URLs, categories,
    What's New (not on a first version) and App Review notes; uploads the
    screenshots in file-name order; attaches the build.
  - **Where it reads from:** `docs/store-listing.md` and the release doc, so
    keep their layout (indented fields, blockquoted text, the URLs table,
    one `###` per language under What's New). The slots, folders and
    languages are constants at the top of `scripts/asc/release.mjs`.
  - **It never submits for review**, and `--apply` only runs when asked.
  - **Its key:** `ASC_RELEASE_KEY_ID`, an App Manager key shared with
    tic-tac-toe and Minesweeper; the metrics key can't write.
  - **Still by hand:** privacy labels, age rating, App Review's contact
    details, pricing, and all of Play Console.
- **Screenshots:** `npm run screenshots:iphone` (6.9", iPhone 17 Pro Max)
  and `screenshots:ipad` (13") capture six scripted scenes; check the
  required sizes in App Store Connect first (the table is at the top of
  `scripts/screenshots.sh`).
  - The files are numbered 01 to 06 and uploaded in file-name order; the
    first three are what search results show.
  - A scene is the same table every run: screenshot builds deal from a
    fixed seed, the computer players are deterministic, and the script
    always plays the first raised tile on the first train it fits. A
    change to the rules, the opponent or the hand's order changes every
    scene, so look at them again after one.
- The project starts at 0.1.0. `npm run version:major` makes it 1.0.0 for
  the launch; after that `npm run version:minor` commits and tags a release.
  `npm run build:submit` builds iOS and auto-submits it. Never run a build,
  submit, OTA update, `eas init`, or anything else that reaches EAS, the
  stores or users unless asked.
- **Set up** (2026-12-15):
  - the EAS project, `@joshuakg/mexican-train-mobile`
  - the App Store Connect app, "Mexican Train Offline Dominoes", Apple ID
    `6847671293` (`eas.json`, and `APP_ID` in three files under
    `scripts/asc/`)
  - the iOS AdMob app (`eas.json`) and its banner and interstitial units
    (`src/ads.js`), 2026-12-16
  - GitHub: `joshuakg/mexican-train-dominoes`
- **Not set up yet** (README, "One-time setup"), each marked ACTION REQUIRED
  where its value goes:
  - Android's AdMob app and units
  - the Analytics Reports request, which needs an Admin key once

  A production build of a platform refuses to start without its real AdMob
  app ID.
- **The privacy policy is a page on tic-tac-toe's site**
  (`app-privacy-policy-2e91e.web.app/mexican-train/`), edited and deployed
  from the tic-tac-toe repo (`privacy-policy/mexican-train/`). Never add
  Firebase hosting config here: a deploy replaces the whole site.

## Metrics

Same scripts as tic-tac-toe-mobile and minesweeper-mobile.

- `npm run metrics:pull` — daily sales (first downloads, redownloads, updates,
  by country, device and version) into `metrics/`. Sales rows cover every app
  in the vendor account; this app's rows are picked out by `APP_ID` in
  `scripts/asc/asc.mjs` (and the copies in `summary.mjs` and `ranks.mjs`).
  **Apple keeps daily reports for 365 days only** — run it every few months.
- `npm run metrics:summary [weeks]`, `npm run metrics:ranks`,
  `npm run metrics:analytics` — as in tic-tac-toe. Analytics Reports need a
  report request created with an Admin key once the app is live. The
  searches `ranks.mjs` watches are a first guess; replace them once the
  listing's keywords are chosen.
- `npm run metrics:admob` — earnings for the app's own ad units, found from
  the unit IDs in `src/ads.js` (none yet). The OAuth sign-in in `~/.admob/`
  is shared with the other apps; it is in Testing mode, so it lapses after 7
  days and the script opens Google's sign-in page — run it in the foreground
  and tell the user a tab is coming.
- **Credentials:** `ASC_ISSUER_ID`, `ASC_KEY_ID`, `ASC_KEY_PATH` and
  `ASC_VENDOR_NUMBER` are exported in `~/.zshrc`; the `.p8` is in
  `~/.appstoreconnect/private_keys/`. Not `EXPO_ASC_*` — those would switch
  `eas submit` to the key. The Bash tool's shell may not have them: run
  `zsh -ic 'npm run metrics:pull'`.
- **`metrics/` is business data — never commit it.**
- Analytics Reports' daily files each repeat the previous day's rows: keep
  each date once when summing.

## Code

- **Every user-facing string goes through `t()`** from `src/strings.js`, even
  with English the only table; `npx jest` fails on a missing key or
  placeholder, or a language missing from `locales/` or `LANGUAGES`.
  Info.plist text (the ATT prompt) lives in `locales/<code>.json` instead.
  A new language needs a table, a locales file and an entry in `LANGUAGES`
  in `app.config.js`.
- **Translations Claude writes are drafts.** Say so in the release doc, and
  keep a native-speaker review on its checklist.
- **Never use `styled.Pressable`.** Under styled-components 6 + RN 0.86 it
  renders nothing yet still takes touches, with no error anywhere. Use
  `styled.View` plus `TouchableOpacity` — see `Settings.js`.
- Absolutely positioned children of the SafeAreaView ignore its insets;
  anchor them inside a container, or offset them by `useSafeAreaInsets()`.
- **One screen, the table** (`AppShell.js`): the app opens on the game in
  progress, or deals one. No start screen and no navigation; Settings and
  the new-game sheet are Modals. The one banner sits below the table —
  never put a second one inside the screen. (`@react-navigation` is still
  in `package.json`, unused; taking it out is a native change.)
- **Two themes, one set of screens** (`src/theme.js`): Paper (light) and
  Night (dark), carried over from Minesweeper. Settings picks the Mode.
  - Every colour and font comes from the theme; nothing hard-codes one.
  - `app.config.js` repeats both backgrounds for the splash.
  - **Text sets `font-family: ${p => p.theme.fonts.<weight>}`, never a
    font-weight.** The fonts are custom, and Android ignores `fontWeight`
    for those.
  - `theme.table` is the game's look: the tiles, the pip colours and the
    one accent, which does all the marking (whose turn, an open train, the
    tile picked up, where it can go, a double to cover). Tiles are ivory in
    both themes. Every pip colour must pass 4.5:1 on a tile's face, the
    accent 4.5:1 on the background, and a tile must stand out 3:1 from the
    table, by its face or its line; `theme.test.js` checks.
- **The table is `GameScreen.js`**, built from `GameHeader`, `TrainRow`,
  `Hand`, `Domino`, `RoundSummary` and `NewGameSheet`, to Claude Design's
  canvas "Mexican Train: the table" (revised 2026-12-17).
  - **The number of opponents is chosen in the new-game sheet** and
    nowhere else; nothing changes until Deal.
  - **A round's result takes the hand's place**; it is not a sheet, so the
    trains stay in view.
  - **A move is two taps**: a tile in the hand, then the dashed space on a
    train. Two taps even when one train fits: there is no undo.
  - **Never dim a tile.** Unplayable tiles still have to be read; playable
    ones are raised instead.
  - Dominoes are plain memoised views styled inline, not styled-components:
    a table shows forty or more.
  - What a tile shows is the settings store's `tileFace`: `pips` (one
    colour, the default), `colours` (a colour for each number) or
    `numbers`.
- `ios/` and `android/` are generated and gitignored. Change `app.config.js`
  or `plugins/`, then `npx expo prebuild --clean`; never hand-edit them.
- **State is three osmosis stores** (`src/stores/`): settings, statistics
  and the game, wrapped round the app by `withStores`. The game store goes
  last, since it reads the statistics store.
  - **The person is player 0** (`YOU`); the other seats are the computer.
    `advance` plays one computer action, and `useOpponentTurns` calls it on
    a timer — not while a sheet is open, so nothing is played out of
    sight.
  - **Ads stay out of the store.** The screen calls
    `showInterstitialThen(dealNextRound)` between rounds.
  - **A store's functions are created once and read state through
    `useLiveState`'s `get()`**, never from the render. That keeps `onPress`
    props stable, and two calls in one event see each other's changes.
  - **Everything reading a store re-renders when any of it changes**
    (osmosis has no selectors), so keep fast-changing state out of the
    settings store, which the theme hangs off.
  - `@shipt/osmosis` declares React 16–18; `overrides` in `package.json`
    points it at this app's React.
- **Everything saved is validated** on the way back in (`stores/saved.js`),
  and every store starts from the result. A new persisted value, or a new
  allowed value for an old one, must be added there and to `SaveState`
  (`stores/index.js`), or it silently resets every launch.
  - Once a version has shipped, keep reading the shape it wrote.
  - **Two storage keys.** Settings, opponents and statistics are one object
    (`validSaved`). The game in play is a second (`validSavedGame`),
    because it is written on every move; a game that doesn't hold together
    exactly is dropped. A new field on the game object must be added there
    too.
- **The rules live in `src/mexicanTrain.js`**, pure functions over a plain,
  JSON-safe game object that return the same object for a move that isn't
  allowed. Its header describes the game as played and every field. The
  game store, when built, runs a move through them and keeps what comes
  back.
  - **Which rules** (first turn, doubles, scoring) are defaults among
    common variants, listed in `docs/releases/1.0.0.md`. Change one there
    and in the tests together.
  - **Randomness comes in from the caller** (`newGame`, `nextRound`), so
    tests and screenshot builds can seed it.
  - **`src/opponent.js` is the computer player**: `chooseAction` for
    whoever is on turn, `takeAction` to apply it. It reads the game through
    the rules' own functions, never around them.
- The settings sheet is deliberately short. Resist adding rows to it.
- Don't recreate another Mexican Train app's look, name or artwork. The game
  is traditional; its rules are free to use.

## Checking work

- `npx jest` — the rules (each one on a table laid out by hand, then whole
  games played by the computer for two, three and four players), the game
  store mounted as the app mounts it, save validation and statistics, the ad timing, the rating prompt, the string
  tables, the themes' contrast, and a smoke test that mounts both screens
  and the settings sheet and plays a round through the table by taps
  (`screens.test.js`, react-test-renderer).
- `npx expo export --platform ios --output-dir <tmp dir>` catches bundling
  errors cheaply; a simulator build is the real check. It needs about 3 GB
  free — a build that fills the disk fails with "No space left on device".
- Local builds use Google's test AdMob app ID, which shows Google's demo
  consent dialogs — not anything configured here. `EXPO_PUBLIC_HIDE_ADS=1`
  hides ads, skips the consent flow and turns saving off.
- `DEVICE_IN_USE` from agent-device means another project's session holds
  that simulator — tic-tac-toe's, Minesweeper's and `pip-mobile`'s sessions
  have held the iPhone 17 Pro and the iPad Pro 13" (M5). Don't close a
  session you didn't open; use a free simulator with the same resolution
  instead.
- In dev-client builds, Expo's floating Tools bubble sits top-right and is
  labelled "Settings" in the accessibility tree — automation looking for
  "Settings" can hit it instead of the app's gear.
