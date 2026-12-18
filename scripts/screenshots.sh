#!/usr/bin/env bash
#
# Build the app for a simulator and capture App Store screenshots from it.
#
#   ./scripts/screenshots.sh "iPhone 17 Pro Max"
#   ./scripts/screenshots.sh "iPad Pro 13-inch (M4)" --skip-build
#   ./scripts/screenshots.sh "iPhone 17 Pro" --lang "en ja"   (once a ja table exists)
#
# --lang captures each language in turn from one build (default: en). English
# lands in screenshots/<device>/, every other language in
# screenshots/<device>/<lang>/ — one set per App Store localization. The app
# is English-only at launch; the machinery is here for when it isn't.
#
# Apple requires at least one iPhone set and — because
# ios.supportsTablet is true — at least one iPad set (13" or 12.9"). Captures
# land in screenshots/<device>/ at the simulator's native resolution, which is
# what App Store Connect expects.
#
# Each slot accepts several sizes, and the only way to hit one exactly is to
# capture on a device whose screen is natively that size. Upload a file to the
# wrong slot and App Store Connect reports it as a dimension error even though
# the size is perfectly valid elsewhere.
#
#   SLOT       SIZE (portrait)   CAPTURE ON
#   6.3"/6.1"  1206 x 2622       iPhone 17 Pro, iPhone 17
#   6.3"/6.1"  1179 x 2556       iPhone 16, iPhone 15 Pro  <- also accepted there
#   6.5"       1284 x 2778       iPhone 14 Plus
#   6.5"       1242 x 2688       iPhone 11 Pro Max
#   6.9"       1320 x 2868       iPhone 17 / 16 Pro Max
#   6.9"       1290 x 2796       iPhone 15 Pro Max, iPhone 16 Plus
#   13"        2064 x 2752       iPad Pro 13-inch (M4 / M5)
#   12.9"      2048 x 2732       iPad Pro (12.9-inch, 6th gen)
#
# Which iPhone slot App Store Connect presents has changed under
# tic-tac-toe's listing before (6.5" until October 2026, then 6.1"/6.3"), so
# check this listing's slots before the first capture and before each
# release. If another project's agent-device session holds the iPhone 17 Pro
# (DEVICE_IN_USE), the iPhone 17 captures the same 1206 x 2622.
#
# Ads are suppressed via EXPO_PUBLIC_HIDE_ADS: a simulator can only ever render
# Google's test creative, and its "Test mode" badge cannot appear in a listing.
#
# Deliberately does NOT use `set -e`. Driving a UI is flaky by nature, and an
# aborted run that has already spent five minutes building is worse than one
# that reports what it could not do and carries on.

set -uo pipefail

DEVICE="${1:-iPhone 17 Pro}"
[ $# -gt 0 ] && shift
SKIP_BUILD=0
LANGS="en"
while [ $# -gt 0 ]; do
  case "$1" in
    --skip-build) SKIP_BUILD=1 ;;
    --lang) shift; LANGS="${1:-}" ;;
    *) echo "error: unknown option '$1'" >&2; exit 1 ;;
  esac
  shift
done
[ -n "$LANGS" ] || { echo "error: --lang needs a value, e.g. --lang \"ja ko\"" >&2; exit 1; }

BUNDLE_ID="com.jkg.mexicantrain"
SLUG="$(echo "$DEVICE" | tr ' ()' '-' | tr -s '-' | sed 's/-$//')"
# Absolute, because `xcrun simctl io screenshot` rejects relative paths — it
# reports "The folder ... doesn't exist" and exits 4 rather than resolving them
# against the working directory.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_BASE="$ROOT/screenshots/${SLUG}"
OUT="$OUT_BASE"
FAILURES=0

die() { echo "error: $*" >&2; exit 1; }
step() { echo; echo "==> $*"; }

command -v agent-device >/dev/null 2>&1 \
  || die "agent-device is required to drive the app"

