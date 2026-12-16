// Inti permainan: state sesi, fisika, kontrol, tabrakan, efek, dan game loop 120 Hz.
// Penyimpanan ada di storage.js, pemunculan objek di spawner.js, dan DOM/HUD di ui.js.

let gameState = STATE.MENU;
let selected = CHARACTERS.find((character) => character.id === readSaved("character")) || CHARACTERS[2];
let selectedMode = GAME_MODES.find((mode) => mode.id === readSaved("mode")) || GAME_MODES[0];
let selectedPhase = Math.max(0, Math.min(PHASES.length - 1, Number(readSaved("phase")) || 0));
let selectedVenue = VENUES.find((venue) => venue.id === readSaved("venue")) || VENUES[0];
const menuBackdrop = {
  distance: 0,
  elapsed: 0,
  phase: selectedPhase,
  prevPhase: selectedPhase,
  fade: 1,
  venue: selectedVenue.id,
  prevVenue: selectedVenue.id,
  venueFade: 1,
};
let muted = readSaved("mute") === "1";
let volume = Math.min(100, Math.max(0, Number(readSaved("volume") ?? volumeSlider.value) || 0));
let assetsReady = false;
let run = null;
const slideKeys = new Set(["ShiftLeft", "ShiftRight", "ArrowDown"]);
const heldSlideKeys = new Set();
const slidePointers = new Set();
let activeSwipe = null;

function canControl() {
  return gameState === STATE.PLAYING && run.intro === 0 && run.player.hp > 0;
}

function clearHeldInput() {
  heldSlideKeys.clear();
  slidePointers.clear();
  activeSwipe = null;
  if (run) {
    run.player.jumpBuffer = 0;
    run.player.slideBuffer = 0;
  }
}

function leaveRun() {
  if (run) {
    checkMissions(true);
    recordLeaderboardEntry();
  }
  recordScore();
  clearHeldInput();
  run = null;
  accumulator = 0;
}

