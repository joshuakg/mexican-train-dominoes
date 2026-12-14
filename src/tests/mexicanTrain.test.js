import {
  HAND_SIZE,
  ROUNDS,
  canDraw,
  canPass,
  draw,
  fullSet,
  handPips,
  legalMoves,
  mexicanTrain,
  newGame,
  nextRound,
  pass,
  play,
  playableTrains,
  seededRandom,
  trainEnd
} from "../mexicanTrain";
import { chooseAction, takeAction } from "../opponent";

// A game laid out by hand, so each rule can be met on purpose. Two players
// unless `hands` says otherwise; trains are given as arrays of tiles
// already turned, and everything else starts as a round does.
const table = ({ hands, trains = {}, open = [], boneyard = [], ...rest }) => {
  const players = hands.length;
  return {
    players,
    round: 0,
    engine: 12,
    hands,
    boneyard,
    trains: Array.from({ length: players + 1 }, (_, k) => ({
      tiles: trains[k] || [],
      open: open.includes(k)
    })),
    turn: 0,
    starter: 0,
    drawn: false,
    openDouble: null,
    passes: 0,
    status: "playing",
    wentOut: null,
    roundScores: null,
    totals: Array(players).fill(0),
    winners: null,
    ...rest
  };
};

const key = tile => [...tile].sort((a, b) => a - b).join("-");
// Every tile on the table, in hands, in the boneyard and in the hub.
const allTiles = game => [
  [game.engine, game.engine],
  ...game.hands.flat(),
  ...game.boneyard,
  ...game.trains.flatMap(train => train.tiles)
];

describe("the set and the deal", () => {
  test("a double-twelve set is 91 different tiles", () => {
    const set = fullSet();
    expect(set).toHaveLength(91);
    expect(new Set(set.map(key)).size).toBe(91);
  });

  test.each([2, 3, 4])("%i players get fifteen tiles each, the rest to the boneyard", players => {
    const game = newGame(players, seededRandom(1));
    expect(game.hands).toHaveLength(players);
    game.hands.forEach(hand => expect(hand).toHaveLength(HAND_SIZE));
    expect(game.boneyard).toHaveLength(90 - players * HAND_SIZE);
    expect(game.trains).toHaveLength(players + 1);
    expect(allTiles(game).map(key).sort()).toEqual(fullSet().map(key).sort());
  });

  test("the first round starts from the double-twelve, which nobody holds", () => {
    const game = newGame(4, seededRandom(2));
    expect(game.engine).toBe(12);
    expect([...game.hands.flat(), ...game.boneyard].map(key)).not.toContain("12-12");
    expect(trainEnd(game, 0)).toBe(12);
    expect(trainEnd(game, mexicanTrain(game))).toBe(12);
  });

  test("the same seed deals the same game, and another seed a different one", () => {
    expect(newGame(3, seededRandom(7))).toEqual(newGame(3, seededRandom(7)));
    expect(newGame(3, seededRandom(7)).hands).not.toEqual(newGame(3, seededRandom(8)).hands);
  });

  test("only two to four players", () => {
    expect(() => newGame(1, Math.random)).toThrow();
    expect(() => newGame(5, Math.random)).toThrow();
  });
});

