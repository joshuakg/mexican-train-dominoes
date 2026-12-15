import React, { memo } from "react";
import { Text, View } from "react-native";
import { useTheme } from "styled-components/native";

// One domino: two square halves, each showing its number as pips or as a
// numeral (the Tiles setting). Plain views styled inline and memoised, not
// styled-components: a table shows forty or more of them, and most don't
// change on a move.
//
// `tile` is drawn in the order given — left to right, or top to bottom when
// `upright` — so a train passes its tiles as laid and the hand passes the
// higher number first. `half` is the side of one half in points; the tile is
// that plus its line all round.

// Where the pips sit in a half, as percentages: the usual patterns to nine,
// then three columns of four for ten to twelve.
const L = 24;
const C = 50;
const R = 76;
const ROWS3 = [22, 50, 78];
const ROWS4 = [16, 39, 61, 84];
const sides = rows => rows.flatMap(y => [[L, y], [R, y]]);
const SPOTS = [
  [],
  [[C, 50]],
  [[L, 22], [R, 78]],
  [[L, 22], [C, 50], [R, 78]],
  [[L, 22], [R, 22], [L, 78], [R, 78]],
  [[L, 22], [R, 22], [C, 50], [L, 78], [R, 78]],
  sides(ROWS3),
  [...sides(ROWS3), [C, 50]],
  [...sides(ROWS3), [C, 22], [C, 78]],
  ROWS3.flatMap(y => [[L, y], [C, y], [R, y]]),
  [...sides(ROWS4), [C, 16], [C, 84]],
  [...sides(ROWS4), [C, 16], [C, 50], [C, 84]],
  ROWS4.flatMap(y => [[L, y], [C, y], [R, y]])
];

/** The line round a tile, and the thicker one under it. */
export const TILE_LINE = 1.5;
export const TILE_EDGE = 3.5;

/** How wide an upright tile is, line included, for a given half. */
export const uprightWidth = half => half + TILE_LINE * 2;

const Half = ({ n, half, face, color, fontFamily }) => {
  if (face === "numbers") {
    return (
      <View style={{ width: half, height: half, justifyContent: "center", alignItems: "center" }}>
        <Text
          allowFontScaling={false}
          style={{ fontSize: half * 0.62, lineHeight: half * 0.8, fontFamily, color }}
        >
          {n}
        </Text>
      </View>
    );
  }
  const r = half * 0.085;
  return (
    <View style={{ width: half, height: half }}>
      {SPOTS[n].map(([x, y]) => (
        <View
          key={`${x}-${y}`}
          style={{
            position: "absolute",
            left: (x / 100) * half - r,
            top: (y / 100) * half - r,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            backgroundColor: color
          }}
        />
      ))}
    </View>
  );
};

const Domino = ({ tile, half, upright = false, face = "pips", label }) => {
  const theme = useTheme();
  const { tile: look, pips } = theme.table;
  const divider = upright
    ? { left: 3, right: 3, top: half - 0.5, height: 1 }
    : { top: 3, bottom: 3, left: half - 0.5, width: 1 };
  return (
    <View
      accessible={Boolean(label)}
      accessibilityLabel={label}
      style={{
        flexDirection: upright ? "column" : "row",
        backgroundColor: look.face,
        borderRadius: 6,
        borderWidth: TILE_LINE,
        borderBottomWidth: TILE_EDGE,
        borderColor: look.line
      }}
    >
      {tile.map((n, i) => (
        <Half
          key={i}
          n={n}
          half={half}
          face={face}
          color={pips[n]}
          fontFamily={theme.fonts.bold}
        />
      ))}
      <View
        pointerEvents="none"
        style={{ position: "absolute", backgroundColor: look.divider, ...divider }}
      />
    </View>
  );
};

// A tile is a fresh array after a save and load, so compare its numbers.
export default memo(
  Domino,
  (a, b) =>
    a.tile[0] === b.tile[0] &&
    a.tile[1] === b.tile[1] &&
    a.half === b.half &&
    a.upright === b.upright &&
    a.face === b.face &&
    a.label === b.label
);
