/*
 * WUTHERING WAVES: ECHO RUN - Phase 10 (Bonus: power-ups + dynamic music)
 * Based on "Dino Run" by Septian Eko Prasetyo, S.Pd., M.Eng.
 *
 * Same gameplay as the original: the character runs automatically,
 * jumps over obstacles that scroll right-to-left, collects Echo Shards,
 * and the game ends on collision. What changed is the engine:
 *
 *   - ONE requestAnimationFrame loop with delta time (no setTimeout /
 *     setInterval chains). Speed is the same on 60 Hz and 144 Hz screens.
 *   - ONE game state object + a small state machine
 *     (MENU -> SELECTING -> PLAYING <-> PAUSED, PLAYING -> GAME_OVER -> PLAYING or MENU ...).
 *   - Phase 4: five obstacle types (CONFIG.obstacles), weighted random spawning
 *     with a guaranteed gap, and a speed that ramps up with the score. Every
 *     obstacle can be cleared with a plain jump (no ducking).
 *   - Phase 4.2: ducking (ArrowDown / S) with a lower hurtbox, and an Echo Drone that
 *     flies at two heights: jump the low one, duck under the high one.
 *   - Phase 4.4: the Echo Drone flies like the Google Dino pterodactyl: a fixed height, a dead-straight
 *     line, and a speed a little faster or slower than the ground (random per
 *     drone). No sine wave. Jump keys: Space, ArrowUp and W. Duck: ArrowDown / S.
 *   - Phase 5: the coins became Echo Shards (spawned as an arch, a straight line or a sine wave),
 *     with a sparkle when collected, and the best score is kept in localStorage.
 *   - Phase 6: four Wuthering Waves backgrounds (every 2000 points, cross-faded). Their left and right edges
 *     differ, so each scene is drawn as mirrored tiles (no visible seam). Three parallax layers: scenery at
 *     half the world speed, a mist band, and drifting dust. Floor shade, ground line and edge vignette are CSS.
 *     Nothing here touches collisions, movement or spawning.
 *   - Phase 7: the whole UI around the game. A real Main Menu (Play / How to Play / Settings), a Back button on
 *     character select, a Pause button + Pause menu (Esc / P), and a new Game Over panel (score, best, shards;
 *     Retry / Main Menu). The new PAUSED state stops the loop; Resume restarts it with a fresh `lastTime`, so
 *     the time spent paused is never simulated. Settings (Low FX, Mute) are kept in localStorage.
 *     Nothing here touches collisions, movement, spawning, speed or jump tuning.
 *   - Phase 8: audio + "juice". An audio manager (CONFIG.audio): looping background music that starts on the first
 *     click / key (browser autoplay rule) with a fade-in, pauses with the game and fades in again on Resume; a click
 *     sound on every button; a softer, lower-pitched landing sound; a Volume slider in Settings (masterVolume, saved
 *     with the other settings) that scales ALL sounds, on top of the Mute switch. Visual feedback: dust puffs when the
 *     player jumps and lands, and a floating "+1" when a shard is collected. All of it is CSS animation (transform +
 *     opacity) on short-lived elements that remove themselves on `animationend`.
 *     Nothing here touches collisions, movement, spawning, speed or jump tuning.
 *   - Phase 9: review + bug fixes only, no new features (see README.md). The lose sound no longer depends on the
 *     explosion file being playable, and a resize that does not change the size no longer rebuilds the scenery.
 *   - Phase 10 (bonus): (1) one music track per scene (CONFIG.audio.bgm is a list; scene N plays track N % length) with
 *     a cross-fade whenever the scenery changes. (2) Shield power-up: absorbs ONE obstacle hit (the obstacle is destroyed,
 *     a quiet explosion plays); a Tacet Rift still kills. (3) Magnet power-up: for 8 s every Echo Shard within 300 px is
 *     pulled to the player; a CSS timer bar shows the time left. Power-ups are pure CSS drawings (no image files), spawn
 *     rarely in place of a shard pattern (CONFIG.powerups), scroll with the world, and everything is cleared on
 *     reset / death. The loop, the state machine and the hit tests are the same as before; the only change in
 *     hitObstacle() is the shield check just before endGame().
 *   - Phase 2: Aemeath or Phoebe is chosen on the SELECTING screen and stored
 *     in game.character. The choice only changes the sprite sheet; speed,
 *     jump and hitboxes come from CONFIG and are identical for both.
 *   - Event listeners are attached once in init(); Retry resets the game
 *     in place (no page reload), so nothing is duplicated.
 *   - Objects are moved with transform (no layout work every frame).
 */
