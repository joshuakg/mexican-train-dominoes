import React from "react";
import { View } from "react-native";

// A raised card or button, carried over from minesweeper-mobile: a face
// sitting on a hard drop edge, with an optional top highlight. `look` is a
// theme's `raised` (cards) or `button` (src/theme.js).
//
// With `size`, a square of that size with its content centred; otherwise it
// sizes to its content, laid out by `style`.

const DROP = 3;

export const Raised = ({ look, size, style, children }) => {
  const square = size ? { width: size, height: size } : null;
  return (
    <View
      style={[
        { backgroundColor: look.edge, borderRadius: look.radius, paddingBottom: DROP },
        square
      ]}
    >
      <View
        style={[
          {
            backgroundColor: look.face,
            borderRadius: look.radius,
            borderTopWidth: look.highlight ? 1 : 0,
            borderTopColor: look.highlight || "transparent"
          },
          square && { flex: 1, justifyContent: "center", alignItems: "center" },
          style
        ]}
      >
        {children}
      </View>
    </View>
  );
};
