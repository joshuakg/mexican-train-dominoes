import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

// The app's icons, as SVG (react-native-svg) so they take theme colours in
// either theme, carried over from minesweeper-mobile: chevrons, reset, gear,
// play. Every icon is decorative: the control around it carries the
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

export const BackIcon = ({ color, size = 20 }) => (
  <Line size={size} color={color} width={2.2}>
    <Path d="M15 5l-7 7 7 7" />
  </Line>
);

export const ForwardIcon = ({ color, size = 18 }) => (
  <Line size={size} color={color} width={2.2}>
    <Path d="M9 5l7 7-7 7" />
  </Line>
);

export const RestartIcon = ({ color, size = 20 }) => (
  <Line size={size} color={color} width={2.2}>
    <Path d="M4 12a8 8 0 1 0 2.4-5.7" />
    <Path d="M4 4v4.5h4.5" />
  </Line>
);

export const GearIcon = ({ color, size = 20 }) => (
  <Line size={size} color={color} width={2}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Line>
);

export const PlayIcon = ({ color, size = 16 }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" {...hidden}>
    <Path d="M8 5.5v13l10.5-6.5z" fill={color} />
  </Svg>
);