function goHome() {
  leaveRun();
  if (gameState !== STATE.MENU) stopSoundtrack();
  setState(STATE.MENU);
  element("home-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function chooseCharacter(id) {
  const changed = selected.id !== id;
  selected = CHARACTERS.find((character) => character.id === id);
  writeSaved("character", selected.id);
  syncCharacter();
  playSoundtrack(selected);
  updatePreviewButton();
  if (changed && !reducedMotion.matches && gameState === STATE.MENU) {
    const caption = element("home-caption");
    for (const animation of caption.getAnimations()) animation.cancel();
    caption.animate([{ opacity: 0.65, transform: "translateX(6px)" }, { opacity: 1, transform: "none" }], {
      duration: 200,
      easing: "ease-out",
    });
  }
}

function chooseMode(id) {
  const next = GAME_MODES.find((m) => m.id === id);
  if (!next) return;
  selectedMode = next;
  writeSaved("mode", selectedMode.id);
  syncMode();
}

function choosePhase(index) {
  const next = Number(index);
  if (!Number.isInteger(next) || !PHASES[next]) return;
  if (next !== menuBackdrop.phase) {
    menuBackdrop.prevPhase = menuBackdrop.phase;
    menuBackdrop.phase = next;
    menuBackdrop.fade = 0;
  }
  selectedPhase = next;
  writeSaved("phase", selectedPhase);
  syncPhase();
}

function chooseVenue(id) {
  const next = VENUES.find((v) => v.id === id);
  if (!next) return;
  if (next.id !== menuBackdrop.venue) {
    menuBackdrop.prevVenue = menuBackdrop.venue;
    menuBackdrop.venue = next.id;
    menuBackdrop.venueFade = reducedMotion.matches ? 1 : 0;
  }
  selectedVenue = next;
  writeSaved("venue", selectedVenue.id);
  syncVenue();
}

function pickRandomCharacter() {
  const others = CHARACTERS.filter((c) => c.id !== selected.id);
  const pick = others[Math.floor(Math.random() * others.length)] || CHARACTERS[0];
  chooseCharacter(pick.id);
}

function stepCharacter(delta) {
  const index = CHARACTERS.findIndex((c) => c.id === selected.id);
  const nextIndex = (index + delta + CHARACTERS.length) % CHARACTERS.length;
  chooseCharacter(CHARACTERS[nextIndex].id);
}

function startGame() {
  if (!assetsReady || gameState === STATE.PLAYING) return;
  recordScore();
  clearHeldInput();
  enableAudio(muted);
  run = {
    elapsed: 0,
    intro: 3,
    characterId: selected.id,
    mode: selectedMode.id,
    modeConfig: selectedMode,
    timeLeft: selectedMode.timeLimit,
    timeUp: false,
    recorded: false,
    completedMissions: [],
    distance: 0,
    speed: CONFIG.baseSpeed * selectedMode.speedMultiplier,
    score: 0,
    collected: 0,
    energy: 0,
    skillTime: 0,
    skillCooldown: 0,
    rhythmBonus: 0,
    dodgeTime: 0,
    guardTime: 0,
    kickTime: 0,
    projectile: null,
    nextPattern: 0,
    nextObstacle: null,
    nextObstacleAt: 0,
    nextDust: 0,
    nextSpark: 0,
    nextHud: 0,
    defeatTime: 0,
    shakeTime: 0,
    shakeDuration: 0.25,
    shakeIntensity: 0,
    hitstop: 0,
    toast: null,
    toastQueue: [],
    lastMilestone: 0,
    startPhase: selectedPhase,
    lastPhase: selectedPhase,
    venue: selectedVenue.id,
    combo: 0,
    maxCombo: 0,
    comboTimer: 0,
    obstaclesCleared: 0,
    opponentsDodged: 0,
    skillsUsed: 0,
    magnetTime: 0,
    powerupCooldown: 3,
    ballGroups: {},
    powerups: [],
    obstacles: [],
    footballs: [],
    particles: [],
    points: [],
    player: {
      x: CONFIG.playerX,
      y: CONFIG.floor,
      velocity: 0,
      hp: selectedMode.hearts,
      maxHp: selectedMode.hearts,
      invulnerable: 0,
      hurtTime: 0,
      slideTime: 0,
      slideBuffer: 0,
      slideHeld: false,
      slideLocked: false,
      sliding: false,
      fastFalling: false,
      jumpBuffer: 0,
      landingTime: 0,
      animation: "idle",
      animationTime: 0,
      runPhase: 0,
    },
  };

  accumulator = 0;
  setState(STATE.PLAYING);
  showCountdown("3");
  playSoundtrack(selected);
  updateHud();
  drawScene(run, selected);
  element("arena").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function pauseGame() {
  if (gameState !== STATE.PLAYING) return;
  clearHeldInput();
  pauseSoundtrack();
  setState(STATE.PAUSED);
  element("pause-panel").querySelector('[data-action="resume"]').focus({ preventScroll: true });
}

function resumeGame() {
  if (gameState !== STATE.PAUSED) return;
  enableAudio(muted);
  accumulator = 0;
  setState(STATE.PLAYING);
  playSoundtrack(selected);
  window.scrollTo(0, 0);
  element("arena").focus({ preventScroll: true });
}

function resetSkillEffects() {
  run.skillTime = 0;
  run.skillCooldown = 0;
  run.rhythmBonus = 0;
  run.dodgeTime = 0;
  run.guardTime = 0;
  run.kickTime = 0;
  run.magnetTime = 0;
  run.projectile = null;
  run.speed = normalRunSpeed();
}

function finishGame() {
  resetSkillEffects();
  checkMissions(true);
  recordLeaderboardEntry();
  updateHud();
  const record = recordScore();
  element("over-heading").textContent = run.timeUp ? "Time Up!" : "Game Over";
  const isMessi = selected.id === "messi";
  const baseName = isMessi ? selected.name + " — " + selected.title : selected.name;
  element("final-character").textContent = baseName + " · " + run.modeConfig.name;
  element("new-best").hidden = !record;
  element("record-message").textContent = record;
  const earned = element("missions-earned");
  earned.innerHTML = "";
  if (run.completedMissions.length > 0) {
    for (const mission of run.completedMissions) {
      const chip = document.createElement("span");
      chip.className = "mission-chip";
      chip.textContent = "✓ Mission: " + mission.title;
      earned.append(chip);
    }
    earned.hidden = false;
  } else {
    earned.hidden = true;
  }
  element("final-character-best").textContent = bestFormat.format(characterBests[run.characterId]);
  clearHeldInput();
  element("final-score").textContent = bestFormat.format(Math.floor(run.score));
  element("final-best").textContent = bestFormat.format(highScore);
  element("final-balls").textContent = bestFormat.format(run.collected);
  element("final-distance").textContent = bestFormat.format(Math.floor(run.distance / CONFIG.pixelsPerMeter)) + " m";
  element("final-combo").textContent = run.maxCombo + "×";
  setState(STATE.GAME_OVER);
  fadeSoundtrack();
  element("over-panel").querySelector('[data-action="play"]').focus({ preventScroll: true });
  sound(run.timeUp ? "milestone" : "over");
}

function triggerShake(intensity, duration = 0.22) {
  if (!run || reducedMotion.matches) return;
  if (run.shakeTime <= 0 || intensity >= run.shakeIntensity) {
    run.shakeIntensity = intensity;
    run.shakeDuration = duration;
    run.shakeTime = duration;
  }
}

function triggerHitstop(duration) {
  if (!run || reducedMotion.matches) return;
  run.hitstop = Math.max(run.hitstop, duration);
}

function showToast(title, subtitle = "", color = "#ffe196", duration = 1.9) {
  if (!run) return;
  const item = { title, subtitle, color, life: duration, total: duration };
  if (!run.toast || run.toast.life <= 0) {
    run.toast = item;
  } else if (run.toastQueue.length < 4) {
    run.toastQueue.push(item);
  }
}

function updateToast(dt) {
  if (!run) return;
  if (run.toast) {
    run.toast.life -= dt;
    if (run.toast.life <= 0) {
      run.toast = run.toastQueue.shift() || null;
    }
  }
}

function launchJump(velocity) {
  const player = run.player;
  player.velocity = -velocity;
  player.slideTime = 0;
  player.slideLocked = false;
  player.sliding = false;
  player.fastFalling = false;
  player.jumpBuffer = 0;
  player.landingTime = 0;
}

function isAirborne(player) {
  return player.y < CONFIG.floor || player.velocity < 0;
}

function jump() {
  if (!canControl()) return;
  const player = run.player;
  if (isAirborne(player) || player.slideLocked) {
    player.jumpBuffer = CONFIG.jumpBuffer;
    return;
  }
  launchJump(CONFIG.jumpVelocity);
  sound("jump");
}

function beginSlide(player) {
  const fresh = !player.sliding;
  player.slideTime = CONFIG.slideDuration;
  player.slideBuffer = 0;
  player.landingTime = 0;
  player.sliding = true;
  if (fresh) sound("slide");
}

function slide() {
  if (!canControl()) return;
  const player = run.player;
  if (isAirborne(player)) {
    player.slideBuffer = CONFIG.slideBuffer;
    if (!player.fastFalling) {
      player.fastFalling = true;
      player.velocity = Math.max(player.velocity, CONFIG.fastFallMinVelocity);
      sound("fastfall");
    }
    return;
  }
  beginSlide(player);
}

function activeAbility(ability) {
  return run.skillTime > 0 && selected.ability === ability;
}

function skillIsActive() {
  return run.skillTime > 0 || run.projectile !== null;
}

function skillEnergyCost() {
  return selected.energyCost ?? CONFIG.maxEnergy;
}

function skillReady() {
  return run.player.hp > 0 && !skillIsActive() && run.skillCooldown <= 0 && run.energy >= skillEnergyCost();
}

function normalRunSpeed() {
  const mult = run?.modeConfig?.speedMultiplier ?? 1;
  return Math.min(CONFIG.maxSpeed, CONFIG.baseSpeed + CONFIG.acceleration * run.elapsed) * mult;
}

function comboMultiplier() {
  if (!run) return 1;
  for (const tier of COMBO_TIERS) {
    if (run.combo >= tier.min) return tier.multiplier;
  }
  return 1;
}

function addCombo(amount = 1, refresh = CONFIG.comboTimeout) {
  if (!run || run.player.hp <= 0) return;
  const prevMult = comboMultiplier();
  run.combo += amount;
  if (run.combo > run.maxCombo) run.maxCombo = run.combo;
  run.comboTimer = Math.max(run.comboTimer, refresh);
  const nextMult = comboMultiplier();
  if (nextMult > prevMult) {
    run.points.push({
      x: run.player.x + 28,
      y: run.player.y - 118,
      label: "COMBO " + nextMult + "×!",
      color: nextMult >= 2 ? "#ffb8ef" : "#8ee5ff",
      life: 0.95,
      pickup: true,
    });
    sound("combo");
  }
}

function resetCombo() {
  if (!run) return;
  run.combo = 0;
  run.comboTimer = 0;
}

function scoreMultiplier() {
  const rhythm = activeAbility("rhythm") ? selected.scoreMultiplier : 1;
  const modeMult = run?.modeConfig?.scoreMultiplier ?? 1;
  return rhythm * comboMultiplier() * modeMult;
}

function speedWithSkill() {
  const speed = normalRunSpeed();
  if (activeAbility("sprint")) return speed * CONFIG.sprintMultiplier;
  if (!activeAbility("rhythm")) return speed;

  // Bonus tetap memakai kecepatan saat aktivasi. Hanya transisinya yang berubah.
  const elapsed = selected.duration - run.skillTime;
  const mix = Math.min(1, elapsed / selected.speedRamp, run.skillTime / selected.speedRamp);
  return speed + run.rhythmBonus * mix * mix * (3 - 2 * mix);
}

function activateSkill() {
  if (!canControl() || !skillReady()) return;
  const player = run.player;
  // Satu aktivasi memakai seluruh energi. Efek, cooldown, dan timer berjalan di simulasi.
  run.energy = 0;
  run.skillsUsed += 1;
  run.skillTime = selected.duration ?? 0;
  run.nextSpark = run.elapsed;
  if (selected.ability === "rhythm") {
    run.rhythmBonus = normalRunSpeed() * selected.speedBonus;
  } else if (selected.ability === "strike") {
    run.projectile = { x: player.x + 32, y: player.y - 22, remainingHits: selected.pierce ?? 2, hits: 0 };
    run.kickTime = selected.kickDuration;
    run.skillCooldown = selected.cooldown ?? 0;
  }
  if (selected.ability !== "dribble") burst(player.x, player.y - 62, selected.color, 14, "star");
  sound("skill");
  updateHud();
}

function playerBox(pose) {
  const player = run.player;
  const stance = pose ?? (player.sliding ? "slide" : isAirborne(player) ? "air" : "upright");
  const [left, top, width, height] = PLAYER_BOXES[stance];
  return { x: player.x + left, y: player.y + top, width, height };
}

// Batas sprite dan aksesori dekoratif tidak dihitung sebagai tabrakan.
function obstacleBox(obstacle) {
  const opponent = OPPONENTS[obstacle.id];
  if (opponent) {
    const [left, top, width, height] = opponent.poses[obstacle.pose].box;
    return { x: obstacle.x + obstacle.width / 2 + left, y: CONFIG.floor + top, width, height };
  }
  const [left, top, right, bottom] = obstacle.inset;
  return {
    x: obstacle.x + left,
    y: obstacle.y + top,
    width: obstacle.width - left - right,
    height: obstacle.height - top - bottom,
  };
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
}

function hitObstacle(obstacle, body, hazard) {
  obstacle.handled = true;
  const player = run.player;
  if (activeAbility("dribble")) {
    // Messi: Counter Playmaker (The GOAT) — 1x auto-dodge presisi, skor besar, +7 combo, refund 45% energi, & grace singkat.
    run.skillTime = 0;
    run.skillCooldown = selected.cooldown ?? 0;
    run.dodgeTime = selected.dodgeDuration;
    if (selected.dodgeGrace) player.invulnerable = Math.max(player.invulnerable, selected.dodgeGrace);
    run.obstaclesCleared += 1;
    if (OPPONENTS[obstacle.id]) run.opponentsDodged += 1;
    addCombo(selected.dodgeCombo ?? 6);
    const bonus = Math.round((selected.dodgeBonus ?? 115) * scoreMultiplier());
    run.score += bonus;
    const refundPct = selected.energyRefund ?? 40;
    const cost = skillEnergyCost();
    const refundEnergy = Math.round(cost * refundPct / 100);
    run.energy = Math.min(cost, run.energy + refundEnergy);
    burst(player.x + 24, player.y - 44, "#7ed7ff", 8, "star");
    burst(player.x + 12, player.y - 36, "#ffe196", 6, "star");
    run.points.push({ x: player.x + 58, y: player.y - 118, label: "GOAT DODGE! +" + bonus, color: "#ffe196", life: 0.95, pickup: true });
    run.points.push({ x: player.x + 48, y: player.y - 92, label: "+" + refundPct + "% ENERGY", color: "#80d5ff", life: 0.95 });
    sound("dodge");
    triggerShake(4, 0.14);
    updateHud();
    return;
  }
  const blocking = activeAbility("guard");
  const sprinting = activeAbility("sprint");
  if (!blocking && !sprinting && player.invulnerable > 0) return;
  // Umpan balik muncul di bagian tubuh yang benar-benar bertemu rintangan.
  const x = (Math.max(body.x, hazard.x) + Math.min(body.x + body.width, hazard.x + hazard.width)) / 2;
  const y = (Math.max(body.y, hazard.y) + Math.min(body.y + body.height, hazard.y + hazard.height)) / 2;
  if (blocking) {
    // Haaland: Juggernaut Tank — menabrak & menghancurkan setiap rintangan selama perisai aktif.
    obstacle.cleared = true;
    obstacle.extraTravel = 0;
    run.obstaclesCleared += 1;
    if (OPPONENTS[obstacle.id]) run.opponentsDodged += 1;
    addCombo(1);
    const bonus = Math.round((selected.smashBonus ?? 40) * scoreMultiplier());
    run.score += bonus;
    run.guardTime = 0.28;
    burst(x, y, "#9eeeff", 10, "star");
    burst(x, y, "#ffdf88", 6, "dust");
    run.points.push({ x, y: y - 28, label: "VIKING SMASH! +" + bonus, color: "#a3f1ff", life: 0.9, pickup: true });
    sound("guard");
    triggerShake(7.5, 0.2);
    triggerHitstop(0.024);
    updateHud();
    return;
  }
  if (sprinting) {
    // Mbappé: Pure Speedster — menembus rintangan berkecepatan tinggi tanpa hilang nyawa.
    run.obstaclesCleared += 1;
    if (OPPONENTS[obstacle.id]) run.opponentsDodged += 1;
    burst(x, y, "#ffdf88", 6, "star");
    run.points.push({ x: player.x + 48, y: player.y - 102, label: "BLITZ!", color: "#ffdf88", life: 0.65 });
    updateHud();
    return;
  }

  player.hp -= 1;
  resetCombo();
  player.invulnerable = CONFIG.immunity;
  player.hurtTime = CONFIG.hurtDuration;
  burst(x, y, "#ffb686", 9, "star");
  sound("hurt");
  triggerShake(11, 0.28);
  triggerHitstop(CONFIG.hitstopHit);
  if (player.hp === 0) {
    run.defeatTime = 0.36;
    resetSkillEffects();
  }
  updateHud();
}

function collectPowerup(item) {
  item.collected = true;
  const y = powerupY(item, run.elapsed);
  if (item.id === "heart") {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 1);
    burst(item.x, y, "#ff8e9b", 12, "star");
    run.points.push({ x: item.x, y: y - 16, label: "+1 HEART", color: "#ff9aa7", life: 0.9, pickup: true });
    showToast("EXTRA HEART!", "+1 Health restored", "#ff8e9b", 1.55);
  } else if (item.id === "magnet") {
    run.magnetTime = POWERUPS.magnet.duration;
    burst(item.x, y, "#7be2ff", 14, "star");
    run.points.push({ x: item.x, y: y - 16, label: "MAGNET!", color: "#8ee5ff", life: 0.9, pickup: true });
    showToast("BALL MAGNET!", "Pulling nearby footballs", "#7be2ff", 1.55);
  }
  sound("powerup");
  updateHud();
}

function collectFootball(football) {
  football.collected = true;
  addCombo(1);
  const reward = FOOTBALLS[football.id];
  const points = Math.round(reward.points * scoreMultiplier());
  const golden = football.id === "golden";
  const color = golden ? "#ffcf67" : "#fff2cc";
  run.score += points;
  run.collected += 1;
  // Energi tidak terisi saat skill sedang aktif agar tidak terjadi spam/looping terus-menerus.
  if (!skillIsActive()) {
    run.energy = Math.min(skillEnergyCost(), run.energy + reward.energy);
  }
  const fy = footballY(football, run.elapsed);
  run.points.push({ x: football.x, y: fy - 10, label: "+" + points, color, life: 0.7, pickup: true });
  burst(football.x, fy, color, golden ? 13 : 7, "star");
  sound(golden ? "gold" : "pickup");

  if (football.groupId !== null && run.ballGroups[football.groupId] > 0) {
    run.ballGroups[football.groupId] -= 1;
    if (run.ballGroups[football.groupId] === 0) {
      delete run.ballGroups[football.groupId];
      const bonus = Math.round(CONFIG.sweepBonus * scoreMultiplier());
      run.score += bonus;
      if (!skillIsActive() && CONFIG.sweepEnergy) {
        run.energy = Math.min(skillEnergyCost(), run.energy + CONFIG.sweepEnergy);
      }
      run.points.push({ x: run.player.x + 12, y: run.player.y - 102, label: "SWEEP +" + bonus, color: "#ffe196", life: 0.95, pickup: true });
      sound("combo");
    }
  }
  updateHud();
}

function ageInputBuffers(dt) {
  run.player.jumpBuffer = Math.max(0, run.player.jumpBuffer - dt);
  run.player.slideBuffer = Math.max(0, run.player.slideBuffer - dt);
}

function updatePlayer(dt, travel) {
  const player = run.player;
  player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.hurtTime = Math.max(0, player.hurtTime - dt);
  player.landingTime = Math.max(0, player.landingTime - dt);
  player.slideTime = Math.max(0, player.slideTime - dt);
  player.slideHeld = heldSlideKeys.size > 0 || slidePointers.size > 0;

  const wasAirborne = isAirborne(player);
  if (wasAirborne) {
    const gravity = player.fastFalling ? CONFIG.fastFallGravity : CONFIG.gravity;
    player.velocity += gravity * dt;
    player.y = Math.min(CONFIG.floor, player.y + player.velocity * dt);
    if (player.y === CONFIG.floor) {
      const hardLand = player.fastFalling;
      player.velocity = 0;
      player.fastFalling = false;
      player.landingTime = CONFIG.landingDuration;
      sound("land");
      if (hardLand) {
        burst(player.x - 6, player.y - 4, "#e9d4a4", 7, "dust");
        triggerShake(3.2, 0.1);
      }
    }
  }

  const grounded = !isAirborne(player);
  // Perhitungkan gerak banner pada tick ini agar slide yang sudah dimulai bisa selesai.
  player.slideLocked = grounded && player.sliding && run.obstacles.some((obstacle) => {
    if (!obstacle.clearance || obstacle.handled) return false;
    const banner = obstacleBox(obstacle);
    const slide = playerBox("slide");
    return banner.x - travel < slide.x + slide.width && banner.x + banner.width > slide.x;
  });
  if (grounded && !player.slideLocked && player.jumpBuffer > 0) jump();
  const canSlide = grounded && player.velocity >= 0;
  if (canSlide && (player.slideBuffer > 0 || (wasAirborne && player.slideHeld))) beginSlide(player);
  player.sliding = canSlide && (player.slideHeld || player.slideLocked || player.slideTime > 0);
  ageInputBuffers(dt);
}

function updateAnimation(dt) {
  const player = run.player;
  let next = "run";
  // Slide tetap rendah saat menyenggol rintangan. Flash dan partikel memberi umpan balik.
  if (player.hp === 0 || (player.hurtTime > 0 && !player.sliding)) next = "hurt";
  else if (isAirborne(player)) next = player.velocity < 0 ? "jump" : "fall";
  else if (player.sliding) next = "slide";
  else if (player.landingTime > 0) next = "landing";
  if (player.animation !== next) {
    // Mulai dari langkah dengan satu kaki menapak ketika kembali berlari.
    if (next === "run") player.runPhase = player.runPhase < 3 ? 1 : 4;
    player.animation = next;
    player.animationTime = 0;
  }
  player.animationTime += dt;
  if (next === "run") {
    // Akumulasi fase langkah, sehingga perubahan kecepatan tidak melompati pose.
    const cadence = ANIMATIONS.run.fps * Math.min(1.6, run.speed / CONFIG.baseSpeed);
    player.runPhase = (player.runPhase + dt * cadence) % ANIMATIONS.run.count;
  }
}

function addParticle(particle) {
  if (run.particles.length >= CONFIG.maxParticles) run.particles.shift();
  run.particles.push(particle);
}

function burst(x, y, color, count, kind) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const force = 38 + Math.random() * 145;
    const life = 0.23 + Math.random() * 0.36;
    addParticle({
      x, y, color, kind, life, total: life, size: 2 + Math.random() * 4,
      vx: Math.cos(angle) * force, vy: Math.sin(angle) * force - 38,
    });
  }
}

