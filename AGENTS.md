# AGENTS.md — Kingdoms Chess operating contract

Read this file first. It is the binding working agreement for any human or agent that changes this repo.

## Project identity

Kingdoms Chess is a browser turn-based tactics roguelike. It starts as a boring 1980s chess program and
escalates, stage by stage, into a pixel-art army skirmish. Stack: strict TypeScript, Vite, one Canvas 2D
renderer, DOM overlays for screens, and Web Audio for SFX. No game engine.

## Documentation workflow (do not skip)

| File | Role |
| --- | --- |
| `AGENTS.md` | Living architecture and decisions. Update it when a rule or system changes. |
| `TODO.md` | Forward plan. Check items off when they land. |
| `HISTORY.md` | Append-only log. Newest entry at the bottom: date, goal, changes, checks, next. |
| `README.md` | How to run and ship. Keep the PLAY NOW button at the very top, always. |
| `CREDITS.md` | Every asset pack, author, license and source URL. Update when an asset is added. |
| `MAP_BUILDING.md` | The map-building skill: how to shape land and coast, how a tactics board earns its space, and the checks a board passes. Read it before you build or change a board. |

Before you start: read the last `HISTORY.md` entry and `TODO.md`. Do not rebuild work that a HISTORY
entry says is done.

## Dev environment cleanup (required — limited memory)

This is a low-memory development machine. Every task leaves the machine idle:

- Stop every process you started: Vite preview servers, Chrome instances you spawned, watchers and
  test harnesses. Stop the exact PID you recorded. Never use broad `pkill -f` or `killall`.
- Close browser tabs and headless Chrome profiles you opened for the task. Use `/tmp`, never the repo.
- Delete scratch files and `dist/` output you generated unless it is the deliverable.
- **Exception: the dev server.** The owner plays the latest build at `http://127.0.0.1:5173/`. Keep one
  `npm run dev -- --port 5173 --strictPort` running between tasks, and check it serves the newest
  source (e.g. `curl -s http://127.0.0.1:5173/src/main.ts | grep <new string>`) after a change. A dev
  server reads the source, so it needs no rebuild: a reload is enough.

## Map review (required before a board is called done)

Read `MAP_BUILDING.md` first: it holds the shape rules, the tactics rules and the checklist. A board
is art plus a walkable mask plus a set of starting squares, and all three must agree. Reading the rows
is not enough: the mask is measured from the art, so a cell can say deck where the picture shows a
rail, a bow or open sea, and a piece then starts in the water.

1. Run the tool that builds the board (`tools/deck-board.py` for a deck) and look at the rows it
   prints, not at rows typed by hand.
2. Look at the rendered board in the browser, at the starting framing and after panning to every
   edge, and check every piece stands on the surface the art shows under it.
3. Run `npm run simcheck`. It fails a board when a piece starts off walkable ground, when a water
   tile is walkable, when the rows do not fill the board, or when a piece cannot walk to the rest of
   the board.
4. Only then write the stage's units: every one of them on a cell the rows call walkable, and none on
   the row that is the hull's own edge.
5. If the art changed but its file name did not, bump `ASSET_V` in `src/render/assets.ts`: the browser
   and the service worker cache by URL, so a redrawn sprite otherwise stays old and looks like a map
   bug.

## Architecture rules

1. **Headless sim vs view.** `src/sim/` must not import `window`, `document`, canvas or `src/render/`.
   `src/render/` and `src/ui/` never change game state: all changes go through `World.applyAction(intent)`.
2. **Serializable state.** `GameState` and `ActionIntent` stay plain JSON (plus `Map` tiles rebuilt on load).
3. **No engines, no frameworks.** Vanilla TypeScript, Canvas 2D (DPR capped at 2), lean DOM/CSS overlays.
4. **YAGNI.** Prefer one clear line over a helper. No system without a v1 gameplay reason.
5. **Determinism.** The sim uses its own seeded RNG. Same intents + same seed = same result.

## Core gameplay invariants (do not break)

