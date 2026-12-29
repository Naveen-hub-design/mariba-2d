# Marimba Archimedes — Architecture & Mechanics Specification

> **Status:** Phase 2 — Clean-room specification derived strictly from the project brief (repository initialized empty at commit `0bafad2`).
> **Stack:** HTML5, CSS3, Vanilla JavaScript (ES Modules), HTML5 Canvas 2D API, procedural Web Audio API (no frameworks, no bundlers, no external runtime dependencies).

---

## 1. Game Identity & Visual Theme

- **Title:** Marimba Archimedes
- **Genre:** Fantasy / Mechanical-Rhythm Puzzle
- **Difficulty:** Hard
- **Core Mechanic:** Mallet-pitch Archimedes (rotate-driven screw-pumps coupled to marimba pitch)
- **Environment:** Magical percussion amphitheaters — carved warm sandstone arches, deep indigo/amber vaulted backdrops, rosewood marimba resonator bars, burnished bronze/brass screw-pumps, glowing sapphire/turquoise water parcels, golden harmonic charge halos, crimson-amber off-beat dampener mallets.
- **Objective:** Lift water parcels from lower reservoirs into upper cisterns across two-node and multi-node networks while obeying charged-node rail collision rules and avoiding off-beat acoustic dampeners.
- **Playable Levels:** **EXACTLY FIVE (5)**.

---

## 2. File & Module Structure

```text
mariba 2d/
├── index.html                 # Canvas container + semantic UI overlays (Menu, Level Select, HUD, Pause, Victory, Failure)
├── css/
│   └── style.css              # Amphitheater palette, typography, layout, buttons, modals, responsive scaling
├── js/
│   ├── config.js              # Global constants, color palette, physics tuning, pitch scale, timing constants
│   ├── engine.js              # Fixed-timestep loop, DPR canvas scaling, central state machine
│   ├── audio.js               # Procedural Web Audio marimba pitches, chimes, dampener thuds, collision buzz
│   ├── input.js               # Unified keyboard & mouse input manager with blur/focus safety
│   ├── renderer.js            # Layered Canvas 2D amphitheater, screw-pumps, rails, nodes, water, dampeners, particles
│   ├── levels.js              # Declarative definitions for EXACTLY 5 playable levels
│   ├── game.js                # Game controller: orchestrates physics step order, HUD sync, unlocks, instant restart
│   └── entities/
│       ├── screwPump.js       # Rotation physics, mallet-pitch impulse, helix animation state
│       ├── network.js         # Two-node & multi-node graph, charge state toggling, rail collision checks
│       ├── waterParcel.js     # Parcel spawning, lifting along screws, transfers, cistern fill tracking
│       └── dampener.js        # Off-beat acoustic dampener beat clock, telegraph/active/recovery windows
├── docs/
│   └── ARCHITECTURE.md        # This specification
└── README.md                  # Game overview, controls, tech stack, 5-level structure, run instructions
```

> **Note:** No build step required. Because ES modules are used, serve locally via any static HTTP server (e.g. VS Code Live Server, `python -m http.server`, or `npx serve`).

---

## 3. Core Game Loop & State Machine

### Fixed-Timestep Loop (`js/engine.js`)
- Virtual logical resolution: **1280 × 720** (scaled smoothly to viewport with `devicePixelRatio` clamping `1..2`, letterboxing preserved for exact hit-testing and visual proportions).
- `requestAnimationFrame` drives rendering; physics runs in fixed `FIXED_DT = 1 / 60` seconds with frame delta clamped to `MAX_DT = 0.05` seconds to prevent tunneling after tab switches.

