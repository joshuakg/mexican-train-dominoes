import React, { memo } from "react";
import { TouchableOpacity, View } from "react-native";
import styled, { useTheme } from "styled-components/native";
import { isDouble } from "../mexicanTrain";
import { t } from "../strings";
import Domino from "./Domino";

// One train's row on the table: whose it is and how they stand on the left,
// then the train's last few tiles, the newest at the right-hand end where
// the next one goes. Earlier tiles run off the left edge — only the end of
// a train matters to the next move.
//
// A double stands across the line, as on a real table. `covering` rings the
// last tile: a double waiting to be covered. `onPlay` puts a dashed space
// after it, the target for the tile the person has picked up.

export const TRAIN_HALF = 26;
export const ROW_HEIGHT = 70;
// As many tiles as can show in the widest row; the rest would be clipped.
const SHOWN = 8;

const Row = styled.View`
  height: ${ROW_HEIGHT}px;
  border-radius: 12px;
  background-color: ${p => p.theme.table.lane};
  flex-direction: row;
  align-items: center;
`;

const Who = styled.View`
  width: 104px;
  padding-left: 12px;
  gap: 3px;
`;

const NameLine = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 5px;
`;

const TurnDot = styled.View`
  width: 8px;
  height: 8px;
  border-radius: 4px;
  background-color: ${p => p.theme.table.accent};
`;

const Name = styled.Text`
  flex-shrink: 1;
  font-size: 15px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

const OpenTag = styled.View`
  padding: 2px 6px;
  border-radius: 6px;
  background-color: ${p => p.theme.ink};
`;

const OpenText = styled.Text`
  font-size: 10px;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.onInk};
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
  gap: 4px;
  padding-right: 8px;
  overflow: hidden;
`;

const Covering = styled.View`
  padding: 2px;
  border-radius: 10px;
  border-width: 3px;
  border-color: ${p => p.theme.table.accent};
`;

const SlotText = styled.Text`
  font-size: 12px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

const TrainRow = ({
  train,
  name,
  sub,
  label,
  tiles,
  open,
  onTurn,
  covering,
  engine,
  face,
  slotLabel,
  onPlay
}) => {
  const theme = useTheme();
  const shown = tiles.slice(-SHOWN);
  return (
    <Row>
      <Who accessible accessibilityLabel={[label, open && t("open"), sub].filter(Boolean).join(", ")}>
        <NameLine>
          {onTurn && <TurnDot />}
          <Name numberOfLines={1}>{name}</Name>
          {open && (
            <OpenTag>
              <OpenText>{t("open")}</OpenText>
            </OpenTag>
          )}
        </NameLine>
        <Sub numberOfLines={1}>{sub}</Sub>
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
            <Covering key="covering">{domino}</Covering>
          ) : (
            domino
          );
        })}
        {onPlay && (
          <TouchableOpacity
            onPress={() => onPlay(train)}
            activeOpacity={0.6}
            accessibilityRole="button"
            accessibilityLabel={slotLabel}
            style={{
              width: 56,
              height: 44,
              borderRadius: 8,
              borderWidth: 2,
              borderStyle: "dashed",
              borderColor: theme.ink,
              justifyContent: "center",
              alignItems: "center"
            }}
          >
            <SlotText>{t("playHere")}</SlotText>
          </TouchableOpacity>
        )}
      </Track>
    </Row>
  );
};

export default memo(TrainRow);
