import React from "react";
import { Alert } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { ThemeProvider } from "styled-components/native";
import { newGame, seededRandom } from "../mexicanTrain";
import { GameStore, OPPONENT_DELAY_MS, SettingsStore, StatsStore, YOU, withStores } from "../stores";
import { night, paper } from "../theme";
import GameScreen from "../components/GameScreen";
import StartScreen from "../components/StartScreen";
import Settings from "../components/Settings";

// A smoke test of the two screens and the settings sheet: they mount, and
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

const navigation = () => ({
  navigate: jest.fn(),
  goBack: jest.fn(),
  addListener: jest.fn(() => () => {})
});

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

describe.each([
  ["paper", paper],
  ["night", night]
])("in %s", (name, theme) => {
  test("the start screen opens the game", () => {
    const nav = navigation();
    const tree = mount(StartScreen, { navigation: nav }, theme);
    expect(texts(tree)).toContain("Mexican Train");
    expect(texts(tree)).toContain("Not played yet");
    press(tree, "Play. Not played yet");
    expect(nav.navigate).toHaveBeenCalledWith("Game");
  });

  test("the game screen mounts, and goes back", () => {
    const nav = navigation();
    const tree = mount(GameScreen, { navigation: nav }, theme);
    press(tree, "Back");
    expect(nav.goBack).toHaveBeenCalled();
  });
});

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
    const tree = mount(GameScreen, { navigation: navigation() });
    expect(GameStore.state.game.status).toBe("playing");
    expect(texts(tree)).toContain("Round 1 of 13");
    expect(texts(tree)).toContain("Mexican");
  });

  test.each([
    ["paper", paper, "pips"],
    ["night", night, "numbers"]
  ])("a round plays through by taps, in %s with %s", (name, theme, tileFace) => {
    const savedGame = { game: newGame(4, seededRandom(7)) };
    const tree = mount(GameScreen, { navigation: navigation() }, theme, { tileFace }, savedGame);
    playRound(tree);
    const { game } = GameStore.state;
    expect(game.status).toBe("roundOver");
    expect(texts(tree)).toContain("This round");
    press(tree, "Deal round 2");
    expect(GameStore.state.game.round).toBe(1);
    expect(GameStore.state.game.status).toBe("playing");
    expect(button(tree, "Deal round 2")).toBeUndefined();
  });

  test("a tile is picked up, then put down, without moving", () => {
    const game = newGame(4, seededRandom(7));
    const tree = mount(GameScreen, { navigation: navigation() }, paper, undefined, { game });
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

  test("a new game is dealt only once confirmed", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const tree = mount(GameScreen, { navigation: navigation() });
    const before = GameStore.state.game;
    press(tree, "New game");
    expect(GameStore.state.game).toBe(before);
    const [, , choices] = alert.mock.calls[0];
    act(() => choices.find(b => b.style === "destructive").onPress());
    expect(GameStore.state.game).not.toBe(before);
    alert.mockRestore();
  });
});

describe("the start screen's opponents", () => {
  test("the number chosen is what the next game is dealt for", () => {
    const nav = navigation();
    const tree = mount(StartScreen, { navigation: nav });
    expect(GameStore.state.opponents).toBe(3);
    press(tree, "1 opponent");
    expect(GameStore.state).toEqual({ opponents: 1, game: null });
    press(tree, "Play. Not played yet");
    expect(GameStore.state.game.players).toBe(2);
    expect(nav.navigate).toHaveBeenCalledWith("Game");
  });

  test("a game in progress is continued, whatever number is chosen", () => {
    const nav = navigation();
    const game = newGame(4, seededRandom(7));
    const tree = mount(StartScreen, { navigation: nav }, paper, undefined, { game });
    press(tree, "2 opponents");
    press(tree, "Continue. Round 1 of 13");
    expect(GameStore.state.game).toEqual(game);
    expect(nav.navigate).toHaveBeenCalledWith("Game");
  });

  test("New game replaces a game in progress only once confirmed", () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
    const nav = navigation();
    const game = newGame(4, seededRandom(7));
    const tree = mount(StartScreen, { navigation: nav }, paper, undefined, { game });
    press(tree, "2 opponents");
    press(tree, "New game");
    expect(GameStore.state.game.players).toBe(4);
    expect(nav.navigate).not.toHaveBeenCalled();
    const [, , choices] = alert.mock.calls[0];
    act(() => choices.find(b => b.style === "destructive").onPress());
    expect(GameStore.state.game.players).toBe(3);
    expect(nav.navigate).toHaveBeenCalledWith("Game");
    alert.mockRestore();
  });

  test("there is no New game button without a game in progress", () => {
    const tree = mount(StartScreen, { navigation: navigation() });
    expect(button(tree, "New game")).toBeUndefined();
  });
});

test("the start screen shows a saved record", () => {
  const tree = mount(StartScreen, { navigation: navigation() }, paper, {
    stats: { played: 5, won: 2 }
  });
  expect(texts(tree)).toContain("Won 2 of 5");
});

test("the gear opens the settings sheet, and Done closes it", async () => {
  const tree = mount(StartScreen, { navigation: navigation() });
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

  test("has no privacy policy row until the page exists", async () => {
    const tree = mount(Settings, { onClose: () => {} });
    await settled();
    expect(button(tree, "Privacy policy")).toBeUndefined();
  });
});
