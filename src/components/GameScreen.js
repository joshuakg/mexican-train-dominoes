import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, useWindowDimensions } from "react-native";
import styled from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { showInterstitialThen } from "../ads";
import {
  ROUNDS,
  canDraw,
  canPass,
  handPips,
  legalMoves,
  mexicanTrain,
  trainEnd
} from "../mexicanTrain";
import { GameStore, SettingsStore, YOU, useOpponentTurns } from "../stores";
import { t } from "../strings";
import GameHeader from "./GameHeader";
import Hand from "./Hand";
import RoundSummary from "./RoundSummary";
import TrainRow from "./TrainRow";

// The table (the December 2026 design; docs/releases/1.0.0.md). Top to
// bottom: the header, a row for each train — the Mexican train, the
// computer players', then the person's own, nearest their hand — one line
// saying what to do, and the hand.
//
// A move is two taps: a tile in the hand, which lifts, then the dashed
// space at the end of a train it fits. Two taps even when only one train
// fits, because there is no taking a tile back.
//
// The computer players move on a timer while this screen is in front
// (useOpponentTurns). A round's end puts a sheet over the table.
//
// The banner sits below both screens — see AppNavigator.

const Screen = styled(SafeAreaView)`
  flex: 1;
  background-color: ${p => p.theme.background};
`;

// A phone-width column, centred on a tablet.
const Content = styled.View`
  flex: 1;
  width: 100%;
  max-width: ${p => p.$maxWidth}px;
  align-self: center;
`;

const Top = styled.View`
  padding: 8px 12px 0;
`;

const Rows = styled.View`
  margin-top: 6px;
  gap: 6px;
`;

const StatusLine = styled.View`
  height: 56px;
  padding: 0 16px;
  flex-direction: row;
  align-items: center;
  justify-content: ${p => (p.$split ? "space-between" : "center")};
  gap: 12px;
`;

const Status = styled.Text`
  flex-shrink: 1;
  font-size: 16px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.ink};
`;

const Action = styled.TouchableOpacity`
  height: 44px;
  padding: 0 22px;
  border-radius: 12px;
  background-color: ${p => p.theme.ink};
  justify-content: center;
  align-items: center;
`;

const ActionText = styled.Text`
  font-size: 16px;
  font-family: ${p => p.theme.fonts.semibold};
  color: ${p => p.theme.onInk};
`;

const HandPanel = styled.View`
  flex: 1;
  padding: 12px ${p => p.$pad}px 0;
  border-top-left-radius: 18px;
  border-top-right-radius: 18px;
  background-color: ${p => p.theme.card};
`;

const HandHead = styled.View`
  flex-direction: row;
  justify-content: space-between;
  gap: 8px;
`;

