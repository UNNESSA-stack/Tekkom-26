# Wuthering Waves: Echo Run

A 2D endless runner made with plain **HTML, CSS and vanilla JavaScript** (no libraries, no build step).
Pick a Resonator (**Aemeath** or **Phoebe**), run through four Wuthering Waves scenes, jump over blocks, crystals,
debris, drones and Tacet Rifts, duck under high Echo Drones, and collect **Echo Shards**. The longer you survive, the
faster the world moves. How far you got is your score, and your best score is saved in the browser.

Based on *Dino Run* by Septian Eko Prasetyo, S.Pd., M.Eng.

---

## 1. Features

| Area | What is in the game |
|---|---|
| Engine | One `requestAnimationFrame` loop with delta time (same speed on 60 Hz and 144 Hz screens) and a small state machine: `MENU → SELECTING → PLAYING ⇄ PAUSED`, `PLAYING → GAME_OVER → PLAYING / MENU` |
| Gameplay | Auto-run, one jump at a time (no double jump), duck, speed that rises with the score, forgiving hitboxes |
| Obstacles | 5 types: Xuanfang Block, Tacet Rift (a pit), Echo Drone (low and high), Tacetite Crystal, Tech Debris |
| Collectibles | Echo Shards in 3 patterns: arch, straight line, sine wave |
| Visuals | 4 cross-fading backgrounds, 3 parallax layers (scenery, mist, dust), jump / landing dust, floating "+1" |
| Audio | Looping music (fade-in, pauses with the game), sound effects, UI click sounds |
| Interface | Main Menu, How to Play, Settings (Volume, Mute, Low FX), Character Select, Pause, Game Over |
| Saved in your browser | Best score and settings (`localStorage`) |

## Power-Ups & Audio
The game features two bonus power-ups that spawn rarely (5% chance to replace a shard pattern):
1. **Shield:** A cyan hexagon. Grants immunity to one obstacle hit. The shield breaks and destroys the obstacle. It does NOT save you from falling into a Tacet Rift.
2. **Magnet:** A purple hexagon. Pulls all Echo Shards within a 300px radius toward the player for 8 seconds. A timer bar shows the remaining time.

Both power-ups are drawn using pure CSS (no image files required). 
The background music (BGM) consists of 2 tracks (audio/bgm1.mp3 and audio/bgm2.mp3) that play sequentially in a loop (Track 1 ends -> Track 2 plays -> loops back to Track 1).

## 2. How to run the game locally

1. Download or unzip the whole project folder. Keep the structure shown in section 3.
2. **Double-click `main.html`** (or drag it into a browser window). That is all: there is nothing to install and no
   server is needed.

Notes:

- Any current desktop or mobile browser works (Chrome, Edge, Firefox, Safari).
- The **Bungee** font is loaded from Google Fonts. Offline, the game uses *Arial Black* instead and looks the same
  otherwise. A browser may log a failed font request in the console when you are offline; this is harmless.
- Browsers do not allow sound before you have touched the page, so the **music starts on your first click, tap or key
  press**. This is normal.
- If you prefer to use a local web server, any one will do (for example `python -m http.server` in the project folder,
  then open `http://localhost:8000/main.html`).

### Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Jump | `Space`, `W` or `↑` | Click / tap the screen |
| Duck (hold) | `↓` or `S` | *(not available on touch screens)* |
| Pause / resume | `Esc` or `P` | Pause button (top right) |
| Character select | `←` `→` to switch, `Enter` to confirm, `Esc` to go back | Tap a card, then **Select Character** |
| Menus | `↑` `↓` to move, `Enter` / `Space` to press | Click / tap |

Tip: a **low** Echo Drone must be **jumped**; a **high** Echo Drone must be **ducked under**. Ducking while a low drone
comes at you will hit you.

## 3. Folder structure

The game expects these exact folders next to `main.html`. All image paths start with `images/` and all audio paths
start with `audio/`.

```
Echo_Run/
├── main.html
├── style.css
├── script.js
├── README.md
├── images/
│   ├── characters/
│   │   ├── aemeath_sheet.png      (sprite sheet used in the game)
│   │   ├── aemeath_full.png       (big art on the character card)
│   │   ├── aemeath_portrait.jpg   (small round portrait on the card)
│   │   ├── phoebe_sheet.png
│   │   ├── phoebe_full.png
│   │   └── phoebe_portrait.jpg
│   ├── background/
│   │   ├── bg-jinzhou.jpg
│   │   ├── bg-dimforest.jpg
│   │   ├── bg-ruins.jpg
│   │   └── bg-mire.jpg
│   ├── obstacle/
│   │   ├── xuanfang.png
│   │   ├── echo_drone.png
│   │   ├── tacetite.png
│   │   └── tech_debris.png
│   ├── collectibles/
│   │   └── echo_shard.png
│   └── effect/
│       └── explode.png            (12 frames of 128 x 128 px, side by side)
└── audio/
    ├── bgm.mp3        (looping music)
    ├── click.wav      (every UI button)
    ├── coin.wav       (Echo Shard collected)
    ├── jump.wav       (jump, and a quieter, lower copy on landing)
    ├── explosion.ogg  (crash)
    └── lose.wav       (Game Over)
```

