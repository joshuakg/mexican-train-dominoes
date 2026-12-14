// Expo app config. A .js config (not app.json) so the AdMob IDs below can
// carry the explanation they need — getting them wrong is silent: the app
// builds, ships, and simply never serves an ad.
//
// Set up in December 2026 from minesweeper-mobile's config, itself from
// tic-tac-toe-mobile's, which had been through several store releases on both
// platforms; the comments that explain a choice came across with it.

// Google's public sample IDs. Safe to build and run against; they serve test
// ads only and earn nothing. Used automatically until the real IDs are supplied.
const TEST_IOS_APP_ID = 'ca-app-pub-3940256099942544~1458002511';
const TEST_ANDROID_APP_ID = 'ca-app-pub-3940256099942544~3347511713';

// ─── ACTION REQUIRED BEFORE A REVENUE BUILD ──────────────────────────────────
// The AdMob *app* IDs (tilde) come from AdMob → Apps → Mexican Train → App
// settings, one per platform, and go in eas.json → build.production.env. They
// are not the *ad unit* IDs (slash), which go in src/ads.js. Until they are
// real, eas.json holds REPLACE_WITH_… placeholders, and a production EAS
// build of that platform stops here rather than shipping a binary that can
// never earn. 1.0.0 is iOS only, so only the iOS ID is needed for it.
// Neither exists yet: create the iOS app in AdMob first (README, "One-time
// setup").
const real = id => (id && !id.startsWith('REPLACE_WITH') ? id : null);
const IOS_APP_ID = real(process.env.ADMOB_IOS_APP_ID);
const ANDROID_APP_ID = real(process.env.ADMOB_ANDROID_APP_ID);
// ─────────────────────────────────────────────────────────────────────────────

// EAS sets EAS_BUILD_PLATFORM on its build machines; anywhere else (a local
// config read) it is unset and nothing is required.
const BUILDING = process.env.EAS_BUILD_PROFILE === 'production' && process.env.EAS_BUILD_PLATFORM;
if (BUILDING && !{ ios: IOS_APP_ID, android: ANDROID_APP_ID }[BUILDING]) {
  throw new Error(
    `Production ${BUILDING} build without a real AdMob app ID. Set ` +
      `ADMOB_${BUILDING.toUpperCase()}_APP_ID in eas.json → build.production.env ` +
      '(see app.config.js).',
  );
}

if (!IOS_APP_ID) {
  // Expected on every local build: eas.json's build.production.env is applied
  // by EAS Build only, so ADMOB_IOS_APP_ID is absent here. That is deliberate —
  // Release builds set __DEV__ to false and so use the *real* ad unit, and the
  // test app ID is what keeps Google serving test creatives against it. Without
  // it, ads tapped on your own machine would be self-serving impressions on the
  // live unit, which is how AdMob accounts get suspended.
  console.warn(
    '\n  ℹ  Google test ads (no ADMOB_IOS_APP_ID in the environment).\n' +
      '     Normal for local builds. EAS production builds inject the real ID.\n',
  );
}

// The light and dark backgrounds (src/theme.js), needed natively too: the
// splash screen shows Paper's in light mode and Night's in dark, so launch
// goes straight into the theme the app opens in. Android's adaptive icon sits
// on Paper's.
const PAPER = '#F3EFE6';
const NIGHT = '#14181F';

// ─── ACTION REQUIRED BEFORE THE FIRST EAS BUILD ──────────────────────────────
// The EAS project doesn't exist yet. `eas init` creates it and prints its ID;
// paste that here by hand (eas init can't write to a JavaScript config). It
// ties builds, submissions and OTA updates to this app, so once set, never
// change it. While it is null the app has no update URL, which is fine for
// local builds.
// ─────────────────────────────────────────────────────────────────────────────
const EAS_PROJECT_ID = null;

// Single source of truth for the version, so `npm version patch` is all it
// takes to bump and the two files can never disagree.
const { version } = require('./package.json');

// Languages the app ships in. src/strings.js holds the in-app text; each
// locales/<code>.json holds the Info.plist text iOS shows on the app's behalf
// (the ATT prompt). Both lists must match — src/tests/strings.test.js checks.
// English only at launch: the first job is to see what a US player earns.
// ROADMAP.md has the order languages get added in.
const LANGUAGES = ['en'];

// runtimeVersion is pinned to MAJOR.MINOR.0, so a 1.3.1 patch can ship as an
// OTA update to the 1.3.0 binary already on devices. What that buys costs
// something: a patch release must never touch native code or native
// dependencies. Anything native — a new Expo module, an AdMob SDK bump, an
// app.config.js plugin change — needs a minor bump and a fresh store build, or
// old binaries will pull JS they cannot run.
const [major, minor] = version.split('.');
const runtimeVersion = process.env.RUNTIME_VERSION_OVERRIDE || `${major}.${minor}.0`;

