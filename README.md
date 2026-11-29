# EMBER CLASH — a two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NgademinSikil/makefun-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/NgademinSikil/makefun-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Ember** (fire brawler) vs **Frost** (ice duelist) in a volcanic arena at dusk.
Best of 3 rounds, 60 seconds each, first to 2 round wins. Land hits to fill your
super meter — a full meter throws a super projectile worth 14 damage.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No network, no build step — the game is plain static
files with synthesized WebAudio sound.

| | Player 1 — Ember | Player 2 — Frost |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (jab, 4 dmg) | F | K |
| Kick (heavy, 9 dmg + knockback) | G | L |
| Super projectile (14 dmg, needs full meter) | H | ; |

A blocked hit chips exactly 1 HP. Same fighter twice? Player 2 fights in alt
colours. Equal health at time-up is a draw and the round replays.

## Structure

- `game/index.html` — the page; `game/src/main.js` — game loop and round flow
- `game/src/config.js` — arena, fighters, moves and damage numbers
- `game/src/input.js` — keyboard state for both players
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/fighter.js` — fighter state machine and damage rules
- `game/src/stage.js` — the volcanic arena, embers and hit sparks
- `game/src/render.js` — fighters, HUD, title and select screens
- `game/src/shots.js` — posed scenes for the screenshots
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

## Entry

Built for the make.fun bounty [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?ref=ds1567x3).
