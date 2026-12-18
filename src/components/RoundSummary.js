import React from "react";
import { View } from "react-native";
import styled from "styled-components/native";
import { YOU } from "../stores";
import { t } from "../strings";

// A round's result, which takes the hand's place at the bottom of the
// table: who went out, what each player was left holding (+n), and the
// totals, lowest first — the lowest wins. After the thirteenth round it
// names the winner and offers a new game.
//
// Not a sheet: the trains stay in view above it, as the round left them.
// `names` are the players' names in seat order.

const Panel = styled.View`
  padding: 16px 16px 18px;
  gap: 12px;
  border-top-width: 1px;
  border-top-color: ${p => p.theme.separator};
`;

const Head = styled.View`
  flex-direction: row;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
`;

const Title = styled.Text`
  flex-shrink: 1;
  font-size: 22px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.ink};
`;

const Sub = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const Line = styled.View`
  flex-direction: row;
  align-items: center;
  padding: 7px 0;
`;

const Cell = styled.Text`
  font-size: 16px;
  font-family: ${p => (p.$strong ? p.theme.fonts.bold : p.theme.fonts.medium)};
  color: ${p => p.theme.ink};
`;

const Added = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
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
    <Panel>
      <Head>
        <Title accessibilityRole="header" numberOfLines={1}>
          {title(game, names)}
        </Title>
        <Sub>{t(over ? "finalScores" : "lowestWins")}</Sub>
      </Head>
      <View>
        {seats.map(seat => (
          <Line key={seat} accessible>
            <Cell style={{ flex: 1 }} $strong={seat === YOU} numberOfLines={1}>
              {names[seat]}
            </Cell>
            <Added>{`+${game.roundScores[seat]}`}</Added>
            <Cell style={{ width: 64, textAlign: "right" }} $strong={seat === YOU}>
              {game.totals[seat]}
            </Cell>
          </Line>
        ))}
      </View>
      <Action onPress={onNext} activeOpacity={0.7} accessibilityRole="button" accessibilityLabel={action}>
        <ActionText>{action}</ActionText>
      </Action>
    </Panel>
  );
};

export default RoundSummary;
