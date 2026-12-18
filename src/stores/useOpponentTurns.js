import { useEffect } from "react";
import { GameStore, YOU } from "./game.store";

// How long a computer player takes over each action, so the person can
// follow what was played.
//
// Screenshot builds (EXPO_PUBLIC_HIDE_ADS, see ads.js) hurry them along: a
// capture run plays whole rounds, and nobody is watching.
export const OPPONENT_DELAY_MS = process.env.EXPO_PUBLIC_HIDE_ADS === "1" ? 150 : 900;

/**
 * Plays the computer players' turns while `active` — the game screen in
 * front, say — one action every `delay` milliseconds. Each action changes
 * the game, which sets up the next, until it is the person's turn or the
 * round ends. Stops when `active` goes false, so nothing is played behind
 * another screen or in the background.
 */
export const useOpponentTurns = (active, delay = OPPONENT_DELAY_MS) => {
  const {
    state: { game },
    advance
  } = GameStore.useStore();
  const waiting = Boolean(active && game && game.status === "playing" && game.turn !== YOU);
  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setTimeout(advance, delay);
    return () => clearTimeout(timer);
  }, [waiting, game, advance, delay]);
};
