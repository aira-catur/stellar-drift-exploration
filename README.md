# STELLAR DRIFT — A Space Exploration Game

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/aira-catur/stellar-drift-exploration/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/aira-catur/stellar-drift-exploration/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game built for the [make.fun best-space-exploration-game-20261204-1200 bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the survey ship **SS Aurora** across the Veridia Reach: scan six living
worlds, mine their minerals, recover six ancient relics, and bring them all
home to Haven Station before the ten-minute expedition window closes.

## The game

- **Explore** — a 6400×4200 star map: six named planets (volcanic Cinder,
  jungle Verdant, ice Glaciem, desert Rustfall, ringed gas giant Zephyr,
  dark rogue Umbra), the star Solara, and Haven Station.
- **Decide** — fuel burns on every thrust, so every route is a choice:
  refuel at the station, grab drifting canisters, or risk the long way round.
- **Survive** — asteroid belts, the star's radiation zone and its gravity
  pull all eat your hull.
- **Discover** — scan a world to reveal its resources and relic; every find
  lands in the discovery log. Harvest minerals, recover relics, sell at the
  station, and finish with a time, fuel and hull bonus.
- **Play** — WASD / arrow keys to thrust and steer, **E** to scan and
  harvest, click anywhere in space to set an autopilot course, **P** pause,
  **M** mute, **R** restart. Vector canvas art and synthesized WebAudio
  sound — no downloaded assets, no libraries, no network requests.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`.

## Layout

- `game/index.html` — the page; `game/src/` — one file per job:
  `config.js` (tuning + the map), `random.js` (seeded RNG), `world.js`
  (star-map generation), `physics.js` (flight, gravity, impacts),
  `game.js` (expedition state machine + log + score), `autopilot.js`
  (click-to-navigate steering), `input.js` (keyboard/mouse/touch),
  `audio.js` (synthesized sound), `render.js` (all canvas drawing),
  `shots.js` (deterministic screenshot states), `main.js` (boot + loop).
- `screenshots/` — real renders of the game's own code (menu, flight, ending).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `main.ts` — the entry program. `serve.ts` — the local dev server.

## License

MIT — see [LICENSE](LICENSE).
