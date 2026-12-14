import { canDraw, draw, legalMoves, mexicanTrain, pass, pips, play } from "./mexicanTrain";

// The computer players. One simple policy for all of them: with a tile to
// play, lay the heaviest, since what is left in the hand is what scores
// against you; otherwise draw, and pass when that doesn't help.
//
// Between tiles of the same weight it prefers its own train (which also
// closes it again), then the Mexican train, then someone else's. It does
// not plan a run of tiles or hold anything back — a first opponent, to be
// tuned once the game can be played against it.

// 0 for the player's own train, 1 for the Mexican train, 2 for another's.
const trainRank = (game, train) =>
  train === game.turn ? 0 : train === mexicanTrain(game) ? 1 : 2;

/**
 * What the player on turn should do, as { type: "play", tile, train },
 * { type: "draw" } or { type: "pass" }. Null when the game isn't being
 * played.
 */
export const chooseAction = game => {
  if (game.status !== "playing") return null;
  const moves = legalMoves(game);
  if (!moves.length) return canDraw(game) ? { type: "draw" } : { type: "pass" };
  const hand = game.hands[game.turn];
  const [best] = moves.slice().sort(
    (a, b) =>
      pips(hand[b.tile]) - pips(hand[a.tile]) ||
      trainRank(game, a.train) - trainRank(game, b.train) ||
      a.tile - b.tile
  );
  return { type: "play", ...best };
};

/** The game after `action` (as chooseAction gives it). */
export const takeAction = (game, action) => {
  if (!action) return game;
  if (action.type === "play") return play(game, action.tile, action.train);
  return action.type === "draw" ? draw(game) : pass(game);
};
