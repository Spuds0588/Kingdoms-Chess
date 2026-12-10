# MAP_BUILDING.md — how to build a board in Kingdoms Chess

Read this before you build or change a board. It is the map-building skill for this project: the
rules that make a board read as a place, the rules that make it a good fight, and the checks a board
must pass before it ships.

A board here is three things that must agree, always:

1. **A walkable mask** (`rows` in `stages.ts`), one character per 32 px cell.
2. **Art** under that mask, drawn cell for cell (`deck.png`, the floor sets in `assets.ts`).
3. **Starting squares** for both armies.

Most map bugs in this project came from those three disagreeing, not from bad art.

---

## 1. The board is drawn as text first

`stages.ts` holds each board as strings: `.` grass, `,` stone, `d` dirt, `s` sand, `~` water, `b` plank
bridge, `^` spikes, `#` rock, `T` tree, `%` bush, `P` palm, `C` crag (rocky coast boulder), `I` pillar, `E` gate. This is the mask, and
it is the source of truth for movement. The renderer reads the same rows to pick art.

Rules:

- **One idea per board.** Each stage adds one rule (fog, hazards, a gate, water). Do not stack two
  new ideas on one board.
- **Plan the flow on paper before you type a row.** Sketch the path from the army to the king and to
  any side objective. If a tile is not on a path, it is dead space: cut it.
- **Draw the shape, never the tile.** Work in blobs and lines, then let the mask decide the tiles.
- **Size to movement, not to fiction.** A piece walks one cell an action. A board 20 rows tall is
  eight actions of walking before contact. That is already the top of what a fight can carry.

## 2. Rules for land, water and coast

1. **A rectangle is not land.** Straight edges drawn with a ruler are the fastest way to make a board
   look unfinished. Alternate headlands and bays; cap a straight run at about 6 cells.
2. **Three scales of coastline.** One big lobe for the whole land mass, bays 4 to 8 cells across, then
   one-cell jitter every 3 to 5 cells. Large shape first, small jitter last.
3. **Use all the edges you have.** A rectangle only ever shows straight edges and four outer corners,
   so the inner corners and diagonals of the tile set never appear. Good shapes use them.
4. **Build a shore band, not a shore line.** The renderer draws the sea in five bands: deep water, two
   cells of shallow shelf, foam on the sand edge, the sand cell, then the grass lip. Mark the sand as
   `s` and leave the sea as `~`; do not hand-place shelf or foam. One cell of sand is enough for a
   beach, and two cells read as a wider shore on a big island.
5. **A bridge is not a bank.** A `b` plank spans open water and the sea under and beside it stays
   deep. Never put `s` on a cell beside a plank to "finish" the bridge, and never run a plank along
   the shore: the coast must stop at the bridge, not wrap it.
6. **Keep land at least 3 cells wide.** Two is a ledge. One is a bug.
7. **Islands cluster.** Two to four cells in a group, plus one satellite. Six lone one-cell islets are
   noise, not a place.
8. **Palms sit on the sand, one or two to an island.** A palm is punctuation, like a lone boulder:
   put it on a beach corner or where the eye enters the island, never in a two-cell lane.
9. **Never cut the map edge with a straight line of terrain.** End a board with water, cliff, dense
   forest, or a road that runs out of frame.
10. **Water is a weapon.** Lethal water is good design: it makes a shove a kill, and both sides can use
   it. But it must never be the only route, and a bridge must never be one cell wide.
11. **Bridges cross at the thin part and land on both banks.** A plank that ends in water is a trap
   that reads as a path. Make it two cells wide, put a real bank at each end, and keep water under
   the rest of the channel.
12. **Everything walkable is drawn walkable.** If the art shows a rail, a hull wall, a wave or a gap,
    the cell is not walkable. A mask measured from art must never be "filled in" by guesswork.

## 3. Rules for roads, props and quiet space

13. **A road is a graph, not a texture.** Join real places: gate, crossing, plaza, camp. A junction
    deserves a widened patch or a landmark.
14. **Roads follow the ground.** Cross water at its narrowest, change direction at a landmark, widen
    at gates and doors where feet wear the ground.
15. **Every road cell must know its neighbours.** Use the 16-cell mask table (`ROAD_CELLS`) so the
    verge lands on grass and the dirt meets dirt. Never lay a road from the plain dirt cells: it ends
    in a hard line.
16. **Clutter collects at edges, not on the path.** Prop density is high against walls, cliffs and
    trees, and near zero on the walkable centre line.
17. **Protect quiet space.** Half to two thirds of the walkable ground should be visually quiet. Keep
    the two cells in front of a door or a gate clear.
18. **A one-cell feature is punctuation.** Use a lone boulder, statue or bush at a junction, an
    entrance or the one square a piece must walk around. Never as wallpaper, and never in the middle
    of a two-cell lane.
