import React, { memo } from "react";
import { TouchableOpacity, View } from "react-native";
import styled, { useTheme } from "styled-components/native";
import { isDouble } from "../mexicanTrain";
import { t } from "../strings";
import Domino, { tileRadius } from "./Domino";

// One train's row on the table: whose it is and how many tiles they hold on
// the left, then the train's last few tiles, the newest at the right-hand
// end where the next one goes. Earlier tiles fade out at the left — only
// the end of a train matters to the next move.
//
// The rows are flat, with a hairline between them. The accent does the
// marking: a bar at the left edge on the row whose turn it is, "open" by
// the name of a train anyone may play on, a ring round a double waiting to
// be covered (`covering`), and the dashed space after the last tile where
// the tile picked up can go (`onPlay`). A double stands across the line, as
// on a real table.

export const TRAIN_HALF = 26;
/** A row's height: 80, or 64 on a short screen (GameScreen decides). */
export const ROW_HEIGHT = 80;
export const ROW_HEIGHT_SHORT = 64;
// As many tiles as can show in the widest row; the rest would be clipped.
const SHOWN = 8;
// The ring round a tile: 2 points wide, 2 clear of it.
export const RING = 4;

const Row = styled.View`
  height: ${p => p.$height}px;
  flex-direction: row;
  align-items: center;
  border-bottom-width: ${p => (p.$last ? 0 : 1)}px;
  border-bottom-color: ${p => p.theme.separator};
`;

const TurnBar = styled.View`
  position: absolute;
  left: 0;
  top: 20px;
  bottom: 20px;
  width: 3px;
  border-top-right-radius: 3px;
  border-bottom-right-radius: 3px;
  background-color: ${p => p.theme.table.accent};
`;

const Who = styled.View`
  width: 84px;
  padding-left: 16px;
  gap: 2px;
`;

const NameLine = styled.View`
  flex-direction: row;
  align-items: baseline;
  gap: 5px;
`;

const Name = styled.Text`
  flex-shrink: 1;
  font-size: 15px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

const Open = styled.Text`
  font-size: 11px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.table.accent};
`;

const Sub = styled.Text`
  font-size: 12px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const Track = styled.View`
  flex: 1;
  height: 100%;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;
  gap: 3px;
  padding-right: 12px;
  overflow: hidden;
`;

// The left end of the track fading into the table: strips of the
// background, each fainter than the last. React Native has no mask.
const FADE = [1, 0.85, 0.7, 0.55, 0.4, 0.25, 0.12];
const Fade = styled.View`
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  flex-direction: row;
`;
const FadeStrip = styled.View`
  width: 3.5px;
  background-color: ${p => p.theme.background};
`;

const Ring = styled.View`
  position: absolute;
  top: ${-RING}px;
  left: ${-RING}px;
  right: ${-RING}px;
  bottom: ${-RING}px;
  border-width: 2px;
  border-radius: ${tileRadius(TRAIN_HALF) + RING}px;
  border-color: ${p => p.theme.table.accent};
`;

const TrainRow = ({
  train,
  name,
  sub,
  score,
  label,
  tiles,
  open,
  onTurn,
  covering,
  engine,
  face,
  height = ROW_HEIGHT,
  last,
  slotLabel,
  onPlay
}) => {
  const theme = useTheme();
  const shown = tiles.slice(-SHOWN);
  return (
    <Row $height={height} $last={last}>
      {onTurn && <TurnBar />}
      <Who accessible accessibilityLabel={[label, open && t("open"), sub, score].filter(Boolean).join(", ")}>
        <NameLine>
          <Name numberOfLines={1}>{name}</Name>
          {open && <Open>{t("open")}</Open>}
        </NameLine>
        <Sub numberOfLines={1}>{sub || " "}</Sub>
        {score ? <Sub numberOfLines={1}>{score}</Sub> : null}
      </Who>
      <Track>
        {shown.length === 0 && <Sub>{t("startsOn", { n: engine })}</Sub>}
        {shown.map((tile, i) => {
          const domino = (
            <Domino
              key={`${tile[0]}-${tile[1]}`}
              tile={tile}
              half={TRAIN_HALF}
              upright={isDouble(tile)}
              face={face}
              label={t("tileLabel", { a: tile[0], b: tile[1] })}
            />
          );
          return covering && i === shown.length - 1 ? (
            <View key="covering">
              {domino}
              <Ring pointerEvents="none" />
            </View>
          ) : (
            domino
          );
        })}
        <Fade pointerEvents="none">
          {FADE.map(opacity => (
            <FadeStrip key={opacity} style={{ opacity }} />
          ))}
        </Fade>
        {onPlay && (
          <TouchableOpacity
            onPress={() => onPlay(train)}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel={slotLabel}
            style={{ width: 60, height: 44, justifyContent: "center", alignItems: "center" }}
          >
            <View
              style={{
                width: TRAIN_HALF * 2,
                height: TRAIN_HALF,
                borderRadius: tileRadius(TRAIN_HALF),
                borderWidth: 1.5,
                borderStyle: "dashed",
                borderColor: theme.table.accent
              }}
            />
          </TouchableOpacity>
        )}
      </Track>
    </Row>
  );
};

export default memo(TrainRow);
