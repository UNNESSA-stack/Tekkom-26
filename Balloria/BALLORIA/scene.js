// Renderer Canvas. Simulasi dan input berada di game.js.
const canvas = document.querySelector("#game-canvas");
const ctx = canvas.getContext("2d", { alpha: false });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const art = {};
const fieldTop = 456;
const turfTop = CONFIG.floor - 10;

function loadImage(name, path) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      art[name] = image;
      resolve();
    };
    image.onerror = () => reject(new Error("Could not load " + path));
    image.src = "assets/" + path;
  });
}

function loadArt() {
  const images = [];
  for (const character of CHARACTERS) {
    images.push(loadImage(character.id, "characters/" + character.id + ".webp"));
  }
  images.push(loadImage("goat-spirit", "effects/goat-spirit.webp"));
  for (const obstacle of OBSTACLES) {
    if (obstacle.procedural) continue;
    const folder = OPPONENTS[obstacle.id] ? "obstacles/defenders/" : "obstacles/";
    images.push(loadImage(obstacle.id, folder + obstacle.id + ".webp"));
  }
  for (const id of Object.keys(FOOTBALLS)) {
    images.push(loadImage(id, "collectibles/" + id + ".webp"));
  }
  for (const phase of PHASES) {
    for (const layer of ["field", "turf"]) {
      const name = layer + "-" + phase.id;
      images.push(loadImage(name, "backgrounds/" + name + ".webp"));
    }
  }
  for (const venue of VENUES) {
    if (!venue.art) continue;
    for (const name of Object.values(venue.art)) {
      images.push(loadImage(name, "backgrounds/" + name + ".jpg"));
    }
  }
  return Promise.all(images);
}

function phaseAt(elapsed, startPhase = 0) {
  const interval = Math.floor(elapsed / CONFIG.phaseDuration);
  const phase = (interval + startPhase) % PHASES.length;
  const previous = (phase + PHASES.length - 1) % PHASES.length;
  const fade = interval === 0 ? 1 : Math.min(1, (elapsed % CONFIG.phaseDuration) / CONFIG.phaseFade);
  // Transisi halus dengan laju nol di awal dan akhir.
  return { phase, previous, blend: fade * fade * (3 - 2 * fade) };
}

function wrap(value, width) {
  return ((value % width) + width) % width;
}

function drawTiled(image, distance, y, height) {
  const width = Math.round(height * image.width / image.height);
  const startIndex = Math.floor(distance / width);
  const firstX = -wrap(distance, width);
  for (let x = firstX, index = startIndex; x < CONFIG.width; x += width, index++) {
    const mirror = index % 2 === 1;
    ctx.save();
    ctx.translate(Math.round(x) + (mirror ? width : 0), y);
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(image, 0, 0, width, height);
    ctx.restore();
  }
}

function drawLayer(name, clock, distance, y, height) {
  if (clock.blend < 1) {
    drawTiled(art[name + "-" + PHASES[clock.previous].id], distance, y, height);
  }
  if (clock.blend > 0) {
    ctx.globalAlpha = clock.blend;
    drawTiled(art[name + "-" + PHASES[clock.phase].id], distance, y, height);
    ctx.globalAlpha = 1;
  }
}

function drawBackground(run, character) {
  const clock = phaseAt(run.elapsed, run.startPhase);
  const venue = getVenueById(run.venue);
  drawSingleVenue(venue, clock, run.distance, run.elapsed, {
    character: character || CHARACTERS[2],
    score: run.score,
    combo: run.combo,
    skillActive: run.skillTime > 0 || run.projectile !== null,
    skillName: character ? character.skill : "",
    isMenu: false,
  });
}

