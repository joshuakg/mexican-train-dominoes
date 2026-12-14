// The in-app rating prompt.
//
// Carried over from tic-tac-toe-mobile by way of minesweeper-mobile, where
// it was tuned over several releases. Asked once per store release — per
// MAJOR.MINOR, the same unit as a store build — after the third completed
// game on that release: enough play to know the person actually likes it.
// These counts are minesweeper's, whose games take a few minutes; a full
// game of Mexican Train is much longer, so decide what counts as a
// "completed game" here (a round, most likely) when the game is built.
//
// And only at a good moment: never straight after a loss. A loss
// pushes the ask to the next game that is won. Someone on a losing streak is
// still asked by REVIEW_ASK_DEADLINE.
//
// It comes before any full-screen ad, so the request never follows an
// interruption: src/ads.js holds interstitials back until
// reviewAskedThisRelease() is true. That turns true only when the ask has
// actually fired — 1.2 s after the game ends — so a quick "Play again" can't
// put an ad in front of it; or at launch, when the saved state shows this
// release was asked in an earlier session. src/tests/ads.test.js checks the
// ads' side.
//
// Tic-tac-toe asked once per install until its 2.6.0, so everyone already
// asked — most of the people who keep the app — could never be asked again,
// and its listing sat at a handful of ratings. Hence once per release here
// from the start. Asking is not showing: iOS shows the real dialog at most
// three times a year and Play has its own quota, so frequent releases can't
// turn this into nagging.

import { version } from "../package.json";
import { loadReviewState, saveReviewState } from "./storage";

let StoreReview = null;
try {
  StoreReview = require("expo-store-review");
} catch {
  // Not available (Jest) — recordGameComplete still counts, asks nothing.
}

export const GAMES_BEFORE_REVIEW_ASK = 3;
// The latest game the ask can wait for, losses or not — and so the latest a
// new player goes without full-screen ads (see the note above).
export const REVIEW_ASK_DEADLINE = 5;

const RELEASE = version.split(".").slice(0, 2).join(".");

/**
 * One completed game's effect on the saved state. Pure, so the rules are
 * testable without storage or the native module.
 * `result` is the player's: "win" or "loss".
 * Returns {state, ask}: the state to save, and whether to request a review.
 */
export function nextReviewState(saved, release, result) {
  const sameRelease =
    saved && saved.release === release && typeof saved.completedGames === "number";
  const state = sameRelease
    ? { release, completedGames: saved.completedGames, requested: Boolean(saved.requested) }
    : { release, completedGames: 0, requested: false };

  state.completedGames += 1;
  const due = state.completedGames >= GAMES_BEFORE_REVIEW_ASK;
  const goodMoment = result !== "loss" || state.completedGames >= REVIEW_ASK_DEADLINE;
  const ask = !state.requested && due && goodMoment;
  if (ask) state.requested = true;
  return { state, ask };
}

// Whether the prompt has been asked on this release — the gate for
// full-screen ads (src/ads.js).
let askedThisRelease = false;
export const reviewAskedThisRelease = () => askedThisRelease;

function requestReviewSoon() {
  // Let the end-of-game moment land first.
  setTimeout(async () => {
    askedThisRelease = true;
    if (!StoreReview) return;
    try {
      if (await StoreReview.isAvailableAsync()) {
        await StoreReview.requestReview();
      }
    } catch {
      // Best-effort everywhere; failure changes nothing.
    }
  }, 1200);
}

function step(saved, result) {
  const { state, ask } = nextReviewState(saved, RELEASE, result);
  if (ask) requestReviewSoon();
  else if (state.requested) askedThisRelease = true;
  saveReviewState(state);
  return state;
}

// Each game-end chains on the last one's result, so rapid game-ends queue
// their read-modify-writes instead of racing the load. The saved state is
// read at launch rather than at the first game's end, so an ask from an
// earlier session on this release opens the gate for ads straight away.
let latest = loadReviewState().then(
  saved => {
    if (saved && saved.release === RELEASE && saved.requested) askedThisRelease = true;
    return saved;
  },
  () => null
);

/** Call once per finished game with the player's result: "win" or "loss". */
export function recordGameComplete(result) {
  latest = latest.then(
    (saved) => step(saved, result),
    () => step(null, result),
  );
}