- **No teleporting.** Every move is a tile path. Knights use a path-checked 3-step L-move (long axis first).
  A friendly piece on that road is jumped, not landed on and not hit; an enemy on it is trampled.
  The sprite hops along the road (`hop` in `drawUnit`), so the jump reads on screen.
- **Hazard on pass.** Hazards trigger in path order and halt the mover on that tile.
- **A rock is rough ground, not a wall.** A piece may walk onto a rock tile; that step breaks the
  rock and ends the move, and the next step carries on. Only a tree, a banner, water and the map
  edge block. The old rock sprite never read as a barrier, so it no longer is one.
- **Slide-back.** A non-lethal attack bounces the attacker back to the last free tile before the target.
- **Knockback has two directions.** A charge that ends beside its target pushes it straight away from the
  attacker (rook 2 tiles, bishop and knight 1). A charge that crosses a piece on its way pushes it
  **sideways, across the road**, on the side with more room, so a sweep never hands the enemy back in
  front of it. `shove` takes a `sideways` flag for this; `projectPush` returns the same road for the
  UI, which draws it and tags it `PUSH` when the player looks at the move. A killing blow pushes
  nothing, and the preview shows no push then.
- **Check is warning-only.** The game never blocks a move because of check. You win only when the enemy King
  reaches 0 HP.
- **The reveal is sacred.** Stage 1 reads as a plain, dry chess program for the first four player moves.
  Do not leak fantasy UI, HP bars, fog, hazards or field terrain before then.
- **The player's army is chess pieces.** Your units are always the chess pack sprites in every stage,
  and that never changes: the joke is that your pieces never stop being pieces. A court may field any
  mix of them, and from `THE IRON GATE` on it may also send its own monsters (see below). Every stage
  starts the player with the full complement: a line of eight pawns and a full back rank. The army is
  restored between stages and the dead walk back at the reveal, so stages never carry attrition.
- **A sprite must show the thing it stands for.** `FLOOR_ART` names its cells by tileset column and
  row, so one wrong pair draws the wrong ground. This pack's white-and-cyan pool cells look like sky
  with clouds once they tile, and its ringed paving repeats like a rug. Never name a cell that carries
  a white pool rim, a grass edge, a field mark or a carved ring, and never crop a prop from the middle
  of a larger sprite. `SOIL`, `STONE` and `MARBLE` list plain mottled cells only. A grass list holds
  one family of green: the pack's two grasses are different greens, and a board that mixes them shows
  a checkerboard of squares. A worn track is `ROAD_CELLS`, sixteen cells indexed by a mask of the
  sides that hold grass (1 left, 2 top, 4 right, 8 bottom) and measured from the sheet, so the grass
  edge of the art lands on the grass and the dirt meets the dirt. Never build a road from the `dirt`
  list alone: those cells have no edge, so the track ends in a hard line instead of a verge. Props:
  `rock` is the loose grey stone, `bush` the small round shrub, `pillar` the tall mossy rock, `tree`
  the 48x48 canopy. A prop cell with a hard dark outline reads as a sticker at cell size, so the
  bush is the flat one. Standing water is `public/sprites/fx/puddle.png`, built by
  `python3 tools/pixelart.py puddles` from the sea's own blues: sky at the far edge, the sea across
  the middle, a soft damp ring and a rim that is a step of the pool's own blue, never a grey outline
  and never a bright line. A pale or a navy line on a 32 px pool reads as a scratch in the sprite.
  Check every crop at 6x before you name it: `python3 tools/pixelart.py grid <sheet> --zoom 4 --out
  /tmp/grid.png`, then look at that image.
- **Scenery holds its square; nothing takes blows.** A tree, a banner and a pillar block
  (`isWalkable` false). A rock is rough ground: one step breaks it and ends that move, and the next
  step walks on. A bush and a palm are low cover you can walk through: the trunk is thin and the
  fronds lean over the square. A crag is a standing boulder from the rock pack and holds its square. Breakable cover with health (fence,
  crates, a powder crate) was built, played and cut: it slowed the board without adding a decision.
  The boat and the sail were props from the old fleet board and are gone: the fleet is a whole ship
  now (see the deck rule below).
