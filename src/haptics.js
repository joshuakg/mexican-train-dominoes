// Haptic feedback for moves and game ends.
//
// expo-haptics is a native module, so everything here is best-effort: the
// require is guarded for environments without it (Jest), and every call is
// wrapped because a simulator or a device with no haptic engine rejects.
// Android maps these to the system vibrator with no extra wiring.

let Haptics = null;
try {
  Haptics = require("expo-haptics");
} catch {
  // Not available — every function below becomes a no-op.
}

const attempt = fn => {
  try {
    const result = fn();
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch {
    // No haptic engine. The game plays on in silence.
  }
};

// The settings-sheet switch. This module cannot read the settings store (the
// game store imports from here, so an import back would cycle); instead the
// settings store pushes the preference in.
let enabled = true;
export const setHapticsEnabled = value => {
  enabled = Boolean(value);
};

/** A light tick: a control changing, a tile going down. */
export const tapFeedback = () => {
  if (!Haptics || !enabled) return;
  attempt(() => Haptics.selectionAsync());
};

/**
 * The end-of-game thud. `result` is "win" or "loss"; anything else gets the
 * warning buzz.
 */
export const gameOverFeedback = result => {
  if (!Haptics || !enabled) return;
  const type =
    result === "win"
      ? Haptics.NotificationFeedbackType.Success
      : result === "loss"
        ? Haptics.NotificationFeedbackType.Error
        : Haptics.NotificationFeedbackType.Warning;
  attempt(() => Haptics.notificationAsync(type));
};
