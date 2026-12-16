"use strict";

/* =============================================================================
   DINO RUN v5  -  HTML5 Canvas endless runner (installable PWA)

   File map (search for the "SECTION n" banners):
     1. TUNING             - every number you may want to change: speed, spawn rates,
                             lives, power-ups, items, keys, spin the wheel
     2. ASSET PATHS        - ALL visual + audio files are mapped here (modes, dino skins, items, wheel, sounds, music)
     3. SMALL HELPERS
     4. ASSET LOADER       - safe loading, missing files never crash the game
     5. SOUND
     6. SAVE DATA          - gold, skins, keys, best score (localStorage)
     7. GAME STATE
     8. CANVAS SIZING
     9. RUN LIFECYCLE      - LOBBY -> PLAYING -> GAME_OVER (+ SHOP, CHESTS, WHEEL)
    10. SPEED + PLAYER     - jump physics, falling into pits
    11. SPAWNER            - hazards, coins and rare items with fair spacing
   11b. LIVES + POWER-UPS  - 3 lives, i-frames, Time / Shield / Star, pickups
    12. WORLD UPDATE + COLLISIONS
    13. EFFECTS            - bomb explosion animation, screen shake, popups
    14. RENDERING          - seamless tiling in device pixels, HUD
    15. UI                 - lobby (lock rules), shop, chests, spin the wheel, keyboard, pointer
    16. PWA                - service worker registration + install button
    17. MAIN LOOP          - requestAnimationFrame + deltaTime
   ============================================================================= */


/* =============================================================================
   SECTION 1. TUNING
   ============================================================================= */

// ---- Speed (world pixels per second) ---------------------------------------
const INITIAL_SPEED     = 600;   // starting speed (the very first game ran at ~333 px/s)
const MAX_SPEED         = 1250;  // speed never goes above this
const ACCELERATION_RATE = 18;    // px/s gained every second at the start; it eases
                                 // off smoothly to 0 as the speed nears MAX_SPEED

const PIXELS_PER_METER  = 45;    // distance score: world px per "M" on the HUD
const BG_SCROLL_FACTOR  = 0.22;  // background scrolls slower than the floor (depth)
const LOBBY_SCROLL_SPEED = 320;  // scroll speed of the scene behind the lobby / shop (the dino jogs to match it)

// ---- Jump physics ----------------------------------------------------------
const GRAVITY        = 3300;     // px/s^2
const JUMP_VELOCITY  = 1080;     // px/s   (apex = v^2 / 2g = ~177 px, air time ~0.65 s)
const JUMP_BUFFER_TIME = 0.12;   // s: a jump pressed slightly before landing still counts
const COYOTE_TIME      = 0.07;   // s: a jump pressed slightly after leaving the ground still counts
const AIR_TIME = (2 * JUMP_VELOCITY) / GRAVITY;  // used by the spawner for fair spacing

// ---- Timing ----------------------------------------------------------------
const MAX_FRAME_TIME = 1 / 20;   // dt is clamped (tab switch / lag spike safety)
const PHYSICS_STEP   = 1 / 120;  // big frames are split in sub-steps of at most this size

// ---- Layout (logical units; the canvas is scaled to fit any window) ---------
const VIEW_BASE = 720;           // logical height on landscape screens
const FLOOR_H   = 150;           // drawn height of the floor strip

// ---- Player ----------------------------------------------------------------
// The dino skins (section 2) bring their own size and hitbox; these are shared.
const PLAYER = {
    xRatio: 0.16, minX: 150, maxX: 300,   // hitbox centre x = viewWidth * xRatio, clamped
    footSink: 8,                 // px the drawn feet sink into the floor surface
    bounce: 0.045,               // little hop of the body on every step, as a fraction of the dino's drawH
    deadFrameTime: 0.09,         // seconds per frame of the "dead" animation
};
const SKIN_NORM_H = 170;         // run frames in the skin sheets were normalised to this height

// ---- Hazards: traps (thorns) and bombs ---------------------------------------
const HAZARD_TYPES = {
    thorn: {                     // TRAP
        asset: "thorn", width: 112, aspect: 0.656,
        hit: { left: 0.16, right: 0.16, top: 0.22, bottom: 0.05 },
        sink: 6,
    },
    bomb: {                      // BOMB (explodes on touch)
        asset: "bomb", width: 80, aspect: 0.793,
        hit: { left: 0.20, right: 0.20, top: 0.22, bottom: 0.08 },
        sink: 4,
    },
};

// ---- Flying bird -------------------------------------------------------------
// Lanes are the height of the bird's hitbox CENTRE above the ground:
//   low  (40)  -> jump over it
//   mid  (76)  -> jump over it
//   high (128) -> run underneath it (its hitbox is above every skin's head)
const BIRD = {
    drawW: 120,                  // drawn width (sprite frame is 288 x 247)
    hitW: 54, hitH: 36,          // small, forgiving hitbox in the middle of the sprite
    lanes: { low: 40, mid: 76, high: 128 },
    laneWeights: { low: 3, mid: 3, high: 3 },
    speedBonus: 0.08,            // flies a little faster than the floor scrolls
    bobAmp: 5, bobSpeed: 5,      // gentle up/down bobbing (px, rad/s)
    frameTime: 0.055,            // wing flap: seconds per frame (10 frames)
};

// ---- Pits (holes in the floor with spikes at the bottom) ------------------------
const PIT = {
    // Width is a fraction of the distance the dino covers during one jump, so a pit
    // stays jumpable at every speed (see planEvent()).
    // (narrower than v3 so a pit is still jumpable while the Time power-up slows the world to 72%)
    WIDTH_MIN_FRAC: 0.32, WIDTH_MAX_FRAC: 0.46,
    MIN_W: 150, MAX_W: 480,
    LIP: 14,                     // px of forgiveness at each pit edge (centre must be deeper than this to fall)
    SPIKE_H: 56,                 // drawn height of the spikes at the bottom of the pit
};

// ---- Coins -----------------------------------------------------------------
const COIN = {
    size: 38,                    // drawn size
    hitSize: 54,                 // pickup box (generous)
    frames: 5, frameW: 16,       // coin.png is 5 frames of 16 x 16
    frameTime: 0.1,
    gold: 1,                     // gold added to your wallet per coin
};

// ---- Spawner ---------------------------------------------------------------
const SPAWN = {
    INITIAL_CLEAR_DISTANCE: 500, // empty runway (world px) before the first spawn
    MARGIN: 120,                 // how far past the right edge things appear
    // Gap between two spawn events = speed * (AIR_TIME + safety time), where the
    // safety time shrinks a little as the game speeds up. This keeps every
    // pattern jumpable at every speed (see getMinGap()).
    // HARDER than v3 (was 0.40 / 0.24 and up to x1.6 extra gap): hazards come more often
    SAFETY_TIME_START: 0.30,
    SAFETY_TIME_END:   0.16,
    GAP_RANDOM_MIN: 1.0,         // actual gap = needed gap * random(MIN..MAX)
    GAP_RANDOM_MAX: 1.25,
    NARROW_HALF: 60,             // half width of a thorn / bomb / bird
    // Weighted chances for the next spawn event
    // hazards dominate; plain coin events are rarer than in v3 (coins still ride on top of hazards)
    WEIGHTS: { thorn: 5, bomb: 4, pit: 3.4, bird: 3.4, coinRow: 1.2, coinArc: 0.7 },
    PIT_MIN_DISTANCE: 80,        // metres before the first pit can appear (gentle start)
    BIRD_MIN_DISTANCE: 120,      // metres before the first bird can appear
    MAX_SAME_HAZARD_IN_ROW: 2,   // never 3 identical hazards in a row
    COIN_ARC_CHANCE: 0.45,       // chance that a trap/bomb also gets a coin arc above it
    PIT_COIN_ARC_CHANCE: 0.6,    // chance that a pit gets a coin arc over it
    ARC_COINS: 7, ARC_SPACING: 66, ARC_BASE_H: 52, ARC_PEAK_H: 100,   // arc shape
    ARC_HALF_WIDTH: 230,         // space reserved around a coin arc (>= arc half width)
    ROW_COINS: 6, ROW_SPACING: 62, ROW_H: 40,                         // ground row shape
    ROW_HALF_WIDTH: 175,
};

// ---- Lives -----------------------------------------------------------------
const LIVES = {
    MAX: 3,                      // hearts in the HUD; also the cap for the Red Heart
    START: 3,
    INVULN_TIME: 2.0,            // seconds of i-frames after taking damage (the dino blinks)
    PIT_BOUNCE_VELOCITY: 1250,   // upward speed after the spikes hurt you (or the shield saves you)
};

// ---- Power-ups (all timers run in REAL seconds) --------------------------------
const POWERUP = {
    TIME_DURATION: 6,            // Time: the world runs slower for 6 s ...
    TIME_SCALE: 0.72,            // ... at 72% speed (-28%), eased in and out smoothly
    TIME_EASE: 5,                // how fast the slowdown blends in/out (higher = quicker)
    SHIELD_DURATION: 7,          // Shield: immune to traps, bombs, birds and pit spikes
    STAR_DURATION: 8,            // Star: all gold x2 ...
    STAR_MULTIPLIER: 2,          // ... coins, Gold Packs and the Red Heart bonus
    HEART_FULL_BONUS_GOLD: 10,   // Red Heart at 3/3 lives gives this gold instead
    GOLD_PACK_GOLD: 25,          // Gold Pack value (50 with Star)
    SURPRISE_POOL: ["time", "shield", "star", "heart"],   // what a Surprise Box can give (equal chance)
};

// ---- Rare items (power-ups, Gold Pack, keys) --------------------------------------
// Rarity is controlled by TIME (real seconds in the run), so it feels the same at any speed:
//   FIRST_ITEM_TIME  : no item before this many seconds
//   GLOBAL_COOLDOWN  : at least this long between ANY two items
//   EVENT_CHANCE     : chance that an item takes the next spawn slot once off cooldown
//   per type: weight = how likely vs the others, cooldown = min seconds before the SAME kind again
const ITEMS = {
    FIRST_ITEM_TIME: 14,
    GLOBAL_COOLDOWN: 22,
    EVENT_CHANCE: 0.35,
    SIZE: 54,                    // drawn size of an item icon
    HIT: 62,                     // pickup box (generous)
    AIR_CHANCE: 0.4,             // chance an item floats high (needs a jump) instead of sitting at running height
    GROUND_H: 62, AIR_H: 135,    // heights above the ground (centre of the item)
    TYPES: {
        heart:    { weight: 0.6,  cooldown: 110 },   // Red Heart: rarest power-up
        time:     { weight: 1.1,  cooldown: 75 },
        shield:   { weight: 1.1,  cooldown: 85 },
        star:     { weight: 1.1,  cooldown: 85 },
        surprise: { weight: 0.7,  cooldown: 120 },
        goldpack: { weight: 1.3,  cooldown: 60 },
        key:      { weight: 1.1,  cooldown: 80 },
    },
};

// ---- Chests and keys -----------------------------------------------------------
// Chests are NOT collected. Picking up a KEY while you run is enough: a key opens the chest of
// its own tier (Chests panel in the Lobby / Shop) and the key is used up. The chest gives gold.
//   dropWeight : how likely this tier of key is when a key drops (higher tiers are rarer)
//   reward     : [min, max] gold when the chest is opened
const CHEST_TIERS = [
    { id: "wood",    label: "Wood Chest",    dropWeight: 6,   reward: [40, 80],   sheet: "images/chest/chest_wood.png",    cellW: 248, cellH: 146, key: "key_wood" },
    { id: "silver",  label: "Silver Chest",  dropWeight: 3,   reward: [100, 180], sheet: "images/chest/chest_silver.png",  cellW: 249, cellH: 146, key: "key_silver" },
    { id: "gold",    label: "Gold Chest",    dropWeight: 1.5, reward: [250, 400], sheet: "images/chest/chest_gold.png",    cellW: 241, cellH: 146, key: "key_gold" },
    { id: "diamond", label: "Diamond Chest", dropWeight: 0.6, reward: [600, 900], sheet: "images/chest/chest_diamond.png", cellW: 243, cellH: 140, key: "key_diamond" },
];
// Chest sheets are 5 columns x 2 rows: frames 0-4 = closed (idle wobble), 5-6 = opening
const CHEST_SHEET = { cols: 5, idle: [0, 1, 2, 3, 4], idleFrameTime: 0.16, open: [5, 6], openFrameTime: 0.16, drawScale: 0.38 };

// ---- Spin the Wheel -------------------------------------------------------------------
// 8 equal slices, listed clockwise starting at 12 o'clock (the colours of the picture). The slice that
// wins is drawn FIRST with the exact chances below, then the wheel is turned so that slice stops under
// the pointer; the size of a slice on the picture has nothing to do with its chance.
//   chance : percent. All 8 together must give 100 (checked when the game starts).
//   coins  : gold added to your wallet.
//   key    : adds 1 matching key (wood, silver, gold, or diamond) to your key inventory.
const SPIN = {
    image: "images/ui/wheel.png",       // the provided wheel picture (provided: Eight-colour-wheel-2D.png)
    cost: 50,                           // gold deducted per spin
    duration: 3.5,                      // seconds the wheel turns (spin-the-wheel.mp3 is 3.53 s long)
    extraTurns: 5,                      // full turns before it stops
    slices: [
        { id: "zonk",       label: "ZONK",                  type: "zonk",                    chance: 25 },
        { id: "coins25",    label: "25\nCOINS",             type: "coins", amount: 25,       chance: 22 },
        { id: "coins50",    label: "50\nCOINS",             type: "coins", amount: 50,       chance: 18 },
        { id: "keyWood",    label: "KEY\nWOOD\nCHEST",      type: "key",   tier: "wood",     chance: 13 },
        { id: "coins100",   label: "100\nCOINS",            type: "coins", amount: 100,      chance: 10 },
        { id: "keySilver",  label: "KEY\nSILVER\nCHEST",    type: "key",   tier: "silver",   chance: 6 },
        { id: "keyGold",    label: "KEY\nGOLD\nCHEST",      type: "key",   tier: "gold",     chance: 4 },
        { id: "keyDiamond", label: "KEY\nDIAMOND\nCHEST",   type: "key",   tier: "diamond",  chance: 2 },
    ],
};

// ---- Explosion animation (images/effect/explosion.png = 4 x 2 grid of 256 px frames)
const EXPLOSION = {
    cols: 4, cell: 256,
    sequence: [0, 1, 2, 3, 7],   // frame order from the sheet (0-3 top row, 4-7 bottom row)
    frameTime: 0.07,             // seconds per frame
    fadeTime: 0.2,               // the last frame fades out over this long
    size: 320,                   // drawn size
    shakeTime: 0.35, shakeMagnitude: 11,
};

// ---- Game over -------------------------------------------------------------
const GAME_OVER_DELAY_BOMB = 0.75;   // let the explosion play before the panel shows
const GAME_OVER_DELAY_OTHER = 0.55;  // trap / bird / pit
const RETRY_INPUT_LOCK     = 0.45;   // keyboard Retry ignored right after the panel appears

// Set to true only for automated tests (exposes window.DinoRunDebug)
const EXPOSE_DEBUG = false;


/* =============================================================================
   SECTION 2. ASSET PATHS   <-- plug your files in here
   ============================================================================= */

// The 6 background modes. Each mode = one background + its matching floor.
//   background       : wide scenery picture
//   mirrorBackground : true if the picture's left/right edges do not meet (the loader
//                      mirrors every second tile, so there is never a visible seam)
//   floor            : ground strip with a transparent top
//   mirrorFloor      : same idea for the floor
//   floorSurface     : fraction (0..1) of the floor image height where the walkable
//                      surface line is (dino, traps and bombs stand on it)
//   requiredSkins    : how many dino skins you must own to unlock the mode
//   fallback / floorFallback : colours used if an image file is missing
const MODES = [
    { name: "Sunny Woods",   background: "images/background/bg1.jpg", floor: "images/floor/floor1.png",
      mirrorBackground: false, mirrorFloor: true, floorSurface: 0.33, requiredSkins: 0,
      fallback: ["#4aa8e8", "#8fd14f"], floorFallback: "#7a5230" },
    { name: "Fossil Forest", background: "images/background/bg2.jpg", floor: "images/floor/floor2.png",
      mirrorBackground: false, mirrorFloor: true, floorSurface: 0.22, requiredSkins: 0,
      fallback: ["#0b1a1f", "#b6c12d"], floorFallback: "#6b4423" },
    { name: "Lava Land",     background: "images/background/bg3.jpg", floor: "images/floor/floor3.png",
      mirrorBackground: true,  mirrorFloor: true, floorSurface: 0.09, requiredSkins: 2,
      fallback: ["#7a1d12", "#e0531c"], floorFallback: "#c0441a" },
    { name: "Ice Field",     background: "images/background/bg4.jpg", floor: "images/floor/floor4.png",
      mirrorBackground: true,  mirrorFloor: true, floorSurface: 0.10, requiredSkins: 3,
      fallback: ["#bfe6fb", "#7fc2ea"], floorFallback: "#9fd4ee" },
    { name: "Old Oak",       background: "images/background/bg5.jpg", floor: "images/floor/floor5.png",
      mirrorBackground: false, mirrorFloor: true, floorSurface: 0.31, requiredSkins: 4,
      fallback: ["#f3d2b8", "#5f9a3a"], floorFallback: "#7d8590" },
    { name: "Red Planet",    background: "images/background/bg6.jpg", floor: "images/floor/floor6.png",
      mirrorBackground: true,  mirrorFloor: true, floorSurface: 0.09, requiredSkins: 5,
      fallback: ["#4a8f5e", "#c46f2e"], floorFallback: "#a9532b" },
];

