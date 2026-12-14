// The rules of Mexican Train, as pure functions over a game object. Nothing
// here knows about React, storage or the clock: the game store will run a
// move through these and keep what comes back. A move that isn't allowed
// returns the same object, so "did anything happen" is `next !== game`.
//
// The game, as played here (docs/releases/1.0.0.md has the reasons, and
// which of these are choices among common variants):
//
// - A double-twelve set, 91 tiles. Thirteen rounds: the first starts from
//   the double-twelve, the next from the double-eleven, down to the
//   double-blank. That double — the engine — sits in the hub before the
//   deal, and every train starts from its number.
// - Two to four players, fifteen tiles each; the rest are the boneyard.
// - Each player has a train of their own, and there is one more, the
//   Mexican train, that anyone may start and play on.
// - A turn is one tile: on your own train, on the Mexican train, or on
//   another player's train while it is open. With nothing to play you draw
//   one tile and may play it; if that doesn't fit either, you pass, and
//   your train is open to everyone until you next play on it.
// - A double must be covered. Whoever lays one plays again, and that tile
//   has to go on the double. If they can't (after drawing), they pass and
//   the next player must cover it, on whoever's train it is — and so on
//   round the table. Until it is covered nothing else may be played. A
//   double that nothing left in play could cover is let go.
// - A round ends when someone plays their last tile (a double included), or
//   when the boneyard is empty and everyone has passed in turn. Each player
//   scores the pips left in their hand.
// - The lowest total after the thirteenth round wins.
//
// The game object is plain data, so it can be saved as JSON:
//
//   players      how many, 2 to 4. Player 0 is the person; the rest are the
//                computer (src/opponent.js). The rules treat all alike.
//   round        0 to 12
//   engine       the hub's number this round: 12 - round
//   hands        one array of tiles per player
//   boneyard     the tiles left to draw; the next draw is the last one
//   trains       one per player, then the Mexican train:
//                { tiles, open }. `tiles` are in the order laid, each turned
//                so its first number meets the tile before it.
//   turn         whose turn it is
//   starter      who began this round: it moves round the table
//   drawn        whether the player on turn has drawn this turn
//   openDouble   the train whose last tile is a double waiting to be
//                covered, or null
//   passes       passes in a row since the boneyard ran out
//   status       "playing", "roundOver" or "gameOver"
//   wentOut      who ended the round by playing their last tile, or null
//                for a blocked round (and while it is being played)
//   roundScores  each player's pips for the round just ended, or null
//   totals       each player's score over the rounds finished
//   winners      once the game is over, the player or players with the
//                lowest total; null until then
//
// A tile is [low, high]. In a hand or the boneyard the lower number comes
// first; on a train it is turned to fit.

export const MAX_PIP = 12;
export const ROUNDS = MAX_PIP + 1;
export const HAND_SIZE = 15;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

/** Every tile of the double-twelve set. */
export const fullSet = () => {
  const tiles = [];
  for (let low = 0; low <= MAX_PIP; low++) {
    for (let high = low; high <= MAX_PIP; high++) tiles.push([low, high]);
  }
  return tiles;
};

export const isDouble = tile => tile[0] === tile[1];
export const pips = tile => tile[0] + tile[1];
export const handPips = hand => hand.reduce((sum, tile) => sum + pips(tile), 0);
const has = (tile, number) => tile[0] === number || tile[1] === number;

/**
 * A repeatable stand-in for Math.random (mulberry32), for tests and for
 * screenshot builds, which need the same deal on every run.
 */