function updateParticles(dt) {
  for (const particle of run.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life -= dt;
  }
  run.particles = run.particles.filter((particle) => particle.life > 0);
  for (const item of run.points) {
    item.y -= 44 * dt;
    item.life -= dt;
  }
  run.points = run.points.filter((item) => item.life > 0);
}

function updateOpponent(obstacle, opponent, dt) {
  const distance = obstacle.x + obstacle.width / 2 - run.player.x;
  const changePose = (pose) => {
    obstacle.pose = pose;
    obstacle.poseTime = 0;
  };
  if (obstacle.pose === "run" && distance <= (run.speed + opponent.poses.run.speed) * opponent.warningAt) {
    changePose(opponent.nextPose);
  } else if (obstacle.pose === "prepare" && obstacle.poseTime >= opponent.poses.prepare.duration) {
    changePose("slide");
  } else if (obstacle.pose === "slide" && distance < -obstacle.width / 2 - 29) {
    changePose("recover");
  }
  obstacle.poseTime += dt;

  if (obstacle.pose === "slide" && run.elapsed >= obstacle.nextDustAt) {
    const life = 0.32;
    addParticle({
      x: obstacle.x + obstacle.width * 0.73, y: CONFIG.floor - 4, color: "#e8ce9f",
      kind: "dust", life, total: life, size: 2 + Math.random() * 4,
      vx: -run.speed * 0.40 + 28, vy: -19 - Math.random() * 20,
    });
    obstacle.nextDustAt = run.elapsed + 0.055;
  }
  obstacle.extraTravel = opponent.poses[obstacle.pose].speed * dt;
}