// The 5 dino skins. Each sheet (images/dino/dinoN.png) has 3 rows: run, jump, dead.
// The run row holds 6 hand-picked stride frames, all aligned on the dino's torso so the body
// stays steady and only the legs move. The torso sits at the horizontal centre of every cell.
//   price     : gold needed to buy it (Dino 1 is free and owned from the start)
//   frames    : how many frames each row uses
//   drawH     : drawn height (logical px) of the dino in its run pose
//   cycleDist : ground distance (logical px) covered by ONE full run cycle (two steps). The legs are
//               driven by the distance the floor scrolls, so the feet do not slide: faster floor =
//               faster legs, Time power-up = slower legs. Smaller value = quicker legs.
//   hit       : hitbox in logical px (centred on the dino, standing on the ground)
//   shiftX    : nudges the picture horizontally against the hitbox
const DINO_SKINS = [
    { name: "Dino 1", label: "Green Rex",   price: 0,    sheet: "images/dino/dino1.png",
      cellW: 365, cellH: 186, frames: { run: 6, jump: 6, dead: 6 }, drawH: 112, cycleDist: 290, hit: { w: 64, h: 78 }, shiftX: 0, color: "#7fc83a" },
    { name: "Dino 2", label: "Sauropod",    price: 800,  sheet: "images/dino/dino2.png",
      cellW: 247, cellH: 177, frames: { run: 6, jump: 7, dead: 6 }, drawH: 120, cycleDist: 310, hit: { w: 58, h: 82 }, shiftX: 0, color: "#3f87b8" },
    { name: "Dino 3", label: "Stegosaurus", price: 850,  sheet: "images/dino/dino3.png",
      cellW: 347, cellH: 182, frames: { run: 6, jump: 6, dead: 6 }, drawH: 100, cycleDist: 260, hit: { w: 66, h: 68 }, shiftX: 0, color: "#3f8f8a" },
    { name: "Dino 4", label: "Triceratops", price: 900,  sheet: "images/dino/dino4.png",
      cellW: 350, cellH: 187, frames: { run: 6, jump: 6, dead: 6 }, drawH: 100, cycleDist: 260, hit: { w: 66, h: 70 }, shiftX: 0, color: "#4f9a8a" },
    { name: "Dino 5", label: "Purple Rex",  price: 1000, sheet: "images/dino/dino5.png",
      cellW: 401, cellH: 181, frames: { run: 6, jump: 6, dead: 6 }, drawH: 104, cycleDist: 270, hit: { w: 68, h: 74 }, shiftX: 0, color: "#6b5aa8" },
];

// Everything else (single images)
const ASSET_PATHS = {
    coin:      "images/coin/coin.png",             // 80 x 16 sprite sheet (5 frames)
    thorn:     "images/trap/thorn.png",            // TRAP sprite
    bomb:      "images/trap/bomb.png",             // BOMB sprite
    explosion: "images/effect/explosion.png",      // explosion sprite sheet (4 x 2 grid)
    spikes:    "images/trap/spikes.png",           // spikes along the bottom of a pit (tiled)
    bird:      "images/trap/bird.png",             // flying bird, 10 wing-flap frames in one row (288 x 247 each)
};

const BIRD_SHEET = { cellW: 288, cellH: 247, frames: 10 };

// Icons: lives, power-ups, Gold Pack and the 4 keys (chest sheets are listed in CHEST_TIERS)
const ICON_PATHS = {
    heart:       "images/item/heart.png",          // Red Heart pickup + a full life in the HUD
    heart_empty: "images/item/heart_empty.png",    // a lost life in the HUD
    time:        "images/item/time.png",           // Time power-up
    shield:      "images/item/shield.png",         // Shield power-up
    star:        "images/item/star.png",           // Star power-up (2x gold)
    surprise:    "images/item/surprise.png",       // Surprise Box
    goldpack:    "images/item/goldpack.png",       // Gold Pack (25 gold)
    key_wood:    "images/item/key_wood.png",
    key_silver:  "images/item/key_silver.png",
    key_gold:    "images/item/key_gold.png",
    key_diamond: "images/item/key_diamond.png",
};

// hit / pickup / heal reuse the existing files; point them at your own sounds if you like
const SOUND_PATHS = {
    // ---- sound effects ----
    jump:       "audio/jump.mp3",           // the dino jumps (30% volume)
    hit:        "audio/hit.mp3",            // the dino gets hurt (trap, bird, pit spikes)
    powerup:    "audio/powerup.mp3",        // collecting a power-up (heart, time, shield, star, surprise box, gold pack)
    chest:      "audio/chest.mp3",          // opening a chest in the Chest section
    spin:       "audio/spin-the-wheel.mp3", // spinning the wheel (3.53 s)
    spinCoin:   "audio/spin-coin.mp3",      // winning a coin reward on Spin the Wheel
    spinKey:    "audio/spin-key.mp3",       // winning a key / chest reward on Spin the Wheel
    spinZonk:   "audio/spin-zonk.mp3",      // landing on Zonk on Spin the Wheel
    coin:       "audio/coin.wav",           // coins and keys picked up during a run
    explosion:  "audio/explosion.mp3",      // bomb explosion (replaced audio asset)
    // ---- music ----
    lobbyMusic: "audio/lobby-backsound.mp3", // looping Lobby / Shop background music
    gameMusic:  "audio/game-backsound.mp3",  // looping In-Game background music
};

// Background music and sound effect volume levels (0..1).
const MUSIC_VOLUME = 0.35;
const MUSIC_DUCK_VOLUME = 0.07;             // lowered Lobby music volume while spinning & playing spin reward
const JUMP_VOLUME = 0.3;                    // jump sound effect volume (30%, reduced by 70%)


/* =============================================================================
   SECTION 3. SMALL HELPERS
   ============================================================================= */

const clamp  = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp   = (a, b, t) => a + (b - a) * t;
const rand   = (a, b) => a + Math.random() * (b - a);

/** Picks one entry of [{key, weight}] with probability proportional to weight. */
function pickWeighted(entries) {
    let total = 0;
    for (const e of entries) total += e.weight;
    let r = Math.random() * total;
    for (const e of entries) {
        r -= e.weight;
        if (r <= 0) return e.key;
    }
    return entries[entries.length - 1].key;   // floating point safety net
}

/** Axis-aligned rectangle overlap. Rects are {x, y, w, h}. */
function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Shrinks a box by the given fractions -> a forgiving hitbox. */
function insetRect(x, y, w, h, hit) {
    return {
        x: x + w * hit.left,
        y: y + h * hit.top,
        w: w * (1 - hit.left - hit.right),
        h: h * (1 - hit.top - hit.bottom),
    };
}


/* =============================================================================
   SECTION 4. ASSET LOADER  (never rejects, never throws)
   ============================================================================= */

const Assets = {
    backgrounds: [], floors: [], skins: [],
    coin: null, thorn: null, bomb: null, explosion: null, spikes: null, bird: null,
    icons: {},
    missing: [],
};

const isReady = (a) => !!(a && a.ok);

/** Resolves to {img, ok, src, w, h}. A missing/broken file gives ok:false instead of an error. */
function loadImage(src) {
    return new Promise((resolve) => {
        if (!src) { resolve({ img: null, ok: false, src: String(src), w: 0, h: 0 }); return; }
        let settled = false;
        const img = new Image();
        const finish = (ok) => {
            if (settled) return;
            settled = true;
            if (!ok) Assets.missing.push(src);
            resolve({ img, ok, src, w: ok ? img.naturalWidth : 0, h: ok ? img.naturalHeight : 0 });
        };
        img.onload  = () => finish(img.naturalWidth > 0 && img.naturalHeight > 0);
        img.onerror = () => finish(false);
        setTimeout(() => finish(false), 10000);      // give up on hanging requests
        img.src = src;
    });
}

async function loadAllAssets() {
    const jobs = [];
    MODES.forEach((m, i) => {
        jobs.push(loadImage(m.background).then((a) => { Assets.backgrounds[i] = a; }));
        jobs.push(loadImage(m.floor).then((a) => { Assets.floors[i] = a; }));
    });
    DINO_SKINS.forEach((s, i) => jobs.push(loadImage(s.sheet).then((a) => { Assets.skins[i] = a; })));
    for (const key of Object.keys(ASSET_PATHS)) {
        jobs.push(loadImage(ASSET_PATHS[key]).then((a) => { Assets[key] = a; }));
    }

    for (const key of Object.keys(ICON_PATHS)) {
        jobs.push(loadImage(ICON_PATHS[key]).then((a) => { Assets.icons[key] = a; }));
    }

    // Font: wait at most 1.5 s so being offline never blocks the game
    if (document.fonts && document.fonts.load) {
        jobs.push(Promise.race([
            document.fonts.load("28px Bungee").catch(() => {}),
            new Promise((r) => setTimeout(r, 1500)),
        ]));
    }
    await Promise.all(jobs);
    if (Assets.missing.length) console.warn("[assets] missing, using fallbacks:", Assets.missing);
}


/* =============================================================================
   SECTION 5. SOUND  (every call is wrapped: autoplay blocks or missing files are ignored)
   ============================================================================= */

function makeSound(src, volume = 1) {
    let audio = null;
    const vol = clamp(volume, 0, 1);
    try {
        audio = new Audio(src);
        audio.preload = "auto";
        audio.volume = vol;
    } catch (e) { audio = null; }
    let activeEnded = null;
    let fallbackTimer = 0;
    return {
        play(onEnded) {
            if (!audio) { if (onEnded) onEnded(); return; }
            try {
                if (activeEnded) {
                    audio.removeEventListener("ended", activeEnded);
                    activeEnded = null;
                }
                clearTimeout(fallbackTimer);
                if (onEnded) {
                    let done = false;
                    const finish = () => {
                        if (done) return;
                        done = true;
                        clearTimeout(fallbackTimer);
                        if (activeEnded) {
                            audio.removeEventListener("ended", activeEnded);
                            activeEnded = null;
                        }
                        onEnded();
                    };
                    activeEnded = finish;
                    audio.addEventListener("ended", finish, { once: true });
                    const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : 2000;
                    fallbackTimer = setTimeout(finish, d + 250);
                }
                audio.volume = vol;
                if (!audio.paused) audio.pause();
                audio.currentTime = 0;
                const p = audio.play();
                if (p && p.catch) p.catch(() => { if (activeEnded) activeEnded(); });
            } catch (e) {
                if (activeEnded) activeEnded();
            }
        },
    };
}

const Sounds = {
    jump:      makeSound(SOUND_PATHS.jump, JUMP_VOLUME),
    hit:       makeSound(SOUND_PATHS.hit),
    powerup:   makeSound(SOUND_PATHS.powerup),
    chest:     makeSound(SOUND_PATHS.chest),
    spin:      makeSound(SOUND_PATHS.spin),
    spinCoin:  makeSound(SOUND_PATHS.spinCoin),
    spinKey:   makeSound(SOUND_PATHS.spinKey),
    spinZonk:  makeSound(SOUND_PATHS.spinZonk),
    coin:      makeSound(SOUND_PATHS.coin),
    explosion: makeSound(SOUND_PATHS.explosion),
};


/**
 * Separate looping background music tracks for Lobby/Shop and In-Game.
 * Attempts immediate unmuted Lobby autoplay on load (DOMContentLoaded / window.load) with a
 * shared AudioContext; if strictly blocked by a cold-session gesture lock, starts muted playback
 * and runs rapid unmute retries + zero-latency fallback listeners without duplicating tracks.
 * Supports smooth ducking during Spin the Wheel and pauses while the tab is hidden.
 */