export default {
  expo: {
    // Home-screen name under the icon (CFBundleDisplayName). Kept short — iOS
    // truncates past ~12 characters. The store listing name is set separately
    // in App Store Connect and Play Console and does not have to match.
    name: 'Mexican Train',
    // Identifies the project to EAS. Never change it once `eas init` has run.
    slug: 'mexican-train-mobile',
    owner: 'joshuakg',
    description: 'Mexican Train, the classic domino game.',
    version,
    runtimeVersion,
    ...(EAS_PROJECT_ID && {
      updates: {
        url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
        // Never block first paint on a network call. A pending update is
        // applied on the next launch instead.
        fallbackToCacheTimeout: 0,
      },
    }),
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: 'mexicantrainmobile',
    // "automatic" lets useColorScheme() see the device setting — src/theme.js
    // carries the dark palette. This writes UIUserInterfaceStyle into the
    // Info.plist, so it is a native change.
    userInterfaceStyle: 'automatic',
    backgroundColor: PAPER,
    assetBundlePatterns: ['**/*'],
    // Writes <code>.lproj/InfoPlist.strings per language. Those folders are
    // also what the App Store's Languages row and iOS's per-app language
    // setting read, so English is listed too even though the Info.plist
    // already carries the English text.
    locales: Object.fromEntries(
      LANGUAGES.map(code => [code, `./locales/${code}.json`])
    ),

    ios: {
      // Permanent once the first build is uploaded: it is what ties every
      // later build to the App Store listing. Not yet registered with Apple:
      // check it is free when the App Store Connect app is created.
      bundleIdentifier: 'com.jkg.mexicantrain',
      supportsTablet: true,
      // No buildNumber here on purpose: eas.json sets appVersionSource to
      // "remote", so EAS owns the build number and increments it per build.
      // A value here would be ignored and would only ever drift out of date.
      infoPlist: {
        // Declares no non-exempt encryption, which skips the export compliance
        // questionnaire on every single upload.
        ITSAppUsesNonExemptEncryption: false,
        // Lets system UI shown on the app's behalf (alerts, the ATT prompt)
        // follow the device language rather than the app's development
        // language. Expo's localization guide requires it alongside `locales`.
        CFBundleAllowMixedLocalizations: true,
      },
    },

    ...(EAS_PROJECT_ID && {
      extra: {
        eas: {
          projectId: EAS_PROJECT_ID,
        },
      },
    }),

    android: {
      // Permanent from the first Play upload, like the bundle identifier.
      package: 'com.jkg.mexicantrain',
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: PAPER,
      },
      // No edgeToEdgeEnabled: Android 16 makes edge-to-edge mandatory, so the
      // option is gone and setting it only produces a prebuild warning.
    },

    plugins: [
      [
        'expo-splash-screen',
        {
          // iOS is happy with just a colour — one per appearance.
          backgroundColor: PAPER,
          dark: { backgroundColor: NIGHT },
          android: {
            // Android is not: the plugin always writes
            // windowSplashScreenAnimatedIcon="@drawable/splashscreen_logo" into
            // styles.xml, so omitting the image fails resource linking with
            // "resource drawable/splashscreen_logo not found". Removing
            // resizeMode does not change that.
            //
            // adaptive-icon.png is the right art here — transparent, with the
            // artwork already inset for the circular mask Android 12+ applies
            // to splash icons.
            image: './assets/adaptive-icon.png',
            backgroundColor: PAPER,
            dark: { image: './assets/adaptive-icon.png', backgroundColor: NIGHT },
          },
        },
      ],
      [
        'expo-tracking-transparency',
        {
          // The English copy lives with any translations in locales/.
          userTrackingPermission: require('./locales/en.json').ios
            .NSUserTrackingUsageDescription,
        },
      ],
      [
        'react-native-google-mobile-ads',
        {
          iosAppId: IOS_APP_ID || TEST_IOS_APP_ID,
          androidAppId: ANDROID_APP_ID || TEST_ANDROID_APP_ID,
          // Google's own SKAdNetwork ID, for iOS install attribution. Google
          // publishes a longer list of buyer IDs at
          // https://developers.google.com/admob/ios/quick-start — adding more
          // only affects attribution accuracy, never whether ads serve.
          skAdNetworkItems: ['cstr6suwn9.skadnetwork'],
          // Defer ad SDK work off the launch path so the table paints first.
          optimizeInitialization: true,
          optimizeAdLoading: true,
        },
      ],
      [
        'expo-localization',
        {
          // iOS: CFBundleLocalizations. Android 13+: the per-app language
          // picker, plus resourceConfigurations, which strips other languages'
          // resources from libraries so nothing appears half-translated.
          supportedLocales: LANGUAGES,
        },
      ],
      './plugins/withSkipKotlinMetadataCheck',
      './plugins/withOptionalPortraitFeature',
    ],
  },
};
