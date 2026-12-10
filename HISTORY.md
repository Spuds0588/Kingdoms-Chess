# HISTORY — Kingdoms Chess

Append-only. Newest entry at the bottom.

## 2026-12-10 — pass 48: ships alongside, water that holds, and a camera that scrolls

The owner's second look at the same three boards: the fleet still boarded bow to stern over a rope
bridge, the puddles were clipped and streaked with green, the meteor map was too far away on a
desktop, and the fortress was still half a building.

- **Two ships lie side by side.** `tools/deck-board.py` takes the two hulls `tools/fleet.py` cuts out
  of the ship pack, lays them one above the other — both pointing the same way, three cells of open
  sea between them — and prints the stage's rows. A hull that runs to the frame edge reads as a ship
  sailing on out of the picture, not as a sprite sliced down the middle.
- **The gangplank is a plank.** The rope bridge from Xavier4321's "Wood Bridge" is gone, with its
  pack and its manifest row. The tool draws the plank itself from the deck's timber: boards laid
  across the walkway, a dark kerb down each side, three cells wide and as long as the water between
  the decks. It is the only road from one ship to the other.
- **Storm water holds.** Every pool is now drawn two pixels inside its sprite, so the damp ring is
  never cut off by the cell edge, and the ring is grey-blue instead of green. The pool is sky at the
  far edge, sea through the middle and shadow at the near edge, with pale ripples.
- **The camera scrolls instead of shrinking.** A demo board keeps a readable cell (48 px on a
  desktop, 40 on a phone) and the board scrolls when it is bigger than the screen: the 22-row meteor
  road and the 23x19 fleet deck both travel under the camera, by drag, pinch or the follow of the
  army. The strip above the turn buttons is deeper on a phone, so no piece hides under END TURN.
- **A whole gatehouse.** `python3 tools/pixelart.py gate` no longer crops a wall that stops in the
  middle of a course. It draws the gate from the temple's palette: brick courses, a stone coping,
  merlons, an arched doorway with a keystone, a plinth and the shadow under it.
- Checks: `npm run check`, `npm run simcheck`, `npm run build`, `pixelart.py credits` (68 credited, 72
  shipped, 10 packs). `sw.js` → `kc-v44`.

## 2026-12-10 — pass 47: floors that lie flat, and a deck a piece stands on

The owner sent three screenshots: the fleet deck, the meteor road and the rain board. The floors and
the sprites did not read as the things they stand for.

- **The track turns properly.** `SOIL` named cells that carry a grass edge, so a road had green blobs
  in the middle of the dirt, and the old 4x4 block never matched the joins it was asked for. The
  track is now `ROAD_CELLS`: sixteen cells measured from the sheet, indexed by a mask of the sides
  that hold grass (1 left, 2 top, 4 right, 8 bottom). `drawRoad` reads the mask off the board and
  draws the cell that fits, and `SOIL` is plain earth only.
- **One green per board.** The meadow and island grass lists mixed the pack's two greens, which drew
  a checkerboard of squares across the field. Each list names one family again.
- **The fleet's deck is the deck.** The stage's rows reached onto the hull's near face, so the army
  stood on the outside of the ship. The rows are now measured from `deck.png` itself by
  `python3 tools/fleet.py --mask public/sprites/tiles/deck.png`: a cell is deck when it is flat deck
  timber, the plank is read back over the bulkhead, the near face (rows 10 to 12) is always water,
  and a board that is not joined to the deck is dropped. The demo's army starts on the flagship and
  the court on the tender.
- **Standing water is water.** `pixelart.py puddles` rebuilt the pool from the sea's own blues: sky
  at the far edge, the sea across the middle, a dark wet rim, two ripples and a soft damp ring. No
  grey outline, no navy pebble.
- **The bush is a shrub.** The prop named a grass tuft with a hard dark outline that read as a
  sticker at cell size; it names the flat round shrub instead.
- **The meteor road reaches the door.** The track ran up column 4 while the gate stood at column 5,
  so the last two cells of road stopped beside the fortress. The road now runs up column 5 into it.
- **Three checks moved with the deck.** The rail test, the shove-over-the-rail test and the stray-piece
  test used cells from the old rows, so two of them tested the deck itself. They now use the deck's
  far edge and the sea above it.
- Checks: `npm run check`, `npm run build`, `npm run simcheck`. `sw.js` → `kc-v43`.

## 2026-12-10 — pass 46: one action, more reach

The owner found the separate action counts confusing: a queen with three moves of her own while the
HUD said the turn had two actions. The fix is one count, and power moved into reach.

- **One action is one move or one blow.** `actionsLeft` returns the turn's actions for every piece
  (`st.actions`), queen and king included: `LORD_ACTIONS`, `LINE_ACTION_CAP` and the early return in
  `spend` are gone. `lordUsed` stays only for the boss, which still acts twice a turn.
- **Reach is the power.** `SLIDE_RANGE` is 6 for a rook, 5 for a bishop and 9 for a queen, and a line
  piece still damages every enemy it crosses in that one action. `REACH` in `pieces.ts` is the table
  the HUD reads. A knight jumps once an action and tramples its two squares; a field pawn walks one
  step an action.
- **A king walks two tiles for one action**, still capped at two tiles a turn by `KING_STEPS`, so a
  fleeing king can still be run down. He is the only piece that stacks two steps into one road.
- **The field gives more actions, in the open.** Every kingdoms stage went up one: three a turn, four
  on the catapult deck and the rogue mind. The moves the lords used to make off the books are now the
  whole army's moves, and the pips show all of them. Without this the AI ground out thousand-turn
  draws: the tempo experiment in `simcheck` runs put every stage back under 200 turns.
- **The HUD says what a piece does.** A new row names the picked piece and its reach, with `HITS ALL`
  on the line pieces: "ROOK · REACH 6 · HITS ALL". The old PIECE row of per-piece pips is gone because
  there is no second budget to show.
- **Two fixes the longer reach exposed.** The AI now values closing the distance above the risk of a
  six-tile line, or a cautious side shuffles for ever. And `checkStatus` checks the white king before
  the black one: a blow that took both kings left the board playing on with no kings at all.
- Checks: `npm run check`, `npm run simcheck` (rewritten 2i, 8c and 8d; every stage still resolves,
  slowest at 528 actions), `npm run build`. `sw.js` → `kc-v42`.

## 2026-12-10 — pass 45: a whole gate, a long road and a bridge

Owner's second pass on the weather boards, and what it changed:

- **The fortress is one whole building.** The last pass cropped an arch and a roof peak out of
  `TilesetTemple.png`, so the gate looked like a fragment of a sprite. `python3 tools/pixelart.py
  gate` now takes the pack's hipped roof whole, cuts the battlemented wall on the middle of its
  archway and mirrors it, and fills a dark hall in behind the doorway: a complete gatehouse, 144x146,
  with nothing cut in half. The gate is drawn 2.2 cells tall over the `E` tile.
- **The board is longer.** The meteor run is 10x22, twice its old length, with a dirt road running
  from the army's square all the way to the door, so the walk is the drama and the sky has time to
  take pieces on the way.
- **The door is a goal, not ground.** `singleMoves` offers the gate to any white piece but the king
  that stands beside it, whatever road its own kind walks. A bishop one square from the door jumps
  that square and is inside, scores and leaves the field. An enemy on the gate holds it shut.
- **The fleet's hulls no longer touch.** The tender moved back a hull's width, so open sea runs
  between the decks, and `public/sprites/tiles/gangplank.png` — a rope-bound board from Xavier4321's
  CC0 "Wood Bridge" — is laid over the gap in three lengths. It overlaps one board of each deck, it
  is the only road from one ship to the other, and it is three cells deep, so a rank crosses it.
- **Puddles are sprites.** The old pool was the sea's cell clipped to an ellipse with a stroke round
  it, which read as a blue tile. `python3 tools/pixelart.py puddles` cuts the water cell to three
  hand-drawn pool shapes, each with a damp edge on the ground, a lip that catches the sky and two
  ripples. The renderer picks a shape from the tile's seed.
- **Two more court statues.** `totem` (7 HP, 2 atk) and `stonehead` (9 HP, 3 atk, throws a piece three
  squares) join the idol and the sphinx from the same CC0 Pixor library. Both strike every square
  beside them when they act, like the idol. The horde board shows all four; the throne fields a totem
  and the rogue mind a stone head.
- Docs: AGENTS rules for the doorway, the plank and the longer board; CREDITS and the manifest (an
  eleventh pack, the gangplank, the puddles, the two statues); README rows; `sw.js` → `kc-v41`.
- Checks: `npm run check`, `npm run build`, `npm run simcheck` (the doorway jump, the plank and the
  two statues are new cases), `pixelart.py credits`.

## 2026-12-09 — v1 build start

Goal: read the planning doc and asset packs, set the working agreement, then build v1.

Done:
- Read the AI Studio planning export (PRD, implementation guide, task list) and the DEFLECT repo
  (stack, PWA + Pages workflow, headless/view firewall, audio engine, dev-env cleanup rules).
- Wrote `AGENTS.md`, `TODO.md`, `HISTORY.md`.
- Design decision: 4 stages. Stage 1 is a dry chess program that cracks on the first capture. Later stages
  add terrain, hazards, relics and a boss King. One piece activation per turn at stage 1, two later.

Learned:
- The Ninja Adventure pack is CC0 (Pixel-boy + AAA). Character sheets are 64x112 (4 frames x 7 rows).
- The chess pack pieces are 2-frame sheets (white | black), 48 px per frame, heights 80/96/112.
- Chess board PNG is 448x400: a 448x352 playfield plus a 48 px front lip that must be cropped out.

## 2026-12-09 — v1 vertical slice built

Goal: a playable four-stage web build with the chess-to-kingdoms reveal.

Done:
- `src/sim/`: sparse Map grid, path-checked knight L-moves, HP combat with slide-back, hazard-on-pass
  with halt, relics as small functions, seeded AI, `[KC:...]` logging. Check is warning-only.
- `src/render/`: Canvas 2D, integer pixel scale (16 px source, 2-7x), chess board and pieces for the
  boring phase, procedural terrain + TilesetNature crops for the kingdoms, HP frames, floats, CRT.
- `src/main.ts`: screens, reveal sequence, enemy telegraph, relic pick, save, PWA registration, QA hooks.
- `tools/pixelart.py`: grid/crop/sheet/credits/icons. `assets.manifest.json` is the credit ledger.
- `tools/sim-check.ts`: 20 headless assertions. `tools/playtest.mjs`: one-page Chrome harness.

Checks: `tsc --noEmit`, `npm run simcheck` (all pass), `npm run build`, `npm run playtest`
(15 screenshots at 1280x720 and 390x844, zero console errors).

Learned / decided:
- Service workers must not register in dev. The precache of `./styles.css` served a stale sheet on the
  second load and the whole DOM overlay vanished. Now: production-only registration, network-first
  navigation, `./` as the only precache entry.
- Headless Chrome does not composite the DOM layer of a background tab. The playtest reuses one page.
- Two lone Kings used to shuffle forever (+26 king move penalty). Progress must be scored as a delta and
  a lone King must hunt; the penalty is now 0 for a lone king.
- AI capture test rejected moves because the first move ended the turn; tests now set `turn` explicitly.

Next: owner playtest of stage 1, then pacing and readability fixes from that feedback.

## 2026-12-09 — self playtest pass (owner busy)

Goal: play the build several times and tune it before the owner sits down with it.

Done:
- `tools/autoplay.mjs` plays a whole run through the real UI (buttons, relic cards, canvas clicks).
  `tools/edge-check.mjs` covers forced reveal, end turn, defeat retry, and save continue.
- The illusion now breaks only on the **player's** first capture, or after four quiet player moves.
  The computer's early captures no longer crack the board, so the dry chess phase survives.
- Difficulty: black veterans in stages 3-4 (+1..3 HP), gate King 20, throne King 32.
- AI: a lone King now hunts (two Kings used to circle forever), long empty slides score -6, so
  rooks stop diving to the far rank.
- Telegraph: 520 ms hold, filled red tiles and a 3 px line. Move diamonds and breadcrumbs are bigger.
- A hazard death now leaves the body on the spike tile (ghost and state agree).
- After the reveal: a toast explains HP, two actions and the kill-the-King win rule.
- Toast sits below the board so it cannot cover the bottom rank.

Checks: `npm run simcheck` (22 assertions), `npm run build`, full autoplay run (4 stages, 0 console
errors), edge flows (8/8 pass), visual pass on the selected-unit and telegraph frames.

Second pass (same day):
- `?fast=1` scales battle waits to 0.15x for QA runs; the reveal keeps its full timing. A full four-stage
autoplay now takes ~90 s instead of 5+ minutes.
- Full-run stats: stage 1 ends with 2 units alive, stage 2 with 6, stage 3 with 4 (47 player actions,
the longest stage), stage 4 with 2. Close finishes, no stalls, 0 console errors.
- Removed the start-of-battle toast: the HUD already carries the hint, and the toast covered the back
rank. The post-reveal toast stays because it explains HP and the win rule.

Learned:
- A full run is ~4-6 minutes with animations. Stage 3 is the slowest (corridors, 32 HP guard).
- Playtest scripts must reuse one page, and long runs must be backgrounded; a 5 minute foreground
  timeout kills Chrome mid-run.

Next: owner feedback on the illusion, pace and army readability.

## 2026-12-09 — sprite-only assets, chess-piece armies, the four-move reveal

Goal: the owner's project rule (no asset that is not a sprite) plus their playtest notes.

Done:
- Rule recorded in `AGENTS.md`: use a shipped sprite, make a new copy with `tools/pixelart.py`
  (crop, sheet, `recolor`), or add a credited itch.io pack. Canvas may only draw text, health bars,
  fog masks and screen shake/flash/glitch.
- Every army is chess pieces in every stage. The 12 character sheets are deleted; units, deaths and the
  HUD portrait all use the chess pack.
- Stage 1 is plain chess for four player moves. Then six rows are inserted above the board, the black
  court pulls back to the new north, the field becomes real grass with a dirt track, and fog of war hides
  the far side, so the player has to fight forward.
- One new element per stage: 1 field + fog, 2 second action + obstacles, 3 hazards, 4 boss King. Stage 1
  keeps one action a turn after the reveal.
- Hover previews the outcome: hit sprite plus damage, a skull when the hit kills, and a red arrow on every
  enemy that could answer the square the piece would end on (`World.threatsAt`).
- New sprites: TilesetFloor ground, TilesetHole spike cells, Skull/Hit/Downgrade marks, magic-circle FX,
  flag banners, Theme Wood nine-slice menus (with beige recolours for the 1987 screens). Grey flagstone and
  red carpet strips are `pixelart.py recolor auto:` output.
- Removed: character sprites, procedural water, the hand-drawn pillar, canvas shadows, vignette and motes.

Checks: `tsc --noEmit`, `npm run build`, `npm run simcheck`, `node tools/edge-check.mjs`, full autoplay,
and screenshots of the title, chess board, reveal, fogged field, hover-kill state, and stages 2-4.