function drawMenuStage(backdrop, character, bestScore = 0) {
  const t = Math.min(1, Math.max(0, backdrop.fade));
  const clock = {
    phase: backdrop.phase,
    previous: backdrop.prevPhase,
    blend: t * t * (3 - 2 * t),
  };
  const vf = Math.min(1, Math.max(0, backdrop.venueFade ?? 1));
  const activeVenueId = vf < 0.42 ? (backdrop.prevVenue || backdrop.venue) : backdrop.venue;
  const venue = getVenueById(activeVenueId);
  drawSingleVenue(venue, clock, backdrop.distance, backdrop.elapsed, {
    character: character || CHARACTERS[2],
    bestScore,
    isMenu: true,
  });

  if (vf < 1) {
    const dim = vf < 0.42 ? (vf / 0.42) : (1 - (vf - 0.42) / 0.58);
    ctx.fillStyle = "rgba(7, 13, 25, " + (dim * 0.78).toFixed(3) + ")";
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  }

  // Vignette halus di sisi kiri-kanan dan bawah agar panel lobby selalu terbaca tajam.
  const sides = ctx.createLinearGradient(0, 0, CONFIG.width, 0);
  sides.addColorStop(0, "rgba(7, 13, 25, 0.78)");
  sides.addColorStop(0.28, "rgba(7, 13, 25, 0.28)");
  sides.addColorStop(0.52, "rgba(7, 13, 25, 0.08)");
  sides.addColorStop(0.76, "rgba(7, 13, 25, 0.36)");
  sides.addColorStop(1, "rgba(7, 13, 25, 0.82)");
  ctx.fillStyle = sides;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  const floorShade = ctx.createLinearGradient(0, CONFIG.height * 0.58, 0, CONFIG.height);
  floorShade.addColorStop(0, "rgba(7, 13, 25, 0)");
  floorShade.addColorStop(1, "rgba(7, 13, 25, 0.84)");
  ctx.fillStyle = floorShade;
  ctx.fillRect(0, CONFIG.height * 0.58, CONFIG.width, CONFIG.height * 0.42);
}