const Music = {
    tracks: { lobby: null, game: null },
    currentTrack: "lobby",
    unlocked: false,
    mutedFallback: false,
    ducked: false,
    volume: MUSIC_VOLUME,
    fadeRaf: 0,
    pendingTrack: null,
    audioCtx: null,
    retryTimers: [],
    lifecycleBound: false,
    unlockHandler: null,

    init() {
        const makeTrack = (src) => {
            try {
                const a = new Audio(src);
                a.loop = true;
                a.volume = MUSIC_VOLUME;
                a.preload = "auto";
                a.playsInline = true;
                return a;
            } catch (e) { return null; }
        };
        this.tracks.lobby = makeTrack(SOUND_PATHS.lobbyMusic);
        this.tracks.game = makeTrack(SOUND_PATHS.gameMusic);
        this.primeAudioContext();
        this.bindAutoplayLifecycle();
    },

    /** Creates and primes a shared AudioContext on load; connects tracks once running. */
    primeAudioContext() {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        if (!this.audioCtx) {
            try { this.audioCtx = new AudioCtx(); } catch (e) { this.audioCtx = null; return; }
        }
        if (this.audioCtx.state === "running") {
            this.connectTracksToContext();
            return;
        }
        try {
            const p = this.audioCtx.resume();
            if (p && p.then) {
                p.then(() => {
                    if (this.audioCtx && this.audioCtx.state === "running") this.connectTracksToContext();
                }).catch(() => { /* blocked until user gesture */ });
            }
        } catch (e) { /* ignore */ }
    },

    /** Routes audio tracks cleanly through the running AudioContext on http(s) origins. */
    connectTracksToContext() {
        if (location.protocol === "file:" || !this.audioCtx || this.audioCtx.state !== "running") return;
        for (const k of Object.keys(this.tracks)) {
            const a = this.tracks[k];
            if (!a || a._ctxConnected) continue;
            try {
                const src = this.audioCtx.createMediaElementSource(a);
                src.connect(this.audioCtx.destination);
                a._ctxConnected = true;
            } catch (e) {
                a._ctxConnected = true; // e.g., file:// CORS or already connected; leave native output
            }
        }
    },

    bindAutoplayLifecycle() {
        if (this.lifecycleBound) return;
        this.lifecycleBound = true;
        const onLifecycle = () => {
            if (this.unlocked || document.hidden) return;
            this.primeAudioContext();
            if (this.mutedFallback) this.tryUnmute();
            else this.start();
        };
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", onLifecycle, { once: true });
        }
        window.addEventListener("load", onLifecycle, { once: true });
    },

    stopAutoRetry() {
        while (this.retryTimers.length) clearTimeout(this.retryTimers.pop());
    },

    scheduleUnmuteRetries() {
        this.stopAutoRetry();
        if (this.unlocked || !this.mutedFallback) return;
        for (const delay of [100, 350, 800, 1500]) {
            this.retryTimers.push(setTimeout(() => {
                if (!this.unlocked && this.mutedFallback && !document.hidden) this.tryUnmute();
            }, delay));
        }
    },

    activeAudio() {
        return this.tracks[this.currentTrack] || null;
    },

    targetVolume() {
        return (this.currentTrack === "lobby" && this.ducked) ? MUSIC_DUCK_VOLUME : MUSIC_VOLUME;
    },

    applyVolume(v) {
        this.volume = clamp(v, 0, 1);
        const a = this.activeAudio();
        if (a) a.volume = this.volume;
    },

    rampTo(target, durationMs) {
        if (this.fadeRaf) { cancelAnimationFrame(this.fadeRaf); this.fadeRaf = 0; }
        const startVol = this.volume;
        if (!durationMs || Math.abs(target - startVol) < 0.005) {
            this.applyVolume(target);
            return;
        }
        const startTime = performance.now();
        const step = (now) => {
            const t = clamp((now - startTime) / durationMs, 0, 1);
            this.applyVolume(lerp(startVol, target, t));
            if (t < 1) this.fadeRaf = requestAnimationFrame(step);
            else this.fadeRaf = 0;
        };
        this.fadeRaf = requestAnimationFrame(step);
    },

    duck() {
        if (this.currentTrack !== "lobby") return;
        this.ducked = true;
        this.rampTo(MUSIC_DUCK_VOLUME, 140);
    },

    unduck() {
        this.ducked = false;
        this.rampTo(this.targetVolume(), 280);
    },

    setTrack(name, restart) {
        const prevName = this.currentTrack;
        if (prevName === name && !restart) {
            const cur = this.tracks[name];
            if (cur && !document.hidden) {
                if (this.mutedFallback) this.tryUnmute();
                else if (cur.paused && this.unlocked) this.playTrack(name);
            }
            return;
        }
        const prev = this.tracks[prevName];
        if (prev && prevName !== name) {
            if (!prev.paused) prev.pause();
            prev.muted = false;
        }
        if (name !== "lobby") this.ducked = false;
        this.currentTrack = name;
        if (this.fadeRaf) { cancelAnimationFrame(this.fadeRaf); this.fadeRaf = 0; }
        this.applyVolume(this.targetVolume());
        const next = this.tracks[name];
        if (next && restart) {
            try { next.currentTime = 0; } catch (e) { /* ignore */ }
        }
        if (!document.hidden && (this.unlocked || name === "game")) this.playTrack(name);
    },

    playTrack(name) {
        const a = this.tracks[name];
        if (!a || document.hidden) return;
        this.primeAudioContext();
        a.muted = false;
        a.volume = this.targetVolume();
        this.volume = a.volume;
        if (!a.paused) {
            this.unlocked = true;
            this.mutedFallback = false;
            this.stopAutoRetry();
            this.disarmUnlock();
            return;
        }
        if (this.pendingTrack === name) return;
        this.pendingTrack = name;
        try {
            const p = a.play();
            if (p && p.then) {
                p.then(() => {
                    if (this.pendingTrack === name) this.pendingTrack = null;
                    if (this.currentTrack !== name || document.hidden) { a.pause(); return; }
                    if (!a.muted && !a.paused) {
                        this.unlocked = true;
                        this.mutedFallback = false;
                        this.stopAutoRetry();
                        this.disarmUnlock();
                    }
                }).catch(() => {
                    if (this.pendingTrack === name) this.pendingTrack = null;
                    this.startMutedFallback(name);
                });
            } else {
                this.pendingTrack = null;
                this.unlocked = true;
                this.mutedFallback = false;
                this.stopAutoRetry();
                this.disarmUnlock();
            }
        } catch (e) {
            this.pendingTrack = null;
            this.startMutedFallback(name);
        }
    },

    /** Starts muted playback immediately when unmuted autoplay is strictly blocked, then schedules unmute retries. */
    startMutedFallback(name) {
        if (this.unlocked || this.currentTrack !== name || document.hidden) return;
        const a = this.tracks[name];
        if (!a) return;
        this.armUnlock();
        if (!a.paused && a.muted) {
            this.mutedFallback = true;
            this.scheduleUnmuteRetries();
            return;
        }
        try {
            a.muted = true;
            a.volume = this.targetVolume();
            const mp = a.play();
            if (mp && mp.then) {
                mp.then(() => {
                    if (this.currentTrack !== name || document.hidden) { a.pause(); a.muted = false; return; }
                    this.mutedFallback = true;
                    this.scheduleUnmuteRetries();
                }).catch(() => { /* wait for fallback gesture listener */ });
            } else {
                this.mutedFallback = true;
                this.scheduleUnmuteRetries();
            }
        } catch (e) { /* ignore */ }
    },

    /** Attempts to unmute a track started via muted fallback without restarting it from zero. */
    tryUnmute() {
        if (this.unlocked || document.hidden) return;
        const name = this.currentTrack;
        const a = this.tracks[name];
        if (!a) return;
        this.primeAudioContext();
        if (a.paused && !this.mutedFallback) {
            this.playTrack(name);
            return;
        }
        try {
            a.muted = false;
            a.volume = this.targetVolume();
            this.volume = a.volume;
            const p = a.play();
            if (p && p.then) {
                p.then(() => {
                    if (this.currentTrack !== name || document.hidden) { a.pause(); return; }
                    if (!a.paused && !a.muted) {
                        this.unlocked = true;
                        this.mutedFallback = false;
                        this.stopAutoRetry();
                        this.disarmUnlock();
                    }
                }).catch(() => {
                    if (this.currentTrack === name && !document.hidden) {
                        a.muted = true;
                        try { const rp = a.play(); if (rp && rp.catch) rp.catch(() => {}); } catch (e) { /* ignore */ }
                    }
                });
            } else if (!a.paused && !a.muted) {
                this.unlocked = true;
                this.mutedFallback = false;
                this.stopAutoRetry();
                this.disarmUnlock();
            }
        } catch (e) {
            a.muted = true;
        }
    },

    start() {
        if (!this.unlocked) this.armUnlock();
        if (this.mutedFallback) this.tryUnmute();
        else this.playTrack(this.currentTrack);
    },

    pause() {
        this.pendingTrack = null;
        this.stopAutoRetry();
        for (const k of Object.keys(this.tracks)) {
            const a = this.tracks[k];
            if (a && !a.paused) a.pause();
        }
    },

    resume() {
        if (!this.unlocked || document.hidden) return;
        const a = this.activeAudio();
        if (a && a.paused) this.playTrack(this.currentTrack);
    },

    armUnlock() {
        if (this.unlockHandler || this.unlocked) return;
        this.unlockHandler = () => {
            this.primeAudioContext();
            if (this.mutedFallback) this.tryUnmute();
            else this.playTrack(this.currentTrack);
        };
        for (const evt of ["pointerdown", "click", "keydown", "touchstart", "mousemove", "focus"]) {
            window.addEventListener(evt, this.unlockHandler);
        }
    },

    disarmUnlock() {
        if (!this.unlockHandler) return;
        for (const evt of ["pointerdown", "click", "keydown", "touchstart", "mousemove", "focus"]) {
            window.removeEventListener(evt, this.unlockHandler);
        }
        this.unlockHandler = null;
    },
};


/* =============================================================================
   SECTION 6. SAVE DATA  (gold, owned skins, equipped skin, best score)
   ============================================================================= */

const SAVE_KEY = "dinoRunSave2";

const emptyCounts = () => { const o = {}; for (const t of CHEST_TIERS) o[t.id] = 0; return o; };

const Save = {
    data: { gold: 0, owned: DINO_SKINS.map((_, i) => i === 0), equipped: 0, best: 0, keys: emptyCounts() },

    /** Reads localStorage and repairs anything that looks wrong (never throws). */
    load() {
        let raw = null;
        try { raw = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { raw = null; }
        const d = this.data;
        const count = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
        if (raw && typeof raw === "object") {
            d.gold = count(raw.gold);
            d.best = count(raw.best);
            if (Array.isArray(raw.owned)) d.owned = DINO_SKINS.map((_, i) => i === 0 ? true : raw.owned[i] === true);
            d.equipped = Number.isInteger(raw.equipped) ? raw.equipped : 0;
            d.keys = emptyCounts();
            for (const t of CHEST_TIERS) d.keys[t.id] = count(raw.keys && raw.keys[t.id]);
        } else {
            try { d.best = Number(localStorage.getItem("dinoRunBest")) || 0; } catch (e) { d.best = 0; }   // old version
        }
        d.owned[0] = true;                                                    // Dino 1 is always owned
        if (!(d.equipped >= 0 && d.equipped < DINO_SKINS.length && d.owned[d.equipped])) d.equipped = 0;
    },

    save() {
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
    },

    ownedCount() { return this.data.owned.filter(Boolean).length; },
    totalKeys() { return CHEST_TIERS.reduce((n, t) => n + this.data.keys[t.id], 0); },
};

const isModeUnlocked = (i) => Save.ownedCount() >= MODES[i].requiredSkins;


/* =============================================================================
   SECTION 7. GAME STATE
   ============================================================================= */

const STATE = { LOADING: "LOADING", LOBBY: "LOBBY", SHOP: "SHOP", SKIN: "SKIN", PLAYING: "PLAYING", GAME_OVER: "GAME_OVER" };

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

// Logical view size (set in resizeCanvas) and the pixel scale to the real canvas
const view = { w: 1280, h: VIEW_BASE, sx: 1, sy: 1 };

const G = {
    state: STATE.LOADING,
    selectedMode: 0,        // highlighted in the lobby (can change only in LOBBY)
    mode: 0,                // locked-in mode of the current run (used while PLAYING / GAME_OVER)
    time: 0,                // running clock for animations
    speed: INITIAL_SPEED,
    distance: 0,            // in "M" (meters)
    coins: 0,               // coins collected in this run
    scroll: { bg: 0, floor: 0 },
    player: null,
    hazards: [],            // traps, bombs and birds
    pits: [],               // holes in the floor
    coinItems: [],
    effects: [],
    spawnDist: 0,           // world px left until the next spawn event
    curEvent: null,         // the event that was spawned last
    plan: null,             // the next event (planned early so spacing can use its width)
    lastHazard: null,
    sameCount: 0,
    shake: { t: 0, mag: 0 },
    // game over bookkeeping
    deathCause: null,
    deadTime: 0,
    gameOverTimer: 0,
    panelShown: false,
    inputLock: 0,
    finalScore: 0,
    // v4: lives, power-ups, items
    lives: LIVES.START,
    runTime: 0,             // real seconds since the run started (drives the item cooldowns)
    runKeys: {},            // keys picked up this run, per tier
    timeScale: 1,           // world speed multiplier (the Time power-up eases it to POWERUP.TIME_SCALE)
    fx: { time: 0, shield: 0, star: 0 },   // seconds left of each active power-up
    items: [],              // rare pickups in the world
    popups: [],             // floating "+25" texts
    toast: { text: "", t: 0 },
    itemLast: {},           // per item kind: runTime of its last spawn
    lastItemTime: 0,        // runTime of the last item of any kind
};

function newPlayer() {
    return { x: 200, height: 0, vy: 0, grounded: true, falling: false, animTime: 0, runPhase: 0, jumpTime: 0, coyote: 0, jumpBuffer: 0, invuln: 0 };
}
G.player = newPlayer();

const skin = () => DINO_SKINS[Save.data.equipped];

function currentMode() {
    const m = (G.state === STATE.LOBBY || G.state === STATE.SHOP || G.state === STATE.SKIN) ? G.selectedMode : G.mode;
    return clamp(m | 0, 0, MODES.length - 1);
}

/** y of the walking surface (the line the dino and the obstacles stand on). */
const groundY = () => view.h - FLOOR_H * (1 - MODES[currentMode()].floorSurface);


/* =============================================================================
   SECTION 8. CANVAS SIZING
   ============================================================================= */

function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.floor(window.innerWidth));
    const ch = Math.max(1, Math.floor(window.innerHeight));
    canvas.width  = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);

    // Landscape: fixed logical height, wider view. Portrait: fixed logical width, taller view.
    const aspect = cw / ch;
    if (aspect >= 1) {
        view.h = VIEW_BASE;
        view.w = clamp(VIEW_BASE * aspect, VIEW_BASE, 2400);
    } else {
        view.w = VIEW_BASE;
        view.h = clamp(VIEW_BASE / aspect, VIEW_BASE, 1800);
    }
    view.sx = canvas.width / view.w;
    view.sy = canvas.height / view.h;
    G.player.x = clamp(view.w * PLAYER.xRatio, PLAYER.minX, PLAYER.maxX);
    if (G.state === STATE.SHOP && UI.el && UI.el.wheelRotor) UI.layoutWheel();
}


/* =============================================================================
   SECTION 9. RUN LIFECYCLE   LOBBY -> PLAYING -> GAME_OVER  (+ SHOP)
   ============================================================================= */

/** Clears everything belonging to one run. */
function resetRun() {
    G.speed = INITIAL_SPEED;
    G.distance = 0;
    G.coins = 0;
    G.scroll.bg = 0;
    G.scroll.floor = 0;
    const x = G.player.x;
    G.player = newPlayer();
    G.player.x = x;
    G.hazards.length = 0;
    G.pits.length = 0;
    G.coinItems.length = 0;
    G.effects.length = 0;
    G.spawnDist = SPAWN.INITIAL_CLEAR_DISTANCE;
    G.lastHazard = null;
    G.sameCount = 0;
    G.curEvent = { type: "none", dangerHalf: 0, coinHalf: 0 };
    G.plan = planEvent();
    G.shake.t = 0;
    G.shake.mag = 0;
    G.deathCause = null;
    G.deadTime = 0;
    G.gameOverTimer = 0;
    G.panelShown = false;
    G.inputLock = 0;
    G.finalScore = 0;
    G.lives = LIVES.START;
    G.runTime = 0;
    G.runKeys = emptyCounts();
    G.timeScale = 1;
    G.fx.time = 0; G.fx.shield = 0; G.fx.star = 0;
    G.items.length = 0;
    G.popups.length = 0;
    G.toast.text = ""; G.toast.t = 0;
    G.itemLast = {};
    G.lastItemTime = 0;
}

/** Locks in a mode, resets the run and starts playing. */
function beginRun(modeIndex) {
    const fromLobby = G.state !== STATE.GAME_OVER;
    G.mode = clamp(modeIndex | 0, 0, MODES.length - 1);
    resetRun();
    G.state = STATE.PLAYING;
    Music.setTrack("game", fromLobby);
    UI.showLobby(false);
    UI.showShop(false);
    UI.showSkin(false);
    UI.showGameOver(false);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
}

/** START (from the lobby). Ignored in any other state, and for a locked mode. */
function startRun() {
    if (G.state !== STATE.LOBBY) return;
    if (!isModeUnlocked(G.selectedMode)) {                  // a locked mode can never start
        UI.lobbyMessage(UI.lockText(G.selectedMode));
        return;
    }
    beginRun(G.selectedMode);
}

/** Retry (from the game over panel): same mode, clean state. */
function retryRun() {
    if (G.state !== STATE.GAME_OVER) return;
    beginRun(G.mode);
}

/** Back to the lobby to pick another mode. */
function goToLobby() {
    if (G.state !== STATE.GAME_OVER) return;
    resetRun();
    G.selectedMode = isModeUnlocked(G.mode) ? G.mode : 0;
    G.state = STATE.LOBBY;
    Music.setTrack("lobby", false);
    UI.showGameOver(false);
    UI.showLobby(true);
}

function openShop() {
    if (G.state !== STATE.LOBBY) return;
    G.state = STATE.SHOP;
    Music.setTrack("lobby", false);
    UI.showLobby(false);
    UI.showShop(true);
}

function closeShop() {
    if (G.state !== STATE.SHOP || UI.spinning) return;       // cannot leave while the wheel is turning
    UI.spinSeq++;
    Music.unduck();
    G.state = STATE.LOBBY;
    if (!isModeUnlocked(G.selectedMode)) G.selectedMode = 0;
    UI.showShop(false);
    UI.showLobby(true);
    UI.focusShopButton();
}

function openSkin() {
    if (G.state !== STATE.LOBBY) return;
    G.state = STATE.SKIN;
    Music.setTrack("lobby", false);
    UI.showLobby(false);
    UI.showSkin(true);
}

function closeSkin() {
    if (G.state !== STATE.SKIN) return;
    G.state = STATE.LOBBY;
    if (!isModeUnlocked(G.selectedMode)) G.selectedMode = 0;
    UI.showSkin(false);
    UI.showLobby(true);
    UI.focusSkinButton();
}

/**
 * Opens the chest of a tier. Only the matching KEY is needed (no chest has to be collected):
 * the key is used up and the gold reward is saved at once. (The Star multiplier only applies to
 * gold collected while running.)
 */
function openChest(tierId) {
    const t = CHEST_TIERS.find((c) => c.id === tierId);
    if (!t) return { ok: false, reason: "unknown" };
    const d = Save.data;
    if (d.keys[tierId] < 1) return { ok: false, reason: "nokey" };
    const reward = t.reward[0] + Math.floor(Math.random() * (t.reward[1] - t.reward[0] + 1));
    d.keys[tierId]--;
    d.gold += reward;
    Save.save();
    return { ok: true, reward };
}

/* ----- Spin the Wheel (core) ----- */

// chances in tenths of a percent, so 4.5% and 0.5% are exact whole numbers (they add up to 1000)
const SPIN_UNITS = SPIN.slices.map((sl) => Math.round(sl.chance * 10));
const SPIN_TOTAL = SPIN_UNITS.reduce((a, b) => a + b, 0);
if (SPIN_TOTAL !== 1000) console.error("[spin] the chances must add up to 100%, they add up to", SPIN_TOTAL / 10);

/** Draws the winning slice with the exact chances. `rand` is Math.random unless a test passes its own. */
function rollSpin(rand) {
    const r = rand || Math.random;
    let x = Math.floor(r() * SPIN_TOTAL);
    for (let i = 0; i < SPIN_UNITS.length; i++) {
        x -= SPIN_UNITS[i];
        if (x < 0) return i;
    }
    return SPIN_UNITS.length - 1;                      // safety net (only if rand() returned 1)
}

