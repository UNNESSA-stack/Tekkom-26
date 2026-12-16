// Penjadwalan dan pemunculan prosedural rintangan, formasi bola, dan power-up.

function scheduleNextObstacle(previous) {
  const next = chooseObstacle(run.nextPattern, previous);
  const pace = CONFIG.spawn;
  const opening = run.nextPattern < OPENING_OBSTACLES.length;
  const jumpTime = 2 * CONFIG.jumpVelocity / CONFIG.gravity;
  const recovery = previous.clearance ? CONFIG.slideDuration : jumpTime + CONFIG.landingDuration;
  const reaction = opening ? pace.openingReaction : pace.reaction;
  const speed = normalRunSpeed();
  // Sisakan waktu untuk mendarat dan bereaksi, termasuk saat Royal Sprint diaktifkan.
  const wait = Math.max(recovery + reaction, (recovery + pace.sprintReaction) * CONFIG.sprintMultiplier);
  const opponent = OPPONENTS[next.id];
  const spawnX = CONFIG.width + pace.margin;
  let approach = 0;
  if (opponent) {
    const approachSpeed = opponent.poses.run.speed;
    const approachTime = (spawnX + next.width / 2 - CONFIG.playerX) / (speed + approachSpeed);
    approach = approachSpeed * Math.max(0, approachTime - opponent.warningAt) +
      (opponent.poses.slide?.speed ?? 0) * opponent.warningAt;
  } else if (next.approachSpeed) {
    const approachTime = (spawnX + next.width / 2 - CONFIG.playerX) / (speed + next.approachSpeed);
    approach = next.approachSpeed * Math.max(0, approachTime);
  }
  const extraRecovery = OPPONENTS[previous.id] ? pace.opponentRecovery : 0;
  const comboTight = previous.clearance && !opponent && !next.clearance && run.elapsed >= 18 ? 0.12 : 1;
  const distance = previous.width + next.width / 2 +
    speed * (wait + extraRecovery + Math.random() * pace.variation * comboTight) + approach;
  run.nextObstacle = next;
  run.nextObstacleAt = run.distance + previous.x + distance - spawnX;
}

function spawnFootball(x, y, id = "normal", opponent = null, groupId = null) {
  run.footballs.push({ x, y, id, bob: Math.random() * Math.PI * 2, collected: false, opponent, groupId });
}

function spawnPowerup(x, y, id) {
  run.powerups.push({ x, y, id, bob: Math.random() * Math.PI * 2, collected: false });
}

function maybeSpawnPowerup(pattern, x, design) {
  if (pattern < 4 || run.powerupCooldown > 0) return;
  const dropX = x + design.width + 138;
  const allowHeart = run.mode !== "sudden-death";
  if (allowHeart && run.player.hp < run.player.maxHp && Math.random() < 0.36) {
    spawnPowerup(dropX, CONFIG.floor - 96, "heart");
    run.powerupCooldown = CONFIG.powerupCooldown;
  } else if (run.magnetTime <= 0 && Math.random() < 0.25) {
    spawnPowerup(dropX, CONFIG.floor - 112, "magnet");
    run.powerupCooldown = CONFIG.powerupCooldown;
  }
}

function chooseObstacle(pattern, previous) {
  const opening = OBSTACLES.find((design) => design.id === OPENING_OBSTACLES[pattern]);
  if (opening) return opening;
  const followsOpponent = Boolean(OPPONENTS[previous?.id]);
  const followsBouncing = previous?.id === "bouncing";
  const pool = OBSTACLES.filter((design) => {
    if (design.id === "bouncing") {
      return pattern >= 8 && !followsBouncing && !followsOpponent && !previous?.clearance;
    }
    if (OPPONENTS[design.id]) return !followsOpponent && !previous?.clearance && !followsBouncing;
    return !followsOpponent || !design.clearance;
  });
  return pool[Math.floor(Math.random() * pool.length)];
}

function spawnObstacle(x, design = chooseObstacle(run.nextPattern, run.obstacles.at(-1))) {
  const pattern = run.nextPattern++;
  const obstacle = {
    ...design,
    x,
    y: CONFIG.floor - design.height - design.clearance,
    handled: false,
    passed: false,
  };
  const opponent = OPPONENTS[design.id] ? obstacle : null;
  if (opponent) {
    opponent.pose = "run";
    opponent.poseTime = 0;
    opponent.nextDustAt = 0;
    opponent.extraTravel = 0;
  } else if (design.id === "bouncing") {
    obstacle.bouncePhase = Math.random() * Math.PI;
    obstacle.extraTravel = 0;
  }
  run.obstacles.push(obstacle);

  // Variasi pola bola mengikuti jenis rintangan dan progres lari.
  const offsets = [-86, -29, 28, 86, 143];
  let heights;
  if (design.clearance) {
    heights = [45, 28, 24, 25, 37];
  } else if (design.id === "bouncing") {
    heights = [88, 142, 174, 138, 84];
  } else if (pattern >= 8 && pattern % 3 === 1) {
    heights = [90, 148, 186, 144, 82];
  } else if (pattern >= 10 && pattern % 3 === 2 && !opponent) {
    heights = [70, 134, 96, 138, 72];
  } else {
    heights = [78, 128, 166, 125, 71];
  }

  run.ballGroups[pattern] = offsets.length;
  for (let i = 0; i < offsets.length; i++) {
    const golden = pattern % 4 === 3 && i === 2;
    const height = heights[i] + (golden && !design.clearance ? 28 : 0);
    const anchor = x + design.width / 2;
    spawnFootball(anchor + offsets[i], CONFIG.floor - height, golden ? "golden" : "normal", opponent, pattern);
  }
  run.powerupCooldown = Math.max(0, run.powerupCooldown - 1);
  maybeSpawnPowerup(pattern, x, design);
  return obstacle;
}