function updateStrike(dt) {
  const ball = run.projectile;
  if (!ball) return;
  const radius = selected.projectileRadius;
  const startX = ball.x;
  const travel = selected.projectileSpeed * dt;
  ball.x += travel;

  let target = null;
  let targetBox = null;
  for (const obstacle of run.obstacles) {
    if (obstacle.handled) continue;
    const box = obstacleBox(obstacle);
    if (box.x + box.width <= startX - radius || (targetBox && box.x >= targetBox.x)) continue;
    target = obstacle;
    targetBox = box;
  }

  if (target) {
    // Bola naik atau turun sendiri agar menyentuh hitbox rintangan berikutnya.
    const remaining = Math.max(travel, targetBox.x - radius - startX);
    ball.y += (targetBox.y + targetBox.height / 2 - ball.y) * travel / remaining;
    const path = { x: startX - radius, y: ball.y - radius, width: travel + 2 * radius, height: 2 * radius };
    if (overlaps(path, targetBox)) {
      target.handled = true;
      target.cleared = true;
      target.extraTravel = 0;
      run.obstaclesCleared += 1;
      if (OPPONENTS[target.id]) run.opponentsDodged += 1;
      addCombo(2);
      const strikeBonus = Math.round((selected.strikeBonus ?? 80) * scoreMultiplier());
      run.score += strikeBonus;
      ball.hits = (ball.hits ?? 0) + 1;
      ball.remainingHits = (ball.remainingHits ?? 1) - 1;
      if (ball.remainingHits <= 0) run.projectile = null;
      const impactX = Math.max(targetBox.x, Math.min(ball.x, targetBox.x + targetBox.width));
      const label = (ball.hits > 1 ? "DOUBLE STRIKE! +" : "PERFECT STRIKE! +") + strikeBonus;
      burst(impactX, ball.y, "#ffda76", 12, "star");
      burst(impactX, ball.y, "#fff6dd", 8, "dust");
      run.points.push({ x: impactX, y: ball.y - 35, label, color: "#ffe196", life: 0.9, pickup: true });
      sound("strike");
      triggerShake(8, 0.22);
      triggerHitstop(CONFIG.hitstopStrike);
      updateHud();
      return;
    }
  }
  if (ball.x - radius > CONFIG.width) {
    run.projectile = null;
    updateHud();
  }
}