The **Tacet Rift** has no image: it is drawn with CSS (`.obstacle-tacet` in `style.css`).

If a file is missing, the game keeps running: a missing sound only produces one console warning, and a missing image
simply leaves that object blank.

## 4. How to replace the character sprites (Aemeath / Phoebe)

Each character uses **three images** in `images/characters/`. Replace them by overwriting the files, keeping the
same names:

| File | Used for | Requirements |
|---|---|---|
| `<name>_sheet.png` | The character running, jumping, etc. in the game | **1536 × 1872 px**, transparent background (details below) |
| `<name>_full.png` | Big art on the Character Select card | Any size; it is scaled to fit the card, transparent PNG looks best |
| `<name>_portrait.jpg` | Round portrait on the card | Any size; it is cropped to a circle |

`<name>` is `aemeath` or `phoebe`.

### Sprite sheet layout (`*_sheet.png`)

The sheet is a grid of **8 columns × 9 rows**; every cell is **192 × 208 px** (the game draws it at 9/16 scale, so one
cell becomes 108 × 117 px on screen). Only four rows are used. Frames run from **left to right** in the row:

| Row (counting from 0) | Animation | Frames used |
|---|---|---|
| 0 | Idle (menu, character select) | 6 |
| 1 | Run | 8 |
| 4 | Jump | 5 |
| 5 | Fail (Game Over) | 8 |

Rows 2, 3, 6, 7 and 8 are not used and can stay empty, but keep the sheet at its full 1536 × 1872 size.

### Things to know

- Both characters share the **same hitboxes and physics**. Changing a sprite never changes how the game plays; the
  look of the character is the only difference.
- If your new sheet has a **different size or grid**, update two places so they agree:
  `CONFIG.player` (`w`, `h`) in `script.js`, and the `#player` rules and the `sprite-*` `@keyframes` in `style.css`
  (`background-size`, the `-117px` row offsets, and the `-648px / -864px / -432px / -756px` end positions).
- After replacing a file, refresh the page with **Ctrl + F5** so the browser does not show the old image from its cache.

## 5. How to add a new obstacle (`CONFIG.obstacles`)

All obstacles are defined in `CONFIG.obstacles` at the top of `script.js`. The spawner picks one at random, by
`weight`, so **adding an entry is usually all you need**: no other JavaScript has to change.

### Step by step

1. Put the picture in `images/obstacle/` (for example `images/obstacle/crate.png`). A transparent PNG works best.
2. Add an entry to `CONFIG.obstacles`:

```js
crate: {
    name: 'Supply Crate',            // a label (used by the test tools)
    kind: 'ground',                  // 'ground' | 'air' | 'pit'
    weight: 15,                      // spawn chance, relative to the other weights
    imagePath: 'images/obstacle/crate.png',
    w: 80, h: 60,                    // drawn size in px (keep the picture's aspect ratio)
    y: 0,                            // bottom edge above the ground line (0 = on the ground)
    hit: { l: 8, r: 8, t: 6, b: 0 }  // hitbox insets in px from each side of the drawn size
},
```

3. Save and refresh. The new obstacle is picked up automatically, including image preloading.

### What each field means

| Field | Meaning |
|---|---|
| `kind` | `'ground'` and `'air'` use the hitbox: use one of these for new obstacles. `'pit'` is special: it only hurts a player who is **standing on the ground**, and it is drawn by CSS (it also needs `h: 0`, a `visual: { h, y }` entry and a `.obstacle-<id>` rule; copy the Tacet Rift if you want another pit). |
| `weight` | Chance to spawn, as a share of the total of all weights (they do not need to add up to 100). |
| `w`, `h` | Drawn size in px. The image is drawn with `background-size: contain`, so use the picture's real aspect ratio to avoid distortion. |
| `y` | Height of the bottom edge above the ground line. Use e.g. `26` or `64` for flying obstacles. |
| `hit` | Insets (px) that shrink the hitbox on each side: `l`eft, `r`ight, `t`op, `b`ottom. The hitbox is always **smaller** than the picture, so grazing an edge does not kill the player. |
| `variants` *(optional)* | A list of `{ name, weight, ...overrides }`. One is picked when the obstacle spawns and its values replace the type's own values. The Echo Drone uses this for its two heights. |
| `speedOffset` *(optional)* | A drone-style obstacle: moves at the world speed plus or minus this fraction (for example `0.25` = ±25%). |
| `shardRaise` *(optional)* | Lifts the middle of the Echo Shard arch, so shards are not drawn inside a tall obstacle. |

### Keep it fair

Before adding an obstacle, check that a normal jump can clear it. Rules of thumb with the current settings (jump
apex 145 px, 1.3 s of airtime, player hurtbox starts 8 px above the feet):

- Let **top** = `y + h − hit.t` (the height of the hitbox top above the ground). A ground obstacle is comfortable
  when `top` is **90 px or less**.
