import { freshStats, recordResult, validSaved } from "../stores/saved";

// What comes back from storage is checked field by field (stores/saved.js):
// the app must start from sensible values whatever it finds there.

describe("validSaved", () => {
  test("nothing saved gives the defaults", () => {
    const defaults = { appearance: "system", haptics: true, stats: { played: 0, won: 0 } };
    expect(validSaved(null)).toEqual(defaults);
    expect(validSaved(undefined)).toEqual(defaults);
    expect(validSaved("nonsense")).toEqual(defaults);
  });

  test("keeps what passes its checks", () => {
    const saved = { appearance: "dark", haptics: false, stats: { played: 7, won: 3 } };
    expect(validSaved(saved)).toEqual(saved);
  });

  test("replaces each bad field on its own", () => {
    const got = validSaved({ appearance: "neon", haptics: "yes", stats: { played: 4, won: 1 } });
    expect(got).toEqual({ appearance: "system", haptics: true, stats: { played: 4, won: 1 } });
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
