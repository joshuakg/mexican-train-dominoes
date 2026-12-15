import React from "react";
import styled from "styled-components/native";
import { ROUNDS } from "../mexicanTrain";
import { YOU } from "../stores";
import { t } from "../strings";

// The sheet over the table when a round ends: who went out, what each
// player was left holding, and the totals, lowest first — the lowest wins.
// After the thirteenth round it names the winner and offers a new game.
//
// Drawn inside the screen, not as a Modal, so the banner below stays as it
// is. `names` are the players' names in seat order.

const Scrim = styled.View`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  justify-content: flex-end;
  background-color: ${p => p.theme.scrim};
`;

const Sheet = styled.View`
  width: 100%;
  max-width: 520px;
  align-self: center;
  padding: 26px 22px 24px;
  gap: 16px;
  border-top-left-radius: 22px;
  border-top-right-radius: 22px;
  background-color: ${p => p.theme.card};
`;

const Title = styled.Text`
  font-size: 26px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.ink};
`;

const Sub = styled.Text`
  margin-top: 4px;
  font-size: 15px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const Line = styled.View`
  flex-direction: row;
  align-items: center;
  padding: 11px 0;
  border-top-width: 1px;
  border-top-color: ${p => p.theme.separator};
`;

const Head = styled.Text`
  flex: ${p => p.$flex};
  text-align: ${p => (p.$flex === 2 ? "left" : "right")};
  font-size: 12px;
  font-family: ${p => p.theme.fonts.medium};
  color: ${p => p.theme.inkSoft};
`;

const Cell = styled.Text`
  flex: ${p => p.$flex};
  text-align: ${p => (p.$flex === 2 ? "left" : "right")};
  font-size: 16px;
  font-family: ${p => (p.$strong ? p.theme.fonts.bold : p.theme.fonts.medium)};
  color: ${p => (p.$soft ? p.theme.inkSoft : p.theme.ink)};
`;

const Action = styled.TouchableOpacity`
  height: 52px;
  border-radius: 14px;
  background-color: ${p => p.theme.ink};
  justify-content: center;
  align-items: center;
`;

const ActionText = styled.Text`
  font-size: 17px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.onInk};
`;

const title = (game, names) => {
  if (game.status === "gameOver") {
    if (game.winners.length > 1) return t("tied");
    return game.winners[0] === YOU ? t("youWon") : t("nameWon", { name: names[game.winners[0]] });
  }
  if (game.wentOut === null) return t("roundBlocked");
  return game.wentOut === YOU ? t("youWentOut") : t("wentOut", { name: names[game.wentOut] });
};

const RoundSummary = ({ game, names, onNext }) => {
  const over = game.status === "gameOver";
  const seats = game.totals.map((total, seat) => seat).sort((a, b) => game.totals[a] - game.totals[b]);
  const action = over ? t("newGame") : t("dealRound", { round: game.round + 2 });
  return (
    <Scrim>
      <Sheet accessibilityViewIsModal>
        <Title accessibilityRole="header">{title(game, names)}</Title>
        <Sub>
          {over ? t("finalSub") : t("roundSub", { round: game.round + 1, rounds: ROUNDS })}
        </Sub>
        <Line style={{ borderTopWidth: 0, paddingBottom: 4 }}>
          <Head $flex={2}>{t("player")}</Head>
          <Head $flex={1}>{t("thisRound")}</Head>
          <Head $flex={1}>{t("total")}</Head>
        </Line>
        {seats.map(seat => (
          <Line key={seat} accessible>
            <Cell $flex={2} $strong={seat === YOU}>
              {names[seat]}
            </Cell>
            <Cell $flex={1} $soft>{`+${game.roundScores[seat]}`}</Cell>
            <Cell $flex={1} $strong={seat === YOU}>
              {game.totals[seat]}
            </Cell>
          </Line>
        ))}
        <Action onPress={onNext} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={action}>
          <ActionText>{action}</ActionText>
        </Action>
      </Sheet>
    </Scrim>
  );
};

export default RoundSummary;
