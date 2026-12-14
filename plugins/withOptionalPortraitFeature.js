const { withAndroidManifest } = require('@expo/config-plugins');

// Declares the portrait-screen hardware feature as optional.
//
// `orientation: 'portrait'` in app.config.js puts
// android:screenOrientation="portrait" on MainActivity, and Google Play infers
// from that a *required* android.hardware.screen.portrait feature. Play then
// hides the app from any device it thinks can't do portrait, and since
// November 2026 Play Console refuses to send a release for review at all
// ("Required hardware feature declarations are restricting your app's
// availability ... android.hardware.screen.portrait").
//
// An explicit <uses-feature android:required="false"> overrides the inferred
// requirement. The activity stays portrait-locked wherever the device allows
// it; this only widens which devices Play will install on.

const FEATURE = 'android.hardware.screen.portrait';

module.exports = function withOptionalPortraitFeature(config) {
  return withAndroidManifest(config, (cfg) => {
    const manifest = cfg.modResults.manifest;
    const features = (manifest['uses-feature'] ||= []);
    const existing = features.find((f) => f.$?.['android:name'] === FEATURE);
    if (existing) {
      existing.$['android:required'] = 'false';
    } else {
      features.push({ $: { 'android:name': FEATURE, 'android:required': 'false' } });
    }
    return cfg;
  });
};
