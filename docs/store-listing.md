# Store listing

The copy that outlives any one release, kept here because these fields
otherwise live only in App Store Connect and Play Console. Each release's
What's New is in its own doc under [releases/](releases/), alongside that
release's checklist. **Nothing is written yet.** The fields, the rules and
the lessons from tic-tac-toe's and Minesweeper's listings come first, so the
first draft starts from them.

`npm run release:asc` reads this file, so keep its layout: indented fields,
blockquoted text, the URLs table.

## Before writing any of it

- **Search is about 99% of how people find these apps** (tic-tac-toe's App
  Store Analytics), and most downloads come straight from the search result,
  without opening the product page. The icon, name, subtitle, rating and
  first screenshots do the converting; the description mostly doesn't.
- **Listing changes moved tic-tac-toe's downloads; feature releases didn't.**
  Revisit the keywords with real data after launch.
- **Keyword research before choosing.** Apple's public search API
  (`itunes.apple.com/search?term=…&country=us&entity=software`) shows who
  ranks and how many ratings they have. Apple's autocomplete shows what
  people type. Apple Ads shows a popularity score for keywords while
  setting up a campaign, without spending anything.
- **Never claim the app collects no data.** The privacy labels declare data
  types through AdMob (below).
- **No `kids` keyword and no child-directed category.** Apple then treats
  the app as child-directed, which brings stricter ad rules, and this app
  serves personalised ads behind the tracking prompt.
- **Say "free, supported by ads" plainly.**

## Keyword research

Not done. What the niche scan already gives (US, 2026-12-14; ROADMAP.md):

- **The top ten for *mexican train dominoes*:** median 1.8k ratings; the top
  two at 19k and 22k; four under 1k; the first not updated since September
  2024.
- **Apple's suggestions under it:** *free*, *counter*, *score*, *gold*,
  *classic*, *2*, *journey*. *Gold*, *2* and *journey* are other apps'
  names. *Counter* and *score* are people keeping score of a real game.

Still to do, as Minesweeper's listing did: autocomplete for "mexican train",
"train dominoes", "dominoes" and each followed by every letter; the top ten
for each phrase that recurs; how many of those apps have the phrase in their
name; and Apple Ads' popularity scores.

## App Store — English (U.S.) (primary)

**Name** (30 characters, the most heavily weighted search field). It must be
unique on the store. Check candidates against the search API, then App Store
Connect, which has the final word.

    TBD

Not the same as `expo.name` in `app.config.js` ("Mexican Train"), which is
the home-screen name under the icon.

**Subtitle** (30 characters, also searched)

    TBD

**Category**

    Primary:   Games (Board, Casual)
    Secondary: Entertainment

A first guess; check what the top results use.

**Keywords** (100 characters, no spaces after commas, since they count)

    TBD

- Never repeat a word from the name or subtitle. They are searched already,
  and repeating them wastes characters.
- Multi-word searches assemble across the three fields.

**Promotional text** (170 characters, shown above the description, and
changeable any time without a new version)

> TBD

**Description**

> TBD

- The first lines show above the "more" fold, so they carry the pitch.
- Every bullet a feature the app has. No superlatives, and no "no ads".

**App Review notes**

> TBD

Each sentence should prevent a rejection:
- **No login:** "No account or login is required." Reviewers reject
  automatically (Guideline 2.1) when they can't find demo credentials.
- **Where the controls are:** a pointer to every control.
- **The tracking prompt:** a line explaining it before the reviewer meets
  it.

**URLs**

| Field (App Store Connect) | URL |
|---|---|
| Privacy Policy URL (App Information) | TBD |
| Support URL (the version page; required) | TBD |
| Marketing URL (the version page) | TBD |

All three will be the same page: this app's privacy policy on the Firebase
site deployed from the tic-tac-toe repo (README, "Privacy policy"), expected
at `https://app-privacy-policy-2e91e.web.app/mexican-train/`. It doesn't
exist yet.
- **Support URL:** Apple requires it to lead to a way to get in touch, and
  the page must end with a contact email.
- **Marketing URL:** it is the developer website AdMob checks for
  `app-ads.txt`, which that site already serves at its root for every app on
  the publisher account.

## Google Play

Not for 1.0.0, which is App Store only (ROADMAP.md).

## App Privacy labels

Filled in by hand in App Store Connect. Take them from Minesweeper's
(`../minesweeper-mobile/docs/store-listing.md`, "App Privacy labels"): the
two apps collect the same things, all through AdMob. Check that still holds
before copying.
