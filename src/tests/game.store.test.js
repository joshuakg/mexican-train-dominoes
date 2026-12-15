import React from "react";
import TestRenderer, { act } from "react-test-renderer";
import { fullSet, newGame, seededRandom } from "../mexicanTrain";
import { chooseAction } from "../opponent";
import { GameStore, StatsStore, YOU, useOpponentTurns, withStores } from "../stores";
import { gameToSave } from "../stores/saved";
import { recordGameComplete } from "../review";
import { saveGame, savePersisted } from "../storage";

// The game store, mounted as App.js mounts it: the person's moves, the
// computer's, what a round's end sets off, and what gets saved.

jest.mock("../review", () => ({ recordGameComplete: jest.fn() }));
jest.mock("../storage", () => ({ saveGame: jest.fn(), savePersisted: jest.fn() }));

const mounted = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.clearAllMocks();
  jest.useRealTimers();
});

// Mounts the stores round `Inside` (nothing, by default). Each store object
// reads as the store mounted last, so the tests look at state through them.
const mount = ({ saved, savedGame, Inside = () => null, ...props } = {}) => {
  const Root = withStores(Inside);
  let tree;
  act(() => {
    tree = TestRenderer.create(<Root saved={saved} savedGame={savedGame} {...props} />);
  });
  mounted.push(tree);
  return tree;
};

const game = () => GameStore.state.game;
const stored = g => JSON.parse(JSON.stringify(gameToSave(g)));

// One action for whoever is on turn, through the store: the person's by
// the move the computer would choose in their place.
const step = () => {
  const g = game();
  let done;
  act(() => {
    if (g.turn !== YOU) {
      done = GameStore.advance();
      return;
    }
    const action = chooseAction(g);
    if (action.type === "play") done = GameStore.playTile(action.tile, action.train);
    else done = action.type === "draw" ? GameStore.drawTile() : GameStore.passTurn();
  });
  return done;
};

// The last round, with one tile left in every hand: the person's 0-1 fits
// their own train, and laying it ends the game.
const lastTile = totals => {
  const held = [[0, 1], [0, 2], [0, 3], [0, 4]];
  const keys = held.map(t => t.join());
  return {
    ...newGame(4, seededRandom(1)),
    round: 12,
    engine: 0,
    hands: held.map(tile => [tile]),
    boneyard: fullSet().filter(t => t.join() !== "0,0" && !keys.includes(t.join())),
    totals
  };
};

describe("starting", () => {
  test("there is no game until one is started", () => {
    mount();
    expect(game()).toBe(null);
    expect(GameStore.state.opponents).toBe(3);
    let done;
    act(() => {
      done = [GameStore.playTile(0, 0), GameStore.drawTile(), GameStore.passTurn(), GameStore.advance(), GameStore.dealNextRound()];
    });
    expect(done).toEqual([false, false, false, false, false]);
  });

  test("a new game is dealt for the person and three opponents", () => {
    mount();
    act(() => GameStore.startGame());
    expect(game().players).toBe(4);
    expect(game().status).toBe("playing");
    expect(game().turn).toBe(YOU);
    expect(saveGame).toHaveBeenLastCalledWith({ game: game() });
  });

  test("the number of opponents chosen is remembered", () => {
    mount();
    act(() => GameStore.startGame(1));
    expect(game().players).toBe(2);
    expect(GameStore.state.opponents).toBe(1);
    expect(savePersisted).toHaveBeenLastCalledWith(expect.objectContaining({ opponents: 1 }));
    act(() => GameStore.startGame());
    expect(game().players).toBe(2);
  });

  test("it starts from the saved number of opponents", () => {
    mount({ saved: { opponents: 2 } });
    act(() => GameStore.startGame());
    expect(game().players).toBe(3);
  });
});

describe("a saved game", () => {
  test("is picked up where it was left", () => {
    const saved = newGame(3, seededRandom(31));
    mount({ savedGame: stored(saved) });
    expect(game()).toEqual(saved);
    // What was loaded isn't written straight back.
    expect(saveGame).not.toHaveBeenCalled();
  });

  test("that doesn't hold together is dropped", () => {
    const saved = stored(newGame(3, seededRandom(31)));
    saved.game.boneyard.pop();
    mount({ savedGame: saved });
    expect(game()).toBe(null);
  });
});

describe("turns", () => {
  test("the person plays on their turn, and nobody plays out of turn", () => {
    mount();
    act(() => GameStore.startGame());
    // The computer has nothing to do while it is the person's turn.
    let moved;
    act(() => {
      moved = GameStore.advance();
    });
    expect(moved).toBe(false);

    // Play until the turn passes on (a draw or a double keeps it).
    for (let i = 0; i < 10 && game().turn === YOU; i++) expect(step()).toBe(true);
    expect(game().turn).not.toBe(YOU);

    const before = game();
    let tried;
    act(() => {
      tried = [GameStore.playTile(0, 0), GameStore.playTile(0, 4), GameStore.drawTile(), GameStore.passTurn()];
    });
    expect(tried).toEqual([false, false, false, false]);
    expect(game()).toBe(before);
  });

  test("a move that isn't allowed changes nothing and isn't saved", () => {
    mount();
    act(() => GameStore.startGame());
    saveGame.mockClear();
    const before = game();
    let tried;
    act(() => {
      // Train 1 is an opponent's, and closed; and there's no 99th tile.
      tried = [GameStore.playTile(0, 1), GameStore.playTile(99, 0)];
    });
    expect(tried).toEqual([false, false]);
    expect(game()).toBe(before);
    expect(saveGame).not.toHaveBeenCalled();
  });

  test("the computer plays one action at a time until it is the person's turn again", () => {
    mount();
    act(() => GameStore.startGame());
    while (game().turn === YOU) step();
    let actions = 0;
    while (game().status === "playing" && game().turn !== YOU) {
      const before = game();
      expect(step()).toBe(true);
      expect(game()).not.toBe(before);
      expect(saveGame).toHaveBeenLastCalledWith({ game: game() });
      if (++actions > 200) throw new Error("the computer never finished");
    }
    expect(actions).toBeGreaterThanOrEqual(3);
  });
});

