// Satuan posisi adalah piksel Canvas dan satuan waktu adalah detik.
const CONFIG = {
  width: 1280,
  height: 720,
  floor: 592,
  playerX: 215,
  step: 1 / 120,
  maxFrameTime: 0.12,
  baseSpeed: 350,
  maxSpeed: 735,
  acceleration: 4.4,
  sprintMultiplier: 1.4,
  gravity: 1920,
  fastFallGravity: 5400,
  fastFallMinVelocity: 920,
  jumpVelocity: 770,
  jumpBuffer: 0.13,
  landingDuration: 0.085,
  slideDuration: 0.95,
  slideBuffer: 0.15,
  immunity: 1.5,
  hurtDuration: 0.32,
  hitstopHit: 0.045,
  hitstopStrike: 0.032,
  milestoneStep: 250,
  comboTimeout: 4.8,
  sweepBonus: 25,
  sweepEnergy: 5,
  powerupCooldown: 4,
  phaseDuration: 30,
  phaseFade: 3.8,
  maxHealth: 3,
  maxEnergy: 100,
  maxParticles: 96,
  pixelsPerMeter: 32,
  debugHitboxes: false,
  spawn: {
    margin: 170,
    openingReaction: 0.84,
    reaction: 0.70,
    sprintReaction: 0.28,
    variation: 0.27,
    opponentRecovery: 0.14,
  },
};

// Kotak inti relatif ke jangkar kaki: kiri, atas, lebar, tinggi.
const PLAYER_BOXES = {
  upright: [-17, -96, 37, 90],
  air: [-17, -88, 38, 81],
  slide: [-23, -40, 62, 36],
};

const OBSTACLES = [
  { id: "cone", width: 54, height: 59, clearance: 0, inset: [13, 11, 13, 4] },
  { id: "crate", width: 73, height: 70, clearance: 0, inset: [8, 8, 8, 3] },
  { id: "banner", width: 125, height: 106, clearance: 70, inset: [15, 7, 15, 16] },
  { id: "stone", width: 102, height: 53, clearance: 0, inset: [8, 7, 8, 3] },
  { id: "tackler", width: 160, height: 118, clearance: 0 },
  { id: "defender", width: 160, height: 118, clearance: 0 },
  {
    id: "bouncing",
    width: 50,
    height: 50,
    clearance: 0,
    inset: [8, 8, 8, 8],
    procedural: true,
    approachSpeed: 115,
    bounceHeight: 124,
    bounceFreq: 4.6,
  },
];

const OPENING_OBSTACLES = ["cone", "crate", "banner", "stone", "tackler", "cone", "defender"];
const OPPONENT_SPRITE = { width: 160, height: 126, columns: 4, anchorY: 118 };

// Hitbox: jarak dari jangkar tengah bawah, lebar, dan tinggi.
const OPPONENTS = {
  tackler: {
    warningAt: 1.08,
    nextPose: "prepare",
    poses: {
      run: { frames: [0, 1, 2], fps: 11, loop: true, speed: 90, box: [-27, -89, 56, 82] },
      prepare: { frames: [3, 4], fps: 3.8, duration: 0.46, speed: 25, box: [-34, -73, 68, 66] },
      slide: { frames: [5, 6], fps: 8, speed: 150, box: [-53, -54, 98, 48] },
      recover: { frames: [7, 1], fps: 7, speed: 0, box: [-26, -80, 51, 73] },
    },
  },
  defender: {
    warningAt: 1.10,
    nextPose: "mark",
    poses: {
      run: { frames: [0, 1, 2], fps: 11, loop: true, speed: 62, box: [-28, -90, 56, 83] },
      mark: { frames: [3, 4, 5, 4], fps: 5, loop: true, speed: 0, box: [-32, -83, 64, 76] },
    },
  },
};

const FOOTBALLS = {
  normal: { points: 10, energy: 7, size: 32 },
  golden: { points: 50, energy: 18, size: 40 },
};

