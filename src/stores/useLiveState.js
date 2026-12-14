import { useMemo, useRef, useState } from "react";

// State for a store, with a way to read it that is never stale.
//
// A store's functions are created once, so memoised components that take
// them as props (the tiles in a hand, say) keep the same onPress for the
// life of the app. That rules out reading
// state from the render they were created in. `get()` returns the latest
// state instead — including a change made a moment ago in the same event,
// before React has rendered it — and `set(patch)` merges a change in.
export const useLiveState = initial => {
  const [state, setState] = useState(initial);
  const live = useRef(state);
  const access = useMemo(
    () => ({
      get: () => live.current,
      set: patch => {
        const next = { ...live.current, ...patch };
        live.current = next;
        setState(next);
      }
    }),
    []
  );
  return [state, access.get, access.set];
};