- **The field guns are gone, for now.** A cannon that fired down its row and a catapult that lobbed at
  the nearest piece were built and cut: they read as decoration, and they fired on the turn clock, so
  nobody felt them. The plan is one ship on the left of the map that fires on real time, with the
  same clock as the meteors, and that is not built yet.
- **The court may field other things that stand on a board, never a creature.** The owner's rule: an
  enemy is a chess piece, a board-game piece, or a sprite that stands on a pedestal, because only
  those look like they belong on a board. The two the courts send are `idol` (a carved shrine figure
  on a stone plinth: 6 HP, 2 attack, walks and strikes the eight squares, and hits every enemy beside
  it when it acts, exactly as a pawn does, no knockback) and `sphinx` (a carved guardian on its own
  plinth: 5 HP, 2 attack, walks and strikes the eight squares, and throws what it hits two squares,
  so a blow from one beside a rail is a piece in the sea). Both are 48 px frames
  from Frakassets' Pixor library (CC0). The flaming-skull and slime creatures from the Ninja pack
  were built, played and removed: they read as monsters from a platform game, not pieces on a board.
  A court piece is never in the player's army and never appears on the chess board.
- **Weather is stage data, never a random seed.** `weather: 'rain'` adds one square to every knockback
  (`knockOf`) and slips two walks in five: `slip` rolls on the board seed, the turn and the piece id,
  so a check can repeat it, and the piece carries one square further on the heading it was already
  moving on — straight on, or one of the two ways beside it. A `w` in a map row is a puddle: that
  square is always wet, so a piece that lands there slides straight on every time, no roll.
  `weather: 'meteor'` runs on its own clock in real milliseconds, not on the turn: `World.update(dt)`
  drops one rock every 11 s, from 5 s after the board opens. Every other rock falls near the army
  and the rest fall anywhere on the field, and each volley mixes its own count into the aim, so two
  rocks never share a square and standing still is never a shelter. It falls almost straight
  down for 900 ms, burning, and there is no ring, mark or dark square on the ground: the rock is the
  warning. It hits for 3 on its square and 1 on the four squares beside it. It always aims at open
  ground inside the field, never at the rim, never at the fortress gate. `main.ts` calls `update(dt)`
  from the frame loop while the board waits for the player, so the sky keeps falling while somebody
  thinks. `public/sprites/fx/meteor.png` is a real three-frame meteor (Lluc Entertainment, CC BY 4.0),
  not a crop of a rock.
- **A run can be won at a square.** A stage with `escape: {x, y}` is won when the white king stands on
  that tile (`checkStatus`), not by taking a king, and lost only when the king falls. `E` in a map row
  is the fortress gate: the renderer draws `public/sprites/props/fortress.png` over that tile, and no
  prop is needed in the row. That sprite is one whole castle, built by `python3 tools/pixelart.py
  gate` in the temple sheet's own stone: a tower with a battlement and a pennant on each side, a
  curtain wall between them, a pitched roof over the gate, an arched doorway cut through to the dark
  hall and a plinth under it. It is drawn three cells tall, so **a board with a gate leaves three
  rows free above the door**, or the castle is cut off at the sky. A crop of the sheet's gate ends in
  the middle of a course and reads as a half-drawn sprite: build the whole building, never crop one. Any other white piece that
  reaches the door is inside the walls for good (`safe`, off the field, never a reinforcement again)
  and banks 150 points; a piece that only walks across the open door banks 40. Points are for
  bragging rights and show as SCORE in the HUD on any board with a gate.
  **The door is a goal, not ground.** `singleMoves` offers the gate to every white piece except the
  king that stands on one of the eight squares beside it, whatever road its own kind walks: a bishop
  one square from the door jumps that square and is inside. An enemy piece on the gate holds it shut,
  so no piece enters while one stands there.
