[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/ahmadcrypto/best-space-exploration-game-20261204-1200-entry/rank.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/ahmadcrypto/best-space-exploration-game-20261204-1200-entry/reward.svg)](https://make.fun/competitions/best-space-exploration-game-20261204-1200)

# Pelayar Bintang — Survei Nusantara

A space exploration game for the make.fun competition
[best-space-exploration-game-20261204-1200](https://make.fun/competitions/best-space-exploration-game-20261204-1200).

Pilot a survey ship across the Nusantara star map. Eight planets — Nusantara,
Jawa, Sumatra, Kalimantan, Sulawesi, Papua, Bali and Banda — wait to be
surveyed. Each one hides fuel, mineral or an ancient artifact. Thrust costs
fuel, so every route is a decision: burn fuel to reach a far planet, or play
it safe and return to a fuel planet to refill. Scan a planet to log the
discovery. Survey all eight to complete the mission; run out of fuel far from
any fuel planet and the ship is stranded among the stars.

## How to play

- **WASD / arrow keys** — thrust (8 directions). The ship drifts: cut thrust
  and it coasts.
- **Click a planet** — mark it as the navigation target (dotted line with its
  distance). Click empty space to clear the target.
- **E, or click a planet in scan reach** — scan it and log what it holds.
- **P** — pause. **R** — restart. **Space / Enter** — start or play again.

The HUD shows the fuel gauge, mineral and artifact counts, the score, the
survey progress (x/8), the mission clock and the discovery log.

## Tips

- **Coast, don't burn.** Cut thrust early and let the ship drift: it keeps
  its speed for free, and fuel is the only thing that can strand you.
- **Fuel first.** When the gauge drops below 25%, head for Sumatra or Papua:
  surveying a fuel planet refills the tank by 45.
- **Scan in reach.** The dashed ring around a planet means you are close
  enough — press E (or F) or click the planet to scan it.
- **Empty tank, short grace.** If the fuel hits zero you get 2.5 seconds of
  drift to reach a fuel planet; after that the ship is stranded.

## How it is made

Pure HTML + canvas + ES modules, no library and no network request. The art
is drawn in code: a seeded starfield, nebulae, planets with craters and
rings, and the ship itself. The game runs from static files under `game/`.

```sh
node serve.ts              # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

## Files

- `game/index.html` — the page, one canvas
- `game/src/config.js` — tuning numbers, palette and the eight planets
- `game/src/random.js` — seeded random numbers
- `game/src/world.js` — ship physics, planets, scanning, fuel, log, win/lose
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — all canvas drawing: sky, planets, ship, HUD, log
- `game/src/shots.js` — the staged screenshot scenes and their autopilot
- `game/src/main.js` — boot, the fixed-step loop and the five screens
- `main.ts` — copies game/ and screenshots/ to /output and writes dossier.json
- `shots.json` — the three screenshot scenes
- `screenshots/` — 1-start, 2-play, 3-end (real renders of this game)
