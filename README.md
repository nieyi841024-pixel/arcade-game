# Neon Void Arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/nieyi841024-pixel/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/nieyi841024-pixel/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Neon Void Arena — a neon wave arena shooter: fly a lone ship through the void, chain kills into combos, grab power-ups, and survive one wave after another. Everything is original: the art is drawn on canvas, the sounds are synthesised with WebAudio, and no file is fetched from the network.

## How to play

- **WASD / arrow keys** — fly
- **Mouse** — aim
- **Hold click or Space** — fire
- **Shift or right click** — dash (brief invulnerability, 1.6 s cooldown)
- **P** — pause, **M** — mute, **Enter** — start / restart

## The rules

- Five enemy kinds, each with its own shape, colour and behaviour: the magenta **drifter** chases you, the cyan **weaver** sine-strafes, the orange **spitter** keeps its distance and fires plasma, the green **splitter** bursts into two minis, and the red **rusher** telegraphs a charge, then lunges. Later waves mix them and spawn faster.
- Kills chain into a **combo**: every kill inside 2.5 s raises the chain, and every 5 chain raises the score multiplier, up to x8. Taking a hit resets the chain.
- Destroyed enemies sometimes drop orbs: **S** triple shot, **R** rapid fire, **H** shield (absorbs one hit), **1UP** an extra ship.
- You have 3 ships. A hit costs one and respawns you in the centre with 2.2 s of invulnerability; the game over screen names what killed you ("RAMMED BY A RUSHER", "HIT BY PLASMA BOLT") and shows the final score.
- Clearing a wave pays a bonus and the next wave starts harder.

## Files

- `game/index.html` — the page; the HUD, the game and the screens are all drawn on one canvas
- `game/src/main.js` — game loop, states, collisions, scoring, staging
- `game/src/player.js` — the ship: thrust, aim, fire, dash, shield
- `game/src/enemies.js` — the five enemy kinds and their movement
- `game/src/projectiles.js` — player bolts and enemy plasma
- `game/src/particles.js` — explosions, shockwaves, floating score text
- `game/src/powerups.js` — orb drops and their effects
- `game/src/waves.js` — the wave director and spawn portals
- `game/src/hud.js` — score, ships, wave, combo, banners
- `game/src/render.js` — the pre-rendered nebula backdrop and starfield
- `game/src/audio.js` — synthesised sound effects and bassline
- `game/src/input.js` — keyboard and mouse
- `game/src/rng.js` — seeded random numbers
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `serve.ts` — a tiny static server for local play (`node serve.ts`)
- `shots.json` — the four screenshots and the `?shot=` scenes they stage

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

---

Entered on [make.fun](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards
