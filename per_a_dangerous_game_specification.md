# Perła Dangerous — Game Design & Technical Specification

> **Target for AI Coding Agents (`grok-cli`, `agy`, etc.):**
> Build a 2D side-scrolling action-platformer inspired by *Rick Dangerous* (Amiga) using **Vanilla HTML5 Canvas + Modern JavaScript (ES Modules)** with zero build-step dependencies. The game must run immediately via a simple local HTTP server (e.g., `python3 -m http.server`) and include procedural/placeholder rendering fallbacks if external image assets are not yet present.

---

## 1. Project Overview
- **Title:** Perła Dangerous
- **Genre:** 2D Side-Scrolling Action-Platformer / Treasure Hunt
- **Core Loop:** Explore trap-filled rooms across 4 themed maps, manage limited ammo and bombs, climb walls, destroy cracked blocks to uncover secrets, survive enemies/traps, and collect the final treasure on each map.
- **Visual Style:** 16-bit retro / collage hybrid. The player sprite is loaded from a real cat photo (`assets/perla.png`), while the environment, enemies, and traps use generated pixel-art/canvas graphics.

---

## 2. Tech Stack & Architecture
- **Language:** HTML5, CSS3, JavaScript (ES6+ Modules)
- **Rendering:** HTML5 `<canvas>` 2D API (`imageSmoothingEnabled = false` for crisp pixel rendering)
- **Game Loop:** Fixed-timestep physics update (`60 Hz`) + `requestAnimationFrame` render loop
- **Audio:** Web Audio API (procedural retro synth SFX fallback — no external audio files required initially)
- **Viewport:** Logical resolution `800x450` (16:9), scaled cleanly to fit the browser window.

### Recommended Directory Structure
```text
perla-dangerous/
├── index.html              # Entry point, canvas container, HUD overlay
├── style.css               # Fullscreen centering, retro font/UI styling
├── assets/
│   └── perla.png           # Real cat photo (transparent PNG; fallback to procedural sprite if missing)
└── src/
    ├── main.js             # Bootstrap, game loop, state machine (MENU, PLAYING, PAUSED, GAMEOVER, VICTORY)
    ├── config.js           # All game constants, physics values, difficulty multipliers
    ├── input.js            # Keyboard & mouse input handler
    ├── audio.js            # Web Audio API retro SFX synthesizer
    ├── entities/
    │   ├── Player.js       # Perła: movement, wall-climb, AK-47, cat bombs, i-frames, procedural animation
    │   ├── Enemy.js        # Mouse (melee patrol) & Cucumber (ranged arc thrower)
    │   ├── Projectile.js   # Chrupki bullets, exploding mini-cucumbers, Cat Bombs
    │   └── Pickup.js       # Cat food, Fish, Catnip, Ammo, Cat-bomb basket, Treasure
    ├── world/
    │   ├── Level.js        # Tilemap parser, collision detection, destructible tiles, checkpoints
    │   ├── Trap.js         # Pressure-plate spikes, rolling Giant Cucumber, crumbling tiles
    │   └── maps.js         # 4 level definitions (ASCII/grid tilemaps)
    └── ui/
        └── HUD.js          # HP bar, ammo count, cat bombs count, catnip timer, score, difficulty
```

---

## 3. Controls
| Action | Primary Key | Alternative |
| :--- | :--- | :--- |
| Move Left / Right | `A` / `D` | `ArrowLeft` / `ArrowRight` |
| Wall Climb Up / Crouch | `W` / `S` | `ArrowUp` / `ArrowDown` |
| Sprint | `Shift` | — |
| Jump | `Space` | — |
| Shoot AK-47 (Chrupki) | `F` | `Left Mouse Button` |
| Place Cat Bomb | `G` | `Right Mouse Button` |
| Pause / Restart | `P` / `R` | `Escape` |

---

## 4. Core Mechanics & Constants (`src/config.js`)

### Player (`Perła`)
- **Max HP:** `100`
- **Invulnerability (`i-frames`):** `0.8s` after taking damage (visual blink effect).
- **Movement:**
  - Base speed: `220 px/s`
  - Sprint multiplier: `1.5x`
  - Jump velocity: `-420 px/s` (Gravity: `1100 px/s²`)
- **Wall Climbing:**
  - Automatically attaches to vertical solid tiles when airborne and holding direction toward the wall.
  - Climb speed: `140 px/s` up/down; pressing `Space` performs a wall-jump away from the wall.
- **AK-47 (Chrupki):**
  - Starting ammo: `18` | Max ammo: `30`
  - Fire rate: `0.15s` cooldown
  - Bullet damage: `20`
