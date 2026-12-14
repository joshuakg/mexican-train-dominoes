// Persistence, all of it best-effort. AsyncStorage is a native module, so the
// require is guarded for environments without it (Jest) and every call is
// wrapped — a failed read means defaults, a failed write means the next
// session forgets, and neither may ever surface to the player.

let AsyncStorage = null;
try {
  AsyncStorage = require("@react-native-async-storage/async-storage").default;
} catch {
  // Not available — loads return null, saves do nothing.
}

// Screenshot builds (see ADS_DISABLED in src/ads.js) get no persistence at
// all: the capture scripts assume a fresh install, and a restored session —
// or a review-prompt counter accumulating across capture runs until the
// rating dialog fires mid-shot — would wreck the choreography. Same env flag, checked directly so this file stays free of
// the ad SDK import.
if (process.env.EXPO_PUBLIC_HIDE_ADS === "1") {
  AsyncStorage = null;
}

const SETTINGS_KEY = "mt:settings:v1";
const REVIEW_KEY = "mt:review:v1";

async function load(key) {
  if (!AsyncStorage) return null;
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(key, value) {
  if (!AsyncStorage) return;
  try {
    AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {});
  } catch {
    // Nothing to do — see the header.
  }
}

/** The player's settings and statistics — what stores/index.js saves. */
export const loadPersisted = () => load(SETTINGS_KEY);
export const savePersisted = slice => save(SETTINGS_KEY, slice);

// The game in progress gets its own key when there is one to save, as in
// minesweeper-mobile: it changes on every move, and shouldn't rewrite the
// settings each time.

/** The rating prompt's memory: {release, completedGames, requested} — see review.js. */
export const loadReviewState = () => load(REVIEW_KEY);
export const saveReviewState = state => save(REVIEW_KEY, state);