/** One spin: deducts SPIN.cost (50 gold), draws the slice and pays the reward (saved at once). */
function spinOnce(rand) {
    if (Save.data.gold < SPIN.cost) return { ok: false, reason: "nogold" };
    Save.data.gold -= SPIN.cost;
    const index = rollSpin(rand);
    const slice = SPIN.slices[index];
    let gold = 0;
    let keyTier = null;
    if (slice.type === "coins") gold = slice.amount;
    else if (slice.type === "chest") {
        const t = CHEST_TIERS.find((c) => c.id === slice.tier);
        gold = t.reward[0] + Math.floor(Math.random() * (t.reward[1] - t.reward[0] + 1));
    } else if (slice.type === "key") {
        keyTier = slice.tier;
        Save.data.keys[keyTier] = (Save.data.keys[keyTier] || 0) + 1;
    }
    if (gold > 0) Save.data.gold += gold;
    Save.save();
    return { ok: true, index, slice, gold, keyTier };
}

/** Called when the dino touches a trap / bomb / bird, or drops onto the pit spikes. */
function triggerGameOver(cause, hazard) {
    if (G.state !== STATE.PLAYING) return;     // never fires twice
    G.state = STATE.GAME_OVER;
    G.deathCause = cause;
    G.lives = 0;
    G.deadTime = 0;
    G.finalScore = Math.floor(G.distance);
    G.panelShown = false;
    G.inputLock = RETRY_INPUT_LOCK;

    if (G.finalScore > Save.data.best) Save.data.best = G.finalScore;
    Save.save();                               // gold collected during the run is stored now

    if (cause === "bomb") {
        const cx = hazard.x + hazard.w / 2;
        const cy = groundY() + hazard.def.sink - hazard.h / 2;
        spawnExplosion(cx, cy);
        removeFromArray(G.hazards, hazard);    // the bomb is gone, only the blast remains
        Sounds.explosion.play();               // bomb uses explosion sound only (no hit sound)
        G.gameOverTimer = GAME_OVER_DELAY_BOMB;
    } else {
        Sounds.hit.play();
        G.shake.t = 0.18; G.shake.mag = 6;
        G.gameOverTimer = GAME_OVER_DELAY_OTHER;
    }
}

function removeFromArray(arr, item) {
    const i = arr.indexOf(item);
    if (i >= 0) arr.splice(i, 1);
}


/* =============================================================================
   SECTION 10. SPEED + PLAYER
   ============================================================================= */

/** Smooth acceleration: starts at ACCELERATION_RATE and eases to 0 near MAX_SPEED. */
function updateSpeed(h) {
    const t = clamp((G.speed - INITIAL_SPEED) / (MAX_SPEED - INITIAL_SPEED), 0, 1);
    const ease = Math.max(0.08, 1 - t * t);          // never fully 0, so MAX is reachable
    G.speed = Math.min(MAX_SPEED, G.speed + ACCELERATION_RATE * ease * h);
}

/** 0 at INITIAL_SPEED, 1 at MAX_SPEED. */
const speedProgress = () => clamp((G.speed - INITIAL_SPEED) / (MAX_SPEED - INITIAL_SPEED), 0, 1);

function queueJump() {
    if (G.state === STATE.PLAYING) G.player.jumpBuffer = JUMP_BUFFER_TIME;
}

function doJump() {
    const p = G.player;
    p.vy = JUMP_VELOCITY;
    p.grounded = false;
    p.falling = false;
    p.jumpTime = 0;
    p.coyote = 0;
    p.jumpBuffer = 0;
    Sounds.jump.play();
}

/** The pit the dino's centre is over (deeper than the lip), or null. */
function pitUnderPlayer() {
    const cx = G.player.x;
    for (const pit of G.pits) {
        if (cx > pit.x + PIT.LIP && cx < pit.x + pit.w - PIT.LIP) return pit;
    }
    return null;
}

/** Player height (negative = below the floor) at which the feet reach the spikes. */
const spikeKillHeight = () => -(view.h - PIT.SPIKE_H + 6 - groundY());

function updatePlayer(h) {
    const p = G.player;
    p.animTime += h;
    p.invuln = Math.max(0, p.invuln - h);          // i-frames run down
    p.coyote = p.grounded ? COYOTE_TIME : Math.max(0, p.coyote - h);
    p.jumpBuffer = Math.max(0, p.jumpBuffer - h);

    // Walked off the edge of the floor into a pit
    if (p.grounded && pitUnderPlayer()) { p.grounded = false; p.falling = true; p.vy = 0; }

    // A buffered jump fires when on the ground, or just after leaving it (coyote time)
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) doJump();

    if (!p.grounded) {
        p.jumpTime += h;
        const prev = p.height;
        p.height += p.vy * h - 0.5 * GRAVITY * h * h;
        p.vy -= GRAVITY * h;
        if (p.height <= 0) {
            if (prev >= 0 && !pitUnderPlayer()) {          // came down on solid floor
                p.height = 0;
                p.vy = 0;
                p.grounded = true;
                p.falling = false;
                if (p.jumpBuffer > 0) doJump();            // buffered jump fires on touchdown
            } else {                                       // over a pit (or already below the floor): keep falling
                p.falling = true;
                if (p.height <= spikeKillHeight()) onSpikes();
            }
        }
    }
}

/** Dino hitbox: fixed per skin, centred on the player's x, feet on the ground. */
function playerRect() {
    const hb = skin().hit;
    const bottom = groundY() - G.player.height;
    return { x: G.player.x - hb.w / 2, y: bottom - hb.h, w: hb.w, h: hb.h };
}


/* =============================================================================
   SECTION 11. SPAWNER  (weighted, spaced by speed, always playable)
   ============================================================================= */

/**
 * Smallest allowed centre-to-centre distance between two narrow hazards at the current
 * speed. Time in the air is AIR_TIME, plus a safety time (landing + reaction), so after
 * a jump the player always has room to land and jump again.
 */
function getMinGap() {
    const safety = lerp(SPAWN.SAFETY_TIME_START, SPAWN.SAFETY_TIME_END, speedProgress());
    return G.speed * (AIR_TIME + safety);
}

/**
 * Plans the next spawn event and measures how much room it needs on each side:
 *   dangerHalf : half width of the deadly part (trap, bomb, bird, pit incl. lip)
 *   coinHalf   : half width of the coins that come with it (kept off neighbours)
 */
function planEvent() {
    const itemEvent = planItemEvent();            // a rare item takes this slot now and then
    if (itemEvent) return itemEvent;
    // Weighted choice; pits and birds only after a gentle start; no 3 identical hazards in a row
    const entries = [];
    for (const key of Object.keys(SPAWN.WEIGHTS)) {
        if (key === "pit" && G.distance < SPAWN.PIT_MIN_DISTANCE) continue;
        if (key === "bird" && G.distance < SPAWN.BIRD_MIN_DISTANCE) continue;
        const isHazard = key === "thorn" || key === "bomb" || key === "pit" || key === "bird";
        if (isHazard && G.lastHazard === key && G.sameCount >= SPAWN.MAX_SAME_HAZARD_IN_ROW) continue;
        entries.push({ key, weight: SPAWN.WEIGHTS[key] });
    }
    const type = pickWeighted(entries);
    const ev = { type, dangerHalf: 0, coinHalf: 0, arc: false };

    if (type === "thorn" || type === "bomb") {
        ev.dangerHalf = HAZARD_TYPES[type].width / 2;
        ev.arc = Math.random() < SPAWN.COIN_ARC_CHANCE;
        ev.coinHalf = ev.arc ? SPAWN.ARC_HALF_WIDTH : ev.dangerHalf;
    } else if (type === "pit") {
        // Pit width scales with the distance covered in one jump -> jumpable at any speed
        ev.w = clamp(G.speed * AIR_TIME * rand(PIT.WIDTH_MIN_FRAC, PIT.WIDTH_MAX_FRAC), PIT.MIN_W, PIT.MAX_W);
        ev.dangerHalf = ev.w / 2 + PIT.LIP;
        ev.arc = Math.random() < SPAWN.PIT_COIN_ARC_CHANCE;
        ev.coinHalf = ev.arc ? ev.w / 2 + 60 : ev.dangerHalf;
    } else if (type === "bird") {
        ev.lane = pickWeighted(Object.keys(BIRD.lanes).map((k) => ({ key: k, weight: BIRD.laneWeights[k] })));
        ev.dangerHalf = SPAWN.NARROW_HALF;
        ev.coinHalf = ev.lane === "high" ? SPAWN.ROW_HALF_WIDTH : ev.dangerHalf;   // high bird: coins to collect underneath
    } else if (type === "coinRow") {
        ev.coinHalf = SPAWN.ROW_HALF_WIDTH;
    } else {                                                                       // coinArc
        ev.coinHalf = SPAWN.ARC_HALF_WIDTH;
    }

    if (type === "thorn" || type === "bomb" || type === "pit" || type === "bird") {
        if (G.lastHazard === type) G.sameCount++; else { G.lastHazard = type; G.sameCount = 1; }
    }
    return ev;
}

/** Centre-to-centre distance to leave between two consecutive events. */
function requiredGap(prev, next) {
    const edgeGap = Math.max(getMinGap() - 2 * SPAWN.NARROW_HALF, 200);   // free floor between danger zones
    // a bird flies faster than the floor scrolls, so it closes in on whatever came before it
    // on its way to the dino: add that distance back so the real gap is still the planned one
    const catchUp = next.type === "bird" ? BIRD.speedBonus * (view.w + SPAWN.MARGIN + SPAWN.ARC_HALF_WIDTH - G.player.x) : 0;
    const byDanger = prev.dangerHalf + next.dangerHalf + edgeGap + catchUp;
    const byCoins = prev.coinHalf + next.coinHalf + 50;                   // coins never overlap a neighbour
    return Math.max(byDanger, byCoins);
}

/** Counts down the distance travelled and fires a spawn event when it reaches 0. */
function updateSpawner(dx) {
    G.spawnDist -= dx;
    if (G.spawnDist <= 0) {
        const ev = G.plan;
        spawnEvent(ev);
        G.curEvent = ev;
        G.plan = planEvent();
        G.spawnDist = requiredGap(ev, G.plan) * rand(SPAWN.GAP_RANDOM_MIN, SPAWN.GAP_RANDOM_MAX);
    }
}

/** Puts a planned event into the world, just off the right edge of the screen. */
function spawnEvent(ev) {
    // Every event is centred on the SAME spawn line. (If the centre depended on the width of the coin
    // arc, two neighbouring events would end up closer than planned and the spacing would not be fair.)
    const cx = view.w + SPAWN.MARGIN + SPAWN.ARC_HALF_WIDTH;
    if (ev.type === "thorn" || ev.type === "bomb") {
        addHazard(ev.type, cx);
        if (ev.arc) addCoinArc(cx, SPAWN.ARC_COINS, SPAWN.ARC_SPACING, SPAWN.ARC_BASE_H, SPAWN.ARC_PEAK_H);
    } else if (ev.type === "pit") {
        addPit(cx, ev.w);
        if (ev.arc) {
            const n = SPAWN.ARC_COINS;
            addCoinArc(cx, n, (ev.w + 80) / (n - 1), SPAWN.ARC_BASE_H, SPAWN.ARC_PEAK_H);   // arc follows the jump over the pit
        }
    } else if (ev.type === "bird") {
        addBird(ev.lane, cx);
        if (ev.lane === "high") addCoinRow(cx, SPAWN.ROW_COINS, SPAWN.ROW_SPACING, SPAWN.ROW_H);   // reward for running under it
    } else if (ev.type === "coinRow") {
        addCoinRow(cx, SPAWN.ROW_COINS, SPAWN.ROW_SPACING, SPAWN.ROW_H);
    } else if (ev.type === "coinArc") {
        addCoinArc(cx, SPAWN.ARC_COINS, SPAWN.ARC_SPACING, SPAWN.ARC_BASE_H, SPAWN.ARC_PEAK_H);
    } else if (ev.type === "item") {
        addItem(ev.kind, ev.tier, cx, ev.air ? ITEMS.AIR_H : ITEMS.GROUND_H);
    }
}

/**
 * Decides whether the next spawn slot holds a rare item. Items are rare on purpose:
 * a global cooldown, a per-kind cooldown and a low weight (see ITEMS). Returns null most of the time.
 */
function planItemEvent() {
    if (G.runTime < ITEMS.FIRST_ITEM_TIME) return null;
    if (G.runTime - G.lastItemTime < ITEMS.GLOBAL_COOLDOWN) return null;
    if (Math.random() >= ITEMS.EVENT_CHANCE) return null;
    const entries = [];
    for (const kind of Object.keys(ITEMS.TYPES)) {
        const t = ITEMS.TYPES[kind];
        const last = G.itemLast[kind] === undefined ? -1e9 : G.itemLast[kind];
        if (G.runTime - last < t.cooldown) continue;
        let w = t.weight;
        if (kind === "heart") w *= G.lives < LIVES.MAX ? 1.8 : 0.4;    // a heart is likelier when you are hurt
        entries.push({ key: kind, weight: w });
    }
    if (!entries.length) return null;
    const kind = pickWeighted(entries);
    G.itemLast[kind] = G.runTime;
    G.lastItemTime = G.runTime;
    const ev = { type: "item", kind, tier: null, air: Math.random() < ITEMS.AIR_CHANCE, dangerHalf: 0, coinHalf: 90, arc: false };
    if (kind === "key") {
        ev.tier = pickWeighted(CHEST_TIERS.map((t) => ({ key: t.id, weight: t.dropWeight })));
    }
    return ev;
}

/** height = centre of the item above the ground line */
function addItem(kind, tier, x, height) {
    G.items.push({ kind, tier: tier || null, x, h: height, phase: Math.random() * Math.PI * 2 });
}

function addHazard(typeKey, cx) {
    const def = HAZARD_TYPES[typeKey];
    const asset = Assets[def.asset];
    const aspect = isReady(asset) ? asset.h / asset.w : def.aspect;
    const w = def.width;
    const h = Math.round(w * aspect);
    G.hazards.push({ type: typeKey, def, x: cx - w / 2, w, h });
}

function addBird(lane, cx) {
    const frame = BIRD_SHEET;
    const w = BIRD.drawW;
    const h = Math.round(w * frame.cellH / frame.cellW);
    G.hazards.push({
        type: "bird", flying: true, lane, laneH: BIRD.lanes[lane], speedMul: 1 + BIRD.speedBonus,
        phase: Math.random() * Math.PI * 2, x: cx - w / 2, w, h,
    });
}

function addPit(cx, w) {
    G.pits.push({ x: cx - w / 2, w });
}

/** height = centre of the coin above the ground line */
function addCoin(x, height) {
    G.coinItems.push({ x, h: height, phase: Math.random() * 0.5 });
}

function addCoinRow(cx, n, spacing, height) {
    const start = cx - ((n - 1) * spacing) / 2;
    for (let i = 0; i < n; i++) addCoin(start + i * spacing, height);
}

function addCoinArc(cx, n, spacing, baseH, peakH) {
    for (let i = 0; i < n; i++) {
        const u = n === 1 ? 0.5 : i / (n - 1);             // 0..1 along the arc
        const x = cx + (u - 0.5) * (n - 1) * spacing;
        const height = baseH + peakH * (1 - Math.pow(2 * u - 1, 2));
        addCoin(x, height);
    }
}


/* =============================================================================
   SECTION 11b. LIVES + POWER-UPS + PICKUPS
   ============================================================================= */

const POWERUP_NAMES = { time: "Time Slow", shield: "Shield", star: "Star x2 Gold", heart: "Red Heart" };
const tierName = (id) => id.charAt(0).toUpperCase() + id.slice(1);

const goldMult = () => (G.fx.star > 0 ? POWERUP.STAR_MULTIPLIER : 1);

function addPopup(text, x, y, color) {
    G.popups.push({ text, x, y, t: 0, life: 0.9, color: color || "#ffffff" });
}

function showToast(text) {
    G.toast.text = text;
    G.toast.t = 2.2;
}

/** Adds gold to the wallet (Star doubles it). Returns the amount really added. */
function addGold(base, x, y) {
    const g = Math.round(base * goldMult());
    Save.data.gold += g;
    if (x !== undefined) addPopup("+" + g, x, y, g >= 25 ? "#ffd84a" : "#ffffff");
    return g;
}