- Time the player stays above that height: `1.3 × √(1 − (top − 8) / 145)` seconds. It must be clearly **longer**
  than `(w − hit.l − hit.r + 55) / speed` seconds. Check it at the **start speed of 200 px/s**: the slowest speed is
  the hardest case for a wide obstacle, because crossing it takes longest.
  Example: Tacetite Crystal, `top` = 80 px → 0.92 s of clearance vs 0.54 s needed.
- Obstacles in the air at `y` of about 26 (low) or 64 (high) follow the drone rules: the low one is passed by
  jumping, the high one by ducking.
- To test, open `main.html?hitboxes` (draws the real hitboxes in red, the player's in green).

### Special look (optional)

Anything extra (a glow, an animation) goes in `style.css` on the class **`.obstacle-<id>`**, where `<id>` is the key you
used in `CONFIG.obstacles` (for the example above, `.obstacle-crate`). See `.obstacle-drone` and `.obstacle-tacet`.

## 6. How to add a new background (`CONFIG.background.images`)

1. Put the picture in `images/background/` (for example `images/background/bg-skyline.jpg`).
   Use the **same 16:9 shape as the others (1600 × 900 px)**. The game assumes `aspect: 16 / 9`.
2. Add its path to the **end** of `CONFIG.background.images` in `script.js`:

```js
images: [
    'images/background/bg-jinzhou.jpg',
    'images/background/bg-dimforest.jpg',
    'images/background/bg-ruins.jpg',
    'images/background/bg-mire.jpg',
    'images/background/bg-skyline.jpg'      // <- new scene
],
```

3. Add a matching colour entry at the **same position** in `CONFIG.background.moods` (the order must be the same).
   It sets the mist colour and the colour and shape (`'dust'` or `'petal'`) of the drifting particles. (If you forget
   it, the first scene's colours are used.)

```js
{ mist: 'rgba(180, 220, 255, 0.20)', mote: '#9fd8ff', shape: 'dust' }     // Skyline
```

That is all. The scene changes every `CONFIG.background.scoreStep` points (2000 by default), goes through the list in
order, and starts again from the first picture after the last one. The images are preloaded automatically. Each picture
is shown as mirrored tiles, so the left and right edges do not have to match.

Other background settings in the same block: `zoom`, `fadeMs` (cross-fade time) and `parallax` (how fast the scenery and
mist scroll compared with the world).

## 7. Other things you can tune

Every gameplay number lives in `CONFIG` at the top of `script.js`, for example:

| Setting | Default | Effect |
|---|---|---|
| `speed` / `maxSpeed` | 200 / 320 px/s | Start speed and the speed cap |
| `speedStep`, `speedStepScore` | +5 px/s per 1000 points | How quickly the game speeds up |
| `jump.height`, `jump.duration` | 145 px, 1.3 s | Jump height and airtime (physics are derived from these) |
| `spawn.minGap`, `spawn.extraGap` | 600 px, +0..150 px | Free space between two obstacles |
| `shard.chance` | 0.3 | Chance that an obstacle comes with Echo Shards |
| `audio.masterVolume` | 0.5 | Default of the Volume slider |

## 8. Test and debug options

Add these to the address of `main.html`:

| Address | What it does |
|---|---|
| `main.html?debug` | Shows a small overlay (state, FPS, running loops, speed, obstacles) and enables the `EchoRun.debug` test helpers |
| `main.html?hitboxes` | Draws every collision box (red = obstacles, green = player) |
| `main.html?lowfx` | Starts with Low FX on (no mist or particles) |

To reset saved data, clear the site data for the page, or run `localStorage.removeItem('echoRun.bestScore')` and
`localStorage.removeItem('echoRun.settings')` in the browser console.

## 9. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| No music or sound | Click or press a key once (browser autoplay rule). Check that **Mute audio** is off and **Volume** is above 0. |
| One console warning about an audio file | That file is missing or has a different name. Put it in `audio/` with the name from section 3. |
| `explosion.ogg` does not play | Some browsers cannot play `.ogg`. The game still plays the Game Over (lose) sound; to also hear the crash, convert the file and change its path in `CONFIG.audio.sfx.explosion`. |
| An object is invisible | Its image is missing or in the wrong folder (see section 3). |
| The game is slow | Open **Settings** and turn on **Low FX**. |
| Character looks cut off or shifted | The sprite sheet is not 1536 × 1872 px with 192 × 208 px cells (see section 4). |
| Old image still shows after replacing it | Refresh with **Ctrl + F5**. |

## 10. Known limits

- On touch screens a tap jumps, but there is **no touch control for ducking**, so high Echo Drones are hard to avoid
  on a phone (jumping over a high drone is only barely possible at low speed).
- The game saves the best score and settings in `localStorage`. If the browser blocks storage (some private modes), the
  game still works but forgets them when you close the page.

## Credits

- Original *Dino Run*: **Septian Eko Prasetyo, S.Pd., M.Eng.**
- Modified by **Ahmad Fauzann** (5302421036)
- *Echo Run* edition by **Muhammad Wisnu Pradana** (2605110025)

*Wuthering Waves*, its characters and its artwork belong to their respective owners. This is a fan-made, non-commercial
learning project, and the art and audio files you place in `images/` and `audio/` remain the property of their owners.
