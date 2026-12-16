// AdMob wiring, as tic-tac-toe-mobile and minesweeper-mobile have it.
//
// Two things here are compliance requirements, not nice-to-haves:
//   * Google UMP consent — required to serve ads to EEA/UK users at all.
//   * Apple ATT — required before touching the IDFA. Shipping ads without it
//     is a guaranteed App Store rejection.

import { Platform } from 'react-native';
import mobileAds, {
  AdEventType,
  AdsConsent,
  InterstitialAd,
  MaxAdContentRating,
  TestIds,
} from 'react-native-google-mobile-ads';
import { reviewAskedThisRelease } from './review';
import {
  getTrackingPermissionsAsync,
  requestTrackingPermissionsAsync,
} from 'expo-tracking-transparency';

// Ad units are per-platform *and* per-format in AdMob, so each of these four
// slots is a separate unit in the console. A missing one falls back to Google's
// test unit: ads still render, they just earn nothing and are labelled "Test
// mode", which is the quiet failure to watch for.
//
// The iOS units were created on 2026-12-16; the app ID (tilde) is in
// eas.json. scripts/admob/admob.mjs finds the app's units by reading these
// lines.
//
// ─── ACTION REQUIRED BEFORE AN ANDROID REVENUE BUILD ─────────────────────────
// Android's units wait for the Android launch.
// ─────────────────────────────────────────────────────────────────────────────
const IOS_BANNER_UNIT_ID = 'ca-app-pub-8371010681825945/4062693922';
const IOS_INTERSTITIAL_UNIT_ID = 'ca-app-pub-8371010681825945/7850041487';
const ANDROID_BANNER_UNIT_ID = null;
const ANDROID_INTERSTITIAL_UNIT_ID = null;

// Set only by `npm run screenshots`. Turns the whole advertising stack off:
// no banner, no interstitial, and no consent flow either.
//
// The consent part matters as much as the ads. Local builds fall back to
// Google's *test* AdMob app ID, and Google's test account has demo consent
// messages attached to it — so gatherConsent() renders a blue "Our app wants to
// stay free for you" dialog that belongs to Google's demo data, not to this
// app. Real builds show nothing there. Skipping the flow entirely keeps a
// screenshot run deterministic instead of depending on whether tracking
// happened to be answered on that simulator already.
//
// Never set by any EAS build profile, so it cannot reach production.
export const ADS_DISABLED = process.env.EXPO_PUBLIC_HIDE_ADS === "1";

const adUnitId = __DEV__
  ? TestIds.INTERSTITIAL
  : Platform.select({
      ios: IOS_INTERSTITIAL_UNIT_ID,
      android: ANDROID_INTERSTITIAL_UNIT_ID,
      default: null,
    }) || TestIds.INTERSTITIAL;

export const bannerUnitId = __DEV__
  ? TestIds.ADAPTIVE_BANNER
  : Platform.select({
      ios: IOS_BANNER_UNIT_ID,
      android: ANDROID_BANNER_UNIT_ID,
      default: null,
    }) || TestIds.ADAPTIVE_BANNER;

// The interstitial is the main earner (tic-tac-toe's US interstitials pay
// about $33 per 1,000 against $6 for banners), held to a pace that doesn't
// grate. showInterstitialThen shows one once both:
//
// - the rating prompt has been asked on this release
//   (reviewAskedThisRelease, src/review.js), so the ask never follows an
//   interruption.
// - MIN_MS_BETWEEN_FULL_SCREEN has passed since the last full-screen ad, or
//   since the app opened.
//
// These rules are minesweeper's, where it is called when a game starts after
// a finished one. Mexican Train's natural break is between rounds (a game is
// up to 13 of them); where to call it, and whether four minutes is still the
// right gap, is 1.0.0's decision.
//
// There is no rewarded ad yet: the game has no obvious moment for one.
// minesweeper-mobile's src/ads.js has the wiring (load, status, show) to
// bring across if one is found.
//
// Set INTERSTITIALS to false to turn them off and rely on the banner alone.
export const INTERSTITIALS = true;
export const MIN_MS_BETWEEN_FULL_SCREEN = 4 * 60 * 1000;

let interstitial = null;
let ready = false;
let showing = false;
// When the last full-screen ad showed. Opening the app counts as one, so no
// interstitial comes in a session's first MIN_MS_BETWEEN_FULL_SCREEN.
let lastFullScreenAt = Date.now();