describe("a turn", () => {
  test("a tile goes on your own train or the Mexican train, not a closed one", () => {
    const game = table({ hands: [[[3, 12]], [[5, 12]]] });
    expect(playableTrains(game)).toEqual([0, 2]);
    expect(legalMoves(game)).toEqual([
      { tile: 0, train: 0 },
      { tile: 0, train: 2 }
    ]);
    expect(play(game, 0, 1)).toBe(game);
  });

  test("a tile is turned to meet the train, and the train then ends in its other number", () => {
    const game = table({ hands: [[[3, 12], [3, 7], [1, 1]], [[5, 12]]] });
    const first = play(game, 0, 0);
    expect(first.trains[0].tiles).toEqual([[12, 3]]);
    expect(trainEnd(first, 0)).toBe(3);
    expect(first.hands[0]).toEqual([[3, 7], [1, 1]]);
    expect(first.turn).toBe(1);
    // The game it was played from is untouched.
    expect(game.hands[0]).toHaveLength(3);
    expect(game.trains[0].tiles).toEqual([]);
  });

  test("a tile that doesn't fit, or isn't there, changes nothing", () => {
    const game = table({ hands: [[[3, 7], [3, 12]], [[5, 12]]] });
    expect(play(game, 0, 0)).toBe(game);
    expect(play(game, 5, 0)).toBe(game);
    expect(play(game, 1, 9)).toBe(game);
  });

  test("with a tile to play, there is no drawing and no passing", () => {
    const game = table({ hands: [[[3, 12]], [[5, 12]]], boneyard: [[0, 1]] });
    expect(canDraw(game)).toBe(false);
    expect(draw(game)).toBe(game);
    expect(canPass(game)).toBe(false);
    expect(pass(game)).toBe(game);
  });

  test("with nothing to play you draw one, and play it if it fits", () => {
    const game = table({ hands: [[[3, 7], [1, 1]], [[5, 12]]], boneyard: [[0, 1], [4, 12]] });
    expect(legalMoves(game)).toEqual([]);
    expect(canPass(game)).toBe(false);
    const drew = draw(game);
    expect(drew.hands[0]).toEqual([[3, 7], [1, 1], [4, 12]]);
    expect(drew.boneyard).toEqual([[0, 1]]);
    expect(drew.turn).toBe(0);
    // One draw a turn.
    expect(draw(drew)).toBe(drew);
    expect(canPass(drew)).toBe(false);
    const played = play(drew, 2, 0);
    expect(played.trains[0].tiles).toEqual([[12, 4]]);
    expect(played.turn).toBe(1);
  });

  test("a draw that doesn't fit means a pass, which opens your train to the others", () => {
    const game = table({ hands: [[[3, 7], [1, 1]], [[5, 12], [6, 12]]], boneyard: [[2, 2], [0, 1]] });
    const passed = pass(draw(game));
    expect(passed.trains[0].open).toBe(true);
    expect(passed.turn).toBe(1);
    expect(passed.drawn).toBe(false);
    expect(playableTrains(passed)).toEqual([0, 1, 2]);
    const onTheirs = play(passed, 0, 0);
    expect(onTheirs.trains[0].tiles).toEqual([[12, 5]]);
    // It stays open until its owner plays on it.
    expect(onTheirs.trains[0].open).toBe(true);
  });

  test("playing on your own train closes it again", () => {
    const game = table({ hands: [[[3, 12], [1, 1]], [[5, 12]]], open: [0] });
    expect(play(game, 0, 0).trains[0].open).toBe(false);
    // Playing elsewhere doesn't.
    expect(play(game, 0, 2).trains[0].open).toBe(true);
  });

  test("with an empty boneyard, a player with nothing to play passes straight away", () => {
    const game = table({ hands: [[[3, 7], [1, 1]], [[5, 12], [6, 12]]] });
    expect(canDraw(game)).toBe(false);
    expect(pass(game).turn).toBe(1);
  });
});