function shadow(x, y, width, height, opacity = 0.3) {
  ctx.fillStyle = "rgba(20, 19, 29, " + opacity + ")";
  ctx.beginPath();
  ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawObstacle(obstacle, elapsed = 0) {
  if (obstacle.id === "bouncing") {
    const cx = obstacle.x + obstacle.width / 2;
    const cy = obstacle.y + obstacle.height / 2;
    const radius = obstacle.width / 2 - 2;
    const elevation = Math.max(0, CONFIG.floor - (obstacle.y + obstacle.height));
    const shadowScale = 1 - Math.min(0.6, elevation / 240);
    shadow(cx, CONFIG.floor + 4, 24 * shadowScale, 5 * shadowScale, 0.34 * shadowScale);

    ctx.save();
    // Jejak kecepatan di belakang bola memantul.
    const trail = ctx.createLinearGradient(cx + radius, cy, cx + radius + 54, cy);
    trail.addColorStop(0, "#ff6852aa");
    trail.addColorStop(1, "#ff685200");
    ctx.strokeStyle = trail;
    ctx.lineWidth = 4;
    for (const dy of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(cx + radius * 0.7, cy + dy);
      ctx.lineTo(cx + radius + 48 - Math.abs(dy) * 1.4, cy + dy);
      ctx.stroke();
    }

    ctx.translate(cx, cy);
    ctx.rotate(-elapsed * 11 + (obstacle.bouncePhase ?? 0));
    ctx.shadowColor = "#ff5a45";
    ctx.shadowBlur = 14;

    const grad = ctx.createRadialGradient(-5, -6, 3, 0, 0, radius);
    grad.addColorStop(0, "#fff2cf");
    grad.addColorStop(0.55, "#ff7d47");
    grad.addColorStop(1, "#9a1d2a");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#3a0e19";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pola panel pentagon bola sepak agar mudah dikenali sebagai bola bahaya.
    ctx.fillStyle = "#3b101c";
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
      const px = Math.cos(angle) * radius * 0.44;
      const py = Math.sin(angle) * radius * 0.44;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#ffe5a5cc";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 2 / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * radius * 0.44, Math.sin(angle) * radius * 0.44);
      ctx.lineTo(Math.cos(angle) * radius * 0.96, Math.sin(angle) * radius * 0.96);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const opponent = OPPONENTS[obstacle.id];
  if (opponent) {
    const pose = opponent.poses[obstacle.pose];
    const index = Math.floor(obstacle.poseTime * pose.fps);
    const frame = pose.frames[pose.loop ? index % pose.frames.length : Math.min(index, pose.frames.length - 1)];
    const { width, height, columns, anchorY } = OPPONENT_SPRITE;
    shadow(obstacle.x + width / 2, CONFIG.floor + 3, obstacle.pose === "slide" ? 52 : 34, 5);
    ctx.drawImage(
      art[obstacle.id], (frame % columns) * width, Math.floor(frame / columns) * height, width, height,
      obstacle.x, CONFIG.floor - anchorY, width, height,
    );
    return;
  }
  const { x, y, width, height, clearance, id } = obstacle;
  if (clearance) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#896938";
    ctx.beginPath();
    ctx.moveTo(x + 17, y - 42);
    ctx.lineTo(x + 17, y + 8);
    ctx.moveTo(x + width - 17, y - 42);
    ctx.lineTo(x + width - 17, y + 8);
    ctx.stroke();
    ctx.strokeStyle = "#eac573";
    ctx.lineWidth = 1;
    ctx.stroke();
    shadow(x + width / 2, CONFIG.floor + 5, width * 0.39, 6, 0.18);
  } else {
    shadow(x + width / 2, CONFIG.floor + 3, width * 0.51, 5);
  }
  ctx.drawImage(art[id], x, y, width, height);
}

function footballY(football, elapsed) {
  return football.y + Math.sin(elapsed * 6 + football.bob) * 3.6;
}

function powerupY(item, elapsed) {
  return item.y + Math.sin(elapsed * 5 + item.bob) * 5;
}

function drawPowerup(item, elapsed) {
  const spec = POWERUPS[item.id];
  const y = powerupY(item, elapsed);
  const r = spec.size / 2;
  const pulse = 1 + Math.sin(elapsed * 7 + item.bob) * 0.08;

  ctx.save();
  ctx.translate(item.x, y);
  ctx.scale(pulse, pulse);

  const halo = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.7);
  halo.addColorStop(0, item.id === "magnet" ? "#68d8ff66" : "#ff6b7c66");
  halo.addColorStop(1, "#00000000");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#101e36e6";
  ctx.strokeStyle = spec.color;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (item.id === "magnet") {
    ctx.strokeStyle = "#7be2ff";
    ctx.lineWidth = 4.2;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.arc(0, -1, 8.5, Math.PI, 0, false);
    ctx.lineTo(8.5, 8);
    ctx.moveTo(-8.5, -1);
    ctx.lineTo(-8.5, 8);
    ctx.stroke();
    ctx.fillStyle = "#ffe59e";
    ctx.fillRect(-10.8, 5.5, 4.6, 3.6);
    ctx.fillRect(6.2, 5.5, 4.6, 3.6);
  } else {
    ctx.fillStyle = "#ff5f73";
    ctx.strokeStyle = "#ffe0e4";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-13, 1, -11, -10, 0, -4);
    ctx.bezierCurveTo(11, -10, 13, 1, 0, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  drawSpark(r * 0.72, -r * 0.72, 4 + Math.sin(elapsed * 8) * 1.4, "#fff6cb");
  ctx.restore();
}

function drawFootball(football, elapsed) {
  const { size } = FOOTBALLS[football.id];
  const y = footballY(football, elapsed);
  const gold = football.id === "golden";
  ctx.save();
  ctx.shadowBlur = gold ? 21 : 8;
  ctx.shadowColor = gold ? "#ffcf49" : "#fff3bb93";
  ctx.drawImage(art[football.id], football.x - size / 2, y - size / 2, size, size);
  ctx.restore();
  if (gold) {
    drawSpark(football.x + size * 0.35, y - size * 0.36, 4 + Math.sin(elapsed * 6) * 2, "#fff4ba");
  }
}

function drawSpark(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.lineTo(x + radius * 0.22, y - radius * 0.21);
  ctx.lineTo(x + radius, y);
  ctx.lineTo(x + radius * 0.22, y + radius * 0.21);
  ctx.lineTo(x, y + radius);
  ctx.lineTo(x - radius * 0.22, y + radius * 0.21);
  ctx.lineTo(x - radius, y);
  ctx.lineTo(x - radius * 0.22, y - radius * 0.21);
  ctx.fill();
}

function drawNote(x, y, size, color) {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size / 5);
  ctx.beginPath();
  ctx.ellipse(x - size / 3, y + size / 2, size / 2, size / 3, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + size / 8, y + size / 2);
  ctx.lineTo(x + size / 8, y - size);
  ctx.quadraticCurveTo(x + size, y - size, x + size * 0.75, y - size * 0.25);
  ctx.stroke();
}

