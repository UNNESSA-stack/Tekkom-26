(function (global) {
  "use strict";

  const GAME_CONFIG = {
    WIDTH: 1280,
    HEIGHT: 720,
    GROUND_Y: 590,

    // Horizontal & vertical player physics
    PLAYER_START_X: 230,
    PLAYER_MIN_X: 110,
    PLAYER_MAX_X: 560,
    PLAYER_MOVE_SPEED_X: 420,
    PLAYER_ACCEL_X: 19,
    PLAYER_DECEL_X: 24,
    GRAVITY: 2380,
    JUMP_VELOCITY: -960,
    JUMP_HOLD_GRAVITY_SCALE: 0.58,
    JUMP_HOLD_DURATION: 0.17,
    COYOTE_TIME: 0.11,
    JUMP_BUFFER_TIME: 0.16,
    FAST_FALL_VELOCITY: 860,
    SLIDE_DURATION: 0.62,
    MAX_SLIDE_HOLD: 1.12,

    // Runner scroll progression
    BASE_SPEED: 430,
    MAX_SPEED: 980,
    SPEED_RAMP_PER_SEC: 10.5,
    BIOME_SCORE_STEP: 900,

    STORAGE_KEYS: {
      HIGH_SCORE: "efr_high_score",
      BEST_COINS: "efr_best_coins",
      BEST_GEMS: "efr_best_gems",
      TOTAL_COINS: "efr_total_coins",
      TOTAL_GEMS: "efr_total_gems",
      MUTED: "efr_muted"
    }
  };

  // Normalized per-sheet rendering scales so the character's hood, backpack,
  // outfit, and boots stay identical in size across every animation state.
  const PLAYER_SPRITES = {
    idle: { key: "charIdle", scale: 0.162, offsetY: 2.6 },
    run: { key: "charRun", scale: 0.425, offsetY: 6.8 },
    jump: { key: "charJump", scale: 0.415, offsetY: 11.0 },
    slide: { key: "charSlide", scale: 0.345, offsetY: 5.5 }
  };

  // 5 Fantasy Biomes
  const BIOMES = [
    {
      id: "forest",
      name: "Enchanted Forest",
      skyKey: "bgForestSky",
      midKey: "bgForestMid",
      groundKey: "bgForestGround",
      particleTint: 0x6ee7b7,
      accentHex: "#34d399"
    },
    {
      id: "ruins",
      name: "Ancient Ruins",
      skyKey: "bgRuinsSky",
      midKey: "bgRuinsMid",
      groundKey: "bgRuinsGround",
      particleTint: 0x38bdf8,
      accentHex: "#38bdf8"
    },
    {
      id: "cave",
      name: "Magical Caves",
      skyKey: "bgCaveSky",
      midKey: "bgCaveMid",
      groundKey: "bgCaveGround",
      particleTint: 0xe879f9,
      accentHex: "#e879f9"
    },
    {
      id: "islands",
      name: "Floating Islands",
      skyKey: "bgIslandsSky",
      midKey: "bgIslandsMid",
      groundKey: "bgIslandsGround",
      particleTint: 0xbae6fd,
      accentHex: "#7dd3fc"
    },
    {
      id: "castle",
      name: "Medieval Castle",
      skyKey: "bgCastleSky",
      midKey: "bgCastleMid",
      groundKey: "bgCastleGround",
      particleTint: 0xfde047,
      accentHex: "#fbbf24"
    }
  ];

  // Ground, Overhead, Creature & Environmental Obstacles
  const OBSTACLE_SPECS = [
    { kind: "rock", key: "obsRock", width: 76, height: 64, elevation: 0, animated: false, speedBonus: 0 },
    { kind: "crate", key: "obsCrate", width: 70, height: 70, elevation: 0, animated: false, speedBonus: 0 },
    { kind: "log", key: "obsLog", width: 112, height: 54, elevation: 0, animated: false, speedBonus: 0 },
    { kind: "spikes", key: "obsSpikes", width: 88, height: 52, elevation: 0, animated: false, speedBonus: 0 },
    { kind: "geyser", key: "obsGeyser", width: 64, height: 82, elevation: 0, animated: false, speedBonus: 0, pulse: true },
    { kind: "slime", key: "obsSlime", anim: "slime-bounce", width: 68, height: 58, elevation: 0, animated: true, speedBonus: 45 },
    // High hazards: slide underneath or dodge
    { kind: "thorns", key: "obsThorns", width: 122, height: 74, elevation: 98, animated: false, speedBonus: 0 },
    { kind: "bat", key: "obsBat", anim: "bat-fly", width: 84, height: 68, elevation: 96, animated: true, speedBonus: 70, swoop: true }
  ];

  // Gold Coins, Gems, and Magical Crystals
  const ITEM_SPECS = {
    coin: { kind: "coin", key: "itemCoin", anim: "coin-spin", size: 38, coins: 1, gems: 0, points: 20, color: "#fbbf24" },
    gem: { kind: "gem", key: "itemGem", anim: null, size: 40, coins: 0, gems: 1, points: 55, color: "#fb7185" },
    crystal: { kind: "crystal", key: "itemCrystal", anim: null, size: 46, coins: 0, gems: 2, points: 90, color: "#38bdf8" },
    shield: { kind: "shield", key: "powerShield", anim: null, size: 52, coins: 0, gems: 0, points: 35, color: "#38bdf8", powerup: true },
    magnet: { kind: "magnet", key: "powerMagnet", anim: null, size: 52, coins: 0, gems: 0, points: 35, color: "#fb7185", powerup: true },
    double: { kind: "double", key: "powerDouble", anim: null, size: 52, coins: 0, gems: 0, points: 35, color: "#fbbf24", powerup: true },
    boost: { kind: "boost", key: "powerBoost", anim: null, size: 52, coins: 0, gems: 0, points: 35, color: "#34d399", powerup: true }
  };

  global.GAME_CONFIG = GAME_CONFIG;
  global.PLAYER_SPRITES = PLAYER_SPRITES;
  global.BIOMES = BIOMES;
  global.OBSTACLE_SPECS = OBSTACLE_SPECS;
  global.ITEM_SPECS = ITEM_SPECS;
})(window);
