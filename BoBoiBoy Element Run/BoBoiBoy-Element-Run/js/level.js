import { DIFFICULTY, ENDLESS, MOTION, PATTERNS, densityAt, runSpeedAt } from "./difficulty.js";

export const GROUND = 430,
  LENGTH = DIFFICULTY.finish,
  STEP = 1 / 60,
  RUNNER_SCREEN_X = 180;
const JUMP_DURATION = (2 * MOTION.jumpVelocity) / MOTION.gravity;
export const FORMS = [
  {
    name: "Halilintar",
    color: "#ff575e",
    dark: "#8e263d",
    symbol: "ϟ",
    skill: "Lempar Pedang Halilintar",
    startup: 0.2,
    active: 0.08,
    recovery: 0.12,
    damage: 2,
  },
  {
    name: "Gempa",
    color: "#f4ad45",
    dark: "#925521",
    symbol: "◆",
    skill: "Pilar Batu",
    startup: 0.12,
    active: 0.1,
    recovery: 0.18,
    damage: 2,
  },
  {
    name: "Taufan",
    color: "#55d9f0",
    dark: "#287cb0",
    symbol: "≋",
    skill: "Pusaran Taufan",
    startup: 0.1,
    active: 0.08,
    recovery: 0.18,
    damage: 2,
  },
];
export const TWIN_WIND_SKILL = {
  skill: "Lempar Cakram Udara",
  startup: 0.32,
  active: 0.10,
  recovery: 0.24,
  damage: 2,
  lifetime: 0.86,
  discs: [
    { x: -66, y: -77, rx: 28, ry: 13, speed: 440 },
    { x: 76, y: -51, rx: 32, ry: 15, speed: 340 },
  ],
};

const SKY_THROW_TIME = 0.22;
const SKY_FLIGHT_TIME = 0.34;
const STORM_BUILD_TIME = 0.24;
export const SWORD_RAIN_SKILL = {
  skill: "Hujan Pedang Petir",
  startup: SKY_THROW_TIME + SKY_FLIGHT_TIME + STORM_BUILD_TIME,
  active: 1.54,
  recovery: 0.24,
  damage: 2,
  throwTime: SKY_THROW_TIME,
  flightTime: SKY_FLIGHT_TIME,
  cloudBuildTime: STORM_BUILD_TIME,
  fallTime: 0.51,
  interval: 0.039,
  waveInterval: 0.54,
  impactTime: 0.20,
  strikeWidth: 132,
  lanes: [52, 526, 914, 290, 653, 132, 816, 408, 746],
};

export const GOLEM_SKILL = {
  skill: "Golem Tanah",
  startup: 0.1,
  active: 0.08,
  recovery: 0.25,
  damage: 2,
  width: 112,
  height: 96,
  riseTime: 0.095,
};

export const PILLAR_CAST = {
  fistReach: 38,
  clearance: 6,
  riseTime: 0.105,
  minimumWidth: 24,
};

export const PILLAR_STYLES = [
  { offset: 0, width: 76, height: 55 },
  { offset: 70, width: 82, height: 82 },
  { offset: 145, width: 88, height: 110 },
];

export function skillProfile(skill) {
  if (skill.twinWind) return TWIN_WIND_SKILL;
  if (skill.swordRain) return SWORD_RAIN_SKILL;
  return skill.golem ? GOLEM_SKILL : FORMS[skill.form];
}

export const AREAS = [
  {
    at: 0,
    name: "Taman Tok Aba",
    hint: "SPACE untuk lompat • Lewati duri di depan!",
  },
  {
    at: 6400,
    name: "Kekuatan Elemen",
    hint: "1 / 2 / 3 ganti elemen • Z gunakan skill • ↓ merunduk",
  },
  {
    at: 16000,
    name: "Jejak Goblin",
    hint: "Lompati musuh atau kalahkan dengan skill. Hati-hati celah!",
  },
  {
    at: 28000,
    name: "Rimba Tantangan",
    hint: "Beast: tunggu tanda ! lalu lempar skill. Satu skill tepat sasaran mengalahkannya!",
  },
  {
    at: 42000,
    name: "Pulang ke Kafe",
    hint: "Sedikit lagi! Capai bendera dengan minimal satu hati.",
  },
];
export const ENDLESS_AREAS = [
  { name: "Kios Tok Aba", art: "park", hint: "Lompat untuk menghindari duri dan celah." },
  { name: "Reruntuhan Candi", art: "temple", hint: "Waspadai rintangan di antara reruntuhan." },
  { name: "Lembah Rimba Senja", art: "sunset", hint: "Waspada, Gaga Naz ada di sekitar lembah." },
  { name: "Jalur Bambu", art: "bamboo", hint: "Ritme makin cepat. Perhatikan jalur di depan." },
];

