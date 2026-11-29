[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Lisanye9527/best-physics-sandbox-game-20261129-0300-v5/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Lisanye9527/best-physics-sandbox-game-20261129-0300-v5/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

# Tumbleyard — a physics sandbox game

Build it, break it, build it better. **Tumbleyard** is a complete 2D physics
sandbox that runs from static files in a desktop browser — no build step, no
network requests, no libraries.

## Play

Open `game/index.html` (or serve `game/` with any static server, e.g.
`node serve.ts` then http://localhost:8080) and play with mouse + keyboard.

- **Tools (keys 1–9):** Drag, Crate, Plank, Ball, Wheel, Ramp, Cannon, Boom, Erase
- **Drag** parts around and fling them. **Cannon** fires steel balls.
  **Boom** blasts everything in a radius. **Ramp** is pinned in place.
- **Challenges:** Tower Topple (knock the gold star crate down), Bridge the
  Gap (span the gap so the test ball reaches the flag), Car Run (build a car
  and roll it to the flag) — or Free Build with no goal at all.
- **Space** pauses, **R** resets the challenge, **C** clears your parts.
- The physics engine is written from scratch in `game/src/physics.js`:
  circles and rotated boxes, stacking, friction, restitution, and a
  three-pass impulse solver. Sounds are synthesized with WebAudio — no audio
  files.

## Layout

- `game/index.html` — page + toolbar styles, loads `src/main.js`
- `game/src/config.js` — constants, materials, tools, challenges
- `game/src/physics.js` — the 2D rigid-body engine (circles, boxes, SAT)
- `game/src/parts.js` — part factories (crate, plank, ball, wheel, ramp…)
- `game/src/scenes.js` — demo scenes and challenge setups
- `game/src/render.js` — canvas renderer (sky, wood grain, wheels, effects)
- `game/src/input.js` — mouse / touch / keyboard + toolbar
- `game/src/audio.js` — synthesized sound effects (WebAudio, no files)
- `game/src/main.js` — game loop, tools, scoring, screenshot presets
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game running in Chrome

## Screenshots

The four screenshots are real renders of the game's own code, taken in
headless Chrome via `?shot=1..4` presets that build a scene, step the
simulation a fixed number of frames and pause:

1. `1-motion.jpg` — parts in motion in a busy yard
2. `2-collapse.jpg` — a tower mid-collapse after a cannon hit, star crate flying
3. `3-toolbar.jpg` — the build/spawn toolbar with a half-built car
4. `4-built.jpg` — the player's finished construction, standing proud

## Build the dossier (what `main.ts` does)

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Run it twice and compare: both runs write byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
