import { useMemo, useRef } from "react";
import { setupStore } from "@shipt/osmosis";
import { draw, newGame, nextRound, pass, play, seededRandom } from "../mexicanTrain";
import { chooseAction, takeAction } from "../opponent";
import { gameOverFeedback, tapFeedback } from "../haptics";
import { recordGameComplete } from "../review";
import { StatsStore } from "./stats.store";
import { validSaved, validSavedGame } from "./saved";
import { useLiveState } from "./useLiveState";

// The game in progress, and how many opponents the person last chose
// (saved with the settings). The rules live in mexicanTrain.js; this store
// runs a move through them, keeps the game it gets back, and sees to what a
// move sets off — haptics, the statistics, the rating prompt's count.
//
// The person is always player 0. The others are the computer: `advance`
// plays one action for whichever of them is on turn, and something outside
// calls it on a timer (useOpponentTurns), so the screen can show each move.
//
// The game is saved whenever it changes (stores/index.js) and is there at
// the next launch, mid-round or between rounds. `game` is null until one
// has been started.

/** The person's place at the table. */
export const YOU = 0;

// Screenshot builds (EXPO_PUBLIC_HIDE_ADS, see ads.js) deal from a fixed
// seed, so a capture script that makes the same moves gets the same game on
// every run. Every other build is random.
const random =
  process.env.EXPO_PUBLIC_HIDE_ADS === "1" ? seededRandom(20261214) : Math.random;

const useGameStore = ({ saved, savedGame }) => {
  const [state, get, set] = useLiveState(() => ({
    opponents: validSaved(saved).opponents,
    game: validSavedGame(savedGame)
  }));

  // The store above this one. Its functions never change, but reading them
  // through a ref keeps that an assumption this file doesn't rest on.
  const others = useRef();
  others.current = { stats: StatsStore.useStore() };

  const actions = useMemo(() => {
    // Keeps `next` if it is a change, and sees to a round or game ending.
    // True when something happened.
    const keep = next => {
      const { game } = get();
      if (!next || next === game) return false;
      set({ game: next });
      if (game && game.status === "playing" && next.status !== "playing") {
        // A round counts as won by whoever played their last tile.
        const result = next.wentOut === YOU ? "win" : "loss";
        gameOverFeedback(result);
        // The rating prompt counts rounds: a whole game is thirteen of
        // them, too long to wait for (src/review.js).
        recordGameComplete(result);
        if (next.status === "gameOver") {
          others.current.stats.recordResult(next.winners.includes(YOU));
        }
      }
      return true;
    };

    // One of the person's moves: nothing happens out of turn.
    const mine = move => () => {
      const { game } = get();
      if (!game || game.turn !== YOU) return false;
      const done = keep(move(game));
      if (done) tapFeedback();
      return done;
    };

    return {
      /** How many computer players the next new game has (1 to 3). */
      setOpponents: opponents => {
        if (validSaved({ opponents }).opponents === opponents) set({ opponents });
      },
      /** A new game against `opponents` computer players (1 to 3). */
      startGame: (opponents = get().opponents) => {
        const game = newGame(opponents + 1, random);
        set({ opponents, game });
      },
      /** The person lays the tile at `tile` in their hand on train `train`. */
      playTile: (tile, train) => mine(game => play(game, tile, train))(),
      /** The person draws from the boneyard. */
      drawTile: mine(draw),
      /** The person passes. */
      passTurn: mine(pass),
      /**
       * One action for the computer player on turn: a tile, a draw or a
       * pass. False, and nothing happens, when it is the person's turn or
       * no round is being played.
       */
      advance: () => {
        const { game } = get();
        if (!game || game.status !== "playing" || game.turn === YOU) return false;
        return keep(takeAction(game, chooseAction(game)));
      },
      /** Deals the next round, once one has ended. */
      dealNextRound: () => {
        const { game } = get();
        return Boolean(game) && keep(nextRound(game, random));
      }
    };
  }, [get, set]);

  return useMemo(() => ({ state, ...actions }), [state, actions]);
};

export const GameStore = setupStore(useGameStore);