(() => {
    'use strict';

    /* ======================================================
     * CONFIG - every tunable number lives here
     * ====================================================== */
    const CONFIG = Object.freeze({
        groundY: 55,            // px from the bottom of the screen to the player's feet (as original)
        speed: 200,             // START speed, px per second (the original ran at ~190-200)
        speedStep: 5,           // +5 px/s ...
        speedStepScore: 1000,   // ... for every 1000 score points ...
        maxSpeed: 320,          // ... up to this cap. The live value is game.speed (CONFIG itself is frozen).
        maxDelta: 0.05,         // longest frame time simulated (s); stops big jumps after a stall
        spawnMargin: 80,        // obstacles appear this far beyond the right edge...
        minSpawnX: 1400,        // ...but never closer than this, so narrow screens get the same lead time as the original
        despawnMargin: 200,     // objects are removed this far beyond the left edge
        pitFallMs: 600,         // Tacet Rift: how long the fall lasts before the Game Over panel shows
        retryLockMs: 500,       // keyboard Retry is ignored this long after Game Over

        player: {
            x: 50, w: 108, h: 117,   // 108 x 117 = one spritesheet cell at 9/16 scale (hitboxes below are unchanged)
            // Boxes are measured from the sprite's bottom-left corner (px).
            hurtbox: { left: 30, right: 85, bottom: 8, top: 92 },     // what obstacles can hit
            pickupbox: { left: 10, right: 100, bottom: 10, top: 100 }, // what collects shards
            duckHurtTop: 45,    // while ducking, hurtbox.top drops from 92 to this (px above the feet)
            duckScaleY: 0.6     // how much the sprite is squashed while ducking (from the feet)
        },

        jump: { height: 145, duration: 1.3 },   // same height / airtime as the original (0.8 s up + 0.8 s down)

        /* ---------- OBSTACLES (Wuthering Waves theme) ----------
           w, h      : drawn size in px. The art is drawn with background-size: contain, so w/h follow the
                       image's aspect ratio to avoid distortion.
           y         : height of the bottom edge above the ground line (px). 0 = standing on the ground.
           hit       : hitbox INSETS in px from each side of the drawn size. Always smaller than the art,
                       so grazing a corner or a sprite edge never kills the player (forgiving hitboxes).
           weight    : spawn chance, as a share of the total (these add up to 100).
           kind      : 'ground' | 'air' use the hitbox; 'pit' is only dangerous to a player standing on the
                       ground (see hitObstacle).
           variants  : optional. A list of { name, weight, ...overrides } (see the Echo Drone). One is picked by weight
                       when the obstacle spawns, and its values are laid on top of the type's own values.
           shardRaise: lifts the middle of the shard arch so shards are not drawn inside the obstacle.
           Ground obstacles, the Tacet Rift and the low Echo Drone are cleared with one normal jump (apex 145 px).
           The high Echo Drone is meant to be ducked under (hold Down / S): jumping over it is only barely
           possible at low speed (measured safe window of about 10 px for a slow drone at the start speed). */
        obstacles: {
            xuanfang: {
                name: 'Xuanfang Block', kind: 'ground', weight: 25,
                imagePath: 'images/obstacle/xuanfang.png',
                w: 100, h: 36, y: 0,
                hit: { l: 8, r: 8, t: 5, b: 0 }
            },
            tacet: {
                name: 'Tacet Rift', kind: 'pit', weight: 20,
                imagePath: null,                       // pure CSS (.obstacle-tacet)
                w: 100, h: 0, y: 0,                    // h: 0 = no height to collide with
                visual: { h: 22, y: -11 },             // the dark patch drawn on the ground line
                hit: { l: 18, r: 18, t: 0, b: 0 }      // danger zone = the middle 64 px of the pit
            },
            /* Echo Drone: flies like the pterodactyl in the Google Dino game (measured on the reference video):
                 - fixed height: each drone keeps the height it spawned at (no vertical movement at all)
                 - straight line, right to left
                 - speed = world speed x (1 +/- speedOffset): the sign is random and fixed per drone, so some
                   drones drift in faster than the ground and some slower (video: -27%, +23%, -25%)
                 - a soft pulsing glow (CSS only, see drone-glow in style.css); the hitbox never changes
               Two heights, picked by weight when it spawns (y = bottom edge above the ground).
               Player hurtbox: standing 8..92 px, ducking 8..45 px. The numbers below keep these rules true:
                 low flyer : hitbox bottom 26 px  (< 45)           -> a ducking player is hit, must JUMP
                 high flyer: hitbox bottom 68 px  (45 < . < 92)    -> standing player is hit, ducking passes under */
            drone: {
                name: 'Echo Drone', kind: 'air', weight: 20,
                imagePath: 'images/obstacle/echo_drone.png',
                w: 84, h: 49, y: 64,
                hit: { l: 16, r: 16, t: 9, b: 4 },
                speedOffset: 0.25,                     // +-25% of the world speed
                variants: [
                    {
                        name: 'low flyer', weight: 50, y: 26,      // (avoid it by jumping)
                        hit: { l: 16, r: 16, t: 9, b: 0 },
                        shardRaise: 0
                    },
                    {
                        name: 'high flyer', weight: 50, y: 64,     // (avoid it by ducking)
                        hit: { l: 16, r: 16, t: 9, b: 4 },
                    }
                ]
            },
            tacetite: {
                name: 'Tacetite Crystal', kind: 'ground', weight: 20,
                imagePath: 'images/obstacle/tacetite.png',
                w: 96, h: 88, y: 0,
                hit: { l: 20, r: 24, t: 8, b: 4 }      // covers the tall spire, not the loose rubble
            },
            debris: {
                name: 'Tech Debris', kind: 'ground', weight: 15,
                imagePath: 'images/obstacle/tech_debris.png',
                w: 124, h: 70, y: 0,
                hit: { l: 14, r: 12, t: 8, b: 4 }
            }
        },

        // Free space between the right edge of one obstacle and the left edge of the next:
        // minGap + a random 0..extraGap. 600 px leaves time to land and jump again even at max speed (320 px/s x 1.3 s = 416 px of airtime).
        spawn: { minGap: 600, extraGap: 150 },

        /* ---------- ECHO SHARDS (collectibles) ----------
           size      : drawn size in px (the image itself is set in style.css: .shard)
           chance    : chance that an obstacle comes with a shard pattern (30%); the pattern is then picked
                       by weight. Obstacles in the air (drones) never get one.
           patterns  : arch = the original coin arch, around the obstacle (dx = offset from the obstacle's
                       left edge, y = height above the screen bottom)
                       line = `count` shards in a straight row, `height` px above the ground
                       wave = like line, but moving up and down: height + sin(...) * amplitude
                       line and wave start `gap` px after the obstacle's right edge, so they are collected
                       while landing, and never inside an obstacle. */
        shard: {
            size: 32,
            chance: 0.6,
            imagePath: 'images/collectibles/echo_shard.png',   // drawn by style.css; listed here for preloading
            patterns: {
                arch: {
                    weight: 1,
                    points: [
                        { dx: -170, y: 90 }, { dx: -120, y: 90 }, { dx: -70, y: 90 },
                        { dx: -30, y: 160 }, { dx: 30, y: 200 }, { dx: 90, y: 160 },
                        { dx: 120, y: 90 }, { dx: 170, y: 90 }, { dx: 220, y: 90 }
                    ]
                },
                line: { weight: 1, count: 5, spacing: 50, gap: 80, height: 80 },
                wave: { weight: 1, count: 5, spacing: 50, gap: 80, height: 72, amplitude: 24 }
            }
        },

        /* ---------- POWER-UPS (Phase 10) ----------
           chance : rolled once for every ground obstacle that spawns; on success a power-up takes the place of the
                    shard pattern that obstacle might have had (0.05 = 5%). Drones never carry one, like shards.
           size   : drawn size in px (the art is pure CSS, see .powerup in style.css)
           heights: height of its bottom edge above the ground line; one is picked at random (80 = grab while running,
                    130 = needs a jump)
           gap    : px between the obstacle's right edge and the power-up (so it is never inside an obstacle)
           types  : weight = share of spawns. Shield: no timer, it lasts until it absorbs one hit.
                    Magnet: duration (s), radius (px, measured from the middle of the player), pullSpeed (px/s, on top of
                    the world scroll), warnAt (s left when the bar and ring start to blink). auraSize = drawn ring (px). */
        powerups: {
            chance: 0.15,
            size: 44,
            heights: [80, 130],
            gap: 120,
            types: {
                shield: { name: 'Shield', weight: 50, auraSize: 124 },
                magnet: { name: 'Magnet', weight: 50, auraSize: 150, duration: 8, radius: 300, pullSpeed: 650, warnAt: 2 }
            }
        },

        // Cosmetic only: names and art. No gameplay numbers here, on purpose.
        characters: {
            aemeath: { name: 'Aemeath' },
            phoebe: { name: 'Phoebe' }
        },
        defaultCharacter: 'aemeath',

        // Phase 6: scenery. Purely visual; no gameplay number depends on anything in here.
        background: {
            scoreStep: 2000,    // the scene changes every 2000 points (as original)
            images: [
                'images/background/bg-jinzhou.jpg',     // default (first scene)
                'images/background/bg-dimforest.jpg',
                'images/background/bg-ruins.jpg',
                'images/background/bg-mire.jpg'
            ],
            aspect: 16 / 9,     // width / height of every image (all four are 1600 x 900)
            zoom: 1.12,         // pictures are drawn 12% taller than the screen and anchored to the top,
                                // so the bottom of each picture sits under the dark floor / below the screen
            mirrored: true,     // every second tile is flipped, so edges that differ still join without a cut
                                // (set false if you ever use images that tile on their own)
            fadeMs: 1200,       // cross-fade time between two scenes
            // Parallax: how fast each layer scrolls, as a fraction of the world speed (obstacles = 1).
            // Farther = slower. Set scenery to 1 for the old "stuck to the ground" look.
            parallax: { scenery: 0.5, mist: 0.75 },
            // Colours of the mist and the dust for each scene (same order as `images`)
            moods: [
                { mist: 'rgba(215, 238, 255, 0.22)', mote: '#c4ecff', shape: 'dust' },    // Jinzhou: sea air
                { mist: 'rgba(196, 150, 255, 0.24)', mote: '#ff9fd8', shape: 'petal' },   // Dim Forest: petals
                { mist: 'rgba(255, 222, 165, 0.16)', mote: '#ffd98a', shape: 'dust' },    // ruins: golden dust
                { mist: 'rgba(255, 196, 140, 0.22)', mote: '#ffb35c', shape: 'dust' }     // mire: warm embers
            ]
        },

        // Drifting dust / petals. Back ones sit behind the player, front ones (smaller, fainter) in front.
        fx: {
            enabled: true,      // false (or open main.html?lowfx): no mist, no particles. For slow computers.
            count: 24,          // back particles
            frontCount: 6,      // front particles
            drift: 22,          // own slow drift to the left (px/s), on top of the parallax below
            parallax: [0.8, 1.5],       // each particle gets a depth in this range (x world speed)
            size: [3, 9]        // px
        },

        // Phase 8: audio. The final volume of every sound = its own `volume` x masterVolume (Settings slider, 0..1).
        // Missing files are not an error: that sound is just silent (one console warning).
        audio: {
            masterVolume: 0.5,                          // default of the Settings slider
            // Phase 10: one looping track per scene. Scene N plays bgm[N % bgm.length] (scene 3 -> bgm1 again).
            bgm: ['audio/bgm1.mp3', 'audio/bgm2.mp3'],
            bgmVolume: 0.6,         // base volume of the music (x masterVolume)
            bgmFadeMs: 2000,        // fade-in time when the music starts (first click, Resume)
            bgmCrossfadeMs: 1800,   // old track fades out while the new one fades in, when the scenery changes
            sfx: {
                shard: { src: 'audio/coin.wav', volume: 1 },            // same sounds as before...
                jump: { src: 'audio/jump.wav', volume: 1 },
                lose: { src: 'audio/lose.wav', volume: 1 },
                explosion: { src: 'audio/explosion.ogg', volume: 1 },
                click: { src: 'audio/click.wav', volume: 0.8 },         // ...plus a click for every UI button
                land: { src: 'audio/jump.wav', volume: 0.45, rate: 0.8 },  // landing: jump.wav, quieter and lower (rate 0.8)
                // Phase 10: shield break = explosion.ogg at low volume (its own element, so the Game Over sound chain is untouched)
                shieldBreak: { src: 'audio/explosion.ogg', volume: 0.3 },
                powerup: { src: 'audio/coin.wav', volume: 0.9, rate: 1.4 }  // pick-up: coin.wav, higher (no new file needed)
            }
        },

        // Phase 8: small visual feedback. Pure decoration; no gameplay number depends on it.
        juice: {
            dustLift: 4,        // px above the ground line where the dust puffs sit
            textHeadPad: 6      // px between the top of the player's head and the floating "+1"
        }
    });

    // Jump physics derived from height and airtime: peak = g*T^2/8, v0 = g*T/2
    const GRAVITY = 8 * CONFIG.jump.height / (CONFIG.jump.duration ** 2);
    const JUMP_VELOCITY = 4 * CONFIG.jump.height / CONFIG.jump.duration;

    /* ======================================================
     * STATE
     * ====================================================== */
    const State = Object.freeze({ MENU: 'menu', SELECTING: 'selecting', PLAYING: 'playing', PAUSED: 'paused', GAME_OVER: 'gameover' });

    const game = {
        state: State.MENU,
        character: CONFIG.defaultCharacter,   // 'aemeath' | 'phoebe'
        distance: 0,        // px travelled; score = floor(distance), like the original (1 point per px)
        scroll: 0,          // background scroll position (px)
        score: 0,
        shards: 0,          // Echo Shards collected this run
        shield: false,      // Phase 10: Shield power-up active (absorbs one obstacle hit)
        magnet: 0,          // Phase 10: seconds of Magnet left (0 = off)
        bestScore: 0,       // best score ever, kept in localStorage (loaded in init)
        lift: 0,            // player height above the ground (px)
        vy: 0,              // vertical speed (px/s)
        airborne: false,
        bgIndex: 0,
        speed: CONFIG.speed,    // live world speed (px/s), grows with the score
        ducking: false,         // true while the player is squashed under the lower hurtbox
        duckHeld: false,        // is the duck key down right now?
        nextGap: 0,             // free space required before the next obstacle spawns (px)
        next: null,             // the next obstacle, rolled in advance: { id, variant, factor }
        gameOverAt: 0,
        selectingAt: 0
    };

    const obstacles = [];   // { el, x, y, w, h, type, kind, hit }
    const shards = [];
    const powerups = [];  // Phase 10: { el, x, y, w, h, type }
    const sparks = [];    // short-lived collection effects, scrolled with the world

    const stats = { jumps: 0, restarts: 0 };   // read by the debug overlay / tests

    let rafId = 0;          // 0 = loop not running (guards against duplicate loops)
    let activeLoops = 0;
    let lastTime = 0;
    let viewW = -1, viewH = -1, tileW = 0, tileH = 0, spawnX = 0;   // -1: not measured yet, so the first measure() always runs
    let activeBg = 1;       // index of the visible background layer
    let bgToken = 0;        // latest setBackground() call; an older cross-fade that finishes late is dropped
    const layerImage = ['', ''];   // picture of each background layer, re-applied when the tiles are rebuilt
    const motes = [];       // drifting particles { el, x, y, depth, front }
    const urlLowFx = /[?&]lowfx/.test(location.search);   // test aid: ?lowfx forces Low FX on at load
    // Player settings (Settings modal). Loaded in init(), kept in localStorage.
    const settings = { lowFx: false, mute: false };
    const isLowFx = () => settings.lowFx;
    let modalName = '';     // which modal is open on top of the menu: '' | 'howto' | 'settings'
    let modalOpener = null; // the button that opened it (gets the focus back on close)
    const MIST_LOOP = 1800; // px; mist gradient tiles are 1800 / 900 / 600, so this length loops without a seam
    let playerAnim = '';    // current value of #player[data-anim]
    let initialized = false;
    const showHitboxes = /[?&]hitboxes/.test(location.search);   // test aid: draws collision boxes
    let hurtboxEl = null;
    let uidCounter = 0;
    let godMode = false;    // ?debug only: EchoRun.debug.god(true) makes the player untouchable

    /* ======================================================
     * DOM
     * ====================================================== */
    const $ = (id) => document.getElementById(id);
    const board = $('board');
    const area = $('area');
    const playerEl = $('player');
    const scoreEl = $('score');
    const shardEl = $('shard');
    const bestEl = $('best');
    const gameOverEl = $('game-over');
    const finalBestEl = $('final-best');
    const finalScoreEl = $('final-score');
    const finalShardsEl = $('final-shards');
    const menuBestEl = $('menu-best');
    const retryBtn = $('retry-button');
    const selectBtn = $('select-button');
    const backBtn = $('back-button');
    const playBtn = $('play-button');
    const howtoBtn = $('howto-button');
    const settingsBtn = $('settings-button');
    const pauseBtn = $('pause-button');
    const resumeBtn = $('resume-button');
    const restartBtn = $('restart-button');
    const pauseMenuBtn = $('pause-menu-button');
    const gameOverMenuBtn = $('gameover-menu-button');
    const menuPane = $('menu-pane');
    const modalEls = { howto: $('howto-modal'), settings: $('settings-modal') };
    const lowFxSwitch = $('opt-lowfx');
    const muteSwitch = $('opt-mute');
    const volSlider = $('vol-slider');
    const volValue = $('vol-value');
    // Where the keyboard focus goes when a screen opens, so Enter / Space / arrows work at once
    const focusOnEnter = { [State.MENU]: playBtn, [State.PAUSED]: resumeBtn, [State.GAME_OVER]: retryBtn };
    const cardEls = [...document.querySelectorAll('.char-card')];
    const characterIds = cardEls.map((c) => c.dataset.char);
    const bgLayers = [$('bg-a'), $('bg-b')];
    const mistEl = $('mist');
    const moteLayers = [$('particles'), $('particles-front')];
    const shieldAuraEl = $('shield-aura');
    const magnetAuraEl = $('magnet-aura');
    const shieldChipEl = $('shield-chip');
    const magnetChipEl = $('magnet-chip');
    const magnetFillEl = $('magnet-fill');

    let shownScore = -1, shownShards = -1;   // HUD only touches the DOM when a value changes
    const shownPU = { shield: false, magnet: false, ending: false, fill: -1 };   // same idea for the power-up indicators

    /* ======================================================
     * AUDIO (Phase 8)
     * ======================================================
     * Sound effects: one <audio> per sound. Final volume = the sound's own base volume x masterVolume, and nothing
     * plays while Mute is on (see play()).
     * Music (BGM): one looping <audio>. Browsers refuse to play sound before the player has touched the page, so the
     * music starts on the first click / tap / key press (onFirstInput) with a fade-in. It pauses together with the
     * game (State.PAUSED) or a hidden tab, and fades in again when it resumes.
     * A file that does not exist only produces a console warning; the game itself keeps running. */
    const clamp01 = (v) => Math.min(1, Math.max(0, v));
    let masterVolume = CONFIG.audio.masterVolume;        // 0..1, the Settings slider (loaded from localStorage in loadSettings)

    const warnIfBroken = (sound, src) => {
        sound.el.addEventListener('error', () => {
            sound.failed = true;                         // read by endGame(): no explosion sound means no 'ended' event
            console.warn(`[Echo Run] Audio file missing or not playable: ${src}`);
        }, { once: true });
    };

    const makeSfx = ({ src, volume = 1, rate = 1 }) => {
        const el = new Audio(src);
        el.preload = 'auto';
        if (rate !== 1) {                                // browsers keep the pitch when the speed changes; switch that off,
            el.preservesPitch = false;                   // so that a slower sound is also a LOWER sound
            el.mozPreservesPitch = false;
            el.webkitPreservesPitch = false;
        }
        const sound = { el, volume, rate, failed: false };
        warnIfBroken(sound, src);
        return sound;
    };

    const sfx = Object.fromEntries(Object.entries(CONFIG.audio.sfx).map(([name, def]) => [name, makeSfx(def)]));

    function play(sound) {
        if (settings.mute) return;                       // Settings > Mute audio
        const volume = clamp01(sound.volume * masterVolume);   // Settings > Volume slider
        if (volume === 0) return;
        const a = sound.el;
        a.volume = volume;
        a.playbackRate = sound.rate;
        a.currentTime = 0;
        const p = a.play();
        if (p && typeof p.catch === 'function') p.catch(() => { /* blocked until the first user input, or file missing */ });
    }

    function stopAllSounds() {                           // effects only; the music is handled by syncBgm()
        Object.values(sfx).forEach(({ el }) => { el.pause(); el.currentTime = 0; });
    }

    /* ---------- background music (Phase 10: one track per scene, cross-faded) ----------
       Every track in CONFIG.audio.bgm gets its own looping <audio>. `bgm.index` is the track that SHOULD be playing
       (scene number % number of tracks). A track has a `gain` (0..1) that one small requestAnimationFrame chain moves
       towards its goal; the real element volume is gain x bgmTarget() (base volume x master volume, 0 when muted), so
       the Volume slider and Mute still work in the middle of a fade. When the scenery changes, the old track's goal
       becomes 0 and the new one's becomes 1 at the same time = a cross-fade. */
    const bgmTracks = CONFIG.audio.bgm.map((src) => {
        const el = new Audio(src);
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0;
        const track = { el, src, gain: 0, goal: 0, fade: null, failed: false };
        el.addEventListener('error', () => {
            track.failed = true;
            if (bgmAllFailed()) detachBgmUnlock();
            console.warn(`[Echo Run] Audio file missing or not playable: ${src} (that scene runs without music)`);
        });
        return track;
    });
    const bgm = {
        unlocked: false,                                 // the player has clicked / pressed a key at least once
        index: 0,                                        // track that should be playing now
        fadeRaf: 0                                       // its OWN short requestAnimationFrame chain; the game loop is not involved
    };

    const bgmAllFailed = () => bgmTracks.length === 0 || bgmTracks.every((t) => t.failed);
    const bgmTarget = () => (settings.mute ? 0 : clamp01(CONFIG.audio.bgmVolume * masterVolume));
    const bgmWanted = () => bgm.unlocked && !bgmAllFailed() && game.state !== State.PAUSED && !document.hidden;

    // Slider / Mute / a fade step: the element volume of every track follows (gain x target)
    function applyBgmVolume() {
        const target = bgmTarget();
        for (const t of bgmTracks) t.el.volume = clamp01(target * t.gain);
    }

    function cancelBgmFade() {
        if (bgm.fadeRaf) cancelAnimationFrame(bgm.fadeRaf);
        bgm.fadeRaf = 0;
        bgmTracks.forEach((t) => { t.fade = null; });
    }

    // One animation step for every track that is fading (smoothstep)
    function bgmStep(now) {
        let busy = false;
        for (const t of bgmTracks) {
            const f = t.fade;
            if (!f) continue;
            const k = clamp01((now - f.t0) / f.dur);     // clamp: the first frame's timestamp can be slightly before t0
            t.gain = f.from + (f.to - f.from) * (k * k * (3 - 2 * k));
            if (k >= 1) {
                t.fade = null;
                t.gain = f.to;
                if (f.to === 0) { t.el.pause(); t.el.currentTime = 0; }   // faded out: stop it; it starts again from 0 next time
            } else busy = true;
        }
        applyBgmVolume();
        bgm.fadeRaf = busy ? requestAnimationFrame(bgmStep) : 0;
    }

    function fadeTrack(t, to, ms) {
        t.goal = to;
        t.fade = { from: t.gain, to, t0: performance.now(), dur: Math.max(1, ms) };
        if (!bgm.fadeRaf) bgm.fadeRaf = requestAnimationFrame(bgmStep);
    }

    function startTrack(t, fadeMs) {
        t.gain = 0;
        t.el.volume = 0;
        const p = t.el.play();                           // the very first call happens inside a click / key handler
        fadeTrack(t, 1, fadeMs);
        if (p && typeof p.then === 'function') {
            p.then(detachBgmUnlock, (err) => {
                // Still blocked by the autoplay policy: wait for the next click / key. Any other error
                // (missing file...) is reported by the 'error' listener above.
                if (err && err.name === 'NotAllowedError') { bgm.unlocked = false; pauseAllBgm(); }
            });
        }
    }

    // PAUSED / hidden tab / not unlocked: everything stops at once. The current track resumes from the same spot.
    function pauseAllBgm() {
        cancelBgmFade();
        bgmTracks.forEach((t, i) => {
            t.el.pause();
            if (i !== bgm.index) t.el.currentTime = 0;
            t.gain = 0;
            t.goal = 0;
        });
    }

    // Makes the music match the game: the current scene's track plays (fading in, or cross-fading from the old one),
    // every other track fades out. Called whenever the state changes, the scenery changes, the tab is hidden / shown
    // and from the first user input. Calling it again when nothing changed does nothing.
    function syncBgm() {
        if (bgmAllFailed()) return;
        if (!bgmWanted()) { pauseAllBgm(); return; }
        const cross = CONFIG.audio.bgmCrossfadeMs;
        const othersPlaying = bgmTracks.some((t, i) => i !== bgm.index && !t.el.paused);
        bgmTracks.forEach((t, i) => {
            if (t.failed) return;
            if (i === bgm.index) {
                if (t.el.paused) startTrack(t, othersPlaying ? cross : CONFIG.audio.bgmFadeMs);
                else if (t.goal !== 1) fadeTrack(t, 1, cross);
            } else if (!t.el.paused && t.goal !== 0) {
                fadeTrack(t, 0, cross);
            }
        });
    }

    // The scenery changed: pick that scene's track (called from setBackground)
    function setBgmScene(sceneIndex) {
        bgm.index = sceneIndex % bgmTracks.length;
        syncBgm();
    }

    // iOS / Safari want every audio element to be started once from a user gesture. So on the first input the
    // other tracks are started MUTED and stopped again at once; later crossfades are then allowed to start them.
    function primeTrack(t) {
        if (t.failed || !t.el.paused) return;
        t.el.muted = true;
        const done = () => {
            t.el.muted = false;
            if (t.goal === 0) { t.el.pause(); t.el.currentTime = 0; }
        };
        const p = t.el.play();
        if (p && typeof p.then === 'function') p.then(done, () => { t.el.muted = false; });
        else done();
    }

    // Autoplay policy: the music may only start from inside a user gesture. Pointer-down counts for a mouse,
    // pointer-up for a touch screen, and a key press counts for the keyboard (not Esc).
    const UNLOCK_EVENTS = ['pointerdown', 'pointerup', 'click', 'keydown'];

    function onFirstInput(e) {
        if (bgm.unlocked || bgmAllFailed()) return;
        if (e.type === 'keydown' && (e.key === 'Escape' || e.code === 'Escape')) return;
        bgm.unlocked = true;
        syncBgm();
        bgmTracks.forEach((t, i) => { if (i !== bgm.index) primeTrack(t); });
    }

    function detachBgmUnlock() {
        UNLOCK_EVENTS.forEach((type) => window.removeEventListener(type, onFirstInput, true));
    }

    /* ======================================================
     * SETUP HELPERS
     * ====================================================== */
    function preloadImages() {
        const urls = [
            ...CONFIG.background.images,
            ...Object.keys(CONFIG.characters).flatMap((id) => [
                `images/characters/${id}_sheet.png`,
                `images/characters/${id}_full.png`,
                `images/characters/${id}_portrait.jpg`
            ]),
            ...Object.values(CONFIG.obstacles).map((t) => t.imagePath).filter(Boolean),
            CONFIG.shard.imagePath, 'images/effect/explode.png'
        ];
        // Keep references so the browser does not drop them from cache
        preloadImages.cache = urls.map((u) => { const i = new Image(); i.src = u; return i; });
        preloadImages.byUrl = new Map(urls.map((u, k) => [u, preloadImages.cache[k]]));   // for decode() before a fade
    }

    function measure() {
        if (board.clientWidth === viewW && board.clientHeight === viewH) return;   // nothing changed: keep the tiles and particles
        viewW = board.clientWidth;
        viewH = board.clientHeight;

        // Scenery: pictures are drawn zoom x the screen height, anchored to the top
        const bg = CONFIG.background;
        tileH = viewH * bg.zoom;
        tileW = tileH * bg.aspect;
        const period = tileW * (bg.mirrored ? 2 : 1);   // distance after which the strip looks the same again
        bgLayers.forEach((layer, i) => {
            layer.style.width = (viewW + period) + 'px';
            layer.style.height = tileH + 'px';
            buildTiles(layer, i);
        });
        mistEl.style.width = (viewW + MIST_LOOP) + 'px';
        board.style.setProperty('--ground', CONFIG.groundY + 'px');
        board.style.setProperty('--bg-fade', bg.fadeMs + 'ms');

        buildMotes();
        spawnX = Math.max(viewW + CONFIG.spawnMargin, CONFIG.minSpawnX);
    }

    // Fills a background layer with tiles: [picture][mirrored picture][picture]...
    function buildTiles(layer, layerIndex) {
        layer.textContent = '';
        const bg = CONFIG.background;
        const count = Math.ceil(layer.offsetWidth / tileW) + 1;
        for (let i = 0; i < count; i++) {
            const tile = document.createElement('div');
            tile.className = 'bg-tile' + (bg.mirrored && i % 2 === 1 ? ' is-flipped' : '');
            tile.style.left = (i * tileW) + 'px';
            tile.style.width = (tileW + 1) + 'px';          // 1 px overlap: no hairline gap at sub-pixel positions
            if (layerImage[layerIndex]) tile.style.backgroundImage = layerImage[layerIndex];
            layer.appendChild(tile);
        }
    }

    function applyLayerImage(layerIndex, url) {
        layerImage[layerIndex] = `url('${url}')`;
        bgLayers[layerIndex].querySelectorAll('.bg-tile').forEach((t) => { t.style.backgroundImage = layerImage[layerIndex]; });
    }

    // Switches the scene. instant = true: no fade (start of a run). Otherwise the new picture is decoded first, so
    // the cross-fade never starts on a blank layer.
    function setBackground(index, instant = false) {
        game.bgIndex = index;
        setBgmScene(index);                              // Phase 10: the music follows the scenery (cross-fade)
        const token = ++bgToken;
        const url = CONFIG.background.images[index];

        const swap = () => {
            if (token !== bgToken) return;                   // a newer scene was requested meanwhile
            const prev = bgLayers[activeBg];
            const next = bgLayers[1 - activeBg];
            applyLayerImage(1 - activeBg, url);
            applyMood(index);
            if (instant) { prev.style.transition = 'none'; next.style.transition = 'none'; board.style.transition = 'none'; }
            next.classList.add('is-visible');
            prev.classList.remove('is-visible');
            if (instant) {
                void next.offsetWidth;                       // apply without a fade
                prev.style.transition = ''; next.style.transition = ''; board.style.transition = '';
            }
            activeBg = 1 - activeBg;
        };

        const img = preloadImages.byUrl && preloadImages.byUrl.get(url);
        if (instant || !img || typeof img.decode !== 'function') { swap(); return; }
        img.decode().then(swap, swap);                       // decode failed (e.g. missing file): fade anyway
    }

    // Mist and dust colours for a scene (they fade with the picture, see @property in style.css)
    function applyMood(index) {
        const mood = CONFIG.background.moods[index] || CONFIG.background.moods[0];
        board.style.setProperty('--mist', mood.mist);
        board.style.setProperty('--mote', mood.mote);
        board.dataset.mote = mood.shape;                     // 'dust' | 'petal'
        board.dataset.scene = index;
    }

    /* ---------- drifting particles ---------- */
    function buildMotes() {
        motes.length = 0;
        moteLayers.forEach((l) => { l.textContent = ''; });
        const fx = CONFIG.fx;
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        board.classList.toggle('lowfx', isLowFx());          // CSS hides the mist and the particle layers
        if (reduce || isLowFx()) return;
        const rand = (a, b) => a + Math.random() * (b - a);
        const make = (front) => {
            const el = document.createElement('div');
            el.className = 'mote';
            const size = front ? rand(fx.size[0], fx.size[0] + 2) : rand(fx.size[0], fx.size[1]);
            el.style.width = el.style.height = size.toFixed(1) + 'px';
            if (front) el.style.opacity = '0.5';                // faint: they pass in front of the action
            const inner = document.createElement('i');
            inner.style.setProperty('--float', rand(3, 7).toFixed(1) + 's');
            inner.style.setProperty('--delay', (-rand(0, 7)).toFixed(1) + 's');
            el.appendChild(inner);
            moteLayers[front ? 1 : 0].appendChild(el);
            motes.push({
                el, front,
                x: rand(0, viewW), y: rand(viewH * 0.12, viewH * 0.9),
                depth: front ? rand(fx.parallax[1], fx.parallax[1] + 0.5) : rand(fx.parallax[0], fx.parallax[1])
            });
        };
        for (let i = 0; i < fx.count; i++) make(false);
        for (let i = 0; i < fx.frontCount; i++) make(true);
    }

    // dx = how far the world moved this frame. Nearer (bigger depth) particles move faster than farther ones.
    function updateMotes(dt, dx) {
        const drift = CONFIG.fx.drift * dt;
        for (const m of motes) {
            m.x -= dx * m.depth + drift * m.depth;
            if (m.x < -24) {                                 // left the screen: come back in from the right
                m.x = viewW + 24 + Math.random() * 80;
                m.y = viewH * 0.12 + Math.random() * viewH * 0.78;
            }
        }
    }

    /* ======================================================
     * GAME LOOP (one loop, delta time)
     * ====================================================== */
    function startLoop() {
        if (rafId) return;                               // already running: never start a second loop
        lastTime = performance.now();
        activeLoops++;
        rafId = requestAnimationFrame(frame);
    }

    function stopLoop() {
        if (!rafId) return;
        cancelAnimationFrame(rafId);
        rafId = 0;
        activeLoops--;
    }

    function frame(now) {
        rafId = requestAnimationFrame(frame);            // schedule first so stopLoop() can cancel it
        const dt = Math.min((now - lastTime) / 1000, CONFIG.maxDelta);
        lastTime = now;
        if (dt > 0 && game.state === State.PLAYING) update(dt);   // MENU / SELECTING / PAUSED / GAME_OVER: the world is frozen
        render();
        if (debugEl) updateDebug(dt);
    }

    /* ======================================================
     * UPDATE
     * ====================================================== */
    function update(dt) {
        if (game.state !== State.PLAYING) return;        // second guard: nothing simulates outside PLAYING
        // Speed ramp: +speedStep px/s per speedStepScore points, capped at maxSpeed
        game.speed = Math.min(CONFIG.maxSpeed,
            CONFIG.speed + Math.floor(game.score / CONFIG.speedStepScore) * CONFIG.speedStep);
        const dx = game.speed * dt;

        // Distance and score (1 point per px, as the original's 1 px per tick)
        game.distance += dx;
        game.scroll += dx;
        game.score = Math.floor(game.distance);

        // Jump (exact constant-gravity integration)
        if (game.airborne) {
            game.lift += game.vy * dt - 0.5 * GRAVITY * dt * dt;
            game.vy -= GRAVITY * dt;
            if (game.lift <= 0) {
                game.lift = 0;
                game.vy = 0;
                game.airborne = false;
                onLand();                                // Phase 8: landing sound + dust (no effect on the physics)
                if (game.duckHeld) setDucking(true);     // key still down when landing: duck again
            }
        }

        // Background changes every `scoreStep` points
        const bgIdx = Math.floor(game.score / CONFIG.background.scoreStep) % CONFIG.background.images.length;
        if (bgIdx !== game.bgIndex) setBackground(bgIdx);

        updateMotes(dt, dx);                             // visual only

        // Move everything right-to-left, remove what has left the screen
        scrollEntities(obstacles, dx);
        scrollEntities(shards, dx);
        scrollEntities(powerups, dx);                    // Phase 10: power-ups scroll with the world
        scrollEntities(sparks, dx);

        // Spawn
        const last = obstacles[obstacles.length - 1];
        if (!last || last.x + last.w + game.nextGap <= spawnX) spawnObstacle();

        // Phase 10: Magnet countdown + pull (before the pick-up test, so a shard that arrives is collected at once)
        updateMagnet(dt);

        // Collisions
        collectShards();
        collectPowerups();
        hitObstacle();                                   // ends the run itself when something is hit
    }

    function scrollEntities(list, dx) {
        for (let i = list.length - 1; i >= 0; i--) {
            const e = list[i];
            e.x -= dx * e.speedMul;                      // 1 for everything except drones
            if (e.x + e.w < -CONFIG.despawnMargin) {
                e.el.remove();
                list.splice(i, 1);
            }
        }
    }

    /* ---------- spawning ---------- */
    function createEntity(className, x, y, w, h) {
        const el = document.createElement('div');
        el.className = className;
        el.style.width = w + 'px';
        el.style.height = h + 'px';
        area.appendChild(el);
        return { el, x, y, w, h, speedMul: 1 };
    }

    // Weighted random choice over CONFIG.obstacles (weights need not add up to exactly 100)
    function pickObstacleType() {
        const types = Object.keys(CONFIG.obstacles);
        const total = types.reduce((sum, id) => sum + CONFIG.obstacles[id].weight, 0);
        let roll = Math.random() * total;
        for (const id of types) {
            roll -= CONFIG.obstacles[id].weight;
            if (roll < 0) return id;
        }
        return types[types.length - 1];
    }

    // Picks one entry of a weighted list ({ weight } on each entry)
    function pickWeighted(list) {
        const total = list.reduce((sum, e) => sum + e.weight, 0);
        let roll = Math.random() * total;
        for (const e of list) {
            roll -= e.weight;
            if (roll < 0) return e;
        }
        return list[list.length - 1];
    }

    // Returns the obstacle's settings: its type, with the chosen variant (if it has any) laid on top
    function resolveType(id, variantName) {
        const t = CONFIG.obstacles[id];
        if (!t.variants) return t;
        const v = variantName ? t.variants.find((e) => e.name === variantName) : pickWeighted(t.variants);
        return { ...t, ...v };
    }

    function createObstacle(id, x, variantName, speedFactor) {
        const t = resolveType(id, variantName);
        const drawH = t.visual ? t.visual.h : t.h;
        const y = CONFIG.groundY + (t.visual ? t.visual.y : t.y);
        const o = createEntity(`obstacle obstacle-${id}`, x, y, t.w, drawH);
        o.type = id;
        o.uid = ++uidCounter;
        o.kind = t.kind;
        o.hit = t.hit;
        o.variant = t.name;
        o.shardRaise = t.shardRaise || 0;
        // Pterodactyl-style speed: a drone flies a little faster or slower than the ground. The factor is
        // fixed for the whole flight; its height never changes (o.y stays what it was at spawn).
        o.speedFactor = t.speedOffset ? (speedFactor !== undefined ? speedFactor : randomOffset(t.speedOffset)) : 0;
        o.speedMul = 1 + o.speedFactor;
        if (t.imagePath) o.el.style.backgroundImage = `url('${t.imagePath}')`;
        if (showHitboxes) {                              // ?hitboxes: draw the real collision box in red
            const box = document.createElement('div');
            box.className = 'hitbox-debug';
            box.style.cssText = `left:${t.hit.l}px;right:${t.hit.r}px;top:${t.hit.t}px;bottom:${t.hit.b}px`;
            o.el.appendChild(box);
        }
        return o;
    }

    const randomOffset = (m) => (Math.random() < 0.5 ? -m : m);

    // Rolls the next obstacle in advance, so the gap in front of it can be sized for it
    function rollNext() {
        const id = pickObstacleType();
        const t = resolveType(id);
        return {
            id,
            variant: CONFIG.obstacles[id].variants ? t.name : undefined,
            factor: t.speedOffset ? randomOffset(t.speedOffset) : undefined
        };
    }

    // A drone does not move at world speed, so the free space around it changes while it crosses the
    // screen. These pads add that change to the gap, so the minimum gap still holds when the player
    // reaches the obstacles. `travel` = how far an obstacle moves from its spawn point to the player.
    const travel = () => spawnX - (CONFIG.player.x + CONFIG.player.hurtbox.right);
    // slow drone (f < 0): the obstacle spawned behind it catches up
    const gapPadAfter = (f) => (f < 0 ? (-f / (1 + f)) * travel() : 0);
    // fast drone (f > 0): it catches up with the obstacle in front of it
    const gapPadBefore = (f) => (f > 0 ? f * travel() : 0);

        function spawnObstacle() {
        const spec = game.next || rollNext();
        const obstacle = createObstacle(spec.id, spawnX, spec.variant, spec.factor);
        obstacles.push(obstacle);

        game.next = rollNext();
        game.nextGap = CONFIG.spawn.minGap + Math.random() * CONFIG.spawn.extraGap
            + gapPadAfter(obstacle.speedFactor) + gapPadBefore(game.next.factor || 0);

        if (obstacle.kind !== 'air') {
            // 1. Cek Koin dulu (Bisa muncul)
            if (Math.random() < CONFIG.shard.chance) {
                const patterns = CONFIG.shard.patterns;
                const name = pickWeighted(Object.keys(patterns).map((n) => ({ name: n, weight: patterns[n].weight }))).name;
                spawnShardPattern(name, obstacle);
            }
            // 2. Cek Power-up (Bisa muncul BARENGAN Koin, bukan menggantikan)
            if (Math.random() < CONFIG.powerups.chance) {
                spawnPowerupNear(obstacle); 
            }
        }
    }

    /* ---------- Phase 10: power-ups ----------
       Spawned like shards (a plain entity in `area`, moved with transform by render()), but kept in their own list
       so the shard code is untouched. They scroll at the world speed. */
    function pickPowerupType() {
        const types = CONFIG.powerups.types;
        const list = Object.keys(types)
            .filter((id) => !(id === 'shield' && game.shield))   // no point in a second Shield while one is active
            .map((id) => ({ id, weight: types[id].weight }));
        return pickWeighted(list).id;
    }

    function spawnPowerup(id, x, y) {
        const P = CONFIG.powerups;
        const p = createEntity(`powerup powerup-${id}`, x, y, P.size, P.size);
        p.type = id;
        // The art is CSS only: a glowing hexagon with a small shield / horseshoe-magnet drawn inside (see style.css)
        p.el.innerHTML = '<span class="pu-hex"><span class="pu-hex-in"><span class="pu-icon"></span></span></span>';
        p.el.style.animationDelay = `${(-Math.random()).toFixed(2)}s`;
        powerups.push(p);
        return p;
    }

    function spawnPowerupNear(obstacle) {
        const P = CONFIG.powerups;
        const height = P.heights[Math.floor(Math.random() * P.heights.length)];
        spawnPowerup(pickPowerupType(), obstacle.x + obstacle.w + P.gap, CONFIG.groundY + height);
    }

    // Where the shards of a pattern go: [{ x, y }, ...] (x = left edge, y = bottom edge above the screen bottom)
    function patternPoints(name, obstacle) {
        const p = CONFIG.shard.patterns[name];
        if (name === 'arch') {
            const centre = (obstacle.w - 60) / 2;        // the arch was made for a 60 px obstacle
            return p.points.map((c) => ({
                x: obstacle.x + c.dx + centre,
                y: c.y > 90 ? c.y + obstacle.shardRaise : c.y
            }));
        }
        const x0 = obstacle.x + obstacle.w + p.gap;
        const pts = [];
        for (let i = 0; i < p.count; i++) {
            const wave = name === 'wave' ? Math.sin(i * Math.PI / 2) * p.amplitude : 0;   // 0, +a, 0, -a, 0
            pts.push({ x: x0 + i * p.spacing, y: CONFIG.groundY + p.height + wave });
        }
        return pts;
    }

    function spawnShardPattern(name, obstacle) {
        for (const pt of patternPoints(name, obstacle)) {
            const shard = createEntity('shard', pt.x, pt.y, CONFIG.shard.size, CONFIG.shard.size);
            shard.speedMul = obstacle.speedMul;
            shard.el.style.animationDelay = `${(-Math.random() * 5).toFixed(2)}s`;   // shards do not spin in lockstep
            shards.push(shard);
        }
    }

    // Sparkle where a shard was collected: a CSS animation, removed when it ends
    function spawnSpark(x, y) {
        const spark = createEntity('shard-spark', x, y, CONFIG.shard.size, CONFIG.shard.size);
        spark.el.innerHTML = '<span class="spark-glow"></span><span class="spark-bit a"></span><span class="spark-bit b"></span>';
        spark.speedMul = 1;                              // stays in the world, so it scrolls past with it
        // `animationend` bubbles up from the three animated children; the first one removes the whole effect
        sparks.push(spark);
        spark.el.addEventListener('animationend', () => {
            spark.el.remove();
            const i = sparks.indexOf(spark);
            if (i !== -1) sparks.splice(i, 1);
        }, { once: true });
    }

    /* ---------- Phase 8: jump / landing dust and the floating "+1" ----------
       Short-lived DOM elements animated by CSS only (transform + opacity). Each one is positioned once when it is
       created and removes itself on `animationend` (or `animationcancel`); clearWorld() removes any that are left
       when a run is thrown away, so nothing piles up in the DOM. */
    const reduceMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const motionAllowed = () => !(reduceMotionQuery && reduceMotionQuery.matches);   // same rule as the drifting particles

    function addTemporary(el) {
        const remove = () => el.remove();
        el.addEventListener('animationend', remove, { once: true });
        el.addEventListener('animationcancel', remove, { once: true });
        area.appendChild(el);
    }

    // big = false: small puff when the player leaves the ground; true: larger puff when the player lands
    function spawnDust(big) {
        if (!motionAllowed()) return;
        const hb = CONFIG.player.hurtbox;
        const el = document.createElement('div');
        el.className = big ? 'dust dust-land' : 'dust';
        el.style.left = (CONFIG.player.x + (hb.left + hb.right) / 2) + 'px';   // under the middle of the feet
        el.style.bottom = (CONFIG.groundY + CONFIG.juice.dustLift) + 'px';
        addTemporary(el);
    }

    // Text that floats up from above the player's head (the head is lower while ducking)
    function spawnFloatText(text, extraClass) {
        if (!motionAllowed()) return;
        const p = CONFIG.player, hb = p.hurtbox;
        const head = (game.ducking ? hb.top * p.duckScaleY : hb.top) + CONFIG.juice.textHeadPad;
        const el = document.createElement('div');
        el.className = extraClass ? `float-text ${extraClass}` : 'float-text';
        el.textContent = text;
        el.style.left = (p.x + (hb.left + hb.right) / 2) + 'px';
        el.style.bottom = (CONFIG.groundY + game.lift + head) + 'px';
        addTemporary(el);
    }

    // The player touches the ground again after a jump
    function onLand() {
        play(sfx.land);                                  // jump.wav, quieter and at playbackRate 0.8
        spawnDust(true);
    }

    /* ---------- collisions ---------- */
    function overlaps(a, b) {
        return a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
    }

    function playerBox(def) {
        const px = CONFIG.player.x;
        const py = CONFIG.groundY + game.lift;
        return { x1: px + def.left, x2: px + def.right, y1: py + def.bottom, y2: py + def.top };
    }

    // The player's current hurtbox: the top drops while ducking
    function currentHurtbox() {
        const hb = CONFIG.player.hurtbox;
        return game.ducking ? { ...hb, top: CONFIG.player.duckHurtTop } : hb;
    }

    const entityBox = (e) => ({ x1: e.x, x2: e.x + e.w, y1: e.y, y2: e.y + e.h });

    function collectShards() {
        const pick = playerBox(CONFIG.player.pickupbox);
        for (let i = shards.length - 1; i >= 0; i--) {
            const s = shards[i];
            if (overlaps(pick, entityBox(s))) {          // same AABB test as before
                spawnSpark(s.x, s.y);
                s.el.remove();
                shards.splice(i, 1);
                game.shards++;
                play(sfx.shard);
                spawnFloatText('+1');                    // Phase 8
            }
        }
    }

    /* ---------- Phase 10: power-up effects ---------- */
    // Same pick-up box as the shards
    function collectPowerups() {
        const pick = playerBox(CONFIG.player.pickupbox);
        for (let i = powerups.length - 1; i >= 0; i--) {
            const p = powerups[i];
            if (!overlaps(pick, entityBox(p))) continue;
            spawnSpark(p.x + (p.w - CONFIG.shard.size) / 2, p.y + (p.h - CONFIG.shard.size) / 2);
            p.el.remove();
            powerups.splice(i, 1);
            applyPowerup(p.type);
        }
    }

    function applyPowerup(id) {
        play(sfx.powerup);
        if (id === 'shield') {
            game.shield = true;                          // picking up a second one changes nothing: it is one hit either way
            spawnFloatText('SHIELD');
        } else if (id === 'magnet') {
            game.magnet = CONFIG.powerups.types.magnet.duration;   // picking one up while active refills the timer
            spawnFloatText('MAGNET', 'is-purple');
        }
        renderPowerupUI();
    }

    // Counts the Magnet down (only called from update(), so it stands still while paused) and pulls shards in
    function updateMagnet(dt) {
        if (game.magnet <= 0) return;
        game.magnet = Math.max(0, game.magnet - dt);
        const m = CONFIG.powerups.types.magnet;
        const hb = CONFIG.player.hurtbox;
        const cx = CONFIG.player.x + (hb.left + hb.right) / 2;
        const cy = CONFIG.groundY + game.lift + (hb.bottom + hb.top) / 2;
        const maxStep = m.pullSpeed * dt;
        for (const s of shards) {
            const dx = cx - (s.x + s.w / 2);
            const dy = cy - (s.y + s.h / 2);
            const dist = Math.hypot(dx, dy);
            if (dist > m.radius || dist === 0) continue;
            const step = Math.min(dist, maxStep);        // never overshoots the player
            s.x += (dx / dist) * step;
            s.y += (dy / dist) * step;
        }
    }

    // The Shield took a hit: it is used up, the obstacle is destroyed, the run goes on
    function breakShield(o) {
        game.shield = false;
        o.el.remove();
        const i = obstacles.indexOf(o);
        if (i !== -1) obstacles.splice(i, 1);
        play(sfx.shieldBreak);
        spawnShieldBurst();
        renderPowerupUI();
    }

    // Both effects off (death, restart, back to the menu)
    function clearPowerupEffects() {
        game.shield = false;
        game.magnet = 0;
        renderPowerupUI();
    }

    // Expanding ring where the shield was (CSS animation, removes itself)
    function spawnShieldBurst() {
        if (!motionAllowed()) return;
        const c = playerCentre();
        const el = document.createElement('div');
        el.className = 'shield-burst';
        el.style.left = c.x + 'px';
        el.style.bottom = c.y + 'px';
        addTemporary(el);
    }

    // Middle of the standing player (x from the left edge, y above the screen bottom)
    function playerCentre() {
        const hb = CONFIG.player.hurtbox;
        return { x: CONFIG.player.x + (hb.left + hb.right) / 2, y: CONFIG.groundY + game.lift + (hb.bottom + hb.top) / 2 };
    }

    // Obstacle hitbox = the drawn box shrunk by o.hit insets
    function obstacleBox(o) {
        const h = o.hit;
        return { x1: o.x + h.l, x2: o.x + o.w - h.r, y1: o.y + h.b, y2: o.y + o.h - h.t };
    }

    // Checks every obstacle and ends the run if one is hit. Returns true when the run ended.
    function hitObstacle() {
        if (godMode) return false;
        const hurt = playerBox(currentHurtbox());
        const grounded = !game.airborne && game.lift === 0;
        for (const o of obstacles) {
            const box = obstacleBox(o);
            if (o.kind === 'pit') {
                // Pit: only the X range matters, and only for a player standing on the ground.
                // The player falls in instead of exploding.
                if (grounded && hurt.x1 < box.x2 && hurt.x2 > box.x1) {
                    fallIntoPit();
                    return true;
                }
            } else if (overlaps(hurt, box)) {
                if (game.shield) {                       // Phase 10: the Shield absorbs this one hit
                    breakShield(o);                      // (removes `o` from the list, so stop looking at once)
                    return false;
                }
                endGame();
                return true;
            }
        }
        return false;
    }

    /* ======================================================
     * GAME OVER / RETRY
     * ====================================================== */
    function setState(next) {
        game.state = next;
        board.dataset.state = next;                      // CSS shows / hides every screen from this
        if (next === State.PLAYING) {
            const a = document.activeElement;            // a focused button would also "click" on Space (the jump key)
            if (a && a !== document.body) a.blur();
        } else if (focusOnEnter[next]) {
            focusOnEnter[next].focus({ preventScroll: true });
        }
        syncBgm();                                       // Phase 8: the music pauses in PAUSED and plays (fading in) otherwise
    }

    function spawnExplosion() {
        const fx = document.createElement('div');
        fx.className = 'explode';
        fx.style.width = '128px';
        fx.style.height = '128px';
        fx.style.transform = 'translate3d(80px, -116px, 0) scale(2)';
        fx.addEventListener('animationend', () => fx.remove(), { once: true });
        area.appendChild(fx);
    }

    /* ---------- best score (localStorage) ---------- */
    const BEST_KEY = 'echoRun.bestScore';

    function loadBest() {
        try {
            const v = Math.floor(Number(localStorage.getItem(BEST_KEY)));
            return Number.isFinite(v) && v > 0 ? v : 0;
        } catch (err) { return 0; }                      // storage blocked (private mode...): just play without it
    }

    function saveBest(v) {
        try { localStorage.setItem(BEST_KEY, String(v)); } catch (err) { /* ignore */ }
    }

    // Called once when a run ends: shows the score and only stores the best when it was beaten
    function recordScore() {
        const record = game.score > game.bestScore;
        if (record) {
            game.bestScore = game.score;
            saveBest(game.bestScore);
        }
        finalScoreEl.textContent = game.score;
        finalBestEl.textContent = game.bestScore;
        finalShardsEl.textContent = game.shards;
        bestEl.textContent = game.bestScore;
        menuBestEl.textContent = game.bestScore;
        gameOverEl.classList.toggle('is-record', record);
    }

    function endGame() {
        setState(State.GAME_OVER);
        game.gameOverAt = performance.now();
        stopDuck();
        clearPowerupEffects();                           // Phase 10
        recordScore();
        spawnExplosion();
        play(sfx.explosion);                             // 'ended' listener (set in init) plays the lose sound...
        if (sfx.explosion.failed) play(sfx.lose);        // ...unless the explosion file cannot play (missing, or .ogg on a browser without Ogg)
        stopLoop();
        if (debugEl) writeDebug();                       // loop is stopped, so refresh the overlay once
    }

    /* Tacet Rift: the player falls into the hole. Same Game Over logic as endGame(), but no explosion:
       the fall is a CSS transition (#player.falling) and the panel shows after pitFallMs. */
    let pitTimer = 0;

    function fallIntoPit() {
        game.state = State.GAME_OVER;                    // logic state now: the loop and the inputs stop at once
        game.gameOverAt = performance.now() + CONFIG.pitFallMs;   // keyboard Retry stays locked until the panel shows
        stopDuck();
        clearPowerupEffects();                           // Phase 10: a Tacet Rift ignores the Shield
        recordScore();
        stopLoop();
        playerEl.classList.add('falling');
        play(sfx.lose);                                  // straight to the lose sound, no explosion sound
        pitTimer = setTimeout(showPitGameOver, CONFIG.pitFallMs);   // one controlled timeout, cleared on reset
        if (debugEl) writeDebug();
    }

    function showPitGameOver() {
        pitTimer = 0;
        if (game.state === State.GAME_OVER) setState(State.GAME_OVER);   // board.dataset.state = 'gameover'
    }

    function cancelPitFall() {
        clearTimeout(pitTimer);
        pitTimer = 0;
        playerEl.classList.remove('falling');
    }

    function clearWorld() {
        [...obstacles, ...shards, ...powerups, ...sparks].forEach((e) => e.el.remove());
        obstacles.length = 0;
        shards.length = 0;
        powerups.length = 0;
        sparks.length = 0;
        area.querySelectorAll('.explode, .dust, .float-text, .shield-burst').forEach((fx) => fx.remove());   // leftover effects of the old run
    }

    // Puts every run value back to its start. The chosen character is NOT touched.
    function resetValues() {
        stopAllSounds();
        clearWorld();

        game.distance = 0;
        game.scroll = 0;
        game.score = 0;
        game.shards = 0;
        game.lift = 0;
        game.vy = 0;
        game.airborne = false;
        stopDuck();
        game.speed = CONFIG.speed;
        game.nextGap = 0;
        game.next = null;
        cancelPitFall();
        clearPowerupEffects();                           // Phase 10: no Shield / Magnet carried into the next run

        setBackground(0, true);
    }

    function resetRun() {
        resetValues();
        setState(State.PLAYING);
        render();
        if (debugEl) writeDebug();
        startLoop();                                     // no-op if a loop is somehow still alive
    }

    /* ---------- character selection ---------- */
    function setCharacter(id) {
        if (!CONFIG.characters[id]) return;
        game.character = id;
        playerEl.dataset.char = id;                      // CSS picks the spritesheet from this
        cardEls.forEach((card) => {
            const on = card.dataset.char === id;
            card.classList.toggle('is-selected', on);
            card.setAttribute('aria-checked', on ? 'true' : 'false');
        });
    }

    function cycleCharacter(step) {
        const i = characterIds.indexOf(game.character);
        setCharacter(characterIds[(i + step + characterIds.length) % characterIds.length]);
        const card = cardEls.find((c) => c.dataset.char === game.character);
        if (card) card.focus({ preventScroll: true });   // keyboard focus follows the highlight
    }

    function openSelect() {
        game.selectingAt = performance.now();
        setState(State.SELECTING);
        render();
        if (debugEl) writeDebug();
        const card = cardEls.find((c) => c.dataset.char === game.character);
        if (card) card.focus({ preventScroll: true });
    }

    function confirmCharacter() {
        if (game.state !== State.SELECTING) return;      // ignore duplicate triggers
        document.activeElement && document.activeElement.blur();
        resetRun();
    }

    function onCardClick(e) {
        if (game.state !== State.SELECTING) return;
        if (performance.now() - game.selectingAt < 250) return;   // the tap that opened this screen
        setCharacter(e.currentTarget.dataset.char);
    }

    function onSelectClick() {
        if (performance.now() - game.selectingAt < 250) return;
        confirmCharacter();
    }

    function startGame() {                               // MENU -> SELECTING
        if (game.state !== State.MENU || modalName) return;   // ignore duplicate triggers
        openSelect();
    }

    function backToMenu() {                              // SELECTING -> MENU
        if (game.state !== State.SELECTING) return;
        setState(State.MENU);
        render();                                        // the idle sprite follows the character that is highlighted
        if (debugEl) writeDebug();
    }

    // A click made with the keyboard (Enter / Space on a focused button) has detail 0. Those are ignored right
    // after Game Over, so a jump key that is still held down cannot hit Retry by accident. Mouse / touch are not delayed.
    const tooSoon = (e) => e && e.detail === 0 && performance.now() - game.gameOverAt < CONFIG.retryLockMs;

    function restart(e) {                                // GAME_OVER -> PLAYING
        if (game.state !== State.GAME_OVER || tooSoon(e)) return;   // ignore duplicate triggers
        stats.restarts++;
        retryBtn.blur();
        resetRun();                                      // same character, no reload
    }

    // PAUSED / GAME_OVER -> MENU. The run is thrown away (nothing is saved except the best score, already stored).
    function toMainMenu(e) {
        if (game.state !== State.PAUSED && game.state !== State.GAME_OVER) return;
        if (game.state === State.GAME_OVER && tooSoon(e)) return;
        resetValues();
        setState(State.MENU);
        render();
        if (debugEl) writeDebug();
    }

    /* ---------- pause ---------- */
    function pauseGame() {                               // PLAYING -> PAUSED
        if (game.state !== State.PLAYING) return;
        setState(State.PAUSED);
        stopLoop();                                      // no frames at all while paused
        stopAllSounds();
        render();                                        // one last draw (keeps the current pose; CSS freezes the animations)
        if (debugEl) writeDebug();
    }

    function resumeGame() {                              // PAUSED -> PLAYING
        if (game.state !== State.PAUSED) return;
        setState(State.PLAYING);
        startLoop();                                     // resets lastTime: the paused time is never simulated
        if (debugEl) writeDebug();
    }

    function restartFromPause() {                        // PAUSED -> PLAYING (new run, same character)
        if (game.state !== State.PAUSED) return;
        stats.restarts++;
        resetRun();                                      // the loop was stopped by pauseGame(); resetRun() starts it again
    }

    /* ---------- settings + modals ---------- */
    const SETTINGS_KEY = 'echoRun.settings';

    function loadSettings() {
        try {
            const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
            settings.lowFx = !!s.lowFx;
            settings.mute = !!s.mute;
            if (typeof s.volume === 'number' && Number.isFinite(s.volume)) masterVolume = roundVolume(s.volume);
        } catch (err) { /* storage blocked or damaged: use the defaults */ }
        if (urlLowFx || !CONFIG.fx.enabled) settings.lowFx = true;
    }

    // The slider moves in steps of 0.1, so keep the stored value on that grid (no 0.30000000000000004)
    const roundVolume = (v) => clamp01(Math.round(v * 10) / 10);

    function saveSettings() {
        try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, volume: masterVolume })); } catch (err) { /* ignore */ }
    }

    function syncSettingsUI() {
        lowFxSwitch.setAttribute('aria-checked', settings.lowFx ? 'true' : 'false');
        muteSwitch.setAttribute('aria-checked', settings.mute ? 'true' : 'false');
        const percent = Math.round(masterVolume * 100);
        volSlider.value = String(masterVolume);
        volSlider.style.setProperty('--fill', percent + '%');
        volSlider.setAttribute('aria-valuetext', percent + '%');
        volValue.textContent = percent + '%';
    }

    // The Volume slider moved: update the variable, the screen, localStorage and the music at once
    function setMasterVolume(value) {
        masterVolume = roundVolume(Number(value));
        saveSettings();
        syncSettingsUI();
        applyBgmVolume();
    }

    function toggleSetting(key) {
        settings[key] = !settings[key];
        saveSettings();
        syncSettingsUI();
        if (key === 'mute') {
            if (settings.mute) stopAllSounds();
            applyBgmVolume();                            // the music keeps its place, only the volume goes to 0 / back
        }
        if (key === 'lowFx') buildMotes();               // rebuilds (or removes) the particles at once
    }

    function openModal(name, opener) {
        if (game.state !== State.MENU || modalName) return;
        modalName = name;
        modalOpener = opener;
        board.dataset.modal = name;                      // CSS fades the modal in
        menuPane.inert = true;                           // keyboard and screen readers stay inside the modal
        const target = modalEls[name].querySelector('[data-autofocus]');
        if (target) target.focus({ preventScroll: true });
    }

    function closeModal() {
        if (!modalName) return;
        modalName = '';
        delete board.dataset.modal;
        menuPane.inert = false;
        (modalOpener && modalOpener.isConnected ? modalOpener : playBtn).focus({ preventScroll: true });
        modalOpener = null;
    }

    // Up / Down arrows move the focus between the buttons of the open menu, pause or game over screen
    function moveFocus(screenEl, step) {
        const items = [...screenEl.querySelectorAll('.btn')];
        if (!items.length) return;
        let i = items.indexOf(document.activeElement);
        if (i < 0) i = step > 0 ? -1 : 0;
        items[(i + step + items.length) % items.length].focus({ preventScroll: true });
    }

    /* ======================================================
     * INPUT
     * ====================================================== */
    // Ducking: squashes the sprite (CSS .ducking) and lowers the hurtbox. Only possible on the ground.
    function setDucking(on) {
        if (on === game.ducking) return;
        game.ducking = on;
        playerEl.classList.toggle('ducking', on);
    }

    function startDuck() {
        game.duckHeld = true;
        if (game.state === State.PLAYING && !game.airborne && game.lift === 0) setDucking(true);
        // in the air: nothing happens now; the duck starts on landing if the key is still down
    }

    function stopDuck() {
        game.duckHeld = false;
        setDucking(false);
    }

    function jump() {
        if (game.state !== State.PLAYING || game.airborne) return;   // one jump at a time, as original
        setDucking(false);                               // a jump cancels the duck
        game.airborne = true;
        game.vy = JUMP_VELOCITY;
        stats.jumps++;
        play(sfx.jump);
        spawnDust(false);                                // Phase 8: small puff at the feet
    }

    function onKeyUp(e) {
        if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown') stopDuck();
    }

    function onKeyDown(e) {
        const isSpace = e.code === 'Space' || e.key === ' ';
        const isEnter = e.code === 'Enter' || e.key === 'Enter';
        const isUp = e.code === 'ArrowUp' || e.code === 'KeyW' || e.key === 'ArrowUp';
        const isDown = e.code === 'ArrowDown' || e.code === 'KeyS' || e.key === 'ArrowDown';
        const isEsc = e.code === 'Escape' || e.key === 'Escape';
        const isPauseKey = isEsc || e.code === 'KeyP';
        // Space / Enter on a focused button is that button's own job (the browser clicks it); only handle it ourselves elsewhere
        const onButton = !!(e.target && e.target.closest && e.target.closest('button'));

        if (modalName) {                                 // a modal is open: Esc closes it, everything else is native (Tab, Enter, Space)
            if (isEsc) { e.preventDefault(); closeModal(); }
            return;
        }

        if ((isSpace && !onButton) || (isUp && game.state === State.PLAYING) || (isDown && game.state === State.PLAYING)) {
            e.preventDefault();                          // keep the page from scrolling
        }
        if (e.repeat) return;

        if (game.state === State.PLAYING) {
            if (isPauseKey) pauseGame();
            else if (isSpace || isUp) jump();
            else if (isDown) startDuck();
        } else if (game.state === State.PAUSED) {
            if (isPauseKey) resumeGame();
            else if (isUp || isDown) { e.preventDefault(); moveFocus($('pause-screen'), isUp ? -1 : 1); }
        } else if (game.state === State.MENU) {
            if (isUp || isDown) { e.preventDefault(); moveFocus($('menu-screen'), isUp ? -1 : 1); }
        } else if (game.state === State.SELECTING) {
            if (isEsc) backToMenu();
            else if (e.code === 'ArrowLeft' || e.key === 'ArrowLeft') { e.preventDefault(); cycleCharacter(-1); }
            else if (e.code === 'ArrowRight' || e.key === 'ArrowRight') { e.preventDefault(); cycleCharacter(1); }
            else if ((isSpace || isEnter) && e.target !== backBtn && performance.now() - game.selectingAt >= 250) confirmCharacter();
        } else if (game.state === State.GAME_OVER) {
            if (isUp || isDown) { e.preventDefault(); moveFocus(gameOverEl, isUp ? -1 : 1); }
            else if ((isSpace || isEnter) && !onButton && performance.now() - game.gameOverAt >= CONFIG.retryLockMs) restart();
        }
    }

    function onPointerDown(e) {
        if (e.target.closest('.screen, #pause-button')) return;   // buttons, cards and menus are not jumps
        jump();                                          // (jump() ignores every state except PLAYING)
    }

    /* ======================================================
     * RENDER
     * ====================================================== */
    function place(e) {
        e.el.style.transform = `translate3d(${e.x}px, ${-e.y}px, 0)`;
    }

    function render() {
        // The duck squash is part of this transform (CSS .ducking only sets the origin at the feet). The CSS
        // `scale` property would also scale the translate above and sink the sprite below the ground line.
        playerEl.style.transform =
            `translate3d(${CONFIG.player.x}px, ${-(CONFIG.groundY + game.lift)}px, 0)` +
            (game.ducking ? ` scale(1, ${CONFIG.player.duckScaleY})` : '');

        // Which spritesheet row to play. Touching the DOM only when it changes keeps animations running.
        const anim = game.state === State.GAME_OVER ? 'fail'
            : game.state === State.PAUSED ? playerAnim       // paused: keep the pose the player was in
            : game.state !== State.PLAYING ? 'idle'
            : game.airborne ? 'jump' : 'run';
        if (anim !== playerAnim) {
            playerAnim = anim;
            playerEl.dataset.anim = anim;
        }

        obstacles.forEach(place);
        shards.forEach(place);
        powerups.forEach(place);
        sparks.forEach(place);
        renderPowerupUI();

        if (hurtboxEl) {
            const hb = currentHurtbox();
            hurtboxEl.style.width = (hb.right - hb.left) + 'px';
            hurtboxEl.style.height = (hb.top - hb.bottom) + 'px';
            hurtboxEl.style.transform =
                `translate3d(${CONFIG.player.x + hb.left}px, ${-(CONFIG.groundY + game.lift + hb.bottom)}px, 0)`;
        }

        // Parallax: scenery and mist scroll slower than the world; each wraps after one pattern length
        const par = CONFIG.background.parallax;
        const period = tileW * (CONFIG.background.mirrored ? 2 : 1);
        const sceneryX = `translate3d(${-((game.scroll * par.scenery) % period)}px, 0, 0)`;
        bgLayers[0].style.transform = sceneryX;
        bgLayers[1].style.transform = sceneryX;
        mistEl.style.transform = `translate3d(${-((game.scroll * par.mist) % MIST_LOOP)}px, 0, 0)`;
        for (const m of motes) m.el.style.transform = `translate3d(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px, 0)`;

        if (game.score !== shownScore) { shownScore = game.score; scoreEl.textContent = shownScore; }
        if (game.shards !== shownShards) { shownShards = game.shards; shardEl.textContent = shownShards; }
    }

    /* Phase 10: rings around the player + the HUD chips. Class toggles and style writes only happen when something
       changed. The rings are positioned with transform (like the player); their pulsing lives on ::before / ::after. */
    function renderPowerupUI() {
        const m = CONFIG.powerups.types.magnet;
        const shieldOn = game.shield;
        const magnetOn = game.magnet > 0;
        const ending = magnetOn && game.magnet <= m.warnAt;

        if (shieldOn !== shownPU.shield) {
            shownPU.shield = shieldOn;
            shieldAuraEl.classList.toggle('is-on', shieldOn);
            shieldChipEl.classList.toggle('is-on', shieldOn);
        }
        if (magnetOn !== shownPU.magnet) {
            shownPU.magnet = magnetOn;
            magnetAuraEl.classList.toggle('is-on', magnetOn);
            magnetChipEl.classList.toggle('is-on', magnetOn);
            if (!magnetOn) shownPU.fill = -1;
        }
        if (ending !== shownPU.ending) {
            shownPU.ending = ending;
            magnetAuraEl.classList.toggle('is-ending', ending);
            magnetChipEl.classList.toggle('is-ending', ending);
        }
        if (magnetOn) {                                  // the purple bar shrinks from full to empty
            const fill = Math.round((game.magnet / m.duration) * 1000) / 1000;
            if (fill !== shownPU.fill) {
                shownPU.fill = fill;
                magnetFillEl.style.transform = `scaleX(${fill})`;
            }
        }

        const c = playerCentre();
        if (shieldOn) {
            const r = CONFIG.powerups.types.shield.auraSize / 2;
            shieldAuraEl.style.transform = `translate3d(${c.x - r}px, ${-(c.y - r)}px, 0)`;
        }
        if (magnetOn) {
            const r = m.auraSize / 2;
            magnetAuraEl.style.transform = `translate3d(${c.x - r}px, ${-(c.y - r)}px, 0)`;
        }
    }

    /* ======================================================
     * DEBUG (open main.html?debug) + read-only inspection for tests
     * ====================================================== */
    const debugEl = new URLSearchParams(location.search).has('debug') ? document.createElement('div') : null;
    let dbgFrames = 0, dbgTime = 0, dbgFps = 0;

    function writeDebug() {
        debugEl.textContent =
            `state      ${game.state}\n` +
            `fps        ${dbgFps}\n` +
            `loops      ${activeLoops}\n` +
            `speed      ${Math.round(game.speed)}\n` +
            `obstacles  ${obstacles.length}\n` +
            `shards     ${shards.length}\n` +
            `score      ${game.score}\n` +
            `jumps      ${stats.jumps}  restarts ${stats.restarts}`;
    }

    function updateDebug(dt) {
        dbgFrames++;
        dbgTime += dt;
        if (dbgTime < 0.5) return;
        dbgFps = Math.round(dbgFrames / dbgTime);
        dbgFrames = 0; dbgTime = 0;
        writeDebug();
    }

    const api = {
        config: CONFIG,
        snapshot: () => ({
            state: game.state, character: game.character, anim: playerAnim, score: game.score, shards: game.shards, best: game.bestScore, distance: game.distance,
            lift: game.lift, airborne: game.airborne, bgIndex: game.bgIndex, scene: board.dataset.scene, moteCount: motes.length,
            activeLoops, jumps: stats.jumps, restarts: stats.restarts, viewW,
            speed: game.speed, nextGap: game.nextGap,
            obstacleX: obstacles.map((o) => o.x),
            falling: playerEl.classList.contains('falling'),
            obstacleTypes: obstacles.map((o) => o.type),
            obstacleList: obstacles.map((o) => ({ type: o.type, variant: o.variant, x: o.x, y: o.y, w: o.w, speedMul: o.speedMul })),
            ducking: game.ducking, duckHeld: game.duckHeld,
            shardCount: shards.length,
            shardList: shards.map((s) => ({ x: s.x, y: s.y })),
            sparkCount: sparks.length,
            explosions: area.querySelectorAll('.explode').length,
            paused: game.state === State.PAUSED, loopRunning: rafId !== 0, modal: modalName,
            settings: { ...settings, volume: masterVolume }, lowFxActive: isLowFx(),
            bgm: {
                unlocked: bgm.unlocked, index: bgm.index, failed: bgmAllFailed(), fading: bgm.fadeRaf !== 0,
                playing: bgmTracks.some((t) => !t.el.paused), volume: Math.max(0, ...bgmTracks.map((t) => t.el.volume)),
                tracks: bgmTracks.map((t) => ({ src: t.src, playing: !t.el.paused, gain: t.gain, volume: t.el.volume, failed: t.failed }))
            },
            shield: game.shield, magnet: game.magnet, powerupCount: powerups.length,
            powerupList: powerups.map((p) => ({ type: p.type, x: p.x, y: p.y })),
            dustCount: area.querySelectorAll('.dust').length, floatTextCount: area.querySelectorAll('.float-text').length
        })
    };
    if (debugEl) {                                       // only with ?debug: helpers for testing
        api.debug = {
            setScore(n) { game.distance = n; game.scroll = n; game.score = Math.floor(n); },
            clear() { powerups.forEach((p) => p.el.remove()); powerups.length = 0; obstacles.forEach((o) => o.el.remove()); obstacles.length = 0; shards.forEach((c) => c.el.remove()); shards.length = 0; sparks.forEach((c) => c.el.remove()); sparks.length = 0; },
            spawn(id, variant, factor, pattern) { const o = createObstacle(id, spawnX, variant, factor); obstacles.push(o); if (pattern) spawnShardPattern(pattern, o); game.next = null; game.nextGap = CONFIG.spawn.minGap + gapPadAfter(o.speedFactor); },
            world() { return obstacles.map((o) => ({ uid: o.uid, type: o.type, variant: o.variant, x: o.x, w: o.w, f: o.speedFactor })); },
            god(on) { godMode = !!on; },
            give(id) { applyPowerup(id); },                                    // Phase 10: activate a power-up at once ('shield' | 'magnet')
            spawnPowerup(id, dx = 400, height = 80) { spawnPowerup(id, CONFIG.player.x + dx, CONFIG.groundY + height); },                                        // ignore all hits (spacing tests)
            step(seconds, dt = 1 / 60) {                                        // simulate without rendering
                for (let t = 0; t < seconds && game.state === State.PLAYING; t += dt) update(dt);
            }
        };
    }
    window.EchoRun = Object.freeze(api);

    /* ======================================================
     * INIT (runs once)
     * ====================================================== */
    function init() {
        if (initialized) return;
        initialized = true;

        // Element sizes come from CONFIG so JS and CSS cannot drift apart
        playerEl.style.width = CONFIG.player.w + 'px';
        playerEl.style.height = CONFIG.player.h + 'px';
        playerEl.style.setProperty('--jump-time', CONFIG.jump.duration + 's');   // jump pose lasts exactly the airtime
        const puTypes = CONFIG.powerups.types;                                   // Phase 10: ring sizes come from CONFIG too
        shieldAuraEl.style.width = shieldAuraEl.style.height = puTypes.shield.auraSize + 'px';
        magnetAuraEl.style.width = magnetAuraEl.style.height = puTypes.magnet.auraSize + 'px';

        if (debugEl) { debugEl.id = 'debug'; document.body.appendChild(debugEl); }

        if (showHitboxes) {
            hurtboxEl = document.createElement('div');
            hurtboxEl.className = 'hitbox-debug hitbox-player';
            area.appendChild(hurtboxEl);
        }

        game.bestScore = loadBest();
        bestEl.textContent = game.bestScore;
        menuBestEl.textContent = game.bestScore;
        loadSettings();                                  // before measure(): it builds the particles from the Low FX setting
        syncSettingsUI();

        preloadImages();
        measure();
        setBackground(0, true);
        setState(State.MENU);
        setCharacter(game.character);

        // Listeners: attached exactly once, never again on Retry
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        window.addEventListener('blur', stopDuck);       // never stay ducked after the window loses focus
        board.addEventListener('pointerdown', onPointerDown);
        // Main menu
        playBtn.addEventListener('click', startGame);
        howtoBtn.addEventListener('click', () => openModal('howto', howtoBtn));
        settingsBtn.addEventListener('click', () => openModal('settings', settingsBtn));
        $('howto-close').addEventListener('click', closeModal);
        $('settings-close').addEventListener('click', closeModal);
        Object.values(modalEls).forEach((m) => m.addEventListener('click', (e) => { if (e.target === m) closeModal(); }));   // click outside the panel
        lowFxSwitch.addEventListener('click', () => toggleSetting('lowFx'));
        muteSwitch.addEventListener('click', () => toggleSetting('mute'));
        volSlider.addEventListener('input', () => setMasterVolume(volSlider.value));
        volSlider.addEventListener('change', () => play(sfx.click));   // on release: a sound to judge the new level by
        // Character select
        backBtn.addEventListener('click', backToMenu);
        selectBtn.addEventListener('click', onSelectClick);
        // HUD + pause menu
        pauseBtn.addEventListener('click', pauseGame);
        resumeBtn.addEventListener('click', resumeGame);
        restartBtn.addEventListener('click', restartFromPause);
        pauseMenuBtn.addEventListener('click', toMainMenu);
        // Game over
        retryBtn.addEventListener('click', restart);
        gameOverMenuBtn.addEventListener('click', toMainMenu);
        // A hidden tab stops requestAnimationFrame by itself; pausing on top of that means the player
        // comes back to a Pause menu instead of a run that is about to continue
        document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); syncBgm(); });   // hidden tab: no music either
        cardEls.forEach((card) => card.addEventListener('click', onCardClick));
        window.addEventListener('resize', measure);
        // Phase 8: one click sound for EVERY button (menu, cards, pause, game over, modals, switches). Delegated, so it is
        // attached once and also covers buttons that are added later. Runs after the button's own handler, so a Mute that
        // was just switched on is already respected, and a Pause / Retry that stopped all sounds is not silenced.
        document.addEventListener('click', (e) => {
            if (e.target.closest && e.target.closest('button')) play(sfx.click);
        });
        // Phase 8: the music starts on the first click / key press (autoplay policy); see onFirstInput()
        UNLOCK_EVENTS.forEach((type) => window.addEventListener(type, onFirstInput, true));
        sfx.explosion.el.addEventListener('ended', () => {
            if (game.state === State.GAME_OVER) play(sfx.lose);
        });

        render();                                        // draw the start screen once; no loop until the run starts
    }

    init();
})();