# Several simulators can share a name across runtimes — there are typically two
# called "iPad Pro 13-inch (M4)", on different iOS versions. Picking by name
# alone means this script and `expo run:ios` can each resolve a different one,
# so the build installs to one simulator while the capture drives another.
# Resolve to a single UDID on the newest runtime and use it for both.
DEVICE_INFO="$(xcrun simctl list devices available -j | python3 -c '
import json, re, sys
name = sys.argv[1]
devices = json.load(sys.stdin)["devices"]
best = None
for runtime, entries in devices.items():
    m = re.search(r"iOS-(\d+)-(\d+)", runtime)
    if not m:
        continue
    version = (int(m.group(1)), int(m.group(2)))
    for d in entries:
        if not d.get("isAvailable"):
            continue
        # Exact name wins; fall back to a substring match.
        rank = 2 if d["name"] == name else (1 if name in d["name"] else 0)
        if rank == 0:
            continue
        key = (rank, version)
        if best is None or key > best[0]:
            best = (key, d["udid"], d["name"], "%d.%d" % version)
if best:
    print(best[1], best[3], best[2])
' "$DEVICE")"

[ -n "$DEVICE_INFO" ] || die "no available simulator matching '$DEVICE'"
UDID="$(echo "$DEVICE_INFO" | cut -d' ' -f1)"
RUNTIME="$(echo "$DEVICE_INFO" | cut -d' ' -f2)"
RESOLVED="$(echo "$DEVICE_INFO" | cut -d' ' -f3-)"

echo "device : $RESOLVED (iOS $RUNTIME)"
echo "udid   : $UDID"
echo "output : $OUT_BASE"
echo "langs  : $LANGS"

step "Booting"
xcrun simctl boot "$UDID" >/dev/null 2>&1
xcrun simctl bootstatus "$UDID" -b >/dev/null 2>&1 || die "simulator would not boot"

# The status bar Apple uses in its own marketing: 9:41, full signal, full
# battery. Without it every set shows whatever the clock read during its run,
# so each language's screenshots carried a different time. Cleared on exit.
xcrun simctl status_bar "$UDID" override --time "9:41" --dataNetwork wifi \
  --wifiMode active --wifiBars 3 --cellularMode active --cellularBars 4 \
  --batteryState discharging --batteryLevel 100 >/dev/null 2>&1 \
  || echo "    ! could not override the status bar"

if [ "$SKIP_BUILD" -eq 1 ]; then
  step "Skipping build (--skip-build)"
else
  step "Building Release with ads hidden"
  # By UDID, not name, so the build lands on the simulator resolved above.
  EXPO_PUBLIC_HIDE_ADS=1 npx expo run:ios \
    --device "$UDID" --configuration Release --no-bundler \
    || die "build failed — fix that before capturing"
fi

xcrun simctl get_app_container "$UDID" "$BUNDLE_ID" >/dev/null 2>&1 \
  || die "$BUNDLE_ID is not installed on $RESOLVED — re-run without --skip-build"

# The run taps the app's own accessibility labels, and those are translated —
# so each language's labels come from src/strings.js, the same tables the app
# reads, instead of being hard-coded in English.
labels() { # labels <lang> -> shell assignments L_<key>=...
  python3 - "$ROOT/src/strings.js" "${1%%-*}" <<'PY'
import re, shlex, sys
src = open(sys.argv[1], encoding="utf-8").read()
m = re.search(r"^const " + re.escape(sys.argv[2]) + r" = \{(.*?)^\};", src, re.S | re.M)
if not m:
    sys.exit("no table for '%s' in src/strings.js" % sys.argv[2])
table = dict(re.findall(r'^\s+(\w+):\s*"((?:[^"\\]|\\.)*)"', m.group(1), re.M))
for key in ["newGame", "continue", "settings", "numbers", "done", "drawTile", "pass",
            "dealRound", "tilePlayable", "playOnYours", "playOnMexican", "playOnOf"]:
    if key not in table:
        sys.exit("%s: no '%s' in src/strings.js" % (sys.argv[2], key))
    print("L_%s=%s" % (key, shlex.quote(table[key])))
PY
}