### Game States
| State | Description | Allowed Transitions |
|---|---|---|
| `menu` | Title screen over animated amphitheater backdrop | `levelSelect`, `playing` (Level 1 / continue) |
| `levelSelect` | Selector showing **exactly 5 levels** with lock/unlock & best score | `menu`, `playing` |
| `playing` | Active simulation and HUD | `paused`, `victory`, `failed`, `playing` (instant restart) |
| `paused` | Simulation frozen, overlay shown | `playing`, `levelSelect`, `menu` |
| `victory` | Target parcels delivered to upper cistern(s) | `playing` (next level / replay), `levelSelect`, `menu` |
| `failed` | Integrity/lives depleted or critical rail/dampener failure | `playing` (instant restart), `levelSelect`, `menu` |

---

## 4. Core Mechanics & Physics

### 4.1 Mallet-Pitch Archimedes Screw-Pump (`screwPump.js`)
- Each pump connects a **lower node** to an **upper node** at an inclined angle.
- **Rotation input** (keyboard hold/tap or mouse drag/wheel on the selected pump) imparts angular velocity `angularVelocity`.
- **Pitch coupling:** Each pump is tuned to a marimba pitch (e.g., C4, D4, E4, G4, A4, C5). Positive rotation toward lift direction triggers harmonic mallet strikes proportional to angular speed.
- **Angular physics:**
  - `angularVelocity += torque * dt`
  - `angularVelocity *= Math.pow(ANGULAR_DAMPING, dt * 60)` (smooth mechanical decay)
  - Clamped to `[-MAX_OMEGA, +MAX_OMEGA]`
  - `phase += angularVelocity * dt` (drives both helix vane rendering and water parcel lift speed)
- Only **forward (lifting) rotation** above `MIN_LIFT_OMEGA` lifts parcels upward; stopping or reversing lets parcels slip back gently due to gravity.

### 4.2 Two-Node & Multi-Node Networks (`network.js`)
- **Node types:**
  - `source` — lower reservoir that spawns water parcels up to stage capacity/cadence.
  - `relay` — intermediate basin connecting two or more pumps/rails in multi-node stages.
  - `cistern` — upper target basin; delivering the required count completes the level.
- **Node charge state:** `neutral` | `charged` (`positive`/`active`).
  - Nodes may carry a harmonic charge that determines whether connected **charged rails** allow or block passage.
  - Players can select nodes (`Tab` / `1–5` / Mouse click) and toggle/harmonize a charged node (`Space` / `E` / Right-click or node button) where allowed by level rules.

### 4.3 Water Parcel Movement (`waterParcel.js`)
- Parcels follow the active screw-pump spline from `lowerNode` → `upperNode`.
- `progress` advances from `0.0` to `1.0` proportional to `pump.liftRate` when the pump rotates forward.
- If a parcel reaches `1.0`:
  - At a `cistern`: increments `deliveredCount`, triggers chime + splash particles, checks victory condition.
  - At a `relay`: validates outgoing rail charge & dampener window before transferring onto the next pump/rail.
- If a parcel slips below `0.0`: returns to the lower basin without crashing or leaking objects.

### 4.4 Charged-Node Rail Collision Rules (`network.js`)
- Charged rails connect nodes in Levels 2–5.
- **Rule:** When a water parcel enters or crosses a **charged rail**, the rail's required charge state must match its linked node's charge state.
- **On mismatch (rail collision):**
  - Triggers a harmonic spark/recoil feedback, plays collision buzz audio, **loses 1 integrity point** (stage starts with defined integrity, e.g., 3 hearts/resonsance rings), and destroys/returns the offending parcel to its previous basin.
  - When `integrity === 0` → transitions cleanly to `failed`.

### 4.5 Off-Beat Acoustic Dampeners (`dampener.js`)
- Synchronized to the level's **BPM beat clock** (`beatDuration = 60 / bpm`).
- Dampeners operate specifically on the **off-beat** (phase centered at `0.5` of each beat cycle, or defined sub-interval).
- **Three visual/gameplay phases:**
  1. `idle` — raised above the rail/node, safe to pass.
  2. `telegraph` — glowing amber warning ring descending before the strike.
  3. `active` — lowered strike window; any parcel passing through or pump forced inside the active zone is dampened (halted + bounced back, costing 1 integrity point on direct strike).