- **Cat Bombs (Małe koty):**
  - Starting count: `3` | Max count: `6`
  - Behavior: Placed at player's feet, ticks for `2.0s` (pulsing visual + meow SFX), then explodes in a `70px` radius.
  - Effects: Deals `60` damage to enemies, **destroys cracked walls (`tile = 'C'`)**, and damages the player (`-25 HP`) if too close.

### Pickups & Buffs
| Item | Effect |
| :--- | :--- |
| **Cat Food (Karma)** | `+20 HP` |
| **Fish (Ryba)** | `+10 HP` |
| **Catnip (Kocimiętka)** | `8.0s` buff: `1.4x` speed, `1.35x` jump, `2x` fire rate (`0.5x` cooldown) + rainbow/glow trail |
| **Chrupki Pack** | `+10` AK-47 ammo |
| **Kitten Basket** | `+2` Cat Bombs |
| **Main Treasure** | Completes current level & awards bonus score |

### Enemies
1. **Mouse (`Mysz`):**
   - HP: `20` | Base Damage: `10`
   - AI: Patrols horizontal platforms, reverses direction at walls or ledges.
2. **Cucumber (`Ogórek`):**
   - HP: `50` | Base Damage: `20` (explosion radius `65px`)
   - AI: Stationary or short patrol; throws mini-cucumbers in a parabolic arc when player is within `350px`.

### Traps (*Rick Dangerous* Style)
1. **Pressure-Plate Spikes:** Hidden or recessed spikes triggered `0.25s` after player steps on them (`-35 HP`).
2. **Rolling Giant Cucumber:** Triggered by crossing an invisible tripwire; rolls across the floor at `260 px/s`, instant-kill or `-60 HP` (forces sprint + wall-climb escape).
3. **Crumbling Tiles:** Shake for `0.6s` when stepped on, then disappear for `3.0s`.

---

## 5. Level Progression & Difficulty

### Maps (`src/world/maps.js`)
1. **Map 1: Wioska (Village)** — Barns, fences. Enemies: Mice. Introduces cracked walls & checkpoints. Treasure: *Złoty Kłębek*.
2. **Map 2: Las (Forest)** — Trees, ruins. Introduces Cucumbers & vertical wall-climbing sections. Treasure: *Bursztynowa Ryba*.
3. **Map 3: Jaskinia (Cave)** — Tight tunnels, pressure-plate spikes, Rolling Giant Cucumber sequence. Treasure: *Kryształowy Pazurek*.
4. **Map 4: Wielkie Miasto (Big City)** — Rooftops, vaults. Combines all enemies, traps, and verticality. Treasure: *Diamentowa Korona Perły*.

### Difficulty Multipliers
- **Easy (`Łatwy`):** Enemy damage `0.75x`, trap delay `+30%`, extra pickups enabled.
- **Medium (`Średni`):** Base values (`1.0x`).
- **Hard (`Trudny`):** Enemy damage `1.5x`, fewer health pickups, subtle/no visual hints on traps.

---

## 6. Asset & Procedural Animation Pipeline
- Load `assets/perla.png` asynchronously. If missing or failed to load, draw a recognizable stylized cat placeholder so the game never crashes.
- **Procedural Animation (single-image sprite support):**
  - **Idle:** Subtle vertical breathing scale (`1.0` to `1.04`).
  - **Run:** Tilt rotation (`±8°`) oscillating every `150ms`.
  - **Jump / Land:** Squash & stretch (`scaleX: 0.85, scaleY: 1.15` on jump; `1.15, 0.85` on land).
  - **Wall Climb:** Rotate sprite `90°` along the wall surface.
  - **Weapon:** Render a simple pixel-art AK-47 attached to the player sprite, flipped horizontally based on facing direction.

---

## 7. Implementation Milestones (For Agent Execution)
Execute in the following order, verifying that the game runs without console errors after each step:

- [ ] **Milestone 1 (Core Engine):** Create `index.html`, `style.css`, `src/config.js`, `src/input.js`, and `src/main.js` with a working 60 FPS game loop and basic tilemap rendering.
- [ ] **Milestone 2 (Player & Physics):** Implement `Player.js` with AABB tile collision, gravity, sprint, jump, wall-climbing, and `perla.png` loader with procedural animations.
- [ ] **Milestone 3 (Combat & Destruction):** Implement AK-47 shooting (chrupki), Cat Bombs with 2s fuse, explosion radius, and destructible cracked walls (`C`).
- [ ] **Milestone 4 (Enemies, Traps & Pickups):** Implement Mouse, Cucumber (parabolic projectiles), Spikes, Crumbling Tiles, Rolling Giant Cucumber, Checkpoints, and all Pickups/Catnip buff.
- [ ] **Milestone 5 (Content & Polish):** Build all 4 maps in `src/world/maps.js`, add difficulty selector in the main menu, wire up `HUD.js`, and add Web Audio API retro SFX in `src/audio.js`.