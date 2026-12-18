# Monsoon Kites — Stringcut League 🪁

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/sura19/cardgame-entry-v2/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/sura19/cardgame-entry-v2/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A kite-duel card game over a monsoon harbour (*duel layang-layang di
pelabuhan muson*): **48 kites · 4 suits · 8 effects · 6 combos · 6 weather
fronts · 3 captains · 3 sky lanes · 8 rounds.** You and a harbour captain
fly kite cards into Harbour Breeze, Trade Wind and Storm Sky. Each round
the lane margins cut the loser's string — damage to life, shield first,
and a margin of 4+ tears their weakest kite from that lane. Bring the
captain's life to 0, or lead after round 8, before she does the same.

## How it plays

- **Read her intent.** The captain's next kite is always face-up with the
  lane she means to fly it into. Counter it, weaken that lane, or concede
  it and win the other two. Her AI simulates every card+lane, flips lanes
  she is losing and presses leads; from round 3 she spends leftover wind
  on a second kite.
- **Three captains.** Sari (20 life, balanced), Bram (22 life, flies his
  heaviest kites first), Lila (19 life, her weaken kites bite for −3) —
  pick your rival on the title screen.
- **Combine cards six ways.** Suit Pair +2, Suit Trio +5, Tailwind
  Sequence (3 consecutive costs) +4, Full Flight (1-2-3-4) +8, Rainbow
  Flight (all 4 suits) +6, Twin Peaks (two cost-5+ kites) +4. Suits —
  Wind spiral, Rain drop, Sun, Bamboo leaf — are told apart by shape and
  colour, never text alone.
- **Weather fronts rotate every round** (Trade Gust, Rain Veil, Sun
  Glare, Bamboo Calm, Storm Front, Harbour Dawn): kites of the favoured
  suit gain +1, so the same hand plays differently each round.
- **Eight effects:** neighbours +2, shield, draw, weaken, surge while
  losing, mend, gust (+1 wind), anchor (cannot be torn). Wind energy
  grows 3 → 8, hands refill toward a 7-card cap, and the table previews
  the round's damage before you end your turn.
- **Controls:** click a card then a lane, or keys `1`–`7` pick a card,
  `Q`/`W`/`E` (or ←/→) pick a lane, `Enter` flies it, `Space` ends the
  turn, `R` restarts, `M` mutes the synthesised WebAudio kite sounds.
- **Deterministic:** `?seed=7` replays the same duel card for card.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Any static file server pointed at `game/` works too; the game makes no
network requests and loads nothing outside `game/`. Hand-in (what the
grader runs, Node 22, standard library only):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with `buildDossier` from the kit's
`vendor/makefun-game.ts` (copied unchanged).

## Screenshots

`screenshots/` holds four real renders of this game's own code in headless
Chromium at 1280×800, from the deterministic scenes the game itself
provides: `?shot=cover&seed=7` (mid-duel table), `?shot=title&seed=7`,
`?shot=win&seed=7`, `?shot=loss&seed=7` — see `shots.json`. Nothing is
composited or edited.

## Structure

| File | Job |
| --- | --- |
| `main.ts` | Hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Tiny local static server for `game/` |
| `game/index.html` | Page shell |
| `game/src/kite-cards.js` | The 48-kite pool: 4 suits, costs, powers, 8 effects |
| `game/src/weather-and-combos.js` | 6 weather fronts + 6 lane combos |
| `game/src/match-rules.js` | Match state and rules: lanes, resolution, win/loss, 3 captains |
| `game/src/captain-ai.js` | Telegraphed intent + lane-simulating captain AI |
| `game/src/table-render.js` | DOM table: scoreboard, intent, lanes, hand, overlays |
| `game/src/kite-sounds.js` | Synthesised WebAudio sounds, no audio files |
| `game/src/main.js` | Boot, mouse/keyboard input, turn flow, `?shot=` scenes |
| `game/src/style.css` | Harbour-dawn look, card deal/lift/snap animation |

MIT licensed — see `LICENSE`.
