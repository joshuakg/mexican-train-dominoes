import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useWindowDimensions } from "react-native";
import styled from "styled-components/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { showInterstitialThen } from "../ads";
import { ROUNDS, canDraw, canPass, legalMoves, mexicanTrain, trainEnd } from "../mexicanTrain";
import { GameStore, SettingsStore, YOU, useOpponentTurns } from "../stores";
import { t } from "../strings";
import GameHeader from "./GameHeader";
import Hand from "./Hand";
import NewGameSheet from "./NewGameSheet";
import RoundSummary from "./RoundSummary";
import Settings from "./Settings";
import TrainRow, { ROW_HEIGHT, ROW_HEIGHT_SHORT } from "./TrainRow";

// The table, and the app's only screen (the December 2026 design as Claude
// Design revised it on 2026-12-17; docs/releases/1.0.0.md). Top to bottom:
// the header, a row for each train — the Mexican train, the computer
// players', then the person's own, nearest their hand — one quiet line
// saying what is going on, and the hand along the bottom.
//
// A move is two taps: a tile in the hand, which lifts, then the dashed
// space at the end of a train it fits. Two taps even when only one train
// fits, because there is no taking a tile back.
//
// The computer players move on a timer (useOpponentTurns), and wait while a
// sheet is open. A round's end puts the result where the hand was.
//
// The banner sits below this screen — see AppShell.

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

const Rows = styled.View`
  padding-top: 4px;
`;

// The space between the trains and the hand, with the line at its foot.
const StatusLine = styled.View`
  flex-grow: 1;
  min-height: 56px;
  padding: 0 16px 4px;
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`;

const Status = styled.Text`
  flex-shrink: 1;
  font-size: 15px;
  font-family: ${p => p.theme.fonts.regular};
  color: ${p => p.theme.inkSoft};
`;

const Action = styled.TouchableOpacity`
  height: 44px;
  padding: 0 20px;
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

const Spacer = styled.View`
  flex: 1;
`;

const MAX_WIDTH = 520;
// What the header, the status line, two rows of the hand, the banner and
// the insets take of the screen's height; the trains share the rest.
const AROUND_THE_ROWS = 418;

// The hand in the order it is shown: heaviest end first. Each keeps its
// place in the game's hand, which is what a move is made with.
const sorted = (hand, playable) =>
  hand
    .map((tile, index) => ({ tile, index, playable: playable.has(index) }))
    .sort((a, b) => b.tile[1] - a.tile[1] || b.tile[0] - a.tile[0]);

// Three wordings of one sentence, by whose train it is about.
const byTrain = (game, train, keys, names) => {
  if (train === mexicanTrain(game)) return t(keys.mexican);
  if (train === YOU) return t(keys.yours);
  return t(keys.of, { name: names[train] });
};

const PLAY_ON = { yours: "playOnYours", mexican: "playOnMexican", of: "playOnOf" };
const TRAIN = { yours: "trainYours", mexican: "trainMexican", of: "trainOf" };

const GameScreen = () => {
  const {
    state: { game, opponents },
    startGame,
    playTile,
    drawTile,
    passTurn,
    dealNextRound
  } = GameStore.useStore();
  const { tileFace } = SettingsStore.useStore().state;
  const { height } = useWindowDimensions();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newGameOpen, setNewGameOpen] = useState(false);
  // Nothing is played behind a sheet.
  useOpponentTurns(!settingsOpen && !newGameOpen);

  // Opening the app with no game saved deals one.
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

  const over = Boolean(game) && game.status === "gameOver";

  // A break in play, which is where an interstitial may come (src/ads.js
  // decides whether one does): the next deal is waiting behind it.
  const dealRound = () => showInterstitialThen(() => dealNextRound());
  const dealGame = count => {
    setNewGameOpen(false);
    // Leaving a game part-way is no break; a finished one is.
    if (over) showInterstitialThen(() => startGame(count));
    else startGame(count);
  };

  const sheets = (
    <>
      {settingsOpen && <Settings onClose={() => setSettingsOpen(false)} />}
      {newGameOpen && (
        <NewGameSheet
          opponents={opponents}
          replacing={Boolean(game) && !over}
          onDeal={dealGame}
          onClose={() => setNewGameOpen(false)}
        />
      )}
    </>
  );

  const header = (
    <GameHeader
      title={game ? t("roundOf", { round: game.round + 1, rounds: ROUNDS }) : t("appTitle")}
      engine={game ? game.engine : undefined}
      face={tileFace}
      onSettings={() => setSettingsOpen(true)}
      onNewGame={() => setNewGameOpen(true)}
    />
  );

  if (!game) {
    return (
      <Screen edges={["top", "left", "right"]}>
        <Content $maxWidth={MAX_WIDTH}>{header}</Content>
        {sheets}
      </Screen>
    );
  }

  const playing = game.status === "playing";
  const mine = playing && game.turn === YOU;
  const slots = picked === null ? [] : moves.filter(m => m.tile === picked).map(m => m.train);

  // Blank while the person has a move: the raised tiles say so.
  let status = "";
  let action = null;
  if (mine && moves.length) {
    if (game.openDouble !== null) {
      status = t("coverDouble", { n: trainEnd(game, game.openDouble) });
    }
  } else if (mine && canDraw(game)) {
    status = t("nothingFitsLeft", { count: game.boneyard.length });
    action = { label: t("drawTile"), onPress: drawTile };
  } else if (mine && canPass(game)) {
    status = game.drawn ? t("stillNothing") : t("nothingFits");
    action = { label: t("pass"), onPress: passTurn };
  } else if (playing) {
    status = t("playing", { name: names[game.turn] });
  }

  const order = [mexicanTrain(game), ...game.hands.map((h, seat) => seat).reverse()];
  const rowHeight = Math.max(
    ROW_HEIGHT_SHORT,
    Math.min(ROW_HEIGHT, Math.floor((height - AROUND_THE_ROWS) / order.length))
  );

  return (
    <Screen edges={["top", "left", "right"]}>
      <Content $maxWidth={MAX_WIDTH}>
        {header}
        <Rows>
          {order.map((train, i) => {
            const mexican = train === mexicanTrain(game);
            const held = mexican ? 0 : game.hands[train].length;
            return (
              <TrainRow
                key={train}
                train={train}
                name={mexican ? t("mexican") : names[train]}
                label={byTrain(game, train, TRAIN, names)}
                sub={mexican ? "" : t(held === 1 ? "tileHeld" : "tilesHeld", { tiles: held })}
                score={
                  mexican
                    ? ""
                    : t(game.totals[train] === 1 ? "point" : "points", { points: game.totals[train] })
                }
                tiles={game.trains[train].tiles}
                open={!mexican && game.trains[train].open}
                onTurn={playing && game.turn === train}
                covering={playing && game.openDouble === train}
                engine={game.engine}
                face={tileFace}
                height={rowHeight}
                last={i === order.length - 1}
                slotLabel={byTrain(game, train, PLAY_ON, names)}
                onPlay={slots.includes(train) ? playOn : undefined}
              />
            );
          })}
        </Rows>
        {playing ? (
          <>
            <StatusLine>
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
            <Hand tiles={hand} selected={picked} face={tileFace} onPick={pick} />
          </>
        ) : (
          <>
            <Spacer />
            <RoundSummary
              game={game}
              names={names}
              onNext={over ? () => setNewGameOpen(true) : dealRound}
            />
          </>
        )}
      </Content>
      {sheets}
    </Screen>
  );
};

export default GameScreen;
