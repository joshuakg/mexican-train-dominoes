import React, { useState } from "react";
import { Alert, ScrollView } from "react-native";
import styled, { useTheme } from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ROUNDS } from "../mexicanTrain";
import { GameStore, StatsStore } from "../stores";
import { t } from "../strings";
import Pill from "./Pill";
import Settings from "./Settings";
import { Raised } from "./Surfaces";
import { ForwardIcon, GearIcon } from "./Icons";

// The start screen: the title and the settings button, the play panel with
// the player's record, and how many computer players to play against.
//
// - With a game in progress the panel reads Continue and goes back to it;
//   "New game" below it deals a fresh one, after asking.
// - The number of opponents is for the next new game: it never changes the
//   one in progress.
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

const Section = styled.View`
  gap: 10px;
`;

const SectionLabel = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.inkSoft};
`;

const Row = styled.View`
  flex-direction: row;
  gap: 8px;
`;

const Quiet = styled.TouchableOpacity`
  height: 48px;
  border-radius: 12px;
  background-color: ${p => p.theme.inkFaint};
  justify-content: center;
  align-items: center;
`;

const QuietText = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

const COUNTS = [1, 2, 3];

const StartScreen = ({ navigation }) => {
  const theme = useTheme();
  const { stats } = StatsStore.useStore().state;
  const {
    state: { opponents, game },
    setOpponents,
    startGame
  } = GameStore.useStore();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const record = stats.played
    ? t("record", { won: stats.won, played: stats.played })
    : t("notPlayed");

  // A game to go back to: one still being played, or between rounds.
  const inProgress = Boolean(game) && game.status !== "gameOver";
  const heroTitle = inProgress ? t("resume") : t("play");
  const heroSubtitle = inProgress
    ? t("resumeRound", { round: game.round + 1, rounds: ROUNDS })
    : record;

  const play = () => {
    // A finished game left on the table is cleared away first.
    if (!inProgress) startGame();
    navigation.navigate("Game");
  };

  const confirmNewGame = () => {
    Alert.alert(t("newGameConfirmTitle"), t("newGameConfirmBody"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("newGame"),
        style: "destructive",
        onPress: () => {
          startGame();
          navigation.navigate("Game");
        }
      }
    ]);
  };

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
            onPress={play}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={`${heroTitle}. ${heroSubtitle}`}
          >
            <Stack>
              <HeroTitle>{heroTitle}</HeroTitle>
              <HeroSubtitle>{heroSubtitle}</HeroSubtitle>
            </Stack>
            <ForwardIcon color={theme.hero.title} />
          </Hero>

          <Section>
            <SectionLabel>{t("opponents")}</SectionLabel>
            <Row>
              {COUNTS.map(count => (
                <Pill
                  key={count}
                  label={String(count)}
                  accessibilityLabel={
                    count === 1 ? t("opponentsOne") : t("opponentsMany", { count })
                  }
                  selected={opponents === count}
                  onPress={() => setOpponents(count)}
                />
              ))}
            </Row>
          </Section>

          {inProgress && (
            <Quiet
              onPress={confirmNewGame}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t("newGame")}
            >
              <QuietText>{t("newGame")}</QuietText>
            </Quiet>
          )}
        </Content>
      </ScrollView>
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
    </Screen>
  );
};

export default StartScreen;
