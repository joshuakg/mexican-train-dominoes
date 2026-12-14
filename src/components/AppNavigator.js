import React, { useMemo } from "react";
import styled, { useTheme } from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  DarkTheme,
  DefaultTheme,
  NavigationContainer
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import StartScreen from "./StartScreen";
import GameScreen from "./GameScreen";
import Banner from "./Ads/Banner";

// Two screens on React Navigation's native stack, the shape tic-tac-toe-mobile
// settled on: the start screen and the game. The native stack gives each
// platform its own push animation, iOS its edge swipe back, and Android's
// back button its natural meaning on the game screen. The app always
// launches on the start screen; nothing about navigation is persisted, and
// the round itself will live in a game store (src/stores), so going back and in
// again will pick it up where it was.
//
// The banner sits below the stack rather than inside either screen: one ad
// view for the whole app, which neither reloads on every screen change nor
// keeps a second banner refreshing on a screen hidden under the game.

const Stack = createNativeStackNavigator();

const Root = styled.View`
  flex: 1;
  background-color: ${p => p.theme.background};
`;

const Stage = styled.View`
  flex: 1;
`;

// The banner, then the bottom inset below it — the screens above handle the
// top inset themselves.
const Footer = styled(SafeAreaView)`
  background-color: ${p => p.theme.background};
`;

const AppNavigator = () => {
  const theme = useTheme();

  // React Navigation paints its own containers; give them the app's colours
  // so no white shows through during a transition.
  const navTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.ink,
        background: theme.background,
        card: theme.background,
        text: theme.ink,
        border: theme.separator
      }
    };
  }, [theme]);

  return (
    <NavigationContainer theme={navTheme}>
      <Root>
        <Stage>
          <Stack.Navigator
            initialRouteName="Start"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.background }
            }}
          >
            <Stack.Screen name="Start" component={StartScreen} />
            <Stack.Screen name="Game" component={GameScreen} />
          </Stack.Navigator>
        </Stage>
        <Footer edges={["bottom", "left", "right"]}>
          <Banner />
        </Footer>
      </Root>
    </NavigationContainer>
  );
};

export default AppNavigator;
