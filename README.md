# Mexican Train

Mexican Train Dominoes for iOS, free and supported by ads. Set up on
2026-12-14 from [minesweeper-mobile](../minesweeper-mobile), itself set up
from [tic-tac-toe-mobile](../tic-tac-toe-mobile), the same developer's live
app. This app has the same stack, the same ads and privacy wiring, the same
release process and the same scripts, carried over so that none of what
those apps learned has to be learned again. Why this game is in
[ROADMAP.md](ROADMAP.md). The launch plan is in
[docs/releases/1.0.0.md](docs/releases/1.0.0.md).

| | |
|---|---|
| Expo SDK | 57 |
| React Native | 0.86 |
| React | 19.2 |
| Bundle ID / package | `com.jkg.mexicantrain` |
| Status | in development: the rules are written, the screens are not. App Store first (Google Play later, if it earns it) |

## Setup

```
npm install
```

Ads are a native module, so **Expo Go will not run this app**. You need a
development build. Everything below assumes a Mac with Xcode installed.

```
npx expo run:ios          # build, install to the simulator, and start Metro
npm test                  # unit tests
npx expo-doctor           # dependency and config health check
```

The `ios/` and `android/` directories are generated from `app.config.js` and
are not committed. `npx expo prebuild --clean` regenerates them. Never
hand-edit them, since the next prebuild discards the changes. Anything you
would have edited in Xcode belongs in `app.config.js` instead.

## One-time setup

Steps 1 to 3 are done for iOS (2026-12-16). Each placeholder left in the code is
marked with an "ACTION REQUIRED" block, and the 1.0.0 checklist tracks them.

1. **EAS project — done.** `@joshuakg/mexican-train-mobile`; its ID is
   `EAS_PROJECT_ID` in `app.config.js`.
2. **AdMob — done for iOS.** The app, a banner unit and an interstitial
   unit exist. Android's come with the Android launch.
   - The **app** ID (`~`) goes in `eas.json` → `build.production.env`. A
     production EAS build of a platform stops until its ID replaces the
     placeholder, because a build with test IDs ships fine and never earns.
   - The **ad unit** IDs (`/`) go in `src/ads.js`. A missing unit falls back
     to Google's test unit: it shows ads labelled "Test mode" and earns
     nothing.
3. **App Store Connect — done.** "Mexican Train Offline Dominoes", bundle
   ID `com.jkg.mexicantrain`, Apple ID `6847671293`: in `eas.json`
   (`ascAppId`) and `APP_ID` in `scripts/asc/asc.mjs`, `summary.mjs` and
   `ranks.mjs`.
   - `appleTeamId` in `eas.json` is tic-tac-toe's team, `6XD32CG7EK`.
   - The first `eas build` creates the distribution certificate and
     provisioning profile. Let EAS manage them.
4. **Play Console — later.** 1.0.0 is iOS only. Play makes new apps on this
   developer account run a closed test (12 testers, 14 days) before
   production, which is only worth it if the App Store numbers are good
   (ROADMAP.md). minesweeper-mobile's README has the steps.
5. **Privacy policy — done.** On tic-tac-toe's site — see [Privacy policy](#privacy-policy).

## Ads and privacy

`src/ads.js` owns all of it. On launch it runs, in order:

1. **Google UMP consent.** Required to serve ads to EEA/UK users at all.
2. **App Tracking Transparency.** Required before the IDFA can be touched.
   Shipping ads without it is an automatic App Store rejection. Our own
   explainer (`TrackingPrompt.js`) comes first, in the app's palette.
3. **Ad SDK start.** It initialises, then preloads an interstitial.

Two formats run:

- **Anchored adaptive banner**, pinned below both screens (one banner for
  the whole app, so changing screens never reloads it). It reserves its own
  row, so it can't overlap the controls. If it fails to load it collapses
  rather than leaving a gap.
- **Interstitial**, the main earner. `showInterstitialThen` shows one once
  both are true:
  - the rating prompt has been asked on this release, so the ask always
    comes first;
  - 4 minutes have passed since the last full-screen ad, or since the app
    opened (`MIN_MS_BETWEEN_FULL_SCREEN`).

  Nothing calls it yet. It belongs between rounds; where exactly, and
  whether Minesweeper's four minutes still fits, is a 1.0.0 decision.
  `src/tests/ads.test.js` checks the timing against a fake ad SDK.

