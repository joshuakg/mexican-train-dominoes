import { nextReviewState, GAMES_BEFORE_REVIEW_ASK, REVIEW_ASK_DEADLINE } from "../review";

// Plays `n` completed games on `release`, starting from `saved`; returns the
// final state and the game numbers (1-based) on which a review was requested.
// `results` gives the player's result for each game (1-based, by default all
// wins); games past its end repeat its last entry.
function play(saved, release, n, results = ["win"]) {
  let state = saved;
  const asked = [];
  for (let game = 1; game <= n; game++) {
    const result = results[Math.min(game, results.length) - 1];
    const next = nextReviewState(state, release, result);
    state = next.state;
    if (next.ask) asked.push(game);
  }
  return { state, asked };
}

describe("rating prompt", () => {
  test("a fresh install is asked once, on the third game", () => {
    const { asked } = play(null, "1.0", 20);
    expect(asked).toEqual([GAMES_BEFORE_REVIEW_ASK]);
  });

  test("never asks twice within one release, across launches", () => {
    const first = play(null, "1.0", 5);
    // A relaunch reloads whatever was saved.
    const relaunch = play(JSON.parse(JSON.stringify(first.state)), "1.0", 20);
    expect(relaunch.asked).toEqual([]);
  });

  test("a new release asks again, after three games on it", () => {
    const old = play(null, "1.0", 10).state;
    const { asked, state } = play(old, "1.1", 10);
    expect(asked).toEqual([GAMES_BEFORE_REVIEW_ASK]);
    expect(state.release).toBe("1.1");
  });

  test("an unfinished count carries on within the release", () => {
    const partway = play(null, "1.0", 2).state;
    expect(play(partway, "1.0", 5).asked).toEqual([GAMES_BEFORE_REVIEW_ASK - 2]);
  });

  test("state with no release counts as an older release", () => {
    const legacy = { completedGames: 37, requested: true };
    expect(play(legacy, "1.0", 10).asked).toEqual([GAMES_BEFORE_REVIEW_ASK]);
  });

  test("never asks right after a loss; waits for a win", () => {
    // Third game lost, fourth won: asked on the fourth.
    expect(play(null, "1.1", 10, ["win", "win", "loss", "win"]).asked).toEqual([4]);
  });

  test("a losing streak is still asked, at the deadline", () => {
    expect(play(null, "1.1", 20, ["loss"]).asked).toEqual([REVIEW_ASK_DEADLINE]);
  });

  test("the deadline is never before the first ask", () => {
    expect(GAMES_BEFORE_REVIEW_ASK).toBeLessThanOrEqual(REVIEW_ASK_DEADLINE);
  });

  test("malformed saved state is treated as a fresh install", () => {
    for (const saved of [undefined, "junk", 7, { release: "1.0", completedGames: "3" }]) {
      expect(play(saved, "1.0", 10).asked).toEqual([GAMES_BEFORE_REVIEW_ASK]);
    }
  });
});

// The gate src/ads.js checks before any full-screen ad.
describe("reviewAskedThisRelease", () => {
  test("turns true only once the ask has actually fired, after the game ends", async () => {
    let review;
    jest.isolateModules(() => {
      review = require("../review");
    });
    const settle = () => new Promise(resolve => setTimeout(resolve, 20));
    await settle();
    expect(review.reviewAskedThisRelease()).toBe(false);
    for (let k = 0; k < GAMES_BEFORE_REVIEW_ASK; k++) review.recordGameComplete("win");
    await settle();
    // Decided, but not yet shown: the dialog waits 1.2 s, and until then a
    // quick "Play again" mustn't put an ad in front of it.
    expect(review.reviewAskedThisRelease()).toBe(false);
    await new Promise(resolve => setTimeout(resolve, 1300));
    expect(review.reviewAskedThisRelease()).toBe(true);
  });
});
