# Onion Adventure — 50 Levels (HTML5 + Phaser 3)

An original 2D platformer campaign with 50 levels and 10 visual worlds. The game includes a level-select screen, sequential unlocks, three collectible rating stars per level, persistent browser progress, enemies and power-ups. All local artwork is original SVG vector art.

## Latest fixes and progression

- Platform tops are generated in a reachable height band and stepping platforms use small height changes. Normal jumping is enough; Jump Spring is a bonus, not a requirement.
- Every level contains a guaranteed Jump Spring on the ground route.
- Every level contains exactly three separate level-rating stars. Collect them to earn a 0–3 star result.
- Level select appears before play and after a level is cleared or failed.
- Only Level 1 is unlocked on a fresh save. Clearing a level unlocks the next one.
- Unlock progress and each level's best star rating are saved in browser `localStorage`.

## Campaign worlds

Each world contains five levels. Background and platform tints change between worlds.

1. Emerald Forest
2. Sunscorch Desert
3. Frostpeak
4. Coral Reef
5. Moonlit Ruins
6. Cloud Kingdom
7. Candy Grove
8. Crystal Caverns
9. Magma Core
10. Royal Citadel

## Enemies

- **Moss Walker** — basic ground patrol enemy.
- **Shell Beetle** — armored; stomp once to stun, then stomp again to defeat.
- **Sky Moth** — flying enemy that moves up and down.
- **Spring Hopper** — jumps while patrolling.
- **Thornling** — spiky enemy; do not stomp it unless Star Power is active.
- **Stone Brute** — larger guardian with multiple hit points; appears at the end of each fifth level.

## Items and power-ups

- **Heart** — restores one life (up to five).
- **Shield** — temporary damage protection.
- **Speed Wing** — temporary movement speed boost.
- **Jump Spring** — temporary higher jump; guaranteed in every level but not required to reach platforms.
- **Fire Orb** — lets the hero shoot fireballs with X.
- **Star Power** — temporary invulnerability and enemy defeat on contact.
- **Magnet** — attracts nearby crystals.
- **1UP** — grants an extra life.
- **Golden Key** — adds a key and bonus crystals.
- **Crystal Bonus** — doubles crystal value temporarily.

## Run locally

For the most reliable loading, serve the project over HTTP. If opening
`index.html` directly in Chrome shows missing-texture placeholders, use one of
these local server options:

### Option A — Python

```bash
python -m http.server 8000
```

Open <http://localhost:8000>.

### Option B — Vite

```bash
npm install
npm run dev
```

On Windows PowerShell, if script execution blocks `npm`, use:

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

> Phaser 3.90.0 is loaded from jsDelivr, so an internet connection is needed for the Phaser library. Game source and SVG art are local.

## Controls

| Action | Keyboard |
|---|---|
| Move | A / D or ← / → |
| Jump | W / ↑ / Space |
| Crouch / crawl | S / ↓ (hold) |
| Shoot | X (after Fire Orb pickup) |
| Select level | Click an unlocked level tile |

Touch devices show movement, jump, crouch and fire buttons. Hold crouch to crawl under low platforms; the hero will stay crouched until there is enough headroom to stand.

## Progress and save data

Progress is stored in this browser using `localStorage`. A fresh browser save starts with only Level 1 unlocked. Completing Level N unlocks Level N+1. The best 0–3 star result for each level is shown on the level-select screen. Clearing browser site data resets progress.

## Project structure

```text
onion-adventure-remake/
├── index.html
├── style.css
├── package.json
├── README.md
├── LICENSE
├── game.js
└── assets/
    ├── background.svg
    ├── theme-0.svg ... theme-9.svg
    ├── player.svg
    ├── enemies.svg
    ├── items.svg
    ├── coin.svg
    ├── portal.svg
    ├── tiles.svg
    └── decorations.svg
```

## Customization

- Level generation, platform spacing, stars, enemy mix and item frequency are in `buildLevel()` in `game.js`.
- Theme names and palette tints are in `THEMES`.
- Progress storage and sequential unlocking are in `getProgress()` and `saveLevelResult()`.
- Enemy and item behavior is in `addEnemy()`, `collectItem()`, `hitEnemy()` and `update()`.
- Edit SVGs in `assets/` with a text editor or vector graphics editor.

## License

The source code and original included SVG artwork are available under the MIT License. Phaser is a separate third-party library and is governed by its own license.
