# Kingdoms Chess

[![Play now](https://img.shields.io/badge/PLAY%20NOW-kingdoms--chess-e0b34c?style=for-the-badge&logo=googlechrome&logoColor=black)](https://spuds0588.github.io/Kingdoms-Chess/)

**[▶ PLAY NOW](https://spuds0588.github.io/Kingdoms-Chess/)** — opens the game in your browser.

**[▶ WATCH IT PLAY](https://spuds0588.github.io/Kingdoms-Chess/?demo=1)** — no menu: a stage from
board 2 on plays itself. Add `?demo=1` to any URL, or iframe it, to show the game running.

A turn-based tactics roguelike that begins as a familiar chess program and escalates, stage by stage,
into a terrain-warping, rule-breaking army skirmish.

## Try one rule at a time

Five small boards, one rule each. They are not in the campaign and they never touch a save:

| Board | What it shows | Link |
| --- | --- | --- |
| The Slick Field | rain: a walk can slip, and every push carries one square further | [rain](https://spuds0588.github.io/Kingdoms-Chess/?level=rain) |
| The Falling Sky | a long road: a burning rock falls out of the sky on its own clock; the army races for the fortress gate, every piece that reaches it scores, and a piece beside the door can step straight in | [meteor](https://spuds0588.github.io/Kingdoms-Chess/?level=meteor) |
| The Great Rook | a boss three times the size that leaps and stomps, and cannot be shoved | [boss](https://spuds0588.github.io/Kingdoms-Chess/?level=boss) |
| The Fleet Deck | two hulls from a ship tileset, a gangplank between them, and the sea one blow away | [fleet](https://spuds0588.github.io/Kingdoms-Chess/?level=fleet) |
| The Court Horde | the court sends four carved things: an idol, a sphinx, a totem pole and a stone head | [horde](https://spuds0588.github.io/Kingdoms-Chess/?level=horde) |


## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:5174
npm run build    # static build in dist/
```

## Checks

```bash
npm run check     # tsc --noEmit
npm run simcheck  # headless sim checks
npm run playtest  # headless Chrome screenshots into .tmp/
```

## How it is built

- Strict TypeScript, Vite, one Canvas 2D renderer, DOM overlays, HTMLAudio pack samples. No game engine.
- `src/sim/` is headless: sparse tile map, path-checked chess moves, HP combat, hazards, relics, AI.
- `src/render/` only reads state. Every change goes through `World.applyAction(intent)`.
- PWA: `public/manifest.webmanifest` + `public/sw.js`. GitHub Pages ships every push to `main`.

## Controls

- Mouse: click a unit, then a gold diamond to move or a red frame to attack. Click empty ground to put it down.
- Touch: tap a unit, tap a target square to see what it hits, tap it again to move. A tap near a piece
  or a target still counts, so a finger does not need to be exact.
- A piece may also strike an enemy in one of the eight squares beside it and stay where it stands.
- A pawn that acts hits every enemy around it, so pawns hold a line instead of feeding one.
- One action is one move or one blow, for every piece. The field gives three actions a turn, and the
  last two boards give four; the pips in the corner are the whole budget, and no piece has a count of
  its own.
- A strong piece is strong by its reach. A rook runs 6 tiles, a bishop 5, a queen the whole line of 9,
  and each of them damages every enemy it passes on the road. A queen stops at the first enemy. A
  knight jumps and tramples what it crosses. A king walks two tiles for one action. Pick a piece and
  the HUD names it with its reach, so a long move is never a surprise.
- Once the board cracks, select a piece and press GUARD. It braces in place and strikes the first
  enemy that steps beside it, once a turn, and it answers the blow that kills it. Moving drops the
  guard. The button is greyed on the chess board, and its tooltip says why.
- A rock is rough ground: a step onto it breaks it and ends that move, and the next step walks on.
- In a meteor shower the rocks fall on a clock, not on your turn. A rock is in the air for under a
  second and there is no ring on the ground: a burning rock is coming down, and it hits for 3 where it
  lands and 1 on the four squares beside it. Keep your king moving.
- On a ship deck the sea is one blow away. A piece shoved over the rail falls in and is gone, and so is
  any enemy you push over. Watch your own pieces near the edge as much as theirs.
- A court boss leaps up to two squares and lands: every piece beside the landing square takes the quake,
  and no charge can shove the boss itself.
- Tap ground a piece cannot walk on and the game names the blocker (tree, banner, water).
- Win a board and the campaign map opens after the relic: pick the next circle to start that board.
- Drag the field to look around, and pinch with two fingers to zoom in or out.
- `Enter` ends your turn, `Escape` clears the selection.
- Phones: portrait and landscape both fit, the camera keeps the board on screen, and the HUD keeps
  clear of the notch and the home bar. Add the page to your home screen to play without the browser bars.

## Credits

All art comes from free packs, used with thanks. The full list is in `CREDITS.md`:

- **Ninja Adventure Asset Pack** — Pixel-boy and AAA · CC0 1.0 · <https://pixel-boy.itch.io/ninja-adventure-asset-pack>
- **Chess pieces and board** — FromEarthDev · <https://fromearthdev.itch.io/chess>
- **Pixor library** — Frakassets · CC0 1.0 · <https://pixor.art/library/>
- **SpritePilot weather and effect strips** — SpritePilot · CC0 1.0 · <https://spritepilot.com/free-game-assets/>
- **Meteor (animated) [64x64]** — Lluc Entertainment · CC BY 4.0 · <https://opengameart.org/content/meteor-animated-64x64>
- **[LPC] Ship** — bluecarrot16 · CC-BY 3.0 · <https://opengameart.org/content/lpc-ship>
- **Water+** — SciGho · CC BY 4.0 · <https://ninjikin.itch.io/water>
- **Stage music** — Juhani Junkala (SubspaceAudio), "Chiptune Adventures" · CC0 1.0 · <https://subspaceaudio.itch.io/indie-game-music-loops>

No AI-generated art. Full list in [CREDITS.md](CREDITS.md).

## Docs

[AGENTS.md](AGENTS.md) (working contract) · [TODO.md](TODO.md) (plan) · [HISTORY.md](HISTORY.md) (log)
