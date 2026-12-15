// The two themes, carried over from minesweeper-mobile's Modern style (the
// December 2026 design hand-off there): Paper (light) and Night (dark).
//
// - Paper: warm neutral, soft raised cards.
// - Night: dark slate.
//
// Every colour and font in the app comes through these tokens via
// styled-components' ThemeProvider — nothing else may hard-code one.
// app.config.js repeats both backgrounds for the splash screen.
//
// `table` is the game's own look (the December 2026 table design): the train
// rows, the dominoes and the one accent, which marks whose turn it is and a
// double waiting to be covered. The tiles are ivory in both themes, so one
// set of pip colours serves both; src/tests/theme.test.js checks each reads
// on a tile's face, and that a tile stands out from what it lies on.
//
// `raised` is how cards and buttons stand up: a face on a hard drop edge, with
// an optional top highlight. `hero` is the start screen's play panel, and
// `chip` a small readout on it.
//
// Fonts are custom (Google Fonts, loaded in App.js), and a custom font has
// one family per weight — fontWeight doesn't pick a weight on Android — so
// text sets `fonts.<weight>` instead of a font-weight.

const outfit = {
  regular: "Outfit_400Regular",
  medium: "Outfit_500Medium",
  semibold: "Outfit_600SemiBold",
  bold: "Outfit_700Bold",
  extrabold: "Outfit_800ExtraBold"
};

const inter = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extrabold: "Inter_800ExtraBold"
};

// One colour per number, blank to twelve. Colour is a second cue only: the
// pips or the numeral carry the value.
const pips = [
  "#2A2620",
  "#1D66A7",
  "#2A712E",
  "#BC2626",
  "#7A4E2D",
  "#0A6E7A",
  "#925600",
  "#AD1457",
  "#5E35B1",
  "#455A64",
  "#AF3B0A",
  "#00695C",
  "#2A2620"
];

export const paper = {
  name: "paper",
  dark: false,
  fonts: { ...outfit, counter: outfit.bold },

  background: "#F3EFE6",
  ink: "#2A2620",
  // The hand-off's #6B6458 is 4.45:1 on inkFaint (the unselected pills and
  // the settings rows), so it's a shade darker.
  inkSoft: "#665F54",
  // Icon-button chips, the segment track, quiet buttons.
  inkFaint: "#E7E0D1",
  divider: "rgba(42, 38, 32, 0.2)",
  separator: "rgba(42, 38, 32, 0.1)",
  // Filled controls: the primary button, the selected segment.
  pillSelected: "#2A2620",
  onInk: "#FBF9F4",
  // The settings sheet and tracking prompt, and the start screen's list.
  card: "#FBF9F4",
  cardFill: "#FBF9F4",
  scrim: "rgba(42, 38, 32, 0.45)",
  shadow: "#2A2620",

  raised: { kind: "soft", face: "#FBF9F4", edge: "#DDD4C1", highlight: null, radius: 14 },
  button: { kind: "soft", face: "#E2DAC7", edge: "#C8BDA4", highlight: "#EFE9DC", radius: 12 },
  hero: {
    background: "#2A2620",
    outline: null,
    radius: 18,
    title: "#FBF9F4",
    subtitle: "#D8D2C6",
    readout: { background: "#3D3830", color: "#FBF9F4", outline: null }
  },
  chip: { background: "#E7E0D1", color: "#2A2620", outline: null },
  tray: { background: "#F3EFE6", outline: null },
  table: {
    lane: "#EAE4D6",
    accent: "#B4410E",
    // The face is the hand panel's own colour here, so the line round a
    // tile is what shows it: 3:1 against the lane and the card.
    tile: { face: "#FBF9F4", line: "#857B67", divider: "rgba(42, 38, 32, 0.3)" },
    pips
  }
};

export const night = {
  name: "night",
  dark: true,
  fonts: { ...inter, counter: inter.bold },

  background: "#14181F",
  ink: "#E6E8EB",
  inkSoft: "#9AA3AF",
  inkFaint: "#222831",
  divider: "rgba(230, 232, 235, 0.2)",
  separator: "rgba(230, 232, 235, 0.08)",
  pillSelected: "#E6E8EB",
  onInk: "#14181F",
  card: "#1B2029",
  cardFill: "#1B2029",
  scrim: "rgba(0, 0, 0, 0.6)",
  shadow: "#000000",

  raised: { kind: "soft", face: "#1F252E", edge: "#0A0D11", highlight: "#2C3440", radius: 14 },
  button: { kind: "soft", face: "#2C3440", edge: "#0A0D11", highlight: "#3D4756", radius: 12 },
  hero: {
    background: "#E6E8EB",
    outline: null,
    radius: 18,
    title: "#14181F",
    subtitle: "#454C57",
    readout: { background: "#CDD1D7", color: "#14181F", outline: null }
  },
  chip: { background: "#2C3440", color: "#E6E8EB", outline: null },
  tray: { background: "#14181F", outline: null },
  table: {
    lane: "#1F252E",
    accent: "#F2A65A",
    tile: { face: "#ECE8DE", line: "#05070A", divider: "rgba(42, 38, 32, 0.3)" },
    pips
  }
};

export const THEMES = { light: paper, dark: night };

/**
 * The theme to draw with: the chosen mode — "system" (shown as Automatic)
 * follows the device. `scheme` is useColorScheme()'s answer; no answer reads
 * as light.
 */
export const themeFor = ({ appearance }, scheme) =>
  (appearance === "system" ? scheme : appearance) === "dark" ? night : paper;
