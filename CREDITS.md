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

## The court's monsters, the sky and the fleet

- `public/sprites/foes/wisp.png`: `Actor/Monster/Skull/SpriteSheet.png`, the floating flaming skull.
- `public/sprites/foes/slime.png`: `Actor/Monster/Slime/Slime.png`.
- `public/sprites/fx/meteor.png`: one 30 px rock frame from `FX/Elemental/Rock/SpriteSheet.png`.
- `public/sprites/fx/explosion.png`: `FX/Elemental/Explosion/SpriteSheet.png`, eleven 32 px frames,
  played where a meteor hits the ground.
- `public/sprites/props/boat.png`: `Backgrounds/Vehicles/Boat.png` (80x32), turned to lie along the
  water channel it is moored in.
- `public/sprites/props/sail.png`: `Backgrounds/Vehicles/Sail.png` (30x43), the mast at a ship's rail.

Both monsters and the boat come from the Ninja Adventure pack, already credited above, so no new
licence is added. The pack also ships `Backgrounds/Tilesets/TilesetWater.png`, but the game keeps
SciGho's open-water cell for the sea: the Ninja tiles read as cloud when they repeat.
