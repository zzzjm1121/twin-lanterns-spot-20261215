# 🏮 Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zzzjm1121/twin-lanterns-spot-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zzzjm1121/twin-lanterns-spot-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Static, no build](https://img.shields.io/badge/static-no--build-blue)

Two lantern-lit night-market streets sit side by side — and the twin is
lying. Colours change, jars vanish, banners gain a pattern, a cat appears
from nowhere. Find every difference before the lanterns dim.

## How to play

- **Click a difference on either picture.** A glowing ring marks it on both.
- Three streets of rising difficulty: **Lantern Lane** (5 differences),
  **Market Row** (8) and **Festival Night** (12), each against the clock.
- Fast consecutive finds build a 🔥 **combo** worth bonus points.
- A wrong click costs **5 seconds** and 50 points — hunt carefully.
- Stuck? The **hint** button rings one hidden difference for 75 points,
  then cools down for 12 seconds.
- Clear a street for a time bonus, star rating and accuracy report;
  clear all three for an overall festival rating.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Mark a difference, press buttons |
| `H` | Hint |
| `R` | Restart the street |
| `1` `2` `3` | Jump to a street |
| `M` | Mute |
| `Enter` / `Space` | Start, next street, retry |

## Running it

No build step and no network: serve `game/` with any static server
(`node serve.ts`, then http://localhost:8080) or open `game/index.html`
in desktop Chrome. All art is procedural canvas painting and all sound
is synthesized with WebAudio — there are no external assets.

Screenshot frames are deterministic: append `?shot=1` … `?shot=4`.

## Layout

- `game/src/levels.js` — seeded scene model and difference mutations
- `game/src/scene.js` — procedural night-market painting, drawn twice
- `game/src/game.js` — rules: timer, combo, penalties, hints, flow
- `game/src/render.js` — HUD, markers, overlays
- `game/src/audio.js` — synthesized WebAudio sounds
- `main.ts` — copies `game/` + `screenshots/` out and writes the dossier