- **A boss leaps and lands; it never strikes a piece.** `boss: true` on a stage unit gives it two
  actions a turn, a 2.3-cell sprite with a red ring at its foot, 30 HP with no court health cap, and
  one attack: the stomp. It leaps up to two squares to any empty square that has an enemy beside it
  (`stompMoves`), lands, and the deck shakes: every enemy in the eight squares around the landing
  square takes `max(1, atk/2)`, and a survivor is thrown one square outwards (`quake`). Its move list
  never offers a normal blow, so the leap is the whole of its attack. A giant piece is also
  **immune to knockback**: `shove` returns at once for a boss, so no charge moves it.
- **The fleet deck is three whole hulls moored alongside, joined by gangplanks.** `floor: 'deck'`
  draws `public/sprites/tiles/deck.png` one 32 px tile to one board cell, with the sea drawn under it.
  Two tools make that image: `python3 tools/fleet.py <pack> --fleet <out.png>` cut the artist's hulls
  from the pack's Tiled map into `tools/deck-src.png`, and `python3 tools/deck-board.py` takes those
  hulls, lays them one above the other — alongside, never bow to stern, the third turned end for end —
  with open sea between their decks, and draws a plain `gangplank.png` over each gap: boards with a
  dark kerb, three cells wide and as long as the water between the decks. No rope bridge and no log
  steps. A plank is the only road from one ship to the next, and the two planks sit at different
  columns, so the fleet is not one straight lane. The board is 23x31, and the tool prints the stage's
  rows. **A cell is deck only when the whole cell is flat deck timber**: a rail, the hull's wall, the
  shadow under the deck, a gap the artist left and the sea are water, and a row of a hull joins the
  deck only when at least five of its cells are deck. There is no gap fill, because a gap in the art
  is usually the sea. Every piece must start on a board cell, and `seaSweep` runs after every action
  and turn: any piece left on water, void or a rail drowns.
- **A sea board is islands with bridges, and a plank is the bridge.** A `b` in a map row is a
  gangplank over water: walkable, drawn as the sea with the fleet's own plank boards over it, two
  cells wide and two rows long, and never the only way across a channel. Every other cell of the
  channel stays open water, so a blow can still throw a piece in. Each sea stage carries one, placed
  by the `bridge` table in `stages.ts`, so the salt kingdom reads as islands joined the same way the
  fleet's hulls are joined.
- **A coast has five bands, and the sea owns two of them.** Deep sea, a shallow shelf, foam, sand,
  grass. `drawCoast` paints the shelf and the foam on the *water* cells: `shallow.png` is one
  seamless pale cell drawn at half alpha, so the tide still moves under it and two shallow cells
  join with no seam; `foam.png` is sixteen cells, one for each way a water cell can face land, so
  the foam only breaks on the sides that hold sand. The shelf is two cells deep: the second step is
  the same cell at a third of the alpha. The sand is a land tile (`s`), and `verge.png` grows the
  island grass into it in a ragged lip, so grass and sand meet in a broken line and not a ruler
  edge. **A plank is a bridge, not a bank:** a water cell beside a plank is open sea, so no foam or
  shelf wraps a bridge. Only the `island` floor draws a coast; a hull has no beach.
- **The rocky coast ends in a wall, not a beach.** Stages 9 to 11 use `floor: 'rock'`: a tan rock ground
  from Mushra Games' Brown Rock Tileset (`pixelart.py rock`), a cliff rim on the land cell edges that
  face the sea (`tools/cliff.py`, lit lip, dark crest and an inner shadow), a short foam line on the
  sea at the foot of the wall, and crag boulders (`C`) for cover. There is no sand and no shelf on
  those boards.
- **The sea is instant death for a piece thrown into it.** On a deck board `shovePath` lets a blow
  carry a piece over the rail and onto a water cell, and `shove` drowns it there (`drown`: dead at
  once, a `drown` event, no death blow, no knockback to answer). Walking on water is still impossible,
  so only a blow puts a piece over the side.