const COMBO_TIERS = [
  { min: 45, multiplier: 2.0 },
  { min: 25, multiplier: 1.5 },
  { min: 10, multiplier: 1.25 },
  { min: 0, multiplier: 1.0 },
];

const POWERUPS = {
  magnet: { id: "magnet", name: "Ball Magnet", duration: 6.5, radius: 280, pullSpeed: 880, size: 40, color: "#68d8ff" },
  heart: { id: "heart", name: "Extra Heart", size: 38, color: "#ff6b7c" },
};

const PHASES = [
  { id: "day", name: "Day", icon: "sun", sky: ["#389bdd", "#91cbe9", "#dce7e4"] },
  { id: "night", name: "Night", icon: "moon", sky: ["#13213d", "#2d466f", "#58748f"] },
];

const VENUES = [
  {
    id: "copa",
    name: "Grand Final",
    short: "Final",
    subtitle: "Championship Arch · Fireworks Bowl",
    ledTag: "GRAND FINAL · CHAMPIONSHIP NIGHT",
    accent: "#ffcf66",
    art: { day: "copa-day", night: "copa-night" },
    fieldTint: ["rgba(36, 104, 54, 0.14)", "rgba(36, 26, 74, 0.24)"],
  },
  {
    id: "metro",
    name: "Street Metro",
    short: "Metro",
    subtitle: "Downtown Cage Pitch · City Skyline",
    ledTag: "STREET METRO · CITY LIGHTS CUP",
    accent: "#70d6ff",
    art: { day: "metro-day", night: "metro-night" },
    fieldTint: ["rgba(24, 48, 70, 0.26)", "rgba(16, 28, 54, 0.34)"],
  },
  {
    id: "nordic",
    name: "Nordic Frost",
    short: "Nordic",
    subtitle: "Alpine Peaks · Polar Aurora Arena",
    ledTag: "NORDIC FROST · ALPINE ARENA",
    accent: "#86f0e4",
    art: { day: "nordic-day", night: "nordic-night" },
    fieldTint: ["rgba(38, 102, 124, 0.20)", "rgba(16, 58, 80, 0.30)"],
  },
];

const GAME_MODES = [
  {
    id: "endless",
    name: "Endless",
    short: "3 Hearts",
    description: "Classic run — 3 hearts, survive as far as you can.",
    hearts: 3,
    timeLimit: 0,
    scoreMultiplier: 1,
    speedMultiplier: 1,
  },
  {
    id: "time-attack",
    name: "Time Attack",
    short: "60s Sprint",
    description: "60-second sprint — chase the highest score before time runs out.",
    hearts: 3,
    timeLimit: 60,
    scoreMultiplier: 1,
    speedMultiplier: 1.06,
  },
  {
    id: "sudden-death",
    name: "Sudden Death",
    short: "1 Heart · 2×",
    description: "One hit ends the run, faster pace, and 2× score multiplier.",
    hearts: 1,
    timeLimit: 0,
    scoreMultiplier: 2,
    speedMultiplier: 1.12,
  },
];

const MISSIONS = [
  { id: "balls-30", title: "Ball Collector", description: "Collect 30 footballs in a single run", target: 30, unit: "balls" },
  { id: "reach-night", title: "Night Runner", description: "Survive into the Night shift (30s)", target: 30, unit: "s" },
  { id: "endurance-60", title: "Matchday Stamina", description: "Survive 60 seconds in a single run", target: 60, unit: "s" },
  { id: "skills-3", title: "Superstar Form", description: "Activate a champion skill 3 times in one run", target: 3, unit: "skills" },
  { id: "combo-20", title: "Unstoppable Flow", description: "Reach a 20× combo streak", target: 20, unit: "combo" },
  { id: "opponents-5", title: "Ankle Breaker", description: "Clear 5 opponents in one run", target: 5, unit: "opponents" },
  { id: "time-attack-1200", title: "Speedster", description: "Score 1,200+ points in Time Attack", target: 1200, unit: "pts" },
  { id: "sudden-death-1500", title: "No Mistakes", description: "Score 1,500+ points in Sudden Death", target: 1500, unit: "pts" },
];