function updateWorld(travel, dt) {
  const player = run.player;
  const box = playerBox();
  // Jangkauan bola tetap ramah meskipun kotak untuk menerima damage lebih kecil.
  const pickup = { x: box.x - 6, y: box.y - 8, width: box.width + 12, height: box.height + 12 };
  for (const obstacle of run.obstacles) {
    const opponent = OPPONENTS[obstacle.id];
    if (opponent) {
      updateOpponent(obstacle, opponent, dt);
    } else if (obstacle.id === "bouncing") {
      obstacle.bouncePhase += obstacle.bounceFreq * dt;
      const arc = Math.abs(Math.sin(obstacle.bouncePhase));
      obstacle.y = CONFIG.floor - obstacle.height - arc * obstacle.bounceHeight;
      obstacle.extraTravel = obstacle.approachSpeed * dt;
    }
    obstacle.x -= travel + (obstacle.extraTravel ?? 0);
    if (!obstacle.passed && !obstacle.handled && obstacle.x + obstacle.width < box.x) {
      obstacle.passed = true;
      run.obstaclesCleared += 1;
      if (opponent) run.opponentsDodged += 1;
      addCombo(1, Math.max(run.comboTimer, 4.2));
    }
  }
  const pullRadius = Math.max(
    run.magnetTime > 0 ? POWERUPS.magnet.radius : 0,
    activeAbility("rhythm") ? (selected.magnetRadius ?? 0) : 0,
  );
  const pullSpeed = run.magnetTime > 0 ? POWERUPS.magnet.pullSpeed : 520;
  for (const football of run.footballs) {
    football.x -= travel + (football.opponent?.extraTravel ?? 0);
    if (pullRadius > 0 && !football.collected) {
      const targetX = player.x + 8;
      const targetY = player.y - (player.sliding ? 26 : 52);
      const dx = targetX - football.x;
      const dy = targetY - football.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1 && dist < pullRadius) {
        football.opponent = null;
        const step = Math.min(dist, pullSpeed * dt);
        football.x += dx / dist * step;
        football.y += dy / dist * step;
      }
    }
    const reach = FOOTBALLS[football.id].size * 0.79;
    const itemBox = { x: football.x - reach / 2, y: footballY(football, run.elapsed) - reach / 2, width: reach, height: reach };
    if (overlaps(pickup, itemBox)) collectFootball(football);
  }
  for (const powerup of run.powerups) {
    powerup.x -= travel;
    const reach = POWERUPS[powerup.id].size * 0.92;
    const itemBox = { x: powerup.x - reach / 2, y: powerupY(powerup, run.elapsed) - reach / 2, width: reach, height: reach };
    if (overlaps(pickup, itemBox)) collectPowerup(powerup);
  }

  updateStrike(dt);
  for (const obstacle of run.obstacles) {
    if (player.hp <= 0 || obstacle.handled) continue;
    const hazard = obstacleBox(obstacle);
    if (overlaps(box, hazard)) hitObstacle(obstacle, box, hazard);
  }
  run.footballs = run.footballs.filter((football) => football.x > -55 && !football.collected);
  run.powerups = run.powerups.filter((powerup) => powerup.x > -60 && !powerup.collected);
  run.obstacles = run.obstacles.filter((obstacle) => !obstacle.cleared && obstacle.x + obstacle.width > -60);
}