/** Starts a power-up and returns the text for the toast. Same kind again = timer refilled. */
function applyPowerup(kind, x, y) {
    if (kind === "time") { G.fx.time = POWERUP.TIME_DURATION; return "Time Slow " + POWERUP.TIME_DURATION + "s"; }
    if (kind === "shield") { G.fx.shield = POWERUP.SHIELD_DURATION; return "Shield " + POWERUP.SHIELD_DURATION + "s"; }
    if (kind === "star") { G.fx.star = POWERUP.STAR_DURATION; return "Star: 2x Gold " + POWERUP.STAR_DURATION + "s"; }
    if (G.lives < LIVES.MAX) {                          // heart
        G.lives++;
        addPopup("+1 HEART", x, y, "#ff5a6a");
        return "+1 HEART";
    }
    const g = addGold(POWERUP.HEART_FULL_BONUS_GOLD, x, y);   // already 3/3: bonus gold instead
    return "Full health! +" + g + " gold";
}

function collectItem(it) {
    const px = G.player.x, py = groundY() - G.player.height - skin().hit.h - 10;
    let msg = "";
    if (it.kind === "heart") msg = applyPowerup("heart", px, py);
    else if (it.kind === "time" || it.kind === "shield" || it.kind === "star") msg = applyPowerup(it.kind, px, py);
    else if (it.kind === "surprise") {
        const pool = POWERUP.SURPRISE_POOL;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        msg = "Surprise! " + applyPowerup(pick, px, py);
        G.lastSurprise = pick;
    } else if (it.kind === "goldpack") {
        const g = addGold(POWERUP.GOLD_PACK_GOLD, px, py);
        msg = "Gold Pack +" + g;
        Save.save();                                       // gold packs are written to localStorage at once
    } else if (it.kind === "key") {
        Save.data.keys[it.tier]++;
        G.runKeys[it.tier]++;
        msg = tierName(it.tier) + " Key found!";
        Save.save();
    }
    if (msg) showToast(msg);
    // power-ups (heart, time, shield, star, surprise box, gold pack) play power-up sound; keys play coin sound
    const isPowerup = it.kind === "heart" || it.kind === "time" || it.kind === "shield" || it.kind === "star" || it.kind === "surprise" || it.kind === "goldpack";
    (isPowerup ? Sounds.powerup : Sounds.coin).play();
}

/** Counts the power-up timers down and eases the world speed for the Time power-up. */
function updatePowerups(h) {
    for (const k of Object.keys(G.fx)) if (G.fx[k] > 0) G.fx[k] = Math.max(0, G.fx[k] - h);
    const target = G.fx.time > 0 ? POWERUP.TIME_SCALE : 1;
    G.timeScale += (target - G.timeScale) * Math.min(1, POWERUP.TIME_EASE * h);
    if (Math.abs(target - G.timeScale) < 0.002) G.timeScale = target;
}

/** A bomb blows up (effect only): used when it hurts you or when the shield absorbs it. */
function blowUpBomb(hz) {
    const cx = hz.x + hz.w / 2;
    const cy = groundY() + hz.def.sink - hz.h / 2;
    spawnExplosion(cx, cy);
    removeFromArray(G.hazards, hz);
    Sounds.explosion.play();
}

/**
 * The dino touched a trap / bomb / bird. Every hazard can hurt only ONCE (hz.spent), so a long
 * overlap or the end of the i-frames can never cost a second life.
 *   shield  -> absorbed (a bomb still goes off, harmlessly)
 *   i-frames-> ignored
 *   else    -> lose a life; at 0 lives the run ends
 */
function onHazardContact(hz) {
    if (hz.spent) return;
    hz.spent = true;
    const p = G.player;
    if (G.fx.shield > 0) {
        if (hz.type === "bomb") blowUpBomb(hz); else hz.ghost = true;
        addPopup("Blocked!", p.x, groundY() - p.height - skin().hit.h - 10, "#7fe3ff");
    } else if (p.invuln > 0) {
        hz.ghost = true;
    } else {
        damagePlayer(hz.type === "bomb" ? "bomb" : (hz.type === "bird" ? "bird" : "trap"), hz);
    }
}

/** Costs one life. Game over only when lives reach 0. */
function damagePlayer(cause, hz) {
    G.lives = Math.max(0, G.lives - 1);
    if (G.lives <= 0) { triggerGameOver(cause, hz); return; }
    G.player.invuln = LIVES.INVULN_TIME;
    if (cause !== "bomb") Sounds.hit.play();   // bomb plays explosion sound only (no hit sound)
    G.shake.t = 0.25; G.shake.mag = 7;
    addPopup("-1", G.player.x, groundY() - G.player.height - skin().hit.h - 10, "#ff5a6a");
    if (cause === "bomb" && hz) blowUpBomb(hz); else if (hz) hz.ghost = true;
}

/** The dino reached the spikes at the bottom of a pit: hurt (or saved by shield / i-frames) and bounced out. */
function onSpikes() {
    const p = G.player;
    p.height = spikeKillHeight();
    if (G.fx.shield <= 0 && p.invuln <= 0) {
        G.lives = Math.max(0, G.lives - 1);
        if (G.lives <= 0) { triggerGameOver("pit", null); return; }
        p.invuln = LIVES.INVULN_TIME;
        Sounds.hit.play();
        G.shake.t = 0.25; G.shake.mag = 7;
        addPopup("-1", p.x, groundY() - 40, "#ff5a6a");
    }
    p.vy = LIVES.PIT_BOUNCE_VELOCITY;                  // spring back out of the pit
    p.grounded = false;
    p.falling = false;
    p.jumpTime = AIR_TIME * 0.3;
    p.coyote = 0;
}


/* =============================================================================
   SECTION 12. WORLD UPDATE + COLLISIONS
   ============================================================================= */

function moveWorld(dx) {
    for (let i = G.hazards.length - 1; i >= 0; i--) {
        const hz = G.hazards[i];
        hz.x -= dx * (hz.speedMul || 1);
        if (hz.x + hz.w < -100) G.hazards.splice(i, 1);
    }
    for (let i = G.pits.length - 1; i >= 0; i--) {
        const pit = G.pits[i];
        pit.x -= dx;
        if (pit.x + pit.w < -100) G.pits.splice(i, 1);
    }
    for (let i = G.items.length - 1; i >= 0; i--) {
        const it = G.items[i];
        it.x -= dx;
        if (it.x < -120) G.items.splice(i, 1);
    }
    for (let i = G.coinItems.length - 1; i >= 0; i--) {
        const c = G.coinItems[i];
        c.x -= dx;
        if (c.x < -100) G.coinItems.splice(i, 1);
    }
}

/** Vertical bobbing of a bird, in px (also moves its hitbox, so what you see is what hits). */
const birdBob = (hz) => Math.sin(G.time * BIRD.bobSpeed + hz.phase) * BIRD.bobAmp;

function hazardRect(hz) {
    if (hz.flying) {                                   // small centred hitbox for the bird
        const cy = groundY() - hz.laneH - birdBob(hz);
        return { x: hz.x + hz.w / 2 - BIRD.hitW / 2, y: cy - BIRD.hitH / 2, w: BIRD.hitW, h: BIRD.hitH };
    }
    const top = groundY() + hz.def.sink - hz.h;
    return insetRect(hz.x, top, hz.w, hz.h, hz.def.hit);
}

function checkCollisions() {
    const pr = playerRect();

    // Coins first: a coin touching the same frame as a hazard is still collected
    for (let i = G.coinItems.length - 1; i >= 0; i--) {
        const c = G.coinItems[i];
        const box = {
            x: c.x - COIN.hitSize / 2,
            y: groundY() - c.h - COIN.hitSize / 2,
            w: COIN.hitSize, h: COIN.hitSize,
        };
        if (rectsOverlap(pr, box)) {
            G.coinItems.splice(i, 1);
            G.coins++;
            addGold(COIN.gold, c.x, groundY() - c.h - 26);   // coins are gold (Star doubles it); saved when the run ends
            Sounds.coin.play();
        }
    }

    // Rare items (power-ups, Gold Pack, keys)
    for (let i = G.items.length - 1; i >= 0; i--) {
        const it = G.items[i];
        const box = { x: it.x - ITEMS.HIT / 2, y: groundY() - it.h - ITEMS.HIT / 2, w: ITEMS.HIT, h: ITEMS.HIT };
        if (rectsOverlap(pr, box)) {
            G.items.splice(i, 1);
            collectItem(it);
        }
    }

    for (const hz of G.hazards.slice()) {              // copy: a bomb removes itself while we loop
        if (hz.spent) continue;
        if (rectsOverlap(pr, hazardRect(hz))) {
            onHazardContact(hz);
            if (G.state !== STATE.PLAYING) return;
        }
    }
}

function stepPlaying(h) {
    G.runTime += h;
    updatePowerups(h);
    updateSpeed(h);
    const dx = G.speed * G.timeScale * h;         // world scroll this step (Time power-up slows it smoothly)
    G.distance += dx / PIXELS_PER_METER;
    G.scroll.floor += dx;
    G.scroll.bg += dx * BG_SCROLL_FACTOR;
    moveWorld(dx);
    updateSpawner(dx);
    if (G.player.grounded) G.player.runPhase += dx / skin().cycleDist;   // legs follow the ground speed
    updatePlayer(h);                              // may end the run (spikes with 0 lives left)
    if (G.state !== STATE.PLAYING) return;
    updateEffects(h);
    checkCollisions();                            // may cost a life / end the run
}

function stepIdle(h) {                            // LOBBY and SHOP: dino jogs on the spot
    G.scroll.floor += LOBBY_SCROLL_SPEED * h;
    G.scroll.bg += LOBBY_SCROLL_SPEED * h * BG_SCROLL_FACTOR;
    G.player.animTime += h;
    G.player.runPhase += (LOBBY_SCROLL_SPEED * h) / skin().cycleDist;
}

function stepGameOver(h) {
    updateEffects(h);
    G.player.animTime += h;
    G.deadTime += h;
    if (!G.panelShown) {
        G.gameOverTimer -= h;
        if (G.gameOverTimer <= 0) {
            G.panelShown = true;
            UI.setFinalStats(G.finalScore, G.coins, Save.data.best);
            UI.showGameOver(true);
        }
    } else if (G.inputLock > 0) {
        G.inputLock -= h;
    }
}

function update(dt) {
    G.time += dt;
    // Split long frames into small steps: no tunnelling through hazards, same physics at any FPS
    const steps = Math.max(1, Math.ceil(dt / PHYSICS_STEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
        if (G.state === STATE.LOBBY || G.state === STATE.SHOP || G.state === STATE.SKIN) stepIdle(h);
        else if (G.state === STATE.PLAYING) stepPlaying(h);
        else if (G.state === STATE.GAME_OVER) stepGameOver(h);
    }
}


/* =============================================================================
   SECTION 13. EFFECTS  (bomb explosion, screen shake)
   ============================================================================= */

function spawnExplosion(cx, cy) {
    const duration = EXPLOSION.sequence.length * EXPLOSION.frameTime + EXPLOSION.fadeTime;
    G.effects.push({ kind: "explosion", x: cx, y: cy, t: 0, duration });
    G.shake.t = EXPLOSION.shakeTime;
    G.shake.mag = EXPLOSION.shakeMagnitude;
}

function updateEffects(h) {
    for (let i = G.effects.length - 1; i >= 0; i--) {
        const e = G.effects[i];
        e.t += h;
        if (e.t >= e.duration) G.effects.splice(i, 1);   // clean-up when the animation ends
    }
    if (G.shake.t > 0) G.shake.t = Math.max(0, G.shake.t - h);
    for (let i = G.popups.length - 1; i >= 0; i--) {   // floating "+25" texts
        G.popups[i].t += h;
        if (G.popups[i].t >= G.popups[i].life) G.popups.splice(i, 1);
    }
    if (G.toast.t > 0) G.toast.t = Math.max(0, G.toast.t - h);
}


/* =============================================================================
   SECTION 14. RENDERING
   ============================================================================= */

// Screen shake offset (logical px) used by the world layers for the current frame
const shakeOffset = { x: 0, y: 0 };

/**
 * Draws an image tiled horizontally, scrolled by `scroll`, with NO seams or gaps.
 *
 * The seam fix: everything is positioned in whole DEVICE pixels (no fractional edges that
 * the browser would anti-alias into a hairline), every tile is drawn 1 px wider than the
 * next one starts (overlap) and tile positions come from one modular offset, so errors
 * never accumulate. mirror=true flips every second tile so the edges always match.
 *   clipX0/clipX1 (optional, logical px): only draw inside this horizontal range.
 */
function drawTiledX(img, scroll, y, tileW, tileH, mirror, clipX0, clipX1) {
    const sx = view.sx, sy = view.sy;
    const tw = tileW * sx;                              // tile width in device pixels
    if (!(tw > 1)) return;
    const period = mirror ? tw * 2 : tw;
    let off = (scroll * sx) % period;
    if (off < 0) off += period;
    let k = Math.floor(off / tw);                       // index of the first visible tile
    let x = -(off - k * tw);

    const ox = Math.round(shakeOffset.x * sx), oy = Math.round(shakeOffset.y * sy);
    const dy = Math.floor(y * sy) + oy;
    const dh = Math.ceil((y + tileH) * sy) - Math.floor(y * sy);

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (clipX0 !== undefined) {
        const c0 = Math.floor(clipX0 * sx) + ox, c1 = Math.ceil(clipX1 * sx) + ox;
        ctx.beginPath();
        ctx.rect(c0, 0, Math.max(0, c1 - c0), canvas.height);
        ctx.clip();
    }
    for (; x < canvas.width; x += tw, k++) {
        const dx = Math.floor(x) + ox;
        const dw = Math.floor(x + tw) - Math.floor(x) + 1;   // +1 px overlap with the next tile
        if (mirror && (k & 1)) {
            ctx.save();
            ctx.translate(dx + dw, dy);
            ctx.scale(-1, 1);
            ctx.drawImage(img, 0, 0, dw, dh);
            ctx.restore();
        } else {
            ctx.drawImage(img, dx, dy, dw, dh);
        }
    }
    ctx.restore();
}

function drawBackground(modeIndex) {
    const mode = MODES[modeIndex];
    const a = Assets.backgrounds[modeIndex];
    if (isReady(a)) {
        const tileW = a.w * (view.h / a.h);            // scale to the full view height
        drawTiledX(a.img, G.scroll.bg, 0, tileW, view.h, !!mode.mirrorBackground);
    } else {                                           // fallback: sky gradient
        const g = ctx.createLinearGradient(0, 0, 0, view.h);
        g.addColorStop(0, mode.fallback[0]);
        g.addColorStop(1, mode.fallback[1]);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, view.w, view.h);
    }
}

/** The floor is drawn in pieces between the pits, so the ground breaks cleanly at every hole. */
function floorSegments() {
    const segs = [];
    let cursor = 0;
    for (const pit of G.pits) {                         // pits are stored left to right
        if (pit.x > cursor) segs.push([cursor, Math.min(pit.x, view.w)]);
        cursor = Math.max(cursor, pit.x + pit.w);
        if (cursor >= view.w) break;
    }
    if (cursor < view.w) segs.push([Math.max(cursor, 0), view.w]);
    return segs;
}

function drawFloor(modeIndex) {
    const mode = MODES[modeIndex];
    const a = Assets.floors[modeIndex];
    const top = view.h - FLOOR_H;
    for (const [x0, x1] of floorSegments()) {
        if (x1 <= x0) continue;
        if (isReady(a)) {
            const tileW = a.w * (FLOOR_H / a.h);
            drawTiledX(a.img, G.scroll.floor, top, tileW, FLOOR_H, !!mode.mirrorFloor, x0, x1);
        } else {                                       // fallback: plain ground
            const surface = top + FLOOR_H * mode.floorSurface;
            ctx.fillStyle = mode.floorFallback;
            ctx.fillRect(x0, surface, x1 - x0, view.h - surface);
            ctx.fillStyle = "rgba(255,255,255,0.35)";
            ctx.fillRect(x0, surface, x1 - x0, 4);
        }
    }
}

/** Dark inside of each pit. Drawn BEFORE the floor pieces, which overlap its edges. */
function drawPitInteriors() {
    const gy = groundY();
    for (const pit of G.pits) {
        if (pit.x > view.w || pit.x + pit.w < 0) continue;
        const x0 = pit.x - 2, w = pit.w + 4;
        const g = ctx.createLinearGradient(0, gy, 0, view.h);
        g.addColorStop(0, "#2b1c18");
        g.addColorStop(1, "#0a0610");
        ctx.fillStyle = g;
        ctx.fillRect(x0, gy - 2, w, view.h - gy + 2);
        // soft shading on both walls
        const wall = Math.min(22, pit.w / 3);
        const gl = ctx.createLinearGradient(pit.x, 0, pit.x + wall, 0);
        gl.addColorStop(0, "rgba(0,0,0,0.55)"); gl.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gl; ctx.fillRect(pit.x, gy, wall, view.h - gy);
        const gr = ctx.createLinearGradient(pit.x + pit.w - wall, 0, pit.x + pit.w, 0);
        gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.55)");
        ctx.fillStyle = gr; ctx.fillRect(pit.x + pit.w - wall, gy, wall, view.h - gy);
    }
}

