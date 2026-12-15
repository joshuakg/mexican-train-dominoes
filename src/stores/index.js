import React, { useEffect, useRef } from "react";
import { StoreProvider } from "@shipt/osmosis";
import { saveGame, savePersisted } from "../storage";
import { GameStore, YOU } from "./game.store";
import { gameToSave } from "./saved";
import { SettingsStore } from "./settings.store";
import { StatsStore } from "./stats.store";

export { GameStore, SettingsStore, StatsStore, YOU };
export { OPPONENT_DELAY_MS, useOpponentTurns } from "./useOpponentTurns";

// Writes what the app keeps between launches, under two keys (storage.js).
//
// - The settings, the number of opponents and the statistics, whenever they
//   actually change. The JSON string doubles as the cheap change detector,
//   so a move in the game, which leaves it identical, costs no write.
// - The game in progress, whenever it changes: every tile, draw and pass.
//   On its own so a move doesn't rewrite the settings.
//
// Every field here must also be checked in validSaved or validSavedGame
// (saved.js), or it silently resets every launch.
const SaveState = () => {
  const { appearance, haptics, tileFace } = SettingsStore.useStore().state;
  const { stats } = StatsStore.useStore().state;
  const { opponents, game } = GameStore.useStore().state;
  const slice = { appearance, haptics, tileFace, opponents, stats };
  const json = JSON.stringify(slice);
  // What the stores started from is what was loaded: nothing to write yet.
  const lastSaved = useRef(json);
  const lastGame = useRef(game);
  useEffect(() => {
    if (json !== lastSaved.current) {
      lastSaved.current = json;
      savePersisted(slice);
    }
    if (game !== lastGame.current) {
      lastGame.current = game;
      saveGame(gameToSave(game));
    }
  });
  return null;
};

/**
 * Wraps the app (or a screen under test) in the three stores. The wrapped
 * component takes `saved` and `savedGame` props — what storage.js loaded,
 * or nothing — and each store starts from the part that passes its checks.
 *
 * Order matters: the game store reads the statistics store above it.
 */
export const withStores = Component => {
  const WithSaving = props => (
    <>
      <SaveState />
      <Component {...props} />
    </>
  );
  // A new array each time: StoreProvider reverses the one it is given.
  return StoreProvider(
    [SettingsStore.Provider, StatsStore.Provider, GameStore.Provider],
    WithSaving
  );
};
