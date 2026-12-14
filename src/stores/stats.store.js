import { useMemo } from "react";
import { setupStore } from "@shipt/osmosis";
import { freshStats, recordResult, validSaved } from "./saved";
import { useLiveState } from "./useLiveState";

// The player's statistics, saved (stores/index.js). The game store will
// report each game's end here; the sums are in saved.js.
const useStatsStore = ({ saved }) => {
  const [state, get, set] = useLiveState(() => ({ stats: validSaved(saved).stats }));

  const actions = useMemo(
    () => ({
      /** A game just ended: `won` is whether the player won it. */
      recordResult: won => set({ stats: recordResult(get().stats, won) }),
      /** The settings sheet confirms before calling this. */
      resetStats: () => set({ stats: freshStats() })
    }),
    [get, set]
  );

  return useMemo(() => ({ state, ...actions }), [state, actions]);
};

export const StatsStore = setupStore(useStatsStore);
