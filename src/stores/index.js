import React, { useEffect, useRef } from "react";
import { StoreProvider } from "@shipt/osmosis";
import { savePersisted } from "../storage";
import { SettingsStore } from "./settings.store";
import { StatsStore } from "./stats.store";

export { SettingsStore, StatsStore };

// Writes what the app keeps between launches (storage.js): the settings and
// the statistics, whenever they actually change. The JSON string doubles as
// the cheap change detector.
//
// Every field here must also be checked in validSaved (saved.js), or it
// silently resets every launch.
const SaveState = () => {
  const { appearance, haptics } = SettingsStore.useStore().state;
  const { stats } = StatsStore.useStore().state;
  const slice = { appearance, haptics, stats };
  const json = JSON.stringify(slice);
  // What the stores started from is what was loaded: nothing to write yet.
  const lastSaved = useRef(json);
  useEffect(() => {
    if (json !== lastSaved.current) {
      lastSaved.current = json;
      savePersisted(slice);
    }
  });
  return null;
};

/**
 * Wraps the app (or a screen under test) in the stores. The wrapped
 * component takes a `saved` prop — what storage.js loaded, or nothing — and
 * each store starts from the part that passes its checks.
 *
 * The game store goes last when it exists: it will read the ones above it.
 */
export const withStores = Component => {
  const WithSaving = props => (
    <>
      <SaveState />
      <Component {...props} />
    </>
  );
  // A new array each time: StoreProvider reverses the one it is given.
  return StoreProvider([SettingsStore.Provider, StatsStore.Provider], WithSaving);
};
