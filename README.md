# Starfall Keeper

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ubj0985/starfall-keeper/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ubj0985/starfall-keeper/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [make.fun](https://make.fun) best arcade game
bounty. You are the Keeper of the Starfall Lantern: slide your lantern along
the rooftops, catch the falling stars, and dodge the burning embers that
would shatter it.

## How to play

- **Move** with the mouse or the arrow keys (A / D work too).
- **Catch** gold stars (10 points), silver comets (25), and the rare
  supernova (50). A green moon-moth mends one life.
- **Dodge** the red embers — each hit costs one life and breaks your combo.
- **Combo**: catch good stars in a row to raise your multiplier up to x5.
  Letting a star slip past breaks it.
- **Waves**: every 18 catches the wave rises and the sky falls faster.
- You start with 3 lives. **Space** starts, **P** pauses, **R** restarts
  after game over. Click works too.

## Play it locally

No build step — the game is plain static files under `game/`. Serve them
with any static server and open the page in a desktop browser, for example:

```sh
cd game && python3 -m http.server 8080   # then open http://localhost:8080
```

## Screenshots

The three screenshots in `screenshots/` are real renders of the game's own
code, staged deterministically with `?shot=start|play|end&seed=1`:

| file | scene |
| --- | --- |
| `1-start.jpg` | Title screen |
| `2-play.jpg` | Mid-play: score, lives and wave on the HUD |
| `3-end.jpg` | Game over with the final score |

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the vendored make.fun
  library. Run it as `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/index.html` — the page shell (full-viewport canvas).
- `game/src/config.js` — tuning and palette.
- `game/src/random.js` — the seeded random source (mulberry32).
- `game/src/input.js` — keyboard and mouse state.
- `game/src/world.js` — the rules: spawning, catching, combo, waves, lives.
- `game/src/render.js` — all drawing: sky, lantern, items, HUD, screens.
- `game/src/shots.js` — the deterministic screenshot scenes and autopilot.
- `game/src/main.js` — boot and game loop.

## License

MIT — see [LICENSE](LICENSE).
