import React, { useState } from "react";
import { Modal } from "react-native";
import styled from "styled-components/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { t } from "../strings";

// The new-game sheet, opened from the header (and from "New game" once a
// game has ended): how many computer players, then Deal. It stands where a
// start screen would — the app opens on the table — and is the one place
// the number of opponents is chosen. Nothing changes until Deal.
//
// A Modal, like Settings, so it covers the banner below the table.
// `replacing` says a game is in progress and Deal will end it.

const Backdrop = styled.View`
  flex: 1;
  justify-content: flex-end;
  background-color: ${p => p.theme.scrim};
`;

// Never styled.Pressable — see Settings.js.
const CloseLayer = styled.TouchableOpacity`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
`;

const Sheet = styled.View`
  width: 100%;
  max-width: 520px;
  align-self: center;
  padding: 24px 20px ${p => p.$bottom}px;
  gap: 20px;
  border-top-left-radius: 22px;
  border-top-right-radius: 22px;
  background-color: ${p => p.theme.card};
`;

const Group = styled.View`
  gap: ${p => p.$gap}px;
`;

const Title = styled.Text`
  font-size: 22px;
  font-family: ${p => p.theme.fonts.bold};
  color: ${p => p.theme.ink};
`;

const Sub = styled.Text`
  font-size: 15px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const Label = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.inkSoft};
`;

const Counts = styled.View`
  flex-direction: row;
  gap: 8px;
`;

const Count = styled.TouchableOpacity`
  flex: 1;
  height: 48px;
  border-radius: 12px;
  justify-content: center;
  align-items: center;
  background-color: ${p => (p.$selected ? p.theme.ink : p.theme.background)};
`;

const CountText = styled.Text`
  font-size: 18px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => (p.$selected ? p.theme.onInk : p.theme.ink)};
`;

const Deal = styled.TouchableOpacity`
  height: 52px;
  border-radius: 14px;
  background-color: ${p => p.theme.ink};
  justify-content: center;
  align-items: center;
`;

const DealText = styled.Text`
  font-size: 17px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.onInk};
`;

const Cancel = styled.TouchableOpacity`
  height: 44px;
  justify-content: center;
  align-items: center;
`;

const CancelText = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.medium};
  color: ${p => p.theme.ink};
`;

const COUNTS = [1, 2, 3];

const NewGameSheet = ({ opponents, replacing, onDeal, onClose }) => {
  const insets = useSafeAreaInsets();
  const [count, setCount] = useState(opponents);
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
          accessibilityLabel={t("closeNewGame")}
        />
        <Sheet accessibilityViewIsModal $bottom={Math.max(insets.bottom, 12) + 12}>
          <Group $gap={4}>
            <Title accessibilityRole="header">{t("newGame")}</Title>
            {replacing && <Sub>{t("newGameEnds")}</Sub>}
          </Group>
          <Group $gap={8}>
            <Label>{t("opponents")}</Label>
            <Counts>
              {COUNTS.map(n => (
                <Count
                  key={n}
                  $selected={n === count}
                  onPress={() => setCount(n)}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityState={{ selected: n === count }}
                  accessibilityLabel={n === 1 ? t("opponentsOne") : t("opponentsMany", { count: n })}
                >
                  <CountText $selected={n === count}>{n}</CountText>
                </Count>
              ))}
            </Counts>
          </Group>
          <Group $gap={6}>
            <Deal
              onPress={() => onDeal(count)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={t("deal")}
            >
              <DealText>{t("deal")}</DealText>
            </Deal>
            <Cancel
              onPress={onClose}
              activeOpacity={0.6}
              accessibilityRole="button"
              accessibilityLabel={t("cancel")}
            >
              <CancelText>{t("cancel")}</CancelText>
            </Cancel>
          </Group>
        </Sheet>
      </Backdrop>
    </Modal>
  );
};

export default NewGameSheet;
