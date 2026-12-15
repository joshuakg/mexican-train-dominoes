import React, { memo } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import styled from "styled-components/native";
import { t } from "../strings";
import Domino, { uprightWidth } from "./Domino";

// The person's tiles: upright, nine to a row, the heaviest first. A tile
// that can be played now sits raised; nothing is dimmed, because the tiles
// that can't be played yet still have to be read to plan with. The one
// picked up is raised and ringed.
//
// Two rows show without scrolling on most phones, which covers eighteen
// tiles; a bigger hand scrolls.

const PER_ROW = 9;
const GAP = 3;
const RAISE = 8;
const MAX_HALF = 44;

/** The half that fits nine upright tiles across `width` points. */
export const handHalf = width =>
  Math.max(
    20,
    Math.min(MAX_HALF, Math.floor((width - GAP * (PER_ROW - 1)) / PER_ROW - uprightWidth(0)))
  );

const Grid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  gap: ${RAISE + 6}px ${GAP}px;
  padding-top: ${RAISE + 4}px;
  padding-bottom: 8px;
`;

const Ring = styled.View`
  position: absolute;
  top: -3px;
  left: -3px;
  right: -3px;
  bottom: -3px;
  border-radius: 9px;
  border-width: 3px;
  border-color: ${p => p.theme.ink};
`;

// `tiles` is [{ tile, index, playable }], already in the order to show;
// `index` is the tile's place in the game's hand, which is what a move needs.
const Hand = ({ tiles, width, selected, face, onPick }) => {
  const half = handHalf(width);
  return (
    <ScrollView showsVerticalScrollIndicator={false}>
      <Grid>
        {tiles.map(({ tile, index, playable }) => {
          const isSelected = index === selected;
          const key = isSelected ? "tileSelected" : playable ? "tilePlayable" : "tileLabel";
          return (
            <TouchableOpacity
              key={`${tile[0]}-${tile[1]}`}
              onPress={() => onPick(index)}
              disabled={!playable}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: !playable }}
              accessibilityLabel={t(key, { a: tile[1], b: tile[0] })}
              style={{ transform: [{ translateY: playable || isSelected ? -RAISE : 0 }] }}
            >
              <View>
                <Domino tile={[tile[1], tile[0]]} half={half} upright face={face} />
                {isSelected && <Ring pointerEvents="none" />}
              </View>
            </TouchableOpacity>
          );
        })}
      </Grid>
    </ScrollView>
  );
};

export default memo(Hand);
