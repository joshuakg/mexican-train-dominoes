import React, { useEffect, useState } from "react";
import { useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold
} from "@expo-google-fonts/outfit";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold
} from "@expo-google-fonts/inter";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider } from "styled-components/native";
import AppNavigator from "./src/components/AppNavigator";
import TrackingPrompt from "./src/components/TrackingPrompt";
import { SettingsStore, withStores } from "./src/stores";
import { loadGame, loadPersisted } from "./src/storage";
import { themeFor } from "./src/theme";
import { ADS_DISABLED, prepareConsent, requestTracking, startAds } from "./src/ads";

// The splash screen stays up until the fonts and the saved settings are in,
// so the first frame is drawn in the right theme and typeface — a saved
// Dark mode never flashes Paper first.
SplashScreen.preventAutoHideAsync().catch(() => {});

// Both themes' fonts (src/theme.js), bundled through @expo-google-fonts.
const FONTS = {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold
};

// Resolves the theme from the settings sheet's Mode and the device
// scheme (app.config.js sets userInterfaceStyle to "automatic", which is what
// makes useColorScheme live, so Automatic follows a change straight away).
// The status bar follows the *resolved* theme: dark glyphs on Paper, light
// on Night.
function ThemedShell({ children }) {
  const scheme = useColorScheme();
  const { appearance } = SettingsStore.useStore().state;
  const theme = themeFor({ appearance }, scheme);
  return (
    <ThemeProvider theme={theme}>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      {children}
    </ThemeProvider>
  );
}

// Everything below the stores (src/stores). They mount only once the saved
// settings, statistics and game are in, and start from them.
const Shell = withStores(({ askTracking, onTrackingContinue }) => (
  <ThemedShell>
    <AppNavigator />
    {askTracking && <TrackingPrompt onContinue={onTrackingContinue} />}
  </ThemedShell>
));

export default function App() {
  const [fontsLoaded, fontError] = useFonts(FONTS);
  // What storage holds, as { settings, game }: undefined until it has been
  // read, each part null when there is nothing. The stores check every
  // field of both (stores/saved.js).
  const [saved, setSaved] = useState(undefined);
  const hydrated = saved !== undefined;
  const [askTracking, setAskTracking] = useState(false);

  useEffect(() => {
    Promise.all([loadPersisted(), loadGame()])
      .then(([settings, game]) => setSaved({ settings: settings ?? null, game: game ?? null }))
      .catch(() => setSaved({ settings: null, game: null }));
  }, []);

  // A font that fails to load falls back to the system font rather than
  // holding the splash screen for ever.
  const ready = Boolean(fontsLoaded || fontError) && hydrated;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    // Screenshot builds carry no advertising at all, so there is nothing to
    // gather consent for. See ADS_DISABLED in src/ads.js.
    if (ADS_DISABLED || !ready) return undefined;

    let cancelled = false;

    (async () => {
      // Consent runs once the app is on screen. prepareConsent covers
      // Google's UMP form (EEA/UK only) and reports whether iOS still needs
      // to be asked about tracking.
      const needsTrackingPrompt = await prepareConsent();
      if (cancelled) return;

      if (needsTrackingPrompt) {
        setAskTracking(true);
      } else {
        startAds();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready]);

  const handleTrackingContinue = async () => {
    // Drop the explainer first so Apple's alert appears over the app rather
    // than over our screen.
    setAskTracking(false);
    await requestTracking();
    startAds();
  };

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <Shell
        saved={saved.settings}
        savedGame={saved.game}
        askTracking={askTracking}
        onTrackingContinue={handleTrackingContinue}
      />
    </SafeAreaProvider>
  );
}