# The per-app language from CLAUDE.md. Always removed on exit: left behind, it
# turns the next English run into a German one.
set_language() { # set_language <lang>
  if [ "$1" = "en" ]; then
    xcrun simctl spawn "$UDID" defaults delete "$BUNDLE_ID" AppleLanguages >/dev/null 2>&1 || true
  else
    xcrun simctl spawn "$UDID" defaults write "$BUNDLE_ID" AppleLanguages -array "$1"
  fi
}

# Release the device, the language and the status bar even if the run dies
# partway, so the next run is not blocked or mis-languaged by this one's
# leftovers.
cleanup() {
  agent-device close >/dev/null 2>&1 || true
  xcrun simctl status_bar "$UDID" clear >/dev/null 2>&1 || true
  xcrun simctl spawn "$UDID" defaults delete "$BUNDLE_ID" AppleLanguages >/dev/null 2>&1 || true
}
trap cleanup EXIT

shot() { # shot <name>
  sleep 1.5
  if xcrun simctl io "$UDID" screenshot "$OUT/$1.png" 2>/dev/null; then
    echo "    ✓ $1.png"
  else
    echo "    ✗ FAILED to capture $1.png" >&2
    FAILURES=$((FAILURES + 1))
  fi
}

# The ref of the control labelled <label>: a button, or a switch.
#
# Resolved from a snapshot rather than with `agent-device find`. Several
# controls appear twice in the accessibility tree — once as the control, once
# as a wrapper carrying the same label — and `find` treats that as ambiguous
# and taps nothing. Matching the "[button]" (or "[switch]") line picks the
# real target every time. When the wrapper and the button share a long label,
# agent-device prints the label on the wrapper — `[other] "…"` — and the
# button on the next line as `[button] [same label as parent]`; that pair is
# the fallback.
ref_for() { # ref_for <accessibility label>
  local snap ref
  snap="$(agent-device snapshot -i 2>/dev/null)"
  ref="$(printf '%s\n' "$snap" | grep -F -e "[button] \"$1\"" -e "[switch] \"$1\"" | head -1 | cut -d' ' -f1)"
  if [ -z "$ref" ]; then
    ref="$(printf '%s\n' "$snap" | grep -F -A1 "\"$1\"" \
           | grep -F "[button] [same label as parent]" | head -1 | cut -d' ' -f1)"
  fi
  printf '%s' "$ref"
}

tap() { # tap <accessibility label>
  local ref
  ref="$(ref_for "$1")"
  if [ -n "$ref" ]; then
    agent-device press "$ref" >/dev/null 2>&1
    sleep 0.6
  else
    echo "    ! could not tap '$1'" >&2
    FAILURES=$((FAILURES + 1))
    sleep 0.3
  fi
}

# The ref of the first button whose label matches <extended regex>.
# Falls back, like ref_for, to a button printed under a wrapper that carries
# its label — a train's dashed space is listed that way.
ref_matching() { # ref_matching <snapshot> <regex>
  local ref
  ref="$(printf '%s\n' "$1" | grep -E "\[button\] \"$2\"" | head -1 | cut -d' ' -f1)"
  if [ -z "$ref" ]; then
    ref="$(printf '%s\n' "$1" | grep -E -A1 "\"$2\"" \
           | grep -F "[button] [same label as parent]" | head -1 | cut -d' ' -f1)"
  fi
  printf '%s' "$ref"
}

# What the labels look like on the table, as regexes, from the string
# tables: a raised tile ("{a} and {b}, can be played"), a train's dashed
# space ("Play on …"), and the round-over button ("Deal round {round}").
table_labels() {
  RE_PLAYABLE="$(printf '%s' "$L_tilePlayable" | sed -e 's/{a}/[0-9]+/' -e 's/{b}/[0-9]+/')"
  RE_SLOT="($L_playOnYours|$L_playOnMexican|$(printf '%s' "$L_playOnOf" | sed -e 's/{name}/[^"]+/'))"
  RE_DEAL="$(printf '%s' "$L_dealRound" | sed -e 's/{round}/[0-9]+/')"
}

