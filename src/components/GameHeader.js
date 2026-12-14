import React from "react";
import styled, { useTheme } from "styled-components/native";
import { t } from "../strings";
import RoundButton from "./RoundButton";
import { BackIcon, RestartIcon } from "./Icons";

// The game screen's header: a chevron back to the start screen, a title
// centred, and a new-game button. Both buttons are 44-point chips.

const HEADER_HEIGHT = 52;

const Bar = styled.View`
  width: 100%;
  height: ${HEADER_HEIGHT}px;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const Title = styled.Text`
  flex: 1;
  text-align: center;
  font-size: 20px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.ink};
`;

const GameHeader = ({ title, onBack, onRestart, canRestart = true }) => {
  const theme = useTheme();
  return (
    <Bar>
      <RoundButton onPress={onBack} accessibilityLabel={t("back")}>
        <BackIcon color={theme.ink} />
      </RoundButton>
      <Title accessibilityRole="header" numberOfLines={1}>
        {title}
      </Title>
      <RoundButton
        onPress={onRestart}
        disabled={!canRestart}
        accessibilityLabel={t("newGame")}
      >
        <RestartIcon color={theme.ink} />
      </RoundButton>
    </Bar>
  );
};

export default GameHeader;
