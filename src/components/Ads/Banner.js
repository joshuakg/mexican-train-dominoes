import React, { useState } from "react";
import styled from "styled-components/native";
import { BannerAd, BannerAdSize } from "react-native-google-mobile-ads";

import { ADS_DISABLED, bannerUnitId } from "../../ads";

// A banner is roughly 50pt tall, but an anchored adaptive banner picks its own
// height from the device width. Reserving a minimum stops the screen jumping
// when the ad arrives a second or two after first paint.
const RESERVED_HEIGHT = 50;

const Slot = styled.View`
  width: 100%;
  min-height: ${RESERVED_HEIGHT}px;
  justify-content: center;
  align-items: center;
`;

const Banner = () => {
  const [failed, setFailed] = useState(false);

  // Screenshot builds only — a simulator can render nothing but Google's test
  // creative, and its "Test mode" badge cannot go in a store listing.
  if (ADS_DISABLED) return null;

  // No fill, no network, or consent withheld — collapse the slot rather than
  // leaving a permanent teal gap above it.
  if (failed) return null;

  return (
    <Slot>
      <BannerAd
        unitId={bannerUnitId}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </Slot>
  );
};

export default Banner;