function updateEffects() {
  const player = run.player;
  if (player.landingTime === CONFIG.landingDuration) {
    burst(player.x - 9, player.y - 5, "#e9d4a4", 4, "dust");
  }
  if (player.y === CONFIG.floor && run.elapsed >= run.nextDust) {
    const life = 0.36 + Math.random() * 0.18;
    addParticle({
      x: player.x - 25, y: CONFIG.floor - 4, color: player.sliding ? "#c7cd82" : "#f4d9a2", kind: "dust",
      life, total: life, size: 3 + Math.random() * 4,
      vx: -run.speed * 0.66, vy: -30 - Math.random() * 22,
    });
    run.nextDust = run.elapsed + (player.sliding ? 0.038 : 0.092);
  }
  if (run.skillTime > 0 && selected.ability !== "dribble" && run.elapsed >= run.nextSpark) {
    const note = selected.ability === "rhythm";
    const life = 0.52;
    addParticle({
      x: player.x - 14 + Math.random() * 34, y: player.y - 27 - Math.random() * 78,
      kind: note ? "note" : "star", color: selected.color, life, total: life,
      size: note ? 8 : 5, vx: -72, vy: -45 - Math.random() * 28,
    });
    run.nextSpark = run.elapsed + 0.115;
  }
}

function updateGame(dt) {
  if (run.intro > 0) {
    const beat = Math.ceil(run.intro);
    run.intro = run.intro <= dt + 1e-9 ? 0 : run.intro - dt;
    run.player.animationTime += dt;
    if (run.intro === 0) {
      for (let i = 0; i < 4; i++) spawnFootball(483 + i * 55, CONFIG.floor - 62);
      scheduleNextObstacle(spawnObstacle(1070));
      for (const button of touchButtons) button.disabled = false;
      showCountdown("GO!");
      updateHud();
    } else if (Math.ceil(run.intro) !== beat) {
      showCountdown(String(Math.ceil(run.intro)));
    }
    return;
  }
  if (run.player.hp === 0) {
    run.shakeTime = Math.max(0, run.shakeTime - dt);
    updateToast(dt);
    run.defeatTime -= dt;
    updateAnimation(dt);
    updateParticles(dt);
    if (run.defeatTime <= 0) finishGame();
    return;
  }
  if (run.hitstop > 0) {
    run.hitstop = Math.max(0, run.hitstop - dt);
    run.shakeTime = Math.max(0, run.shakeTime - dt);
    updateToast(dt);
    updateParticles(dt * 0.25);
    return;
  }

  run.shakeTime = Math.max(0, run.shakeTime - dt);
  updateToast(dt);
  run.elapsed += dt;
  if (run.modeConfig.timeLimit > 0) {
    run.timeLeft = Math.max(0, run.timeLeft - dt);
    if (run.timeLeft === 0) {
      run.timeUp = true;
      finishGame();
      return;
    }
  }
  if (run.elapsed >= 0.45 && run.elapsed - dt < 0.45) element("countdown").hidden = true;
  const previousSkillTime = run.skillTime;
  const previousCooldown = run.skillCooldown;
  run.skillTime = run.skillTime <= dt + 1e-9 ? 0 : run.skillTime - dt;
  if (previousSkillTime > 0 && run.skillTime === 0) {
    run.rhythmBonus = 0;
    run.skillCooldown = selected.cooldown ?? 0;
  } else if (!skillIsActive() && run.skillCooldown > 0) {
    run.skillCooldown = run.skillCooldown <= dt + 1e-9 ? 0 : run.skillCooldown - dt;
  }
  run.dodgeTime = Math.max(0, run.dodgeTime - dt);
  run.guardTime = Math.max(0, run.guardTime - dt);
  run.kickTime = Math.max(0, run.kickTime - dt);
  run.magnetTime = Math.max(0, run.magnetTime - dt);
  if (run.combo > 0) {
    run.comboTimer -= dt;
    if (run.comboTimer <= 0) resetCombo();
  }
  run.speed = speedWithSkill();
  const travel = run.speed * dt;
  run.distance += travel;
  // Simpan skor pecahan sepanjang run dan bulatkan hanya untuk tampilan serta rekor.
  run.score += travel / CONFIG.pixelsPerMeter * scoreMultiplier();

  const meters = Math.floor(run.distance / CONFIG.pixelsPerMeter);
  if (meters >= run.lastMilestone + CONFIG.milestoneStep) {
    run.lastMilestone = Math.floor(meters / CONFIG.milestoneStep) * CONFIG.milestoneStep;
    showToast(run.lastMilestone + "M REACHED!", getVenueById(run.venue).name + " milestone", "#ffe196");
    sound("milestone");
  }
  const currentPhase = phaseAt(run.elapsed, run.startPhase).phase;
  if (currentPhase !== run.lastPhase) {
    run.lastPhase = currentPhase;
    const phaseInfo = PHASES[currentPhase];
    const phaseColors = ["#7fd4ff", "#9fc4ff"];
    showToast(phaseInfo.name.toUpperCase() + " PHASE", "Stadium lights shifting", phaseColors[currentPhase]);
  }

  updatePlayer(dt, travel);
  updateWorld(travel, dt);
  if (run.distance >= run.nextObstacleAt) {
    const spawnX = CONFIG.width + CONFIG.spawn.margin;
    const x = spawnX - (run.distance - run.nextObstacleAt);
    scheduleNextObstacle(spawnObstacle(x, run.nextObstacle));
  }
  updateAnimation(dt);
  updateEffects();
  updateParticles(dt);

  if (run.elapsed >= run.nextHud || (previousSkillTime > 0 && run.skillTime === 0) || (previousCooldown > 0 && run.skillCooldown === 0)) {
    checkMissions();
    updateHud();
    run.nextHud = run.elapsed + 0.09;
  }
}

