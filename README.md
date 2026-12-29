# Marimba Archimedes

A hard-difficulty fantasy 2D puzzle game set in magical percussion amphitheaters. Spin mallet-pitch brass Archimedes screw-pumps to lift glowing water parcels into upper stone cisterns while obeying charged-node rail collision rules and timing around off-beat acoustic dampeners.

---

## Technology Stack

- **HTML5** & **CSS3** (responsive `16:9` amphitheater stage & UI overlays)
- **Vanilla JavaScript (ES Modules)** — zero frameworks, zero bundlers
- **HTML5 Canvas 2D API** — cached amphitheater rendering, helix screw-pumps, particles, dampeners
- **Procedural Web Audio API** — synthesized marimba mallet pitches (`C4`–`C5`), delivery chimes, rail buzz, and dampener thuds

---

## Controls

| Action | Keyboard | Mouse |
|---|---|---|
| Rotate selected screw-pump forward (lift) | `D`, `ArrowRight`, `W`, `ArrowUp` | Drag up on canvas / scroll up |
| Rotate selected screw-pump reverse | `A`, `ArrowLeft`, `S`, `ArrowDown` | Drag down on canvas / scroll down |
| Select screw-pump | `Tab` / `Shift+Tab`, or `1`–`5` | Left-click on pump |
| Toggle / harmonize charged node | `Space` or `E` | Click or right-click toggleable node |
| Pause / Resume | `P` or `Esc` | Pause button |
| Instant Restart | `R` | Restart button |
| Mute / Unmute Audio | `M` | Sound button |

---

## Five-Level Structure

| Level | Name | Topology | Charged Rails | Off-Beat Dampeners | BPM | Target | Integrity |
|---|---|---|---|---|---|---|---|
| **1** | First Resonance | 2-node (`Well` → `Cistern`, 1 pump) | 0 | 0 (disabled) | 84 | 6 | 3 |
| **2** | Brass Counterpoint | 4-node (2 pumps) | 1 | 1 | 96 | 8 | 3 |
| **3** | Twin Arches | 5-node split path (3 pumps) | 2 | 2 (staggered) | 108 | 10 | 3 |
| **4** | Harmonic Vault | 6-node relay chain (3 pumps) | 2 (opposing polarity) | 3 | 120 | 12 | 3 |
| **5** | Grand Amphitheater | 7-node dual-cistern (4 pumps) | 2 | 4 (interlocking) | 132 | 14 | 2 |

---

## How to Run Locally

Because the game uses native ES Modules (`type="module"`), serve the project folder from any static local HTTP server:

```bash
# Python 3
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

---

## Project Structure

```text
mariba 2d/
├── index.html                 # Canvas stage & UI overlays (Menu, Level Select, HUD, Modals)
├── css/style.css              # Amphitheater styling & layout
├── js/
│   ├── config.js              # Global constants & palette
│   ├── engine.js              # Fixed-timestep loop, DPR scaling, state machine
│   ├── audio.js               # Procedural Web Audio marimba synthesizer
│   ├── input.js               # Unified keyboard & mouse input manager
│   ├── renderer.js            # Cached Canvas 2D amphitheater & entity renderer
│   ├── ui.js                  # Screen manager & cached HUD updates
│   ├── levels.js              # Exactly 5 playable levels
│   ├── game.js                # Unified 9-step physics & progression controller
│   ├── main.js                # Entry point wiring
│   └── entities/
│       ├── screwPump.js       # Archimedes rotation & mallet-pitch strikes
│       ├── network.js         # Node graph & route validation
│       ├── waterParcel.js     # Parcel spawning, lifting & delivery
│       ├── railRules.js       # Charged-node rail collision enforcement
│       └── dampener.js        # Off-beat BPM acoustic dampener clock
└── docs/ARCHITECTURE.md       # Clean-room architecture & mechanics spec
```

Progress (`unlockedUpTo` and cleared levels) is saved safely in `localStorage` under `marimba_archimedes_save_v1`.
