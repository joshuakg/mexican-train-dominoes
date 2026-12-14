import React from "react";
import { Alert } from "react-native";
import TestRenderer, { act } from "react-test-renderer";
import { ThemeProvider } from "styled-components/native";
import { SettingsStore, StatsStore, withStores } from "../stores";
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
const mount = (Screen, props, theme = paper, saved) => {
  const Root = withStores(() => (
    <ThemeProvider theme={theme}>
      <Screen {...props} />
    </ThemeProvider>
  ));
  let tree;
  act(() => {
    tree = TestRenderer.create(<Root saved={saved} />);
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
  test("changes the mode and vibration", async () => {
    const tree = mount(Settings, { onClose: () => {} });
    await settled();
    expect(SettingsStore.state).toEqual({ appearance: "system", haptics: true });
    press(tree, "Dark");
    press(tree, "Off");
    expect(SettingsStore.state).toEqual({ appearance: "dark", haptics: false });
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