describe("the end of a round", () => {
  test("is counted for the rating prompt, and the next round can be dealt", () => {
    mount();
    act(() => GameStore.startGame());
    let steps = 0;
    while (game().status === "playing") {
      step();
      if (++steps > 5000) throw new Error("the round never ended");
    }
    expect(game().status).toBe("roundOver");
    expect(recordGameComplete).toHaveBeenCalledTimes(1);
    expect(recordGameComplete).toHaveBeenCalledWith(game().wentOut === YOU ? "win" : "loss");
    // A round isn't a game: the statistics wait for the thirteenth.
    expect(StatsStore.state.stats).toEqual({ played: 0, won: 0 });
    expect(saveGame).toHaveBeenLastCalledWith({ game: game() });
    // Nothing more can be played.
    let tried;
    act(() => {
      tried = [GameStore.advance(), GameStore.playTile(0, 0), GameStore.drawTile(), GameStore.passTurn()];
    });
    expect(tried.every(done => done === false)).toBe(true);

    const totals = game().totals;
    let dealt;
    act(() => {
      dealt = GameStore.dealNextRound();
    });
    expect(dealt).toBe(true);
    expect(game().round).toBe(1);
    expect(game().engine).toBe(11);
    expect(game().totals).toEqual(totals);
    expect(game().turn).toBe(1);
    expect(recordGameComplete).toHaveBeenCalledTimes(1);
  });

  test("there is no next round while one is being played", () => {
    mount();
    act(() => GameStore.startGame());
    let dealt;
    act(() => {
      dealt = GameStore.dealNextRound();
    });
    expect(dealt).toBe(false);
    expect(game().round).toBe(0);
  });
});

describe("the end of the game", () => {
  test("a win is counted, and the finished game is no longer saved", () => {
    mount({ savedGame: stored(lastTile([10, 20, 30, 40])) });
    let done;
    act(() => {
      done = GameStore.playTile(0, YOU);
    });
    expect(done).toBe(true);
    expect(game().status).toBe("gameOver");
    expect(game().totals).toEqual([10, 22, 33, 44]);
    expect(game().winners).toEqual([YOU]);
    expect(StatsStore.state.stats).toEqual({ played: 1, won: 1 });
    expect(recordGameComplete).toHaveBeenCalledWith("win");
    expect(saveGame).toHaveBeenLastCalledWith(null);
    expect(savePersisted).toHaveBeenLastCalledWith(
      expect.objectContaining({ stats: { played: 1, won: 1 } })
    );
  });

  test("a loss is counted as a game played", () => {
    // The person goes out in the last round, but is too far behind.
    mount({ savedGame: stored(lastTile([100, 0, 0, 0])) });
    act(() => GameStore.playTile(0, YOU));
    expect(game().winners).toEqual([1]);
    expect(StatsStore.state.stats).toEqual({ played: 1, won: 0 });
    // The round itself was the person's.
    expect(recordGameComplete).toHaveBeenCalledWith("win");
  });

  test("a new game can be started over it", () => {
    mount({ savedGame: stored(lastTile([10, 20, 30, 40])) });
    act(() => GameStore.playTile(0, YOU));
    act(() => GameStore.startGame());
    expect(game().status).toBe("playing");
    expect(game().round).toBe(0);
    expect(game().totals).toEqual([0, 0, 0, 0]);
    expect(StatsStore.state.stats).toEqual({ played: 1, won: 1 });
  });
});

describe("useOpponentTurns", () => {
  const Turns = ({ active }) => {
    useOpponentTurns(active, 100);
    return null;
  };
  // A fresh deal with an opponent to play first.
  const theirTurn = () => stored({ ...newGame(3, seededRandom(41)), turn: 1 });

  test("plays the computer's actions one delay apart, then waits for the person", () => {
    jest.useFakeTimers();
    mount({ savedGame: theirTurn(), Inside: Turns, active: true });
    const start = game();
    act(() => jest.advanceTimersByTime(99));
    expect(game()).toBe(start);
    act(() => jest.advanceTimersByTime(1));
    const afterOne = game();
    expect(afterOne).not.toBe(start);

    let actions = 1;
    while (game().status === "playing" && game().turn !== YOU) {
      const before = game();
      act(() => jest.advanceTimersByTime(100));
      expect(game()).not.toBe(before);
      if (++actions > 200) throw new Error("the computer never finished");
    }
    // The person's turn: time passing changes nothing.
    const waiting = game();
    act(() => jest.advanceTimersByTime(5000));
    expect(game()).toBe(waiting);
  });

  test("plays nothing while it isn't active", () => {
    jest.useFakeTimers();
    mount({ savedGame: theirTurn(), Inside: Turns, active: false });
    const start = game();
    act(() => jest.advanceTimersByTime(5000));
    expect(game()).toBe(start);
  });
});
