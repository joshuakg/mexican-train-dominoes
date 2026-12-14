const { withProjectBuildGradle } = require('@expo/config-plugins');

// Lets the Kotlin compiler read dependency metadata newer than itself.
//
// react-native-google-mobile-ads 16.4.0 pins Google Mobile Ads 25.4.0, which
// Google ships compiled with Kotlin 2.3. Expo SDK 57 compiles with Kotlin 2.1,
// and a 2.1 compiler refuses metadata above 2.2 — so the Android build dies at
// :react-native-google-mobile-ads:compileReleaseKotlin with twenty "Module was
// compiled with an incompatible version of Kotlin" errors.
//
// Two other fixes were tried and rejected:
//
//   * Raising `android.kotlinVersion` via expo-build-properties. This moves the
//     Kotlin *stdlib* but not the *compiler*, so kotlin.Unit itself becomes
//     unreadable and every module fails instead of one. Strictly worse.
//   * Pinning an older Google Mobile Ads release. The version is read straight
//     out of react-native-google-mobile-ads' own package.json with no
//     rootProject.ext fallback, so it cannot be overridden without patching
//     node_modules.
//
// -Xskip-metadata-version-check is the remedy the Kotlin compiler names in the
// error itself. It relaxes the version gate while leaving the compiler and
// stdlib on the versions Expo ships, so the blast radius is only the ads SDK.
//
// Remove this once Expo SDK ships a Kotlin new enough to read 2.3 metadata, or
// once react-native-google-mobile-ads pins an older ads SDK.

const MARKER = '// expo-config-plugin: withSkipKotlinMetadataCheck';

const SNIPPET = `
${MARKER}
allprojects {
  tasks.withType(org.jetbrains.kotlin.gradle.tasks.KotlinCompile).configureEach {
    compilerOptions {
      freeCompilerArgs.add("-Xskip-metadata-version-check")
    }
  }
}
`;

module.exports = function withSkipKotlinMetadataCheck(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language !== 'groovy') {
      throw new Error(
        'withSkipKotlinMetadataCheck: expected a Groovy android/build.gradle, got ' +
          cfg.modResults.language,
      );
    }

    // prebuild regenerates the file, but guard anyway so repeated runs against
    // an existing android/ directory do not stack copies of the block.
    if (cfg.modResults.contents.includes(MARKER)) {
      return cfg;
    }

    cfg.modResults.contents += SNIPPET;
    return cfg;
  });
};