describe("doubles", () => {
  // Player 0 holds the double-three and can lay it on their train, 12-3.
  const beforeDouble = extra =>
    table({
      hands: [[[3, 3], ...extra], [[3, 9], [5, 12]]],
      trains: { 0: [[12, 3]] },
      boneyard: [[0, 1], [3, 8]]
    });

  test("whoever lays a double plays again, and only on the double", () => {
    const game = play(beforeDouble([[3, 6], [4, 12]]), 0, 0);
    expect(game.turn).toBe(0);
    expect(game.openDouble).toBe(0);
    expect(playableTrains(game)).toEqual([0]);
    // 4-12 would fit the Mexican train, but the double comes first.
    expect(legalMoves(game)).toEqual([{ tile: 0, train: 0 }]);
    const covered = play(game, 0, 0);
    expect(covered.openDouble).toBe(null);
    expect(covered.turn).toBe(1);
    expect(covered.trains[0].tiles).toEqual([[12, 3], [3, 3], [3, 6]]);
  });

  test("they may draw for it; the tile drawn covers it if it fits", () => {
    const game = play(beforeDouble([[4, 12]]), 0, 0);
    expect(canDraw(game)).toBe(true);
    const drew = draw(game);
    expect(drew.hands[0]).toEqual([[4, 12], [3, 8]]);
    expect(play(drew, 1, 0).openDouble).toBe(null);
  });

  test("left uncovered, it falls to the next player, even on a closed train", () => {
    const start = table({
      hands: [[[3, 3], [4, 12]], [[3, 9], [5, 12]]],
      trains: { 0: [[12, 3]] },
      boneyard: [[3, 8], [0, 1]]
    });
    const stuck = pass(draw(play(start, 0, 0)));
    expect(stuck.turn).toBe(1);
    expect(stuck.openDouble).toBe(0);
    // Failing to cover your own double opens your train like any pass.
    expect(stuck.trains[0].open).toBe(true);
    // 5-12 would fit their own train and the Mexican train; not yet.
    expect(legalMoves(stuck)).toEqual([{ tile: 0, train: 0 }]);
    const covered = play(stuck, 0, 0);
    expect(covered.openDouble).toBe(null);
    expect(trainEnd(covered, 0)).toBe(9);
    expect(covered.turn).toBe(0);
  });

  test("it goes on round the table until someone covers it", () => {
    const start = table({
      hands: [[[3, 3], [4, 12]], [[5, 12], [6, 6]], [[3, 9], [7, 7]]],
      trains: { 0: [[12, 3]] },
      boneyard: [[0, 2], [0, 1]]
    });
    // Player 0 lays it, draws 0-1, passes; player 1 draws 0-2, passes.
    const game = pass(draw(pass(draw(play(start, 0, 0)))));
    expect(game.turn).toBe(2);
    expect(game.openDouble).toBe(0);
    expect(game.trains[1].open).toBe(true);
    expect(play(game, 0, 0).openDouble).toBe(null);
  });

  test("a double nothing left could cover is let go", () => {
    // The double-three goes down with every other three already played.
    const threes = [0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11].flatMap(n => [[n, 3], [3, n]]);
    const start = table({
      hands: [[[3, 3], [4, 12]], [[5, 12], [6, 6]]],
      trains: { 0: [[12, 3]], 2: threes.filter((_, i) => i % 2 === 0) },
      boneyard: [[0, 1]]
    });
    const game = play(start, 0, 0);
    expect(game.openDouble).toBe(null);
    expect(game.turn).toBe(1);
  });
});

describe("the end of a round", () => {
  test("playing your last tile ends it, and the others score their pips", () => {
    const game = play(table({ hands: [[[3, 12]], [[5, 12], [6, 6], [0, 0]]] }), 0, 0);
    expect(game.status).toBe("roundOver");
    expect(game.wentOut).toBe(0);
    expect(game.roundScores).toEqual([0, 29]);
    expect(game.totals).toEqual([0, 29]);
    expect(game.winners).toBe(null);
    expect(legalMoves(game)).toEqual([]);
    expect(play(game, 0, 1)).toBe(game);
    expect(draw(game)).toBe(game);
    expect(pass(game)).toBe(game);
  });

  test("a double can be the last tile", () => {
    const game = play(table({ hands: [[[3, 3]], [[5, 12]]], trains: { 0: [[12, 3]] } }), 0, 0);
    expect(game.status).toBe("roundOver");
    expect(game.openDouble).toBe(null);
  });

  test("when the boneyard is empty and everyone passes, it is blocked", () => {
    const start = table({ hands: [[[3, 7]], [[1, 1], [2, 4]]] });
    const once = pass(start);
    expect(once.status).toBe("playing");
    expect(once.passes).toBe(1);
    const blocked = pass(once);
    expect(blocked.status).toBe("roundOver");
    expect(blocked.wentOut).toBe(null);
    expect(blocked.roundScores).toEqual([10, 8]);
  });

  test("a pass while there are still tiles to draw doesn't count towards that", () => {
    const start = table({ hands: [[[3, 7]], [[1, 1]]], boneyard: [[0, 1], [0, 2], [0, 3]] });
    expect(pass(draw(start)).passes).toBe(0);
  });

  test("a tile played in between starts the count again", () => {
    const start = table({ hands: [[[3, 7]], [[1, 12], [2, 4]]] });
    expect(play(pass(start), 0, 1).passes).toBe(0);
  });

  test("the next round starts from the next double down, with the next player", () => {
    const over = play(table({ hands: [[[3, 12]], [[5, 12]], [[6, 12]]] }), 0, 0);
    const next = nextRound(over, seededRandom(3));
    expect(next.round).toBe(1);
    expect(next.engine).toBe(11);
    expect(next.status).toBe("playing");
    expect(next.starter).toBe(1);
    expect(next.turn).toBe(1);
    expect(next.totals).toEqual([0, 17, 18]);
    expect(next.roundScores).toBe(null);
    next.hands.forEach(hand => expect(hand).toHaveLength(HAND_SIZE));
    expect(next.trains.every(train => train.tiles.length === 0 && !train.open)).toBe(true);
    expect([...next.hands.flat(), ...next.boneyard].map(key)).not.toContain("11-11");
    expect(allTiles(next)).toHaveLength(91);
  });

  test("there is no next round while one is being played", () => {
    const game = newGame(2, seededRandom(4));
    expect(nextRound(game, seededRandom(5))).toBe(game);
  });

  test("the last round ends the game, and the lowest total wins", () => {
    const last = table({
      hands: [[[0, 3]], [[5, 12]], [[1, 1]]],
      round: ROUNDS - 1,
      engine: 0,
      totals: [40, 10, 25]
    });
    const over = play(last, 0, 0);
    expect(over.status).toBe("gameOver");
    expect(over.totals).toEqual([40, 27, 27]);
    expect(over.winners).toEqual([1, 2]);
    expect(nextRound(over, seededRandom(6))).toBe(over);
  });
});

