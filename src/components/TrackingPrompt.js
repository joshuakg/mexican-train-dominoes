import React from "react";
import styled from "styled-components/native";
import { t } from "../strings";

// Shown once, immediately before Apple's App Tracking Transparency alert.
//
// Google's UMP can serve an explainer here instead (AdMob → Privacy & messaging
// → IDFA), but it renders in Google's own template — a white card with bright
// blue buttons that reads as somebody else's UI. This is the same shape, in the
// app's own palette.
//
// The copy says plainly that declining changes nothing, because it does not,
// and a pre-prompt that oversells is worse than no pre-prompt at all.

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

const Card = styled.View`
  width: 100%;
  max-width: 360px;
  padding: 28px 24px 24px;
  border-radius: 16px;
  background-color: ${p => p.theme.card};
  align-items: center;
  shadow-color: ${p => p.theme.shadow};
  shadow-opacity: 0.3;
  shadow-radius: 24px;
  shadow-offset: 0px 10px;
  elevation: 12;
`;

const Heading = styled.Text`
  font-size: 22px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
  text-align: center;
  margin-bottom: 14px;
`;

const Body = styled.Text`
  font-size: 15px;
  font-family: ${p => p.theme.fonts.regular};
  line-height: 22px;
  color: ${p => p.theme.ink};
  opacity: 0.7;
  text-align: center;
  margin-bottom: 12px;
`;

const Continue = styled.TouchableOpacity`
  width: 100%;
  height: 50px;
  margin-top: 12px;
  border-radius: 10px;
  background-color: ${p => p.theme.ink};
  justify-content: center;
  align-items: center;
`;

const ContinueText = styled.Text`
  color: ${p => p.theme.onInk};
  font-size: 17px;
  font-family: ${p => p.theme.fonts.semibold};
`;

const TrackingPrompt = ({ onContinue }) => (
  <Backdrop>
    <Card>
      <Heading>{t("trackingHeading")}</Heading>
      <Body>{t("trackingWhy")}</Body>
      <Body>{t("trackingChoice")}</Body>
      <Continue
        onPress={onContinue}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={t("continue")}
      >
        <ContinueText>{t("continue")}</ContinueText>
      </Continue>
    </Card>
  </Backdrop>
);

export default TrackingPrompt;