export const seededRandom = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// Fisher–Yates, on a copy.
const shuffled = (items, random) => {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// A round's tiles: the engine set aside, fifteen to each player, the rest
// to the boneyard, and empty trains.
const deal = (players, round, random) => {
  const engine = MAX_PIP - round;
  const tiles = shuffled(
    fullSet().filter(tile => !(tile[0] === engine && tile[1] === engine)),
    random
  );
  return {
    engine,
    hands: Array.from({ length: players }, (_, p) =>
      tiles.slice(p * HAND_SIZE, (p + 1) * HAND_SIZE)
    ),
    boneyard: tiles.slice(players * HAND_SIZE),
    trains: Array.from({ length: players + 1 }, () => ({ tiles: [], open: false }))
  };
};

const roundStart = starter => ({
  turn: starter,
  starter,
  drawn: false,
  openDouble: null,
  passes: 0,
  status: "playing",
  wentOut: null,
  roundScores: null
});

/**
 * A new game for `players` (2 to 4), its first round dealt. `random` is
 * Math.random, or a seeded stand-in.
 */
export const newGame = (players, random) => {
  if (!Number.isInteger(players) || players < MIN_PLAYERS || players > MAX_PLAYERS) {
    throw new Error(`Mexican Train is for ${MIN_PLAYERS} to ${MAX_PLAYERS} players here`);
  }
  return {
    players,
    round: 0,
    ...deal(players, 0, random),
    ...roundStart(0),
    totals: Array(players).fill(0),
    winners: null
  };
};

/** The Mexican train's place in `trains`: after the players' own. */
export const mexicanTrain = game => game.players;

/** The number the next tile on train `train` has to match. */
export const trainEnd = (game, train) => {
  const { tiles } = game.trains[train];
  return tiles.length ? tiles[tiles.length - 1][1] : game.engine;
};

/**
 * The trains the player on turn may play on: their own, the Mexican train
 * and any other that is open — or, while a double waits to be covered,
 * that train alone.
 */
export const playableTrains = game => {
  if (game.status !== "playing") return [];
  if (game.openDouble !== null) return [game.openDouble];
  return game.trains
    .map((train, k) => k)
    .filter(k => k === game.turn || k === mexicanTrain(game) || game.trains[k].open);
};

/**
 * Every move open to the player on turn, as { tile, train }: `tile` is the
 * tile's place in their hand.
 */
export const legalMoves = game => {
  const moves = [];
  const hand = game.status === "playing" ? game.hands[game.turn] : [];
  const trains = playableTrains(game);
  hand.forEach((tile, i) => {
    for (const train of trains) {
      if (has(tile, trainEnd(game, train))) moves.push({ tile: i, train });
    }
  });
  return moves;
};

/** Whether the player on turn may draw: nothing to play, and not drawn yet. */
export const canDraw = game =>
  game.status === "playing" &&
  !game.drawn &&
  game.boneyard.length > 0 &&
  legalMoves(game).length === 0;

/**
 * Whether the player on turn may pass: nothing to play, and either they
 * have drawn or there is nothing left to draw.
 */
export const canPass = game =>
  game.status === "playing" &&
  (game.drawn || game.boneyard.length === 0) &&
  legalMoves(game).length === 0;

const nextPlayer = game => (game.turn + 1) % game.players;

// The round is over: score what is left in each hand, and the game with it
// after the last round.
const endRound = (game, wentOut) => {
  const roundScores = game.hands.map(handPips);
  const totals = game.totals.map((total, p) => total + roundScores[p]);
  const last = game.round === ROUNDS - 1;
  const lowest = Math.min(...totals);
  return {
    ...game,
    drawn: false,
    openDouble: null,
    status: last ? "gameOver" : "roundOver",
    wentOut,
    roundScores,
    totals,
    winners: last ? totals.flatMap((total, p) => (total === lowest ? [p] : [])) : null
  };
};

/**
 * The player on turn lays the tile at `tile` in their hand on train
 * `train`. The same game back if that isn't a legal move.
 */
export const play = (game, tile, train) => {
  if (!legalMoves(game).some(move => move.tile === tile && move.train === train)) return game;
  const player = game.turn;
  const laid = game.hands[player][tile];
  const end = trainEnd(game, train);
  // Turned so the matching number meets the train.
  const placed = laid[0] === end ? [laid[0], laid[1]] : [laid[1], laid[0]];

  const hands = game.hands.map((hand, p) => (p === player ? hand.filter((_, i) => i !== tile) : hand));
  const trains = game.trains.map((t, k) =>
    k === train
      ? // Playing on your own train closes it again.
        { tiles: [...t.tiles, placed], open: k === player ? false : t.open }
      : t
  );
  const next = { ...game, hands, trains, drawn: false, passes: 0, openDouble: null };

  if (hands[player].length === 0) return endRound(next, player);

  // A double keeps the turn until it is covered — unless every other tile
  // with its number has been played already, when there is nothing to
  // wait for.
  if (isDouble(laid)) {
    const number = laid[0];
    const coverable =
      hands.some(hand => hand.some(t => has(t, number))) ||
      game.boneyard.some(t => has(t, number));
    if (coverable) return { ...next, openDouble: train };
  }
  return { ...next, turn: nextPlayer(game) };
};

/**
 * The player on turn draws from the boneyard. The same game back unless
 * they have nothing to play and haven't drawn this turn.
 */
export const draw = game => {
  if (!canDraw(game)) return game;
  const boneyard = game.boneyard.slice(0, -1);
  const tile = game.boneyard[game.boneyard.length - 1];
  const hands = game.hands.map((hand, p) => (p === game.turn ? [...hand, tile] : hand));
  return { ...game, hands, boneyard, drawn: true };
};

/**
 * The player on turn passes, and their train is open to everyone. The same
 * game back unless they have nothing to play and nothing more to draw.
 * Once the boneyard is empty, a pass from every player in turn ends the
 * round: nobody can move.
 */
export const pass = game => {
  if (!canPass(game)) return game;
  const trains = game.trains.map((t, k) => (k === game.turn ? { ...t, open: true } : t));
  const passes = game.boneyard.length === 0 ? game.passes + 1 : 0;
  const next = { ...game, trains, passes, drawn: false };
  if (passes >= game.players) return endRound(next, null);
  return { ...next, turn: nextPlayer(game) };
};

/**
 * Deals the next round once one has ended: the next double down in the hub,
 * and the next player round the table to start. The same game back at any
 * other time.
 */
export const nextRound = (game, random) => {
  if (game.status !== "roundOver") return game;
  const round = game.round + 1;
  return {
    ...game,
    round,
    ...deal(game.players, round, random),
    ...roundStart(round % game.players)
  };
};
