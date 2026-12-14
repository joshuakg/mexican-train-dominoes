// What the app keeps between launches, and the checks it goes through on
// the way back in. Pure functions, so the tests can cover them without
// mounting anything; the stores (settings, stats) hold the state.
//
// One object under one key (storage.js): { appearance, haptics, stats }.
// Once a version has shipped, keep reading the shape it wrote.
//
// A game in progress will be a second object under its own key, because it
// is written on every move — see minesweeper-mobile's validSavedGame.

// Games finished and games won. What else is worth keeping (lowest score,
// rounds won) depends on the rules 1.0.0 settles on.
export const freshStats = () => ({ played: 0, won: 0 });

// Saved statistics, kept only when every number makes sense; anything else
// in storage starts again from zero.
const validStats = s => {
  if (!s || typeof s !== "object") return freshStats();
  const counts = [s.played, s.won];
  if (!counts.every(n => Number.isInteger(n) && n >= 0) || s.won > s.played) return freshStats();
  return { played: s.played, won: s.won };
};

/**
 * The saved object with every field checked: a value that fails its check
 * is replaced by its default. Each store starts from this, so a field that
 * is saved (stores/index.js) but not accepted here silently resets on every
 * launch. Add both together.
 */
export const validSaved = saved => {
  const s = saved && typeof saved === "object" ? saved : {};
  return {
    // The theme's Mode: "system" (shown as Automatic) follows the device.
    appearance: ["system", "light", "dark"].includes(s.appearance) ? s.appearance : "system",
    haptics: typeof s.haptics === "boolean" ? s.haptics : true,
    stats: validStats(s.stats)
  };
};

/** A game just finished: count it. */
export const recordResult = (stats, won) => ({
  played: stats.played + 1,
  won: stats.won + (won ? 1 : 0)
});