- **Demo boards live in `DEMO_STAGES`, not `STAGES`.** `?level=rain`, `meteor`, `boss`, `fleet`,
  `salt` or `horde` starts one on field rules and never touches a save. A demo board must put the new rule in
  view from the first frame. `?level=` boards are framed to fit the whole board on the screen
  (`renderer.setFitBoard(true)`, a cell from 24 to 88 px) and draw no minimap, because the rule is the
  whole board. `meteor` is 10x22: a long road from the army up to the fortress gate, so the walk under
  the clock is the rule it shows. `fleet` is 23x31: three hulls alongside, the sea between them, a
  gangplank over each gap, and the court spread over two of the three ships. `salt` is `THE SALT
  SHORE` with its fog off, so the whole island board and both ends of its plank bridge show at once.
- **The field stays zoomed in.** One tile is about 80 CSS px on a desktop and 64 on a phone. The player
  drags to look around and pinches with two fingers to zoom (28-160 px per tile); the camera never zooms
  out to fit the whole board on its own. The camera may pull a far edge two tiles inside the screen, so
  an edge piece can come out from under the minimap and the HUD. A new stage frames the whole army:
  the framing is chosen once the field's own cell size and button strip are known (`frameKey` in
  `layout()`), never with the chess board's geometry, so the back rank is never under the buttons.
  A pinch is not a new stage and never re-frames.
- **The game starts at the opening.** Stage 1 is the real starting position: both armies complete, both
  sides play opening moves. Never start the player mid-game.
- **The HUD keeps the steps at the bottom.** Top left: whose turn it is. Top right: mute and menu.
  Bottom centre: a small black-and-white panel that holds the one count in the game, ACTIONS, and
  then the picked piece's name with its reach ("ROOK · REACH 6 · HITS ALL", "KING · REACH 2"), and
  SCORE on a board with a gate. There is no second budget to confuse with the first: a piece has no
  actions of its own. Bottom right: GUARD and
  END TURN, side by side on a desktop and stacked on a phone. The field is clipped above that strip,
  so no piece is ever drawn or clicked under a button. END TURN is never disabled: the player may end
  the turn at any time. GUARD is on screen for every battle, so nobody has to wonder if the feature
  exists; it greys out with a one-line `title` reason (chess board, no piece picked, already braced,
  no action left). On the boring board the board rides 26 px high so its file labels stay clear. No
  side panel, no unit card, no permanent stage name, no move log.
- **The HUD follows the field.** The renderer writes the field's own margins to `--field-left` and
  `--field-right`, and `.hud-top` and `.hud-bottom` use them. On a wide screen the tools, the steps,
  the turn buttons and the minimap stay by the board instead of spreading to the window edges; the
  minimap is also placed from the field's left edge in `drawMinimap`. The boring chess board keeps the
  plain screen edges, because its file labels run under the strip.
- **The title is one button.** KINGDOMS CHESS, NEW GAME, CONTINUE when a save exists, and one CREDITS
  link. No menu bar, no tagline block, no version footer. More words did not make the joke land.
- **The title is a window on the game.** The top two thirds of the black rook sits left of the
  wordmark, and the wordmark is left-aligned beside it. The same crop is the app icon and favicon
  source: `python3 tools/pixelart.py icons` builds `public/sprites/ui/rook-title.png`, the 180/192/512
  icons (black rook on the pack's pale board) and `favicon-32.png` (the white rook's top third on a
  dark tile, so it reads on a light tab). Never hand-crop these: rerun the tool.
- **A demo plays behind the title.** The card sits over a real board from stage 2 on, with the AI
  playing both sides and a few random relics. It is presentation only: it never saves, never scores
  and never touches the run, and NEW GAME, CONTINUE, the map or a stage start stops it
  (`startDemo`/`stopDemo` in `src/main.ts`). The camera drifts to whoever acts, and the board restarts
  on a new stage when it is won, lost or has run 240 turns. `?demo=1` (also `true`) plays the same
  demo alone: no screens, no HUD, no minimap, so the page can be shared or iframed.
  `renderer.setDemoFrame(true)` is what makes it a window: a wider cell (40-72 px), no turn band and
  no minimap, re-framed by the `reset` that follows. Turn it off in `startStage`.
