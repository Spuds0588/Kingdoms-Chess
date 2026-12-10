# TODO — Kingdoms Chess v1

## v1 scope (built 2026-12-09)

- [x] Read the planning doc, both asset packs, and the DEFLECT patterns
- [x] Write AGENTS.md, TODO.md, HISTORY.md
- [x] Scaffold Vite + strict TypeScript + Canvas 2D shell
- [x] Pixel-art tooling (`tools/pixelart.py`): grid, crop, sheet split, credits audit, PWA icons
- [x] Copy and credit assets (chess pieces + board, 12 unit sprites, tiles, 10 SFX, 2 music loops)
- [x] Headless sim: sparse grid, path-checked moves, HP combat, hazards, relics, slide-back
- [x] AI: heuristic scorer with killer bonus, threat avoidance, lone-king hunt, telegraph
- [x] Stage 1 "THE OLD BOARD": dry chess phase, capture reveal, cracked board
- [x] Stages 2-4: meadow, iron gate, throne room with a 26 HP boss King
- [x] Relic choice between stages (6 relics, 3 offered)
- [x] Renderer: board, units, HP frames, terrain, props, FX, CRT dressing
- [x] UI: boring 1987 title/HUD, fantasy HUD after the reveal, defeat, victory, credits
- [x] Save progress in localStorage (stage + relics)
- [x] PWA manifest + service worker + generated icons
- [x] GitHub Pages workflow, README PLAY NOW button
- [x] Playtest captures at 1280x720 and 390x844 (`npm run playtest`)

## Self playtest (done 2026-12-09)

- [x] Full four-stage autoplay run through the real UI, 0 console errors
- [x] Edge flows: forced reveal, end turn, defeat retry, save continue (8/8)
- [x] Reveal only on the player's capture, so the dry chess phase survives the AI's first trades
- [x] Tougher black army in stages 3-4; boss King 32 HP
- [x] AI no longer circles with two Kings and no longer dives long empty slides
- [x] Bigger move diamonds, darker telegraph, post-reveal toast

## Owner feedback round 1 (done 2026-12-09)

- [x] Enemy and player units stay chess pieces in every stage
- [x] The field only appears after four player moves; six rows are inserted, the court retreats north
- [x] Fog of war on the revealed field, so the player fights forward
- [x] Hover shows hit damage, a skull for a kill, and a red arrow on every enemy that can answer the square
- [x] Slower mechanic ladder: 1 field + fog, 2 actions + obstacles, 3 hazards, 4 boss
- [x] Pass 31: props and pieces share one depth sort, and the road uses the pack's turning track block
- [ ] Ask the owner what "just be an outline" means: pieces hidden by a tree, or pieces inside fog.
- [x] Pass 30: the stage one crack opens with an UNEXPECTED UPDATE card, then a slower derez
- [ ] Story idea (owner, pass 30): a rogue AI keeps patching this dead shareware game. Late courts could be hacked or glitchy. The update card in the stage one crack is the first hint. Needs the owner to choose the stages before any work.
- [x] Pass 29: phone HUD fixed: the field fills the screen and the minimap keeps clear of the bars
- [x] Pass 28: stage one changes over with a SNES derez and rerez, no shatter or fade
- [x] Pass 27: the campaign map is a line of numbered squares that curves in an S
- [x] Pass 26: your king taken on the enemy turn is a game over
- [x] Pass 25: reinforcements rise from the bottom edge on a free back square, no pawn revival on the first board, "REINFORCEMENTS ARRIVING" note
- [x] Pass 24: courts painted per kingdom (tint of the white art), four island boards and four ship boards, water and plank floors, twelve-node campaign map
- [x] Pass 23: pieces can never share a cell (closest free cell push), transparent road lines on hover, 2+ action moves tagged, crack camera placed once then still
- [x] Pass 22: bottom bar label in Press Start 2P, ring-sprite action circles at 30 px, ENEMY TURN state, relic icons 34 px
- [x] Pass 21: crack is a fade out and a fade in with a still camera, rows insert with their ground, "KILL THEIR KING" shown once then hidden, one action count and no PIECE row
- [x] Pass 20: one bottom HUD bar (no overlap), minimap to the top on small screens, crack = chess falls, field rises, rows open, camera still
- [x] Pass 19: chess board cracks into a rising field with no zoom jump, camera looks at the inserted rows, GOAL row "KILL THEIR KING"
- [x] Pass 18: bigger HUD text and pips, pause menu with music/sound/shake/vibrate options, corner turn label replaced by a centre "YOUR TURN" note
- [x] Pass 17: one CC0 chiptune per stage (Juhani Junkala), music credit line with artist link in the credits panel
- [x] Pass 16: SHIELD BASH relic (guard blow knocks the attacker back), browser behaviour check for the guard stop and the pawn pop-in
- [x] Pass 15: guard stops a charge, pawn spawn pop-in + note, black/white windows, chess-art relic icons + bottom relic row, bigger side-by-side buttons, Spike Ward removed, shield guard mark
- [x] Pixel-art nine-slice menu and buttons, recoloured beige for the boring screens
- [x] Real tileset ground instead of a chess-pattern field
- [x] Sprite-only asset rule written into AGENTS.md; procedural art removed

