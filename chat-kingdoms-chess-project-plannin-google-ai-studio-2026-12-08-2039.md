# Kingdoms Chess Project Plannin | Google AI Studio

> Exported from https://aistudio.google.com/prompts/1ZJprevllo9im6YMsF8k4hJlfbv9tPzzS on 2026-12-08 20:39 · AI Studio

# Kingdoms Chess Project Planning

28,616  tokens

Model 4:04 PM

Model 4:19 PM

Model 4:25 PM

Model 4:27 PM

Inspecting DEFLECT makes the tech decision effortless[[1](https://www.google.com/url?sa=E&q=https%3A%2F%2Fgithub.com%2FSpuds0588%2FDEFLECT)]. Your stack there—**strict TypeScript, Vite, single Canvas 2D renderer, DOM overlays for menus/HUD, Web Audio synthesis, zero external game engine, and a strict firewall between headless simulation (World) and rendering**—is practically tailor-made for **Kingdoms Chess**[[1](https://www.google.com/url?sa=E&q=https%3A%2F%2Fgithub.com%2FSpuds0588%2FDEFLECT)].

The only real adjustments from DEFLECT[[1](https://www.google.com/url?sa=E&q=https%3A%2F%2Fgithub.com%2FSpuds0588%2FDEFLECT)]:

Below is the **PRD & Implementation Guide** locked to everything we agreed on.

---

# PRD: Kingdoms Chess (v1 — Single-Player Roguelike Campaign)

## 1. Product Vision & Scope Guardrails (YAGNI)

A turn-based tactics roguelike that begins as familiar chess and escalates stage by stage into a terrain-warping, rule-breaking army skirmish.

---

## 2. Core Gameplay Loop

---

## 3. Core Mechanics & Edge-Case Rules

### A. Movement & Pathing ("No Teleporting")

### B. Combat, HP & King Rules

### C. Activations, Turn Pressure & Mid-Game Shifts

### D. "Snap & Preview" UX + Telegraphed AI

---

## 4. Technical Architecture (Aligned with DEFLECT)

```
src/
├── sim/                  # STRICTLY HEADLESS (zero DOM/Canvas imports — PeerJS-ready)
│   ├── types.ts          # GameState, Tile, Unit, Prop, Hazard, ActionIntent, EventHook
│   ├── grid.ts           # Sparse/rectangular board helpers, path-checked L-move & raycasts
│   ├── modifiers.ts      # Balatro-style Hook Pipeline (onQueryMoves, onStepTile, onHit, onTurnEnd)
│   ├── world.ts          # Authoritative state machine: applyAction(intent) -> ActionResultLog
│   ├── ai.ts             # Heuristic move scorer reading public World state
│   └── data/             # Declarative JSON/TS defs: pieces, powerups, relics, stages
├── render/               # READ-ONLY VIEW (Canvas 2D + Interpolation)
│   ├── canvas.ts         # Virtual coordinate scaling (DPR capped at 2), camera/centering
│   ├── boardRenderer.ts  # Terrain, cutouts, bridges, hazards, move breadcrumbs, ghost previews
│   ├── unitRenderer.ts   # Sprite sheet / procedural fallback, HP pips, hit-flash & bump tweens
│   └── sprites.ts        # Async sprite loader + fallback vector shapes
├── ui/                   # DOM OVERLAYS (Shop, HUD, Tooltip Inspector, Stage Clear)
├── audio/                # Web Audio procedural SFX (move clack, heavy bump, shatter, coin)
└── main.ts               # RAF loop, input controller (click + Tab-snap), state persistence
```

### Key Architectural Patterns

---

## 5. Phased Implementation Plan (Vertical Slices)

---

### Two Quick Confirmations Before We Scaffold Milestone 1

- [GitHub - Spuds0588/DEFLECT: DEFLECT is an ultra-responsive, top-down geometric duelist game built for the web. It merges the accelerating volley tension of Lethal League with twitch-reflex arena combat. · GitHub](https://www.google.com/url?sa=E&q=https%3A%2F%2Fgithub.com%2FSpuds0588%2FDEFLECT)

Model 4:31 PM

Got it—large, non-rectangular boards with pan/zoom camera (and optional Fog of War as a mechanic rather than default) fits our sparse grid model naturally.

One quick design watch-out before the docs: **on big boards, 1-step Pawns feel terrible if they have to cross 15 empty tiles.** As we design larger boards, keep contested zones tight, place forward barracks/bridges, or give Pawns road-speed / multi-tile march bonuses so slow units don't become dead weight.

Here are your three planning documents: the **Implementation Guide**, the **Dev Task List**, and a ready-to-use **AGENTS.md**.

---

# 1. Implementation Guide (IMPLEMENTATION_GUIDE.md)

## 1.1 Tech Stack & Project Layout

Aligned with DEFLECT [1.1]—zero external game engine, strict TypeScript (ES2020), Vite static bundle, single &lt;canvas> 2D renderer (DPR capped at 2), DOM overlays for HUD/Shop/Tooltips, and Web Audio synthesis for SFX [1.1]:

```
kingdoms-chess/
├── index.html
├── package.json              # vite, typescript (zero runtime libs in Phase 1; peerjs in Phase 2)
├── tsconfig.json             # strict: true, target: ES2020, noUnusedLocals
├── public/
│   ├── sprites/              # Free grid-based PNG sprite sheets (loaded with procedural fallback)
│   └── manifest.json         # PWA support (Milestone 4)
└── src/
    ├── sim/                  # STRICTLY HEADLESS (0 DOM/Canvas imports)
    │   ├── types.ts          # Coord, Cell, Unit, Prop, Hazard, MoveOption, ActionIntent, SimEvent
    │   ├── grid.ts           # Sparse Map<"x,y", Cell>, neighbors, raycasts, path-checked L-moves
    │   ├── modifiers.ts      # Hook pipeline (onQueryMoves, onStepTile, onHit, onTurnEnd)
    │   ├── world.ts          # Authoritative turn state machine & ActionIntent executor
    │   ├── ai.ts             # Bounded heuristic move scorer + threat telegraphing
    │   ├── fog.ts            # Optional visibility/fog-of-war mask calculator
    │   └── data/             # Pieces, PowerUps, Relics, Stages
    ├── render/               # READ-ONLY VIEWPORT & TWEENS
    │   ├── camera.ts         # Pan/Zoom Camera2D, screen<->world math, bounds clamp, snap-to-coord
    │   ├── renderer.ts       # Main Canvas 2D pass (grid, fog, highlights, breadcrumbs, sprites)
    │   ├── animQueue.ts      # Translates SimEvent[] into sequential/parallel visual tweens
    │   └── sprites.ts        # Image loader + clean vector/glyph fallback per unit type
    ├── ui/                   # DOM OVERLAYS (Shop modal, HUD bar, Hover Inspector, Check banner)
    ├── audio/                # Web Audio procedural SFX (click, slide, heavy bump, shatter, coin)
    └── main.ts               # Boot, RAF loop, mouse/touch/keyboard input, localStorage run save
```

---

## 1.2 Sparse Grid & Coordinate System

Do **not** store boards as 2D arrays grid[y][x]. Store playable tiles in a Map&lt;string, Cell> keyed by "${x},${y}" (coordKey(x, y)):

---

## 1.3 Camera2D (Pan, Zoom & Snap Navigation)

Large weird boards require effortless navigation without losing cursor precision:

---

## 1.4 Movement, Pathing & Collision Resolution Algorithm

Every legal move generated by queryMoves(world, unit) must precompute its **exact deterministic path** so UI previews, hazard checks, and slide-backs always match 100%:

```
interface MoveOption {
  target: Coord;
  path: Coord[];          // Ordered tiles stepped onto AFTER origin, ending at target
  bumpSquare: Coord;      // Where attacker rests if target survives (defaults to second-to-last tile or origin)
  hazardsOnPath: Coord[]; // Pre-flagged for UI warning icons
  targetKind: 'empty' | 'enemy' | 'prop';
}
```

### Path-Checked Knight L-Move

For each of the 8 Knight offsets (dx, dy) where {|dx|, |dy|} = {1, 2}:

### Executing MOVE (World.applyAction)

When applyAction({ type: 'MOVE', unitId, path }) runs:

---

## 1.5 Modifier Hook Pipeline (Balatro Engine)

Keep rules extensible without giant switch statements:

---

## 1.6 Animation Event Queue & Sound

World.applyAction() executes **instantly** and returns { events: SimEvent[], stateChanged: boolean }.

---

## 1.7 Heuristic AI (Fast on Large Boards)

Full Minimax explodes on 20×20 boards with multi-activations and hazards:

---

## 1.8 Structured Console Logging Standard

All modules emit concise, grep-friendly logs so bugs can be diagnosed directly from browser console pastes:

---

## 1.9 Phase 2 PeerJS Seam (Why This Scales Cleanly)

Because World has zero DOM dependencies and only mutates via applyAction(ActionIntent) [1.1]:

---

# 2. Dev Task List

## Milestone 1: Headless Core + Playable Greybox Skirmish

## Milestone 2: Tactics, Weird Boards, Hazards & "Snap & Preview" UX

## Milestone 3: Balatro Modifiers, Shop Loop & Army Escalation

## Milestone 4: Sprites, Polish & PWA

---

# 3. AGENTS.md

```
# AGENTS.md — Kingdoms Chess

## Project Identity
**Kingdoms Chess** is an engineless, browser-based turn-based tactics roguelike (Chess + Advance Wars + Balatro) built in strict TypeScript + Vite + Canvas 2D + DOM UI overlays + Web Audio synthesis (following the architectural patterns of `DEFLECT`).

## Non-Negotiable Architecture Rules
1. **Headless Simulation (`src/sim/`) vs. View (`src/render/`, `src/ui/`):**
   - `src/sim/` MUST NOT import anything from `DOM`, `window`, `document`, `canvas`, or `src/render/`.
   - `Renderer` and `UI` MUST NEVER mutate `World` state directly; all state changes go through `World.applyAction(intent)`.
   - Keep `World` state and `ActionIntent` payloads JSON-serializable for Phase 2 PeerJS sync.
2. **No Game Engines / Minimal Dependencies:**
   - Do NOT install Phaser, PixiJS, Three.js, or UI frameworks (React/Tailwind). Use vanilla TypeScript, Canvas 2D (DPR capped at 2), and lean DOM/CSS overlays.
3. **YAGNI & Simplicity:**
   - Prefer clean, direct, single-line solutions over premature abstractions.
   - Do not build Phase 2 PeerJS multiplayer code during Phase 1 unless explicitly instructed.
4. **Core Gameplay Invariants (Do Not Break):**
   - **No Teleporting by Default:** Pieces walk continuous tile paths; Knights use path-checked 3-step L-moves unless explicitly granted a jump/wing modifier.
   - **Hazard-on-Pass:** Intermediate path tiles trigger hazards in order; interrupting hazards halt movement on that tile.
   - **Non-Lethal Slide-Back:** Non-lethal attacks bounce the attacker to `moveOption.bumpSquare` (the prior empty tile) without re-triggering passed hazards.
   - **Checkmate is Warning-Only:** Never forbid moves due to check; victory requires reducing the enemy King to `0 HP`.

## Coding & Delivery Standards
- **Always output complete files** when generating or editing code so files can be dropped directly in place for testing.
- **TypeScript Strictness:** Maintain `strict: true` with zero `any` escape hatches unless explicitly justified at external boundaries.
- **Structured Console Logging:** Include concise, grep-friendly logs on key lifecycle transitions and error boundaries:
  - `[KC:SIM]` action execution, turn advance, win/loss
  - `[KC:PATH]` move validation edge cases
  - `[KC:AI]` chosen moves & scores
  - `[KC:SHOP]` purchases & modifier attachments
  - `[KC:RENDER]` sprite fallbacks, camera resets, canvas DPR updates
  - `[KC:INVARIANT]` impossible states (always log offending payload)

## Verification Checklist Before Finishing Any Task
- Does `npx tsc --noEmit` pass with zero errors?
- Does `npm run build` succeed cleanly?
- Are all `src/sim/` files free of browser/DOM globals?
- Do console logs clearly trace the newly added behavior for manual browser testing?
```

---

Take a look over those three docs. If you want any tweaks to the stage rules, Knight pathing edge cases, or logging tags, call them out now—otherwise tell me when you're ready and I’ll output the full **Milestone 1 scaffold files** so you can spin up npm run dev immediately.

Google AI models  may make mistakes, so double-check outputs.

Use Arrow Up and Arrow Down to select a turn, Enter to jump to it, and Escape to return to the chat.

Drop files here

## Run settings

### Thinking level

High

Tools

Structured outputs

Code execution

Function calling

Grounding with Google Search

### URL context

Advanced settings