/**
 * Build and load the next interstitial.
 *
 * Only ever called from launch, from a dismissed ad, or from a "new game" tap
 * that found nothing warmed up — so a failing load retries at most once per
 * tap rather than looping.
 */
function preload() {
  if (interstitial) {
    interstitial.removeAllListeners();
  }

  ready = false;
  const ad = InterstitialAd.createForAdRequest(adUnitId);
  interstitial = ad;

  ad.addAdEventListener(AdEventType.LOADED, () => {
    // Guard against a superseded ad flipping the flag for its replacement.
    if (interstitial === ad) ready = true;
  });
  ad.addAdEventListener(AdEventType.ERROR, () => {
    // No fill, no network, consent withheld — all normal. Stay quiet; the next
    // break in play will try again.
    if (interstitial === ad) ready = false;
  });
  ad.addAdEventListener(AdEventType.CLOSED, () => {
    showing = false;
    preload();
  });

  try {
    ad.load();
  } catch {
    ready = false;
  }
}

/**
 * Run Google's consent flow (UMP) and report whether iOS still needs to be
 * asked about tracking.
 *
 * The UMP form is a certified CMP and is legally required for EEA/UK users, so
 * it stays as Google renders it. The ATT step is separate: Apple's own alert is
 * unstyleable, but the explainer shown *before* it is ours — see
 * components/TrackingPrompt. Google can serve that explainer too, from AdMob →
 * Privacy & messaging → IDFA, but it uses Google's template and cannot be made
 * to match the app, so that message is unpublished and we show our own.
 *
 * Never throws.
 */
export async function prepareConsent() {
  try {
    await AdsConsent.gatherConsent();
  } catch {
    // Consent unavailable — the SDK will serve non-personalised ads.
  }

  if (Platform.OS !== 'ios') return false;

  try {
    const { status, canAskAgain } = await getTrackingPermissionsAsync();
    return status === 'undetermined' && canAskAgain;
  } catch {
    return false;
  }
}

/** Show Apple's tracking alert. Only ever asked once; iOS ignores repeats. */
export async function requestTracking() {
  try {
    await requestTrackingPermissionsAsync();
  } catch {
    // Declined or unavailable; non-personalised ads still serve.
  }
}

/**
 * Start the ad SDK and warm the first interstitial. Call once, after consent
 * has been settled. Never throws.
 */
export async function startAds() {
  try {
    await mobileAds().setRequestConfiguration({
      // Mexican Train is general audience — keep the ad content matched to it.
      maxAdContentRating: MaxAdContentRating.G,
    });
    await mobileAds().initialize();
    preload();
  } catch {
    // Ad SDK failed to start. The game is fully playable without it.
  }
}

/** True when the user has a consent choice they are entitled to revisit. */
export async function canShowPrivacyOptions() {
  try {
    const info = await AdsConsent.getConsentInfo();
    return info?.privacyOptionsRequirementStatus === 'required';
  } catch {
    return false;
  }
}

/** Reopen Google's consent form, for a privacy settings entry point. */
export async function showPrivacyOptions() {
  try {
    await AdsConsent.showPrivacyOptionsForm();
  } catch {
    // Nothing to show.
  }
}

/**
 * Called at a break in play (see above). Shows an interstitial if one is due
 * and loaded, then runs `onDone`.
 *
 * `onDone` runs as soon as the ad is on screen (or immediately if no ad shows),
 * never on dismissal — so the next round is always dealt and waiting behind
 * the ad, and a misbehaving ad can never strand the game.
 */
export function showInterstitialThen(onDone) {
  const finish = once(onDone);

  // Off, not yet past the rating prompt, or too soon after the last
  // full-screen ad: the game just starts.
  if (
    !INTERSTITIALS ||
    !reviewAskedThisRelease() ||
    Date.now() - lastFullScreenAt < MIN_MS_BETWEEN_FULL_SCREEN
  ) {
    finish();
    return;
  }

  if (!interstitial || !ready || showing) {
    finish();
    // No ad ready: the game starts without one, and the next finished game
    // tries again, rather than waiting out another interval.
    if (!showing && !ready) {
      preload();
    }
    return;
  }

  lastFullScreenAt = Date.now();
  showing = true;
  ready = false;

  interstitial
    .show()
    .then(finish)
    .catch(() => {
      showing = false;
      finish();
      preload();
    });
}

function once(fn) {
  let called = false;
  return (...args) => {
    if (called) return undefined;
    called = true;
    return fn?.(...args);
  };
}
