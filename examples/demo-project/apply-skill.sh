#!/usr/bin/env bash
# Apply the copywise skill to before.html, live. Steps mirror skills/copywise/SKILL.md.
set -uo pipefail
cd "$(dirname "$0")"
LINT="../../skills/copywise/scripts/copy-lint.mjs"

echo "== STEP 0+1: save instruction verbatim, bucket it, fact sheet"
mkdir -p .copy
cp prompt.txt .copy/instructions.txt
cat > .copy/brief.md <<'EOF'
# Bucket table (internal — never visible copy)
| DO | remove the product video | nothing visible; the visitor never had it |
| DO | replace it by a live demo | the board is live and playable; no sentence announces it |
| CONSTRAINT | eyebrow/headline/sub/button/caption elements | governs the elements only, never wording |
| FACT | Fern nudges only when a drink is due; snooze while away | headline + subhead + caption |

Fact sheet: plant-care app (Fern); for forgetful humans; tell it light + thirst;
nudge only when due; snooze while away. Limit: none stated. Offer: try the board.
EOF
sleep 2
cat .copy/brief.md
sleep 2

echo "== STEP 2: voice card + draft all copy first"
cat > .copy/copy.md <<'EOF'
Voice: apple-clear — benefit first, one idea per line, fragments spent once
Pairs: confident not loud; concrete not technical
Person: "you" for what the grower gets; Fern is the subject in feature lines
Sentences: 8-16 words mostly
House words: plants, light, thirst, drink due, snooze
Never: process talk, leaked contrast, virtue words about ourselves

# Plants that stay alive on your schedule.
Fern is a plant care app for forgetful humans: tell it each plant's light and thirst, and get a nudge only when a drink is actually due.
Button: Try the care board
Caption: Your plants, your light, your watering days — all in one board.
Eyebrow: CARE BOARD
EOF
sleep 2
cat .copy/copy.md
sleep 2

echo "== STEP 3: lint the draft against the original instruction"
node "$LINT" .copy/copy.md --instructions .copy/instructions.txt --facts .copy/brief.md
sleep 2

echo "== STEP 4+5: carry the draft into the page verbatim, lint the page"
python3 - <<'PY'
import pathlib
base = pathlib.Path(".")
t = (base / "before.html").read_text()
repls = [
 ('<p class="eyebrow">INTERACTIVE PRELOADED DEMO</p>', '<p class="eyebrow">CARE BOARD</p>'),
 ('<h1>Use the care board, not a video of it.</h1>', '<h1>Plants that stay alive on your schedule.</h1>'),
 ('This standalone demo recreates Fern&rsquo;s real three-pane care workspace with live state: plant list, light settings, reminders, snooze, and trip mode.',
  'Fern is a plant care app for forgetful humans: tell it each plant&rsquo;s light and thirst, and get a nudge only when a drink is actually due.'),
 ('<p class="cta">Learn more</p>', '<p><button class="cta" id="tryBtn" type="button">Try the care board</button></p>'),
 ('Real app capture; the board below is interactive.', 'Your plants, your light, your watering days — all in one board.'),
]
for a, b in repls:
    assert a in t, a[:70]
    t = t.replace(a, b)
t = t.replace('<title>Fern — plants that stay alive</title>',
              '<title>Fern — plants that stay alive</title>\n<meta name="description" content="Fern is a plant care app that nudges you only when a drink is actually due.">')
(base / "index.html").write_text(t)
print("index.html written from .copy/copy.md draft")
PY
sleep 2
node "$LINT" index.html --instructions .copy/instructions.txt --facts .copy/brief.md
echo "== REPORT: GATE above; buckets: removal/replacement bought no visible sentence;"
echo "   outcome lines come from FACT only. Facts still needed: price, proof, limits."
