# Credits

Kingdoms Chess uses these free asset packs. Thank you to the artists.

| Asset | Author | License | Source |
| --- | --- | --- | --- |
| Ninja Adventure Asset Pack — tilesets, UI theme, item and FX sprites, flags, SFX, music | Pixel-boy (and AAA) | CC0 1.0 | https://pixel-boy.itch.io/ninja-adventure-asset-pack |
| Chess pieces and board | FromEarthDev | Free to use (see pack page) | https://fromearthdev.itch.io/chess |
| Open sea tile — "Water+" | SciGho | CC BY 4.0 (credit required) | https://ninjikin.itch.io/water |
| Stage music — "Chiptune Adventures" (Stage 1, Stage 2, Stage Select, Boss Fight) | Juhani Junkala (SubspaceAudio) | CC0 1.0 | https://opengameart.org/content/4-chiptunes-adventure · https://subspaceaudio.itch.io/indie-game-music-loops |
| Press Start 2P (title and menu art text) | CodeMan38 | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Press+Start+2P |
| Silkscreen (buttons and links) | Jason Kottke | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Silkscreen |
| Pixor library — the shrine idol and the wooden chess horse the courts field | Frakassets | CC0 1.0 | https://pixor.art/library/ |
| Meteor (animated) [64x64] — the falling rock | Lluc Entertainment | CC BY 4.0 | https://opengameart.org/content/meteor-animated-64x64 |
| [LPC] Ship — the whole ship the fleet deck stands on | bluecarrot16, commissioned by Sander Frenken | CC-BY 3.0 (also OGA-BY 3.0+ / GPL 2.0+) | https://opengameart.org/content/lpc-ship |

Both fonts are self-hosted from `public/fonts/` (latin subsets, woff2), with their licence files beside
them: `public/fonts/press-start-2p-OFL.txt` and `public/fonts/silkscreen-OFL.txt`.

- Pixel-boy / Pixel Archipel: https://pixel-boy.itch.io/ — Patreon: https://www.patreon.com/pixelarchipel
- AAA: https://www.instagram.com/challenger.aaa/

## What we use from the Ninja Adventure pack

- Ground: `Backgrounds/Tilesets/TilesetFloor.png` (grass, dirt track, pale stone slabs, brick).
- Props: `TilesetNature.png` (trees, rocks, bushes), `Backgrounds/Animated/Flag/FlagRed16x16.png` (banners).
- Hazard: `Backgrounds/Tilesets/TilesetHole.png`, spike cells on a 6×1 strip.
- Marks: `Items/Object/Skull.png` (a killing blow), `Items/Action/Hit.png` (a hit), `Items/Symbol/Downgrade.png` (an enemy that can answer).
- Effects: `FX/Magic/Circle/SpriteSheetWhite.png` and `SpriteSheetOrange.png` (move markers, the enemy telegraph).
- Sea: one open-water cell from `Water+.png` in SciGho's Water+ pack, cropped by `pixelart.py` to
  `public/sprites/tiles/water.png`. The pack's water replaces the Ninja pack's cloud-like water tiles entirely.
- Menu art: `Ui/Theme/Theme Wood/` nine-slice panel, buttons and inventory cell.
- Runtime music: "Story (Short)" (menu) and "Tension". Runtime SFX: hit, move, coin, power-up,
  accept, explosion, alert and slash cues.

## Stage music

One song per stage, from Juhani Junkala's CC0 "Chiptune Adventures" pack (OpenGameArt). The files
are re-encoded to Ogg Vorbis at `public/audio/music/stage1..4.ogg`:

| Stage | Track | File |
| --- | --- | --- |
| 1 — The Old Board | Stage 1 | `stage1.ogg` |
| 2 — The Meadow | Stage 2 | `stage2.ogg` |
| 3 — The Iron Gate | Stage Select | `stage3.ogg` |
| 4 — The Throne Room | Boss Fight | `stage4.ogg` |

The credits panel in the game names the track for the stage the player is on and links to the
artist's music page.

Recoloured copies (`panel-beige.png`, `btn*-beige.png`) are made from the theme pack with
`python3 tools/pixelart.py recolor`. They are still the same art, on a beige ramp.

All art in this game is hand-authored pixel art from those packs or a recoloured copy of it.
No AI-generated art is used, and nothing on screen is painted with canvas shapes or CSS gradients.

## The court's other board pieces, the sky and the ship

- `public/sprites/foes/idol.png`: the front frame of `idol-selout-48.png` from Frakassets' Pixor
  library (CC0). A carved shrine figure standing on a stone plinth, so it reads as a piece on a board.
- `public/sprites/foes/toyknight.png`: the front frame of `chess-knight-selout-48.png` from the same
  library: a wooden chess horse from another set, with its own turned base.
- `public/sprites/fx/meteor.png`: `Meteor1`, `Meteor2` and `Meteor3` from Lluc Entertainment's
  "Meteor (animated) [64x64]" (CC BY 4.0), cropped to the 16x32 rock and flame and laid out as one
  three-frame strip. The rock burns all the way down.
- `public/sprites/fx/explosion.png`: `FX/Elemental/Explosion/SpriteSheet.png` from the Ninja pack,
  eleven 32 px frames, played where a meteor hits the ground.
- `public/sprites/tiles/deck.png`: one whole ship from **bluecarrot16's [LPC] Ship** (CC-BY 3.0). The
  pack ships a Tiled map (`lpc-ship-preview.tmx`) and its README explains the layer order: deck, then
  ship, then masts, then sails. The game renders exactly those two layers of one ship in that map —
  the deck and the ship itself — at 32 px to the tile, and draws that one image one tile to a board
  cell. Nothing in it is placed by hand or at random: the arrangement is the artist's own.

The Ninja pack also ships `Backgrounds/Tilesets/TilesetWater.png`, but the game keeps SciGho's
open-water cell for the sea: the Ninja tiles read as cloud when they repeat. The boat and the sail
props from the previous pass are gone: the deck is the whole ship now.
