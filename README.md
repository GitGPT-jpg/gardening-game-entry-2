[![Best Gardening Game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/GitGPT-jpg/gardening-game-entry-2/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/GitGPT-jpg/gardening-game-entry-2/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Sunnypatch Garden

A complete, original gardening game that runs offline in a desktop browser from static files — no libraries, no network requests. An entry for the [best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200) on make.fun.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static server). Plant seeds, water them, harvest when ripe, and earn coins before the season turns.

- **15 beds** in a sunny patch, each with its own soil moisture.
- **6 crops** — carrot, strawberry, tomato, sunflower, corn, pumpkin — each with its own grow time, seed price and sell price.
- **Watering can in hand** — click a bed to water it; a watered crop grows a stage overnight, a thirsty one dries out and withers after two dry days.
- **Seed and harvest inventory** — seed packets on the left shelf (click to plant, Buy button to stock up), the harvest basket along the bottom.
- **Season calendar** — Spring, Summer, Autumn, Winter, seven days each, shown across the top; crops planted in their season sell for 50% more. Rainy nights soak every bed for free; winter frost rests the crops.
- **Season goal** — earn 150 coins and the garden celebrates.

Mouse and keyboard: click to plant / water / harvest, `1–6` pick a seed, `C` watering can, `H` harvest hand, `S` shovel, `N` next day, `M` mute. Sounds are synthesized in the browser; there are no audio files.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` + `game/src/` — the game itself, plain ES modules:
  - `config.js` — crops, seasons, tools and tuning
  - `state.js` — garden state and rules (plant, water, grow, harvest, shop, days)
  - `render.js` — everything drawn on one canvas
  - `input.js` — mouse and keyboard
  - `audio.js` — synthesized sound effects
  - `shots.js` — staged states for the maker's screenshots
  - `main.js` — boot and render loop
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `screenshots/` — three real renders of the game's own code.

## License

MIT — see `LICENSE`.