19. **Tall art sorts against the pieces, ground art does not.** Trees, roofs and banners go in the
    sorted prop pass; floor cells go in the ground pass.
20. **Repetition is the tell.** Vary cells by a hash of the cell coordinate, not at random per frame,
    so the same board always looks the same. Keep the memorable art (a mark, a carve, a statue) off
    the base cell.
21. **One landmark per screen.** A lighthouse, a wreck, a gatehouse. It gives the player a way to
    talk about the board and a thing to walk toward.
22. **Judge at gameplay zoom with a piece in frame.** Seams and wrong cells that look fine at 4x are
    obvious at 48 px per cell with a pawn on top.

## 4. Rules for a tactics battlefield

23. **Two or three routes to the objective.** One route is a corridor; four dilutes the fight and the
    read. Make the routes differ by risk, not only by length: short and exposed, or long and covered.
24. **A chokepoint is a decision, not a wall.** A choke is good when forcing it costs tempo and going
    around costs something else. It is bad when it is the only door.
25. **Never resolve a route to one cell,** and that includes diagonals. Two passable cells is the
    minimum for any gate, bridge or gap.
26. **The objective sits behind a choke, with at least two ways in.** The player must choose an
    approach, and the defender must be able to be flanked.
27. **Side objectives sit off the main line,** about one per route, so the army has to split.
28. **Cover in bands.** Alternate dense pockets with open kill zones. Dense everywhere is a crawl,
    empty everywhere is a parade.
29. **Every strong position needs a flank.** High ground or heavy cover with no angle around it makes
    a stalemate.
28. **Elevation is rare and expensive.** One to three anchors a board at most, reached by one marked
    way up.
29. **Spawn by role.** Foot soldiers in front, lords behind their line, statues near the cover they
    want, and never a piece on a cell that is not walkable or that cannot reach the rest of the board.
30. **Keep the geometry legible.** A glance should tell what blocks, what kills, what covers. Cut
    terrain types until it does.
31. **Battlefields change once.** A tide, a flood, a crumbling wall: one change in the middle of a
    fight gives a second act without new geometry.
32. **Fog needs cover to hide in.** A fog board without bushes, trees and pillars is a straight walk
    in the dark.

## 5. How this project applies the rules

- **Land shapes.** Build the mask as a shape, then convert: run a small Python helper or draw the
  rows by hand, and keep the row length exactly `w`. Never let art and mask drift apart.
- **Coast bands.** `~` is the sea; the shore is the `,` or `d` row next to it. Put the band in the
  mask, not in the prop pass.
- **Bridges.** `b` is a plank bridge: walkable, drawn as the sea plus the fleet's plank boards, two
  cells wide. The `bridge` table in `stages.ts` is the place to add one.
- **Whole sprites, not assembled fragments.** When a building is needed, build the whole building
  once in `tools/pixelart.py` (see `gate()`), and draw it over one tile. A crop that ends in the
  middle of a course reads as a half-drawn sprite.
- **Whole ships, not tiles of a ship.** `tools/fleet.py` cuts the artist's hulls, and
  `tools/deck-board.py` lays them out and prints the mask. A deck a piece stands on is a whole hull.
- **The mask comes from the art.** For a deck board the tool decides walkable cells by the pixels:
  a cell is deck only when the whole cell is flat deck timber. Do not type those rows by hand.

## 6. Checklist before a board ships

1. Name the board's one idea and its landmark.
2. Sketch the route from the army to the king. Count actions to contact. Cut dead space.
3. Write the rows. Check every row is `w` wide.
4. Check the coast has headlands and bays, not ruler lines; check no cell is a one-cell ledge.
5. Check every water cell is death, and every death cell is drawn as water.
6. Place units on walkable cells only, none on a hull edge or a rail, none boxed in.
7. Run `npm run simcheck`. It checks spawns, water, row length, reachability, fog budget.
8. Look at the board in the browser at the start framing and at every edge. Look at a phone size.
9. Look at the mask over the art (`tools/deck-board.py` prints it, or draw it on the sprite) and
   confirm no walkable cell sits on a rail, a wave or a gap.
10. Only then ship: bump `ASSET_V` in `assets.ts` if art changed, and `CACHE` in `public/sw.js`.

## 7. Mistakes this project already made

- **A rectangle with a water cutout is not an island.** The salt boards are land bands with holes.
  They pass every check and read as a floor plan. They need coastlines.
- **A gap fill in a mask is a lie.** The fleet tool filled one- and two-cell holes in a row, so a
  hole in the hull and a rail cell became walkable and pieces started in the water.
- **A cropped building looks unfinished.** The first gate was the pack's arch cut mid-course.
- **A stale image looks like a bug in the map.** An art file that keeps its name is served from cache,
  so a redrawn hull looked like a missing ship. Bump the art version.
