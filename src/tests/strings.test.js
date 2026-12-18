import fs from "fs";
import path from "path";
import { TABLES, language, t } from "../strings";

const placeholders = s => (s.match(/\{\w+\}/g) || []).sort();
const LOCALES_DIR = path.join(__dirname, "..", "..", "locales");
const APP_CONFIG = path.join(__dirname, "..", "..", "app.config.js");

describe("string tables", () => {
  const english = TABLES.en;

  // A missing key falls back to English at runtime, which is invisible in
  // development and obvious to a German player. Catch it here instead.
  test.each(Object.keys(TABLES))("%s has exactly the English keys", code => {
    expect(Object.keys(TABLES[code]).sort()).toEqual(
      Object.keys(english).sort()
    );
  });

  test.each(Object.keys(TABLES))(
    "%s keeps every placeholder and leaves nothing blank",
    code => {
      for (const [key, value] of Object.entries(TABLES[code])) {
        expect(value.trim()).not.toEqual("");
        expect([key, placeholders(value)]).toEqual([
          key,
          placeholders(english[key])
        ]);
      }
    }
  );

  // The ATT prompt is the one string outside the tables — Info.plist text,
  // written per language from locales/ by app.config.js.
  test.each(Object.keys(TABLES))("%s has an ATT prompt in locales/", code => {
    const file = path.join(LOCALES_DIR, `${code}.json`);
    const { ios } = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(ios.NSUserTrackingUsageDescription.trim()).not.toEqual("");
  });

  test("locales/ has no language the app lacks a table for", () => {
    const files = fs
      .readdirSync(LOCALES_DIR)
      .filter(f => f.endsWith(".json"))
      .map(f => f.replace(/\.json$/, ""));
    expect(files.sort()).toEqual(Object.keys(TABLES).sort());
  });

  // The third list a new language goes in. Read as text: app.config.js is
  // an ES module that Jest would otherwise have to execute.
  test("app.config.js LANGUAGES matches the tables", () => {
    const src = fs.readFileSync(APP_CONFIG, "utf8");
    const m = src.match(/const LANGUAGES = \[([^\]]*)\]/);
    const codes = m[1].match(/'(\w+)'/g).map(s => s.slice(1, -1));
    expect(codes.sort()).toEqual(Object.keys(TABLES).sort());
  });
});

describe("t", () => {
  // jest-expo's expo-localization mock reports en-US.
  test("uses the device language", () => {
    expect(language).toEqual("en");
    expect(t("newGame")).toEqual("New game");
  });

  test("fills placeholders and leaves unknown ones alone", () => {
    expect(t("record", { won: 2, played: 3 })).toEqual("Won 2 of 3 games");
    expect(t("record", { won: 2 })).toEqual("Won 2 of {played} games");
  });

  test("falls back to the key for a string that doesn't exist", () => {
    expect(t("noSuchString")).toEqual("noSuchString");
  });
});