## 2026-12-09 — Owner review pass: zoom, camera, fog, HUD, centring

Owner verdict on the previous pass: "this looks way worse and broken", and the sprite-only rule was
wrong. Fixes made:

- **Chess pieces are centred** on their squares. Each piece is drawn from its measured art bbox at
  `1.16 x cellH`, feet on the square's bottom edge, horizontal centre on the square's centre. The old
  draw used the full 96 px sheet cell, so pieces with wide margins (king, knight) sat off-centre.
- **The field stays zoomed in.** One tile is `round(min(w,h)/9/8)*8`, clamped 56..88 CSS px (80 at
  1280x720). The camera pans; it never zooms out to fit the map.
- **Drag to look.** A press that moves more than 3 px pans the camera; a press that does not move is a
  click. The camera re-centres when the mode changes (chess 48x40 cells -> field square cells) and
  `ensureVisible` brings the acting unit on screen during the enemy turn.
- **Fog is fog.** The fog layer is now screen sized: fill the whole screen, punch a hole for every tile
  the army sees, blur the mask by `cell * 0.34`, draw at 0.9 alpha. It reads as a dark veil with a soft
  clearing, not as black squares, and it fades into the sky beyond the board edges.
- **Trees were the wrong sprite.** The old rect (208,256,32,48) is the small desert tree whose trunk is a
  flat orange column, drawn 3 cells tall. Now (48,288,48,48) — the full leafy tree with roots — drawn
  two cells square, roots on the tile.
- **HUD cut to one button.** Top left: turn + action pips. Top right: mute and menu icon buttons. Bottom
  right: END TURN. Deleted the side panel, unit card, move log and permanent stage name; the stage name
  is a toast at the start of a stage.
- Maps: the meadow reveal uses a single dirt trail instead of pink patches; the Iron Gate moss is a
  left-hand bank of growth, not a plus sign; the Throne carpet is a two-wide runner from the black King
  to the white army, with banners flanking it.
- AGENTS.md: the "sprites only" rule is replaced by "pixel art, hand made or packed, never AI". The owner
  allows simple hand-made assets when no pack sprite fits.

Learned:
- `body.boring .hud` beat the plain `.hud` override on specificity, so the old paper skin painted over
  the whole board. Later rules only win at equal specificity.
- The canvas was fine while the screenshot looked blank: the canvas had pixels, the CSS was on top. Check
  the DOM layer before rewriting draw code.

## 2026-12-09 — Owner pass 2: feel, rules, fog clouds, minimap

- **Markers back to boxes and dots.** One hint language for both boards: a thin box on the selected
  piece, a thin box on the hovered cell, small dots on every square the road passes, a box on the
  square that takes the hit (red when lethal) and the damage number. The chess screen used to keep the
  older sprite rings; it now calls the same `drawHints`.
- **Smooth camera.** The camera has a target (`camTX/camTY`) and eases toward it every frame. Selecting
  a piece, an enemy action and the trip back to the nearest white piece are all eased, never snapped.
- **Minimap** bottom left: terrain, hazards, your pieces, seen enemies and the screen rectangle. Fogged
  ground is dark.
- **Pawns** walk and strike in all eight directions once the field opens. The chess board keeps the
  real rules.
- **Knights ride the L**: the corner square is walked, and an enemy standing on it is trampled.
  **Rooks, bishops and queens sweep**: they damage every enemy on the line and land on empty ground.
  Power now reads from the path, not from a stat table.
- **Fog of war is clouds**: two layers of cloud sprites over the unseen ground, blurred at the edges,
  drifting slowly. The first time a tile is seen its puff rises and blows away; explored ground never
  fogs again (`explored` set on the renderer, cleared only at stage start).
- **Easier open**: the reveal revives the whole white army, a fallen pawn returns beside the King every
  third turn, stage 1 opens straight into the board with no card, and all announcements are gone.
- **A dead King ends the run.** Defeat deletes the save and the button is NEW RUN (first board, empty
  relic list).
- The switch from chess to field is now a plain glitch: two screen tears, a flash, a shake, no words.

Checks: `tsc` clean, `npm run build` ok, `npm run simcheck` SIM OK (pawn test rewritten for the field
rules), `node tools/autoplay.mjs` wins all four stages, `node tools/edge-check.mjs` 8/8, 0 console errors.

Learned: `window.__kc.moves()` returns `{x,y,kind}`, not a `MoveOption`. Read the harness before
writing a probe. The QA `place()` helper resets the view, so a screenshot right after it still shows the
fog puffs fading.

## 2026-12-09 — Camera and layout proved in motion (built app, headless Chromium)

New tools, both run against `npm run build` output served by `vite preview`:
- `node tools/camera-check.mjs` — samples `__kc.cam()` every animation frame and checks each
  transition for a one-frame snap (limit: half a tile, 40 px).
- `node tools/overlap-check.mjs` — measures every HUD box plus the canvas minimap at 1280x720 and
  390x844, and checks that no piece sits under the END TURN button.

What the traces found and the fixes:
- **Stutter jump.** The camera eased with `min(1, dt/170)`, so a long frame moved the whole remaining
  distance at once. A 402 ms frame after the reveal moved 106 px in one step. Fixed with an exponential
  ease in real time (`1 - 0.5^(dt/110)`), `dt` capped at 48 ms, and a hard per-frame travel cap of
  one third of a tile (max 32 px). Re-measured: the same 402 ms frame moves 16.8 px, and the worst
  frame of a whole real turn is 16.8 px at 60 fps.
- **Scene cut.** The board-to-field switch changes the tile size (48x40 -> 80x80), so the drawn origin
  moves 72 px in the cut frame. That is the art changing, not a camera move: it happens inside the
  shatter flash. The check now asserts exactly one such frame and that every other frame eases.
- **Snap-happy framing.** `reset`, the mode switch and the first paint all rewrote `camX` directly.
  They now set a target and let the same ease run; only the very first framing is placed straight.
- **1.4 second frames at the reveal.** The fog drew every cloud through `ctx.filter = blur(...)`; in
  software rendering that cost a second per frame. The clouds already have soft edges, so the filter is
  gone. Frames at the switch dropped from 1434/778/760 ms to 25-32 ms.
- **Button on top of pieces.** At 390x844 the END TURN button sat over the white back rank. The field
  now keeps a clear strip at the bottom (10% of height, max 76 px); the camera frames into
  `h - band`, and the minimap moved up into that strip. Asserted at both viewports: no piece art
  intersects the button.
- **Minimap over a piece.** The minimap drew after the units. It now draws before them, at slightly
  lower opacity, so a piece that walks onto it is never hidden.
- **Clickable area off the artwork.** A click used the tile only, so the top of a tall piece (about 10%
  of its height sits in the row above) selected the wrong square. Clicks now test the drawn sprite box
  first (`unitAtPoint`) and fall back to the tile. Asserted: a click on a piece's head returns that
  piece, and every piece's art centre matches its cell centre within 1 px.

Camera trace, real field turn at 460x460 (`tools/camera-check.mjs`):
`81 px of pan`, `worst frame 16.8 px in 17 ms`, `returns to start 0 px`, stutter `402 ms frame moved
16.8 px`, board->field `1 tile-size change frame`, then `worst 16.9 px`. All PASS.

Overlap check: `0 overlaps` at 1280x720 and 390x844, every box inside the screen, long turn text clears
the tools, the toast clears the button and the map, no piece under the button. All PASS.

### 2026-12-09 — Phone controls and a smaller title

Goal: play on a phone, and stop the start menu from explaining itself.

- **Title screen cut.** The 1987 menu bar (FILE/GAME/VIEW/HELP), the tagline lines and the version
  footer are gone. It is now KINGDOMS CHESS, NEW GAME, CONTINUE (only when a save exists) and one small
  CREDITS link. The credits screen and the end-screen link still carry the attribution.
- **Touch preview.** A finger has no hover, so the damage and hit boxes were invisible before a move.
  Now the first tap on a target square shows the move and its hits, and the second tap on the same
  square plays it. The staged target lives in `view.preview`; `setPreview` used to set only the hit
  preview, so the state that tells a first tap from a second tap was missing. Tapping empty ground
  still puts the piece down. `pointerleave` fires when a finger lifts,
  so it now ignores touch pointers or it would erase the preview between the two taps.
- **Phone screen.** The renderer reads `visualViewport` instead of `innerWidth/innerHeight`, so a
  moving URL bar or a rotation resizes correctly, and it listens to `visualViewport` resize. The chess
  board uses 28 px side margins below 720 px wide, so an 8x8 board now fits 390x844 instead of
  overflowing it.
- **Notches.** HUD top bar, END TURN and the toast edges add `env(safe-area-inset-*)`; the toast is
  capped to the visible width.
- **Checks.** `tools/overlap-check.mjs` adds a 844x390 landscape viewport, an assertion that the chess
  board fits a phone screen, and a real touch run (`page.touchscreen.tap`): one tap selects, the first
  tap on a target previews without moving, the second moves the piece.

- **Production CSS lost its art.** Vite emitted the sheet as `dist/assets/index-*.css`, so every
  `url(sprites/ui/*.png)` resolved to `dist/assets/sprites/...` and 404'd. The live site had transparent
  panels and outline-only buttons (visible in the built title screenshot). `styles.css` now lives in
  `public/` and ships unhashed at the site root, so its relative sprite paths work on Pages. The service
  worker cache moved to `kc-v3` so returning players fetch the fixed sheet.
- **Clicks used a stale hit box on the chess board.** `artRect` read the renderer's `pos` map, which
  only `drawUnit` updates on the field. On the board it kept the square a piece had left, so clicking
  that square selected the piece again instead of moving it: a king could not step back to its old
  square, and `tools/edge-check.mjs` caught it (the four-move reveal never finished). `artRect` now uses
  the sim tile unless the piece is animating. Edge flows are 8/8 again.

- **Title card.** The beige nine-slice panel left a lighter patch inside itself (the stretched center
  slice of `panel-beige.png` is not flat), which looked like a second box behind the title. The title
  panel is now one flat beige card with a dark frame; the other screens keep the nine-slice. Service
  worker cache is `kc-v4` so the new sheet replaces the old one.

