import { newGame, nextRound, seededRandom } from "../mexicanTrain";
import { chooseAction, takeAction } from "../opponent";
import {
  freshStats,
  gameToSave,
  recordResult,
  validSaved,
  validSavedGame
} from "../stores/saved";

// What comes back from storage is checked field by field (stores/saved.js):
// the app must start from sensible values whatever it finds there.

describe("validSaved", () => {
  test("nothing saved gives the defaults", () => {
    const defaults = {
      appearance: "system",
      haptics: true,
      tileFace: "pips",
      opponents: 3,
      stats: { played: 0, won: 0 }
    };
    expect(validSaved(null)).toEqual(defaults);
    expect(validSaved(undefined)).toEqual(defaults);
    expect(validSaved("nonsense")).toEqual(defaults);
  });

  test("keeps what passes its checks", () => {
    const saved = {
      appearance: "dark",
      haptics: false,
      tileFace: "numbers",
      opponents: 1,
      stats: { played: 7, won: 3 }
    };
    expect(validSaved(saved)).toEqual(saved);
  });

  test("replaces each bad field on its own", () => {
    const got = validSaved({ appearance: "neon", haptics: "yes", stats: { played: 4, won: 1 } });
    expect(got).toEqual({
      appearance: "system",
      haptics: true,
      tileFace: "pips",
      opponents: 3,
      stats: { played: 4, won: 1 }
    });
  });

  test.each(["dots", 3, null])("an unknown tile face (%j) reads as pips", face => {
    expect(validSaved({ tileFace: face }).tileFace).toBe("pips");
  });

  test.each([0, 4, 2.5, "2", null])("an impossible number of opponents (%j) reads as three", n => {
    expect(validSaved({ opponents: n }).opponents).toBe(3);
  });

  test("drops fields it doesn't know", () => {
    expect(validSaved({ style: "classic" })).not.toHaveProperty("style");
  });

  test.each([
    [{ played: 2, won: 3 }], // more wins than games
    [{ played: -1, won: 0 }],
    [{ played: 1.5, won: 1 }],
    [{ played: "3", won: 1 }],
    [{ played: 3 }],
    [null],
    ["stats"]
  ])("statistics that make no sense start again: %j", stats => {
    expect(validSaved({ stats }).stats).toEqual(freshStats());
  });
});

describe("recordResult", () => {
  test("counts every game, and the wins", () => {
    let stats = freshStats();
    stats = recordResult(stats, true);
    stats = recordResult(stats, false);
    stats = recordResult(stats, true);
    expect(stats).toEqual({ played: 3, won: 2 });
  });

  test("leaves the statistics it was given alone", () => {
    const stats = freshStats();
    recordResult(stats, true);
    expect(stats).toEqual({ played: 0, won: 0 });
  });
});

// A game some way into its first round, and one that has just ended a
// round, both as the store would save them.
const playOn = (game, steps) => {
  let g = game;
  for (let i = 0; i < steps && g.status === "playing"; i++) g = takeAction(g, chooseAction(g));
  return g;
};
const toRoundEnd = game => {
  let g = game;
  while (g.status === "playing") g = takeAction(g, chooseAction(g));
  return g;
};
const midRound = () => playOn(newGame(4, seededRandom(21)), 30);
const stored = game => JSON.parse(JSON.stringify(gameToSave(game)));

