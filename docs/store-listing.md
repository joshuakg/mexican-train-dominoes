# Store listing

The copy that outlives any one release, kept here because these fields
otherwise live only in App Store Connect and Play Console. Each release's
What's New is in its own doc under [releases/](releases/), alongside that
release's checklist. **A first draft of every field was written on
2026-12-16**; the rules and the lessons from tic-tac-toe's and Minesweeper's
listings come first.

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

Done for the name (2026-12-15) and for the subtitle and keywords
(2026-12-16, below). What the niche scan gave (US, 2026-12-14; ROADMAP.md):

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

For the subtitle and keywords (US, 2026-12-16): Apple's suggestions under
"mexican train" and "dominoes" followed by every letter, and the top ten
for 22 phrases.

- **Under *mexican train*, only three kinds of suggestion:** other apps'
  names, the scorekeeping words (*score*, *counter*, *tally*, *tracker*),
  and *game* and *free*. Nothing for *offline*, *solo*, *computer* or
  *single player*.
- **Plain dominoes searches are out of reach.** *dominoes free*, *classic*,
  *single player*, *vs computer*, *solo*, *board game* and *for seniors*
  all have a top-ten median above 50k ratings and no Mexican Train app in
  them.
- **The Mexican Train phrases are where this app can rank:**

| Phrase | Median ratings, top 10 | Under 1k | Mexican Train apps in the top 10 |
|---|---|---|---|
| mexican train free | 1.5k | 4 | 10 |
| mexican train solo | 1.2k | 4 | 9 |
| mexican train computer | 1.5k | 3 | 9 |
| mexican train single player | 2.8k | 3 | 9 |
| domino train / dominos train | 2.2k | 3 | 9 |
| dominoes offline | 3.5k | 2 | 0 |
| dominoes no wifi | 3.5k | 1 | 0 |
| double 12 dominoes | 9.7k | 2 | 0 |
| chicken foot dominoes | 9.7k | 4 | 2 (first and second) |
| mexican train score | 2 | 7 | 9 (scorekeepers) |

- **The scorekeeper searches are nearly empty** (*mexican train score*: a
  median of 2 ratings) and this app isn't one. See the ROADMAP backlog.

Still to do: Apple Ads' popularity scores, and all of it again with real
search data after launch.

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

    Classic Solo Domino Game

24 characters, drafted 2026-12-16.
- **Solo:** says what the name can't, that it is played alone against the
  computer, and puts the app in *mexican train solo* (median 1.2k).
- **Domino:** the singular, for *domino train*; the name has the plural.
- **Game:** Apple suggests *mexican train game*.
- **Classic:** Apple suggests *mexican train dominoes classic*.
- **No "free":** Apple keeps price words out of names and subtitles. It
  leads the keywords.

**Category**

    Primary:   Games (Board, Casual)
    Secondary: Entertainment

Eight of the top ten for *mexican train dominoes* list Board. Six also list
Family, which is a games genre and not the Kids category, but this app
stays out of anything that reads as made for children (see above).

**Keywords** (100 characters, no spaces after commas, since they count)

    free,dominos,wifi,computer,single,player,games,double,twelve,tiles,board,trains,family,seniors,pips

99 characters, drafted 2026-12-16. No word repeats the name or subtitle.
- **free:** Apple's first suggestion is *mexican train dominoes free*.
- **dominos, trains, games:** the other spelling and the plurals, since
  matching on them isn't reliable.
- **wifi:** for *no wifi*.
- **computer, single, player:** for *mexican train computer* and *single
  player*.
- **double, twelve:** the set the game is played with.
- Then **tiles**, **board**, **family**, **seniors** and **pips**.
- **Left out on purpose:**
  - *score*, *counter*, *tracker*: people looking for a scorekeeper, which
    this isn't.
  - *chicken foot*: a different game this app doesn't play, though Mexican
    Train apps rank first and second for it.
  - *gold*, *club*, *journey*: other apps' names.
  - *kids*: see above.
  - *no ads*: not true.

