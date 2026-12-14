import React, { useState } from "react";
import { ScrollView } from "react-native";
import styled, { useTheme } from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatsStore } from "../stores";
import { t } from "../strings";
import Settings from "./Settings";
import { Raised } from "./Surfaces";
import { ForwardIcon, GearIcon } from "./Icons";

// The start screen: the title and the settings button, then the play panel
// with the player's record. The layout is minesweeper-mobile's, cut down to
// what exists; what else belongs here (number of opponents, a game to pick
// back up) comes with the game.
//
// The banner sits below both screens — see AppNavigator.

const Screen = styled(SafeAreaView)`
  flex: 1;
  background-color: ${p => p.theme.background};
`;

// A phone-width column, centred on a tablet.
const Content = styled.View`
  width: 100%;
  max-width: 520px;
  align-self: center;
  padding: 8px 16px 16px;
  gap: 24px;
`;

const Header = styled.View`
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const Title = styled.Text`
  flex-shrink: 1;
  font-size: 34px;
  letter-spacing: -0.5px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.ink};
`;

// A plain touchable, never styled.Pressable — see Settings.js.
const Touch = styled.TouchableOpacity``;

const Hero = styled.TouchableOpacity`
  padding: 20px 16px;
  border-radius: ${p => p.theme.hero.radius}px;
  background-color: ${p => p.theme.hero.background};
  border-width: ${p => (p.theme.hero.outline ? 1 : 0)}px;
  border-color: ${p => p.theme.hero.outline || "transparent"};
  flex-direction: row;
  align-items: center;
  gap: 14px;
`;

const Stack = styled.View`
  flex: 1;
  gap: 2px;
`;

const HeroTitle = styled.Text`
  font-size: 20px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.hero.title};
`;

const HeroSubtitle = styled.Text`
  font-size: 14px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.hero.subtitle};
`;

const StartScreen = ({ navigation }) => {
  const theme = useTheme();
  const { stats } = StatsStore.useStore().state;
  const [settingsOpen, setSettingsOpen] = useState(false);

  const record = stats.played
    ? t("record", { won: stats.won, played: stats.played })
    : t("notPlayed");

  return (
    <Screen edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <Content>
          <Header>
            <Title accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>
              {t("appTitle")}
            </Title>
            <Touch
              onPress={() => setSettingsOpen(true)}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel={t("settings")}
            >
              <Raised look={theme.button} size={44}>
                <GearIcon color={theme.ink} />
              </Raised>
            </Touch>
          </Header>

          <Hero
            onPress={() => navigation.navigate("Game")}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${t("play")}. ${record}`}
          >
            <Stack>
              <HeroTitle>{t("play")}</HeroTitle>
              <HeroSubtitle>{record}</HeroSubtitle>
            </Stack>
            <ForwardIcon color={theme.hero.title} />
          </Hero>
        </Content>
      </ScrollView>
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
    </Screen>
  );
};

export default StartScreen;