## Owner playtest (next)

- [ ] Owner plays stage 1 and confirms four chess moves is the right wait before the crack
- [ ] Owner rates the fog radius (4 tiles) and the hover markers
- [ ] Owner checks stage 3-4 floors: grey flagstone and red carpet read well?

## v1.1 candidates (only after owner feedback)

- [ ] Coin drops and a between-stage shop
- [ ] More stages and a second chapter
- [ ] Pawn promotion
- [ ] Touch drag-and-drop polish
- [ ] Gamepad support
- [ ] Tauri wrapper

## Known watch-outs

- Keep stage 1 dry. No pixel unit, no HP bar, no fantasy font before the reveal.
- 10x10 boards: pawns need short distances to the fight. Keep contested zones tight.
- Headless Chrome stops compositing background tabs, so `npm run playtest` reuses one page.
- The service worker is registered in production builds only: in dev it served a stale sheet.

## Owner review fixes (done 2026-12-09)

- [x] Chess pieces centred on their squares
- [x] Field zoomed in (~80 px tiles); camera never zooms out
- [x] Drag to pan the camera; click still selects
- [x] Fog drawn as a soft screen-wide veil with a blurred clearing
- [x] Correct tree sprite, two cells square, roots on the tile
- [x] HUD reduced to status, mute/menu top right, END TURN bottom right
- [x] Stage name as a start-of-stage toast only
- [x] Iron Gate and Throne maps rebuilt (no plus-shaped moss/carpet)
- [x] AGENTS.md asset rule relaxed: hand-made pixel art allowed, AI art still banned

## Next (owner playtest)

- [ ] Owner plays stage 1 -> 4 at normal speed and judges the zoom and fog feel
- [ ] Hazards read as black pits in stage 3; decide whether to lighten them
- [ ] Consider a thin frame around the chess board crop

## Owner pass 2 (done 2026-12-09)

- [x] Path dots and hit boxes on both boards
- [x] Eased camera that follows the enemy and returns to the nearest piece
- [x] Minimap, bottom left
- [x] Pawns move and attack in eight directions on the field
- [x] Knight walks the L and tramples the corner; rook/bishop/queen sweep through
- [x] Cloud fog that blows away once and never returns
- [x] Full army at the reveal, pawn regen every third turn
- [x] No cards or captions before the field; the switch is a glitch
- [x] Dead King ends the run (save cleared, NEW RUN starts at stage 1)
- [x] Stage 1 starts on the board with no intro panel

## Owner pass 2: open questions

- [ ] Is the sweep too strong? Watch a full stage before tuning damage.
- [ ] The minimap frame is small on a phone; check it in the hand.
- [ ] Stage 2/3 still use an intro card; decide if they should go too.

## Camera and layout verification (done 2026-12-09)

- [x] `tools/camera-check.mjs`: per-frame camera trace on the built app
  - assertion 1: no frame in a real field turn moves the view more than 40 px, and the pan returns to the player
  - assertion 2: a 400 ms stutter mid-pan moves the view no more than 40 px in the next frame
- [x] `tools/overlap-check.mjs`: assertion 3: zero overlapping HUD boxes at 1280x720 and 390x844, and no piece under the END TURN button
- [x] Ease made frame-rate independent (`1 - 0.5^(dt/110)`, dt capped 48 ms, travel capped 32 px per frame)
- [x] Fog blur filter removed (it caused 1.4 s frames at the reveal)
- [x] Bottom band keeps the field clear of the button; minimap drawn under the pieces
- [x] Clicks use the sprite box, so the hit area matches the artwork

## Owner pass 3: phone and a smaller title (done 2026-12-09)

- [x] Title screen cut to the name, NEW GAME, CONTINUE (save only) and one CREDITS link
- [x] Menu bar, tagline lines and version footer removed (they did not add to the joke)
- [x] Touch controls: tap selects,   tap a target previews it, tap again moves; tap empty ground to put the piece down
- [x] `pointerleave` no longer wipes the preview when a finger lifts
- [x] Phone layout: the canvas follows `visualViewport` (URL bar, rotation) and the chess board uses
  narrow-screen margins, so it fits 390x844