There is no rewarded ad: the game has no obvious moment for one yet
(ROADMAP.md, backlog).

Android has no ATT prompt: `prepareConsent` returns false off iOS, so
`TrackingPrompt` never renders there. Google's UMP consent still runs on both
platforms. That is correct, not an omission.

**Local builds use Google's test AdMob app ID**, and Google's test account has
demo consent messages attached to it. A blue "Our app wants to stay free for
you" dialog on a simulator is Google's demo content. It is not configured
here and will not appear in a production build. `EXPO_PUBLIC_HIDE_ADS=1`
hides ads, skips the consent flow and turns saving off, for screenshot
runs.

As with tic-tac-toe, nothing needs configuring under AdMob → Privacy &
messaging for launch: `TrackingPrompt` replaces Google's IDFA explainer, and
with no European regulations message, EEA/UK users get non-personalised ads.

## Layout

```
App.js                     fonts, saved settings and theme behind the splash; consent + ad init
index.js                   entry point
app.config.js              all native config: bundle id, icons, plugins, ad IDs
eas.json                   EAS build/submit profiles
docs/                      store listing copy, one doc per release
locales/                   per-language Info.plist text (the ATT prompt)
plugins/                   config plugins (Kotlin metadata, Play portrait)
src/
  mexicanTrain.js          the rules, as pure functions over a game object
  opponent.js              the computer player: what to do on a turn
  ads.js                   AdMob, consent, the interstitial
  haptics.js               tap and end-of-game feedback, all best-effort
  review.js                once-per-release in-app rating request
  storage.js               AsyncStorage wrapper: settings and stats, the game in play, review state
  theme.js                 the two themes: Paper (light) and Night (dark)
  strings.js               every UI string, and t()
  stores/                  app state, in @shipt/osmosis stores
    index.js               withStores (wraps the app), and saving on change
    game.store.js          the game in play: the person's moves, the computer's, round and game end
    useOpponentTurns.js    plays the computer's turns on a timer while the game screen is up
    settings.store.js      mode, vibration
    stats.store.js         games played and won
    saved.js               what is saved, validated on load; the statistics sums
    useLiveState.js        store state that is never read stale
  components/
    AppShell.js            the table with the banner below it; the app's one screen
    GameScreen.js          the table: header, a row per train, the status line, the hand
    GameHeader.js          settings, the round and its engine, new game
    TrainRow.js            one train: whose it is, its last tiles, where the next goes
    Hand.js                the person's tiles along the bottom
    Domino.js              one tile: pips, coloured pips or numbers
    RoundSummary.js        a round's result, where the hand was
    NewGameSheet.js        how many opponents, then Deal
    Settings.js            gear sheet: mode, tiles, vibration, reset, privacy
    TrackingPrompt.js      the explainer before Apple's tracking alert
    Icons.js               SVG icons (react-native-svg)
    Ads/Banner.js          the banner slot
  tests/                   jest
scripts/                   icon, metrics, App Store Connect
```

The app opens straight on the table: the game in progress, or a new one.

## Releases and store listing

Each version has a doc in [docs/releases/](docs/releases/), which
[ROADMAP.md](ROADMAP.md) indexes. Each doc covers:
- what the version changed and why
- implementation notes worth keeping
- its What's New
- its release checklist

The store copy that outlives any one release is in
[docs/store-listing.md](docs/store-listing.md):
- name, subtitle and keywords
- description and App Review notes
- the Google Play listing

## Privacy policy

