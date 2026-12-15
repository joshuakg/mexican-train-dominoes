import { night, paper, themeFor } from "../theme";

// WCAG contrast ratio between two #rrggbb colours.
const luminance = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const THEMES = { paper, night };

describe("themes", () => {
  test.each(Object.keys(THEMES))("%s: text and secondary text read on the background", name => {
    const theme = THEMES[name];
    expect(contrast(theme.ink, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.inkSoft, theme.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.onInk, theme.pillSelected)).toBeGreaterThanOrEqual(4.5);
  });

  // Every other pair of text and surface the components draw: the settings
  // sheet, pills, quiet buttons, raised cards.
  test.each(Object.keys(THEMES))("%s: text reads on every surface it sits on", name => {
    const t = THEMES[name];
    const pairs = [
      [t.ink, t.card],
      [t.inkSoft, t.card],
      [t.inkSoft, t.inkFaint],
      [t.ink, t.inkFaint],
      [t.onInk, t.ink],
      [t.ink, t.raised.face],
      [t.inkSoft, t.raised.face],
      [t.ink, t.button.face]
    ];
    for (const [text, surface] of pairs) {
      expect([text, surface, contrast(text, surface) >= 4.5]).toEqual([text, surface, true]);
    }
  });

  // The start screen's play panel and readouts.
  test.each(Object.keys(THEMES))("%s: the hero panel and readouts read", name => {
    const { hero, chip } = THEMES[name];
    expect(contrast(hero.title, hero.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hero.subtitle, hero.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(hero.readout.color, hero.readout.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(chip.color, chip.background)).toBeGreaterThanOrEqual(4.5);
  });

  // The table: every number's colour on a tile's face, the text on a
  // train's row, and a tile against what it lies on — by its face, or else
  // by the line round it.
  test.each(Object.keys(THEMES))("%s: the dominoes and the train rows read", name => {
    const t = THEMES[name];
    const { lane, accent, tile, pips } = t.table;
    expect(pips).toHaveLength(13);
    pips.forEach((pip, n) => {
      expect([n, contrast(pip, tile.face) >= 4.5]).toEqual([n, true]);
    });
    expect(contrast(t.ink, lane)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(t.inkSoft, lane)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(accent, lane)).toBeGreaterThanOrEqual(3);
    for (const surface of [lane, t.card]) {
      const seen = Math.max(contrast(tile.face, surface), contrast(tile.line, surface));
      expect([surface, seen >= 3]).toEqual([surface, true]);
    }
  });

  test("the dark theme is marked dark, for the status bar", () => {
    expect([paper.dark, night.dark]).toEqual([false, true]);
  });
});

describe("themeFor", () => {
  test("Automatic follows the device", () => {
    expect(themeFor({ appearance: "system" }, "light")).toBe(paper);
    expect(themeFor({ appearance: "system" }, "dark")).toBe(night);
    // No answer from the device reads as light.
    expect(themeFor({ appearance: "system" }, null)).toBe(paper);
  });

  test("Light and Dark ignore the device", () => {
    expect(themeFor({ appearance: "light" }, "dark")).toBe(paper);
    expect(themeFor({ appearance: "dark" }, "light")).toBe(night);
  });
});
