import { useMemo } from "react";
import { setupStore } from "@shipt/osmosis";
import { setHapticsEnabled } from "../haptics";
import { validSaved } from "./saved";
import { useLiveState } from "./useLiveState";

// The settings sheet's choices, all saved (stores/index.js). On its own,
// apart from the game, so that a move never redraws what depends on the
// theme.
const useSettingsStore = ({ saved }) => {
  const [state, , set] = useLiveState(() => {
    const { appearance, haptics } = validSaved(saved);
    return { appearance, haptics };
  });

  // haptics.js can't read a store (the game store will import it), so the
  // preference is pushed in. Setting a boolean costs less than checking
  // whether it changed.
  setHapticsEnabled(state.haptics);

  const actions = useMemo(
    () => ({
      /** The Mode: "system" (shown as Automatic), "light" or "dark". */
      setAppearance: appearance => set({ appearance }),
      setHaptics: haptics => {
        setHapticsEnabled(Boolean(haptics));
        set({ haptics: Boolean(haptics) });
      }
    }),
    [set]
  );

  return useMemo(() => ({ state, ...actions }), [state, actions]);
};

export const SettingsStore = setupStore(useSettingsStore);