# Waits for the person's turn, then picks up the first raised tile and
# leaves it up — the dashed spaces showing. Draws first if nothing fits.
pick_up() {
  local i snap ref
  for i in $(seq 1 60); do
    snap="$(agent-device snapshot -i 2>/dev/null)"
    ref="$(ref_matching "$snap" "$RE_PLAYABLE")"
    if [ -n "$ref" ]; then agent-device press "$ref" >/dev/null 2>&1; sleep 0.5; return 0; fi
    ref="$(ref_matching "$snap" "$L_drawTile")"
    if [ -n "$ref" ]; then agent-device press "$ref" >/dev/null 2>&1; sleep 0.4; continue; fi
    ref="$(ref_matching "$snap" "$L_pass")"
    if [ -n "$ref" ]; then agent-device press "$ref" >/dev/null 2>&1; sleep 0.4; continue; fi
    [ -n "$(ref_matching "$snap" "$RE_DEAL")" ] && return 1
    sleep 0.4
  done
  echo "    ! the person's turn never came" >&2
  FAILURES=$((FAILURES + 1))
  return 1
}

# One of the person's turns: the first raised tile onto the first train it
# fits. Returns 1 once the round is over. The deal and the computer
# players are the same on every run (the screenshot builds' fixed seed), and
# so is this, so a scene is the same table every time.
turn() {
  local snap ref
  pick_up || return 1
  snap="$(agent-device snapshot -i 2>/dev/null)"
  ref="$(ref_matching "$snap" "$RE_SLOT")"
  if [ -n "$ref" ]; then
    agent-device press "$ref" >/dev/null 2>&1
    sleep 0.4
  else
    echo "    ! no train to play on" >&2
    FAILURES=$((FAILURES + 1))
  fi
  return 0
}

turns() { # turns <count>
  local i
  for i in $(seq 1 "$1"); do turn || return 1; done
}

# Plays the round out, to the result.
finish_round() {
  local i
  for i in $(seq 1 80); do turn || return 0; done
  echo "    ! the round never ended" >&2
  FAILURES=$((FAILURES + 1))
}

# A fresh launch: a new seeded generator, so every scene starts from the
# same deal, and nothing is carried over from the last scene (screenshot
# builds save nothing).
relaunch() {
  agent-device open "$BUNDLE_ID" --platform ios --udid "$UDID" --relaunch >/dev/null 2>&1 \
    || echo "    ! could not relaunch" >&2
  sleep 6
}

