import React from "react";
import styled from "styled-components/native";

// The small rounded choice buttons of the settings sheet.

const PillButton = styled.TouchableOpacity`
  height: ${p => (p.$small ? 30 : 38)}px;
  padding: 0 ${p => (p.$small ? 12 : 16)}px;
  border-radius: 10px;
  justify-content: center;
  align-items: center;
  background-color: ${p =>
    p.$selected ? p.theme.pillSelected : p.theme.inkFaint};
`;

const PillText = styled.Text`
  font-size: ${p => (p.$small ? 13 : 15)}px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => (p.$selected ? p.theme.onInk : p.theme.inkSoft)};
`;

// `accessibilityLabel` is for a pill whose word alone would be ambiguous to
// a screen reader, or would clash with another button's label.
const Pill = ({ label, selected, small, onPress, accessibilityLabel = label }) => (
  <PillButton
    $selected={selected}
    $small={small}
    onPress={onPress}
    activeOpacity={0.6}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    accessibilityLabel={accessibilityLabel}
  >
    <PillText $selected={selected} $small={small}>
      {label}
    </PillText>
  </PillButton>
);

export default Pill;