// Hanya ada satu loop. Frame yang lambat tetap dipecah menjadi langkah fisika kecil.
let previousFrame = 0;
let accumulator = 0;

function frame(timestamp) {
  const dt = previousFrame ? Math.min((timestamp - previousFrame) / 1000, CONFIG.maxFrameTime) : 0;
  previousFrame = timestamp;

  if (gameState === STATE.PLAYING) {
    accumulator += dt;
    while (accumulator + 1e-9 >= CONFIG.step && gameState === STATE.PLAYING) {
      updateGame(CONFIG.step);
      accumulator = Math.max(0, accumulator - CONFIG.step);
    }
    drawScene(run, selected);
  } else if (gameState === STATE.MENU && assetsReady) {
    menuBackdrop.elapsed += dt;
    if (!reducedMotion.matches) menuBackdrop.distance += 56 * dt;
    if (menuBackdrop.fade < 1) menuBackdrop.fade = Math.min(1, menuBackdrop.fade + dt / 0.65);
    if (menuBackdrop.venueFade < 1) menuBackdrop.venueFade = Math.min(1, menuBackdrop.venueFade + dt / 0.45);
    drawMenuStage(menuBackdrop, selected, highScore);
  }
  requestAnimationFrame(frame);
}

const actions = {
  home: goHome,
  records: () => openRecords(),
  "records-leaderboard": () => openRecords("leaderboard"),
  "records-missions": () => openRecords("missions"),
  "close-records": () => recordsDialog.close(),
  "random-character": pickRandomCharacter,
  help: showHelp,
  "close-help": () => helpDialog.close(),
  play: startGame,
  pause: pauseGame,
  resume: resumeGame,
  fullscreen: toggleFullscreen,
  preview: () => {
    if (soundtrack.paused) playSoundtrack(selected);
    else pauseSoundtrack();
  },
  mute: () => {
    muted = !muted;
    setAudioPreferences(muted, volume / 100);
    writeSaved("mute", muted ? "1" : "0");
    updateSoundUI();
  },
};

document.addEventListener("click", (event) => {
  const venuePill = event.target.closest("button[data-venue]");
  if (venuePill) {
    chooseVenue(venuePill.dataset.venue);
    enableAudio(muted);
    sound("click");
    return;
  }
  const phasePill = event.target.closest("button[data-phase]");
  if (phasePill) {
    choosePhase(phasePill.dataset.phase);
    enableAudio(muted);
    sound("click");
    return;
  }
  const modePill = event.target.closest("button[data-mode]");
  if (modePill) {
    chooseMode(modePill.dataset.mode);
    enableAudio(muted);
    sound("click");
    return;
  }
  const tab = event.target.closest("[data-records-tab]");
  if (tab) {
    activeRecordsTab = tab.dataset.recordsTab;
    renderRecords();
    enableAudio(muted);
    sound("click");
    return;
  }
  const filter = event.target.closest("[data-lb-filter]");
  if (filter) {
    leaderboardFilter = filter.dataset.lbFilter;
    renderRecords();
    enableAudio(muted);
    sound("click");
    return;
  }
  const character = event.target.closest("[data-character]");
  if (character) {
    chooseCharacter(character.dataset.character);
    enableAudio(muted);
    sound("click");
    return;
  }
  const button = event.target.closest("[data-action]");
  if (button && !button.disabled) {
    actions[button.dataset.action]();
    enableAudio(muted);
    sound("click");
  }
});

volumeSlider.addEventListener("input", () => {
  volume = Number(volumeSlider.value);
  setAudioPreferences(muted, volume / 100);
  writeSaved("volume", volume);
  updateSoundUI();
});

for (const event of ["play", "playing", "waiting", "canplay", "pause", "emptied", "ended", "error"]) {
  soundtrack.addEventListener(event, () => {
    if (event === "playing") musicPlaying = true;
    else if (event !== "canplay" && event !== "play") musicPlaying = false;
    updatePreviewButton();
  });
}
soundtrack.addEventListener("timeupdate", updateTrackProgress);

