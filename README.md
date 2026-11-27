# Gobble Dash — A Turkey Escape

[![bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/Riodisyaaa/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/Riodisyaaa/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

**Bounty:** [Make the best turkey escape game — turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01)

The farmer wants you for Thanksgiving dinner. The oven is already hot. Run the
farmyard, the barn and the kitchen — jump the fences, dodge the falling carving
knives, slide past the pumpkins, hide in the bushes when the farmer spots you —
and get out alive.

## How to play

- **SPACE / ↑ / W, or click** — jump
- **↓ / S** — slide under low danger
- **H, or the HIDE button** — hide in a bush or haystack (only when one is near)
- **P** — pause, **M** — mute, **ENTER** — start / run again

Grab corn for points, keep the farmer behind you, and reach the woods at
2,200 m to escape. Three feathers are your three lives: a hazard costs one
and lets the farmer close in. If he catches you, you are dinner.

## What is in the game

- A complete game: title screen, three stages that grow harder (Farmyard →
  Barn → Kitchen), HUD (score, distance, stage, lives, farmer proximity),
  spotted / caught / escaped feedback, and a restart.
- A farmer with a real chase: he gains when you stumble, sprints when he
  spots you in the open, searches when you hide, and corners you when he is
  close.
- Hazards: fences, hay bales, rolling pumpkins, falling and swinging carving
  knives, and the hot oven in the kitchen.
- Synthesized WebAudio sound (no files): gobbles, jumps, corn plucks, alarms,
  a caught tune, an escape fanfare, and a little autumn music loop.
- All art drawn in code on canvas — the turkey, the farmer, the barn, the
  kitchen — in one coherent autumn palette. No images, no network, no build
  step: `game/index.html` opens in a desktop browser and plays offline.

## Structure

| File | Job |
| --- | --- |
| `game/src/main.js` | Wires canvas, input, sound and game; the frame loop |
| `game/src/game.js` | State machine, run rules, collisions, scoring, staged shots |
| `game/src/config.js` | Tuning, stages, palette, key bindings |
| `game/src/turkey.js` | The turkey: physics, poses, drawn art |
| `game/src/farmer.js` | The farmer: chase / search / sprint / corner AI, drawn art |
| `game/src/hazards.js` | Hazards, corn, hiding spots and the spawn table |
| `game/src/world.js` | Scrolling scenery for each stage and the ground |
| `game/src/render.js` | HUD, menus, banners, particles |
| `game/src/audio.js` | Synthesized WebAudio sound effects and music |
| `game/src/input.js` | Keyboard and mouse input |
| `game/src/rng.js` | Seeded random numbers |

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts` library.

## Play it locally

```sh
# serve game/ (any static server works)
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

## License

MIT — see `LICENSE`.
