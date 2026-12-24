# Embervale: The Three Beacons

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Yubing521/embervale-three-beacons/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Yubing521/embervale-three-beacons/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world adventure in a single browser page. The three
beacons of Embervale have gone dark, and winter is walking closer. Cross
four regions in any order — Ember Village Meadows, Whisperpine Forest,
the Sunbaked Canyon and the Frostmere Snowfields — on foot or aboard Old
Tam's sail-cart, following the road web, the gold quest route, and
whatever glints off the beaten path.

Recover the Ember Lens from the Old Windmill, wake the Sun Sigil in the
Canyon Temple by lighting its braziers in mural order, carry it across
the frozen lake to the Summit Shrine, light the Meadow, Canyon and Frost
beacons, and ring the great bell. Along the way: named villagers with
side tasks, a market stall that turns Sun Shards into lasting gear,
slimes, scorpions and frost wisps, secret places, a day cycle with
fireflies, forest rain, lake ice you can slide on, and a generated
WebAudio score. No libraries, no assets, no network — every shape and
sound is drawn and synthesised by the game's own code.

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder
with any static server). Click **Begin the Journey**. Progress saves to
localStorage automatically; **Continue** resumes it.

## Controls

| Input | Action |
| --- | --- |
| WASD / Arrow keys | Walk the vale |
| SHIFT | Sprint (stamina) / sail-cart gust |
| E | Talk, open, board, light, ring — use things |
| Mouse aim + Click (or J / Space) | Swing your sword |
| M (or click the minimap) | Full map of Embervale |
| H | Help |
| P / Esc | Pause |
| N | Mute / unmute |
| R | Restart from the death / victory screens |

## Layout

- `game/index.html` — the 1280×720 stage shell.
- `game/src/world-map-data.js` — regions, roads, landmarks, people, treasure, solids.
- `game/src/terrain-render.js` — pre-rendered ground, horizon, buildings, interiors.
- `game/src/character-art.js` — hero, villagers, foes and animals, drawn from shapes.
- `game/src/quest-chain.js` — the six-step beacon quest, side tasks, temple puzzle.
- `game/src/npc-and-dialogue.js` — villagers, dialogue and quest markers.
- `game/src/combat-and-foes.js` — slimes, scorpions, wisps and the sword.
- `game/src/vehicle-sailcart.js` — the drivable sail-cart.
- `game/src/shop-and-shards.js` — Sun Shards and Bram's market stall.
- `game/src/hud-minimap-and-map.js` — HUD, minimap with quest route, full map, screens.
- `game/src/audio-synth.js` — generated music and sound effects.
- `game/src/main.js` — state, input, camera, interactions, saving, screenshot poses.
- `screenshots/` — four real renders of the game (cover first).
- `main.ts` — copies `game/` and `screenshots/` out and writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `serve.ts` — a tiny local server for trying the game.

## License

MIT — see `LICENSE`.