const Small = styled.Text`
  font-size: 13px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const MAX_WIDTH = 520;
const HAND_PAD = 12;

// The hand in the order it is shown: heaviest end first. Each keeps its
// place in the game's hand, which is what a move is made with.
const sorted = (hand, playable) =>
  hand
    .map((tile, index) => ({ tile, index, playable: playable.has(index) }))
    .sort((a, b) => b.tile[1] - a.tile[1] || b.tile[0] - a.tile[0]);

// Three wordings of one sentence, by whose train it is about.
const byTrain = (game, train, keys, names, params = {}) => {
  if (train === mexicanTrain(game)) return t(keys.mexican, params);
  if (train === YOU) return t(keys.yours, params);
  return t(keys.of, { ...params, name: names[train] });
};

const COVER = { yours: "coverYours", mexican: "coverMexican", of: "coverOf" };
const PLAY_ON = { yours: "playOnYours", mexican: "playOnMexican", of: "playOnOf" };
const TRAIN = { yours: "trainYours", mexican: "trainMexican", of: "trainOf" };

const GameScreen = ({ navigation }) => {
  const {
    state: { game },
    startGame,
    playTile,
    drawTile,
    passTurn,
    dealNextRound
  } = GameStore.useStore();
  const { tileFace } = SettingsStore.useStore().state;
  const { width } = useWindowDimensions();

  // Nothing is played while another screen is in front.
  const [focused, setFocused] = useState(true);
  useEffect(() => {
    const offs = [
      navigation.addListener("focus", () => setFocused(true)),
      navigation.addListener("blur", () => setFocused(false))
    ];
    return () => offs.forEach(off => off());
  }, [navigation]);
  useOpponentTurns(focused);

  // Opening the table with no game saved deals one.
  useEffect(() => {
    if (!game) startGame();
  }, [game, startGame]);

  // The tile picked up: its place in the hand. Put down again by anything
  // that changes the game.
  const [picked, setPicked] = useState(null);
  useEffect(() => setPicked(null), [game]);

  const names = useMemo(() => [t("you"), t("opponent1"), t("opponent2"), t("opponent3")], []);
  const moves = useMemo(() => (game && game.turn === YOU ? legalMoves(game) : []), [game]);
  const playable = useMemo(() => new Set(moves.map(m => m.tile)), [moves]);
  const hand = useMemo(() => (game ? sorted(game.hands[YOU], playable) : []), [game, playable]);

  const pick = useCallback(index => setPicked(was => (was === index ? null : index)), []);
  const playOn = useCallback(
    train => {
      if (picked !== null) playTile(picked, train);
    },
    [picked, playTile]
  );

  const confirmNewGame = () => {
    Alert.alert(t("newGameConfirmTitle"), t("newGameConfirmBody"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("newGame"), style: "destructive", onPress: () => startGame() }
    ]);
  };

  // A break in play, which is where an interstitial may come (src/ads.js
  // decides whether one does): the next deal is waiting behind it.
  const next = () =>
    showInterstitialThen(() => (game.status === "gameOver" ? startGame() : dealNextRound()));

  const header = (
    <GameHeader
      title={game ? t("roundOf", { round: game.round + 1, rounds: ROUNDS }) : t("appTitle")}
      onBack={() => navigation.goBack()}
      onRestart={confirmNewGame}
      canRestart={Boolean(game)}
    />
  );

  if (!game) {
    return (
      <Screen edges={["top", "left", "right"]}>
        <Content $maxWidth={MAX_WIDTH}>
          <Top>{header}</Top>
        </Content>
      </Screen>
    );
  }

  const playing = game.status === "playing";
  const mine = playing && game.turn === YOU;
  const slots = picked === null ? [] : moves.filter(m => m.tile === picked).map(m => m.train);

  let status = "";
  let action = null;
  if (mine && picked !== null) {
    const tile = game.hands[YOU][picked];
    status = t("pickTrain", { a: tile[1], b: tile[0] });
  } else if (mine && moves.length) {
    status =
      game.openDouble === null
        ? t("yourTurn")
        : byTrain(game, game.openDouble, COVER, names, { n: trainEnd(game, game.openDouble) });
  } else if (mine && canDraw(game)) {
    status = t("nothingFits");
    action = { label: t("drawTile"), onPress: drawTile };
  } else if (mine && canPass(game)) {
    status = game.drawn ? t("stillNothing") : t("nothingFits");
    action = { label: t("pass"), onPress: passTurn };
  } else if (playing) {
    status = t("playing", { name: names[game.turn] });
  }

  const order = [mexicanTrain(game), ...game.hands.map((h, seat) => seat).reverse()];
  const tiles = game.hands[YOU].length;

  return (
    <Screen edges={["top", "left", "right"]}>
      <Content $maxWidth={MAX_WIDTH}>
        <Top>
          {header}
          <Rows>
            {order.map(train => {
              const mexican = train === mexicanTrain(game);
              const held = mexican ? 0 : game.hands[train].length;
              const sub = mexican
                ? t("anyoneCanPlay")
                : t(held === 1 ? "tileAndTotal" : "tilesAndTotal", {
                    tiles: held,
                    total: game.totals[train]
                  });
              return (
                <TrainRow
                  key={train}
                  train={train}
                  name={mexican ? t("mexican") : names[train]}
                  label={byTrain(game, train, TRAIN, names)}
                  sub={sub}
                  tiles={game.trains[train].tiles}
                  open={!mexican && game.trains[train].open}
                  onTurn={playing && game.turn === train}
                  covering={game.openDouble === train}
                  engine={game.engine}
                  face={tileFace}
                  slotLabel={byTrain(game, train, PLAY_ON, names)}
                  onPlay={slots.includes(train) ? playOn : undefined}
                />
              );
            })}
          </Rows>
        </Top>
        <StatusLine $split={Boolean(action)}>
          <Status numberOfLines={2} accessibilityLiveRegion="polite">
            {status}
          </Status>
          {action && (
            <Action
              onPress={action.onPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={action.label}
            >
              <ActionText>{action.label}</ActionText>
            </Action>
          )}
        </StatusLine>
        <HandPanel $pad={HAND_PAD}>
          <HandHead>
            <Small numberOfLines={1}>
              {t(tiles === 1 ? "handLabelOne" : "handLabel", {
                tiles,
                points: handPips(game.hands[YOU])
              })}
            </Small>
            <Small numberOfLines={1}>{t("leftToDraw", { count: game.boneyard.length })}</Small>
          </HandHead>
          <Hand
            tiles={hand}
            width={Math.min(width, MAX_WIDTH) - HAND_PAD * 2}
            selected={picked}
            face={tileFace}
            onPick={pick}
          />
        </HandPanel>
        {!playing && <RoundSummary game={game} names={names} onNext={next} />}
      </Content>
    </Screen>
  );
};

export default GameScreen;