/** Spikes along the bottom of each pit (tiled from the pit's left edge, so they move with it). */
function drawPitSpikes() {
    const a = Assets.spikes;
    const top = view.h - PIT.SPIKE_H;
    for (const pit of G.pits) {
        if (pit.x > view.w || pit.x + pit.w < 0) continue;
        ctx.save();
        ctx.beginPath();
        ctx.rect(pit.x, top - 2, pit.w, PIT.SPIKE_H + 2);
        ctx.clip();                                     // spikes never poke out of the pit
        if (isReady(a)) {
            const gw = a.w * (PIT.SPIKE_H / a.h);       // width of one group of spikes
            const n = Math.ceil(pit.w / gw);
            const startX = pit.x + (pit.w - n * gw) / 2;   // centred: partial groups are cut evenly at both walls
            for (let i = 0; i < n; i++) ctx.drawImage(a.img, startX + i * gw, top, gw + 0.5, PIT.SPIKE_H);
        } else {                                        // fallback: grey triangles
            ctx.fillStyle = "#b9bec6";
            const tw = 28;
            for (let x = pit.x; x < pit.x + pit.w; x += tw) {
                ctx.beginPath();
                ctx.moveTo(x, view.h);
                ctx.lineTo(x + tw / 2, top);
                ctx.lineTo(x + tw, view.h);
                ctx.closePath();
                ctx.fill();
            }
        }
        ctx.restore();
    }
}

/** Draws one animation frame of the equipped skin. row: 0 run, 1 jump, 2 dead. */
function drawSkinFrame(skinIndex, row, frame, cx, feetY, scaleMul) {
    const sk = DINO_SKINS[skinIndex];
    const a = Assets.skins[skinIndex];
    const n = sk.frames[row === 0 ? "run" : row === 1 ? "jump" : "dead"];
    const f = clamp(frame | 0, 0, n - 1);
    const scale = (sk.drawH / SKIN_NORM_H) * (scaleMul || 1);
    const dw = sk.cellW * scale, dh = sk.cellH * scale;
    if (isReady(a)) {
        // the sprite sits 3 source px above the cell bottom (padding) -> feet land exactly on feetY
        ctx.drawImage(a.img, f * sk.cellW, row * sk.cellH, sk.cellW, sk.cellH,
                      cx - dw / 2 + sk.shiftX * (scaleMul || 1), feetY - dh + 3 * scale, dw, dh);
    } else {                                            // fallback: coloured block with a head
        const bw = sk.hit.w * 1.3, bh = sk.hit.h;
        ctx.fillStyle = sk.color;
        ctx.fillRect(cx - bw / 2, feetY - bh, bw, bh);
        ctx.fillRect(cx + bw / 2 - 10, feetY - bh - 18, 30, 26);
        ctx.fillStyle = "#fff";
        ctx.fillRect(cx + bw / 2 + 8, feetY - bh - 12, 6, 6);
    }
}

