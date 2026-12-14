# Roadmap

Mexican Train Dominoes is the third app toward $1k a month in ad revenue,
set up on 2026-12-14 from minesweeper-mobile while that app's 1.0.0 was in
App Store review. It makes the same bet as Minesweeper — revenue per player,
not download count — on a different audience: older North American players
of a long game.

## Why this game (December 2026)

Where the earlier apps stood when this one was chosen (AdMob, the 30 days to
2026-12-14):

- **Tic-tac-toe: $9.79.** Short sessions, and half its downloads from
  India, where an ad pays 1/15 to 1/30 of a US one. US interstitials paid
  $28.58 per 1,000, US banners $6.33.
- **The unit converter: $0.37**, from 253 banner impressions. A utility
  opened for seconds has nowhere to show an ad, however little competition
  it has.
- **Minesweeper: not live yet.** Its ROADMAP has the arithmetic this one
  borrows: a US player at ten minutes a day earns roughly $0.10 a day, so
  about 300 such daily players make $1k a month.

So the search was for a long-session game with a US-heavy audience, in a
search where a new app can still be found.

### The scan (US App Store, 2026-12-14)

219 search terms — logic puzzles, word games, solitaire variants, card,
board and dice games, party games, sound and timer apps, scorekeepers,
calculators and tools — each measured by the top ten results from Apple's
public search API, as Minesweeper's ROADMAP did. Two checks were added:

- **Demand:** the ratings of the biggest app in the top ten, and whether
  Apple autocompletes the term with words like "free" or "offline".
- **Newcomer traction:** whether an app released since 2024 by a small
  developer has 200 or more ratings.

What it showed:

- **Empty searches are empty for a reason.** For futoshiki, slitherlink,
  masyu, bunco, sheepshead and dots and boxes, apps released in 2026 sit in
  the top ten with 0–3 ratings months later. Ranking there brings almost no
  downloads.
- **The emptiest ones are being flooded anyway.** Bunco, pitch, sheepshead
  and hand and foot each had five or more 2026 entrants, all near zero.
- **Utilities fail on our own numbers** (the converter, above), and sound
  apps run with the screen off.
- **Small developers are gaining in classic card and table games.** One
  individual developer's six offline card games, all released since 2024:
  canasta 2,795 ratings, hearts 2,398, pinochle 1,326, bridge 1,052, spades
  solitaire 612, gin rummy 483.

The shortlist:

| Candidate | Median ratings, top 10 | Biggest app | Under 1k | Small-developer traction | Build |
|---|---|---|---|---|---|
| **Mexican Train Dominoes** | 1.8k | 22k | 4 | a 2023 solo app: 1,454 | medium |
| Pinochle | 1.6k | 27k | 4 | 2025 app: 1,326; 2024 app: 497 | large: bidding, melds, rule variants |
| Farkle | 2.7k | 54k | 3 | 2023 solo app: 1,513; 2021: 4,660 | small |
| Killer sudoku | 1.9k | 219k | 3 | none found | medium; reuses Minesweeper |
| Canasta / Hand and Foot | 7.8k / 75 | 25k | 1 / 6 | 2024 app: 2,795 | large; five new 2026 rivals |
| Euchre | 9.8k | 140k | 1 | 2024 solo app: 895 | medium; crowded at the top |
| *Minesweeper, for comparison* | *6.3k* | *66k* | *3* | *2024 app: 4,143* | |

### Why Mexican Train

- **Weak incumbents with proven demand.** The top two results had 19k and
  22k ratings, and the first hadn't been updated since September 2024.
  Positions 3, 6 and 9 had 3, 26 and 30 ratings.
- **The audience the bet needs.** A North American game played mostly by
  older adults. A full game is 13 rounds, so sessions are long, with a
  natural ad break between rounds.
- **A simple computer opponent.** Playing the heaviest legal tile is already
  a fair player; there is no bidding to model.
- **People search for it directly.** Apple autocompletes *mexican train
  dominoes free*, *classic*, *counter* and *score*.
- **It spreads the risk.** Killer sudoku would be a second logic puzzle for
  Minesweeper's kind of player; if Minesweeper disappoints, it probably
  would too. This reaches different people.

### What the scan can't say

- **No real search volumes.** Ratings stand in for demand. Apple Ads shows a
  popularity score for a keyword while setting up a campaign, without
  spending anything; look up *mexican train dominoes* before the listing is
  written.
- **The search API approximates App Store search**, so positions are
  indicative.
- **The method is untested until Minesweeper is live.** Its first month
  shows whether a weak top ten turns into downloads.
- **Nobody publishes what a small card or domino app earns.** The only
  figures found were AdMob's own promotional case studies.

**English (U.S.) only at launch**, for Minesweeper's reasons, and more so
here: the game is little known outside North America.

**The test, once live:** does a US install earn several times what a
tic-tac-toe install does in its first month, and how does it compare with a
Minesweeper install?

## Releases

Each release has its own doc in [docs/releases/](docs/releases/): the plan,
implementation notes worth keeping, What's New in every language the listing
has, and the release checklist. A new one starts from
[the template](docs/releases/_template.md). Copy that outlives a release —
name, keywords, description, review notes — is in
[docs/store-listing.md](docs/store-listing.md).

| Version | Theme | Status |
|---|---|---|
| [1.0.0](docs/releases/1.0.0.md) | launch: the game against computer opponents | in progress |

## Backlog (unscheduled)

- **A rewarded ad.** The best-paying format, and the game has no obvious
  place for one yet. Candidates to weigh once it plays: undo the last move,
  or see which tiles are still to come. minesweeper-mobile's `src/ads.js`
  has the wiring.
- **A shorter game.** Thirteen rounds is a long sitting. A quick game (fewer
  rounds, or a double-nine set) could suit a phone better; see what players
  ask for.
- **"Remove ads" purchase**, as in Minesweeper's backlog.
- **Scorekeeper mode.** Apple suggests *mexican train dominoes counter* and
  *score*: people playing with real tiles want the scoring done. Low ad
  value on its own, but it could bring them to the game.
- **Google Play** — only if the App Store numbers are good. New apps on this
  Play developer account must pass a closed test (12 testers, 14 days).
  Minesweeper's Android screenshot script and feature graphic are the place
  to start.
- **Cross-promotion** — AdMob house ads between this app, Minesweeper and
  tic-tac-toe, free.

## Considered and set aside

- **Pinochle** (December 2026) — the same audience and clearer newcomer
  traction, but two or three times the build, and its players split across
  single-deck, double-deck and cutthroat rules. The next candidate if this
  works.
- **Farkle** — the cheapest build on the shortlist, but no weak entries in
  its top ten, and short games.
- **Killer sudoku** — Minesweeper's planned successor. Still a cheap repeat
  if Minesweeper's first month is strong; it belongs in that repo's roadmap.
- **Obscure logic puzzles and utilities** — see the scan.