- **A move is a step count.** A piece with actions left shows its whole reach for those actions:
  foot soldiers, knights and kings stack steps, and one click walks the whole road and spends one
  action per step. The shortest road to a square wins. Line pieces do not stack; their reach is
  already four or five tiles. `MoveOption.steps` carries the cost and `applyAction` spends it.
- **Guard is a stance, set once, and it is a field rule from the reveal on.** The GUARD button braces
  the selected piece for one action (a queen or king spends one of its three). It is a button because a
  second tap on a piece slipped too easily on a phone. It works on every field stage and never on the
  chess board. A braced piece strikes the first enemy that comes into its eight squares, once per turn,
  for its own attack and with no knockback. Moving or striking drops the stance. A piece that **strikes
  a neighbour while standing inside those eight squares** is in reach too, so a braced pawn covers the
  piece beside it and a rook that hits from beside a guard takes the guard's blow. Every braced piece
  in reach answers that same blow, each once. A braced piece also answers the blow that attacks it,
  even when the blow kills it: a rook that kills a guarding pawn still takes the pawn's damage. Every
  tile of the road counts, so a rook that sweeps past a braced pawn still takes its blow. A pale blue
  box and a small mark show a guarded piece. `simcheck` guards the rules: the step-in hit, one hit a
  turn, the answer to a blow struck beside a guard by two guards at once, no hit for an enemy that only
  shuffles beside it, a move that drops it, and the answer to a killing blow.
- **Touch is the first-class second control.** A tap selects; a tap on a target square only previews
  what it hits (there is no hover); the next tap on the same square plays the move. Never require hover
  for information a player needs before a move. A touch tap may land within 0.7 of a tile of its target:
  the click picks the nearest piece or the nearest move. A tap on ground a piece cannot stand on keeps
  the piece selected and names the blocker (TREE BLOCKS, ROCK BLOCKS, WATER BLOCKS), so terrain is never
  a hidden rule. Layout must fit 390x844 portrait and 844x390 landscape, and HUD edges use
  `env(safe-area-inset-*)` for notches and home bars.
- **One new idea per stage.** Stage 1: the field and HP, with one action a turn and no fog: the first
  field teaches movement, and it is the first place a piece can brace. The later boards and the relics
  add actions, so the ladder starts lean. Stage 2: fog of war and obstacles.
  Stage 3: hazards. Stage 4: the 32 HP boss King. Nothing else joins the rules without a design note.
- **The campaign is a map.** A won stage leads to the relic pick and then to a small map of lines and
  circles: cleared boards are dim, the next board pulses, and a click on it starts that board. There
  are no stage cards and no announcements: the map says where you are and where you may go, and it
  leaves room for branches. Nodes are plain data in `main.ts` (`MAP_NODES`).
- **The field has its own rules.** A pawn walks and strikes in all eight directions, and when it acts
  it also hits every enemy in the eight squares around it: a pawn is a threat, not free food. A knight
  walks a true L of three tiles and tramples every enemy on the road; it takes the L road that holds
  an enemy. A rook or a bishop sweeps its line, damages every enemy it crosses and lands on empty
  ground, with a field reach of 6 tiles for the rook and 5 for the bishop. A queen sweeps the same
  way but stops at the first enemy: she never rides through one to hit the pieces behind it. Her
  reach is the whole line, 9 tiles. Any piece may also
  strike an enemy in one of the eight squares beside it without moving. A surviving defender is
  shoved back away from the attacker: 2 tiles from a rook or queen, 1 from the rest, 0 from a pawn,
  and only over free ground. Every enemy a charge crosses is shoved the same way, not only the one it
  lands on, so a sweep can line a piece up for the next blow or push it into a hazard. An attacker
  that does not kill stops on the last free tile of its road, never on a piece. A queen or king holds
  with its own line, but it answers a direct threat: a foe beside it, or one that can strike it, is
  fair game.
  **One action is one move or one blow, for every piece.** Nothing has a budget of its own: a queen,
  a rook, a pawn and a king all spend the turn's actions, and the pips in the HUD are the whole truth.
  Power sits in the reach (`SLIDE_RANGE`, `REACH` in `pieces.ts`) and in the number of enemies one
  move hits, never in a second count. So a field gives three actions a turn, and the two longest
  boards give four. A king walks two tiles for one action and two tiles a turn at most (`KING_STEPS`),
  so a slow king can still be run down; every other piece walks one step, or runs its whole line, in
  one action. The chess board keeps real chess rules and one action a turn for every piece; never mix
  the two.