A page on the Firebase Hosting site that serves tic-tac-toe's and
Minesweeper's policies: <https://app-privacy-policy-2e91e.web.app/mexican-train/>
(live since 2026-12-16). **Its source is in the tic-tac-toe repo**, at
`privacy-policy/mexican-train/index.html` beside Minesweeper's, and is
published from there (`npx firebase-tools deploy --only hosting`, as that
repo's README describes). This repo deliberately has no Firebase config: a
deploy replaces the whole site, so deploying from two repos would have each
wipe the other's pages.

The same URL is in the App Store listing and in `PRIVACY_POLICY_URL` in
`src/components/Settings.js`.

The same site serves `app-ads.txt` at its root, which AdMob requires for app
verification. AdMob crawls whatever domain the store listing's
developer-website link points at, and looks for the file at that domain's
root. So the **Marketing URL** in App Store Connect only has to be on this
domain. The one line in that file covers every app under the publisher
account, this one included.

## Building and releasing

Builds run on EAS, kicked off by hand, once the one-time setup above is
done. There is no CI. 1.0.0 is iOS only:
`build:submit` builds and submits iOS alone until the Android launch, and the
Android scripts below wait for it.

| Script | What it does |
|---|---|
| `npm run build:dev` | dev client for the simulator |
| `npm run build:dev:device` | dev client for a physical device |
| `npm run build:preview` | internal distribution build |
| `npm run build:prod` | App Store build, real AdMob app ID |
| `npm run release:asc -- 1.0.0` | dry run: what the docs and `screenshots/` would change in that version's App Store Connect listing; add `--apply` to create the version and fill it in (needs `ASC_RELEASE_KEY_ID`, an App Manager key) |
| `npm run build:submit` | production iOS build, auto-submitted to App Store Connect (`--platform all` once Android launches) |
| `npm run submit` | upload the latest existing build |
| `npm run update:preview` | publish an OTA update to the preview branch |
| `npm run update:prod` | publish an OTA update to production |

**Uploading is not releasing.**
- **iOS:** `submit` puts the binary in App Store Connect and TestFlight.
  Going live still needs a manual *Submit for Review* there.
- **Android (later):** `eas.json` sends it to Play's **internal** track as a
  **draft**, so nothing reaches the public until it is promoted in Play
  Console.

**Build numbers are remote** (`appVersionSource: "remote"` with
`autoIncrement: true`), so EAS owns them and bumps one per production build.
The version comes from `package.json` and nowhere else.

### Versioning and OTA updates

`runtimeVersion` is pinned to `MAJOR.MINOR.0`. A binary only accepts OTA
updates built against its own runtime version, so the patch digit is free to
change without a new build:

| Version | runtimeVersion | Ships as |
|---|---|---|
| 1.0.0 | 1.0.0 | binary |
| 1.0.1 | 1.0.0 | **OTA** to the 1.0.0 binary |
| 1.1.0 | 1.1.0 | **binary**, a new store build |

So **patch bumps ship over the air, and minor and major bumps need a store
build.** The rule that makes this safe: **a patch release must never change
native code.** These all need a minor bump and a fresh build:
- adding an Expo module
- bumping the AdMob SDK
- editing anything in `app.config.js` that feeds the native project

Ignore that and devices on the old binary pull JavaScript they cannot run.
Only a minor shows up as an update on the store, which is what tic-tac-toe's
small-release cadence was built on. The project starts at 0.1.0;
`npm run version:major` makes it 1.0.0 for the launch build.

```
npm run version:patch && npm run update:prod      # a patch, over the air
npm run version:minor && npm run build:submit     # a store release
```

### Android

```
npm run build:android          # production AAB on EAS
npm run build:android:submit   # build and push to Play
npm run android:local          # local AAB, debug-signed (Gradle debugging)
```

`scripts/build-android-local.sh` uses Android Studio's bundled JDK, since
this machine's `JAVA_HOME` points at a JDK that no longer exists.

### Screenshots and store graphics

```
./scripts/icon.py                     # assets/icon.png, adaptive-icon.png
```

```
npm run screenshots:iphone            # screenshots/iPhone-17-Pro-Max/
npm run screenshots:ipad              # screenshots/iPad-Pro-13-inch-M5/
```

`scripts/screenshots.sh` builds a Release with ads hidden, pins a clean
status bar, drives the app with `agent-device` through six scenes and strips
the alpha channel the stores reject. The scenes are numbered 01 to 06, the
order `npm run release:asc` uploads them in: the table in Paper, in Night
and with numbers, a round's result, the new-game sheet and Settings.
`screenshots/` is gitignored. Play's feature graphic and the Android
script are in minesweeper-mobile, for the Android launch.
