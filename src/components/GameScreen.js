import React from "react";
import styled from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { t } from "../strings";
import GameHeader from "./GameHeader";

// The game screen. A header and an empty table for now: the game itself —
// the hub, the trains, the player's hand, the opponents — is 1.0.0's work
// (docs/releases/1.0.0.md).
//
// The banner sits below both screens — see AppNavigator.

const Screen = styled(SafeAreaView)`
  flex: 1;
  background-color: ${p => p.theme.background};
`;

// A phone-width column, centred on a tablet.
const Content = styled.View`
  flex: 1;
  width: 100%;
  max-width: 520px;
  align-self: center;
  padding: 8px 16px 16px;
`;

const Table = styled.View`
  flex: 1;
  justify-content: center;
  align-items: center;
`;

const Note = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const GameScreen = ({ navigation }) => (
  <Screen edges={["top", "left", "right"]}>
    <Content>
      <GameHeader
        title={t("appTitle")}
        onBack={() => navigation.goBack()}
        onRestart={() => {}}
        canRestart={false}
      />
      <Table>
        <Note>{t("tableComing")}</Note>
      </Table>
    </Content>
  </Screen>
);

export default GameScreen;