describe("the computer player", () => {
  test("lays its heaviest tile, on its own train when it has the choice", () => {
    const game = table({ hands: [[[1, 12], [9, 12], [2, 2]], [[5, 12]]] });
    expect(chooseAction(game)).toEqual({ type: "play", tile: 1, train: 0 });
  });

  test("draws when it can't play, and passes when that doesn't help", () => {
    const game = table({ hands: [[[3, 7]], [[5, 12]]], boneyard: [[0, 1]] });
    expect(chooseAction(game)).toEqual({ type: "draw" });
    expect(chooseAction(draw(game))).toEqual({ type: "pass" });
  });

  test("has nothing to do once the round is over", () => {
    const over = play(table({ hands: [[[3, 12]], [[5, 12]]] }), 0, 0);
    expect(chooseAction(over)).toBe(null);
    expect(takeAction(over, null)).toBe(over);
  });
});

// Whole games, every player the computer, checked at every step: no tile
// is ever lost or made, every train is a chain from the hub, and the game
// gets through its thirteen rounds.
describe.each([2, 3, 4])("a whole game for %i players", players => {
  test.each([11, 12, 13])("with seed %i", seed => {
    const random = seededRandom(seed * 100 + players);
    const everyTile = fullSet().map(key).sort().join();
    let game = newGame(players, random);
    let steps = 0;
    const rounds = [];

    while (game.status !== "gameOver") {
      if (game.status === "roundOver") {
        rounds.push(game.engine);
        expect(game.roundScores).toEqual(game.hands.map(handPips));
        if (game.wentOut !== null) expect(game.hands[game.wentOut]).toEqual([]);
        game = nextRound(game, random);
        continue;
      }
      const next = takeAction(game, chooseAction(game));
      // Every action the computer chooses is a legal one.
      if (next === game) throw new Error(`an illegal action at step ${steps}`);
      game = next;

      // Plain comparisons rather than expect(): this runs thousands of times.
      if (allTiles(game).map(key).sort().join() !== everyTile) {
        throw new Error(`tiles lost or made at step ${steps}`);
      }
      game.trains.forEach((train, k) => {
        let end = game.engine;
        for (const [from, to] of train.tiles) {
          if (from !== end) throw new Error(`train ${k} is broken at step ${steps}`);
          end = to;
        }
      });
      if (++steps > 20000) throw new Error("the game never ended");
    }

    rounds.push(game.engine);
    expect(rounds).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
    expect(game.round).toBe(ROUNDS - 1);
    const lowest = Math.min(...game.totals);
    expect(game.winners).toEqual(
      game.totals.flatMap((total, p) => (total === lowest ? [p] : []))
    );
    // The game survives being saved and read back.
    expect(JSON.parse(JSON.stringify(game))).toEqual(game);
  });
});