- [x] HUD and button edges use `env(safe-area-inset-*)` for notches and home bars
- [x] `tools/overlap-check.mjs` now also runs 844x390 landscape and a real touch test with `page.touchscreen`
- [x] README controls list mouse, touch and phone notes
- [x] `styles.css` moved to `public/` so its sprite URLs survive the build (they 404'd on Pages)
- [x] Service worker cache bumped so players fetch the fixed sheet
- [x] Title panel is a flat beige card; the nine-slice fill left a light patch inside it
- [x] `artRect` uses the sim tile for still pieces; a chess piece could not move back to the square it came from

## Owner pass 4: phone zoom, real opening, pixel font (done 2026-12-09)

- [x] Pinch zoom with two fingers on both boards (28-160 px a tile), anchored on the pinch point
- [x] A tall screen frames the field at 64 px a tile, so pieces are tappable before any zoom
- [x] Stage 1 starts from the standard opening: both armies complete, white to move
- [x] Title in Press Start 2P, buttons and links in Silkscreen (OFL 1.1, self-hosted, credited)
- [x] sim-check plays any quiet white move instead of one fixed bishop line
- [x] overlap-check asserts pinch out and pinch in change the tile size

## Owner pass 5: field rules and touch (done 2026-12-09)

- [x] Fog leaves stage 1 and arrives in stage 2; explored ground keeps enemies visible (they used to vanish)
- [x] Sight is a 6-tile square around each piece (it was 3)
- [x] Stages 2-4 start with the full army: eight pawns in a line plus a full back rank
- [x] Rook and queen reach 3 tiles, bishop 2; the chess board keeps the real, unlimited line
- [x] Any piece can strike an enemy in the eight squares beside it, without moving
- [x] Knight walks a true three-tile L and takes the L road that holds an enemy
- [x] A surviving defender is knocked back 2 tiles by a rook or queen, 1 by the rest
- [x] Touch: nearest-piece and nearest-move snapping, a wider tap box, a blocked-ground label
- [x] Minimap draws on top of the pieces, and the camera can pull an edge clear of it
- [x] New sim checks for the L road, the side strike, the reach cap, the knockback and the armies

## Next (owner playtest)

- [ ] Is the 2-tile knockback too much? Watch one rook trade
- [ ] Is the bishop's 2-tile reach too short to feel useful in stage 2?
- [ ] Stage 2 fog with a full army: a 6-tile sight now shows almost the whole map. Is that enough
      fog to matter?
- [ ] Tap an edge piece after dragging: does it come out from under the minimap?

## v1.2 candidates

- [x] Defend / prepare-attack stance: shipped as guard in owner pass 8 (stage 3 and on)

## Owner pass 6: map length for a 6-tile sight (done 2026-12-09)

- [x] Stages 2-4 grown from 9-10 rows to 20 rows: 60% of each map is fog at spawn
- [x] The black King spawns 15-17 rows from the pawn line, so he is never visible at spawn
- [x] Fog now runs on stages 3 and 4 too, so every field after the board is scouted
- [x] `simcheck` guards it: "spawn hides the black king" and "spawn is mostly fog" per stage
- [x] Throne carpet runs the full length of the hall
- [x] `tools/playtest.mjs` fixed: stage 1 has no intro card, so it clicks NEW GAME then shoots the board

## Next (owner playtest)

- [ ] Play stage 2 on the phone: does the cloud bank at the north edge read as fog, and does the
      longer walk to the black court feel right?
- [ ] A desktop window shows nine rows, so at spawn the screen is the army's sight band and the cloud
      sits at the top edge. If the spawn screen itself should be mostly cloud on a desktop, the camera
      must show fewer tiles per screen: that is a taste call (zoom vs fog).
- [ ] Are 20 rows too long to walk? The black army marches south, so the fight starts mid-field

## Owner pass 7: reach, pawn splash and three-action lords (done 2026-12-09)

- [x] Field reach back up: rook and queen 5 tiles, bishop 4 (was 3 / 2 / 3)
- [x] A pawn that acts hits every enemy in the eight squares around it
- [x] A queen or a king acts three times in one turn on the field; its actions are its own
- [x] The HUD shows the selected lord's three actions; a spent lord shows no moves
- [x] The chess board keeps one action a turn for every piece (caught by `camera-check`)
- [x] `simcheck` guards the reach, the pawn splash, the three actions and the chess turn

## Next (owner playtest)

- [ ] Are 5-tile rooks and queens too strong now, with three queen actions on top?
- [ ] A pawn hitting all eight neighbours: does it hold the line, or is it now too good?
- [ ] Does the three-action queen or king feel like the power it was meant to be?
- [ ] The defend / prepare-attack stance is still the v1.2 answer to a piece standing in the open

## Owner pass 11: guard is reachable in normal play (done 2026-12-09)

- [x] Guard is no longer gated behind a stage flag: it is a field rule on every field, from the reveal
- [x] The GUARD button is on screen in every battle, so the player never wonders if it exists
- [x] On the chess board it shows greyed with the title "Guard is a field stance"
- [x] The tooltip states what the button does and why it is grey; the stage 2 card names guard
- [x] The boring board rides 26 px high so its file labels clear the turn buttons
- [x] From the bare root URL, a headed session played the opening, cracked the board, braced a rook and
      read back "That piece is already on guard" from the HUD, with screenshots
- [x] `tsc`, build, `simcheck` (the first field can guard, the chess board refuses), `edge-check`,
      `overlap-check`, `camera-check` and `playtest` pass
- [ ] Owner: does the greyed GUARD on the boring board spoil the reveal? One line hides it until the crack.

## Owner pass 10: no rings under pieces (done 2026-12-09)

- [x] The animated magic circle under every piece is gone, on both boards
- [x] Selection stays readable through the gold box on the selected tile
- [x] `AGENTS.md` rules out rings, glows and auras under a piece
- [x] `tsc`, build, `simcheck`, `edge-check`, `overlap-check`, `camera-check` and `playtest` pass
- [ ] Owner: was the missing guard a stage-1/2 run? Guard shows from stage 3 only. Say if it should
      open at stage 2 so the first field has it.

## Owner pass 9: guard is a button (done 2026-12-09)

- [x] GUARD button beside END TURN; the second tap on a piece no longer braces it
- [x] The button shows only from stage 3 and only on the field; it is disabled until a picked piece can brace
- [x] Both buttons share one bottom-right row, so END TURN does not move when GUARD appears
- [x] The stage 3 intro line and README now name the button
- [x] `tsc`, build, `simcheck`, `edge-check`, `overlap-check`, `camera-check` and `playtest` all pass

## Owner pass 8: the guard stance (done 2026-12-09)

- [x] A piece can brace (guard) for one action, from the GUARD button next to END TURN
- [x] A braced piece strikes the first enemy that steps into its eight squares, once per turn
- [x] The hit uses the guard's own attack, no knockback, and can kill or win the stage
- [x] Moving or striking drops the stance; acting does not refund the spent action
- [x] Guard unlocks in stage 3 and stays for the throne; stage 3's intro card teaches it
- [x] A guarded piece shows a pale blue box and a mark; `simcheck` covers the five guard rules

## Next (owner playtest)

- [x] Does the second tap on a selected piece feel safe on a phone? No. Owner pass 9 moved guard to a
      button, because the second tap fired by accident.
- [ ] Is one guard hit a turn the right strength around the king?
- [ ] Are two new ideas in stage 3 (hazards and guard) too much for one stage?

## Owner pass 12: rocks, steps, map, timid court (done 2026-12-09)

- [x] A rock is rough ground, not a wall: one step breaks it and ends the move, the next carries on
- [x] Only trees, banners, water and the map edge block; the hover label no longer says ROCK BLOCKS
- [x] The first field gives two actions a turn (it had one, which is why pawns moved and never struck)
- [x] Stage intro cards are gone; a campaign map of lines and circles picks the next board
- [x] The map is plain node data (`MAP_NODES`), so a branch is only more nodes and lines
- [x] The black queen and king hold with their own soldiers and avoid any square the player can hit
- [x] A queen stops at the first enemy in her line; she no longer rides through to hit the pieces behind
- [x] A rook or a bishop acts twice a turn at most, even with Swift Boots
- [x] An enemy move no longer moves the camera, and the orange circle sprite is gone from the telegraph
- [x] A braced piece answers the blow that kills it, so a rook that kills a guarding pawn still takes it
- [x] A piece shows its whole reach for its remaining actions and walks the road in one click
- [x] GUARD and END TURN stack up the right edge, so no piece in the bottom rank sits under GUARD
- [x] Played a headed session: bare root chess act, a pawn's reach, one-click walk, guard, map, next board
- [x] `simcheck` covers the rock, the queen's stop, the two-action cap, stacked steps, the riposte,
      the timid court and a pawn that hits back on the first field
- [x] `tsc`, build, `simcheck`, `edge-check`, `overlap-check`, `camera-check` and `playtest` pass

## Owner pass 12: open questions

- [ ] Is one step to break a rock the right cost, or should the rock take two whole actions?
- [ ] The map is a straight line. Which branch should the next chapter take (hard board vs relic)?
- [ ] Does the knight feel right now that it shows both Ls at once on a two-action turn?

## Still open

- [ ] Board to field is a scene cut inside the glitch, not a pan. If it ever reads as a jump, add a fade.
- [ ] The camera can only travel about one tile on a desktop window; maps are 8-10 tiles at 9 visible.
- [ ] Owner: play one stage on the phone in portrait and once in landscape, and judge the tile size.

## Owner pass 13: lean stage 1, charges, HUD (done 2026-12-09)

- [x] Stage 1's field gives one action a turn; later boards and Swift Boots add more
- [x] A charge shoves every enemy it crosses, not only the one it lands on
- [x] The move animation starts before the blow lands, so a hit no longer fires early
- [x] An attacker that does not kill stops on the last free tile, so pieces never overlap
- [x] A braced piece strikes a piece that sweeps past it, not only one that stops beside it
- [x] The black king and queen answer a direct threat instead of only retreating
- [x] Iron Banner no longer gives the black army +1 HP
- [x] TURN and PIECE steps moved to a black-and-white panel at the bottom
- [x] GUARD and END TURN side by side on a desktop, stacked on a phone
- [x] END TURN is never disabled
- [x] A short YOUR TURN note when the turn comes back after a quiet enemy turn
- [x] Health is a row of circles on hover or selection; the health bar is gone
- [x] The field is clipped above the button strip, so no piece sits under a button
- [x] `simcheck`, `overlap-check`, `camera-check`, `edge-check` and two screenshots pass

## Owner pass 13: open questions

- [ ] Is one action a turn on the first field too slow, or the right lean start?
- [ ] A queen or king still acts three times on the first field: should that scale with the stage too?
- [ ] Does the knockback on a swept enemy feel right, or does it scatter the line too much?
- [ ] Are the health circles readable at 64 px tiles on a phone?

## Owner pass 14: recruit relics (done 2026-12-09)

- [x] FORTIFY WALLS: one more rook each stage
- [x] BUILD CHURCH: one more bishop each stage
- [x] KNIGHT TRAINING: one more knight each stage
- [x] BUILD BARRACKS: three more pawns each stage
- [x] One `RECRUITS` table drives every recruit relic; Peasant Levy is a row in it
- [x] Recruits join on free ground behind the army, never on the first board
- [x] `simcheck` covers the four relics and that no two recruits share a square

## Owner pass 14: open questions

- [ ] Ten relics with three offered: is the pool too thin late in a run, or fine for four boards?
- [ ] Does a recruit relic feel as strong as a stat relic, or should it also add a coin?

## Owner pass 15: a full run to the victory card (done 2026-12-09)

- [x] Walked all twelve stages through the real screens: relic, map, battle, next board, victory card
- [x] Fixed: an empty relic pool stood on an empty screen, so stage 12 was out of reach
- [x] Fixed: the crack kept the whole black army (16 against 15); the court is now seven
- [x] Fixed: stages 5-12 were 44-58% water with one-tile gaps; all eight maps rebuilt (25-31% water)
- [x] Fixed: victory card says twelve boards, not four
- [x] Balance: black field pieces one step tougher, not three; your King +2 max HP per board taken
- [x] AI: lords no longer land where the foe can answer; a King keeps clear of an enemy queen or king
- [x] A headless campaign runner (scratch file, removed after use) measured a change in minutes

## Owner pass 15: open questions

- [ ] A stage can run 150-270 turns for the simple AI. Is that too long to sit through, and should a
      board end sooner (more damage, fewer pieces, a shorter field)?
- [ ] The first board is a full chess opening, and the simple AI loses it in about three runs of ten.
      Should the teaching board be gentler?
- [x] More relics are not needed: relics now stack, so every screen always offers three

## Owner pass 16: stacking, wide water, a slow King, a rogue mind (done 2026-12-10)

- [x] Relics stack: three random picks a win, repeats allowed, a repeat does its work again
- [x] No one-tile gaps: every passage is two to four tiles wide; `simcheck` proves it on every stage
- [x] A King walks two tiles a turn and still strikes three times; the queen keeps her three moves
- [x] Every floor tile carries a pack texture; the blank grey stone strip is gone
- [x] The sea uses open-water cells only, washed cold, with moving foam
- [x] Stage 12 is THE ROGUE MIND: neon grid, cyan court, and a two-tile hack for its foot soldiers
- [x] The rogue court is a neon wireframe: outline only, glowing, with the colour cycling through the
      spectrum every 130 ms (twelve pre-built copies per piece, so nothing is recoloured per frame)
- [x] Enemy courts are any mix from stage 2 on, with more pawns each board
- [x] Lords hunt once their own soldiers are gone, so no board runs to turn 2000
- [x] 12 of 14 headless campaigns clear all twelve boards, 0 stalls

## Owner pass 16: open questions

- [ ] A rogue foot soldier that strikes two tiles away: is one glitch skill enough, or should the court
      also glitch (a short blink through a wall) for a real cyberspace feel?
- [ ] Pawn waves: the owner wants groups of pieces that move as one unit and pick their own move at scale,
      with turns playing fast but in order. Not built; it needs a design note before code.
- [ ] With channels two to four tiles wide, is the water readable as sea on a phone, or does it need
      rafts or portals on the widest channels?
- [ ] A fresh stage 6 and stage 9 are lost by the simple AI in seven of eight runs with no relics. They
      arrive with twenty-four relics in a real run, but is that too spiky?

## Owner pass 17: a demo behind the title, and the rook mark (done 2026-12-10)

- [x] The title card sits over a live board from stage 2 on, played by the AI on both sides
- [x] `?demo=1` plays the demo alone, with no screens, HUD or minimap, for a share link or an iframe
- [x] The demo never saves, scores or touches the run, and every way off the title stops it
- [x] The top two thirds of the black rook sits left of the wordmark, which is left-aligned to it
- [x] That crop is the app icon; the white rook's top third is the 32 px favicon
- [x] `python3 tools/pixelart.py icons` builds all of them, and the credits audit passes again

## Owner pass 17: open questions

- [ ] Should the demo keep the menu loop, or start the stage's own track once a board is rolling?
- [ ] Does the demo read from the title on a phone, where the card covers most of the board?

## Owner pass 18: wide-screen HUD and the guard's reach (done 2026-12-10)

- [x] On a wide screen the minimap, the steps, the tools and the turn buttons stay by the board
- [x] The field's own margins drive the HUD, so it follows at any window width
- [x] A braced piece answers an enemy that strikes a neighbour from inside its eight squares
- [x] Every braced piece in reach answers that same blow, each once, and `simcheck` proves it

## Owner pass 18: open questions

- [ ] Should the minimap sit on the field's bottom edge rather than hang below it?

## Owner pass 19: knights jump their own pieces (done 2026-12-10)

- [x] A knight may cross a friendly piece on its L road, and never lands on it
- [x] The sprite hops the road, so the jump is visible
- [x] `simcheck` proves both the jump and the blocked landing

## Owner pass 20: knockback across the blow, and the push on screen (done 2026-12-10)

- [x] A sweep pushes the piece across its road, never further down it
- [x] A charge that ends beside a piece still pushes it straight away
- [x] The move preview boxes the push road and tags it PUSH, and a killing blow shows none
- [x] `simcheck` covers the sideways shove, the previewed road and the updated crossed-piece case

## Owner pass 21: the sea is water, not clouds (done 2026-12-10)

- [x] Found a free water pack on itch.io (Water+ by SciGho, CC BY 4.0, 16x16, no AI)
- [x] One seamless open-water cell replaces the Ninja pack's cloud-like water everywhere
- [x] The sea scrolls a pixel at a time, so it moves without a seam
- [x] Credited in CREDITS.md, the manifest and the in-game credits screen

## Owner pass 22: every land sprite checked against what it draws (done 2026-12-10)

- [x] Grid and contact sheets of every floor cell and prop in use, read at 4-6x
- [x] The cyan/orange pool cells that read as sky and clouds are gone from every floor set
- [x] Plain soil, granite and marble lists replace them; no carved ring or grass edge tiles
- [x] Rock, bush and pillar crops now show a stone, a shrub and a tall rock
- [x] Ship deck is two clean board cells, so no grass splodge or field mark shows
- [x] `AGENTS.md` names the rule and the check, so the next pass does not repeat the mistake

## Owner pass 23: breakable cover, weather, a boss, demo boards (done 2026-12-10)

- [x] Walls, crates and powder crates that block and take blows, with a fireball on the last one
- [x] Cannons and a catapult that fire once a round and can be broken
- [x] Rain that slips a walk and pushes one square further
- [x] Meteor shower with a marked sky and an escape rune to reach
- [x] A boss rook: twice the actions, three times the size, and a stomp
- [x] Five demo boards behind `?level=`, one rule each, 10x9 so it fits one screen
- [x] `simcheck` covers every new rule; credits and the cache are up to date

## Owner pass 9: cut the cover, rebuild the sky (done 2026-12-10)

- [x] Remove the breakable cover and the field guns after the playtest
- [x] Meteors that really fall, explode, and run on a clock of their own
- [x] A longer meteor demo (14 rows, crossing is the game)
- [x] The boss demo no longer wins before it starts
- [x] Court monsters: a wisp and a slime, never in the player's army
- [x] Boats and sails on a ship board, from the pack's own vehicle art
- [ ] A ship on the left of the map that fires on real time (owner's next idea; not built)
- [ ] Owner's call: two rocks every 4.2 s, 3 damage on the square and 1 beside it
- [ ] Owner's call: should a wisp scorch all eight neighbours, or only the one it hits?
- [ ] Owner's call: does the fleet demo need the boat larger, or a second boat type?

## Owner pass 10: a real meteor, a stomping boss, one whole ship (done 2026-12-10)

- [x] The shower is slow now: one rock every 11 s, from 5 s in, not a volley every 4.2 s
- [x] A real meteor sprite (Lluc Entertainment, CC BY 4.0) instead of a crop of a grey rock
- [x] No ring, mark or dark square on the ground: the rock falls almost straight down and lands
- [x] The boss rook leaps up to two squares and lands, and the landing hurts the eight squares around it
- [x] A boss never strikes a piece with a plain blow, and a boss cannot be shoved (giant pieces hold)
- [x] A boss keeps the health its stage gives it (30), not the court's piece health cap
- [x] The fleet is one whole ship from bluecarrot16's [LPC] Ship, drawn from the artist's own Tiled map
- [x] A piece shoved over the rail drowns at once, with a splash
- [x] Wisp and slime removed; the courts field an idol on a plinth and a wooden chess horse
- [x] `?level=` boards are framed whole and draw no minimap
- [x] `simcheck` covers the stomp, the giant's immunity, the drowning, the idol and the toy horse
- [ ] Owner's call: is one rock every 11 s the right pace, or still too busy?
- [ ] Owner's call: does a drowned piece need a few frames of sinking, or is the splash enough?
- [ ] Owner's call: the idol and the toy horse are the only two court pieces; add a third?
- [ ] A ship on the left of the map that fires on real time (still not built)

## Owner pass 11: a small blast, a gate, a fleet of two (done 2026-12-10)

- [x] A smaller explosion where the meteor lands, so it is never cut off at the rim
- [x] The sky picks a new square for every volley, not the same one while the player thinks
- [x] The rune is a roofed fortress gate, and every piece that reaches it scores
- [x] A boss's blow lands when its leap lands, not before
- [x] A boss keeps its size when it dies
- [x] The fleet is two hulls, moored deck to deck, with a gangplank, built by `tools/fleet.py`
- [x] Every fleet piece starts on the deck, and only a blow puts one over the side
- [x] A sprite splash for a piece that goes over the side
- [x] The wooden horse replaced by a carved sphinx from the same statue library
- [x] Rain slides two walks in five on the heading, puddles always, and the rain stops at the board
- [x] Puddles that always carry a piece on
- [x] `simcheck` covers the gate, the score, the volley aim, the drowning and the sphinx
- [ ] Owner's call: 150 points for the door and 40 for the crossing — right, or worth more?
- [ ] A ship that fires on real time (still not built)
- [ ] More hull classes for later fleet boards (the map has a third ship)

## Owner pass 12: a whole gate, a long road and a bridge (done 2026-12-10)

- [x] The fortress is one whole gatehouse: the pack's roof over its own arch, mirrored, with a hall behind the door
- [x] The meteor board is 10x22, a long road from the army up to the gate
- [x] The door is a goal, not ground: a piece beside it steps in, whatever its own kind walks
- [x] The fleet's hulls no longer touch: open sea between them, and a CC0 rope-bound gangplank over it
- [x] The gangplank is the only road between the decks, three cells deep
- [x] Puddles are sprites now: three pool shapes with a damp edge and a bright lip, no ring
- [x] Two more court statues in the sphinx style: a totem pole and a stone head
- [x] `simcheck` covers the doorway jump, the plank and the two new statues
- [ ] Owner's call: is the meteor road long enough at 22 rows, or one screen more?
- [ ] Owner's call: the stone head throws a piece three squares — too far?
- [ ] Owner's call: should the king also step into the door from beside it, or keep walking in?

## Owner pass 13: one action, more reach (done 2026-12-10)

- [x] The separate per-piece action budget is gone: a queen, a rook, a pawn and a king all spend the
      turn's actions, one action a move or a blow
- [x] Power moved into reach: rook 6 tiles, bishop 5, queen the whole line of 9, and every one of them
      still damages every enemy it passes
- [x] A king walks two tiles for one action, still two tiles a turn at most
- [x] The field gives three actions a turn and the last two boards give four, so a turn does as much
      as it used to do across the hidden lord actions
- [x] The HUD names the picked piece and its reach (`ROOK · REACH 6 · HITS ALL`), and the pips are the
      whole budget
- [x] `chooseAction` closes the distance harder, because a cautious side that saw six-tile rook lines
      could shuffle for ever
- [x] A blow that takes both kings is a loss, not a board that plays on for ever
- [x] `simcheck` covers the one-action move, the reach of each line piece and the field tempo, and
      every stage still resolves under AI vs AI
- [ ] Owner's call: three actions a turn (four on the last two boards) — right pace, or one more?
- [ ] Owner's call: a queen reaching the whole line is strong; is 9 too far, or is she meant to be that?

## Owner pass 14: floors and sprites (done 2026-12-10)

- [x] The worn track turns by a measured mask table (`ROAD_CELLS`): grass on the side that has grass,
      dirt on the side that has dirt. The old block put green blobs in the middle of the road
- [x] `SOIL` is plain earth only, measured green by green
- [x] A grass list holds one family of green, so no board shows a checkerboard of two greens
- [x] The fleet's walkable rows are measured from `deck.png` (`python3 tools/fleet.py --mask`): pieces
      stand on the deck boards, not on the hull's near face, and the plank is the only crossing
- [x] The fleet demo opens with the army on the flagship deck and the court on the tender
- [x] The puddle is rebuilt from the sea's own blues: sky at the far edge, a wet rim and a soft damp
      ring, so it reads as water and not as a navy pebble
- [x] The bush is the flat round shrub, not the tuft with a hard outline
- [x] The meteor road reaches the gate: the track runs up column 5 into the door at (5, 2)
- [ ] Owner's call: the road is pink-brown field earth — keep it, or make a track sprite of our own?

## Owner pass 15: ships alongside, scrolling maps, a whole gate (done 2026-12-10)

- [x] The two hulls lie side by side — one alongside the other, both pointing the same way — and never
      bow to stern. `tools/deck-board.py` lays them out and prints the rows
- [x] The rope bridge is gone: the gangplank is our own plain plank from the deck's timber, three cells
      wide and as long as the water between the decks. The Wood Bridge pack is removed
- [x] A hull that runs to the frame edge reads as a ship sailing out of the picture
- [x] Puddles are drawn inside their sprite, so no edge is cut, and the damp ring is grey-blue: no
      green lines in the water
- [x] A long map keeps a readable cell and scrolls (drag, pinch, or the camera following the army)
      instead of shrinking to fit the screen
- [x] The strip above the turn buttons is deeper on a phone, so no piece hides under END TURN
- [x] The fortress gate is a complete building: brick courses, coping, merlons, an arched doorway with
      a keystone, a plinth and its shadow
- [ ] Owner's call: the gate could be a bigger building (three storeys, towers) if the run should end
      at a castle rather than a gatehouse
- [ ] Owner's call: scrolling on a desktop is drag-only — should the arrow keys and a wheel pan too?

## Owner feedback round 16 (done 2026-12-10, pass 49)

- [x] Spread the fleet arrangement: three hulls alongside, a gangplank over each gap, court on two of
      the three ships, king behind the far line
- [x] Bridges over water in every sea stage (`b`): the same plank boards, two cells wide, at a channel
- [x] The deck mask means deck: a cell is walkable only when the whole cell is flat deck timber, and no
      gap is filled, so no piece starts on the rail or in the sea
- [x] Puddles carry no blue line: rim and ripples are steps of the pool's own blue
- [x] The fortress gate is a whole castle: two towers, battlements, a pitched roof, an arched door, a
      plinth, drawn three cells tall with three rows kept free above it
- [x] `simcheck` checks every board (stage and demo) for a piece off walkable ground, walkable water,
      short rows, and a piece that cannot reach the rest of the board
- [x] AGENTS: a map review step before a board is called done
- [ ] Owner's call: should the campaign's three sea boards become deck boards (ships) rather than
      island floors on the same 10x20 frame?
- [ ] Owner's call: the castle is 3.2 cells wide; a whole walled fortress would be a bigger change
- [ ] Owner's call: scrolling on a desktop is drag-only — should the arrow keys and a wheel pan too?
- [x] `?level=salt` shows a sea campaign board with its plank bridge in view, so the bridge can be
      seen without a playthrough

## Pass 49 (2026-12-10)

- [x] Pale beach: `beach.png` regenerated from the coast pack with its grain kept
- [x] Grass lip (`verge.png`) so grass and sand meet in a broken line
- [x] Shelf and foam drawn on the water (`shallow.png`, `foam.png`), two cells deep, half alpha
- [x] No coast on a hull, and no coast wrapped around a plank bridge
- [x] Palm prop (`P`) on every salt island, low cover like a bush; sea grass in the shelf
- [x] `SIM OK`, typecheck, credits pass; screenshots of stages 5-11 refreshed
- [ ] Owner's call: more organic island shapes (bays and headlands) on the four salt boards

## Pass 50 (2026-12-10)

- [x] Rocky coast for stages 9-11: Brown Rock ground, cliff rim (`tools/cliff.py`), foam at the wall
- [x] Crag boulder prop (`C`) on the rocky boards
- [x] Palms moved to different banks on stages 5-8, so the salt boards are less alike
- [x] `SIM OK`, typecheck, build, credits; screenshots of all seven stages refreshed