export const areaIndexAt = (x) => Math.floor(x / ENDLESS.areaLength) % ENDLESS_AREAS.length;

export function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function areaTransitionAt(x) {
  const { areaLength, transitionSeconds } = ENDLESS;
  const boundary = Math.round(x / areaLength) * areaLength;
  if (boundary === 0) return null;
  const span = runSpeedAt(boundary, true) * transitionSeconds;
  const distance = x - boundary;
  if (Math.abs(distance) >= span / 2) return null;
  return { boundary, blend: smoothstep(distance / span + 0.5) };
}

export function chaseWindow(x) {
  const lapLength = ENDLESS.areaLength * ENDLESS_AREAS.length;
  const { area, offset, duration } = ENDLESS.chase;
  const start = Math.floor(x / lapLength) * lapLength + area * ENDLESS.areaLength + offset;
  const maxSpeed = runSpeedAt(start + ENDLESS.speedCeiling * (duration + 1.5), true);
  return { start, clearFrom: start - maxSpeed * 1.15, clearTo: start + maxSpeed * (duration + 1.5) };
}
export const SHAPES = {
  spike: [52, 22],
  gap: [96, 0],
  crate: [40, 40],
  barrier: [56, 26],
  rock: [44, 44],
  goblin: [32, 42],
  beast: [64, 68],
  can: [24, 28],
};
const INTRO = [1200, 2600, 4000, 5200];
const PICKUP_TARGETS = [
  5700, 6000, 7000, 8300, 9900, 11500, 12800, 14700, 15800, 17700, 20400, 23000,
  25600, 27100, 28200, 30700, 34200, 36400, 39600, 41600, 42600, 45100,
];
const CAN_SEPARATION = 48;
const PLAYER_RADIUS = MOTION.slide.w / 2;

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 2 ** 32;
  };
}

function approachSpeed(type) {
  if (type === "goblin") return MOTION.goblinSpeed;
  if (type === "rock") return MOTION.rockSpeed;
  if (type === "beast") return MOTION.beastWalkSpeed;
  return 0;
}

// Earliest encounter position accounts for movement from the activation point.
function approachDrift(type, x, endless) {
  const speed = runSpeedAt(x - DIFFICULTY.spawnAhead, endless);
  const movement = approachSpeed(type);
  const lead = DIFFICULTY.spawnAhead;
  if (type === "beast")
    return (lead / speed) * movement + MOTION.beastLungeDistance;
  return (lead * movement) / (speed + movement);
}

function clearDistance(type, speed) {
  if (type === "barrier") return SHAPES.barrier[0] + PLAYER_RADIUS;
  return speed * (JUMP_DURATION - DIFFICULTY.jumpLeadTime);
}

function prepareDistance(type, speed) {
  const edge = type === "gap" ? 0 : PLAYER_RADIUS;
  return edge + (speed + approachSpeed(type)) * DIFFICULTY.jumpLeadTime;
}

export function minimumSpacing(previous, nextType, nextX, endless = false) {
  const speed = runSpeedAt(nextX, endless);
  return Math.ceil(
    clearDistance(previous.type, speed) +
      speed * (DIFFICULTY.reactionTime + 2 * STEP) +
      prepareDistance(nextType, speed) +
      approachDrift(nextType, nextX, endless),
  );
}

function pickupPairs(hazards) {
  const windows = [];
  for (let i = 0; i < hazards.length; i++) {
    const previous = hazards[i], next = hazards[i + 1];
    const speed = runSpeedAt(next?.x ?? LENGTH);
    const start = Math.ceil(previous.x + clearDistance(previous.type, speed) + PLAYER_RADIUS);
    const end = next
      ? Math.floor(next.x - approachDrift(next.type, next.x) -
          prepareDistance(next.type, speed) - CAN_SEPARATION - SHAPES.can[0])
      : LENGTH - DIFFICULTY.finishRunout;
    if (start <= end) windows.push({ start, end });
  }
  return PICKUP_TARGETS.flatMap((target, i) => {
    let pick = -1, closest = Infinity, x;
    for (const [index, { start, end }] of windows.entries()) {
      const candidate = Math.min(end, Math.max(start, target));
      const distance = Math.abs(candidate - target);
      if (distance < closest) {
        pick = index;
        closest = distance;
        x = candidate;
      }
    }
    if (pick < 0) throw new Error("Difficulty spacing left too few pickup windows.");
    windows.splice(pick, 1);
    return [0, CAN_SEPARATION].map((offset, j) => ({
      id: `c${i}-${j}`, x: x + offset, type: "can",
    }));
  });
}