describe("validSavedGame", () => {
  test("nothing saved is no game", () => {
    expect(validSavedGame(null)).toBe(null);
    expect(validSavedGame(undefined)).toBe(null);
    expect(validSavedGame({})).toBe(null);
    expect(validSavedGame({ game: "yes" })).toBe(null);
  });

  test("a game in play comes back exactly as it was saved", () => {
    const game = midRound();
    expect(game.status).toBe("playing");
    expect(validSavedGame(stored(game))).toEqual(game);
  });

  test.each([2, 3, 4])("so does a fresh deal for %i players", players => {
    const game = newGame(players, seededRandom(players));
    expect(validSavedGame(stored(game))).toEqual(game);
  });

  test("so does a game between rounds, and one in a later round", () => {
    const over = toRoundEnd(newGame(3, seededRandom(22)));
    expect(over.status).toBe("roundOver");
    expect(validSavedGame(stored(over))).toEqual(over);
    const later = playOn(nextRound(over, seededRandom(23)), 12);
    expect(later.round).toBe(1);
    expect(validSavedGame(stored(later))).toEqual(later);
  });

  test("a game with a double waiting to be covered keeps it", () => {
    // Play until a double is open; the computer covers its own when it can,
    // so look for one it couldn't.
    let game = newGame(4, seededRandom(24));
    let found = null;
    for (let i = 0; i < 5000 && !found; i++) {
      if (game.status === "roundOver") game = nextRound(game, seededRandom(i));
      game = takeAction(game, chooseAction(game));
      if (game.status === "playing" && game.openDouble !== null) found = game;
    }
    expect(found).not.toBe(null);
    expect(validSavedGame(stored(found))).toEqual(found);
  });

  test("the round's scores are worked out again, not trusted", () => {
    const over = toRoundEnd(newGame(2, seededRandom(25)));
    const saved = stored(over);
    saved.game.roundScores = [0, 0];
    expect(validSavedGame(saved).roundScores).toEqual(over.roundScores);
  });

  test("a finished game isn't kept", () => {
    expect(gameToSave(null)).toBe(null);
    expect(gameToSave({ ...midRound(), status: "gameOver" })).toBe(null);
    expect(validSavedGame({ game: { ...midRound(), status: "gameOver" } })).toBe(null);
  });

  // Each of these is one thing wrong with an otherwise good game.
  const broken = {
    "too many players": g => ({ ...g, players: 5 }),
    "a round that doesn't exist": g => ({ ...g, round: 13 }),
    "a hand missing": g => ({ ...g, hands: g.hands.slice(1) }),
    "a tile missing": g => ({ ...g, boneyard: g.boneyard.slice(1) }),
    "a tile twice": g => ({ ...g, boneyard: [...g.boneyard.slice(1), g.hands[0][0]] }),
    "a tile that isn't one": g => ({ ...g, boneyard: [[1, 13], ...g.boneyard.slice(1)] }),
    "the hub's double in a hand": g => ({
      ...g,
      hands: g.hands.map((h, p) => (p === 0 ? [[12, 12], ...h.slice(1)] : h))
    }),
    "a train that doesn't chain": g => ({
      ...g,
      trains: g.trains.map(t =>
        t.tiles.length ? { ...t, tiles: [[t.tiles[0][1], t.tiles[0][0]], ...t.tiles.slice(1)] } : t
      )
    }),
    "a train missing": g => ({ ...g, trains: g.trains.slice(1) }),
    "a train neither open nor closed": g => ({
      ...g,
      trains: g.trains.map(t => ({ tiles: t.tiles }))
    }),
    "a turn for nobody": g => ({ ...g, turn: g.players }),
    "a starter who isn't there": g => ({ ...g, starter: -1 }),
    "a score that isn't a number": g => ({ ...g, totals: g.totals.map(() => "0") }),
    "a negative score": g => ({ ...g, totals: [-5, ...g.totals.slice(1)] }),
    "an unknown status": g => ({ ...g, status: "paused" }),
    "an open double on a train that doesn't end in one": g => {
      const k = g.trains.findIndex(
        t => t.tiles.length && t.tiles[t.tiles.length - 1][0] !== t.tiles[t.tiles.length - 1][1]
      );
      return { ...g, openDouble: k };
    },
    "an open double on no train": g => ({ ...g, openDouble: 9 }),
    "more passes than players": g => ({ ...g, passes: g.players }),
    "no word on whether a tile was drawn": g => ({ ...g, drawn: "no" })
  };
  test.each(Object.keys(broken))("%s is no game", name => {
    const saved = stored(midRound());
    expect(validSavedGame(saved)).not.toBe(null);
    saved.game = broken[name](saved.game);
    expect(validSavedGame(saved)).toBe(null);
  });

  test("a round can't be over with someone out who still holds tiles", () => {
    const saved = stored(toRoundEnd(newGame(2, seededRandom(26))));
    saved.game.wentOut = saved.game.hands.findIndex(hand => hand.length > 0);
    expect(validSavedGame(saved)).toBe(null);
  });

  test("a game in play can't have an empty hand", () => {
    const saved = stored(midRound());
    saved.game.boneyard = [...saved.game.boneyard, ...saved.game.hands[1]];
    saved.game.hands[1] = [];
    expect(validSavedGame(saved)).toBe(null);
  });
});
