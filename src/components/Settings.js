import React, { useEffect, useState } from "react";
import { Alert, Linking, Modal } from "react-native";
import styled from "styled-components/native";
import { SettingsStore, StatsStore } from "../stores";
import Pill from "./Pill";
import { canShowPrivacyOptions, showPrivacyOptions } from "../ads";
import { t } from "../strings";

// The settings sheet, opened from the gear in the table's header. Same card
// language as TrackingPrompt, and deliberately this short: the theme's Mode,
// vibration, the one destructive action, and the privacy entry points.
// Resist additions.
//
// A Modal: the banner sits outside the table (see AppShell), and a sheet
// drawn inside the screen would leave it uncovered. The Modal
// also gives Android's back button its natural meaning here — close the
// sheet, not the app.

// A page on tic-tac-toe's privacy site, edited and deployed from that repo
// (README, "Privacy policy"). The store listing points at the same URL.
const PRIVACY_POLICY_URL = "https://app-privacy-policy-2e91e.web.app/mexican-train/";

// Views plus a TouchableOpacity close layer, never styled.Pressable: under
// styled-components 6 + RN 0.86 a styled Pressable renders a collapsed view —
// its subtree mounts and hit-tests, but paints nothing and never reaches the
// accessibility tree. Cost a morning; do not reintroduce.
const Backdrop = styled.View`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  padding: 24px;
  background-color: ${p => p.theme.scrim};
  justify-content: center;
  align-items: center;
`;

// Absolute-fill layer under the card: tapping outside the card closes the
// sheet, and the card (a later sibling) shields its own touches.
const CloseLayer = styled.TouchableOpacity`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const Card = styled.View`
  width: 100%;
  max-width: 360px;
  padding: 24px 24px 20px;
  border-radius: 16px;
  background-color: ${p => p.theme.card};
  align-items: center;
  shadow-color: ${p => p.theme.shadow};
  shadow-opacity: 0.3;
  shadow-radius: 24px;
  shadow-offset: 0px 10px;
  elevation: 12;
`;

const Title = styled.Text`
  font-size: 22px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
  margin-bottom: 18px;
`;

const SectionLabel = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.inkSoft};
  margin-bottom: 8px;
`;

const Row = styled.View`
  flex-direction: row;
  gap: 8px;
  margin-bottom: 18px;
`;

// The games won, which the button below it clears.
const Record = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
  margin-bottom: 8px;
`;

const ActionRow = styled.TouchableOpacity`
  width: 100%;
  height: 44px;
  border-radius: 10px;
  background-color: ${p => p.theme.inkFaint};
  justify-content: center;
  align-items: center;
  margin-bottom: 10px;
`;

const ActionText = styled.Text`
  font-size: 15px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.inkSoft};
`;

const Done = styled.TouchableOpacity`
  width: 100%;
  height: 50px;
  margin-top: 8px;
  border-radius: 10px;
  background-color: ${p => p.theme.ink};
  justify-content: center;
  align-items: center;
`;

const DoneText = styled.Text`
  color: ${p => p.theme.onInk};
  font-size: 17px;
  font-family: ${p => p.theme.fonts.semibold};
`;

const Settings = ({ onClose }) => {
  const {
    state: { appearance, haptics, tileFace },
    setAppearance,
    setHaptics,
    setTileFace
  } = SettingsStore.useStore();
  const {
    state: { stats },
    resetStats
  } = StatsStore.useStore();

  // Google's UMP only requires a revisit entry point for users it actually
  // gathered a choice from (EEA/UK); everyone else keeps a shorter sheet.
  const [privacyChoices, setPrivacyChoices] = useState(false);
  useEffect(() => {
    let cancelled = false;
    canShowPrivacyOptions().then(required => {
      if (!cancelled) setPrivacyChoices(required);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const confirmResetStats = () => {
    Alert.alert(t("resetConfirmTitle"), t("resetConfirmBody"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("reset"),
        style: "destructive",
        onPress: () => resetStats()
      }
    ]);
  };

  return (
    <Modal
      transparent
      visible
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Backdrop>
        <CloseLayer
          activeOpacity={1}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t("closeSettings")}
        />
        <Card accessibilityViewIsModal>
          <Title>{t("settings")}</Title>

          <SectionLabel>{t("mode")}</SectionLabel>
          <Row>
            {[
              ["system", t("system")],
              ["light", t("light")],
              ["dark", t("dark")]
            ].map(([value, label]) => (
              <Pill
                key={value}
                small
                label={label}
                selected={appearance === value}
                onPress={() => setAppearance(value)}
              />
            ))}
          </Row>

          <SectionLabel>{t("tiles")}</SectionLabel>
          <Row>
            {[
              ["pips", t("pips")],
              ["colours", t("colours")],
              ["numbers", t("numbers")]
            ].map(([value, label]) => (
              <Pill
                key={value}
                small
                label={label}
                selected={tileFace === value}
                onPress={() => setTileFace(value)}
              />
            ))}
          </Row>

          <SectionLabel>{t("vibration")}</SectionLabel>
          <Row>
            <Pill
              small
              label={t("on")}
              selected={haptics}
              onPress={() => setHaptics(true)}
            />
            <Pill
              small
              label={t("off")}
              selected={!haptics}
              onPress={() => setHaptics(false)}
            />
          </Row>

          <Record>
            {stats.played ? t("record", { won: stats.won, played: stats.played }) : t("notPlayed")}
          </Record>
          <ActionRow
            onPress={confirmResetStats}
            accessibilityRole="button"
            accessibilityLabel={t("resetStats")}
          >
            <ActionText>{t("resetStats")}</ActionText>
          </ActionRow>

          {privacyChoices && (
            <ActionRow
              onPress={showPrivacyOptions}
              accessibilityRole="button"
              accessibilityLabel={t("privacyChoices")}
            >
              <ActionText>{t("privacyChoices")}</ActionText>
            </ActionRow>
          )}

          {PRIVACY_POLICY_URL && (
            <ActionRow
              onPress={() => Linking.openURL(PRIVACY_POLICY_URL).catch(() => {})}
              accessibilityRole="button"
              accessibilityLabel={t("privacyPolicy")}
            >
              <ActionText>{t("privacyPolicy")}</ActionText>
            </ActionRow>
          )}

          <Done
            onPress={onClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={t("done")}
          >
            <DoneText>{t("done")}</DoneText>
          </Done>
        </Card>
      </Backdrop>
    </Modal>
  );
};

export default Settings;
