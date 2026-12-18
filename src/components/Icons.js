import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

// The app's icons, as SVG (react-native-svg) so they take theme colours in
// either theme: the gear and new game. Every icon is decorative: the control around it carries the
// accessibility label, so the SVGs stay out of the accessibility tree.

const hidden = {
  accessible: false,
  importantForAccessibility: "no-hide-descendants"
};

// A 24-unit line icon: round caps and joins, no fill.
const Line = ({ size, color, width, children }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...hidden}>
    {React.Children.map(children, child =>
      React.cloneElement(child, {
        fill: "none",
        stroke: color,
        strokeWidth: width,
        strokeLinecap: "round",
        strokeLinejoin: "round"
      })
    )}
  </Svg>
);

export const RestartIcon = ({ color, size = 22 }) => (
  <Line size={size} color={color} width={1.8}>
    <Path d="M3 12a9 9 0 1 0 3-6.7" />
    <Path d="M3 4v5h5" />
  </Line>
);

export const GearIcon = ({ color, size = 22 }) => (
  <Line size={size} color={color} width={1.8}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Line>
);
