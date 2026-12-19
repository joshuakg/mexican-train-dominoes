import React from "react";
import { Alert } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { ThemeProvider } from "styled-components/native";
import { newGame, nextRound, seededRandom } from "../mexicanTrain";
import { GameStore, OPPONENT_DELAY_MS, SettingsStore, StatsStore, YOU, withStores } from "../stores";
import { night, paper } from "../theme";
import GameScreen from "../components/GameScreen";
import { RESULT_HOLD_MS } from "../components/RoundSummary";
import Settings from "../components/Settings";

// A smoke test of the table and its two sheets: they mount, and
// taps reach the stores. Not a visual check — a simulator is that — but it
// catches a broken import, a bad prop or a render that throws, which is most
// of what goes wrong between "the tests pass" and "the app opens".

jest.mock("react-native-google-mobile-ads", () => ({
  __esModule: true,
  default: () => ({}),
  AdEventType: {},
  AdsConsent: {},
  InterstitialAd: {},
  MaxAdContentRating: {},
  TestIds: {}
}));
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default
);

const mounted = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

// Mounts a screen inside the stores, as App.js does. `saved` is what storage
// would have held. Each store object (SettingsStore, …) reads as the store
// mounted last, so the tests look at state through them.
const mount = (Screen, props, theme = paper, saved, savedGame) => {
  const Root = withStores(() => (
    <ThemeProvider theme={theme}>
      <Screen {...props} />
    </ThemeProvider>
  ));
  let tree;
  act(() => {
    tree = TestRenderer.create(<Root saved={saved} savedGame={savedGame} />);
  });
  mounted.push(tree);
  return tree;
};

// TouchableOpacity renders as nested components carrying the same props;
// the first match is the outermost.
const button = (tree, label) =>
  tree.root.findAll(
    n => n.props.accessibilityLabel === label && typeof n.props.onPress === "function"
  )[0];
const press = (tree, label) => act(() => button(tree, label).props.onPress());
// The settings sheet asks the ad SDK whether a privacy row is due, and the
// answer lands after the first render; let it.
const settled = () => act(async () => {});
const texts = tree =>
  tree.root.findAll(n => typeof n.props.children === "string").map(n => n.props.children);

describe("the table", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const buttons = (tree, pattern) =>
    tree.root.findAll(
      n => pattern.test(n.props.accessibilityLabel || "") && typeof n.props.onPress === "function"
    );

  // Plays the round on the table through the screen: the person's turns by
  // tapping a raised tile and then a train, or Draw and Pass; the computer's
  // by letting its timer run.
  const playRound = tree => {
    for (let i = 0; i < 3000 && GameStore.state.game.status === "playing"; i++) {
      if (GameStore.state.game.turn !== YOU) {
        act(() => jest.advanceTimersByTime(OPPONENT_DELAY_MS));
        continue;
      }
      const [tile] = buttons(tree, /, can be played$/);
      if (tile) {
        act(() => tile.props.onPress());
        act(() => buttons(tree, /^Play on /)[0].props.onPress());
      } else if (button(tree, "Draw a tile")) {
        press(tree, "Draw a tile");
      } else {
        press(tree, "Pass");
      }
    }
  };

  test("opening it with no game deals one", () => {
    const tree = mount(GameScreen);
    expect(GameStore.state.game.status).toBe("playing");
    expect(texts(tree)).toContain("Round 1 of 13");
    expect(texts(tree)).toContain("Mexican");
  });

  test.each([
    ["paper", paper, "pips"],
    ["paper", paper, "colours"],
    ["night", night, "numbers"]
  ])("a round plays through by taps, in %s with %s", (name, theme, tileFace) => {
    const savedGame = { game: newGame(4, seededRandom(7)) };
    const tree = mount(GameScreen, {}, theme, { tileFace }, savedGame);
    playRound(tree);
    const { game } = GameStore.state;
    expect(game.status).toBe("roundOver");
    expect(texts(tree)).toContain("Lowest total wins");
    expect(buttons(tree, /, can be played$/)).toHaveLength(0);
    // A tap meant for a tile, landing as the round ends, deals nothing.
    expect(button(tree, "Deal round 2")).toBeUndefined();
    act(() => jest.advanceTimersByTime(RESULT_HOLD_MS));
    press(tree, "Deal round 2");
    expect(GameStore.state.game.round).toBe(1);
    expect(GameStore.state.game.status).toBe("playing");
    expect(button(tree, "Deal round 2")).toBeUndefined();
  });

  test("a tile is picked up, then put down, without moving", () => {
    const game = newGame(4, seededRandom(7));
    const tree = mount(GameScreen, {}, paper, undefined, { game });
    for (let i = 0; i < 200 && GameStore.state.game.turn !== YOU; i++) {
      act(() => jest.advanceTimersByTime(OPPONENT_DELAY_MS));
    }
    const before = GameStore.state.game;
    const [tile] = buttons(tree, /, can be played$/);
    expect(buttons(tree, /^Play on /)).toHaveLength(0);
    act(() => tile.props.onPress());
    expect(buttons(tree, /^Play on /).length).toBeGreaterThan(0);
    act(() => buttons(tree, /, selected$/)[0].props.onPress());
    expect(buttons(tree, /^Play on /)).toHaveLength(0);
    expect(GameStore.state.game).toBe(before);
  });

  test("New game deals only on Deal, for the number of opponents chosen", () => {
    const game = newGame(4, seededRandom(7));
    const tree = mount(GameScreen, {}, paper, undefined, { game });
    press(tree, "New game");
    expect(texts(tree)).toContain("This ends the game in progress.");
    press(tree, "1 opponent");
    expect(GameStore.state).toEqual({ opponents: 3, game });
    press(tree, "Cancel");
    expect(button(tree, "Deal")).toBeUndefined();
    expect(GameStore.state).toEqual({ opponents: 3, game });

    press(tree, "New game");
    press(tree, "2 opponents");
    press(tree, "Deal");
    expect(button(tree, "Deal")).toBeUndefined();
    expect(GameStore.state.opponents).toBe(2);
    expect(GameStore.state.game.players).toBe(3);
    expect(GameStore.state.game.round).toBe(0);
  });

  test("the computer players wait while a sheet is open", async () => {
    const game = newGame(4, seededRandom(7));
    const tree = mount(GameScreen, {}, paper, undefined, { game });
    // Whoever holds the engine leads; make sure it is a computer player.
    if (GameStore.state.game.turn === YOU) return;
    press(tree, "Settings");
    await settled();
    act(() => jest.advanceTimersByTime(OPPONENT_DELAY_MS * 3));
    expect(GameStore.state.game).toEqual(game);
    press(tree, "Done");
    act(() => jest.advanceTimersByTime(OPPONENT_DELAY_MS));
    expect(GameStore.state.game).not.toEqual(game);
  });

  test("a finished game offers a new one, through the sheet", () => {
    // The thirteenth round, dealt and ready to play.
    const random = seededRandom(7);
    let game = newGame(2, random);
    for (let round = 1; round < 13; round++) {
      game = nextRound({ ...game, status: "roundOver" }, random);
    }
    const tree = mount(GameScreen, {}, paper, { opponents: 1 }, { game });
    expect(texts(tree)).toContain("Round 13 of 13");
    playRound(tree);
    expect(GameStore.state.game.status).toBe("gameOver");
    expect(texts(tree)).toContain("Final scores");
    act(() => jest.advanceTimersByTime(RESULT_HOLD_MS));
    const [summary] = buttons(tree, /^New game$/).slice(-1);
    act(() => summary.props.onPress());
    expect(texts(tree)).not.toContain("This ends the game in progress.");
    press(tree, "Deal");
    expect(GameStore.state.game.status).toBe("playing");
    expect(GameStore.state.game.round).toBe(0);
  });
});

