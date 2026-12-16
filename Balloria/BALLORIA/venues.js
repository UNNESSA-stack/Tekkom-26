// Renderer multi-stadion, atmosfer waktu, landmark berkala, papan LED, marka lapangan, dan foreground parallax.
// Memakai variabel shared dari config.js dan scene.js (ctx, art, reducedMotion, drawTiled, drawLayer, wrap).

const LANDMARK_PERIOD = 4400;
const FIREWORK_PALETTES = ["#ffd86b", "#7be2ff", "#ff7d95", "#a8ffcf", "#ffe9ad"];
const SNOW_MOTES = Array.from({ length: 28 }, (_, i) => ({
  x: (i * 193.7) % CONFIG.width,
  y: (i * 89.3) % 520,
  speedX: 28 + (i % 5) * 11,
  speedY: 22 + (i % 4) * 9,
  radius: 1.2 + (i % 3) * 0.7,
  phase: i * 0.9,
}));
const CAMERA_FLASHES = Array.from({ length: 18 }, (_, i) => ({
  x: (42 + i * 71.3) % (CONFIG.width - 80) + 40,
  y: 252 + (i * 37.9) % 178,
  period: 2.3 + (i % 5) * 0.65,
  offset: (i * 1.17) % 3.5,
}));

function getVenueById(id) {
  return VENUES.find((v) => v.id === id) || VENUES[0];
}

function phaseWeights(clock) {
  const weights = [0, 0];
  if (clock.blend < 1) weights[clock.previous] += 1 - clock.blend;
  if (clock.blend > 0) weights[clock.phase] += clock.blend;
  return weights;
}

function drawSkyBlimp(distance, elapsed, clock) {
  const [, nightW] = phaseWeights(clock);
  const period = 2400;
  const x = CONFIG.width + 140 - wrap(distance * 0.065 + 480, period);
  if (x < -160 || x > CONFIG.width + 160) return;
  const y = 66 + (reducedMotion.matches ? 0 : Math.sin(elapsed * 1.1) * 4);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 0.84;
  // Sirip ekor
  ctx.fillStyle = nightW > 0.5 ? "#2e4873" : "#3a6596";
  ctx.beginPath();
  ctx.moveTo(34, -4);
  ctx.lineTo(54, -15);
  ctx.lineTo(48, 0);
  ctx.lineTo(54, 13);
  ctx.lineTo(34, 4);
  ctx.closePath();
  ctx.fill();
  // Badan balon udara
  const hull = ctx.createLinearGradient(0, -16, 0, 14);
  hull.addColorStop(0, nightW > 0.5 ? "#95b8e4" : "#f4f8ff");
  hull.addColorStop(1, nightW > 0.5 ? "#3b5682" : "#9db8d4");
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Garis aksen emas
  ctx.strokeStyle = "#f2c464";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-36, 1);
  ctx.lineTo(36, 1);
  ctx.stroke();
  // Gondola + lampu kecil
  ctx.fillStyle = "#1a2842";
  ctx.fillRect(-10, 12, 20, 6);
  if (nightW > 0.35) {
    ctx.fillStyle = "#ffe596";
    ctx.fillRect(-7, 14, 4, 2);
    ctx.fillRect(-1, 14, 4, 2);
    ctx.fillRect(5, 14, 4, 2);
  }
  ctx.restore();
}

function drawPanoramaUpper(venue, clock, distance, elapsed, context) {
  const [dayW, nightW] = phaseWeights(clock);
  const dayImg = art[venue.art.day];
  const nightImg = art[venue.art.night];
  const paneHeight = fieldTop + 6;
  const scroll = distance * 0.28;

  if (dayImg && dayW > 0.01) {
    ctx.globalAlpha = 1;
    drawTiled(dayImg, scroll, 0, paneHeight);
  }
  if (nightImg && nightW > 0.01) {
    ctx.globalAlpha = nightW;
    drawTiled(nightImg, scroll, 0, paneHeight);
    ctx.globalAlpha = 1;
  }

  // Detail atmosfer hidup khas masing-masing stadion.
  if (venue.id === "metro") {
    drawMetroTrain(elapsed, nightW);
  } else if (venue.id === "nordic") {
    drawNordicAtmosphere(elapsed, dayW, nightW);
  } else if (venue.id === "copa") {
    drawSkyBlimp(distance, elapsed, clock);
    drawCopaAtmosphere(elapsed, nightW, context);
  }
}