function drawParticles(particles) {
  for (const particle of particles) {
    ctx.globalAlpha = Math.min(1, particle.life / particle.total);
    if (particle.kind === "star") {
      drawSpark(particle.x, particle.y, particle.size, particle.color);
    } else if (particle.kind === "note") {
      drawNote(particle.x, particle.y, particle.size, particle.color);
    } else {
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawDribbleAura(run, character) {
  const { x, y, sliding } = run.player;
  const center = sliding ? 28 : 53;
  const fade = Math.min(1, run.skillTime / 0.28);
  const age = character.duration - run.skillTime;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade;

  const aura = ctx.createRadialGradient(0, -center, 15, 0, -center, 63);
  aura.addColorStop(0, "#70bcff00");
  aura.addColorStop(0.72, "#439ff229");
  aura.addColorStop(1, "#439ff200");
  ctx.fillStyle = aura;
  ctx.fillRect(-63, -center - 63, 126, 126);

  // Jejak mengikuti sisi belakang jubah dan sepatu, jauh dari jalur rintangan.
  const breeze = reducedMotion.matches ? 0 : Math.sin(run.elapsed * 14) * 5;
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#8bd9ffb8";
  ctx.beginPath();
  ctx.moveTo(-98, -center + 1 + breeze);
  ctx.quadraticCurveTo(-57, -center + 21, -17, -center - 11);
  ctx.stroke();
  ctx.strokeStyle = "#f6cc70c8";
  ctx.beginPath();
  ctx.moveTo(-74, -10 + breeze);
  ctx.quadraticCurveTo(-19, 1, 16, -13);
  ctx.stroke();
  drawSpark(-35 + breeze, -center - 13, 3.4, "#ffd785");
  drawSpark(22, -8, 2.3, "#fff0b6");

  if (age < DRIBBLE_INTRO) {
    const progress = age / DRIBBLE_INTRO;
    const ring = 36 + progress * 28;
    ctx.globalAlpha = (1 - progress) * 0.85;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#ffe094";
    ctx.beginPath();
    ctx.ellipse(0, -center, ring, ring * (sliding ? 0.61 : 1.04), -0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = "#9adbff";
    ctx.beginPath();
    ctx.ellipse(0, -center, ring + 6, ring * (sliding ? 0.67 : 1.16), -0.12, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3 + 0.35;
      drawSpark(Math.cos(angle) * ring, -center + Math.sin(angle) * ring * 0.8, 3 + i % 2, "#fff0b5");
    }
  }
  ctx.restore();
}

function drawDribbleDodge(run, progress, offset) {
  const { x, y, sliding } = run.player;
  const fade = 1 - progress;
  const ballX = 53 + offset;
  const ballY = -15 - Math.sin(progress * Math.PI) * 8;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = fade * 0.88;
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#80d5ff";
  ctx.beginPath();
  ctx.moveTo(-117, -17);
  ctx.bezierCurveTo(-80, -54, -34, 6, ballX + 9, ballY - 7);
  ctx.stroke();
  ctx.lineWidth = 1.7;
  ctx.strokeStyle = "#ffda7b";
  ctx.beginPath();
  ctx.moveTo(-86, -15);
  ctx.bezierCurveTo(-47, 19, 2, -4, ballX + 9, ballY + 7);
  ctx.stroke();
  drawSpark(-67 + progress * 30, -25, 4, "#88d9ff");
  drawSpark(-32 + progress * 24, -8, 3, "#ffe7a2");

  // Siluet dan bola ini mengikuti pemain hanya selama efek dodge.
  const spirit = art["goat-spirit"];
  const height = sliding ? 53 : 73;
  const width = height * spirit.width / spirit.height;
  ctx.globalAlpha = fade * Math.min(0.85, 0.28 + progress * 4);
  ctx.drawImage(spirit, -87 - progress * 18, -height - (sliding ? 41 : 66), width, height);
  ctx.globalAlpha = fade * 0.97;
  ctx.drawImage(art.golden, ballX - 11, ballY - 11, 22, 22);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = "#92dfff";
  ctx.beginPath();
  ctx.arc(ballX, ballY, 11.2, 0, Math.PI * 2);
  ctx.stroke();
  drawSpark(ballX + 8, ballY - 7, 3, "#fff1b7");
  ctx.restore();
}

function drawSkill(run, character) {
  if (run.kickTime > 0) {
    const { x, y } = run.player;
    const progress = 1 - run.kickTime / character.kickDuration;
    ctx.save();
    ctx.globalAlpha = 0.82 * (1 - progress);
    ctx.strokeStyle = "#ffde85";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + 24 + progress * 17, y - 21, 24 + progress * 9, -1.12, 0.74);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#fff8e5";
    ctx.stroke();
    ctx.restore();
  }
  if (run.skillTime <= 0) return;
  if (character.ability === "dribble") {
    drawDribbleAura(run, character);
    return;
  }
  const { x, y } = run.player;
  const alpha = 0.6 + Math.sin(run.elapsed * 11) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = character.color;
  ctx.shadowColor = character.color;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 2.5;

  if (character.ability === "guard") {
    const aura = ctx.createRadialGradient(x, y - 57, 24, x, y - 57, 64);
    aura.addColorStop(0, "#70adff00");
    aura.addColorStop(1, "#a5fbff5e");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(x, y - 56, 47, 63, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (run.guardTime > 0) {
      ctx.globalAlpha = Math.min(1, run.guardTime * 4.5);
      ctx.strokeStyle = "#ffdf88";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(x, y - 56, 51, 65, 0, -0.88, 0.88);
      ctx.stroke();
    }
  } else if (character.ability === "sprint") {
    ctx.beginPath();
    ctx.ellipse(x - 5, y - 8, 42, 8, -0.04, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const fade = (run.elapsed * 180 + i * 47) % 115;
      ctx.globalAlpha = alpha * (1 - fade / 115);
      ctx.beginPath();
      ctx.moveTo(x - 21 - fade, y - 31 - i * 15);
      ctx.quadraticCurveTo(x - 43 - fade, y - 27 - i * 15, x - 67 - fade - i * 8, y - 20 - i * 15);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = "#e889f0";
    for (let i = 0; i < 4; i++) {
      const distance = (run.elapsed * 150 + i * 33) % 105;
      ctx.globalAlpha = 0.64 * (1 - distance / 105);
      ctx.beginPath();
      ctx.moveTo(x - 36 - distance, y - 23 - i * 19);
      ctx.lineTo(x - 76 - distance, y - 18 - i * 19);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = 0.34 + Math.sin(run.elapsed * 9) * 0.1;
    ctx.strokeStyle = "#f48ffb";
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -run.elapsed * 42;
    ctx.beginPath();
    ctx.ellipse(x, y - 48, 66, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = character.color;
    ctx.beginPath();
    ctx.ellipse(x, y - 7, 50, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStrike(ball, character, elapsed) {
  const { x, y } = ball;
  const radius = character.projectileRadius;
  const trail = ctx.createLinearGradient(x - 105, y, x - 9, y);
  trail.addColorStop(0, "#ffd15f00");
  trail.addColorStop(1, "#ffdc83");
  ctx.save();
  ctx.strokeStyle = trail;
  ctx.lineWidth = 3;
  for (const offset of [-8, 0, 8]) {
    ctx.beginPath();
    ctx.moveTo(x - 98 + Math.abs(offset) * 2, y + offset);
    ctx.lineTo(x - 10, y + offset);
    ctx.stroke();
  }

  ctx.translate(x, y);
  ctx.rotate(elapsed * 13);
  ctx.shadowColor = "#ffdf77";
  ctx.shadowBlur = 17;
  ctx.drawImage(art.golden, -radius, -radius, radius * 2, radius * 2);
  ctx.restore();
}

function drawPlayer(run, character) {
  const player = run.player;
  const groundedStride = player.animation === "run" || player.animation === "landing";
  const dodging = run.dodgeTime > 0;
  const dodgeProgress = dodging ? 1 - run.dodgeTime / character.dodgeDuration : 0;
  // Pose skill hanya mengganti langkah di tanah, supaya jump, hurt dan slide tetap terbaca.
  let action = player.animation;
  if (groundedStride && run.kickTime > 0) action = "kick";
  if (groundedStride && dodging) action = "dodge";
  const animation = (character.animations ?? ANIMATIONS)[action];
  let pose;
  if (action === "kick") {
    const progress = 1 - run.kickTime / character.kickDuration;
    pose = Math.min(animation.count - 1, Math.floor(progress * animation.count));
  } else if (action === "dodge") {
    pose = Math.min(animation.count - 1, Math.floor(dodgeProgress * animation.count));
  } else if (action === "run") {
    pose = Math.floor(player.runPhase * animation.count / ANIMATIONS.run.count);
  } else if (action === "slide") {
    const lowPose = Math.floor(animation.count / 2);
    if (player.animationTime < 0.095) {
      pose = Math.floor(player.animationTime / 0.095 * lowPose);
    } else if (!player.slideHeld && !player.slideLocked && player.slideTime < 0.085) {
      pose = animation.count - 1 - Math.floor(player.slideTime / 0.085 * lowPose);
    } else {
      pose = lowPose;
    }
  } else {
    const frame = Math.floor(player.animationTime * animation.fps);
    pose = action === "idle" ? frame % animation.count : Math.min(frame, animation.count - 1);
  }
  const index = animation.first + pose;
  const sourceX = (index % SPRITE.columns) * SPRITE.width;
  const sourceY = Math.floor(index / SPRITE.columns) * SPRITE.height;
  const originX = player.x - SPRITE.anchorX;
  const originY = player.y - SPRITE.anchorY;
  const dodgeOffset = dodging && !reducedMotion.matches ?
    (groundedStride ? 14 : 6) * Math.sin(Math.PI * dodgeProgress) : 0;

  const elevation = CONFIG.floor - player.y;
  const shadowScale = 1 - Math.min(0.62, elevation / 390);
  shadow(player.x, CONFIG.floor + 5, 41 * shadowScale, 6 * shadowScale, 0.31 * shadowScale);
  if (player.invulnerable > 0 && player.hp > 0) {
    ctx.strokeStyle = "#a9dfff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 4, 35, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (player.fastFalling && !reducedMotion.matches) {
    ctx.save();
    ctx.strokeStyle = "#ffe5a890";
    ctx.lineWidth = 2;
    for (const [dx, dy, len] of [[-24, -76, 26], [0, -96, 32], [22, -72, 24]]) {
      ctx.beginPath();
      ctx.moveTo(player.x + dx, player.y + dy);
      ctx.lineTo(player.x + dx, player.y + dy - len);
      ctx.stroke();
    }
    ctx.restore();
  }
  if (run.magnetTime > 0 && player.hp > 0) {
    const fade = Math.min(1, run.magnetTime / 0.6);
    const wave = reducedMotion.matches ? 0.5 : (run.elapsed * 1.8) % 1;
    ctx.save();
    ctx.strokeStyle = "#68d8ff";
    ctx.lineWidth = 2;
    ctx.globalAlpha = fade * (0.55 - wave * 0.45);
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 48, 36 + wave * 34, 48 + wave * 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.35;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.ellipse(player.x, player.y - 48, 46, 58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawSkill(run, character);
  if (dodging) {
    drawDribbleDodge(run, dodgeProgress, dodgeOffset);
    const remaining = 1 - dodgeProgress;
    ctx.save();
    ctx.filter = "grayscale(1) sepia(1) saturate(3.2) hue-rotate(163deg)";
    ctx.globalAlpha = 0.45 * remaining;
    ctx.drawImage(
      art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
      originX - 25 + dodgeOffset, originY, SPRITE.width, SPRITE.height,
    );
    ctx.globalAlpha = 0.25 * remaining;
    ctx.drawImage(
      art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
      originX - 45 + dodgeOffset, originY, SPRITE.width, SPRITE.height,
    );
    ctx.restore();
  }

  ctx.save();
  if (!reducedMotion.matches && player.hurtTime > CONFIG.hurtDuration - 0.07) {
    ctx.filter = "brightness(1.22)";
  }
  ctx.shadowBlur = 5;
  ctx.shadowColor = "#0a122974";
  ctx.drawImage(
    art[character.id], sourceX, sourceY, SPRITE.width, SPRITE.height,
    originX + dodgeOffset, originY, SPRITE.width, SPRITE.height,
  );
  ctx.restore();
}

function drawHitboxes(run) {
  ctx.save();
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 3]);
  for (const obstacle of run.obstacles) {
    const { x, y, width, height } = obstacleBox(obstacle);
    ctx.strokeStyle = obstacle.handled ? "#a5a5bb" : "#ff8794";
    ctx.strokeRect(x, y, width, height);
  }
  const { x, y, width, height } = playerBox();
  ctx.strokeStyle = ctx.fillStyle = "#67ffdd";
  ctx.strokeRect(x, y, width, height);
  ctx.fillRect(run.player.x - 2, run.player.y - 2, 4, 4);
  ctx.restore();
}

function drawToast(run) {
  const toast = run.toast;
  if (!toast || toast.life <= 0) return;
  const age = toast.total - toast.life;
  const enter = Math.min(1, age / 0.18);
  const exit = Math.min(1, toast.life / 0.28);
  const alpha = Math.min(enter, exit);
  const slideY = reducedMotion.matches ? 0 : (1 - enter) * -10;
  const x = CONFIG.width / 2;
  const y = 122 + slideY;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '900 italic 26px "Barlow Condensed", sans-serif';
  const titleWidth = ctx.measureText(toast.title).width;
  ctx.font = '700 13px "DM Sans", sans-serif';
  const subWidth = toast.subtitle ? ctx.measureText(toast.subtitle).width : 0;
  const width = Math.max(210, Math.max(titleWidth, subWidth) + 52);
  const height = toast.subtitle ? 56 : 40;
  const left = x - width / 2;
  const top = y - height / 2;

  ctx.fillStyle = "rgba(14, 24, 44, 0.90)";
  ctx.strokeStyle = toast.color || "#f5c56b";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.roundRect(left, top, width, height, 10);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = toast.color || "#ffe6a5";
  ctx.font = '900 italic 25px "Barlow Condensed", sans-serif';
  ctx.fillText(toast.title, x, toast.subtitle ? y - 9 : y + 1);
  if (toast.subtitle) {
    ctx.fillStyle = "#e2ebf8";
    ctx.font = '600 13px "DM Sans", sans-serif';
    ctx.fillText(toast.subtitle, x, y + 13);
  }
  ctx.restore();
}

function drawScene(run, character) {
  const shaking = run.shakeTime > 0 && !reducedMotion.matches;
  ctx.save();
  if (shaking) {
    const ratio = Math.min(1, run.shakeTime / run.shakeDuration);
    const mag = run.shakeIntensity * ratio;
    const dx = (Math.random() * 2 - 1) * mag;
    const dy = (Math.random() * 2 - 1) * mag;
    // Sedikit perbesar dari tengah agar tepi kanvas tidak terlihat saat layar bergetar.
    ctx.translate(CONFIG.width / 2 + dx, CONFIG.height / 2 + dy);
    ctx.scale(1.018, 1.018);
    ctx.translate(-CONFIG.width / 2, -CONFIG.height / 2);
  }

  drawBackground(run, character);
  for (const obstacle of run.obstacles) {
    if (obstacle.x < CONFIG.width) drawObstacle(obstacle, run.elapsed);
  }
  for (const football of run.footballs) {
    if (football.x < CONFIG.width + 42) drawFootball(football, run.elapsed);
  }
  for (const powerup of run.powerups) {
    if (powerup.x < CONFIG.width + 48) drawPowerup(powerup, run.elapsed);
  }
  if (run.projectile) drawStrike(run.projectile, character, run.elapsed);
  drawParticles(run.particles);
  drawPlayer(run, character);

  ctx.font = '700 26px "Barlow Condensed", sans-serif';
  ctx.textAlign = "center";
  for (const item of run.points) {
    ctx.save();
    ctx.translate(item.x, item.y);
    if (item.pickup && !reducedMotion.matches) {
      const scale = 1 + 0.18 * Math.sin(Math.PI * Math.min(1, (0.7 - item.life) / 0.20));
      ctx.scale(scale, scale);
    }
    ctx.globalAlpha = Math.min(1, item.life * 2.5);
    ctx.strokeStyle = "#202439";
    ctx.lineWidth = 3;
    ctx.strokeText(item.label, 0, 0);
    ctx.fillStyle = item.color;
    ctx.fillText(item.label, 0, 0);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  drawForegroundParallax(run.distance, run.venue);
  if (CONFIG.debugHitboxes) drawHitboxes(run);
  ctx.restore();

  drawToast(run);
}