- Never repeat a word from the name or subtitle. They are searched already,
  and repeating them wastes characters.
- Multi-word searches assemble across the three fields.

**Promotional text** (170 characters, shown above the description, and
changeable any time without a new version)

> Play Mexican Train against one to three computer players, any time, with
> no Wi-Fi needed. Clear double-twelve dominoes that show pips or numbers,
> your choice.

158 characters.

**Description** — drafted 2026-12-16

> Mexican Train, the classic domino game, against the computer. Play a full
> game any time you like, with no Wi-Fi and nobody to wait for.
>
> Build your own train from the starting double, play on the Mexican train,
> and jump on anyone's train that's open. Be the first to lay your last
> tile, and keep your score low: after thirteen rounds, the lowest total
> wins.
>
> • One, two or three computer opponents
> • A full double-twelve set, thirteen rounds from the double twelve down
>   to the double blank
> • Tiles you can play are raised, so you always know your options
> • Pips or numbers on the tiles: pick whichever is easier to read
> • A colour for every number
> • Your game is saved as you go; close the app and pick it up later
> • Scores after every round, lowest total first
> • Light and dark modes
> • Plays offline, with no Wi-Fi needed
> • On iPhone and iPad
> • No account or sign-up
>
> The rules, for anyone who plays a different way at home: fifteen tiles
> each, one tile a turn, and a double must be covered before anything else
> is played. If you can't play, you draw one tile; if that doesn't fit,
> your train opens to everyone until you next play on it.
>
> Free to play, supported by ads.

About 1,150 characters. Not yet checked against the top results'
descriptions, as Minesweeper's was.
- **The opening** says what it is and the one thing the name promises:
  alone, offline, no waiting.
- **The rules paragraph** is there because groups play this game
  differently (docs/releases/1.0.0.md), and a surprised player leaves a
  one-star review.
- **Not claimed:** VoiceOver (labels are in, but untested on a device),
  and anything about difficulty (there is one computer player, and it is
  simple).

- The first lines show above the "more" fold, so they carry the pitch.
- Every bullet a feature the app has. No superlatives, and no "no ads".

**App Review notes** — drafted 2026-12-16

> No account or login is required; the game is playable the moment it opens.
> The app opens on the table with a game dealt against three computer
> opponents. Each row is a train; yours is the bottom row. On your turn,
> tiles you can play are raised: tap one, then tap the dashed space at the
> end of a train to lay it. If nothing fits, a "Draw a tile" button
> appears, then "Pass". The computer players then take their turns on
> their own. When a round ends the scores appear below the trains; tap
> "Deal round 2" to go on. The arrow at the top right starts a new game
> against 1, 2 or 3 opponents. The gear at the top left opens Settings:
> Mode (Automatic, Light, Dark), Tiles (Pips, Colors, Numbers), vibration,
> reset statistics and the privacy policy.
> The app is free and ad-supported: a banner, and an occasional full-screen
> ad between rounds. The game works fully offline; only the ads need a
> connection. Declining the App Tracking Transparency prompt on first launch
> has no effect on gameplay.

Each sentence should prevent a rejection:
- **No login:** "No account or login is required." Reviewers reject
  automatically (Guideline 2.1) when they can't find demo credentials.
- **Where the controls are:** a pointer to every control.
- **The tracking prompt:** a line explaining it before the reviewer meets
  it.

**URLs**

| Field (App Store Connect) | URL |
|---|---|
| Privacy Policy URL (App Information) | https://app-privacy-policy-2e91e.web.app/mexican-train/ |
| Support URL (the version page; required) | https://app-privacy-policy-2e91e.web.app/mexican-train/ |
| Marketing URL (the version page) | https://app-privacy-policy-2e91e.web.app/mexican-train/ |

All three are the same page: this app's privacy policy on the Firebase
site deployed from the tic-tac-toe repo (README, "Privacy policy").
The page was added and deployed on 2026-12-16.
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
