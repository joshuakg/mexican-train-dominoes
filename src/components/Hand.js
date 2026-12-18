import React, { memo } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import styled from "styled-components/native";
import { t } from "../strings";
import Domino, { tileRadius } from "./Domino";

// The person's tiles, upright along the bottom of the table, the heaviest
// first: ten to a row on most phones. A tile that can be played now sits
// raised; nothing is dimmed, because the tiles that can't be played yet
// still have to be read to plan with. The one picked up is raised and
// ringed in the accent.
//
// The hand is as tall as its rows and no taller; with more rows than there
// is room for, it scrolls.

export const HAND_HALF = 32;
const GAP = 4;
const ROW_GAP = 14;
const RAISE = 6;
const RING = 4;
const PAD = 16;

// row-gap and column-gap, not the two-value `gap`: styled-components
// passes that through as one number, and the tiles end up touching.
const Grid = styled.View`
  flex-direction: row;
  flex-wrap: wrap;
  row-gap: ${ROW_GAP}px;
  column-gap: ${GAP}px;
  padding: ${ROW_GAP}px ${PAD}px ${PAD}px;
`;

const Ring = styled.View`
  position: absolute;
  top: ${-RING}px;
  left: ${-RING}px;
  right: ${-RING}px;
  bottom: ${-RING}px;
  border-width: 2px;
  border-radius: ${tileRadius(HAND_HALF) + RING}px;
  border-color: ${p => p.theme.table.accent};
`;

// `tiles` is [{ tile, index, playable }], already in the order to show;
// `index` is the tile's place in the game's hand, which is what a move needs.
const Hand = ({ tiles, selected, face, onPick }) => (
  <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} showsVerticalScrollIndicator={false}>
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
              <Domino tile={[tile[1], tile[0]]} half={HAND_HALF} upright face={face} />
              {isSelected && <Ring pointerEvents="none" />}
            </View>
          </TouchableOpacity>
        );
      })}
    </Grid>
  </ScrollView>
);

export default memo(Hand);
