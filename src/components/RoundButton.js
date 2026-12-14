import styled from "styled-components/native";

// The 44-point round icon buttons of the start screen and the game header:
// the gear, back and new game. Faded while disabled — TouchableOpacity takes
// the style's opacity as its resting value.
const RoundButton = styled.TouchableOpacity.attrs(p => ({
  activeOpacity: 0.6,
  accessibilityRole: "button",
  accessibilityState: { disabled: Boolean(p.disabled) }
}))`
  width: 44px;
  height: 44px;
  border-radius: 22px;
  background-color: ${p => p.theme.inkFaint};
  justify-content: center;
  align-items: center;
  opacity: ${p => (p.disabled ? 0.3 : 1)};
`;

export default RoundButton;