test("the header shows the round and its engine", () => {
  const game = newGame(4, seededRandom(7));
  const tree = mount(GameScreen, {}, paper, undefined, { game });
  expect(texts(tree)).toContain("Round 1 of 13");
  expect(
    tree.root.findAll(n => n.props.accessibilityLabel === `Engine: double ${game.engine}`).length
  ).toBeGreaterThan(0);
});

test("the gear opens the settings sheet, and Done closes it", async () => {
  const tree = mount(GameScreen);
  expect(button(tree, "Done")).toBeUndefined();
  press(tree, "Settings");
  await settled();
  expect(button(tree, "Done")).toBeDefined();
  press(tree, "Done");
  expect(button(tree, "Done")).toBeUndefined();
});

describe("the settings sheet", () => {
  test("changes the mode, the tiles and vibration", async () => {
    const tree = mount(Settings, { onClose: () => {} });
    await settled();
    expect(SettingsStore.state).toEqual({ appearance: "system", haptics: true, tileFace: "pips" });
    press(tree, "Dark");
    press(tree, "Colors");
    expect(SettingsStore.state.tileFace).toBe("colours");
    press(tree, "Numbers");
    press(tree, "Off");
    expect(SettingsStore.state).toEqual({ appearance: "dark", haptics: false, tileFace: "numbers" });
  });

  test("resets the statistics only once confirmed", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const tree = mount(Settings, { onClose: () => {} }, paper, { stats: { played: 5, won: 2 } });
    await settled();
    press(tree, "Reset statistics");
    expect(StatsStore.state.stats).toEqual({ played: 5, won: 2 });
    const [, , buttons] = alert.mock.calls[0];
    act(() => buttons.find(b => b.style === "destructive").onPress());
    expect(StatsStore.state.stats).toEqual({ played: 0, won: 0 });
    alert.mockRestore();
  });

  test("shows the games won", async () => {
    const tree = mount(Settings, { onClose: () => {} }, paper, { stats: { played: 5, won: 2 } });
    await settled();
    expect(texts(tree)).toContain("Won 2 of 5 games");
  });

  test("has a privacy policy row", async () => {
    const tree = mount(Settings, { onClose: () => {} });
    await settled();
    expect(button(tree, "Privacy policy")).toBeDefined();
  });
});