- **Every passage is two tiles wide.** No stage may have a one-tile ledge or a single square that
  gates a pocket off: a piece must always walk through with room beside it. Sea channels are two to
  four tiles wide and never one row deep; the sea walls are the map edge, never a lane the army can
  be funnelled into. `simcheck` proves it for every stage: rows are the stage width, every land square
  has two land neighbours, and no single square cuts the field in two. Floor tiles always carry a
  pack texture.
- **The sea is a water tile, not a cloud tile.** Open water comes from SciGho's Water+ pack
  (`public/sprites/tiles/water.png`, one seamless 16 px cell at column 3 row 1, CC BY 4.0, credit in
  `CREDITS.md` and the credits screen). It scrolls a pixel every 150 ms, so the sea moves as one tide
  with no seam. The Ninja pack's pale blue water cells are **not used**: they read as clouds. No floor
  set names its own water any more; `FloorSet` holds grass, dirt, stone and an optional road.
- **The court is not a chess set after the first board.** Stage 1 is a real opening. From stage 2 the
  enemy is a court: any mix of pieces that makes a good fight, with more foot soldiers the deeper the
  run goes. The player keeps the full chess complement every stage. A new mix is data in `stages.ts`
  (`foe()`), and the health cap in `world.ts` holds a black piece to its base health plus one.
- **The last board is the rogue mind.** Stage 12 is cyberspace: the floor is a neon grid drawn from
  code (`floor: 'grid'`), and it hacks: on that board a black foot soldier strikes two tiles away as
  well as one (`glitch: true`). The player never gets the hack. The rogue court is drawn as a neon
  wireframe: `buildNeon()` keeps only the dark strokes of the white art, thickens them one pixel,
  adds a soft glow, leaves the body clear, and builds twelve copies once, one a step of the colour
  cycle. The pieces cycle a hue every 130 ms through cyan, blue, violet, magenta, red, orange and
  yellow. The other courts keep their painted colour; only a `glitch` board is neon.
- **A dead King ends the run.** Defeat clears the save and offers NEW RUN from the first board. You keep
  crystals and stages only by winning.
- **The board is generous.** The reveal restores the full white army and a fallen pawn returns beside the
  King every third turn. Do not add attrition without the owner's word.
- **Relics are the shop, and they stack.** Ten relics, three picked at random after each win: Iron Banner, Whetstone, Thorn
  Crown, Swift Boots, Spike Ward, Peasant Levy, Fortify Walls (+1 rook), Build Church (+1 bishop),
  Knight Training (+1 knight) and Build Barracks (+3 pawns). A recruit joins on the free ground
  behind the army at the start of every field stage, never on the first board, and never for the
  black army. A repeat pick stacks: two banners are +2 HP a piece, two pairs of boots are two extra
  actions, two thorn crowns are +4 attack. Ten of one relic is a build, not a bug. `RECRUITS` in
  `relics.ts` is the whole table; a new recruit is one row, and `held()` counts the copies.
- **Fog is cloud and it never returns.** Fog starts in stage 2 and stays for the rest of the run,
  never on the first field. Explored ground stays explored for the whole stage, and an enemy that
  walks back over explored ground stays visible; sight is a 6-tile square around each white piece.
  Only a new stage re-fogs the map. Fog is built from cloud sprites, never from flat black squares.