function* hazardSequence(seed, endless) {
  const random = seededRandom(seed);
  const nominalSpacing = (x) => DIFFICULTY.baseSpacing / densityAt(x);
  const opening = INTRO.map((x, id) => ({ id: `h${id}`, x, type: "spike" }));
  yield* opening;
  let last = opening.at(-1), id = opening.length, lastPattern;
  while (true) {
    const previewX = last.x + nominalSpacing(last.x) * DIFFICULTY.betweenPatternSpacing;
    const available = PATTERNS.filter((pattern) =>
      (pattern.length < 3 || previewX >= DIFFICULTY.triplesAt) &&
      pattern.every((type) => previewX >= (DIFFICULTY.unlockAt[type] ?? 0)),
    );
    const varied = available.filter((pattern) => pattern !== lastPattern && pattern[0] !== last.type);
    const pool = varied.length ? varied : available;
    const pattern = pool[Math.floor(random() * pool.length)];
    for (const [i, type] of pattern.entries()) {
      const scale = i === 0 ? DIFFICULTY.betweenPatternSpacing : DIFFICULTY.insidePatternSpacing;
      const jitter = 1 + (2 * random() - 1) * DIFFICULTY.spacingJitter;
      let x = Math.max(
        DIFFICULTY.unlockAt[type] ?? 0,
        Math.round(last.x + nominalSpacing(last.x) * scale * jitter),
      );
      // Recheck at the adjusted position because the running speed depends on x.
      while (true) {
        const safe = last.x + minimumSpacing(last, type, x, endless);
        if (x < safe) {
          x = safe;
          continue;
        }
        if (!endless) break;
        const { clearFrom, clearTo } = chaseWindow(x);
        if (x + SHAPES[type][0] < clearFrom || x - approachDrift(type, x, true) >= clearTo) break;
        x = Math.ceil(clearTo + approachDrift(type, x, true));
      }
      last = { id: `h${id++}`, x, type };
      yield last;
    }
    lastPattern = pattern;
  }
}

export function createTimeline(seed = Math.floor(Math.random() * 2 ** 32)) {
  const hazards = [];
  for (const hazard of hazardSequence(seed, false)) {
    if (hazard.x + SHAPES[hazard.type][0] > LENGTH - DIFFICULTY.finishRunout) break;
    hazards.push(hazard);
  }
  return [...hazards, ...pickupPairs(hazards)].sort((a, b) => a.x - b.x);
}

export function* createEndlessTimeline(seed = Math.floor(Math.random() * 2 ** 32)) {
  let last, nextPickup = PICKUP_TARGETS[0];
  for (const hazard of hazardSequence(seed, true)) {
    if (last && hazard.x >= nextPickup) {
      const speed = runSpeedAt(hazard.x, true);
      const start = Math.max(nextPickup, Math.ceil(last.x + clearDistance(last.type, speed) + PLAYER_RADIUS));
      const end = Math.floor(hazard.x - approachDrift(hazard.type, hazard.x, true) -
        prepareDistance(hazard.type, speed) - CAN_SEPARATION - SHAPES.can[0]);
      if (start <= end) {
        const { clearFrom, clearTo } = chaseWindow(start);
        if (start + CAN_SEPARATION + SHAPES.can[0] < clearFrom || start >= clearTo) {
          for (const offset of [0, CAN_SEPARATION])
            yield { id: `c${last.id}-${offset}`, x: start + offset, type: "can" };
          nextPickup = start + ENDLESS.pickupSpacing;
        } else nextPickup = Math.ceil(clearTo);
      }
    }
    yield hazard;
    last = hazard;
  }
}

export function entity(item) {
  const [w, h] = SHAPES[item.type];
  return {
    ...item,
    w,
    h,
    y: item.type === "barrier" ? 366 : GROUND - h,
    hp: ["beast", "rock"].includes(item.type) ? 2 : 1,
    dead: false,
    used: false,
    attack: -1,
    attackCooldown: 0,
  };
}