capture() { # capture <lang>
  local lang="$1" assignments
  if [ "$lang" = "en" ]; then OUT="$OUT_BASE"; else OUT="$OUT_BASE/$lang"; fi

  step "[$lang] Labels"
  if ! assignments="$(labels "$lang")"; then
    echo "    ! skipping $lang" >&2
    FAILURES=$((FAILURES + 1))
    return
  fi
  eval "$assignments"
  table_labels

  mkdir -p "$OUT" || die "could not create $OUT"
  # Start from a clean set — a shot renamed since the last run would otherwise
  # leave its old file sitting next to the new ones in the upload folder.
  rm -f "$OUT"/*.png

  step "[$lang] Launching"
  set_language "$lang"
  xcrun simctl terminate "$UDID" "$BUNDLE_ID" >/dev/null 2>&1
  sleep 1
  xcrun simctl launch "$UDID" "$BUNDLE_ID" >/dev/null \
    || die "could not launch $BUNDLE_ID — is it installed on this simulator?"
  sleep 8

  step "[$lang] Attaching agent-device"
  # A session left open by an earlier run — or by a manual agent-device
  # command — keeps holding the device, and the next open fails with
  # DEVICE_IN_USE. Close any existing session first; both calls are no-ops
  # when nothing is attached.
  agent-device close --session default >/dev/null 2>&1 || true
  agent-device close >/dev/null 2>&1 || true

  # Errors are shown, not swallowed: this is the step most likely to fail, and
  # a silent failure here is what makes the rest look like a hang.
  if ! agent-device open "$BUNDLE_ID" --platform ios --udid "$UDID"; then
    die "agent-device could not attach. Try: agent-device close --session default"
  fi
  sleep 2

  step "[$lang] Clearing first-launch prompts"
  # Our tracking explainer, then Apple's alert. Neither belongs in a listing,
  # and both are absent once tracking has been answered — or always, in these
  # ads-hidden builds — so these are expected to miss.
  agent-device find "$L_continue" click >/dev/null 2>&1 && sleep 1.5
  agent-device find "Ask App Not to Track" click >/dev/null 2>&1 && sleep 2
  agent-device find "Allow" click >/dev/null 2>&1 && sleep 2

  step "[$lang] Capturing"
  # The app opens on the table, with a game dealt. Every scene starts from
  # a fresh launch and so from the same deal. At
  # most one round finishes per launch — the rating prompt (src/review.js)
  # needs three, and screenshot builds persist nothing, so it never appears.
  #
  # The files are named in upload order, and scripts/asc/release.mjs uploads
  # them in file-name order. The first three are what App Store search
  # results show: the table in Paper, in Night, and with numbers for pips.

  # 01: the hero — the table in Paper a few turns in, a tile picked up and
  # the dashed spaces showing where it can go.
  relaunch
  turns 5
  pick_up
  shot "01-table"

  # 02: Night (dark mode), later in the round, with longer trains.
  xcrun simctl ui "$UDID" appearance dark 2>/dev/null
  relaunch
  turns 9
  pick_up
  shot "02-night"
  xcrun simctl ui "$UDID" appearance light 2>/dev/null

  # 03: numbers in place of pips (Settings → Tiles).
  relaunch
  tap "$L_settings"
  tap "$L_numbers"
  tap "$L_done"
  turns 7
  pick_up
  shot "03-numbers"

  # 04: the end of a round: the result where the hand was.
  relaunch
  finish_round
  sleep 1
  shot "04-round-over"

  # 05: the new-game sheet, with the opponents to choose from.
  relaunch
  turns 3
  tap "$L_newGame"
  shot "05-new-game"

  # 06: the settings sheet: Mode and Tiles.
  relaunch
  tap "$L_settings"
  shot "06-settings"
  tap "$L_done"

  agent-device close >/dev/null 2>&1

  step "[$lang] Flattening"
  # simctl always writes RGBA, and App Store Connect rejects any screenshot
  # with an alpha channel. The pixels are already fully opaque, so dropping
  # the channel is lossless. sips cannot do this — it re-encodes PNG as RGBA
  # regardless.
  if ! python3 - "$OUT"/*.png <<'PY'
import sys
try:
    from PIL import Image
except ImportError:
    sys.exit(1)
for path in sys.argv[1:]:
    with Image.open(path) as im:
        if im.mode != "RGB":
            im.convert("RGB").save(path, "PNG", optimize=True)
            print("    flattened %s" % path.rsplit("/", 1)[-1])
PY
  then
    echo "    ! could not strip alpha (needs Pillow: pip3 install Pillow)" >&2
    echo "      App Store Connect will reject these until the alpha channel goes." >&2
    FAILURES=$((FAILURES + 1))
  fi

  step "[$lang] Result"
  if compgen -G "$OUT/*.png" >/dev/null; then
    for f in "$OUT"/*.png; do
      printf "  %-24s %s\n" "$(basename "$f")" \
        "$(sips -g pixelWidth -g pixelHeight "$f" 2>/dev/null \
           | awk '/pixelWidth/{w=$2} /pixelHeight/{h=$2} END{print w" x "h}')"
    done
  else
    echo "  no screenshots captured"
  fi
}

for lang in $LANGS; do
  capture "$lang"
done

echo
if [ "$FAILURES" -gt 0 ]; then
  echo "Finished with $FAILURES problem(s) — check the output above." >&2
  echo "Re-run just the capture with: $0 \"$DEVICE\" --skip-build --lang \"$LANGS\"" >&2
  exit 1
fi
echo "Upload these in App Store Connect under the matching display size — each"
echo "language's folder in its own localization."
