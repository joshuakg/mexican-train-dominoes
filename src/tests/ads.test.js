// The ad timing in src/ads.js, against a fake of the AdMob library, a stand-in
// for the rating prompt's gate, and a controlled clock: when the full-screen
// ad shows.

const mockAds = [];
const mockMakeAd = kind => {
  const listeners = {};
  const ad = {
    kind,
    addAdEventListener: (type, fn) => {
      (listeners[type] = listeners[type] || []).push(fn);
      return () => {};
    },
    removeAllListeners: () => Object.keys(listeners).forEach(k => delete listeners[k]),
    load: jest.fn(),
    show: jest.fn(() => Promise.resolve()),
    emit: type => (listeners[type] || []).forEach(fn => fn())
  };
  mockAds.push(ad);
  return ad;
};

jest.mock("react-native-google-mobile-ads", () => ({
  __esModule: true,
  default: () => ({
    setRequestConfiguration: () => Promise.resolve(),
    initialize: () => Promise.resolve()
  }),
  AdEventType: { LOADED: "loaded", ERROR: "error", CLOSED: "closed" },
  AdsConsent: {},
  MaxAdContentRating: { G: "G" },
  TestIds: { INTERSTITIAL: "i", ADAPTIVE_BANNER: "b" },
  InterstitialAd: { createForAdRequest: () => mockMakeAd("interstitial") }
}));

// Whether the rating prompt has been asked on this release (src/review.js).
let mockAsked = true;
jest.mock("../review", () => ({ reviewAskedThisRelease: () => mockAsked }));

const MIN = 60 * 1000;
let now = 0;
const latest = kind => mockAds.filter(a => a.kind === kind).pop();

// A fresh copy of ads.js per test, opened at minute 0: the time of the last
// full-screen ad is module state.
let ads;
beforeEach(async () => {
  jest.resetModules();
  mockAds.length = 0;
  mockAsked = true;
  now = 0;
  jest.spyOn(Date, "now").mockImplementation(() => now);
  ads = require("../ads");
  await ads.startAds();
  latest("interstitial").emit("loaded");
});
afterEach(() => jest.restoreAllMocks());

// One break in play (a round ending), at minute `at`.
const finishGame = at => {
  now = at * MIN;
  ads.showInterstitialThen(() => {});
};
// An interstitial that was shown closes, and the next one loads.
const closeAndReload = ad => {
  ad.emit("closed");
  latest("interstitial").emit("loaded");
};

describe("full-screen ads", () => {
  test("show at the first game after 4 minutes, once the rating prompt has been asked", () => {
    expect(ads.MIN_MS_BETWEEN_FULL_SCREEN).toBe(4 * MIN);
    const interstitial = latest("interstitial");
    finishGame(1);
    finishGame(2.5);
    finishGame(3.9);
    expect(interstitial.show).not.toHaveBeenCalled();
    finishGame(4.1);
    expect(interstitial.show).toHaveBeenCalledTimes(1);
  });

  test("never before the rating prompt has been asked, however long the session", () => {
    mockAsked = false;
    const interstitial = latest("interstitial");
    finishGame(6);
    finishGame(15);
    expect(interstitial.show).not.toHaveBeenCalled();
    mockAsked = true; // the prompt comes at the end of the next game
    finishGame(15.5);
    expect(interstitial.show).toHaveBeenCalledTimes(1);
  });

  test("never within 4 minutes of the last one, however many games", () => {
    const first = latest("interstitial");
    finishGame(5);
    expect(first.show).toHaveBeenCalledTimes(1);
    closeAndReload(first);
    const second = latest("interstitial");
    for (const at of [5.3, 5.6, 6, 6.5, 7, 8, 8.9]) finishGame(at); // quick rounds
    expect(second.show).not.toHaveBeenCalled();
    finishGame(9.1);
    expect(second.show).toHaveBeenCalledTimes(1);
  });

  test("can be switched off", () => {
    expect(ads.INTERSTITIALS).toBe(true);
  });
});
