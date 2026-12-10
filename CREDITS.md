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

## Breakable cover and field guns

- `public/sprites/props/fence.png`: cell 10,5 of the Ninja pack's `Backgrounds/Tilesets/TilesetHouse.png`
  (wooden palings), used as the breakable wall.
- `public/sprites/props/crate.png`: `Items/Object/CrateEmpty.png`, padded to 16x16.
- `public/sprites/props/powder.png`: `Items/Projectile/CrateDynamite.png`, padded to 16x16.
- `public/sprites/fx/explosion.png`: `FX/Elemental/Explosion/SpriteSheet.png`, eleven 32 px frames.
- `public/sprites/props/cannon.png` and `catapult.png`: drawn by hand in this project, on the 16 px
  grid, by `python3 tools/pixelart.py siege`. No pack art, no AI.