- **A fog stage is twenty rows.** The pawn line stands on the second-to-last row, so its 6-tile sight
  opens eight rows: the army's band. Twenty rows leaves 60% of the map under cloud at spawn and puts
  the black King 15 to 17 rows away, out of sight. A nine-row map with 6-tile sight is almost fully
  open, which kills the reveal. To change how much is hidden, change the map length, not the sight.
  Every fog stage must pass `simcheck`'s "spawn hides the black king" and "spawn is mostly fog"
  checks (at most 45% of tiles seen).
- **The minimap is on top.** It draws last, over the pieces, the fog and the markers, so it reads the
  same wherever the army stands.
- **The enemy turn is quiet.** The camera does not follow an enemy that moves, and especially not one
  under fog: it stays where the player left it. The enemy's road is shown as plain red boxes, with no
  ring or spinning sprite on the tiles.
- **No ring under a piece.** No ring, glow or aura sits under a piece, idle or selected. Selection is a
  box on the tile. The owner read the animated magic circles as noise, so the field stays quiet.
- **Health is circles, on hover.** A piece shows its health as a row of small filled circles above it,
  and only while it is hovered or selected: pale for the player, red for the black army, hollow for a
  lost point. A relic that adds health shows as one more circle, so a buff is visible without a bar.
  There is no health bar anywhere.
- **Say nothing.** No cards, captions or toasts during play. The switch from chess to the field is a
  glitch with no explanation. Only the end screens, the relic choice and the campaign map speak; the
  GUARD button's `title` is where the stance is named and explained.

## Type

Text on the menus is a pixel font, not the system monospace: **Press Start 2P** for the title wordmark,
**Silkscreen** for buttons, links and end-screen panels. Both are SIL OFL 1.1, self-hosted as latin
woff2 in `public/fonts/` with their licence files, and credited in `CREDITS.md` and the credits screen.
The in-game HUD text stays monospace: it reads better at 11 px.

## Asset rules: pixel art, hand made or packed

**No AI art.** Every pixel on screen comes from one of four sources:

1. A sprite from a pack we already ship.
2. A new copy made from one of those sprites with `tools/pixelart.py` (`crop`, `sheet`, `recolor`).
   Recoloured copies are first-class sprites: the beige 1987 menu art is `recolor` output.
3. Simple assets drawn by hand in code or in a pixel editor on the same 16px grid. The owner overruled
   the old "sprites only" rule: a readable board beats a hand-wavy rule, so plain shapes are allowed
   when no pack sprite fits (chess board squares, move dots, thin frames).
4. A new free pack from itch.io, credited before it is used.

Canvas may still draw text, health bars, fog masks and screen effects (shake, flash, glitch).
HUD chrome is sprites: nine-slice panels and buttons from the theme pack in `public/sprites/ui/`.

**Never** generate art with AI image tools.

- Every new asset needs an `assets.manifest.json` row (file, pack, source) and `python3 tools/pixelart.py credits`
  must pass. `CREDITS.md` lists the packs, authors, licences and URLs. The stage music is credited
  under its own pack row (Chiptune Adventures, CC0), so the audit covers all four `.ogg` files.
- Record new sprite rects in `src/render/assets.ts` (`PROP_ART`, `FLOOR_ART`) so nobody hand-crops twice.
- Attribution is required in-game (title screen CREDITS and the end screen link).

- **CSS lives in `public/styles.css`.** Vite hashes any sheet linked from `index.html` into
  `dist/assets/`, which breaks every `url(sprites/...)` because the sheet no longer sits beside
  `sprites/`. Keep the sheet in `public/` and link it as `/styles.css`; bump the service worker cache
  name when it changes.

## Checks before finishing a task

- `npm run check` (tsc --noEmit) passes.
- `npm run build` passes.
- `node --experimental-strip-types tools/sim-check.ts` passes when the sim changed.
- `npm run playtest` captures screenshots when the view changed. Read the screenshots.
- Console logs use the `[KC:...]` prefixes (`KC:SIM`, `KC:PATH`, `KC:AI`, `KC:RENDER`, `KC:REVEAL`).