document.addEventListener("fullscreenchange", () => {
  const active = Boolean(document.fullscreenElement);
  element("fullscreen-button").setAttribute("aria-pressed", String(active));
  element("fullscreen-button").title = active ? "Exit fullscreen" : "Fullscreen";
  element("fullscreen-icon").setAttribute("href", active ? "#i-collapse" : "#i-expand");
});

window.addEventListener("keydown", (event) => {
  if (helpDialog.open || recordsDialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = event.code;
  if (key === "Escape") {
    if (gameState === STATE.PLAYING && !event.repeat) pauseGame();
    else if (gameState === STATE.PAUSED && !event.repeat) resumeGame();
    return;
  }

  if (key === "Enter" && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
    if (gameState === STATE.MENU || gameState === STATE.GAME_OVER) {
      event.preventDefault();
      startGame();
    }
    return;
  }

  // Navigasi cepat ganti karakter di Home tanpa mengganggu slider volume.
  if (gameState === STATE.MENU && event.target?.tagName !== "INPUT") {
    if ((key === "ArrowLeft" || key === "ArrowRight") && !event.repeat) {
      event.preventDefault();
      stepCharacter(key === "ArrowRight" ? 1 : -1);
      enableAudio(muted);
      sound("click");
      return;
    }
    if (/^Digit[1-5]$/.test(key) && !event.repeat) {
      const idx = Number(key.slice(5)) - 1;
      if (CHARACTERS[idx]) {
        chooseCharacter(CHARACTERS[idx].id);
        enableAudio(muted);
        sound("click");
      }
      return;
    }
    if (key === "KeyR" && gameState === STATE.MENU && !event.repeat) {
      pickRandomCharacter();
      enableAudio(muted);
      sound("click");
      return;
    }
  }

  if (!canControl()) return;
  const isSlideKey = slideKeys.has(key);
  if (!isSlideKey && !["Space", "ArrowUp", "KeyE"].includes(key)) return;
  if (key === "Space" && event.target instanceof HTMLButtonElement) return;
  event.preventDefault();
  if (event.repeat) return;
  if (key === "Space" || key === "ArrowUp") jump();
  if (isSlideKey) {
    const wasHeld = heldSlideKeys.size > 0 || slidePointers.size > 0;
    heldSlideKeys.add(key);
    if (!wasHeld) slide();
  }
  if (key === "KeyE") activateSkill();
});

window.addEventListener("keyup", (event) => {
  heldSlideKeys.delete(event.code);
});

const controls = { jump, slide, skill: activateSkill };
for (const button of touchButtons) {
  const control = button.dataset.control;
  button.addEventListener("pointerdown", (event) => {
    if (!canControl() || event.button !== 0) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    if (control === "slide") {
      const wasHeld = slidePointers.size > 0 || heldSlideKeys.size > 0;
      slidePointers.add(event.pointerId);
      if (wasHeld) return;
    }
    controls[control]();
  });

  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(event, (pointer) => slidePointers.delete(pointer.pointerId));
  }
  button.addEventListener("click", (event) => {
    if (event.detail === 0) controls[control]();
  });
}

// Gesture swipe langsung di Canvas untuk perangkat layar sentuh.
canvas.addEventListener("pointerdown", (event) => {
  if (!canControl() || event.pointerType !== "touch") return;
  event.preventDefault();
  activeSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, acted: false };
});
canvas.addEventListener("pointermove", (event) => {
  if (!activeSwipe || activeSwipe.id !== event.pointerId || activeSwipe.acted || !canControl()) return;
  const dy = event.clientY - activeSwipe.y;
  if (dy <= -28) {
    activeSwipe.acted = true;
    jump();
  } else if (dy >= 28) {
    activeSwipe.acted = true;
    const wasHeld = slidePointers.size > 0 || heldSlideKeys.size > 0;
    slidePointers.add(event.pointerId);
    if (!wasHeld) slide();
  }
});
for (const swipeEnd of ["pointerup", "pointercancel"]) {
  canvas.addEventListener(swipeEnd, (event) => {
    slidePointers.delete(event.pointerId);
    if (activeSwipe && activeSwipe.id === event.pointerId) activeSwipe = null;
  });
}

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  if (gameState === STATE.MENU) pauseSoundtrack();
  pauseGame();
});
window.addEventListener("blur", clearHeldInput);
window.addEventListener("pagehide", () => {
  checkMissions(true);
  recordScore();
  stopSoundtrack();
});

// Efek 2.5D parallax halus saat kursor bergerak di area hero (desktop saja).
const homeHero = element("home-hero");
homeHero.addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || reducedMotion.matches || gameState !== STATE.MENU) return;
  const rect = homeHero.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nx = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width) * 2 - 1));
  const ny = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height) * 2 - 1));
  homeHero.style.setProperty("--mx", nx.toFixed(3));
  homeHero.style.setProperty("--my", ny.toFixed(3));
});
homeHero.addEventListener("pointerleave", () => {
  homeHero.style.setProperty("--mx", "0");
  homeHero.style.setProperty("--my", "0");
});

makeRoster(element("home-roster"));
makeModeButtons();
makeVenueButtons();
syncCharacter();
syncMode();
syncVenue();
syncPhase();
updateMissionBadge();
setAudioPreferences(muted, volume / 100);
updateSoundUI();
element("fullscreen-button").hidden = !document.fullscreenEnabled;
setState(STATE.MENU);

loadArt().then(() => {
  assetsReady = true;
  for (const button of playButtons) button.disabled = false;
  if (gameState === STATE.MENU) {
    canvas.hidden = false;
    element("home-screen").classList.toggle("stage-live", true);
    drawMenuStage(menuBackdrop, selected, highScore);
  }
}).catch((error) => {
  console.error(error);
  const message = element("load-message");
  message.textContent = "BALLORIA could not load its game art. Extract the full ZIP and reopen index.html.";
  message.hidden = false;
});
requestAnimationFrame(frame);
