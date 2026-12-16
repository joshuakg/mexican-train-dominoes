import { getLocales } from "expo-localization";

// Every user-facing string in the app, per language. The one exception is the
// ATT prompt, which is Info.plist text and lives in locales/*.json instead
// (see app.config.js).
//
// English only at launch, but nothing is ever written into a component
// directly: adding a language later is then a table here, a
// locales/<code>.json for the ATT text, and the code in LANGUAGES in
// app.config.js — no hunting through screens. The tests check every table has
// every key with the same placeholders, and a locales file to match.
//
// The point of localizing is the store listing more than the app — each App
// Store locale gets its own keyword field — but a translated listing that
// opens into an English app reads as a bait-and-switch, so the two ship
// together. ROADMAP.md has the order (by what each market's ads pay).
//
// Placeholders are {name}, filled by t().

const en = {
  // The name each store listing leads with — not a translation.
  appTitle: "Mexican Train",
  settings: "Settings",
  newGame: "New game",
  back: "Back",

  // The start screen.
  play: "Play",
  record: "Won {won} of {played}",
  notPlayed: "Not played yet",
  // A game in progress, to pick back up.
  resume: "Continue",
  resumeRound: "Round {round} of {rounds}",
  // How many computer players the next new game has.
  opponents: "Opponents",
  opponentsOne: "1 opponent",
  opponentsMany: "{count} opponents",

  // The players. The computer's names are just names.
  you: "You",
  opponent1: "Maya",
  opponent2: "Leo",
  opponent3: "Ruth",

  // The table: the header, then a train's row.
  roundOf: "Round {round} of {rounds}",
  newGameConfirmTitle: "Start a new game?",
  newGameConfirmBody: "This game will be lost.",
  mexican: "Mexican",
  anyoneCanPlay: "Anyone can play",
  tilesAndTotal: "{tiles} tiles · {total}",
  tileAndTotal: "1 tile · {total}",
  // A train anyone may play on, because its owner passed.
  open: "Open",
  // An empty train: the number its first tile has to match.
  startsOn: "Starts on {n}",
  // The dashed space at a train's end, and what a screen reader calls it.
  playHere: "Play",
  playOnYours: "Play on your train",
  playOnMexican: "Play on the Mexican train",
  playOnOf: "Play on {name}'s train",
  // A train's row, for a screen reader.
  trainYours: "Your train",
  trainMexican: "The Mexican train",
  trainOf: "{name}'s train",

  // A domino, for a screen reader: in the hand, the higher number first.
  tileLabel: "{a} and {b}",
  tilePlayable: "{a} and {b}, can be played",
  tileSelected: "{a} and {b}, selected",

  // The line that says what to do.
  yourTurn: "Your turn: tap a raised tile",
  pickTrain: "Tap a train to play the {a} | {b}",
  playing: "{name} is playing…",
  coverYours: "Cover the double {n} on your train",
  coverMexican: "Cover the double {n} on the Mexican train",
  coverOf: "Cover the double {n} on {name}'s train",
  nothingFits: "Nothing fits",
  stillNothing: "Still nothing fits",
  drawTile: "Draw a tile",
  pass: "Pass",

  // The hand.
  handLabel: "Your hand · {tiles} tiles · {points} points",
  handLabelOne: "Your hand · 1 tile · {points} points",
  leftToDraw: "{count} left to draw",

  // A round's end, and the game's.
  youWentOut: "You went out",
  wentOut: "{name} went out",
  roundBlocked: "Nobody can move",
  roundSub: "Round {round} of {rounds} · lowest total wins",
  finalSub: "Final scores · lowest total wins",
  player: "Player",
  thisRound: "This round",
  total: "Total",
  dealRound: "Deal round {round}",
  youWon: "You won",
  nameWon: "{name} won",
  tied: "A tie",
  done: "Done",

  // What a domino shows.
  tiles: "Tiles",
  pips: "Pips",
  numbers: "Numbers",

  // The theme's Mode.
  mode: "Mode",
  // The "system" Mode: light or dark, following the device.
  system: "Automatic",
  light: "Light",
  dark: "Dark",
  vibration: "Vibration",
  on: "On",
  off: "Off",
  resetStats: "Reset statistics",
  resetConfirmTitle: "Reset statistics?",
  resetConfirmBody: "This clears your win counts for good.",
  cancel: "Cancel",
  reset: "Reset",
  privacyChoices: "Privacy choices",
  privacyPolicy: "Privacy policy",
  closeSettings: "Close settings",

  trackingHeading: "Ads keep this free",
  trackingWhy:
    "Mexican Train has no purchases and no subscription — ads are what pay for it.",
  trackingChoice:
    "The next screen asks whether to allow tracking. Allowing it means more relevant ads. Declining changes nothing about the game.",
  continue: "Continue"
};

export const TABLES = { en };

// The first of the device's preferred languages that has a table, else
// English — so someone with [Italian, Spanish] would get Spanish, as iOS
// itself would choose. Read once at launch: iOS relaunches an app when its
// language changes, and an Android locale switch mid-session is rare enough
// to wait for the next cold start.
const pickLanguage = () => {
  try {
    for (const { languageCode } of getLocales()) {
      if (languageCode && TABLES[languageCode]) return languageCode;
    }
  } catch {
    // No locale information — English.
  }
  return "en";
};

export const language = pickLanguage();
const table = TABLES[language];

/** The string for `key` in the device's language, with {placeholders} filled. */
export const t = (key, params) => {
  const s = table[key] ?? en[key] ?? key;
  if (!params) return s;
  return s.replace(/\{(\w+)\}/g, (match, name) =>
    name in params ? String(params[name]) : match
  );
};
