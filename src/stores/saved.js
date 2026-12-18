import { MAX_PIP, MAX_PLAYERS, MIN_PLAYERS, ROUNDS, fullSet, handPips } from "../mexicanTrain";

// What the app keeps between launches, and the checks it goes through on
// the way back in. Pure functions, so the tests can cover them without
// mounting anything; the stores (settings, stats, game) hold the state.
//
// The settings and statistics are one object under one key (storage.js):
//   { appearance, haptics, tileFace, opponents, stats }
// Once a version has shipped, keep reading the shape it wrote.
//
// The game in progress is a second object under its own key, because it is
// written on every move: { game }.

// How many computer players a new game has unless the person chooses
// otherwise. Three: with fewer, rounds drag and more of them end blocked
// (docs/releases/1.0.0.md).
export const DEFAULT_OPPONENTS = 3;

/** What a domino can show. The first is the default. */
export const TILE_FACES = ["pips", "colours", "numbers"];

// Games finished and games won. What else is worth keeping (lowest score,
// rounds won) depends on the rules 1.0.0 settles on.
export const freshStats = () => ({ played: 0, won: 0 });

// Saved statistics, kept only when every number makes sense; anything else
// in storage starts again from zero.
const validStats = s => {
  if (!s || typeof s !== "object") return freshStats();
  const counts = [s.played, s.won];
  if (!counts.every(n => Number.isInteger(n) && n >= 0) || s.won > s.played) return freshStats();
  return { played: s.played, won: s.won };
};

/**
 * The saved object with every field checked: a value that fails its check
 * is replaced by its default. Each store starts from this, so a field that
 * is saved (stores/index.js) but not accepted here silently resets on every
 * launch. Add both together.
 */
export const validSaved = saved => {
  const s = saved && typeof saved === "object" ? saved : {};
  return {
    // The theme's Mode: "system" (shown as Automatic) follows the device.
    appearance: ["system", "light", "dark"].includes(s.appearance) ? s.appearance : "system",
    haptics: typeof s.haptics === "boolean" ? s.haptics : true,
    // What a domino shows: pips, pips in a colour for each number, or
    // numbers for anyone who finds twelve small dots hard to read.
    tileFace: TILE_FACES.includes(s.tileFace) ? s.tileFace : "pips",
    // The number of opponents last played against: a new game offers it.
    opponents:
      Number.isInteger(s.opponents) &&
      s.opponents >= MIN_PLAYERS - 1 &&
      s.opponents <= MAX_PLAYERS - 1
        ? s.opponents
        : DEFAULT_OPPONENTS,
    stats: validStats(s.stats)
  };
};

/** A game just finished: count it. */
export const recordResult = (stats, won) => ({
  played: stats.played + 1,
  won: stats.won + (won ? 1 : 0)
});

const isCount = n => Number.isInteger(n) && n >= 0;
const isPip = n => Number.isInteger(n) && n >= 0 && n <= MAX_PIP;
const isTile = t => Array.isArray(t) && t.length === 2 && isPip(t[0]) && isPip(t[1]);
const isSeat = (n, players) => Number.isInteger(n) && n >= 0 && n < players;
const tileKey = t => (t[0] <= t[1] ? `${t[0]}-${t[1]}` : `${t[1]}-${t[0]}`);
const EVERY_TILE = fullSet().map(tileKey).sort().join();

/**
 * The saved game if everything about it holds together, else null: a game
 * in play or between rounds, with every tile of the set in exactly one
 * place, each train a chain from the hub, and the turn state consistent.
 * The round's scores are worked out again rather than trusted. `saved` is
 * what gameToSave wrote.
 */
export const validSavedGame = saved => {
  const g = saved && typeof saved === "object" ? saved.game : null;
  if (!g || typeof g !== "object") return null;
  const { players, round } = g;
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS) return null;
  if (!Number.isInteger(round) || round < 0 || round >= ROUNDS) return null;
  const engine = MAX_PIP - round;
  if (g.status !== "playing" && g.status !== "roundOver") return null;
  const over = g.status === "roundOver";

  if (!Array.isArray(g.hands) || g.hands.length !== players) return null;
  if (!g.hands.every(hand => Array.isArray(hand) && hand.every(isTile))) return null;
  if (!Array.isArray(g.boneyard) || !g.boneyard.every(isTile)) return null;
  if (!Array.isArray(g.trains) || g.trains.length !== players + 1) return null;
  for (const train of g.trains) {
    if (!train || typeof train !== "object" || typeof train.open !== "boolean") return null;
    if (!Array.isArray(train.tiles) || !train.tiles.every(isTile)) return null;
    // Each tile's first number meets the one before it, from the hub out.
    let end = engine;
    for (const [from, to] of train.tiles) {
      if (from !== end) return null;
      end = to;
    }
  }
  // Every tile of the set, once: the hub's double, the hands, the boneyard
  // and the trains.
  const tiles = [
    [engine, engine],
    ...g.hands.flat(),
    ...g.boneyard,
    ...g.trains.flatMap(train => train.tiles)
  ];
  if (tiles.map(tileKey).sort().join() !== EVERY_TILE) return null;

  if (!isSeat(g.turn, players) || !isSeat(g.starter, players)) return null;
  if (!Array.isArray(g.totals) || g.totals.length !== players || !g.totals.every(isCount)) return null;
  if (!isCount(g.passes)) return null;

  let wentOut = null;
  let openDouble = null;
  if (over) {
    // It ended because someone went out, or because nobody could move.
    if (g.wentOut !== null) {
      if (!isSeat(g.wentOut, players) || g.hands[g.wentOut].length !== 0) return null;
      wentOut = g.wentOut;
    } else if (g.hands.some(hand => hand.length === 0)) return null;
  } else {
    if (typeof g.drawn !== "boolean") return null;
    if (g.hands.some(hand => hand.length === 0)) return null;
    if (g.passes >= players) return null;
    if (g.openDouble !== null) {
      // An open double is the last tile of the train it names.
      const train = Number.isInteger(g.openDouble) ? g.trains[g.openDouble] : null;
      const last = train && train.tiles[train.tiles.length - 1];
      if (!last || last[0] !== last[1]) return null;
      openDouble = g.openDouble;
    }
  }

  return {
    players,
    round,
    engine,
    hands: g.hands,
    boneyard: g.boneyard,
    trains: g.trains.map(train => ({ tiles: train.tiles, open: train.open })),
    turn: g.turn,
    starter: g.starter,
    drawn: over ? false : g.drawn,
    openDouble,
    passes: g.passes,
    status: g.status,
    wentOut,
    roundScores: over ? g.hands.map(handPips) : null,
    totals: g.totals,
    winners: null
  };
};

/**
 * What to save of the game: one in play or between rounds, as it is. A
 * finished game is done, and nothing is kept of it.
 */
export const gameToSave = game => (game && game.status !== "gameOver" ? { game } : null);
