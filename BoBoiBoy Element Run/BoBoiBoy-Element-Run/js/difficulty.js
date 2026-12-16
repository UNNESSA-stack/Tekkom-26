export const DIFFICULTY = {
  finish: 48000, // 40 world pixels per meter
  baseSpeed: 240,
  maxSpeedMultiplier: 2,
  baseSpacing: 1340,
  maxDensityMultiplier: 2,
  spacingJitter: 0.09,
  insidePatternSpacing: 0.89,
  betweenPatternSpacing: 1.10,
  reactionTime: 0.28, // extra seconds between landing and the next jump or slide
  jumpLeadTime: 0.20, // seconds before the front of the collider reaches a hazard
  spawnAhead: 860,
  finishRunout: 1000,
  unlockAt: {
    crate: 6400,
    barrier: 6400,
    goblin: 6400,
    gap: 16000,
    beast: 18400,
    rock: 28000,
  },
  triplesAt: 28000,
};

export const ENDLESS = {
  pixelsPerMeter: 40,
  areaLength: 12000,
  speedCeiling: 800,
  accelerationDistance: 48000,
  lookAhead: 1600,
  pickupSpacing: 2000,
  transitionSeconds: 3.6,
  chase: {
    area: 2,
    offset: 720,
    duration: 10,
    windup: 0.8,
    sweep: 0.22,
    strikes: [2.6, 5.4, 8.2],
  },
};

export const PATTERNS = [
  ["spike"],
  ["goblin"],
  ["crate"],
  ["barrier"],
  ["spike", "goblin"],
  ["goblin", "crate"],
  ["barrier", "goblin"],
  ["goblin", "barrier"],
  ["gap", "goblin"],
  ["goblin", "gap"],
  ["barrier", "beast"],
  ["beast", "crate"],
  ["rock", "goblin"],
  ["beast", "rock"],
  ["barrier", "rock"],
  ["goblin", "barrier", "beast"],
  ["gap", "goblin", "spike"],
  ["rock", "beast", "barrier"],
  ["crate", "goblin", "gap"],
  ["crate", "gap", "barrier"],
];

export const MOTION = {
  jumpVelocity: 720,
  gravity: 1800,
  body: { w: 32, h: 56 },
  slide: { w: 44, h: 28 },
  goblinSpeed: 40,
  rockSpeed: 70,
  beastWalkSpeed: 16,
  beastLungeDistance: 24,
  beastLungeTime: 0.2,
};

function progressCurve(x) {
  const t = Math.min(1, Math.max(0, x / DIFFICULTY.finish));
  return t * t * (3 - 2 * t);
}

export function runSpeedAt(x, endless = false) {
  const openingSpeed = DIFFICULTY.baseSpeed *
    (1 + (DIFFICULTY.maxSpeedMultiplier - 1) * progressCurve(x));
  if (!endless || x <= DIFFICULTY.finish) return openingSpeed;
  const t = (x - DIFFICULTY.finish) / ENDLESS.accelerationDistance;
  return openingSpeed + (ENDLESS.speedCeiling - openingSpeed) * (t / (1 + t)) ** 2;
}

export function densityAt(x) {
  return 1 + (DIFFICULTY.maxDensityMultiplier - 1) * progressCurve(x);
}