Verified on the deployed site (https://spuds0588.github.io/Kingdoms-Chess/): `tools/edge-check.mjs`
against the live URL passes 8/8 with 0 console errors, and the title, the phone title and the phone
field screenshots show the card, the buttons and the sprite frames drawn.
Pages now builds only from this workflow (`build_type: workflow`), so the automatic branch builder can
no longer publish the unbuilt source over the site.

### 2026-12-09 — Pinch zoom, a real opening, and pixel type

Goal: the owner could not tap the small pieces on a phone, stage 1 started mid-game, and the menus
still used a system font.

- **Pinch to zoom.** Two pointers scale the tile size between 28 and 160 px, on the board and on the
  field. The ground under the pinch point stays under the fingers, and the camera clamp still keeps the
  map from drifting off screen. One finger still drags; a two-finger gesture never counts as a tap.
- **Phone framing.** A tall screen (height > width + 80) frames the field at 64 px a tile instead of 56,
  so a piece is a finger wide before the player touches anything. Small desktop windows keep the old
  framing.
- **The real opening.** Stage 1 now spawns the standard starting position: 16 white and 16 black pieces,
  both back ranks complete, white to move. The old mid-game setup (7 white pieces on odd squares) is
  gone. `tools/sim-check.ts` no longer moves a bishop four times (a bishop cannot move in the opening);
  it plays any quiet white move, which the position always has.
- **Pixel type.** Press Start 2P (CodeMan38) draws the title, Silkscreen (Jason Kottke) draws the buttons
  and the credits link. Both are SIL OFL 1.1, self-hosted as latin woff2 in `public/fonts/` with their
  licence files, listed in `assets.manifest.json`, `CREDITS.md` and the in-game credits screen.

Checks: `npx tsc --noEmit`, `npm run build`, `npm run simcheck` (all pass), `node tools/edge-check.mjs`
8/8, `node tools/overlap-check.mjs` LAYOUT OK with two new assertions (`pinch out zooms in 64 -> 121 px
a tile`, `pinch in zooms out 121 -> 32`), `node tools/camera-check.mjs` CAMERA OK.

Next: owner pinches on the phone and plays the opening on the board.

### 2026-12-09 — Field rules, touch aim and the fog bug

Goal: the owner's phone pass on stage 2. Fog hid enemies again after the field opened, rooks and
bishops swept the whole map, pieces could not hit what stood beside them, and touch aimed badly.

- **Fog bug.** Fog itself never came back, but the enemy filter used the *current* sight set, so an
  enemy standing on explored ground vanished the moment no white piece was within four tiles. Unit
  and threat visibility now read the explored set. Fog also left stage 1: the first field teaches
  movement and a second action only. It starts in stage 2 with a 3-tile sight, which a full army
  needs to still have something to scout.
- **Full armies.** Stages 2-4 spawn eight pawns in a line plus the whole back rank, like the board in
  stage 1. The army is restored at the reveal and no stage carries attrition, so the pawn wall is
  the opening defence every time. The throne map lost its two lower banners to make room for it.
- **Reach caps.** On the field a rook or queen sweeps 3 tiles and a bishop 2. The chess board keeps
  the real, unlimited line, so the opening still reads as chess.
- **Side strikes.** Every piece may strike an enemy in one of the eight squares beside it and stay
  put. The chess board keeps real chess: this is a field rule only, and it is deduped against the
  ordinary move to the same square.
- **Knight L.** The old path jumped diagonally from the corner. The horse now walks a true three-tile
  L, and both L roads to a square are tried; it takes the road with an enemy on it and tramples
  every enemy on that road.
- **Knockback.** A surviving defender is shoved away from the attacker: 2 tiles from a rook or queen,
  1 from a knight, bishop or king, none from a pawn. The shove stops at the map edge, blocked ground
  or another unit. The attacker still stops on the last free tile before the target.
- **Touch aim.** The sprite tap box is 12% of a tile larger, a touch tap picks the nearest white
  piece within 0.9 of a tile and the nearest move within 0.7, and a tap on blocked ground keeps the
  piece selected and names the blocker (`TREE BLOCKS`, `ROCK BLOCKS`, `WATER BLOCKS`).
- **Minimap and camera.** The minimap now draws last, over the pieces, and the camera may pull the
  board's edge 2.4 tiles inside the screen (1.2 vertically) so an edge piece clears the minimap.

Checks: `npx tsc --noEmit`, `npm run build`, `npm run simcheck` (SIM OK, with new checks for the L
road, the side strike, the reach cap, the knockback and the full army in all four stages),
`node tools/edge-check.mjs` 8/8 with 0 console errors, `node tools/overlap-check.mjs` LAYOUT OK,
`node tools/camera-check.mjs` CAMERA OK. Screenshots read: the stage 2 phone field with the pawn
line and the minimap over it, the `TREE BLOCKS` label, the panned edge at x=154, and the stage 1
field with no fog.

Learned:
- `artRect` padding makes two pieces share a tap point when one stands directly behind another. The
  nearest feet win, which is right in the hand but needed the "click a piece's head" test to pick a
  piece with an empty tile above it.
- The camera check measured "back to the first frame". With a wider camera margin the return goes to
  the piece nearest the enemy action instead, so it now measures that directly.
- `__kc.reveal()` on stage 1 draws the field before `enterKingdoms` grows it: 8 rows at chess cell
  widths, with gaps between columns. Use `__kc.auto(4)` for screenshots of the real reveal.

Next: owner plays stage 1 and 2 on the phone, and judges the fog, the knockback and the touch aim.

### 2026-12-09 — Sight reaches six tiles

Goal: the owner asked for a much wider sight, at least six tiles.

- `World.visible()` raises its radius from 3 to 6. `tools/sim-check.ts` was reading the overgrown 8x8
  board to prove that fog hides the far court; with six tiles everything on that board is seen, so it
  now reads stage 2, where the pawn line sees six tiles and the black king on the top row does not.

Checks: `tsc`, `npm run build`, `npm run simcheck` (SIM OK, including "sight reaches six tiles" and
"sight stops past six tiles").

Learned: on a 9-row map a 6-tile sight opens most of the field. The fog now reads as a thin veil over
the black court, not as a wall. If stage 2 needs real scouting, widen the map, not the fog.

### 2026-12-09 — Twenty-row stages, so 6-tile sight still hides the court

Goal: the owner kept 6-tile sight but wanted most of each stage under cloud, so the reveal still lands.

- **Stages 2-4 grew from 9-10 rows to 20 rows.** The white army sits on the last two rows. The pawn
  line at row 18 sees 6 tiles up, so the sight band is rows 12-19: eight rows. Twenty rows leaves
  rows 0-11 hidden, 60% of the 200 tiles, and the black King at row 0-1 is 15-17 rows away, so he is
  never on screen at spawn. Fog also runs on stages 3 and 4 now, so every field after the board is
  scouted, not read off the map.
- **Maps keep their shape.** The field keeps its dirt track, the gate its causeway and spikes, the hall
  its pillars, banners and carpet; the throne carpet now runs the full 20 rows. One extra black pawn
  guards the throne, so the last stage still escalates.
- **Sim guard.** `tools/sim-check.ts` now asserts, for every fog stage, that the black King is not in
  `visible()` and that at most 45% of the tiles are seen. Those two checks are the contract for map
  length; stage 1 is skipped because it has no fog.
- **Tool fix.** `tools/playtest.mjs` still clicked `#btn-begin` after NEW GAME, but stage 1 has no intro
  card, so the run died on "Node is either not clickable". It now shoots the board straight after NEW
  GAME, and adds phone spawn shots for stages 3 and 4.

Checks: `tsc`, `npm run build`, `npm run simcheck` (SIM OK; 80/200 tiles seen on every fog stage, king
hidden on all three), `node tools/autoplay.mjs` wins all four stages with 0 console errors (88/43/64/28
player actions), `npm run playtest` and `npm run playtest -- --headed` both 0 console errors,
`node tools/edge-check.mjs` 8/8 with 0 console errors, `overlap-check` LAYOUT OK, `camera-check`
CAMERA OK. Screenshots read: stage 2/3/4 spawn on desktop and phone, all with the cloud bank over the
north half and a mostly dark minimap.

Learned:
- The visible band is always six tiles above the pawn line plus the army's rows, so a fog map needs at
  least 20 rows for a 60/40 split. Eight visible rows is the floor: the sight is square around every
  piece, and a full-width pawn line opens the whole width.
- The screen at spawn can still look open on a desktop window, because it shows nine rows of a
  twenty-row map at 80 px tiles. The map is 60% hidden; the camera is on the army, so the cloud sits at
  the top edge. The phone in portrait shows 12 rows and reads as fog. Making the desktop spawn screen
  mostly cloud means showing fewer tiles per screen, which is a zoom decision for the owner.
- A longer map does not make the fight start later: the black army hunts, so the two sides meet near the
  middle. The stage-1 autoplay run is the long one (88 actions) because it still has one action a turn.

### 2026-12-09 — More reach, pawns that bite, and three-action lords

Goal: the owner found the back-row pieces too short and the lords like fodder: pawns walked up one at a
time and the enemy piece ate them on its turn.

- **Reach.** The field cap is back up to 5 tiles for the rook and queen and 4 for the bishop. The chess
  board keeps the real, unlimited line.
- **Pawns bite.** Whenever a pawn acts on the field (a step or a strike) it also hits every enemy in the
  eight squares around it, one damage each, except the enemy it already hit that action. A pawn wall is
  now dangerous to walk into.
- **Three-action lords.** A queen or a king may move or strike three times in one turn. Those actions
  are the piece's own budget (`state.lordUsed`) and do not spend the turn's actions, so a turn is the
  side's actions plus up to three queen actions and three king actions. `endTurn` clears the budget.
- **HUD.** While a queen or king is selected the turn line and pips show that piece's own three actions
  (3, 2, 1). A spent lord shows no move dots, so a fourth action is not offered.
- **AI.** `chooseAction` skips a lord whose three actions are spent, or the black turn would stall on a
  rejected intent.
- **The bug the checks caught.** The first cut applied the three-action rule in chess mode too, so a
  queen move no longer spent the single action, the turn never ended, and the board never cracked.
  `camera-check` failed with "board to field: switch happened chess". `actionsLeft` and the action
  accounting are now field-only, and `simcheck` has "a chess queen spends the turn" to keep it so.

Checks: `tsc`, `npm run build`, `npm run simcheck` (SIM OK, 7 new assertions), `node tools/autoplay.mjs`
wins all four stages with 0 console errors (stage 2 dropped from 43 to 20 player actions), `npm run
playtest` 0 errors, `edge-check` 8/8 with 0 console errors, `overlap-check` LAYOUT OK, `camera-check`
CAMERA OK, and a phone screenshot shows "WHITE · 3 ACTIONS" with three pips while the queen is
selected.

Learned:
- Build before running `camera-check`: it previews `dist/`, so a fixed source with a stale build still
  fails. I chased the chess-mode bug a second time before rebuilding.
- `auto()` counts an action it could not play. That hid the stalled chess turn behind a passing loop;
  `camera-check` caught it instead. Do not trust a tool's own counter.
- The queen is boxed by her own pawn line at spawn, so her three actions only matter after the line
  opens. That is correct chess, but it means the power is invisible in the first turn of a stage.

### 2026-12-09 — Guard shows up in normal play

Goal: the owner opened the plain preview, played, and never saw a guard action. The last answer was
that guard hides until stage 3, which is not an answer.

- **Guard is a field rule now.** `StageDef.guard` is gone and `World.canGuard` no longer reads it. Any
  living piece with an action left can brace on any field, and never on the chess board. That makes the
  crack of the board the first moment a piece can brace, which is 30 seconds from the title screen.
- **The button never hides.** `updateHud` shows GUARD in every battle. When it cannot apply it is
  disabled and its `title` says why: "Guard is a field stance" on the boring board, "Select a piece to
  brace it" with nothing picked, "That piece is already on guard", "No action left to brace". When it
  can apply the title says what it does: "Brace: strikes the first enemy that steps beside it".
- **The lesson moved.** The stage 2 card now names guard (it was on the stage 3 card). Stage 3 keeps its
  own idea and reads "Spikes bite. Do not end a move on them."
- **The boring board rides 26 px high.** With a second button in the bottom right row, the greyed GUARD
  covered the `h` file label. The board now sits high enough that all eight labels stay clear.

How it was checked, from `http://127.0.0.1:5174/` with no query string, in a headed Chromium window:
NEW GAME, four real pawn moves clicked on the canvas, wait out the reveal, then click the army until the
button wakes. Read back from the page: chess shows GUARD disabled with "Guard is a field stance"; the
field shows "Select a piece to brace it"; after picking a rook it reads "Brace: strikes the first enemy
that steps beside it" and is enabled; pressing it spends the action and the title becomes "That piece is
already on guard" after the enemy turn. Screenshots at each step showed no ring under any piece on
either board, the gold selection box, and the orange move markers during the enemy turn's telegraph.

Learned:
- Hiding a control until a stage flag is easy; the player reads a missing control as a missing feature.
  A greyed control with a one-line reason costs one ternary and answers the question.
- The sim flag `guard` was also the reason guard could not be tested from a normal run. Deleting the
  flag made the rule simpler than the gate was.
- One extra button moved the boring board's file labels under it. `overlap-check` only looks at pieces,
  not at the labels drawn on the canvas, so this needed eyes on a screenshot.

### 2026-12-09 — The unit rings are gone

Goal: the owner said the circle animation under every piece is annoying and adds nothing.

- **Removed.** `drawUnit` no longer draws the `circle` sprite under a unit. The rings were the magic
  circle sheet, 0.6 alpha when idle and 0.95 when selected, animated over 4 frames. On the chess board
  they ran under all 32 pieces, which is most of the clutter the owner saw.
- **Selection survives.** The selected tile still gets its gold box from `drawHints`, so the player can
  still see the pick. `view` dropped out of `drawUnit`'s signature because nothing in it needed the view.
- **Move markers stay.** `circleOrange` on a previewed target is a different sprite on a different
  square, and it answers a question the player asked. Only the idle ring went.

Learned: the ring was drawn before the early return for a full-health piece, so it was on screen for
most units on every board. A decoration under the art costs the most frames and reads as noise.

### 2026-12-09 — Guard moves to its own button (owner feedback)

Goal: the owner played it and said the second tap on a piece fires by accident. The stance needs a button
next to END TURN.

- **The button.** `#hud-guard` sits left of `#hud-end` in a `.hud-actions` row, bottom right. The row owns
the safe-area offsets; the buttons sit static inside it, so END TURN keeps its place when GUARD appears.
- **When it shows.** Only in battle, only on the field, only where `def.guard` is on (stages 3 and 4). It
  is disabled unless a white piece is selected that can brace, so a bang on it does nothing wrong.
- **The tap is gone.** A second tap on the selected piece is a plain re-select again, which is what a
  player expects. `click()` lost the guard branch; `guardPressed()` owns it.
- **The line.** The stage 3 card now reads "Select a piece and press GUARD. It strikes the first enemy
  that steps beside it."

Learned:
- The guard button must hide, not just disable, outside its stages: a permanent dead button in stage 1
  would spoil the chess act. `gbtn.hidden` set in `updateHud` is enough with `.btn[hidden]{display:none}`.
- On a 390 px phone the two buttons fit with 6 px gap and 12 px inset once the mobile `min-width: 160px`
  on `.btn-end` is overridden for the row (GUARD 92 px, END TURN 122 px).
- Keeping the disabled button visible on a stage-3 first frame is fine: the row is far below the spawn
  band, and a steady width stops the two buttons from swapping places.

### 2026-12-09 — The guard stance, taught in stage 3

Goal: the owner asked for the defend / prepare-attack stance now, taught in a later stage.

- **Setting it.** A second tap (or click) on the selected piece braces it and spends one action. A
  queen or king spends one of its three. `World.canGuard` allows it only on the field, only from the
  stage that teaches it (`def.guard`, stages 3 and 4), and not while the piece already guards. The
  intent is `{ type: 'guard' }`, so no new UI: the stage 3 intro card carries the one teaching line.
- **The strike.** `World.guardStrike` runs after every action. A braced piece hits the first enemy
  whose move brings it into the eight surrounding squares, for the guard's own attack, no knockback,
  once per turn (`guardSpent`, reset in `endTurn`). An enemy that was already beside the guard is not a
  step in, so an adjacent attacker is not punished twice. The hit emits a normal hit and death event,
  so floats, sound and the kill-the-King win already work.
- **Dropping it.** Anything the braced piece does (a move or a strike) clears `guard`. A guard that
  reacts keeps its stance, so it is a standing order, not a one-shot.
- **Readability.** A guarded piece draws a pale blue box on its tile and a small steady hit mark. The
  threat display already covers guards, because a guard can strike the eight squares around it.
- **Teaching.** Stage 3's intro line is now "Tap a piece twice to set it on guard. It strikes the first
  enemy that steps beside it." Stage 2 refuses the stance, stage 1 has no field.

Checks: `tsc`, `npm run build`, `npm run simcheck` (SIM OK, with six new guard assertions),
`node tools/autoplay.mjs` wins all four stages with 0 console errors, `npm run playtest` 0 errors,
`edge-check` 8/8 with 0 console errors, `overlap-check` LAYOUT OK, `camera-check` CAMERA OK. Read
screenshots of the stage 3 intro card and a phone field with the King braced (blue box and mark).

Learned:
- A guard is a reaction inside `applyAction`, so it needs the mover's *previous* tile to tell a step in
  from an enemy that already stood there. Storing `from` before the move made that one comparison.
- The guard action goes through `spend()`, so the lord budget and the turn's actions stay consistent;
  a braced king shows two actions left, not the side's actions, because the HUD follows the selected
  lord.
- Guard is the first rule that reacts on the other side's turn. `endTurn` is the natural place to
  reset its once-a-turn flag, next to `lordUsed`.

## 2026-12-09 — Owner pass 12: rocks, steps, the campaign map, a timid court

Goal: act on the owner's playtest notes: rocks, pawns that could not hit back, stage cards that said
nothing, an enemy king and queen that cleared the field, and a stiff move list.

Done:
- Rocks are rough ground. `isWalkable` accepts a rock and `isClear` refuses it, so a slide may end on
  one but not pass it. `applyAction` breaks the rock on the step that enters it and halts the mover
  there, so the rock costs the player two steps and never feels like an invisible wall again. Only a
  tree, a banner, water and the map edge block.
- The first field now gives two actions a turn. Stage 1 carried `actions: 1` from its chess phase, so
  the field that grew out of the board had one action and a pawn that walked had nothing left to
  strike with. That was the whole "pawns cannot attack after their move" report.
- Stage intro cards are deleted (`StageDef.intro` and `sub` with them). More relics, then a campaign
  map of lines and circles: cleared boards dim, the next board pulses, a click starts it. `MAP_NODES`
  in `main.ts` is node data, so a branch is more nodes and more lines.
- A queen stops at the first enemy in her line. Rooks and bishops sweep as before but are capped at
  two actions a turn (`LINE_ACTION_CAP`), even with Swift Boots, because three made a line piece clear
  the field alone.
- A braced piece answers the blow that kills it: `riposte()` runs whenever an enemy damages a guarded
  piece, before the death clears `guard`. A rook that kills a guarding pawn now takes the pawn's hit.
- `queryMoves` returns the whole reach for the actions a piece has left. Foot soldiers, knights and
  kings stack steps; `MoveOption.steps` is the cost and `applyAction` spends one action per step. The
  hint layer dedupes the crossed and target squares, so many roads to one enemy draw one frame.
- The black court holds back: a queen or king is pushed toward its own soldiers and away from any
  square the player can hit, and closing distance pulls a lord only a third as hard as a soldier.
- The enemy turn is quiet: no `ensureVisible`, and `drawTelegraph` draws red boxes with no circle sprite.
- GUARD and END TURN stack up the right edge. Side by side, GUARD reached into the board and a rook in
  the bottom rank sat under it at the stage-2 spawn, which the probe showed as art at 897,655 over the
  button at 872,658.
- The service worker cache is `kc-v6`.

Checks:
`tsc`, build, `simcheck` (rock climb, queen stop, two-action cap, stacked steps, guard riposte, timid
court, pawn hit on the first field, first field two actions), `edge-check` 11/11 on the map flow,
`overlap-check` LAYOUT OK with the GUARD button in the "no piece under a button" test, `camera-check`
CAMERA OK, `npm run playtest` 0 errors. A headed session from the bare root clicked NEW GAME (GUARD
shown, greyed, "Guard is a field stance"), walked a pawn with one click and kept an action, braced a
rook from the button, then went relic -> map -> next board.

Learned:
- The camera clamp cannot keep pieces off the buttons: the board can always sit so a piece is at the
  bottom of the screen. An attempt to clamp the near edge above the button strip pinned the camera to
  the last five rows and `camera-check` caught it in one run. Move the button, not the camera.
- A chained move is just a path plus a cost. Keeping the existing resolution code and spending
  `steps` actions was enough; no second walk routine.
- The pawn "splash" is an attack, so a guarded target now answers it. A test that moved a pawn beside
  a guarded rook stopped proving what it meant to prove, and moved to the king.

## 2026-12-09 — Owner pass 13: leaner stage 1, charges that shove, a readable HUD

Goal: the owner's playtest notes. Fewer actions at the start, knockback for every enemy a charge
crosses, the step count moved to the bottom, the turn buttons side by side, END TURN always live, a
note when the turn comes back, guard hits on a swept road, no relic for the black army, health as
circles, no overlapping pieces, and a court that answers a threat.

Changes:
- Stage 1's field gives one action a turn (it gave two). Stages 2-4 keep two, and Swift Boots adds
  one, so the ladder starts lean and the relics grow it.
- `applyAction` emits the move event before the blows, so a hit lands when the piece arrives.
- Every enemy a sweep or a charge crosses is shoved away from the road by `shove()`, with the same
  distance as a direct hit. A charge can now line a piece up for the next blow or push it into spikes.
- An attacker that does not kill stops on the last free tile of its road (`free()` walk back), so two
  pieces can no longer share a square.
- `guardStrike` walks the whole road, not just the final square: a rook that sweeps past a braced pawn
  takes the pawn's blow.
- The AI skips the timid penalty on an attack and adds 70 for a lord that answers a foe beside it or
  one that can strike it, so the black king and queen fight when threatened.
- `relicStats` checks the side for Iron Banner: the +1 HP was going to the black army too.
- The HUD: the turn line is just WHITE/BLACK; a bottom-centre black-and-white panel shows TURN and
  PIECE pips; GUARD and END TURN sit side by side on a desktop and stack on a phone; END TURN is never
  disabled; a short YOUR TURN note appears when the turn comes back.
- The field is clipped above the bottom strip and `artRect` is clipped with it, so no piece is drawn
  or clicked under a button at any camera position.
- The health bar is gone. A hovered or selected piece shows a row of small circles: filled for health
  left, hollow for lost points, pale for white and red for black.
- The service worker cache is `kc-v7`.

Checks:
`tsc`, build, `simcheck` (new: a charge shoves the enemy it crosses, a braced piece strikes a piece
that sweeps past, a lord strikes the foe beside it; the first field now gives one action),
`overlap-check` LAYOUT OK at 1280x720, 390x844 and 844x390, `camera-check` CAMERA OK, `edge-check`
11/11 with 0 console errors. Two screenshots at 1280x720 read back: TURN/PIECE pips bottom centre,
GUARD and END TURN side by side, and a hovered black pawn showing one filled and one hollow circle.

Learned:
- The camera cannot be trusted to keep pieces out of the button strip while it eases. Clipping the
  field and `artRect` at the band is the one fix that holds at every camera position.
- A swept hit and a direct hit are the same blow; only the direction differs. Sharing `shove()` kept
  the two paths honest.
- The relic bug was a missing side check, not a stage hook: `relicStats` runs for both armies.

## 2026-12-09 — Owner pass 14: four recruit relics

Goal: the owner asked for more power ups: one more rook, one more bishop, one more knight, and
three more pawns.

Changes:
- `RELICS` grows to ten: FORTIFY WALLS (+1 rook), BUILD CHURCH (+1 bishop), KNIGHT TRAINING (+1
  knight) and BUILD BARRACKS (+3 pawns), each with a chess glyph icon.
- `RECRUITS` is one table in `relics.ts`: relic id -> piece kind and count. Peasant Levy is a row in
  it now, so the old `addLevy` special case is gone.
- `World.addRecruits()` walks the table and puts each piece on the first free tile from the back rows
  forward (`freeSpot()`), with the usual relic HP and ATK bonuses. It runs on every field stage and
  never on the first board, so the chess opening stays real.
- The service worker cache is `kc-v8`.

Checks:
`tsc`, build, `simcheck` (new: walls adds a rook, church a bishop, training a knight, barracks three
pawns, and no two recruits share a square), `edge-check` 11/11 with 0 console errors. A screenshot of
the relic pick at 1280x720 read back three cards with the new chess-glyph icons.

Learned:
- A recruit is data, not code: the table plus one placement helper covered four relics and removed
  the levy special case.

## 2026-12-09 — Owner pass 15: guard holds, pawns return, black windows

Goal: the owner asked for seven fixes. A guard must stop enemies, not only hit them; returning
pawns must be visible; the windows should be black and white; power-ups need real icons; the turn
buttons should be bigger and side by side on desktop; drop Spike Ward; guard shows a shield.

Changes:
- Guard is a stop. `singleMoves` ends any slide at a braced enemy: the piece hits it and the square
  behind stays out of reach. The knight's road block was tried and dropped: a horse always has a
  second road, so the line could never fire. Removed rather than kept as dead code.
- `revivePawn()` emits `{ t: 'spawn' }`. The renderer keeps a per-unit spawn age and grows the sprite
  from 35% with a fade, plus a float mark. `afterEvents` shows the note "A PAWN RETURNS", so the
  every-third-turn rule reads as a rule, not a glitch.
- Spike Ward is gone from `RELICS`, `RelicId`, `RECRUITS` and the hazard check. Hazards always hurt.
- Relic icons are the chess art (`sprite: PieceKind`), cut from the piece sheet into a small canvas.
  Owned relics show as icons in a row above the TURN/PIECE pips at the bottom of the screen.
- Panels: the nine-slice frame lost its `fill`, and `.panel` paints near-black behind it. White text,
  white-bordered cards, no gold. `.panel-sub` and `.relic-desc` got real margins, `max-width: 44ch`,
  `line-height` and `text-wrap: pretty`.
- GUARD and END TURN are 200x~74 buttons with a 10px gap, still a row down to 640px wide.
- Guard marker is a hand-drawn shield (white plate, dark outline, cross) over the piece, not `markHit`.
- The bottom band grew to `min(108, h*0.14)` so the taller buttons never sit on the bottom rank, and
  `overlap-check` ignores pieces the band clips to zero height (they draw nothing).
- Service worker cache is `kc-v9`.

Checks:
`tsc`, build, `simcheck` incl. two new tests (a guard stops a charge at its own square; a returned
pawn emits a spawn event), `overlap-check` LAYOUT OK, `edge-check` 11/11, 0 console errors. Read back
screenshots of the battle HUD, a braced rook, the relic pick and the credits window at 1280x800.

Learned:
- A clip-only fix makes the art rect zero-height, so a hit test must treat that as "not on screen".
- A `border-image ... fill` paints over `background`, so the black window needs `fill` removed, not a
  darker colour.

## 2026-12-09 — Owner pass 16: SHIELD BASH, and two browser proofs

Goal: the owner asked for a power-up that makes a guard's blow knock the attacker back, and for the
guard stop and the pawn pop-in to be proven in the real browser, not only in the sim.

Changes:
- New relic `bash` (SHIELD BASH): "A guard knocks its attacker back one square." `guardKnockback()`
  in `relics.ts`; `riposte()` and `guardStrike()` call the existing `shove()` away from the guard
  when the attacker survives. A killed attacker still just dies.
- `tools/behaviour-check.mjs` (`npm run behaviourcheck`) drives the built app in Chromium and checks
  both rules end to end: it braces the King with the real GUARD button, reads the shield pixel off
  the canvas, refuses a charge through the guard, lands a charge on it, and confirms the attacker
  stops on or before the guarded square. Then it kills a pawn beside the King, walks the turns to
  the revive turn, and reads the note, the spawn age and two screenshots.
- QA hooks in the `?qa=1` block: `tile`, `spawnAge`, `kill`, `act` (one action for either side, no
  enemy turn), `hold` (stop the enemy turn so a frame can be photographed) and `focus`.
- `state()` now reports `turnNo`, so a check can find the revive turn instead of guessing.
- Service worker cache is `kc-v10`.

Checks:
`tsc`, build, `simcheck` (new: a guard knocks its attacker back), `behaviourcheck` 12/12 with 0
console errors, `overlap-check` LAYOUT OK, `edge-check` 11/11. Two frames read back: the returned
pawn small and faded with a "+" and the "A PAWN RETURNS" note, then the same pawn at full size with
the note still up. A frame of the braced King shows the shield mark and the attacker stopped one
square short.

Learned:
- The revive fires on the white turn whose number is a multiple of three, and the black turn bumps
  the number too, so a check must read `turnNo` instead of counting end turns.
- A charge at a surviving enemy stops on the square before it (the bump rule), so "ends on the
  guarded square" is wrong; the honest check is "never past it".
- The enemy turn overwrites the turn note within a second, so a check must read the note in the same
  tick as the end turn.

## 2026-12-09 — Owner pass 17: one song per stage

Goal: the owner asked for more adventure music, a different song for each stage, and a credit in the
menu modal that links to the artist's music page for the stage the player is on.

Changes:
- New music: Juhani Junkala's CC0 "Chiptune Adventures" pack from OpenGameArt. Four tracks, one per
  stage: Stage 1, Stage 2, Stage Select (the iron gate) and Boss Fight (the throne room). Re-encoded
  to Ogg Vorbis q2, about 2.2 MB in total, at `public/audio/music/stage1..4.ogg`.
- `sfx.ts` has a `Track` type and a `MUSIC` table (title, artist, link, pack). `startMusic` takes a
  track. The chess board keeps the old menu loop until the reveal, then the stage song starts.
- The credits panel has a "Stage music" line and a "Menu music" line. Both are filled when the panel
  opens, with the artist name as a link to their music page.
- CREDITS.md and README list the new artist and the track-to-stage table.
- Service worker cache is `kc-v11`.

Checks:
`tsc`, build, `simcheck`, `behaviourcheck`, `overlap-check`, `edge-check` all pass with 0 console
errors. A browser run read the fetched audio per stage: stage 1 plays `menu.ogg` in the chess phase
and `stage1.ogg` after the reveal; stages 2, 3 and 4 play `stage2.ogg`, `stage3.ogg` and
`stage4.ogg`. The credits panel read back "Stage 1 — Juhani Junkala (SubspaceAudio) · Chiptune
Adventures, CC0 1.0" with the itch.io link.

Learned:
- `new Audio()` elements never enter the DOM, so a check cannot query them. The resource timing
  entries do list the fetched file, which is enough to prove which track played.

## 2026-12-09 — Owner pass 18: readable HUD, pause menu, no corner turn label

Goal: the owner said the turn text and indicators were almost impossible to read, asked for a menu
modal with options, and asked to drop the "WHITE" label in favour of a short "YOUR TURN" note.

Changes:
- The HUD is much bigger: step labels 15px (was 10), pips 18px (was 9), the turn note 22px (was 11),
  END TURN and GUARD 18px with 210px minimum width, the menu button 52px. The clear band under the
  field grew to `min(124, h*0.17)` so the taller buttons never cover the bottom rank.
- The "WHITE"/"BLACK" box in the top left is gone. The turn is told by the pips and by a big
  "YOUR TURN" note that fades in at the middle of the screen for 1.3 s.
- The ≡ button opens a pause menu: MUSIC, SOUNDS, SCREEN SHAKE and VIBRATE toggles, plus RESUME and
  QUIT TO MENU. The options save to `kc.settings` and apply at once. The old mute button is gone.
- `Sfx` has `soundOn` and `musicOn` instead of `muted`; the renderer has `setShake()`; a hit buzzes
  the phone when VIBRATE is on.
- `overlap-check` now measures the steps panel instead of the removed status box.
- Service worker cache is `kc-v12`.

Checks:
`tsc`, build, `simcheck`, `behaviourcheck`, `overlap-check` LAYOUT OK, `edge-check` 11/11, 0 console
errors. A browser run read the computed sizes (steps 15px, pips 18px, note 22px, END TURN 18px), the
52x52 menu button, the four option rows, a toggle that survives a reload, and the "YOUR TURN" note.
Screenshots of the battle HUD, the pause menu and the note were read back.

Learned:
- Removing an element from `index.html` leaves its `addEventListener` line behind, and a null there
  kills the whole boot. The page showed a blank title with no `__kc` until the line was deleted.
- A note pinned above the bottom bar sits on the last rank. The middle of the screen is free.

## 2026-12-09 — Owner pass 19: the crack, and a goal

Goal: the owner said the stage 1 change zoomed the camera in oddly and needed a manual pinch to see
the new board, and asked for the chess board to fall away while the field rises, rows inserted
between the armies, and a new goal: kill their King.

Changes:
- `renderer.snapshot()` keeps the last chess frame before a chess move. `startReveal()` runs for
  3.3 s: the old frame stays under the field, the field rises over it from the bottom (clipped to a
  rising band that never covers the turn buttons), and the camera looks at the middle of the new
  board (where the rows were inserted) before it drifts back to the army.
- No zoom change during the crack: the tiles stay the size the player knows, so nothing needs a
  manual pinch. The camera only moves.
- The steps panel has a GOAL row, "KILL THEIR KING", that appears when the field appears and hides on
  the chess board. `.step-row[hidden]` had to be added: an author `display: flex` beats the hidden
  attribute.
- `runReveal` waits 1.5 s for the crack to land before the HUD updates.
- Service worker cache is `kc-v13`.

Checks:
`tsc`, build, `simcheck`, `behaviourcheck`, `overlap-check` LAYOUT OK, `edge-check` 11/11, 0 console
errors. Frames read back at the reveal: the chess board with the field rising over its bottom edge,
the field covering the board with the camera on the inserted rows, then the army back in view with
the GOAL row and the "YOUR TURN" note.

Learned:
- The state turns kingdoms before the view does, so a browser check that watches `state().mode` is
  watching the sim, not the picture. The reveal starts a beat later.
- The bottom strip is not part of the field drawing, so the snapshot must be clipped above it or the
  old board shows behind the turn buttons.

## 2026-12-09 — Owner pass 20: one bottom bar, and the crack done as described

Goal: the owner sent two screenshots. The bottom HUD overlapped the turn buttons at their window
size, and the crack did not match their description: keep the camera still, let the chess tiles
fall and disappear, then let the field tiles rise, then insert rows in the middle.

Changes:
- The steps panel and the turn buttons now share one `.hud-bottom` flex row, so they cannot overlap
  at any width. Narrow screens wrap the buttons under the steps.
- The minimap moves to the top left on a small screen (`w < 640` or `h < 700`), because the bottom
  bar is two rows tall there.
- The crack is three beats with a still camera: the chess frame falls out of the bottom (550 ms), the
  field rises from below into place (520-1140 ms), then every piece above your army starts six rows
  low and rises into its new square (1120-1760 ms). That is the row insert seen from a fixed camera.
- `drawUnit` takes a `dy` offset; `drawKingdoms` holds back the pieces above the army by `rowDy`.
- `layout()` no longer touches the camera during the crack.
- Service worker cache is `kc-v14`.

Checks:
`tsc`, build, `simcheck`, `behaviourcheck`, `overlap-check` LAYOUT OK, `edge-check` 11/11, 0 console
errors. Box measurements at 760x900: steps 14..286, GUARD 316..526, END TURN 536..746, no overlap.
Frames read back at the crack: the chess board falling, the field rising over the sky, then the black
pieces stepping up as the middle rows open.

Learned:
- Giving two absolute boxes `left: 50%` and `right: 20px` is not a layout. One flex row with
  `space-between` and `wrap` fixes every width at once.
- A tall bottom panel is invisible to the canvas. The minimap had to move, not the panel.

## 2026-12-09 — Owner pass 21: the crack as a fade, and one action count

Goal: the owner still saw things moving and sliding during the crack. They asked for the chess layer
to fade out, the field to fade in, then rows inserted in the middle with the enemy pieces moving away,
then "KILL THEIR KING" shown once on screen and gone. They also said the PIECE count in the bottom
bar was unclear: one count for actions is enough.

Changes:
- The crack is now three beats with a still camera: a dark fade rises over the chess frame (560 ms),
  holds (160 ms), then falls as the field arrives (620 ms). No layer slides. The camera is snapped to
  the field framing for the whole crack, so nothing drifts.
- The row insert (1340-2020 ms) moves the ground as well as the pieces: the rows the board grew are
  drawn with a `rowDy` offset on top of the ground that stays, so the black court and its ground lift
  away from the army. The new rows are lit while they come in.
- `KILL THEIR KING` is shown once, when the turn comes back after the crack, for 2.6 s
  (`turnNote()` / `goalPending`). The old persistent GOAL row is gone from the bottom bar.
- The PIECE row and its pips are gone. The bottom bar shows one count, labelled ACTIONS.
- Service worker cache is `kc-v15`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, 0 console errors. Frames read back from a real four-move stage 1 reveal at
900x820: the chess frame at 250 ms, the screen dark at 900 ms, the field fading in at 1250-1450 ms
with the black court right above the army, the court lifting off the top by 1950-2300 ms, and the
goal note on screen at 5400 ms. Camera y stayed -642 for every frame of the crack.

Learned:
- `clickCell` resolves only after the whole reveal has finished, so a check that awaits it is already
  past the animation. Fire it without awaiting, then poll `state().mode`.
- The field layer is drawn after the chess snapshot, so the snapshot must be blitted after the field
  to sit on top of it.

## 2026-12-09 — Owner pass 22: the bottom bar in pixel type

Goal: the owner asked for the action label and the action circles to use the game's pixel art and to
be bigger, for the same place to say when the enemy is moving, and for the relic icons they pick
between stages to show there.

Changes:
- The label is `Press Start 2P`, the same pixel font as the menus, at 13 px (11 px on a phone).
- The circles are the pack's ring sprite (`sprites/fx/circle.png`, frame 1 of four 32 px frames) at
  30 px, so they are blocky and crisp. The CSS keeps one frame with `background-size: 120px 30px`
  and `background-position: -30px 0`.
- The box is wider and taller (`min-width: 210px`, 12/18 padding, 10 px gap) to use the strip.
- While black moves, the label reads ENEMY TURN, the circles hide, and the label breathes
  (`waiting` class, `waitPulse` keyframes).
- The relic icons in the same box are 34 px (28 px on a phone) instead of 26 px, and sit on the left.
- Service worker cache is `kc-v16`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, 0 console errors. Frames read back at 760x900 and 390x844 with three relics:
steps 14..263, GUARD 316..526, END TURN 536..746 (phone: steps 14..219, GUARD 284..376,
END TURN 253..376), no overlap, three ring pips, three relic icons, and the same box reading
ENEMY TURN with no pips on black's turn.

Learned:
- `circle.png` is four 32 px frames of one pulse ring, not one 16 px circle. Squeezed to one box it
  reads as a scribble; one frame at an integer scale reads as a clean ring.

## 2026-12-09 — Owner pass 23: no stacked pieces, the road on hover, the price of a move

Goal: the owner saw two pieces in one cell and wants the newcomer pushed to the closest free cell.
They want a transparent line of the path on hover, and a sign when a move costs two actions or more.

Changes:
- `World.separate()` runs at the end of every action, on the turn change, when the field grows and
  when a stage is built. Two live pieces on one square are split, and the one that did not just act
  is pushed to the closest free cell, ring by ring (`nearestFree()`), with a `move` event so the
  view shows it happen. The mover keeps its ground.
- `drawHints` draws the road of every move as a line from the piece through each tile it crosses:
  gold and faint for the options, pale and thick for the one under the cursor or staged by a tap.
  The small per-tile dots are gone; the line replaces them. A knight's L and a rock that stops the
  walk both read from the line.
- The move the player is looking at shows a gold tag over its target, `2 ACTIONS` or `3 ACTIONS`,
  when it stacks steps (`drawCostTag`, `picked`).
- The crack holds one framing from the first frame to the last: `shatter()` freezes the camera where
  it stands, the switch to the field places the field framing once, and the frame does not move
  again until the crack ends. `camera-check` now proves this instead of forbidding every jump: at
  most two placement frames, then the camera holds to 8 px.
- QA `moves()` also reports `steps`, so a check can find a stacked move.
- Service worker cache is `kc-v17`.

Checks:
`tsc`, build, `simcheck` SIM OK (including "a stacked pair is split", "the pushed piece takes the
closest free cell" and "80 AI actions leave no two pieces on one square"), `behaviourcheck`
BEHAVIOUR OK, `overlap-check` LAYOUT OK, `edge-check` 11/11, `camera-check` CAMERA OK twice, 0
console errors. Frames read back: the `2 ACTIONS` tag over a pawn's two-step target with the pale
road, a knight's road bending through two tiles, the crack dark at 400 ms and the field fading in at
1300 ms with the camera at -642, and a forced stack of two pawns split to one step apart on the next
turn.

Learned:
- The sim flips to the field about 260 ms before the view does, so the camera trace sees the tile
  size change first. The placement lands a few frames after that cut, not on it.
- A check that forbids every camera jump cannot describe a fade that hides a framing change. State
  the rule instead: placed once, then still.

## 2026-12-09 — Owner pass 24: three kingdoms, and courts in their own colour

Goal: the owner asked for enemy pieces to be painted per kingdom, with the first four boards kept as
they are, then four island boards joined by bridges and four ship boards joined by gangplanks. They
suggested a colour shift on the white sprites, and allowed new pixel assets if the style matched.

Changes:
- `StageDef.kingdom` names a court and gives it a colour. `Renderer.art()` builds the coloured frame
  from the white art once per kind and colour: multiply the white frame by the colour, then restore
  the alpha with `destination-in`. The shading of the sprite survives, no new art is needed, and the
  result is cached. The minimap dot and the death fade use the same colour.
- The first four boards have no `kingdom`, so they keep the black court exactly as before.
- Eight new boards: THE SALT SHORE, THE TWIN ISLETS, THE LIGHTHOUSE, THE BROKEN BRIDGE (islands), and
  THE DROWNED FLEET, THE GANGPLANK, THE CATAPULT DECK, THE ADMIRAL'S FLAGSHIP (ships). Each names its
  court and colour: kelp green, rust red, indigo, gold, steel blue, plum, teal, blood.
- Two new floors, `island` and `ship`. Both add water cells from `TilesetFloor` (16 px cells, row 22)
  and draw sea in `drawTile`; the ship deck uses the pure brown plank cells so no grass grows on it.
- `World` is untouched: water already blocks, so islands and hulls need no new rule.
- The campaign map builds its nodes from `STAGES`, so it now shows twelve boards in a snaking line.
- One song covers a kingdom: `stageTrack()` cycles the four tracks.
- `sim-check` gained "every stage has a road from your king to theirs" after the first draft cut two
  maps in half, and the AI needed the map to be walkable to finish.
- Service worker cache is `kc-v18`.

Checks:
`tsc`, build, `simcheck` SIM OK (12 stages walkable to their king and all 12 resolve under AI vs AI),
`behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK, `edge-check` 11/11, `camera-check` CAMERA OK,
0 console errors. Frames read back: stage 5 with the kelp-green king on beach grass, stage 9 with the
steel-blue king on brown planks, stage 12 with the blood court on the flagship deck, and the campaign
map with twelve nodes.

Learned:
- A tint must keep the alpha or the sprite gains a coloured box. Multiply the white frame, then
  `destination-in` with the same frame.
- A map can look good and be impossible. Water is a wall, so every island needs a road the infantry
  can use; a check for that is cheaper than a playtest.

## 2026-12-09 — Owner pass 25: reinforcements walk on from the back

Goal: the owner saw a new pawn grow in place and read it as a glitch. They want new pieces to come up
from the bottom of the field on an empty square, they did not expect a pawn back on the first board,
and they want a short message when reinforcements arrive.

Changes:
- `drawUnit` no longer grows a spawning piece. It starts one tile low and rises into its square over
  520 ms, fading in over the first 160 ms, clipped at the bottom edge of the field, so it comes up
  out of the ground.
- `revivePawn` puts the pawn on the closest free square behind the army (`freeSpot()`), not beside
  the King: it walks on from the near edge.
- Reinforcements are a rule from the second board on: `endTurn` checks `st.stage > 0` before calling
  `revivePawn`, so the first board is the fight it opened with and nothing arrives before the first
  relic.
- The note for a spawn is now "REINFORCEMENTS ARRIVING" for 2 s instead of "A PAWN RETURNS".
- `sim-check` gained "the first board brings no reinforcements" and "a later board sends a pawn on
  from the back rows"; `behaviour-check` looks for the new note and the rise.
- Service worker cache is `kc-v19`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Frames read back from the spawn
check: the note "REINFORCEMENTS ARRIVING", then the pawn with only its head above the field's bottom
edge, then the same pawn standing on its square one turn later.

Learned:
- A scale-up "pop" reads as a bug. A piece is a piece: it should walk on, not grow.
- A spawn animation that goes below the board needs a clip at the board edge, or the piece stands on
  the sky.

## 2026-12-09 — Owner pass 26: the enemy taking your king ends the run

Goal: the owner reported that the game kept going after an enemy piece killed their king.

Cause: `checkStatus` asked whose turn it was and then looked for *that* side's king. On the enemy's own
turn it looked for the black king, found it, and declared nothing. The white king was already gone.

Changes:
- `checkStatus` now names the sides: no black king is a win, no white king is a loss, whatever the
  turn says. If both fall to one blow the win stands.
- `sim-check` gained "the enemy taking your king is a loss" and "a lost board takes no more actions".
- `behaviour-check` gained a staged defeat: the white king on one health with a black queen beside it,
  then the real enemy turn, then the defeat screen.
- QA hook `hp(id, n)` sets a piece's health, so a check can stage a kill.
- QA `hold(false)` now runs the enemy turn it was holding. A held turn left `busy` true, and every
  later end turn was refused.
- Service worker cache is `kc-v20`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back a frame of the defeat
screen: "KING DOWN — THE KING HAS FALLEN", with NEW RUN and MENU.

Learned:
- A rule that reads "the other king is gone" must name the side, not use the side to move.
- Holding the enemy turn for a screenshot must release it, or the table waits for ever.

## 2026-12-09 — Owner pass 27: the campaign map is a counting line of squares

Goal: the owner wants the stage map to be a guide of squares that turns back and forth in an S and
counts up.

Changes:
- `MAP_NODES` runs in rows of four instead of three, so the twelve boards make three rows and the line
  turns back on itself twice: 1-4 left to right, 5-8 right to left, 9-12 left to right.
- The nodes are squares with a 2px corner instead of circles, still numbered, so the map reads as one
  counting line rather than a scatter of dots.
- Squares still to come were too faint to read. They now keep their number at 80% strength with a
  lighter border.
- Service worker cache is `kc-v21`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back the map at stage 5 on a
desktop and a phone: twelve squares, numbers 1-12 in an S, four gold squares behind the player, the
next one lit.

Learned:
- A row of three made four rows on a short panel; four per row gives three rows and room to read.

## 2026-12-09 — Owner pass 28: stage one cracks with a SNES derez and rerez

Goal: the owner changed their mind on the stage one changeover. They want a classic SNES derez and
rerez from the plain checkerboard to the field, in place of the shatter and the dark fade.

Changes:
- `derezPass` in the renderer shrinks the finished frame into a small canvas and draws it back up with
  smoothing off, so the picture becomes a wall of blocks. Two draw calls a frame.
- `derezBlock` runs the steps 1, 2, 4, 8 and 16 px out over 520 ms, holds 140 ms, then the same steps
  back in over 620 ms as the field resolves. The chess frame is held on top during the derez, so the
  blocks come out of the board and the world forms in its place.
- The dark fade, the shake, the white flash and the glitch are gone from the crack. `shatter()` became
  `holdFrame()`: it pins the camera and nothing else.
- Rows now open as the field rerezzes, not after it.
- QA hook `block()` reports the derez step, and `behaviour-check` walks it: 1,2,4,8,16 out and
  8,4,2,1 back in, on its own tab because a reveal holds the turn.
- Service worker cache is `kc-v22`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back the frames of a real stage
one crack: the checkerboard in 16 px blocks at the peak, and the field in 8 px blocks on the way back.

Learned:
- A held tab does not animate: a check that times an animation must bring its own tab to the front.
- A set of seen values loses the order; the trace has to be a list to prove a picture comes back.

## 2026-12-09 — Owner pass 29: the battle HUD on a phone

Goal: the owner sent a phone screenshot of the field with the HUD broken: the minimap sat at the top
left over the action bar and the turn note, and the field stopped short of the bottom of the screen.

Causes:
- The canvas measured `visualViewport`, the HUD measures the layout viewport. On a phone with its
  toolbar showing, those differ, so the canvas ended above the screen and the HUD bar landed on dead
  space.
- The minimap moved to the top left on anything under 640 px wide, from when the bottom bar wrapped
  into two rows. It no longer wraps, so the map only covered the field's top edge and the note.

Changes:
- `resize()` measures the canvas box (`clientWidth/clientHeight`) instead of the window, so the field
  and the HUD always cover the same area.
- The minimap sits bottom left on a wide screen, over the clear strip. On a narrow screen it sits under
  the menu button at the top right, away from the army at the bottom and the centred turn note.
- `.hud` keeps `height: 100%`, so an old `height: auto` can never collapse the box and lift the bottom
  bar to the top.
- `overlap-check` runs its phone viewports with `isMobile` and `hasTouch`, adds a 390x700 phone, and
  counts the turn note as a box that must not be covered.
- Service worker cache is `kc-v23`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK at 1280x720,
390x844, 390x700 and 844x390, `edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back
the field at 390x780 and 360x640: the map at the top right under the menu, the note in the middle, the
action bar bottom left and the buttons bottom right, with nothing on top of anything.

Learned:
- Two layers that measure the screen differently (canvas from the visual viewport, HUD from the layout
  viewport) drift apart on a phone. Measure one box and share it.
- A layout rule written for the old two-row bottom bar outlives it and hides in plain sight.

## 2026-12-09 — Owner pass 30: the program says it is updating

Goal: the owner wants a pop-up that says "unexpected update" before the stage one derez, and the derez
a little slower. They also floated a story: a rogue AI patching a dead shareware game, with hacked,
glitchy enemy courts late in the run.

Changes:
- A shareware-style card, `#update-pop`: a SYSTEM title bar, UNEXPECTED UPDATE, "An unsigned patch is
  rewriting the board." and "v1.1 · install 47%". It shows for 1.9 s at the start of the crack, then
  the board breaks up.
- The derez is slower: 760 ms out, 200 ms held, 900 ms back in, and the rows open over 720 ms. The
  renderer gives the crack 3.2 s before it lets the camera free.
- `behaviour-check` asserts the update card is up when the crack starts.
- Service worker cache is `kc-v24`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back a real stage one crack: the
update card over the chessboard at 0.9 s and 1.5 s, then the picture in 4 px blocks at 2.4 s, clear again
by 3.9 s.

Not built, on purpose: the rogue AI courts. It is a story for the late stages and a change to the
stage list, so it waits for the owner to say go.

## 2026-12-09 — Owner pass 31: trees that cover, and a road that turns

Goal: the owner saw enemy pieces drawn over things that should hide them, and a path built from road
sprites laid side by side instead of turned to run along the road. They asked me to look at the
author's pack again.

Findings, from the pack itself:
- The floor sheet holds a 4x4 track block. Its column is the join on the left and right, its row is
  the join on the top and bottom, so the sixteen squares cover every join a one-tile road can make.
  The game was picking dirt squares at random from two different rows, which put a band that crosses
  the tile into a road that runs down it.
- Props were all drawn before every piece ("props behind the units"), so a tree could never cover a
  piece standing behind it.

Changes:
- `FloorSet.road` is now the block origin. `drawRoad` reads its four neighbours and takes the square
  for that join, so a road runs along itself, corners and two-wide tracks included, with no seams.
  The meadow and island floors use it; the solid floors (trampled, throne, ship) keep their fill.
- Ground props and living pieces are drawn in one order, sorted by the row they stand on: a tree
  canopy hides the piece behind it, and a piece in front of the trunk covers the trunk. On a tie the
  prop goes first.
- Fog now goes down before the props and hides them with the ground they stand on, so a tree in the
  cloud does not pop out of it.
- Service worker cache is `kc-v25`.

Checks:
`tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`edge-check` 11/11, `camera-check` CAMERA OK, 0 console errors. Read back a field frame: the road is
one continuous worn track from the top of the field to the bottom, and a pawn behind a tree shows only
its head above the canopy.

Open: the owner also said some pieces "should just be an outline". Not changed, because I do not know
which case they mean. Ask.

## 2026-12-09 — pass 32: a run to the victory card

Goal: drive all twelve stages to the end, watch every screen, and make sure a player can win.

Bugs found by driving the game, and fixed:
- **The run could not reach stage 12.** The relic screen offers three relics from a pool of ten, and the
  eleventh win found the pool empty: the screen took no card and the run stood there for good. An empty
  pool now goes straight to the map. Found by clearing all twelve stages through the real screens.
- **The first field was sixteen against fifteen.** The crack moved the seven listed pieces of the black
  court up the new board, but the rest of the black army came with it, so the opening fight was a coin
  flip. The court the reveal does not list now falls with the old board: sixteen against six or seven.
- **The island and ship boards were more than half water.** Rows of stages 5 to 12 were 44-58% sea, with
  one-tile gaps, and armies crawled and stalled (one stage ran 321 turns with no result). All eight maps
  are rebuilt: the water is a sea at the edges with channels across, 25-31% of the board, no dead row, at
  least four tiles open in every row, and dry ground where the two armies stand.
- **The victory card said "ALL FOUR BOARDS TAKEN".** It now says twelve.

Balance:
- A black field piece is one step tougher than yours, not three (`hp` is held to base + 1). With the same
  orders a turn, a much tougher court wins on arithmetic alone, and no amount of numbers helps.
- Your King gains +2 max HP for each board taken. The enemy Kings grow to 44 HP; yours stood at 12.
- The AI no longer lands a lord on a square the foe can answer (King -220, Queen -60) and keeps a King out
  of the two-square ring of an enemy queen or king, which acts three times and can kill a King in one turn.
- A King now follows the foe once the foe has only its King left. Two Kings that both walked away ran a
  board to 1759 turns; that board now closes in about 140.
- Stage 5 (the first island board, and the first with water) had the hardest court for its place in the
  run: its King drops from 24 to 20 HP. A run that arrives with four relics wins it in 11 of 12 tries.

Measured (headless campaign runner, twenty full campaigns, same seeds):
- before the balance work, no campaign reached stage 12; after it, five of twenty cleared all twelve.
- the first board is won by the simple AI in 17 of 24 runs, and in 14 of 24 before the crack fix.
- still open: a stage can take 150-270 turns, and the AI loses the first board in about three runs of ten.

Checks: `tsc`, build, `simcheck` SIM OK (with a new check that only the listed court survives the
crack), `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK, `camera-check` CAMERA OK,
`edge-check` 0 console errors, and the full campaign walked from stage 1 to the victory card with the
relic, map and battle screens at every step and no console errors.

Then a real run of the built app played the game itself: five defeats along the way (each one restarted
the run from board 1, as designed), then one run took all twelve boards, `phase: victory`, 0 console
errors. Read back the screens: the victory card names twelve boards, the rebuilt water boards have a
clear walk down the middle, and the map shows the taken boards in gold with the next one lit.

Learned: two headless Chrome crashes with `Connection closed` were the machine, not the game — a batch of
old headless browsers was left behind by a crashed test run. Kill them with `pgrep -af headless` before a
long run.

## 2026-12-10 — pass 33: relics that stack, wide water, a slow King, and a rogue mind

Goal: the owner's list. Relics may repeat, no one-tile gaps, a King who can be caught, a texture under
every piece, an animated sea, a cyberspace last board, and enemy courts that are not chess sets.

Changes:
- **Relics stack.** Every win offers three random relics from all ten, repeats allowed, and a repeat does
  its work again: `held()` counts the copies. Three banners are +3 HP a piece, two pairs of boots are two
  extra actions, two thorn crowns are +4 attack. The empty-pool guard is gone with the problem.
  The HUD shows one chip a relic with its count, so ten of one still reads as one chip.
- **No one-tile gap anywhere.** Stages 5 to 12 are rebuilt from `sea()` and `ground()` rows: the sea is a
  wall of two tiles or none at the map edge, and every channel through the field is two to four tiles wide.
  The throne lost its one-tile lane behind the pillars. `simcheck` now proves for every stage that rows are
  the stage width, every land square has two land neighbours, and no single square cuts the field in two.
- **A King walks two tiles a turn.** `KING_STEPS` caps the road, not the blows: he still strikes with all
  three actions. The queen keeps her three moves and her power.
- **Every floor has a texture.** The stone floors were drawing a near-blank recolour strip; they now use
  the pack's mottled stone block (`STONE` in `assets.ts`), and the pale half-white cells are gone from the
  ground lists. The sea now uses only the pack's open-water cells, washed cold, and the foam steps between
  six cells on a timer, so the water moves.
- **The last board is THE ROGUE MIND.** Stage 12 is cyberspace: a neon grid drawn from code
  (`floor: 'grid'`), THE ROGUE AI in cyan, and a glitch skill: on that board a black foot soldier strikes
  two tiles away as well as one (`glitch: true`). Only the rogue court has it.
- **The enemy is a court, not a chess set.** Stages 2 to 12 field their own mixes, with more foot soldiers
  each board and eighteen defenders on the rogue board. `foe()` is one line a piece.
- **The endgame closes.** When a side has no soldiers left, its lords stop hiding behind a line that is not
  there and hunt. Two boards a run used to circle past turn 2000; none do now.

Measured with a scratch campaign runner (removed after use), 14 full campaigns:
- 12 of 14 cleared all twelve boards, 0 stalls. Stage 12 was won on the first try in 12 of 12 reaches.
- fresh-stage windows of 8 runs each: 2: 7 wins, 3: 6, 4: 3, 5: 8, 6: 1, 7: 7, 8: 5, 9: 1, 10: 6, 11: 6,
  12: 2. The rough fresh boards are reached with fifteen or more relics in a real run.
- the first board is won in 27 of 30 runs with no relics.

Checks: `tsc`, build, `simcheck` SIM OK (new checks for stacked relics, the rogue hack and its absence for
the player, the King's two-tile walk, and the map width, ledge and gate rules on all twelve stages),
`behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK, `camera-check` CAMERA OK, `edge-check`
0 console errors. Screenshots read at 1280x720 and 390x844: the stone floor is textured, the sea is cold
blue with moving foam, the rogue board is a neon grid, and a relic held three times shows a count.

Learned: the pale "cloud water" was two things, not one — the pack's water is a very light blue, and half
of the water block's cells are half white. Only the six open-water cells belong in a floor set.

## 2026-12-10 — pass 34: a neon wireframe court

Goal: the owner asked for the AI's pieces to be neon, rotating like RGB, with the option of an outline
copy of the white pieces that can be recoloured.

Built (the outline copy):
- `buildNeon()` in the renderer reads the white frame of every piece once, keeps only the dark strokes,
  thickens them by one pixel, adds a soft glow one ring out, and leaves the body clear. It builds twelve
  copies a piece in one pass, one for each step of a 30-degree colour cycle.
- The court's colour cycles every 130 ms from cyan through blue, violet, magenta, red, orange and yellow.
  The cycle is drawn from the pre-built copies, so a frame costs one `drawImage` a piece, not a per-pixel
  recolour.
- Only a `glitch` board (stage 12) is neon. Every other court keeps its painted colour, and the player's
  white army is untouched.
- The dying-piece ghost uses the same wireframe, so a rogue piece does not turn solid as it fades.

Read back two frames 700 ms apart at 1280x720: the six kinds still read apart as outlines (king, queen,
rook, knight, bishop, pawn), the court was green in one frame and magenta in the next, and the white army
and the grid were unchanged.

Checks: `tsc`, build, `edge-check` 0 console errors, `behaviourcheck` BEHAVIOUR OK, `overlap-check`
LAYOUT OK, `camera-check` CAMERA OK, `simcheck` still SIM OK. Cache bumped to `kc-v28`.

Then the live site was checked, and the check found a bug that the local checks missed: on every field
stage the opening camera framed the army with the **chess** board's cell size and band, because the reset
that starts a stage runs before the layout knows the field. With an 80 px tile the framing landed one row
too high and the player's whole back rank sat under the turn buttons (the King's art rect was 0 px tall).
`layout()` now re-frames once per mode and board size (`frameKey`) and never on a pinch. Read back at
1280x720 on stage 12: camera settles at the clamp, the King's rect is 84 px tall at y 333, the whole army
is above the strip. Cache bumped to `kc-v29`.

## 2026-12-10 — pass 35: the title shows the game, and a demo link

Goal: the owner asked for a demo of stage 2 onward playing behind the menu, a `demo` URL parameter to
share or iframe that, a title with the top two thirds of the black rook left of the wordmark (left
aligned), and the same rook as the app icon and favicon.

Built:
- The attract demo (`src/main.ts`): `startDemo` picks a random board from stage 2 on, gives it two to
  five random relics and lets the AI play both sides. It never saves, never scores and never touches
  the run. A won, lost or 240-turn board rolls a new stage after a beat. `stopDemo` runs on NEW GAME,
  CONTINUE, the map, credits back, quit to menu and every stage start; the title starts it again.
- `?demo=1` (also `true`): the same demo alone. `body.demo` hides every screen, the HUD and the update
  card, so a share link or an iframe shows nothing but the fight. QA (`?qa=1`) never starts the demo.
- `renderer.setDemoFrame(true)`: a wider cell (40-72 px), no turn band and no minimap, so the fight
  reads as a window instead of a board to play. `startStage` turns it off before its `reset`.
- The title: `.title-lockup` puts `sprites/ui/rook-title.png` (36x44, the black rook's top two thirds)
  left of the wordmark, which is now left-aligned beside it. The title scrim is 0.45, so the board
  shows behind the card.
- `python3 tools/pixelart.py icons` now builds that crop and every icon from it: 180/192/512 (black
  rook on the pack's pale board, maskable-safe margins) and `favicon-32.png` (the white rook's top
  third on a dark tile). `index.html` links the 32 and 192 icons and a 180 apple-touch icon, which
  did not exist before.
- `assets.manifest.json` gained the rook row and the four stage tracks under a Chiptune Adventures
  pack row; the credits audit had been failing on those tracks and now passes.

Checks: `tsc`, build, `simcheck` SIM OK, `behaviourcheck` BEHAVIOUR OK, `overlap-check` LAYOUT OK,
`camera-check` CAMERA OK, `edge-check` 0 console errors, credits audit clean. Read back at 1440x900,
1280x800 and 390x844: the title card sits over a live meadow board with fog and marching pawns, the
rook mark reads beside the wordmark, `?demo=1` shows no DOM chrome, 25 s of the kiosk changed 2.0M
pixel samples, and NEW GAME still opens stage 1. Cache bumped to `kc-v30`.

Next: watch the demo at kiosk distance for a full board, and decide if it should keep the menu music
or take the stage's own track.

## 2026-12-10 — pass 36: the HUD keeps to the field, and a guard covers its neighbour

Goal: the owner reported two things on a wide screen: the minimap, the steps and the turn buttons sat
out at the window edges, away from the centred board; and an enemy King or rook that came up beside
braced pawns did not take their blows.

Built (HUD):
- The renderer writes the field's own margins to `--field-left` and `--field-right` in `layout()`.
  `.hud-top` and `.hud-bottom` use them, so the tools, the steps and the turn buttons stay by the board
  at any window width. The values only change when they move.
- `drawMinimap` now starts from `this.ox + 14` instead of the screen edge, so the map sits by the
  board. A field wider than the window still pins it 14 px from the screen edge.
- The boring chess board keeps `0px`, because its file labels run under the bottom strip.
- Read back at 1600x900: board 360..1240, steps at 374, GUARD and END TURN at 796..1226, menu at 1172,
  minimap at the board's left edge. 1280x800 and 390x844 unchanged in shape. LAYOUT OK, CAMERA OK.

Built (guard):
- `guardStrike` took no notice of an enemy that struck a neighbour while standing inside the guard's
  eight squares: it never walked in, so nothing fired. It now takes a `struck` flag (the action landed
  a hit of its own) and fires when the attacker's final tile is in reach. Every braced piece in reach
  answers the same blow, each once.
- New `simcheck` case 2m2: two braced pawns beside a black rook that kills the pawn between them. Both
  answer (60 -> 58 hp), the covered pawn still takes the hit, and the old "an enemy that only shuffles
  beside a guard takes nothing" case still passes.

Checks: `tsc`, build, SIM OK, BEHAVIOUR OK, LAYOUT OK, CAMERA OK, `edge-check` 0 console errors.
Cache bumped to `kc-v31`.

Next: watch a real run where the enemy King walks the line of braced pawns.

## 2026-12-10 — pass 37: a knight jumps its own pieces

Goal: the owner asked for knights to jump over friendly pieces that stand on their road.

Built:
- `singleMoves` no longer rejects an L road that holds a friendly piece. The road must still be clear
  ground, and a knight still never lands on a piece of either side; an enemy on the road is trampled
  as before. The road with an enemy on it is still preferred, because it collects more hits.
- `drawUnit` hops a knight along its road (`sin` lift of half a tile), so the pass reads as a jump,
  not a slide through the piece.
- New `simcheck` case 2b2: a white pawn on the long road and a white piece on an L landing square. The
  knight reaches the square beyond the pawn and has no move onto the friendly piece.

Checks: `tsc`, build, SIM OK, BEHAVIOUR OK. Cache bumped to `kc-v32`.

Next: watch a knight cross a full back rank on screen and judge the hop height.

## 2026-12-10 — pass 38: knockback across the charge, and the push is shown

Goal: the owner asked for the knockback of a sweeping rook or bishop to go across its line of travel,
not along it, because the old shove pushed the piece further into the attacker's path for a free second
hit. They also asked the UI to name a push and show the road the enemy will take.

Built:
- `applyAction` now shoves a piece that a charge crosses along the **perpendicular**: `(-dy, dx)` of the
  road, on the side with more free ground (`shove(..., sideways)`). A charge that ends beside its target
  still pushes straight away from the attacker, which is the push the owner likes.
- `shovePath` is the one place the push road is worked out. `projectPush(unitId, to)` returns the same
  road for a charge that ends on an enemy, and nothing for a killing blow or a piece with no knockback.
- The move preview carries that road (`view.previewHit.push`). `drawHints` boxes the squares, and a
  `PUSH` tag sits above the last one, so the player sees the push before the click.
- Read back at 1280x800 on stage 2: a white rook beside the black King shows the red hit box, two white
  push boxes and the PUSH tag above them; the click moved the King two tiles across, not toward the rook.
- `simcheck` cases 2e and 2e2 cover the sideways shove and the previewed road; 8g now expects the
  crossed pawn to leave the road to its side. Stage 12 with seed 7 now resolves at turn 594 (was 98), so
  the "every stage terminates" bound moved from 900 to 1400 actions; all twelve still end.

Checks: `tsc`, build, SIM OK, BEHAVIOUR OK, LAYOUT OK, CAMERA OK, `edge-check` 0 console errors.
Cache bumped to `kc-v33`.

Next: watch a real board where a black rook sweeps a line of white pawns, and judge the sideways shove.

## 2026-12-10 — pass 39: real sea water from an itch.io pack

Goal: the owner saw the blue-and-white channel tiles read as clouds and asked for a different water
tile from an itch.io pack, browsed in the browser.

Found and downloaded (Chrome, itch.io download flow): **Water+ by SciGho** — <https://ninjikin.itch.io/water>,
16x16, CC BY 4.0, "no generative AI", free with a name-your-own-price download. Its `Water+.png` sheet
holds deep water, breaking crests, ice, pipes and underwater props. The open-water cell at column 3
row 1 (48,16) tiles seamlessly and reads as sea at 80 px.

Built:
- `public/sprites/tiles/water.png`: that one 16x16 cell, cropped with `pixelart.py crop`.
- `IMG.water` in `assets.ts`; `FloorSet` lost its `water` list and the `WATER` const (the old pale
  cells) is gone. The renderer draws the new cell for every water tile and scrolls it vertically a
  pixel at a time (150 ms), wrapping inside the tile, so the tide moves without a seam. The old
  `rgba(18,72,108,0.5)` wash is not needed and is gone.
- Credit in three places: `CREDITS.md` table and notes, `assets.manifest.json` (pack 5 + the asset
  row, so the credits audit passes), and the in-game credits screen.
- Read back at 1280x800 on stages 5, 6 and 9: the side channels and pools show blue water with wave
  lines, the fog bank over unseen ground is unchanged, 0 console errors, and 1823 of 4900 pixels in a
  sea channel changed over 400 ms (the tide is moving).

Checks: `tsc`, build, credits audit clean, SIM OK, BEHAVIOUR OK, LAYOUT OK, CAMERA OK, `edge-check`
0 console errors. Cache bumped to `kc-v34`.

Next: the owner's call on whether the sea wants a foam edge where it meets grass.

## 2026-12-10 — pass 40: every floor cell checked against what it draws

Goal: the owner kept seeing cloud-like sprites used as land, and asked for an audit of what the
shipped sprites really show before any replacement.

Method: `python3 tools/pixelart.py grid` on `TilesetFloor.png` and `TilesetNature.png` (labels over the
art, 4-6x), then a labelled contact sheet of every cell the floor sets and `PROP_ART` name.

Found:
- `meadow.dirt`, `trampled.dirt`, `throne.grass`, `throne.dirt` and `island.dirt` named cells from the
  pack's **pool blocks**: pale cyan with a white blob rim, or orange with a white rim. Tiled at 80 px
  they read as sky with clouds, which is the report. `island.stone` was the same cyan block.
- `STONE` named cells with a carved ring or cross, so the throne hall and the iron gate tiled into a
  repeating circle pattern.
- `PROP_ART.rock` was a beige pebble cell and `bush` was the loose grey stone, so bushes looked like
  stones and rocks looked like sand piles. `pillar` was cropped from the middle of a rock field.
- `ship.grass`/`dirt` named cells with a grass edge or a grey field mark, so the deck showed green
  splodges and farm symbols.

Fixed inside the packs already on hand, no new download:
- `SOIL` (new): plain brown tilled earth, (6,8) (7,8) (5,9) (9,9) — meadow, trampled, throne, island dirt.
- `STONE`: plain brown granite, (14,16) (15,16) (16,16) (17,16) (16,15) — meadow, trampled, ship stone.
- `MARBLE` (new): pale marble, (5,16) (6,16) (7,16) (6,15) — throne and island stone that stands up.
- `throne.grass` is granite flags; its dirt keeps the blue carpet the renderer already draws.
- `ship.grass`/`dirt` are the two clean board cells (12,8) (1,8) with ridges and peg holes.
- `rock` is now the loose grey stone (240,272), `bush` the green shrub (16,128), `pillar` the tall
  mossy rock (336,224,48,48). The `banner` rect is never drawn: `drawProp` draws the red flag sprite.

Checked by eye at 1024x900 on stages 2-6, 9 and 11: no cyan pool or white cloud rim anywhere, the
butterfly-paving pattern is gone, the deck is uniform brown board, no console errors.

Checks: `tsc`, build, credits audit clean (56 assets), SIM OK, `edge-check` 0 console errors. Cache
bumped to `kc-v35`.

Next: the owner's call on whether stone should stay brown or move to the pack's pale marble.

## 2026-12-10 — pass 41: breakable ground cover, weather, a boss and five demo boards

Goal: obstacles that break, weather that changes how a piece moves, a boss, and one URL per idea so
the owner can feel each rule on its own.

Built:
- **Breakable cover.** `wall` (3), `crate` (2) and `powder` (1) are props with health: they block a
  square and take a blow from any piece beside them (`targetKind: 'prop'`, `chop` event). Powder goes
  off for 2 on its eight neighbours and chains into the crates beside it. Art: the pack's fence cell
  from `TilesetHouse`, `Items/Object/CrateEmpty` and `Items/Projectile/CrateDynamite`.
- **Field guns.** `cannon` (`N` right, `n` left) shoots down its row, five tiles, stops at the first
  prop or piece, and hits white for 2; `catapult` (`A`) lobs at the nearest white within four and
  splashes 1. Both fire in `endTurn` and both can be broken. Art drawn by `python3 tools/pixelart.py
  siege`, so it can be rebuilt.
- **Weather.** `rain`: +1 knockback and a 30% slip on a walked road, rolled from the board seed, the
  turn and the piece, so checks repeat. `meteor`: three squares marked, three damage when the turn
  ends, props included, and the escape rune is never marked.
- **Escape runs.** A stage with `escape` is won by walking the king onto the rune (`checkStatus`).
- **A boss.** `boss: true`: two actions a turn, a 2.3-cell sprite with a red ring, and a stomp that
  puts half its blow, at least 1, on the squares beside its target, on a strike and on a sweep.
- **Five demo boards** in `DEMO_STAGES`, all 10x9 so the rule is on screen at once: `?level=walls`,
  `siege`, `rain`, `meteor`, `boss`. They are not in `STAGES` and never touch a save.
- Renderer: the fence fills its cell, a cannon mirrors for `face: -1`, the pack's 11-frame fireball
  plays on every break, gunshot tracers, meteor marks, the rain overlay and the escape rune.
- Credits: four new pack crops and the two drawn guns, 62 assets in the manifest, `credits` clean.

Checked: `simcheck` gained nine cases (crate two blows, powder blast, cannon, catapult and its splash,
rain knockback and a slip, meteor fall and mark, rune win, boss actions and stomp) and all pass. In the
browser at 1024x900: a crate opened with two blows, the guns killed a pawn on their row, the marks
moved on after the fall, the rain fell and a pawn slipped two squares, 0 console errors.

Cache bumped to `kc-v36`.

Next: the owner's call on damage numbers and on whether guns should hit both sides.

## 2026-12-10 — pass 42: a real meteor shower, monsters in the court, and the cover cut

Goal: the owner's verdict on pass 41. The breakable cover and the guns were not fun, the meteors had to
fall for real on their own clock, the boss board won before it began, the court could stop being chess
pieces, and a ship board should use the pack's boat.

Built:
- **Cut:** the breakable cover (fence, crate, powder) and the two field guns, with every prop health,
  the `chop` and `shot` events and the prop target kind. The art files and their manifest rows went too.
- **Meteors on a real clock.** `World.update(dt)` takes milliseconds and is called from the frame loop,
  never from a turn. Two rocks leave the sky every 4.2 s at ground within three tiles of the army; each
  hangs 1.8 s over a square nobody stands on, then hits for 3 there and 1 on the four squares beside it.
  `state.falling` carries `{x, y, left, total}`. The renderer drops the pack's own rock with a fire
  trail and a target ring that closes, and the impact plays the fireball. The demo board is 14 rows.
- **Boss board fixed.** `checkStatus` gave an instant win to any board with no black king. A court with
  no king now wins only when the last of it falls.
- **Court monsters.** `wisp` (flaming skull: 5 HP, 2 atk, scorches its eight neighbours when it acts) and
  `slime` (7 HP, 2 atk, one action a turn). They join the Iron Gate, Throne, Drowned Fleet and Rogue Mind
  courts, so a board is no longer all chess pieces.
- **A ship board.** `boat` and `sail` from the pack's `Backgrounds/Vehicles`, a `fleet` demo with the sea
  on both rails, and the map marks `b` and `S`. The Ninja pack does ship a boat and a sail, so no second
  pack was needed and no new licence was added.
- Demos now: `rain`, `meteor`, `boss`, `fleet`, `horde`.
- Docs: AGENTS rules for scenery, monsters, the meteor clock and the demos; CREDITS; README table.

Checked: `tsc`, build, `simcheck` (rock in the air, impact, splash, rune, clock, boss no instant win,
wisp, slime, rain), layout and camera checks, 0 console errors, and a screenshot of each demo at
1024x900. Cache bumped to `kc-v38`.

Next: one ship on the left of the map that fires on real time, and the owner's call on the meteor rate.

## 2026-12-10 — pass 43: a real meteor, a stomping boss, one whole ship

Goal: act on the owner's playtest of the cover, weather and boss demos.

Done:
- **The shower is a sky again.** One rock every 11 s from 5 s in (was two every 4.2 s), 900 ms in the
  air, no ring or mark on the ground. `public/sprites/fx/meteor.png` is a real three-frame meteor
  (Lluc Entertainment, CC BY 4.0): a burning rock with the flame trailing up. It aims at open ground
  inside the field, never the rim, never the rune.
- **Boss rook: jump and stomp.** It never lands a plain blow. `stompMoves` offers a leap of up to two
  squares to any empty square with an enemy beside it; the landing (`quake`) hits the eight neighbours
  for `max(1, atk/2)` and throws a survivor one square outwards. Two actions a turn, 30 HP with no
  court cap, and `shove` returns at once for a boss, so no charge moves a giant.
- **The fleet is one ship.** bluecarrot16's [LPC] Ship, `deck.png` rendered from its own Tiled map
  (`deck` + `ship` layers, 32 px to the tile), drawn one tile to a cell on a 26x12 board with a
  one-cell sea all round. The board's rows are read off that image, so the deck is the walkable shape.
  `floor: 'deck'` draws the sea first, then the ship's slice, so the bow's transparent corners show
  water. A blow can now carry a piece over the rail: `shovePath` lets it end on water and `drown` kills
  it with a `drown` event, a splash and an OVERBOARD float.
- **Court pieces, not creatures.** Wisp and slime are gone, art and all. The courts field `idol` (Pixor
  shrine figure on a plinth, 6 HP, splashes its eight neighbours when it acts) and `toyknight` (Pixor
  wooden horse, 5 HP, true knight's L, one action a turn). Both 48 px frames, credited to Frakassets
  (CC0). The ninja boat and sail props are removed with them.
- `?level=` boards are framed whole (`setFitBoard`) and draw no minimap. The demo cell is now a fit of
  the board, not a fixed size.
- Docs: AGENTS rules for the meteor, the boss, the deck, drowning and the court's pieces; CREDITS and
  the manifest (three new packs); README table, controls and credits; TODO owner pass 10. Cache
  `kc-v39`.

Checked: `tsc`, build, `simcheck` (the slow clock, the fall, the landing, the giant's immunity, the
drowning, the idol and the toy horse), layout and camera checks, credits audit, and screenshots of the
meteor in the air and the impact, the whole fleet deck, the horde and the boss board at 1600x900 with
0 console errors.

Next: the owner's call on the meteor pace and on a sinking animation; the ship that fires on real time.

## 2026-12-10 — pass 44: a smaller blast, a fortress gate, and a fleet of two

From the owner's playtest of pass 43.

Done:
- **The blast is small.** `public/sprites/fx/blast.png` (SpritePilot, CC0): ten 16 px frames of a tight
  burst, drawn at 1.5 cells instead of the Ninja pack's 32 px fireball at 2.1 cells. A rock that lands
  on the rim of the board is no longer cut off.
- **The sky has no favourite square.** `dropMeteors` used to aim from `turnNo`, which only moves when
  somebody ends a turn, so a player who stood still saw the same square for ever. It aims from
  `state.volleys` now: every other rock falls near the army, the rest fall anywhere on the field.
- **The rune is a fortress gate.** `public/sprites/props/fortress.png` — the stone arch with its dark
  doorway, and the peak of the Ninja pack's own roof over it — is drawn over the `escape` tile. Any
  white piece that reaches the door goes inside for good (`safe`, off the field, no reinforcement) and
  banks 150 points; a piece that only walks across the open door banks 40. `state.score` shows as SCORE
  in the HUD on a board with a gate. The king reaching it still wins the run.
- **A boss's blow lands when its leap lands.** `renderer.play` holds the hit, death, drown and shock
  back for the 380 ms of the leap, so nothing shakes the deck while the rook is in the air.
- **A boss dies at its own size.** A ghost carries `boss`, so the fallen rook fades out at 2.3 cells
  instead of snapping back to the size of a piece.
- **The fleet is two hulls.** `tools/fleet.py --fleet` renders the `deck` and `ship` layers of the
  flagship and of its tender from the artist's own Tiled map, mirrors the tender so the two face
  opposite ways, moors them deck to deck and lays a gangplank cut from the flagship's own boards over
  the join. The board is that image: 44x13, one 32 px tile to a cell. The deck branch no longer insets
  the image by a cell.
- **Nothing floats.** Every fleet unit starts on a deck cell (checked), and `seaSweep` runs after every
  action and turn: a piece left on water, void or a rail drowns, whatever put it there. Walking never
  leaves the deck, because a rail or the sea is not walkable — only a blow puts a piece over the side.
- **The court's second piece is a sphinx.** Pixor's `sphinx-selout-48` on its own plinth (CC0): 5 HP,
  2 attack, walks and strikes the eight squares, and throws what it hits two squares. The wooden chess
  horse is gone: beside a chess knight it read as the same piece twice.
- **Rain is a rule and a look.** `slip` carries a finished walk one square further two times in five,
  on the heading the piece was already moving — straight on, or one of the two squares beside it. A
  `w` in a map row is a puddle and slides the piece straight on every time, no roll. The overlay is
  now SpritePilot's 16 px rain and drop-burst strips (CC0), clipped to the board, one drop cell in
  six, four bursts at a time, so no rain falls outside the field.
- Docs: AGENTS rules for the gate, the score, the puddles, the volley aim, the two hulls and
  `seaSweep`; CREDITS and the manifest (a tenth pack, the sphinx, the fortress, the blast, the rain);
  README table and credits; TODO owner pass 11. Cache `kc-v40`.

Checked: `tsc`, build, `simcheck` (the gate win and score, a fresh square for every volley, the
drowning, a stray piece drowning, the sphinx's two-square throw), layout, camera and credits audits,
and screenshots at 1600x900 of the fleet, the rain board, the horde, the boss falling at full size,
the fortress gate, the rock in the air and the small blast, with 0 console errors.

Next: the owner's call on the fleet board size, the puddle rule and whether the gate needs a bigger
score, and on framing a fresh ship class for a later fleet board.

## 2026-12-10 — pass 49: a fleet of three, bridges over the salt, a whole castle, and a mask that means deck

The owner's third look: the fleet arrangement works, so spread it; the puddles still carry blue lines;
the meteor building is still half a sprite; and pieces start in the water because tiles that should be
death were walkable.

- **A cell is deck only when the whole cell is flat deck timber.** `tools/deck-board.py` measured the
  deck with an average-colour test and then filled one- and two-cell gaps inside a row, which is how a
  water hole in the hull and a rail cell came out walkable: pieces started on the sea and a shove that
  should have drowned a piece did not. The test is now the flat boards themselves (bright warm brown,
  nearly the whole cell), a hull row joins the deck only when at least five of its cells are deck, and
  there is no gap fill at all. Rows 6-10 of the old board were rail and hull; the new mask stops where
  the boards stop.
- **Three ships, two planks.** `tools/deck-board.py` now lays the flagship and the tender alongside,
  adds the tender a second time turned end for end as a third ship, and drops a plain plank over each
  gap at a different column, so no lane runs straight through the fleet. The board is 23x31, and the
  court holds the middle ship and the far ship, with its king behind the far line: the army takes one
  plank to the court and a second to the king. The tool reads the artist's cut from
  `tools/deck-src.png` now, so a rebuild never eats the board it is building.
- **The sea stages are islands with bridges.** `b` in a map row is a gangplank over water: walkable,
  drawn as the sea with the fleet's own plank boards over it, two cells wide and two rows long. Every
  sea stage carries one at a channel, placed by one small table in `stages.ts`. The rest of the
  channel is still open water, so a blow can still throw a piece in.
- **The castle is whole.** `python3 tools/pixelart.py gate` builds `fortress.png` at 128x104 from the
  temple's own stone and brick: a tower with battlements, arrow slits and a pennant on each side, a
  curtain wall between them, a pitched roof over the gate, an arched doorway with a lantern each side,
  and a plinth. It draws three cells tall, so the meteor gate moved to row 3 and the board keeps three
  rows above it: the castle is never cut at the sky. The meteor rows also had a row one cell too wide,
  which is fixed.
- **The puddles have no bright line.** The rim is now a step of the pool's own blue at 110 alpha and
  the ripples are `RIPPLE` (104,136,158) at six pixels, instead of a navy rim and a pale 196,224,236
  line: nothing in a pool is brighter than the sky on its far edge.
- **Map review is a rule.** AGENTS.md now requires the tool's rows, the rendered board at every edge
  and `npm run simcheck` before a board is called done, and `simcheck` itself now checks every stage
  and every demo for a piece that starts off walkable ground, a walkable water tile, rows that do not
  fill the board, and a piece that cannot walk to the rest of the board.
- Docs: AGENTS rules for the three-hull fleet, the plank bridge, the castle and the map review;
  CREDITS for the new arrangement, the bridge and the castle; TODO owner pass 16. Cache `kc-v46`.

Checked: `tsc`, build, `simcheck` (SIM OK, including the new board checks on all 12 stages and 5
demos), `pixelart.py credits` (68 credited, 72 shipped), screenshots at 1600x900 of the fleet at its
near ship and after panning to the far ships, the meteor castle whole on its board, and the rain
board with its pools, with 0 console errors.

Next: the owner's call on the gate size, on wheel and arrow-key panning, and on whether the campaign's
other sea boards should be deck boards rather than island floors.

## 2026-12-10 — pass 50: a map-building skill, and art that cannot go stale

The owner's fleet report was a cache bug, not a missing ship: the deck PNG kept its name, so the
browser and the service worker served the old two-ship board under the new 31-row layout. Every
sprite URL now carries `?v=ASSET_V`, and `ASSET_V` is bumped with the art. `public/sw.js` went to
`kc-v49` with it.

The rest of the pass is research. `MAP_BUILDING.md` is the new skill, linked first in the AGENTS docs
table and required by the map-review rule:

- **Land and coast:** a rectangle is not land; three scales of coastline; a shore band, not a shore
  line; islands cluster; never cut a map edge with terrain; every walkable cell is drawn walkable.
- **Roads, props, quiet space:** roads join real places and use the 16-cell verge mask; clutter lives
  at edges; one-cell features are punctuation; one landmark per screen; judge at gameplay zoom.
- **Tactics:** two or three routes that differ by risk; a chokepoint is a decision, never the only
  door; no route resolves to one cell; the objective sits behind a choke with two ways in; cover in
  bands; every strong position has a flank; spawn by role; fog needs cover to hide in.
- **Checklist and past mistakes:** the fleet gap fill that made water walkable, the cropped gate, the
  rectangle salt boards, the stale-image bug.
- Sources: Tiled terrains and layers, cr31 blob tiles, Red Blob island shaping, Slynyrd, Aran Ink,
  Stardew layers, Fire Emblem Awakening and FE Universe, Into the Breach GDC, XCOM 2 Plot and Parcel,
  Advance Wars, Wargroove and Wesnoth terrain tables, Level Design Book.

Checked: `tsc`, build, and the live fleet board after the URL change (`deck.png?v=49` fetched), with
the army on its deck and all three ships and both planks drawn, 0 console errors.

Next: rebuild the salt boards as real islands under these rules, then the three sea campaign boards.

## 2026-12-10 — pass 51: the salt shore rebuilt as an island chain

The first board rebuilt under `MAP_BUILDING.md`. The old one was a land rectangle with water cut out
of it, which passed every check and still read as a floor plan.

- **Shape first.** The mask is three islands in a crooked chain: a north headland, a wide middle
  island, a south landing beach. Each edge steps in and out by a cell, so the coast has headlands and
  bays instead of ruler lines, and no island is a rectangle.
- **A shore band, not a shore line.** Every land cell that touches water is rock shore, so each island
  has a one-cell band that says where walking stops. Grass is the interior only.
- **Two channels, four ways across.** The north channel has two gangplanks (x2-3 and x6-7); the south
  channel has one gangplank beside a rock causeway. A route never resolves to one cell, and neither
  crossing is the only door, so the player picks a route into the court.
- **The court holds the headland behind a banner,** in ranks: foot soldiers nearest the planks, horse
  and lords behind them, the king at the banner. The army lands on the south beach with its back to
  the sea.
- **Cover for the fog.** A tree on the middle island and a bush on the south island give the fog board
  something to hide behind, both off the lane.
- Review images are in `docs/maps/` (before, after, and a side-by-side sheet), because they are for
  comparison, not for the game.

Checked: `tsc`, build, `simcheck` (SIM OK, including the new "no one-tile ledge" and "no one-tile
gate" tests on the new shape), and the live board at `?level=salt` and the campaign board at
`?stage=5`, with 0 console errors. Recorded as `kc-v50`.

## 2026-12-10 — pass 52: a coast pack, and the seven sea boards

- **A coast pack.** "Top down grass, beach and water tileset" by impossiblerealms (CC0, 16 px) supplies
  the sand. The set ships one dark sand tone, so `python3 tools/pixelart.py beach` lifts the whole sheet
  to a pale beach and writes `public/sprites/tiles/beach.png`; the source stays in `tools/`.
- **A sand band.** A new `sand` terrain (`s`) and the renderer draw it from the pack. Every land cell
  that touches water is sand, so each island has a beach instead of a granite rim.
- **A shallow shelf and a foam line.** Two tries failed to show: a painted alpha band was invisible over
  the sea, and a shallow cell drawn on the water side read as a mosaic of pale tiles. The coast is now a
  ring sprite from `tools/shore.py`: sixteen cells, one for each way a cell of land can face the sea,
  drawn on the land cell two cells wide so the middle stays sand. Each carries the foam that breaks on
  the sand, the shelf it breaks over, and a dither into the deep sea. A coast reads deep sea, shelf,
  foam, sand, grass, and no side that faces land carries any band at all.
- **The seven sea boards.** THE SALT SHORE, THE TWIN ISLETS (a stepping islet between two plank lanes),
  THE LIGHTHOUSE (a lagoon inside its island), THE BROKEN BRIDGE (one sound span, one broken span), and
  the three fleet boards as hull-shaped decks with a pointed bow and stern, water between the hulls and
  plank gangways over each gap.
- **An AI fix.** A court that loses its king but keeps a piece can stall a board for ever, because the
  AI had nothing to march on. It now aims at the nearest enemy piece. `SIM OK` again.

Screenshots of all seven are in `docs/maps/`.

## 2026-12-10 — pass 49: a beach you can stand on

The owner's look at the coast: islands still did not use a sand floor, there was no island
vegetation, and a coastline wrapped the bridge, which makes no sense.

- **The sand was never pale.** `beach()` brightened the pack but the shipped `beach.png` was the old
  dark sheet, so every island shore drew as wet earth. The tool now keeps the pack's own grain and
  moves it to a dry beach tone, and the sheet is regenerated.
- **Grass grows into the sand.** `pixelart.py verge` cuts the island grass cell into sixteen ragged
  lips, one for each side that holds grass, and the renderer lays it on every sand cell beside grass.
  The grass and sand meet in a broken line, not a staircase.
- **The sea owns the shelf and the foam.** The land-cell ring is gone. `tools/shore.py` now draws
  `shallow.png` (one seamless pale cell, at half alpha over the animated sea) and `foam.png` (sixteen
  cells, one for each way a water cell can face land). `drawCoast` paints them on the water cells, so
  the bands meet the sand on its own edge, two shallow cells join without a seam and the tide moves
  under the shelf. The second step out is the same shelf at a third of the alpha.
- **A bridge is not a bank.** A plank is not dry ground for the coast, so no shelf or foam wraps a
  gangplank, and only the `island` floor draws a coast at all: the fleet's hulls keep bare sea.
- **Palms.** fryhet's CC0 palm (46x52) is `public/sprites/props/palm.png`, a new `P` map letter:
  two or three to each salt island, on the sand. A palm is low cover like a bush, so it never cuts a
  lane and `SIM OK` holds.
- **Sea grass.** One shallow cell in seven carries a tuft of the nature sheet's water plants, so the
  shelf reads as a living reef and not a painted band.
- `ASSET_V` 60, `CACHE` kc-v58, `python3 tools/pixelart.py credits` passes, `npm run check` and
  `npm run simcheck` pass.

## 2026-12-10 — pass 50: the rocky coast

The owner's look at the seven sea stages: 5 to 8 were good but a little repetitive, and 9 to 11 were
random. If 9 to 11 are the rocky coast, they should use a rocky coast set with cliff edge tiles.

- **9 to 11 are a rocky coast now.** `floor: 'rock'` on THE DROWNED FLEET, THE GANGPLANK and THE
  CATAPULT DECK. The ground is Mushra Games' Brown Rock Tileset (`pixelart.py rock`): its tan plateau
  tone with its dark and light specks, in four seamless 16 px cells. The old brown deck patchwork is
  gone.
- **A cliff edge, not a beach.** `tools/cliff.py` draws sixteen 32 px rim cells: a lit lip at the cell
  edge, a darker lip, a dark crest and a shadow that fades into the rock. The rim lies inside the land
  cell, so it never paints a bridge, and a water cell beside rock gets a short foam line at the foot
  of the wall. The sea beyond stays plain.
- **Crags.** A standing boulder cluster from the same pack, one and a half cells wide, as the new `C`
  map letter. The three rocky boards carry four each, on the rim, and a crag holds its square.
- **The salt islands are less alike.** The palms no longer all lean on the west edge: one on each
  board moved to the east bank, so the eye meets a different beach each time.
- **Checks.** `npm run check`, `npm run build`, `npm run simcheck` (`SIM OK`) and `pixelart.py credits`
  pass. Screenshots of all seven stages are refreshed at 820x1180 with no console errors.
