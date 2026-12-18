import React from "react";
import styled from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import GameScreen from "./GameScreen";
import Banner from "./Ads/Banner";

// The whole app: the table, and the banner below it. There is no start
// screen — the app opens on the game in progress, or deals one — and so no
// navigation. Settings and the new-game sheet are Modals over both.
//
// One banner, here and nowhere else: never put a second inside the screen.

const Root = styled.View`
  flex: 1;
  background-color: ${p => p.theme.background};
`;

const Stage = styled.View`
  flex: 1;
`;

// The banner, then the bottom inset below it — the table above handles the
// top inset itself.
const Footer = styled(SafeAreaView)`
  background-color: ${p => p.theme.background};
`;

const AppShell = () => (
  <Root>
    <Stage>
      <GameScreen />
    </Stage>
    <Footer edges={["bottom", "left", "right"]}>
      <Banner />
    </Footer>
  </Root>
);

export default AppShell;
