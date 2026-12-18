import React from "react";
import styled, { useTheme } from "styled-components/native";
import { t } from "../strings";
import Domino from "./Domino";
import { GearIcon, RestartIcon } from "./Icons";

// The table's header: settings on the left, new game on the right, and
// between them the round with its engine — the double every train starts
// from — as a small tile. The buttons are bare icons on 44-point targets.

const HEADER_HEIGHT = 52;
const ENGINE_HALF = 13;

const Bar = styled.View`
  width: 100%;
  height: ${HEADER_HEIGHT}px;
  padding: 0 8px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
`;

const IconButton = styled.TouchableOpacity.attrs({
  activeOpacity: 0.6,
  accessibilityRole: "button"
})`
  width: 44px;
  height: 44px;
  justify-content: center;
  align-items: center;
`;

const Middle = styled.View`
  flex-direction: row;
  align-items: center;
  gap: 8px;
`;

const Title = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

// `engine` is the round's double, or undefined before a game is dealt.
const GameHeader = ({ title, engine, face, onSettings, onNewGame }) => {
  const theme = useTheme();
  return (
    <Bar>
      <IconButton onPress={onSettings} accessibilityLabel={t("settings")}>
        <GearIcon color={theme.ink} />
      </IconButton>
      <Middle>
        {engine !== undefined && (
          <Domino
            tile={[engine, engine]}
            half={ENGINE_HALF}
            upright
            face={face}
            label={t("engineDouble", { n: engine })}
          />
        )}
        <Title accessibilityRole="header" numberOfLines={1}>
          {title}
        </Title>
      </Middle>
      <IconButton onPress={onNewGame} accessibilityLabel={t("newGame")}>
        <RestartIcon color={theme.ink} />
      </IconButton>
    </Bar>
  );
};

export default GameHeader;