- **Level 1 has zero active dampeners.**

---

## 5. Deterministic Physics Step Order (`js/game.js`)

Executed strictly in this order every fixed tick (`FIXED_DT`):
1. Read buffered input actions (selection, charge toggle, torque impulse, pause/restart).
2. Advance global **beat clock** and update all **acoustic dampeners**.
3. Update all **screw-pump** angular velocities, phases, and mallet strike triggers.
4. Spawn pending **water parcels** from `source` node(s) per level cadence.
5. Advance **water parcels** along pumps/rails; apply gravity backflow when rotation drops.
6. Resolve **charged-node rail collision** checks on relay/rail transitions.
7. Resolve **acoustic dampener** active-window collisions.
8. Process **cistern deliveries** and evaluate `victory` / `failed` state transitions.
9. Update visual particles, floating feedback rings, and screen shake decay.

---

## 6. Controls Map (Keyboard & Mouse)

| Action | Keyboard | Mouse |
|---|---|---|
| Rotate selected pump forward (lift) | `D`, `ArrowRight`, `W`, `ArrowUp` | Hold Left-click / drag up on pump, or scroll up |
| Rotate selected pump reverse | `A`, `ArrowLeft`, `S`, `ArrowDown` | Drag down on pump, or scroll down |
| Select pump / node | `Tab` / `Shift+Tab`, or number keys `1`–`5` | Left-click directly on pump or node |
| Toggle / harmonize charged node | `Space` or `E` | Click charge ring on node (or Right-click node) |
| Pause / Resume | `P` or `Esc` | Pause HUD button |
| Instant Restart | `R` | Restart HUD button |
| Mute / Unmute Audio | `M` | Audio HUD toggle |

---

## 7. Exactly Five Playable Levels Blueprint

No new mechanics are introduced after Level 2. Difficulty scales strictly through topology, BPM/dampener rhythm, rail charge constraints, target count, and integrity margin.

| Level | Name | Network Topology | Charged Rails | Active Dampeners | BPM | Target Parcels | Integrity |
|---|---|---|---|---|---|---|---|
| **1** | First Resonance | 2-node (1 source → 1 cistern, 1 screw-pump) | None | **None (disabled)** | 84 | 6 | 3 |
| **2** | Brass Counterpoint | 4-node (1 source → 2 relays → 1 cistern, 3 pumps) | Yes (1 charged rail) | Yes (1 off-beat dampener) | 96 | 8 | 3 |
| **3** | Twin Arches | 5-node (1 source → split relays → 1 cistern, 4 pumps) | Yes (2 charged rails) | Yes (2 staggered off-beat dampeners) | 108 | 10 | 3 |
| **4** | Harmonic Vault | 6-node (2-tier relay chain → 1 cistern, 5 pumps) | Yes (3 charged rails) | Yes (3 off-beat dampeners) | 120 | 12 | 3 |
| **5** | Grand Amphitheater | 7-node (dual-path master network → 2 cisterns, 6 pumps) | Yes (4 charged rails) | Yes (4 interlocking off-beat dampeners) | 132 | 14 | 2 |

---

## 8. Persistence, Safety & Stability Guarantees

- **Level Unlocking:** Stored safely in `localStorage` under key `marimba_archimedes_save_v1` (with `try/catch` fallback to in-memory state if storage is blocked). Level 1 is always unlocked.
- **Instant Restart:** Rebuilds transient entities (parcels, pumps, dampener timers, particles, integrity, counters) cleanly from level config with zero stale state.
- **Input Safety:** Clears held keys and drag state automatically on `window.blur` and state transitions.
- **Audio Safety:** Web Audio `AudioContext` created lazily on first user interaction; handles autoplay restrictions silently without throwing.
- **Zero Memory Leaks:** Single `requestAnimationFrame` loop; event listeners attached once on initialization; particle arrays bounded.
