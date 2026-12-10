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
| Pixor library — the shrine idol and the carved sphinx the courts field | Frakassets | CC0 1.0 | https://pixor.art/library/ |
| SpritePilot weather and effect strips — the meteor blast, the rain and the drop bursts | SpritePilot | CC0 1.0 | https://spritepilot.com/free-game-assets/ |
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
- `public/sprites/foes/sphinx.png`: the front frame of `sphinx-selout-48.png` from the same library:
  a carved guardian with an Egyptian headdress, standing on its own plinth. The wooden chess horse of
  the previous pass is gone: beside a chess knight it read as the same piece twice.
- `public/sprites/foes/totem.png` and `public/sprites/foes/stonehead.png`: the front frames of
  `totem-selout-48.png` and `stone-head-selout-48.png` from the same Pixor library (CC0): a winged
  pole of carved faces, and a great carved head with moss on its crown. They stand in the court beside
  the idol and the sphinx, at the same size and on the same square.
- `public/sprites/props/fortress.png`: one whole castle gate, drawn by `python3 tools/pixelart.py
  gate` in the stone and the brick of `TilesetTemple.png` in the Ninja pack. A tower with its
  battlement, its arrow slits and its pennant on each side, a curtain wall between them, a pitched
  roof over the gate, an arched doorway cut through to the dark hall, a lantern each side of the door
  and a plinth under it. The sheet's own gate crop ends in the middle of a brick course and reads as a
  half-drawn sprite, so the building is whole: nothing is cut at its edge. That is the fortress gate
  the run is won at.
- `public/sprites/fx/puddle.png`: three 32 px pools, in the sea's own blues (SciGho's Water+ cell,
  `tiles/water.png`) on three hand-drawn pool shapes, each with a damp edge on the ground and a rim one
  step from the pool's own colour. `python3 tools/pixelart.py puddles` builds it. No pack turned up a
  puddle sprite that fits the 16 px field, so the shape is the project's own and the water is the
  pack's. There is no pale line and no navy line in a pool: on a 32 px sprite they read as scratches.
- `public/sprites/fx/meteor.png`: `Meteor1`, `Meteor2` and `Meteor3` from Lluc Entertainment's
  "Meteor (animated) [64x64]" (CC BY 4.0), cropped to the 16x32 rock and flame and laid out as one
  three-frame strip. The rock burns all the way down.
- `public/sprites/fx/blast.png`: `explosion-16px_strip10.png` from SpritePilot's CC0 weather and
  effects pack: ten 16 px frames of a tight burst, played where a meteor hits the ground. The Ninja
  pack's own fireball (`FX/Elemental/Explosion`, 32 px frames drawn at 2.1 cells) was too big and was
  cut off at the rim of the board, so it is gone.
- `public/sprites/fx/rain.png`: `rain-16px_strip16.png`, sixteen 16 px frames of falling drops, and
  `public/sprites/fx/rain-splash.png`: `rain-splash-16px_strip8.png`, eight frames of a drop bursting.
  The rain board draws both over the board only, sparse, so the water is weather and not a screen.
- `public/sprites/tiles/deck.png`: two whole hulls from **bluecarrot16's [LPC] Ship** (CC-BY 3.0),
  laid out as a fleet of three ships. The pack ships a Tiled map (`lpc-ship-preview.tmx`) and its
  README explains the layer order: deck, then ship, then masts, then sails. `tools/fleet.py` renders
  those two layers of the flagship and of its tender; `tools/deck-board.py` then lays them alongside
  one another — never bow to stern — adds the tender a second time, turned end for end, and lays a
  plank over each gap. No tile inside a hull is placed by hand or at random: the arrangement inside
  each ship is the artist's own.
- `public/sprites/tiles/gangplank.png`: our own plank, drawn by `tools/deck-board.py` from the deck's
  own timber: boards laid across the walkway, a dark kerb down each side, three cells wide and as long
  as the water between two decks. The same boards are the bridge `b` of every sea stage. No rope
  bridge and no log steps: a gangplank is a plank road.

The Ninja pack also ships `Backgrounds/Tilesets/TilesetWater.png`, but the game keeps SciGho's
open-water cell for the sea: the Ninja tiles read as cloud when they repeat. The boat and the sail
props from the previous pass are gone: the deck is a whole hull now.

## Coast and beach

- **Top down grass, beach and water tileset** - impossiblerealms - CC0 1.0 - https://opengameart.org/content/top-down-grass-beach-and-water-tileset
The sand for the island shore. `python3 tools/pixelart.py beach` lifts the pack's one dark sand tone to a pale
beach and writes `public/sprites/tiles/beach.png`; the source sheet is `tools/beach-src.png` and is not shipped.
`python3 tools/pixelart.py verge` cuts the island grass into a ragged lip (`verge.png`), so grass and sand meet
in a broken line. `python3 tools/shore.py` draws the two water bands in the sea cell's own tones: `shallow.png`
(one seamless shelf cell, drawn at half alpha so the tide moves under it) and `foam.png` (sixteen cells, one for
each way a water cell can face land).

## Palms

- **Palms** - fryhet - CC0 1.0 - https://opengameart.org/content/palms
The island palm (`public/sprites/props/palm.png`, cropped to 46x52). A palm is low cover like a bush: a piece
walks past the trunk and under the fronds.
