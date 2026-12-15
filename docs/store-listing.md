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

Done for the name (below, 2026-12-15); not yet for the subtitle and
keywords. What the niche scan gave (US, 2026-12-14; ROADMAP.md):

- **The top ten for *mexican train dominoes*:** median 1.8k ratings; the top
  two at 19k and 22k; four under 1k; the first not updated since September
  2024.
- **Apple's suggestions under it:** *free*, *counter*, *score*, *gold*,
  *classic*, *2*, *journey*. *Gold*, *2* and *journey* are other apps'
  names. *Counter* and *score* are people keeping score of a real game.

For the name (US, 2026-12-15), Apple's suggestions and the top ten for each
phrase:

- **Under *mexican train*:** *dominoes free*, *score tracker*, *dominoes*,
  *counter*, *dominoes score*, *score*, *dominoes counter*, then other
  apps' names. Nothing under *mexican train o* or *n*: no *offline* or
  *no wifi* suggestion. *Dominoes offline* is suggested on its own.

| Phrase | Median ratings, top 10 | Under 1k | Every word in the app's name |
|---|---|---|---|
| mexican train | 1.5k | 4 | 9 |
| mexican train dominoes | 1.5k | 4 | 7 |
| mexican train dominoes free | 2.8k | 2 | 0 |
| mexican train dominoes offline | 2.8k | 2 | 0 |
| mexican train classic | 2.2k | 4 | 1 |
| mexican train no wifi | 1.2k | 4 | 0 |
| train dominoes | 2.8k | 2 | 6 |
| mexican dominoes | 3.5k | 1 | 5 |

- **Taken:** Mexican Train Dominoes, …Gold, …Classic, …2, …Game, …Club,
  …Journey, Mexican Train, Mexican Train: Dominoes, Mexican Train -
  Dominoes, Original Mexican Train.
- ***Free* is the one modifier people add**, and nobody has it in a name:
  Apple's guidelines keep price words out of app names. It goes in the
  keywords.
- **Half the suggestions are for scorekeeping** (*score*, *counter*,
  *tracker*): people with real tiles. See the ROADMAP backlog.

Still to do: autocomplete for "mexican train" followed by every letter and
for "dominoes"; the top ten for each phrase that recurs; and Apple Ads'
popularity scores.

## App Store — English (U.S.) (primary)

**Name** (30 characters, the most heavily weighted search field). It must be
unique on the store. Check candidates against the search API, then App Store
Connect, which has the final word.

    Mexican Train Offline Dominoes

30 characters, the limit. Accepted by App Store Connect 2026-12-15. The
first choice, "Mexican Train Dominoes Offline", was refused as in use (by an
app that doesn't show in the US top ten, or one not yet released). It can
be changed with any later version. "Original Mexican Train Dominoes" is 31
characters, and an "Original Mexican Train" already exists.
- **Mexican Train, Dominoes:** the words people type.
- **Offline:** true (the game is against the computer; only ads need a
  connection), and in none of the top ten names for *mexican train
  dominoes offline*. Weaker evidence than Minesweeper had: Apple doesn't
  suggest it under *mexican train*.
- **Word order:** "Offline" sits between "Train" and "Dominoes". The
  2026-12-14 scan had "Mexican Train: Big Dominoes" at 11 for *mexican
  train dominoes* with no ratings, so a word between doesn't sink it.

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
