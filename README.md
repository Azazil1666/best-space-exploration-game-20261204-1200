# STARLIGHT CHARTER

[![best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Azazil1666/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Azazil1666/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200/rewards)

One star sector, 24 named worlds, 100 fuel, eight minutes. Chart twelve of them.

You fly a white-hot survey ship over a 2400×1600 sector. Click any world and the nav line
quotes the route before you commit: distance, fuel and time. Fly it and the place is charted,
its discovery is logged, and its effect changes your next move. Fuel is spent by distance, so
a long reach is a real decision; refuel at a depot, or hold station beside a ringed gas giant
to scoop free fuel while the hull cooks. Scan for hidden sites, wake the ancient beacon to
reveal three at once, and open the warp gate pair for instant travel across the map. Solar
flares give you twelve seconds and a warning: shelter behind a planet or take the hit.

Score is printed in the HUD in full: `CHARTED×100 + ORE×5 + FUEL×2 + TIME×5`.

## Playing

- **W / ↑** thrust · **A D / ← →** steer · **Space or ↓** brake. The ship drifts; that is the point.
- **Click a world** to set course (autopilot flies it and charts on arrival), **click empty space** to scan there.
- **S** scans around the ship, revealing hidden sites inside the pulse.
- **R** restarts instantly, on the same frame.
- Twelve charts wins. Fuel 0 strands you, hull 0 ends you, and 8:00 with fewer than twelve is time up.

Places that change the route: fuel depots refuel, gas giants are scoop fields, the beacon reveals
three hidden sites, the two warp gates jump you 6 fuel across the sector, caches add fuel, wrecks
and crystal worlds add ore, anomalies pay in samples, asteroid fields and the black hole hurt.

## Running

No build step and no dependencies. Everything is plain static files under `game/`, drawn with
canvas 2D and WebAudio; there are no assets and no network requests at runtime.

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Then open <http://localhost:8080>. `main.ts` is the entrypoint: it copies `game/` and
`screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the
vendored make.fun library.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots come from deterministic scenes: `?shot=cover|flare|gate|complete&seed=1207`
(see `shots.json`). The game's own source is split one job per file in `game/src/`.