// Kereta metro berjendela menyala melintas berkala di atas viaduct Street Metro.
function drawMetroTrain(elapsed, nightMix) {
  if (reducedMotion.matches) return;
  const cycle = 11.5;
  const phase = (elapsed % cycle) / 4.2;
  if (phase > 1) return;
  const trainLen = 360;
  const x = -trainLen + phase * (CONFIG.width + trainLen + 80);
  const y = 243;
  ctx.save();
  for (let car = 0; car < 4; car++) {
    const cx = x + car * 88;
    ctx.fillStyle = nightMix > 0.45 ? "#223452" : "#dce5f2";
    ctx.strokeStyle = nightMix > 0.45 ? "#6785b0" : "#536988";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(cx, y, 82, 16, 4);
    ctx.fill();
    ctx.stroke();
    // Garis aksen metro
    ctx.fillStyle = "#5cc8ff";
    ctx.fillRect(cx + 3, y + 11, 76, 2);
    // Jendela penumpang
    ctx.fillStyle = nightMix > 0.35 ? "#ffe394" : "#3a5578";
    for (let w = 0; w < 5; w++) {
      ctx.fillRect(cx + 8 + w * 14, y + 4, 10, 5);
    }
  }
  // Lampu depan kereta
  if (nightMix > 0.3) {
    const headX = x + 350;
    const beam = ctx.createLinearGradient(headX, y + 8, headX + 74, y + 8);
    beam.addColorStop(0, "rgba(255, 240, 186, 0.55)");
    beam.addColorStop(1, "rgba(255, 240, 186, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(headX, y + 5);
    ctx.lineTo(headX + 74, y - 3);
    ctx.lineTo(headX + 74, y + 19);
    ctx.lineTo(headX, y + 11);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Butiran salju halus & kilau aurora hidup di Nordic Frost.
function drawNordicAtmosphere(elapsed, dayW, nightW) {
  if (reducedMotion.matches) return;
  if (nightW > 0.15) {
    ctx.save();
    ctx.globalAlpha = nightW * (0.14 + Math.sin(elapsed * 1.3) * 0.05);
    const shimmer = ctx.createLinearGradient(0, 20, CONFIG.width, 190);
    shimmer.addColorStop(0, "rgba(96, 255, 214, 0)");
    shimmer.addColorStop(0.35 + Math.sin(elapsed * 0.6) * 0.08, "rgba(104, 255, 216, 0.65)");
    shimmer.addColorStop(0.7, "rgba(116, 216, 255, 0.45)");
    shimmer.addColorStop(1, "rgba(96, 255, 214, 0)");
    ctx.fillStyle = shimmer;
    ctx.fillRect(0, 10, CONFIG.width, 190);
    ctx.restore();
  }
  // Salju ringan di lapisan atas agar tidak mengganggu keterbacaan rintangan.
  ctx.save();
  ctx.fillStyle = nightW > 0.5 ? "#dff7ff" : "#ffffff";
  for (const mote of SNOW_MOTES) {
    const sx = wrap(mote.x - elapsed * mote.speedX + Math.sin(elapsed * 1.4 + mote.phase) * 14, CONFIG.width);
    const sy = wrap(mote.y + elapsed * mote.speedY, 445);
    ctx.globalAlpha = 0.24 + (mote.radius * 0.14);
    ctx.beginPath();
    ctx.arc(sx, sy, mote.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Burung pegunungan kecil saat Day.
  if (dayW > 0.4) {
    ctx.save();
    ctx.globalAlpha = dayW * 0.55;
    ctx.strokeStyle = "#2e4b68";
    ctx.lineWidth = 1.6;
    const baseX = wrap(CONFIG.width + 120 - elapsed * 24, CONFIG.width + 260) - 100;
    for (let i = 0; i < 4; i++) {
      const bx = baseX + i * 24;
      const by = 84 + (i % 2) * 14 + Math.sin(elapsed * 5 + i) * 3;
      const flap = Math.sin(elapsed * 7 + i * 1.3) * 4;
      ctx.beginPath();
      ctx.moveTo(bx - 7, by + flap);
      ctx.quadraticCurveTo(bx - 2, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 4, bx + 7, by + flap);
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Sorot lampu bergerak & kembang api selebrasi di Grand Final.
function drawCopaAtmosphere(elapsed, nightW, context) {
  if (reducedMotion.matches) return;
  const beamAlpha = nightW * 0.34;
  if (beamAlpha > 0.02) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const baseX = 240 + i * 400;
      const sway = Math.sin(elapsed * (0.7 + i * 0.22) + i * 1.7) * 95;
      const grad = ctx.createLinearGradient(baseX, 210, baseX + sway, 0);
      grad.addColorStop(0, "rgba(255, 224, 146, " + (beamAlpha * 0.52).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(255, 224, 146, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(baseX - 18, 210);
      ctx.lineTo(baseX + 18, 210);
      ctx.lineTo(baseX + sway + 64, 0);
      ctx.lineTo(baseX + sway - 64, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Kembang api muncul pada malam hari atau saat combo tinggi / skill aktif.
  const hype = (context?.combo >= 10 || context?.skillActive) ? 1 : 0;
  const fireworkAlpha = Math.max(nightW, hype * 0.82);
  if (fireworkAlpha > 0.25) {
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const period = 3.2 + i * 0.9;
      const t = ((elapsed + i * 1.35) % period) / 1.35;
      if (t >= 1) continue;
      const fx = 180 + ((Math.floor((elapsed + i * 1.35) / period) * 293 + i * 370) % 920);
      const fy = 48 + ((i * 39 + Math.floor(elapsed / period) * 23) % 95);
      const radius = 14 + t * 44;
      const fade = (1 - t) * fireworkAlpha * 0.85;
      const color = FIREWORK_PALETTES[(i + Math.floor(elapsed / period)) % FIREWORK_PALETTES.length];
      ctx.globalAlpha = fade;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8 * (1 - t * 0.5);
      for (let ray = 0; ray < 10; ray++) {
        const ang = ray * Math.PI * 2 / 10 + i * 0.3;
        const inner = radius * 0.35;
        ctx.beginPath();
        ctx.moveTo(fx + Math.cos(ang) * inner, fy + Math.sin(ang) * inner);
        ctx.lineTo(fx + Math.cos(ang) * radius, fy + Math.sin(ang) * radius);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

// Kilatan kamera penonton halus di area tribun.
function drawCameraFlashes(clock, elapsed, context) {
  if (reducedMotion.matches) return;
  const [, nightW] = phaseWeights(clock);
  const boost = (context?.combo >= 15 || context?.skillActive) ? 1.55 : 1;
  const baseVisibility = (0.35 + nightW * 0.65) * boost;
  ctx.save();
  for (const flash of CAMERA_FLASHES) {
    const cycle = (elapsed + flash.offset) % flash.period;
    if (cycle > 0.14) continue;
    const pulse = Math.sin((cycle / 0.14) * Math.PI);
    ctx.globalAlpha = Math.min(0.95, pulse * baseVisibility * 0.72);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(flash.x, flash.y, 1.8 + pulse * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d8eeff";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(flash.x - 5 * pulse, flash.y);
    ctx.lineTo(flash.x + 5 * pulse, flash.y);
    ctx.moveTo(flash.x, flash.y - 5 * pulse);
    ctx.lineTo(flash.x, flash.y + 5 * pulse);
    ctx.stroke();
  }
  ctx.restore();
}

// Landmark berkala non-repetitif: Jumbotron live, Menara Lampu, Tifo Karakter, & Monumen Stadion.
function drawVenueLandmarks(venue, clock, distance, elapsed, context) {
  const scroll = distance * 0.42;
  const [, nightLevel] = phaseWeights(clock);
  const character = context?.character || CHARACTERS[2];

  const slots = [
    { offset: 680, kind: "jumbotron" },
    { offset: 1780, kind: "pylon" },
    { offset: 2880, kind: "tifo" },
    { offset: 3920, kind: "signature" },
  ];

  for (const slot of slots) {
    const x = CONFIG.width + 260 - wrap(scroll + slot.offset, LANDMARK_PERIOD);
    if (x < -280 || x > CONFIG.width + 260) continue;
    if (slot.kind === "jumbotron") drawJumbotronLandmark(x, venue, character, context, nightLevel);
    else if (slot.kind === "pylon") drawFloodlightPylon(x, venue, nightLevel);
    else if (slot.kind === "tifo") drawChampionTifoLandmark(x, character, elapsed);
    else drawVenueSignatureLandmark(x, venue, character, elapsed, nightLevel);
  }
}

function drawJumbotronLandmark(x, venue, character, context, nightLevel) {
  const w = 228;
  const h = 92;
  const left = Math.round(x - w / 2);
  const top = 304;
  ctx.save();
  // Tiang penyangga baja
  ctx.fillStyle = "#18243a";
  ctx.fillRect(left + 26, top + h, 10, fieldTop - (top + h));
  ctx.fillRect(left + w - 36, top + h, 10, fieldTop - (top + h));
  // Frame luar Jumbotron
  ctx.fillStyle = "#0e172a";
  ctx.strokeStyle = nightLevel > 0.35 ? venue.accent : "#5b6e8c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(left, top, w, h, 5);
  ctx.fill();
  ctx.stroke();
  // Layar dalam
  ctx.fillStyle = "#091224";
  ctx.fillRect(left + 6, top + 6, w - 12, h - 12);
  // Strip header warna karakter
  ctx.fillStyle = character.color;
  ctx.fillRect(left + 6, top + 6, w - 12, 3);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#9bb3d4";
  ctx.font = '700 10px "DM Sans", sans-serif';
  const header = context?.isMenu
    ? venue.name.toUpperCase() + " · LIVE"
    : (context?.skillActive ? context.skillName.toUpperCase() + " ACTIVE" : venue.name.toUpperCase());
  ctx.fillText(header, x, top + 20);

  if (context?.isMenu) {
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 italic 26px "Barlow Condensed", sans-serif';
    ctx.fillText("BALLORIA", x, top + 48);
    ctx.fillStyle = venue.accent;
    ctx.font = '700 12px "DM Sans", sans-serif';
    ctx.fillText("HIGH SCORE " + bestFormat.format(context.bestScore || 0), x, top + 72);
  } else {
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 italic 28px "Barlow Condensed", sans-serif';
    ctx.fillText(bestFormat.format(Math.floor(context?.score || 0)), x, top + 48);
    ctx.fillStyle = context?.combo >= 10 ? "#ffd86b" : character.color;
    ctx.font = '700 12px "DM Sans", sans-serif';
    const sub = context?.combo >= 3
      ? context.combo + "× COMBO · " + character.name.toUpperCase()
      : character.name.toUpperCase() + " #" + (character.number || "10");
    ctx.fillText(sub, x, top + 72);
  }
  ctx.restore();
}

function drawFloodlightPylon(x, venue, nightLevel) {
  const cx = Math.round(x);
  ctx.save();
  // Menara rangka baja tinggi
  ctx.strokeStyle = nightLevel > 0.4 ? "#253754" : "#445873";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 10, fieldTop);
  ctx.lineTo(cx - 4, 176);
  ctx.moveTo(cx + 10, fieldTop);
  ctx.lineTo(cx + 4, 176);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  for (let y = 210; y < fieldTop; y += 34) {
    ctx.beginPath();
    ctx.moveTo(cx - 8, y);
    ctx.lineTo(cx + 8, y + 20);
    ctx.moveTo(cx + 8, y);
    ctx.lineTo(cx - 8, y + 20);
    ctx.stroke();
  }
  // Kepala lampu sorot
  ctx.fillStyle = "#16233a";
  ctx.fillRect(cx - 26, 154, 52, 24);
  ctx.fillStyle = nightLevel > 0.25 ? "#fff6d8" : "#cfdceb";
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      ctx.fillRect(cx - 21 + col * 9, 158 + row * 9, 6, 6);
    }
  }
  // Sorot cahaya ke lapangan saat Sunset/Night
  if (nightLevel > 0.12) {
    const beam = ctx.createLinearGradient(cx, 178, cx + 65, fieldTop);
    beam.addColorStop(0, "rgba(255, 244, 210, " + (nightLevel * 0.28).toFixed(3) + ")");
    beam.addColorStop(1, "rgba(255, 244, 210, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 178);
    ctx.lineTo(cx + 22, 178);
    ctx.lineTo(cx + 135, fieldTop);
    ctx.lineTo(cx - 45, fieldTop);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawChampionTifoLandmark(x, character, elapsed) {
  const cx = Math.round(x);
  const w = 132;
  const h = 118;
  const left = cx - w / 2;
  const top = 316;
  const wave = reducedMotion.matches ? 0 : Math.sin(elapsed * 2.4 + x * 0.01) * 3;
  ctx.save();
  // Tiang spanduk
  ctx.fillStyle = "#22324d";
  ctx.fillRect(left - 5, top - 8, 5, fieldTop - top + 8);
  ctx.fillRect(left + w, top - 8, 5, fieldTop - top + 8);
  // Kain Tifo warna karakter
  ctx.fillStyle = character.accent;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left + w, top);
  ctx.lineTo(left + w, top + h - 14);
  ctx.quadraticCurveTo(cx, top + h + 6 + wave, left, top + h - 14);
  ctx.closePath();
  ctx.fill();
  // Garis tepi & strip atas emas
  ctx.strokeStyle = character.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(9, 16, 30, 0.34)";
  ctx.fillRect(left + 1, top + 1, w - 2, 24);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = character.color;
  ctx.font = '700 10px "DM Sans", sans-serif';
  ctx.fillText(character.title.toUpperCase(), cx, top + 13);

  ctx.fillStyle = "#ffffff";
  ctx.font = 'italic 900 46px "Barlow Condensed", sans-serif';
  ctx.fillText("#" + (character.number || "10"), cx, top + 58);

  ctx.fillStyle = "#f2f6ff";
  ctx.font = '700 14px "Barlow Condensed", sans-serif';
  ctx.fillText(character.name.toUpperCase(), cx, top + 92);
  ctx.restore();
}

function drawVenueSignatureLandmark(x, venue, character, elapsed, nightLevel) {
  const cx = Math.round(x);
  ctx.save();
  if (venue.id === "metro") {
    // Billboard Jam Kota & Metro Street Sign
    ctx.fillStyle = "#141f34";
    ctx.fillRect(cx - 6, 322, 12, fieldTop - 322);
    ctx.fillStyle = "#0e192d";
    ctx.strokeStyle = "#70d6ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 76, 300, 152, 54, 4);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#70d6ff";
    ctx.font = '700 10px "DM Sans", sans-serif';
    ctx.fillText("METRO DISTRICT · LINE 01", cx, 316);
    ctx.fillStyle = "#ffffff";
    ctx.font = '900 italic 22px "Barlow Condensed", sans-serif';
    ctx.fillText("CITY LIGHTS CUP", cx, 338);
  } else if (venue.id === "nordic") {
    // Menara Kayu & Gerbang Alpine Nordic
    ctx.fillStyle = "#3e2c22";
    ctx.fillRect(cx - 62, 344, 12, fieldTop - 344);
    ctx.fillRect(cx + 50, 344, 12, fieldTop - 344);
    ctx.fillStyle = "#2b425c";
    ctx.beginPath();
    ctx.moveTo(cx - 82, 350);
    ctx.lineTo(cx, 306);
    ctx.lineTo(cx + 82, 350);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#e6f6ff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 82, 350);
    ctx.lineTo(cx, 306);
    ctx.lineTo(cx + 82, 350);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#9ef4ea";
    ctx.font = '900 italic 18px "Barlow Condensed", sans-serif';
    ctx.fillText("NORDIC ARENA", cx, 340);
  } else {
    // Monumen Trofi Emas Grand Final
    ctx.fillStyle = "#172038";
    ctx.strokeStyle = "#f5c56b";
    ctx.lineWidth = 2;
    ctx.fillRect(cx - 46, 352, 92, fieldTop - 352);
    ctx.strokeRect(cx - 46, 352, 92, fieldTop - 352);
    // Siluet piala emas
    ctx.fillStyle = nightLevel > 0.3 ? "#ffe187" : "#f2be54";
    ctx.beginPath();
    ctx.moveTo(cx - 18, 370);
    ctx.lineTo(cx + 18, 370);
    ctx.lineTo(cx + 11, 404);
    ctx.lineTo(cx - 11, 404);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 5, 404, 10, 14);
    ctx.fillRect(cx - 16, 418, 32, 6);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe6a3";
    ctx.font = '900 italic 13px "Barlow Condensed", sans-serif';
    ctx.fillText("GRAND FINAL", cx, 437);
  }
  ctx.restore();
}

// Papan LED pinggir lapangan tepat di batas tribun dan rumput (menyatukan transisi layer secara alami).
function drawLedBoard(venue, distance, elapsed, context) {
  const y = fieldTop - 13;
  const h = 15;
  const character = context?.character || CHARACTERS[2];
  let accent = venue.accent;
  let message = venue.ledTag + "   •   " + character.name.toUpperCase() + " #" + (character.number || "10") + "   •   BALLORIA";
  if (context?.skillActive) {
    accent = character.color;
    message = "⚡ " + context.skillName.toUpperCase() + " ACTIVE   •   " + character.name.toUpperCase() + "   •   RUN BEYOND GLORY";
  } else if (context?.combo >= 10) {
    accent = "#ffd86b";
    message = context.combo + "× COMBO STREAK   •   " + venue.name.toUpperCase() + "   •   KEEP PUSHING";
  }

  ctx.save();
  ctx.fillStyle = "rgba(8, 14, 26, 0.92)";
  ctx.fillRect(0, y, CONFIG.width, h);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(0, y, CONFIG.width, 1.5);
  ctx.globalAlpha = 0.35;
  ctx.fillRect(0, y + h - 1, CONFIG.width, 1);

  ctx.globalAlpha = 0.94;
  ctx.font = '700 10.5px "DM Sans", sans-serif';
  ctx.fillStyle = accent;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const unitWidth = Math.max(380, ctx.measureText(message).width + 64);
  const ticker = reducedMotion.matches ? 0 : (distance * 0.65 + elapsed * 36);
  const startX = -wrap(ticker, unitWidth);
  for (let tx = startX; tx < CONFIG.width + unitWidth; tx += unitWidth) {
    ctx.fillText(message, tx, y + h / 2 + 0.5);
  }
  ctx.restore();
}

// Marka garis kapur lapangan & penanda jarak meter di rumput.
function drawPitchMarkings(distance) {
  ctx.save();
  // Garis touchline mendatar tipis di tepi atas lapangan
  ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
  ctx.fillRect(0, fieldTop + 14, CONFIG.width, 2);

  // Garis lintang & penanda tiap 50 meter (50 * 32px = 1600px)
  const stepPx = 50 * CONFIG.pixelsPerMeter;
  const firstIndex = Math.floor(distance / stepPx);
  const offset = -wrap(distance, stepPx);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
  ctx.lineWidth = 2.5;
  ctx.font = '800 italic 15px "Barlow Condensed", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (let x = offset, idx = firstIndex; x < CONFIG.width + 120; x += stepPx, idx++) {
    const meters = idx * 50;
    // Garis perspektif miring halus dari tepi atas lapangan ke tepi rumput lari
    ctx.beginPath();
    ctx.moveTo(x + 28, fieldTop + 16);
    ctx.lineTo(x - 14, turfTop + 2);
    ctx.stroke();
    if (meters > 0) {
      ctx.fillText(meters + "M", x + 22, turfTop - 16);
    }
  }
  ctx.restore();
}

// Render lengkap satu stadion (panorama + atmosfer + landmark + LED + lapangan + marka).
function drawSingleVenue(venue, clock, distance, elapsed, context) {
  drawPanoramaUpper(venue, clock, distance, elapsed, context);

  // Kilatan kamera di tribun Grand Final.
  if (venue.id === "copa") {
    drawCameraFlashes(clock, elapsed, context);
  }

  // Kabut atmosfer tipis di horizon agar transisi ke lapangan terasa dalam.
  const [, nightW] = phaseWeights(clock);
  ctx.save();
  const haze = ctx.createLinearGradient(0, fieldTop - 52, 0, fieldTop + 4);
  const hazeColor = nightW > 0.5 ? "16, 28, 52" : "196, 224, 240";
  haze.addColorStop(0, "rgba(" + hazeColor + ", 0)");
  haze.addColorStop(1, "rgba(" + hazeColor + ", 0.24)");
  ctx.fillStyle = haze;
  ctx.fillRect(0, fieldTop - 52, CONFIG.width, 56);
  ctx.restore();

  // Landmark berkala di belakang papan LED.
  drawVenueLandmarks(venue, clock, distance, elapsed, context);

  // Lapangan & rumput lari (memakai aset WebP yang ada + tint harmonis tiap stadion).
  drawLayer("field", clock, distance * 0.60, fieldTop, CONFIG.floor - fieldTop + 10);
  drawLayer("turf", clock, distance, turfTop, CONFIG.height - turfTop);

  // Tint warna lapangan per stadion & fase agar Street Metro / Nordic Frost / Grand Final selaras.
  const weights = phaseWeights(clock);
  for (let p = 0; p < weights.length; p++) {
    const tint = venue.fieldTint?.[p];
    if (tint && weights[p] > 0.01) {
      ctx.save();
      ctx.globalAlpha = weights[p];
      ctx.fillStyle = tint;
      ctx.fillRect(0, fieldTop, CONFIG.width, CONFIG.height - fieldTop);
      ctx.restore();
    }
  }

  drawPitchMarkings(distance);
  drawLedBoard(venue, distance, elapsed, context);
}

// Elemen foreground parallax cepat (1.28x) hanya di tepi paling bawah (y >= 672), 100% di luar jalur gameplay.
function drawForegroundParallax(distance, venueId) {
  if (reducedMotion.matches) return;
  const scroll = distance * 1.28;
  const period = 1180;
  ctx.save();
  const x1 = CONFIG.width + 80 - wrap(scroll + 260, period);
  if (x1 > -60 && x1 < CONFIG.width + 60) {
    // Kamera broadcast pinggir lapangan siluet rendah
    ctx.fillStyle = "rgba(8, 13, 24, 0.72)";
    ctx.fillRect(x1 - 14, 686, 28, 16);
    ctx.fillRect(x1 + 14, 689, 10, 10);
    ctx.beginPath();
    ctx.moveTo(x1 - 4, 702);
    ctx.lineTo(x1 - 16, 720);
    ctx.moveTo(x1 + 4, 702);
    ctx.lineTo(x1 + 16, 720);
    ctx.strokeStyle = "rgba(8, 13, 24, 0.75)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#ff5b6b";
    ctx.fillRect(x1 - 10, 690, 4, 4);
  }
  const x2 = CONFIG.width + 80 - wrap(scroll + 840, period);
  if (x2 > -60 && x2 < CONFIG.width + 60) {
    // Tiang sudut kecil di batas bawah tanah
    ctx.fillStyle = "rgba(10, 16, 29, 0.68)";
    ctx.fillRect(x2 - 2, 676, 4, 44);
    ctx.fillStyle = venueId === "nordic" ? "#86f0e4" : venueId === "metro" ? "#70d6ff" : "#f5c56b";
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(x2 + 2, 678);
    ctx.lineTo(x2 + 24, 685);
    ctx.lineTo(x2 + 2, 692);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