- **Props were once placed by eye.** They clumped on paths and left the edges empty.

## 8. Sources

Map building from tile sets:

- [Tiled — Using Terrains](https://doc.mapeditor.org/en/stable/manual/terrain): 16-cell corner sets,
  edge sets and the 47-tile blob set, and when to use each.
- [Tiled — Layers](https://docs.mapeditor.org/en/stable/manual/layers): ground, terrain, paths, props,
  overhang. The layer order this project follows.
- [Godot — Using TileSets](https://docs.godotengine.org/en/latest/tutorials/2d/using_tilesets.html):
  terrain matching modes, and why variants matter.
- [cr31 — Blob Tileset](https://web.archive.org/web/20230101/https://www.cr31.co.uk/stagecast/wang/blob.html):
  the 8-bit neighbour mask and the clean-up of one-cell holes.
- [Red Blob Games — Island shaping](https://www.redblobgames.com/maps/terrain-from-noise/islands.html):
  keep a coastline irregular and still an island.
- [Slynyrd — Top Down Tiles part 1](https://www.slynyrd.com/blog/2019/8/27/pixelblog-20-top-down-tiles)
  and [part 2](https://www.slynyrd.com/blog/2023/3/26/pixelblog-43-top-down-tiles-part-2): negative
  space, contrast, building edges from one texture.
- [Aran Ink — Celeste tilesets](https://aran.ink/posts/celeste-tilesets): random edge variants and the
  infill-plus-outline contrast that separates floor from wall.
- [PixeMaker — tileset guide](https://pixemaker.com/how-to-make-a-pixel-art-tileset): why two terrains
  side by side draw a ruler line.
- [Spritefy — seamless tilesets](https://spritefy.com/blog/seamless-pixel-art-tilesets): seam stress
  tests and keeping memorable art off the base tile.
- [Daniel's Maps — top-down cliffs](https://danielsmaps.com/tutorials/top-down-cliffs): cliff faces as
  stacked bands, and how face height reads as height.
- [BotW triangle rule](https://www.gamedeveloper.com/design/5-design-lessons-learned-from-i-the-legend-of-zelda-breath-of-the-wild-i-):
  silhouettes that make a choice and hide what is behind.
- [Fire Emblem Awakening interview](https://www.rpgsite.net/interview/12657-fire-emblem-awakening-official-developer-interview-archive):
  graph paper first, placeholder terrain, one purpose per map.
- [Stardew Valley — Modding:Maps](https://stardewvalleywiki.com/Modding:Maps): named layers, and tall
  art sorted against the player.
- [PokéCommunity — Mapping Routes](https://daily.pokecommunity.com/2017/09/14/fangame-tutorials-mapping-routes):
  route width, direction, no accidental mazes.

Tactics and army maps:

- [Fire Emblem Universe — Map Design and You](https://feuniverse.us/t/map-design-and-you-a-guide-on-map-designing/4082):
  flow, dead space, one-tiling, side objectives.
- [Into the Breach postmortem (GDC 2019)](https://media.gdcvault.com/gdc2019/presentations/Into%20the%20Breach%20Postmortem%20Final.pdf)
  and [Game Developer on its design](https://www.gamedeveloper.com/design/reimagining-failure-in-strategy-game-design-in-i-into-the-breach-i-):
  hand-built 8x8 boards, no unsolvable pockets.
- [RPS — Into the Breach interface](https://www.rockpapershotgun.com/into-the-breach-interface-design):
  three attack shapes only, because more was unreadable.
- [XCOM 2 — Plot and Parcel (GDC 2018)](https://media.gdcvault.com/gdc2018/presentations/Hess_Brian_PlotAndParcel.pdf):
  cover density and line of sight as the map's real content.
- [Advance Wars manual](https://archive.org/download/NintendoGameBoyAdvanceManuals/Advance%20Wars%20(USA)%20(Rev%201)_hocr.html):
  fog of war, woods that hide, roads and bridges with no defence bonus.
- [Wesnoth — Defence and resistance](https://wiki.wesnoth.org/Defense_and_resistance): terrain bonus
  tied to unit type.
- [Wargroove — Terrain table](https://wargroovewiki.com/Terrain): bridge 0 defence, beach penalty.
- [AWBW mapmaking guide](https://thegamerasd.github.io/AWBW-Mapmaking-Guide/beginner/introduction_to_mapmaking.html):
  small boards, symmetry, few bases.
- [Level Design Book — Circulation](https://book.leveldesignbook.com/process/layout/flow/circulation):
  why most maps use two or three lanes.
- [Multiplayer map guidelines](https://www.gamedeveloper.com/design/multiplayer-map-game-design-guidelines):
  risk and reward per route, and never stacking height with the best resources.