/** Shield aura around the dino (back = soft glow behind it, front = the ring). */
function drawShieldAura(cx, cy, hb, front) {
    const r = Math.max(hb.w, hb.h) * 0.95 + Math.sin(G.time * 5) * 3;
    const low = G.fx.shield < 1.5;                              // blinks when about to run out
    const vis = low ? (Math.sin(G.time * 22) > 0 ? 1 : 0.35) : 1;
    ctx.save();
    ctx.globalAlpha = vis;
    if (!front) {
        const g = ctx.createRadialGradient(cx, cy, r * 0.5, cx, cy, r);
        g.addColorStop(0, "rgba(90,200,255,0.05)");
        g.addColorStop(1, "rgba(90,200,255,0.38)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    } else {
        ctx.strokeStyle = "rgba(170,235,255,0.95)";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
}

/** Three little stars orbit the dino while the Star (2x gold) power-up is active. */
function drawStarOrbit(cx, cy, hb) {
    const R = Math.max(hb.w, hb.h) * 0.8 + 18;
    const g = ctx.createRadialGradient(cx, cy, 6, cx, cy, R + 14);
    g.addColorStop(0, "rgba(255,216,74,0.0)");
    g.addColorStop(1, "rgba(255,216,74,0.22)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, R + 14, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < 3; k++) {
        const ang = G.time * 3.2 + (k * Math.PI * 2) / 3;
        const x = cx + Math.cos(ang) * R, y = cy + Math.sin(ang) * R * 0.75;
        if (!drawIconFit("star", x, y, 24)) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(x - 5, y - 5, 10, 10); }
    }
}

function drawPlayer() {
    const p = G.player;
    const sk = skin();
    const hb = sk.hit;
    let feetY = groundY() + PLAYER.footSink - p.height;        // NO shadow is drawn under the dino
    const cy = groundY() - p.height - hb.h / 2;                 // centre of the hitbox
    const playing = G.state === STATE.PLAYING;
    let row, frame;
    if (G.state === STATE.GAME_OVER) {                         // dead pose
        row = 2;
        frame = Math.floor(G.deadTime / PLAYER.deadFrameTime);
    } else if (!p.grounded) {
        row = 1;
        frame = p.falling ? Math.floor(sk.frames.jump * 0.6)
                          : Math.floor((p.jumpTime / AIR_TIME) * sk.frames.jump);   // jump pose follows the arc
    } else {                                                   // run cycle driven by the ground distance
        row = 0;
        const cyc = p.runPhase - Math.floor(p.runPhase);       // 0..1 through one full cycle (two steps)
        frame = Math.floor(cyc * sk.frames.run) % sk.frames.run;
        const step = (cyc * 2) % 1;                            // 0..1 through ONE step
        feetY -= Math.sin(Math.PI * step) * PLAYER.bounce * sk.drawH;   // the body hops a little on every step
    }
    const shield = playing && G.fx.shield > 0;
    if (shield) drawShieldAura(p.x, cy, hb, false);
    const blink = playing && p.invuln > 0 && Math.floor(p.invuln * 12) % 2 === 0;   // i-frames: the dino blinks
    if (!blink) drawSkinFrame(Save.data.equipped, row, frame, p.x, feetY);
    if (shield) drawShieldAura(p.x, cy, hb, true);
    if (playing && G.fx.star > 0) drawStarOrbit(p.x, cy, hb);
}

function drawHazard(hz) {
    if (hz.ghost) {                                    // already used up (shield / i-frames): drawn faded and harmless
        ctx.save(); ctx.globalAlpha = 0.4; drawHazardSolid(hz); ctx.restore();
    } else {
        drawHazardSolid(hz);
    }
}

function drawHazardSolid(hz) {
    if (hz.flying) { drawBird(hz); return; }
    const a = Assets[hz.def.asset];
    const y = groundY() + hz.def.sink - hz.h;
    if (isReady(a)) {
        if (hz.type === "bomb") {                      // tiny "armed" pulse
            const s = 1 + 0.04 * Math.sin(G.time * 10 + hz.x * 0.01);
            ctx.save();
            ctx.translate(hz.x + hz.w / 2, y + hz.h);
            ctx.scale(s, s);
            ctx.drawImage(a.img, -hz.w / 2, -hz.h, hz.w, hz.h);
            ctx.restore();
        } else {
            ctx.drawImage(a.img, hz.x, y, hz.w, hz.h);
        }
        return;
    }
    // fallbacks so a missing file is still visible and testable
    if (hz.type === "bomb") {
        ctx.fillStyle = "#222";
        ctx.beginPath();
        ctx.arc(hz.x + hz.w / 2, y + hz.h * 0.6, hz.h * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffcc33";
        ctx.fillRect(hz.x + hz.w * 0.55, y, 6, hz.h * 0.25);
    } else {
        ctx.fillStyle = "#9aa0a8";
        for (let i = 0; i < 3; i++) {
            const bx = hz.x + (hz.w / 3) * i;
            ctx.beginPath();
            ctx.moveTo(bx, y + hz.h);
            ctx.lineTo(bx + hz.w / 6, y);
            ctx.lineTo(bx + hz.w / 3, y + hz.h);
            ctx.closePath();
            ctx.fill();
        }
    }
}

function drawBird(hz) {
    const a = Assets.bird;
    const cy = groundY() - hz.laneH - birdBob(hz);     // centre of the bird = centre of its hitbox
    const cx = hz.x + hz.w / 2;
    if (isReady(a)) {
        const frame = Math.floor((G.time + hz.phase) / BIRD.frameTime) % BIRD_SHEET.frames;   // wing flap
        ctx.drawImage(a.img, frame * BIRD_SHEET.cellW, 0, BIRD_SHEET.cellW, BIRD_SHEET.cellH,
                      cx - hz.w / 2, cy - hz.h / 2, hz.w, hz.h);
    } else {                                           // fallback: a flapping blue wedge
        const flap = Math.sin(G.time * 18 + hz.phase) * 18;
        ctx.fillStyle = "#3fa3d8";
        ctx.beginPath();
        ctx.moveTo(cx - 40, cy);
        ctx.lineTo(cx + 10, cy - 14 - flap);
        ctx.lineTo(cx + 34, cy);
        ctx.lineTo(cx + 10, cy + 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f08a24";
        ctx.fillRect(cx - 52, cy - 4, 14, 5);
    }
}

function drawCoin(c) {
    const cy = groundY() - c.h;
    const a = Assets.coin;
    if (isReady(a)) {
        const frame = Math.floor((G.time + c.phase) / COIN.frameTime) % COIN.frames;
        const prev = ctx.imageSmoothingEnabled;
        ctx.imageSmoothingEnabled = false;             // keep the pixel art crisp
        ctx.drawImage(a.img, frame * COIN.frameW, 0, COIN.frameW, a.h,
                      c.x - COIN.size / 2, cy - COIN.size / 2, COIN.size, COIN.size);
        ctx.imageSmoothingEnabled = prev;
    } else {
        ctx.fillStyle = "#ffc928";
        ctx.beginPath();
        ctx.arc(c.x, cy, COIN.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#a87b00";
        ctx.lineWidth = 3;
        ctx.stroke();
    }
}

function drawEffect(e) {
    if (e.kind !== "explosion") return;
    const seq = EXPLOSION.sequence;
    const frameIdx = Math.min(Math.floor(e.t / EXPLOSION.frameTime), seq.length - 1);
    const animEnd = seq.length * EXPLOSION.frameTime;
    const alpha = e.t <= animEnd ? 1 : clamp(1 - (e.t - animEnd) / EXPLOSION.fadeTime, 0, 1);
    const s = EXPLOSION.size;
    const a = Assets.explosion;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (isReady(a)) {
        const f = seq[frameIdx];
        const sx = (f % EXPLOSION.cols) * EXPLOSION.cell;
        const sy = Math.floor(f / EXPLOSION.cols) * EXPLOSION.cell;
        ctx.drawImage(a.img, sx, sy, EXPLOSION.cell, EXPLOSION.cell, e.x - s / 2, e.y - s / 2, s, s);
    } else {                                           // fallback: growing orange blast
        const r = (s / 2) * (0.3 + 0.7 * (e.t / e.duration));
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r);
        g.addColorStop(0, "#fff7c0");
        g.addColorStop(0.5, "#ff9d2e");
        g.addColorStop(1, "rgba(255,60,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

function drawText(text, x, y, align) {
    ctx.textAlign = align;
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#000";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = "#fff";
    ctx.fillText(text, x, y);
}

/** Draws an icon (from ICON_PATHS) fitted into a box of `box` px, centred on cx, cy. */
function drawIconFit(name, cx, cy, box) {
    const a = Assets.icons[name];
    if (!isReady(a)) return false;
    const sc = box / Math.max(a.w, a.h);
    ctx.drawImage(a.img, cx - (a.w * sc) / 2, cy - (a.h * sc) / 2, a.w * sc, a.h * sc);
    return true;
}

const ITEM_COLORS = { heart: "#e63946", time: "#e8c547", shield: "#4ea8de", star: "#ffd84a", surprise: "#f4a300", goldpack: "#b5651d", key: "#ffd700" };
const ITEM_LETTERS = { heart: "H", time: "T", shield: "S", star: "*", surprise: "?", goldpack: "G", key: "K" };

function itemIconName(it) { return it.kind === "key" ? "key_" + it.tier : it.kind; }

/** Placeholder used when an icon file is missing, so the pickup is still visible and collectable. */
function drawFallbackIcon(kind, cx, cy, box) {
    ctx.fillStyle = ITEM_COLORS[kind] || "#ccc";
    ctx.fillRect(cx - box / 2, cy - box / 2, box, box);
    ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
    ctx.strokeRect(cx - box / 2, cy - box / 2, box, box);
    ctx.fillStyle = "#000"; ctx.font = "bold " + Math.round(box * 0.6) + "px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ITEM_LETTERS[kind] || "?", cx, cy + 1);
    ctx.textBaseline = "alphabetic";
}

function drawItem(it) {
    const cy = groundY() - it.h + Math.sin(G.time * 3 + it.phase) * 5;   // gentle bobbing
    const g = ctx.createRadialGradient(it.x, cy, 4, it.x, cy, 48);       // soft glow so rare items stand out
    g.addColorStop(0, "rgba(255,255,210,0.55)");
    g.addColorStop(1, "rgba(255,255,210,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(it.x, cy, 48, 0, Math.PI * 2); ctx.fill();
    if (!drawIconFit(itemIconName(it), it.x, cy, ITEMS.SIZE)) drawFallbackIcon(it.kind, it.x, cy, ITEMS.SIZE * 0.8);
}

function drawPopup(pp) {
    const k = pp.t / pp.life;
    ctx.save();
    ctx.globalAlpha = 1 - k * k;
    ctx.font = "24px Bungee, Impact, 'Arial Black', sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    ctx.lineWidth = 5; ctx.strokeStyle = "#000";
    ctx.textAlign = "center";
    const y = pp.y - 46 * k;
    ctx.strokeText(pp.text, pp.x, y);
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, y);
    ctx.restore();
}

function heartShape(cx, cy, size, color) {                       // fallback when the heart icons are missing
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.4);
    ctx.bezierCurveTo(cx - size * 0.9, cy - size * 0.1, cx - size * 0.4, cy - size * 0.7, cx, cy - size * 0.25);
    ctx.bezierCurveTo(cx + size * 0.4, cy - size * 0.7, cx + size * 0.9, cy - size * 0.1, cx, cy + size * 0.4);
    ctx.fill();
}

/** Lives: one heart per life, empty hearts for lost lives (top centre). */
function drawHearts() {
    const size = 40, gap = 8, total = LIVES.MAX * size + (LIVES.MAX - 1) * gap;
    let x = view.w / 2 - total / 2 + size / 2;
    for (let i = 0; i < LIVES.MAX; i++, x += size + gap) {
        const full = G.lives > i;
        if (!drawIconFit(full ? "heart" : "heart_empty", x, 34, size)) heartShape(x, 34, size * 0.5, full ? "#e63946" : "rgba(255,255,255,0.35)");
    }
}

/** Active power-ups with a draining bar and the seconds left (left side, under the score). */
function drawPowerupChips() {
    const list = [
        { key: "time", total: POWERUP.TIME_DURATION, color: "#6fb4ff" },
        { key: "shield", total: POWERUP.SHIELD_DURATION, color: "#7fe3ff" },
        { key: "star", total: POWERUP.STAR_DURATION, color: "#ffd84a" },
    ];
    let y = 92;
    for (const c of list) {
        const left = G.fx[c.key];
        if (left <= 0) continue;
        if (!drawIconFit(c.key, 56, y, 32)) drawFallbackIcon(c.key, 56, y, 26);
        ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.fillRect(80, y - 7, 120, 14);
        ctx.fillStyle = c.color; ctx.fillRect(80, y - 7, 120 * clamp(left / c.total, 0, 1), 14);
        ctx.strokeStyle = "#000"; ctx.lineWidth = 2; ctx.strokeRect(80, y - 7, 120, 14);
        ctx.font = "20px Bungee, Impact, 'Arial Black', sans-serif";
        ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
        drawText(left.toFixed(1) + "s", 210, y + 7, "left");
        y += 42;
    }
}

/** Keys found in this run (right side, under the coin counter). */
function drawRunPickups() {
    let y = 92;
    ctx.font = "20px Bungee, Impact, 'Arial Black', sans-serif";
    ctx.textBaseline = "alphabetic"; ctx.lineJoin = "round";
    for (const t of CHEST_TIERS) {
        const k = G.runKeys[t.id] || 0;
        if (k > 0) {
            if (!drawIconFit("key_" + t.id, view.w - 64, y, 28)) drawFallbackIcon("key", view.w - 64, y, 22);
            drawText("x" + k, view.w - 40, y + 7, "right"); y += 34;
        }
    }
}

function drawToast() {
    if (G.toast.t <= 0 || !G.toast.text) return;
    const alpha = clamp(G.toast.t / 0.4, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "24px Bungee, Impact, 'Arial Black', sans-serif";
    const w = ctx.measureText(G.toast.text).width + 48, h = 46, x = view.w / 2 - w / 2, y = 104;
    ctx.fillStyle = "rgba(20,26,46,0.85)";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, 12); else ctx.rect(x, y, w, h);
    ctx.fill();
    ctx.fillStyle = "#ffd84a";
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText(G.toast.text, view.w / 2, y + 31);
    ctx.restore();
}

function drawHud() {
    ctx.font = "28px Bungee, Impact, 'Arial Black', sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.lineJoin = "round";
    drawText("Score : " + Math.floor(G.distance) + " m", 40, 52, "left");
    drawText("Coin : " + G.coins, view.w - 40, 52, "right");
    drawHearts();

    drawPowerupChips();
    drawRunPickups();
    drawToast();
}

function render() {
    ctx.setTransform(view.sx, 0, 0, view.sy, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    if (G.state === STATE.LOADING) {
        ctx.fillStyle = "#0d1020";
        ctx.fillRect(0, 0, view.w, view.h);
        return;
    }

    const m = currentMode();
    shakeOffset.x = 0; shakeOffset.y = 0;
    drawBackground(m);                                  // the ONLY background drawn = the chosen mode

    // screen shake (floor + entities only, so the background never shows a gap)
    if (G.shake.t > 0) {
        const k = G.shake.t / EXPLOSION.shakeTime;
        shakeOffset.x = (Math.random() - 0.5) * 2 * G.shake.mag * k;
        shakeOffset.y = (Math.random() - 0.5) * 2 * G.shake.mag * k;
    }
    ctx.save();
    ctx.translate(shakeOffset.x, shakeOffset.y);
    drawPitInteriors();
    ctx.restore();
    drawFloor(m);                                       // ...and its matching floor (broken at every pit)
    ctx.save();
    ctx.translate(shakeOffset.x, shakeOffset.y);
    drawPitSpikes();
    for (const c of G.coinItems) drawCoin(c);
    for (const it of G.items) drawItem(it);
    for (const hz of G.hazards) drawHazard(hz);
    drawPlayer();
    for (const e of G.effects) drawEffect(e);
    for (const pp of G.popups) drawPopup(pp);
    ctx.restore();

    // Time power-up: a cool blue tint + vignette while the world is slowed
    if ((G.state === STATE.PLAYING || G.state === STATE.GAME_OVER) && G.timeScale < 0.995) {
        const k = clamp((1 - G.timeScale) / (1 - POWERUP.TIME_SCALE), 0, 1);
        ctx.fillStyle = "rgba(90,150,255," + (0.12 * k).toFixed(3) + ")";
        ctx.fillRect(0, 0, view.w, view.h);
        const vg = ctx.createRadialGradient(view.w / 2, view.h / 2, view.h * 0.35, view.w / 2, view.h / 2, view.w * 0.65);
        vg.addColorStop(0, "rgba(60,110,255,0)");
        vg.addColorStop(1, "rgba(60,110,255," + (0.28 * k).toFixed(3) + ")");
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, view.w, view.h);
    }

    if (G.state === STATE.PLAYING || G.state === STATE.GAME_OVER) drawHud();
}


/* =============================================================================
   SECTION 15. UI  (lobby cards with lock rules, shop, buttons, keyboard, pointer)
   ============================================================================= */

const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 9V7a5 5 0 0 0-10 0v2H5v12h14V9h-2zM9 7a3 3 0 0 1 6 0v2H9V7z"/></svg>';

const UI = {
    el: {},
    msgTimer: 0,
    skinMsgTimer: 0,
    skinTimer: 0,
    chestsMsgTimer: 0,
    chestsTimer: 0,
    spinning: false,
    spinSeq: 0,
    spinFinishTimer: 0,
    wheelRot: 0,

    init() {
        const $ = (id) => document.getElementById(id);
        this.el = {
            loading: $("loading"), lobby: $("lobby"), shop: $("shop"), skin: $("skin"), gameOver: $("game-over"),
            modeList: $("mode-list"), lobbyMsg: $("lobby-msg"),
            start: $("start-button"), shopBtn: $("shop-button"), skinBtn: $("skin-button"),
            walletGold: $("wallet-gold"), walletSkins: $("wallet-skins"), walletBest: $("wallet-best"),
            shopGold: $("shop-gold"), shopBack: $("shop-back"),
            skinList: $("skin-list"), skinMsg: $("skin-msg"), skinGold: $("skin-gold"), skinBack: $("skin-back"),
            retry: $("retry-button"), lobbyBtn: $("lobby-button"),
            finalScore: $("final_score"), finalCoins: $("final_coins"), finalBest: $("final_best"),
            install: $("install-button"),
            wheel: $("wheel"), wheelRotor: $("wheel-rotor"), wheelImg: $("wheel-img"), wheelLabels: $("wheel-labels"),
            wheelResult: $("wheel-result"), wheelCostNote: $("wheel-cost-note"), spinBtn: $("spin-button"),
            chestList: $("chest-list"), chestsMsg: $("chests-msg"),
        };
        this.buildModeCards();
        this.buildSkinCards();
        this.buildChestCards();
        this.buildWheel();
        this.el.start.addEventListener("click", () => startRun());
        this.el.shopBtn.addEventListener("click", () => openShop());
        this.el.skinBtn.addEventListener("click", () => openSkin());
        this.el.shopBack.addEventListener("click", () => closeShop());
        this.el.skinBack.addEventListener("click", () => closeSkin());
        this.el.retry.addEventListener("click", () => retryRun());
        this.el.lobbyBtn.addEventListener("click", () => goToLobby());
        this.el.spinBtn.addEventListener("click", () => startSpin());
        this.el.install.addEventListener("click", () => promptInstall());
    },

    setInstallVisible(show) { this.el.install.hidden = !show; },

    /* ----- spin the wheel section (inside Shop) ----- */

    buildWheel() {
        const img = this.el.wheelImg;
        img.onerror = () => {                          // wheel picture missing: plain 8-colour wheel instead
            img.style.display = "none";
            this.el.wheelRotor.classList.add("wheel-fallback");
        };
        img.src = SPIN.image;
        this.el.wheelLabels.textContent = "";
        SPIN.slices.forEach((sl) => {
            const lab = document.createElement("div");
            lab.className = "wheel-label";
            lab.textContent = sl.label;
            this.el.wheelLabels.appendChild(lab);
        });
        this.el.wheelRotor.style.transition = "none";
    },

    /** Puts every label in the middle of its slice, reading outward from the centre. */
    layoutWheel() {
        const size = this.el.wheelRotor.clientWidth || 360;
        const R = size * 0.325;
        const labs = this.el.wheelLabels.children;
        for (let i = 0; i < labs.length; i++) {
            const a = (45 * i + 22.5) * Math.PI / 180;                 // clockwise from 12 o'clock
            const x = Math.sin(a) * R, y = -Math.cos(a) * R;
            labs[i].style.transform = "translate(-50%,-50%) translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px) rotate(" + (45 * i + 22.5 - 90) + "deg)";
        }
    },

    refreshSpinControls(goldOverride) {
        const gold = goldOverride !== undefined ? goldOverride : Save.data.gold;
        const canAfford = gold >= SPIN.cost;
        this.el.spinBtn.textContent = "SPIN (" + SPIN.cost + " Gold)";
        this.el.spinBtn.disabled = this.spinning || !canAfford;
        this.el.shopBack.disabled = this.spinning;
        if (this.spinning) {
            this.el.wheelCostNote.textContent = "Spinning...";
        } else if (!canAfford) {
            this.el.wheelCostNote.textContent = "Need " + SPIN.cost + " Gold to spin (you have " + gold + ")";
        } else {
            this.el.wheelCostNote.textContent = "Cost: " + SPIN.cost + " Gold per spin";
        }
    },

    /** Gold, skins, and high score counters at the top-right of the Lobby. */
    refreshWallet() {
        this.el.walletGold.textContent = "Gold " + Save.data.gold;
        this.el.walletSkins.textContent = "Skins " + Save.ownedCount() + "/" + DINO_SKINS.length;
        this.el.walletBest.textContent = "High Score " + Save.data.best + " m";
    },

    /* ----- chests panel ----- */

    chestsMessage(text) {
        this.el.chestsMsg.textContent = text;
        clearTimeout(this.chestsMsgTimer);
        if (text) this.chestsMsgTimer = setTimeout(() => { this.el.chestsMsg.textContent = ""; }, 3500);
    },

    chestScale(t) { return Math.min(150 / t.cellW, 88 / t.cellH); },

    setChestFrame(prev, t, frame) {
        const k = this.chestScale(t);
        prev.style.backgroundPosition = (-(frame % CHEST_SHEET.cols) * t.cellW * k) + "px " + (-Math.floor(frame / CHEST_SHEET.cols) * t.cellH * k) + "px";
    },

    /** One card per tier: animated chest, how many matching keys you own, and an Open button. */
    buildChestCards() {
        this.el.chestList.textContent = "";
        CHEST_TIERS.forEach((t, i) => {
            const k = this.chestScale(t);
            const card = document.createElement("div");
            card.className = "chest-card";
            card.dataset.tier = t.id;

            const box = document.createElement("div");
            box.className = "chest-preview-box";
            const prev = document.createElement("div");
            prev.className = "chest-preview";
            prev.style.width = Math.round(t.cellW * k) + "px";
            prev.style.height = Math.round(t.cellH * k) + "px";
            prev.style.backgroundImage = 'url("' + t.sheet + '")';
            prev.style.backgroundSize = (CHEST_SHEET.cols * t.cellW * k) + "px " + (2 * t.cellH * k) + "px";
            const reward = document.createElement("div");
            reward.className = "chest-reward";
            box.appendChild(prev);
            box.appendChild(reward);

            const title = document.createElement("div");
            title.className = "chest-title";
            title.textContent = t.label;
            const counts = document.createElement("div");
            counts.className = "chest-counts";
            const key = document.createElement("span");
            key.className = "key-n";
            const keyImg = document.createElement("img");
            keyImg.className = "key-icon";
            keyImg.alt = "";
            keyImg.src = ICON_PATHS[t.key];
            const keyN = document.createElement("span");
            key.appendChild(keyImg);
            key.appendChild(keyN);
            counts.appendChild(key);
            const range = document.createElement("div");
            range.className = "chest-range";
            range.textContent = t.reward[0] + " - " + t.reward[1] + " gold";
            const btn = document.createElement("button");
            btn.type = "button";
            btn.addEventListener("click", () => onChestButton(i));

            card.appendChild(box);
            card.appendChild(title);
            card.appendChild(counts);
            card.appendChild(range);
            card.appendChild(btn);
            this.el.chestList.appendChild(card);
        });
        this.refreshChestCards();
    },

    refreshChestCards() {
        const cards = this.el.chestList.children;
        for (let i = 0; i < cards.length; i++) {
            const t = CHEST_TIERS[i];
            const k = Save.data.keys[t.id];
            cards[i].querySelector(".key-n span").textContent = "Keys x" + k;
            const btn = cards[i].querySelector("button");
            btn.removeAttribute("aria-disabled");
            if (k < 1) { btn.textContent = "Need key"; btn.setAttribute("aria-disabled", "true"); }
            else btn.textContent = "Open";
            cards[i].classList.toggle("empty", k < 1);
        }
    },

    animateChests() {
        const idle = CHEST_SHEET.idle;
        const tick = Math.floor(performance.now() / (CHEST_SHEET.idleFrameTime * 1000));
        const cards = this.el.chestList.children;
        for (let i = 0; i < cards.length; i++) {
            if (cards[i].dataset.opening) continue;
            this.setChestFrame(cards[i].querySelector(".chest-preview"), CHEST_TIERS[i], idle[tick % idle.length]);
        }
    },

    /** Plays the opening frames, then floats the reward over the chest. */
    playChestOpen(i, reward) {
        const card = this.el.chestList.children[i];
        const t = CHEST_TIERS[i];
        const prev = card.querySelector(".chest-preview");
        const label = card.querySelector(".chest-reward");
        card.dataset.opening = "1";
        CHEST_SHEET.open.forEach((f, n) => setTimeout(() => this.setChestFrame(prev, t, f), n * CHEST_SHEET.openFrameTime * 1000));
        setTimeout(() => { label.textContent = "+" + reward; label.classList.add("show"); }, CHEST_SHEET.open.length * CHEST_SHEET.openFrameTime * 1000);
        setTimeout(() => { label.classList.remove("show"); delete card.dataset.opening; }, 2200);
    },

    /* ----- lobby ----- */

    lockText(i) {
        const need = MODES[i].requiredSkins;
        return "Mode " + (i + 1) + " needs " + need + " Dino skins. You own " + Save.ownedCount() + ".";
    },

    lobbyMessage(text) {
        this.el.lobbyMsg.textContent = text;
        clearTimeout(this.msgTimer);
        if (text) this.msgTimer = setTimeout(() => { this.el.lobbyMsg.textContent = ""; }, 3000);
    },

    /** One card per entry of MODES: thumbnail (background + floor strip) + label + lock status. */
    buildModeCards() {
        this.el.modeList.textContent = "";
        MODES.forEach((m, i) => {
            const card = document.createElement("div");
            card.className = "mode-card";
            card.setAttribute("role", "radio");
            card.dataset.mode = String(i);

            const thumb = document.createElement("div");
            thumb.className = "thumb";
            thumb.style.backgroundImage = 'url("' + m.background + '")';
            thumb.style.backgroundColor = m.fallback[0];
            const floor = document.createElement("div");
            floor.className = "thumb-floor";
            floor.style.backgroundImage = 'url("' + m.floor + '")';
            thumb.appendChild(floor);

            const lock = document.createElement("div");
            lock.className = "lock";
            lock.innerHTML = LOCK_SVG;

            const label = document.createElement("div");
            label.className = "mode-label";
            const t = document.createElement("span");
            t.className = "mode-name-title";
            t.textContent = "Mode " + (i + 1);
            const n = document.createElement("span");
            n.className = "mode-name";
            n.textContent = m.name;
            const need = document.createElement("span");
            need.className = "mode-need";
            need.textContent = "Needs " + m.requiredSkins + " skins";
            label.appendChild(t);
            label.appendChild(n);
            label.appendChild(need);

            card.appendChild(thumb);
            card.appendChild(lock);
            card.appendChild(label);
            card.addEventListener("click", () => selectMode(i));
            this.el.modeList.appendChild(card);
        });
        this.refreshModeCards();
    },

    /** Highlights the selected card and marks locked ones (aria + CSS classes). */
    refreshModeCards() {
        const cards = this.el.modeList.children;
        for (let i = 0; i < cards.length; i++) {
            const on = i === G.selectedMode;
            const locked = !isModeUnlocked(i);
            cards[i].setAttribute("aria-checked", on ? "true" : "false");
            cards[i].setAttribute("aria-disabled", locked ? "true" : "false");
            cards[i].classList.toggle("locked", locked);
            cards[i].tabIndex = on ? 0 : -1;
        }
        this.refreshWallet();
    },

    showLobby(show) {
        this.el.lobby.classList.toggle("hidden", !show);
        if (show) {
            this.refreshModeCards();
            this.lobbyMessage("");
            const card = this.el.modeList.children[G.selectedMode];
            if (card) card.focus({ preventScroll: true });
        }
    },

    focusShopButton() { this.el.shopBtn.focus({ preventScroll: true }); },
    focusSkinButton() { this.el.skinBtn.focus({ preventScroll: true }); },

    /* ----- skin modal ----- */

    skinMessage(text) {
        this.el.skinMsg.textContent = text;
        clearTimeout(this.skinMsgTimer);
        if (text) this.skinMsgTimer = setTimeout(() => { this.el.skinMsg.textContent = ""; }, 3000);
    },

    /** One card per entry of DINO_SKINS: animated preview, name, price and a Buy / Equip button. */
    buildSkinCards() {
        this.el.skinList.textContent = "";
        DINO_SKINS.forEach((sk, i) => {
            const card = document.createElement("div");
            card.className = "skin-card";
            card.dataset.skin = String(i);

            const box = document.createElement("div");
            box.className = "skin-preview-box";
            const prev = document.createElement("div");
            prev.className = "skin-preview";
            const k = Math.min(0.45, 150 / sk.cellW, 90 / sk.cellH);   // fit the preview box
            prev.style.width = Math.round(sk.cellW * k) + "px";
            prev.style.height = Math.round(sk.cellH * k) + "px";
            prev.style.backgroundImage = 'url("' + sk.sheet + '")';
            prev.style.backgroundSize = (sk.cellW * k * Math.max(sk.frames.run, sk.frames.jump, sk.frames.dead)) + "px " + (sk.cellH * k * 3) + "px";
            prev.dataset.k = String(k);
            box.appendChild(prev);

            const title = document.createElement("div");
            title.className = "skin-title";
            title.textContent = sk.name;
            const name = document.createElement("div");
            name.className = "skin-name";
            name.textContent = sk.label;
            const price = document.createElement("div");
            price.className = "skin-price";
            const btn = document.createElement("button");
            btn.type = "button";
            btn.addEventListener("click", () => onSkinButton(i));

            card.appendChild(box);
            card.appendChild(title);
            card.appendChild(name);
            card.appendChild(price);
            card.appendChild(btn);
            this.el.skinList.appendChild(card);
        });
        this.refreshSkinCards();
    },

    /** Updates every card: Equipped / Equip / Buy (dimmed when you cannot afford it). */
    refreshSkinCards() {
        const cards = this.el.skinList.children;
        const gold = Save.data.gold;
        for (let i = 0; i < cards.length; i++) {
            const sk = DINO_SKINS[i];
            const owned = Save.data.owned[i];
            const equipped = Save.data.equipped === i;
            const btn = cards[i].querySelector("button");
            const price = cards[i].querySelector(".skin-price");
            cards[i].classList.toggle("equipped", equipped);
            btn.className = "";
            btn.removeAttribute("aria-disabled");
            if (equipped) {
                btn.textContent = "Equipped";
                btn.classList.add("current");
                price.textContent = "Owned";
            } else if (owned) {
                btn.textContent = "Equip";
                price.textContent = "Owned";
            } else {
                btn.textContent = "Buy " + sk.price;
                btn.classList.add("buy");
                price.textContent = sk.price + " gold";
                if (gold < sk.price) btn.setAttribute("aria-disabled", "true");
            }
        }
        this.el.skinGold.textContent = "Gold " + gold;
    },

    refreshShopAll(goldOverride) {
        const gold = goldOverride !== undefined ? goldOverride : Save.data.gold;
        this.el.shopGold.textContent = "Gold " + gold;
        this.refreshChestCards();
        this.refreshSpinControls(gold);
        this.refreshWallet();
    },

    showShop(show) {
        this.el.shop.classList.toggle("hidden", !show);
        clearInterval(this.chestsTimer);
        if (show) {
            this.el.shop.scrollTop = 0;
            this.refreshShopAll();
            this.chestsMessage("");
            this.el.wheelResult.textContent = "";
            this.layoutWheel();
            this.animateChests();
            const focusTarget = !this.el.spinBtn.disabled ? this.el.spinBtn : this.el.shopBack;
            focusTarget.focus({ preventScroll: true });
            // run chest idle wobble animation only while the shop is open
            this.chestsTimer = setInterval(() => this.animateChests(), 100);
        }
    },

    showSkin(show) {
        this.el.skin.classList.toggle("hidden", !show);
        clearInterval(this.skinTimer);
        if (show) {
            this.el.skin.scrollTop = 0;
            this.refreshSkinCards();
            this.skinMessage("");
            this.animatePreviews();
            const first = this.el.skinList.querySelector("button");
            if (first) first.focus({ preventScroll: true });
            // run animation of the skin previews only while the Skin modal is open
            this.skinTimer = setInterval(() => this.animatePreviews(), 90);
        }
    },

    animatePreviews() {
        const previews = this.el.skinList.querySelectorAll(".skin-preview");
        const tick = Math.floor(performance.now() / 90);
        previews.forEach((p, i) => {
            const sk = DINO_SKINS[i];
            const k = Number(p.dataset.k);
            const f = tick % sk.frames.run;
            p.style.backgroundPosition = (-f * sk.cellW * k) + "px 0px";
        });
    },

    /* ----- game over ----- */

    showGameOver(show) {
        this.el.gameOver.classList.toggle("hidden", !show);
        if (show) this.el.retry.focus();
    },

    setFinalStats(score, coins, best) {
        this.el.finalScore.textContent = String(score);
        this.el.finalCoins.textContent = String(coins);
        this.el.finalBest.textContent = String(best);
    },

    showLoading(show) { this.el.loading.classList.toggle("hidden", !show); },
};

/** Changes the highlighted mode. Only possible in the LOBBY; locked modes cannot be selected. */
function selectMode(index) {
    if (G.state !== STATE.LOBBY) return false;
    const i = (index + MODES.length) % MODES.length;            // wraps around
    if (!isModeUnlocked(i)) {
        UI.lobbyMessage(UI.lockText(i));
        return false;
    }
    G.selectedMode = i;
    UI.lobbyMessage("");
    UI.refreshModeCards();
    const card = UI.el.modeList.children[i];
    if (card && card.focus) card.focus({ preventScroll: true }); // keep keyboard focus on the chosen card
    return true;
}

/** Arrow keys: jump to the next UNLOCKED mode in that direction. */
function stepMode(dir) {
    if (G.state !== STATE.LOBBY) return;
    for (let k = 1; k <= MODES.length; k++) {
        const i = (G.selectedMode + dir * k + MODES.length * 2) % MODES.length;
        if (isModeUnlocked(i)) { selectMode(i); return; }
    }
}

/**
 * SPIN button: costs 50 gold, draws and saves the result first (so closing the page cannot cheat
 * or lose a prize), ducks the Lobby backsound during the spin and reward sound, then stops on the slice.
 */
function startSpin() {
    if (G.state !== STATE.SHOP || UI.spinning) return;
    if (Save.data.gold < SPIN.cost) {
        UI.el.wheelResult.textContent = "Need " + SPIN.cost + " Gold to spin!";
        UI.refreshShopAll();
        return;
    }
    const res = spinOnce();
    if (!res.ok) {
        UI.el.wheelResult.textContent = "Need " + SPIN.cost + " Gold to spin!";
        UI.refreshShopAll();
        return;
    }

    UI.spinning = true;
    const seq = ++UI.spinSeq;
    clearTimeout(UI.spinFinishTimer);
    UI.el.wheelResult.textContent = "";
    // Show the 50 gold deduction immediately while the wheel turns
    UI.refreshShopAll(Save.data.gold - res.gold);

    Music.duck();
    Sounds.spin.play();

    const centre = 45 * res.index + 22.5;
    const jitter = (Math.random() * 2 - 1) * 15;                       // stop a little off-centre, never on a line
    const finalMod = (((-(centre + jitter)) % 360) + 360) % 360;
    const cur = UI.wheelRot;
    const delta = ((finalMod - (cur % 360)) + 360) % 360;
    const target = cur + SPIN.extraTurns * 360 + delta;
    UI.wheelRot = target;
    UI.lastSpin = res;
    const rotor = UI.el.wheelRotor;
    rotor.style.transition = "transform " + SPIN.duration + "s cubic-bezier(0.12, 0.62, 0.08, 1)";
    rotor.style.transform = "rotate(" + target + "deg)";

    UI.spinFinishTimer = setTimeout(() => {
        if (seq !== UI.spinSeq || G.state !== STATE.SHOP) {
            Music.unduck();
            return;
        }
        const sl = res.slice;
        const restoreDuck = () => {
            if (seq === UI.spinSeq) Music.unduck();
        };
        if (sl.type === "zonk") {
            Sounds.spinZonk.play(restoreDuck);
            UI.el.wheelResult.textContent = "ZONK! Better luck next time.";
        } else if (sl.type === "coins") {
            Sounds.spinCoin.play(restoreDuck);
            UI.el.wheelResult.textContent = "You won " + sl.amount + " Coins!";
        } else if (sl.type === "key") {
            Sounds.spinKey.play(restoreDuck);
            UI.el.wheelResult.textContent = "You won a " + tierName(sl.tier) + " Key!";
        } else {
            Sounds.spinKey.play(restoreDuck);
            const t = CHEST_TIERS.find((c) => c.id === sl.tier);
            UI.el.wheelResult.textContent = t.label + " opened: +" + res.gold + " Coins!";
        }
        UI.spinning = false;
        UI.refreshShopAll();
        UI.el.spinBtn.focus({ preventScroll: true });
    }, SPIN.duration * 1000 + 150);
}

/** Open button on a chest card (inside Shop). */
function onChestButton(i) {
    if (G.state !== STATE.SHOP || UI.spinning) return;
    const t = CHEST_TIERS[i];
    if (UI.el.chestList.children[i].dataset.opening) return;          // still playing the opening animation
    const res = openChest(t.id);
    if (!res.ok) {
        UI.chestsMessage("You need a " + tierName(t.id) + " Key to open this chest. Keys drop rarely while you run.");
        return;
    }
    Sounds.chest.play();                                               // chest-open sound
    UI.playChestOpen(i, res.reward);
    UI.refreshShopAll();
    UI.chestsMessage(t.label + " opened: +" + res.reward + " gold!");
}

/** Skin button on a skin card (inside the Skin modal): buy, equip, or explain why not. */
function onSkinButton(i) {
    if (G.state !== STATE.SKIN) return;
    const sk = DINO_SKINS[i];
    const d = Save.data;
    if (d.equipped === i) return;                               // already equipped
    if (d.owned[i]) {                                           // equip an owned skin
        d.equipped = i;
        Save.save();
        UI.refreshSkinCards();
        UI.refreshWallet();
        UI.skinMessage(sk.name + " equipped.");
        return;
    }
    if (d.gold < sk.price) {                                    // not enough gold
        UI.skinMessage("Not enough gold: " + sk.name + " costs " + sk.price + ", you have " + d.gold + ".");
        return;
    }
    d.gold -= sk.price;                                         // buy
    d.owned[i] = true;
    Save.save();
    UI.refreshSkinCards();
    UI.refreshWallet();
    UI.skinMessage(sk.name + " unlocked! Press Equip to use it.");
}

function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const code = e.code;
    const isAction = code === "Space" || code === "Enter" || code === "NumpadEnter";
    const isJump = code === "Space" || code === "ArrowUp" || code === "KeyW";
    const ae = document.activeElement;
    const onOtherButton = (id) => !!(ae && ae.tagName === "BUTTON" && ae.id !== id);

    if (G.state === STATE.LOBBY) {
        if (isAction) {
            if (onOtherButton("start-button")) return;          // Enter on the SHOP button opens the shop (native click)
            e.preventDefault();
            if (!e.repeat) startRun();
        } else if (code === "ArrowLeft" || code === "KeyA") {
            e.preventDefault(); stepMode(-1);
        } else if (code === "ArrowRight" || code === "KeyD") {
            e.preventDefault(); stepMode(1);
        } else {
            const m = /^(?:Digit|Numpad)([1-9])$/.exec(code);
            if (m && Number(m[1]) <= MODES.length) selectMode(Number(m[1]) - 1);
        }
    } else if (G.state === STATE.SHOP) {
        if (code === "Escape") { e.preventDefault(); closeShop(); }
    } else if (G.state === STATE.SKIN) {
        if (code === "Escape") { e.preventDefault(); closeSkin(); }
    } else if (G.state === STATE.PLAYING) {
        if (isJump) {
            e.preventDefault();
            if (!e.repeat) queueJump();
        }
    } else if (G.state === STATE.GAME_OVER) {
        if (!G.panelShown) return;
        if (isAction) {
            if (onOtherButton("retry-button")) return;          // Enter on the Lobby button goes to the lobby
            e.preventDefault();
            if (!e.repeat && G.inputLock <= 0) retryRun();      // lock: no accidental instant retry
        } else if (code === "Escape" || code === "KeyL") {
            goToLobby();
        }
    }
}

function bindInput() {
    window.addEventListener("keydown", onKeyDown);
    // Click / tap on the game area = jump
    canvas.addEventListener("pointerdown", (e) => {
        if (G.state === STATE.PLAYING) { e.preventDefault(); queueJump(); }
    });
    window.addEventListener("resize", resizeCanvas);
    document.addEventListener("visibilitychange", () => {
        lastTime = 0;                                            // no giant dt after a tab switch
        if (document.hidden) { Save.save(); Music.pause(); }     // keep collected gold if the tab is closed; silence the music
        else if (Music.unlocked) Music.resume();
        else Music.start();
    });
    window.addEventListener("pagehide", () => Save.save());
}


/* =============================================================================
   SECTION 16. PWA  (service worker + install button)
   ============================================================================= */

let deferredInstallPrompt = null;

/**
 * Registers sw.js. Service workers only run on https:// or http://localhost, so opening the game
 * from file:// simply skips this (the game still works, just not offline / installable).
 */
function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    const host = location.hostname;
    const secure = location.protocol === "https:" || host === "localhost" || host === "127.0.0.1" || host === "[::1]";
    if (!secure) { console.info("[pwa] service worker needs https:// or http://localhost (not file://) - skipped"); return; }
    const register = () => {
        navigator.serviceWorker.register("sw.js").then((reg) => {
            console.info("[pwa] service worker registered, scope:", reg.scope);
            reg.addEventListener("updatefound", () => {
                const w = reg.installing;
                if (!w) return;
                w.addEventListener("statechange", () => {
                    if (w.state === "installed" && navigator.serviceWorker.controller) {
                        console.info("[pwa] a new version was cached; it is used the next time the game opens");
                    }
                });
            });
        }).catch((err) => console.warn("[pwa] service worker registration failed:", err));
    };
    if (document.readyState === "complete") register(); else window.addEventListener("load", register);
}

/** Shows the Install button when the browser says the game can be installed. */
function setupInstallPrompt() {
    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        UI.setInstallVisible(true);
    });
    window.addEventListener("appinstalled", () => { deferredInstallPrompt = null; UI.setInstallVisible(false); });
}

async function promptInstall() {
    if (!deferredInstallPrompt) return;
    const ev = deferredInstallPrompt;
    deferredInstallPrompt = null;
    UI.setInstallVisible(false);
    try { ev.prompt(); await ev.userChoice; } catch (e) { /* ignore */ }
}


/* =============================================================================
   SECTION 17. MAIN LOOP   requestAnimationFrame + deltaTime
   ============================================================================= */

let lastTime = 0;

function frame(now) {
    requestAnimationFrame(frame);                       // schedule first: one error never stops the loop
    if (!lastTime) lastTime = now;
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (!(dt > 0)) dt = 0;                              // also guards NaN
    dt = Math.min(dt, MAX_FRAME_TIME);
    update(dt);
    render();
}

async function boot() {
    Save.load();
    Music.init();
    Music.setTrack("lobby", false);
    Music.start();                                      // start Lobby backsound immediately on page load (no click gate)
    UI.init();
    resizeCanvas();
    bindInput();
    setupInstallPrompt();
    registerServiceWorker();
    UI.showLoading(true);
    requestAnimationFrame(frame);                       // loop already runs (draws a blank screen) while loading
    await loadAllAssets();
    UI.showLoading(false);
    G.state = STATE.LOBBY;
    UI.showLobby(true);
    if (!Music.unlocked) Music.start();                 // re-attempt unmute once Lobby UI is ready
}

if (EXPOSE_DEBUG) {
    window.DinoRunDebug = {
        G, STATE, MODES, DINO_SKINS, Assets, Save, view, HAZARD_TYPES, SPAWN, PLAYER, PIT, BIRD, COIN, EXPLOSION,
        LIVES, POWERUP, ITEMS, CHEST_TIERS, CHEST_SHEET, ICON_PATHS,
        constants: { INITIAL_SPEED, MAX_SPEED, ACCELERATION_RATE, AIR_TIME, JUMP_VELOCITY, GRAVITY, JUMP_VOLUME },
        update, render, getMinGap, planEvent, planItemEvent, spawnEvent, startRun, retryRun, goToLobby, selectMode, stepMode,
        openShop, closeShop, openSkin, closeSkin, rollSpin, spinOnce, startSpin, SPIN, SPIN_UNITS, Music, Sounds, SOUND_PATHS, openChest, onChestButton, onSkinButton, queueJump, playerRect, hazardRect, groundY, resizeCanvas,
        addHazard, addBird, addPit, addItem, addGold, collectItem, applyPowerup, damagePlayer, onHazardContact, updatePowerups,
        isModeUnlocked, spikeKillHeight, UI, drawFloor, drawBackground, drawTiledX, floorSegments, currentMode, skin,
    };
}

boot();
