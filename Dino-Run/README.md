# Dino Run v5 (installable PWA)

## Run it
Service workers (offline + install) only work on **http://localhost** or **https://**, not on `file://`.

    cd dino-run5
    python3 -m http.server 8000      # then open http://localhost:8000/index.html

(Opening `index.html` directly from the folder still plays the game; it just skips the offline/install part.)
Chrome/Edge: use the install icon in the address bar (or the Install button in the lobby).

## Files
| File | What it is |
|---|---|
| `index.html` | page + overlays (lobby, shop, chests, game over), links the manifest |
| `style.css` | overlay styles |
| `script.js` | the whole game (see the section map at the top) |
| `manifest.json` | PWA manifest (name, icons, standalone, colours) |
| `sw.js` | service worker (offline cache). **Bump `VERSION` whenever you change a game file.** |
| `icons/` | app icons 192 / 512 / maskable / apple-touch |
| `images/`, `audio/` | all game art and sounds |
| `main.html` | tiny redirect to `index.html` (old name) |

## Where to plug things in (`script.js`, section 1 and 2)
- Speed / difficulty: `INITIAL_SPEED`, `MAX_SPEED`, `ACCELERATION_RATE`, `SPAWN` (spacing + weights)
- Lives: `LIVES`   Power-ups: `POWERUP`   Rare items: `ITEMS`   Keys/chests: `CHEST_TIERS`   Spin the Wheel: `SPIN` (slices + chances)
- Art: `MODES` (6 backgrounds + floors), `DINO_SKINS` (5 sheets), `ASSET_PATHS`, `ICON_PATHS`, `CHEST_TIERS[].sheet`
- Sounds + music: `SOUND_PATHS` (jump, hit, powerup, chest, spin, coin, explosion, music), `MUSIC_VOLUME`; wheel picture: `SPIN.image`
- Running legs: per skin `cycleDist` (ground distance of one full run cycle: smaller = quicker legs) and `PLAYER.bounce` (hop per step)
