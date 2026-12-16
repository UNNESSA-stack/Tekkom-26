import { Game, STEP } from "./game.js";
import { ENDLESS } from "./difficulty.js";
import { FORMS, SWORD_RAIN_SKILL, GOLEM_SKILL, TWIN_WIND_SKILL } from "./level.js";
import { Renderer } from "./render.js";
import { AssetLoader } from "./assets.js";
import { Audio, loadSettings } from "./audio.js";
import { loadBest, updateBest } from "./records.js";
const $ = (s) => document.querySelector(s),
  canvas = $("#game"),
  overlay = $("#overlay"),
  panel = $("#panel");
const game = new Game(),
  renderer = new Renderer(canvas),
  settings = loadSettings(),
  audio = new Audio(settings);
let best = loadBest(), newRecord = false;
const touchHeld = new Map();
const touchControls = $("#touch-controls");
const touchActions = $(".touch-actions");
const touchSkill = touchActions.querySelector('[data-key="KeyZ"]');
const touchAlternate = touchActions.querySelector('[data-key="KeyX"]');
const alternateReady = $("#alternate-ready");
const areaCounter = $(".stage-tag span");
const gameView = $("#game-view");
const fullscreenButton = $("#fullscreen");
const fullscreenLabel = fullscreenButton.querySelector(".fullscreen-label");
let expanded = gameView.classList.contains("is-fullscreen");
function scoreDisplay() {
  $("#current-score").textContent = game.score.toLocaleString("id-ID");
  $("#best-score").textContent = best.toLocaleString("id-ID");
}
let screen = "menu",
  returnTo = "menu",
  accumulator = 0,
  last = 0,
  held = new Set(),
  pressed = new Set(),
  lastAnnounced = "",
  ending = null,
  endingDelay = 0,
  assetsReady = false;
const controls = new Set([
  "Space",
  "ArrowUp",
  "ArrowDown",
  "Digit1",
  "Digit2",
  "Digit3",
  "KeyZ",
  "KeyX",
  "KeyP",
  "Escape",
  "KeyR",
]);
function clearInput() {
  held.clear();
  touchHeld.clear();
  touchControls.querySelectorAll("button").forEach(b => b.classList.remove("held"));
  pressed.clear();
  accumulator = 0;
  last = 0;
}
function saveSettings() {
  try {
    localStorage.setItem("element-run-settings", JSON.stringify(settings));
  } catch {}
  $("#sound").textContent = settings.mute ? "SUARA OFF ♫" : "SUARA ON ♪";
}
function button(id, label, primary = false) {
  return `<button id="${id}" class="${primary ? "primary" : "secondary"}">${label}</button>`;
}
function bind(id, fn) {
  $("#" + id)?.addEventListener("click", fn);
}
function show(next) {
  ending = null;
  screen = next;
  clearInput();
  overlay.hidden = next === "playing";
  touchControls.hidden = next !== "playing";
  overlay.classList.toggle("center", next !== "menu");
  $("#hud").hidden =
    next === "menu" ||
    ((next === "help" || next === "settings") && returnTo === "menu");
  if (next === "playing") {
    game.state = "playing";
    audio.unlock();
    canvas.focus();
    return;
  }
  audio.suspend();
  if (next === "menu") {
    game.reset();
    scoreDisplay();
    panel.innerHTML = `<p class="menu-tag">✦ PETUALANGAN DI TAMAN TOK ABA</p><h2 id="panel-title" class="game-title">BOBOIBOY<span>ELEMENT RUN</span></h2><p class="menu-desc">Berganti elemen, hindari rintangan, dan bertahan sejauh mungkin.</p>${button("start", "Mulai petualangan <span>→</span>", true)}<div class="menu-actions">${button("help", "Cara bermain ↗")}${button("settings", "Pengaturan ⚙")}</div><p class="menu-foot">3 ELEMEN &nbsp; • &nbsp; MODE ENDLESS</p>`;
  } else if (next === "paused") {
    game.state = "paused";
    panel.innerHTML = `<p class="menu-tag">TARIK NAPAS SEJENAK</p><h2 id="panel-title">Petualangan dijeda.</h2><p class="help-note">Taman Tok Aba menunggumu. Siap melanjutkan?</p>${button("resume", "Lanjutkan →", true)}<div class="menu-actions">${button("restart", "Ulangi")}${button("settings", "Pengaturan")}${button("menu", "Menu utama")}</div>`;
  } else if (next === "help") {
    panel.innerHTML = `<p class="menu-tag">PANDUAN PETUALANG</p><h2 id="panel-title">Kenali kekuatanmu.</h2><div class="help-list"><kbd>SPACE / ↑</kbd><span>Lompat melewati duri, musuh, dan celah.</span><kbd>↓ tahan</kbd><span>Merunduk di bawah palang.</span><kbd>1 / 2 / 3</kbd><span>Halilintar / Gempa / Taufan.</span><kbd>Z</kbd><span>Halilintar melempar pedang. Gempa memunculkan tiga Pilar Batu. Taufan mengirim tornado.</span><kbd>X</kbd><span>Halilintar melempar pedang ke langit untuk memanggil Hujan Pedang Petir. Gempa memanggil Golem Tanah. Taufan melempar dua Cakram Udara.</span><kbd>P / ESC</kbd><span>Jeda atau lanjutkan permainan.</span><kbd>R</kbd><span>Mulai ulang dari awal.</span></div><p class="help-note">Setiap skill memakai 50 energi. Saat Gaga Naz mengangkat capitnya, bersiap lompat untuk menghindari hantaman. Jatuh ke celah mengurangi satu hati.</p>${button("back", "Kembali", true)}`;
  } else if (next === "settings") {
    panel.innerHTML = `<p class="menu-tag">SESUAIKAN PETUALANGAN</p><h2 id="panel-title">Pengaturan</h2>${[
      ["master", "Volume utama"],
      ["music", "Musik"],
      ["sfx", "Efek suara"],
    ]
      .map(
        ([k, l]) =>
          `<label class="setting">${l}<input id="${k}" type="range" min="0" max="1" step="0.05" value="${settings[k]}"></label>`,
      )
      .join("")}${[
      ["mute", "Matikan suara"],
      ["shake", "Guncangan layar"],
    ]
      .map(
        ([k, l]) =>
          `<label class="setting">${l}<input id="${k}" type="checkbox" ${settings[k] ? "checked" : ""}></label>`,
      )
      .join("")}${button("back", "Simpan & kembali", true)}`;
    for (const k of Object.keys(settings))
      $("#" + k).addEventListener("input", (e) => {
        settings[k] =
          e.target.type === "checkbox"
            ? e.target.checked
            : Number(e.target.value);
        saveSettings();
      });
  } else {
    const meters = Math.floor(game.x / ENDLESS.pixelsPerMeter).toLocaleString("id-ID");
    panel.innerHTML = `<p class="menu-tag">HATI HABIS</p><h2 id="panel-title">Coba sekali lagi?</h2><p class="help-note">${game.reason}</p><div class="result-score">${game.score.toLocaleString("id-ID")}</div><small>${newRecord ? "REKOR BARU!" : "SKOR AKHIR"} · REKOR ${best.toLocaleString("id-ID")}</small><div class="stats"><div><strong>${meters} m</strong>Jarak</div><div><strong>${game.cans}</strong>Kaleng</div><div><strong>${game.hp} / 3</strong>HP tersisa</div></div><p class="help-note">${game.kills.goblin} Goblin · ${game.kills.beast} Beast dikalahkan · ${game.skillCount} skill digunakan<br>Waktu bermain ${Math.floor(game.time / 60)}:${String(Math.floor(game.time % 60)).padStart(2, "0")}</p><div class="menu-actions">${button("restart", "Main lagi →", true)}${button("menu", "Menu utama")}</div>`;
  }
  bind("start", () => {
    if (assetsReady && expanded) enterFullscreen();
    start();
  });
  bind("restart", start);
  bind("resume", () => show("playing"));
  bind("menu", () => show("menu"));
  bind("help", () => {
    returnTo = screen;
    show("help");
  });
  bind("settings", () => {
    returnTo = screen;
    show("settings");
  });
  bind("back", () => show(returnTo));
  panel.querySelector("button")?.focus();
  $("#status").textContent = $("#panel-title")?.textContent || "";
}
function start() {
  if (!assetsReady) return;
  game.start();
  newRecord = false;
  scoreDisplay();
  renderer.particles = [];
  renderer.stormStrength = 0;
  renderer.animation.reset();
  audio.reset();
  show("playing");
}
function pause() {
  if (screen === "playing") show("paused");
  else if (screen === "paused") show("playing");
}
function updateFullscreen() {
  const active = document.fullscreenElement === gameView || expanded;
  gameView.classList.toggle("is-fullscreen", active);
  document.body.classList.toggle("game-expanded", expanded);
  const label = active ? "Keluar layar penuh" : "Layar penuh";
  fullscreenLabel.textContent = label;
  fullscreenButton.title = label;
  fullscreenButton.setAttribute("aria-label", label);
}
async function enterFullscreen() {
  expanded = true;
  if (document.fullscreenEnabled && gameView.requestFullscreen) {
    try {
      await gameView.requestFullscreen();
      expanded = false;
    } catch {
      // The viewport layout still fills the browser window.
    }
  }
  updateFullscreen();
}
async function toggleFullscreen() {
  if (document.fullscreenElement === gameView) {
    await document.exitFullscreen();
  } else if (expanded) {
    expanded = false;
  } else {
    await enterFullscreen();
  }
  updateFullscreen();
  if (screen === "playing") canvas.focus({ preventScroll: true });
}
fullscreenButton.addEventListener("click", toggleFullscreen);
document.addEventListener("fullscreenchange", updateFullscreen);
window.addEventListener("keydown", (e) => {
  if (e.target.matches("input")) return;
  if (e.code === "Space" && e.target === fullscreenButton) return;
  if (e.code === "Escape" && gameView.classList.contains("is-fullscreen")) {
    if (!e.repeat) {
      e.preventDefault();
      toggleFullscreen();
    }
    return;
  }
  if (controls.has(e.code) && (screen === "playing" || screen === "paused"))
    e.preventDefault();
  if (e.repeat) return;
  if (e.code === "KeyD") {
    renderer.debug = !renderer.debug;
    return;
  }
  if (
    (e.code === "KeyP" || e.code === "Escape") &&
    ["playing", "paused"].includes(screen)
  ) {
    pause();
    return;
  }
  if (
    e.code === "KeyR" &&
    ["playing", "paused", "over"].includes(screen)
  ) {
    start();
    return;
  }
  if (screen === "playing") {
    held.add(e.code);
    pressed.add(e.code);
  }
});
window.addEventListener("keyup", (e) => held.delete(e.code));
for (const btn of touchControls.querySelectorAll("button")) {
  const key = btn.dataset.key;
  btn.addEventListener("pointerdown", e => {
    if (screen !== "playing" || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    touchHeld.set(e.pointerId, key);
    pressed.add(key);
    btn.classList.add("held");
  });
  const release = e => {
    touchHeld.delete(e.pointerId);
    if (![...touchHeld.values()].includes(key)) btn.classList.remove("held");
  };
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    btn.addEventListener(event, release);
  btn.addEventListener("contextmenu", e => e.preventDefault());
  // Keyboard or assistive activation (pointer input was already consumed above).
  btn.addEventListener("click", e => {
    if (e.detail === 0 && screen === "playing") {
      pressed.add(key);
      if (key === "ArrowDown") touchHeld.set("keyboard-slide", key);
    }
  });
}
function loseFocus() {
  if (screen === "playing") show("paused");
  clearInput();
}
window.addEventListener("blur", loseFocus);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) loseFocus();
});
$("#pause").addEventListener("click", pause);
$("#sound").addEventListener("click", () => {
  settings.mute = !settings.mute;
  saveSettings();
  if (screen === "playing") {
    audio.unlock();
    canvas.focus();
  }
});
function hud() {
  const f = FORMS[game.form];
  scoreDisplay();
  for (let i = 1; i <= 3; i++)
    touchControls.querySelector(`[data-key="Digit${i}"]`).setAttribute("aria-pressed", String(game.form === i - 1));
  $("#stage").style.setProperty("--accent", f.color);
  $("#avatar").textContent = "";
  const avatar = renderer.atlases?.[game.form]?.image;
  if (avatar) {
    $("#avatar").style.backgroundImage = `url("${avatar.src}")`;
    $("#avatar").style.backgroundSize = `${avatar.naturalWidth / 128 * 36}px 360px`;
    $("#avatar").style.backgroundRepeat = "no-repeat";
  }
  $("#form-name").textContent = f.name.toUpperCase();
  $("#hearts").textContent = "♥ ".repeat(game.hp) + "♡ ".repeat(3 - game.hp);
  $("#hp-label").textContent = `${game.hp} / 3 HP`;
  $("#energy-label").textContent = game.energy + " / 100";
  $("#energy-bar").style.width = game.energy + "%";
  const gempa = game.form === 1;
  const halilintar = game.form === 0;
  const alternate = halilintar ? SWORD_RAIN_SKILL : gempa ? GOLEM_SKILL : TWIN_WIND_SKILL;
  const primaryLabel = halilintar ? "Lempar Pedang" : f.skill;
  touchAlternate.hidden = false;
  touchActions.classList.add("alternate-actions");
  touchSkill.textContent = primaryLabel;
  touchAlternate.textContent = halilintar ? "Hujan Petir" : gempa ? alternate.skill : "Cakram Udara";
  alternateReady.hidden = false;
  alternateReady.textContent = "X · " + alternate.skill.toUpperCase();
  const cooldown = game.cooldown > 0 ? game.cooldown.toFixed(1) + "s" : "";
  const ready = cooldown ? cooldown : game.energy < 50 ? "50 ENERGI" : "";
  $("#skill-ready").textContent = "Z · " + primaryLabel.toUpperCase() + (ready ? " · " + ready : "");
  $("#distance").innerHTML =
    `${Math.floor(game.x / ENDLESS.pixelsPerMeter).toLocaleString("id-ID")} <small>m</small>`;
  const area = game.areas[game.area];
  $("#area-name").textContent = area.name;
  $("#progress-bar").style.width = (game.areaDistance / ENDLESS.areaLength) * 100 + "%";
  const hint =
    game.noticeTime > 0
      ? game.notice
      : game.areaDistance < 1800
        ? area.hint
        : "";
  $("#toast").textContent = hint;
  if (hint !== lastAnnounced) {
    lastAnnounced = hint;
    $("#status").textContent = hint;
  }
}
function frame(now) {
  if (!last) last = now;
  const delta = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen === "playing") {
    accumulator += delta;
    let ticks = 0;
    while (accumulator >= STEP && ticks++ < 6 && game.state === "playing") {
      const input = {
        down: held.has("ArrowDown") || [...touchHeld.values()].includes("ArrowDown"),
        jump: pressed.has("Space") || pressed.has("ArrowUp"),
        skill: pressed.has("KeyZ"),
        alternate: pressed.has("KeyX"),
      };
      for (let i = 1; i <= 3; i++)
        if (pressed.has("Digit" + i)) input.form = i - 1;
      pressed.clear();
      touchHeld.delete("keyboard-slide");
      game.tick(input);
      accumulator -= STEP;
      for (const event of game.events) audio.event(event);
      game.events = [];
      for (const effect of game.effects) renderer.burst(effect);
      game.effects = [];
      renderer.update(STEP, game);
    }
    if (accumulator >= STEP) accumulator = 0;
    audio.update(game.time, Boolean(game.chase));
    hud();
    if (game.state === "over") {
      newRecord = game.score > best;
      best = updateBest(best, game.score);
      scoreDisplay();
      touchControls.hidden = true;
      ending = game.state;
      endingDelay = 0;
      screen = "ending";
      clearInput();
    }
  }
  if (screen === "ending") {
    endingDelay += delta;
    game.endTime = endingDelay;
    renderer.update(delta, game);
    if (endingDelay >= 0.8) {
      const state = ending;
      show(state);
    }
  }
  if (screen === "menu") renderer.update(delta, game);
  areaCounter.textContent = `0${game.area + 1} / 0${game.areas.length}`;
  renderer.draw(game, settings);
  requestAnimationFrame(frame);
}
async function boot() {
  screen = "loading";
  overlay.hidden = false;
  overlay.classList.add("center");
  panel.innerHTML =
    '<p class="menu-tag">MENYIAPKAN PETUALANGAN</p><h2 id="panel-title">Memuat karakter…</h2><p class="help-note">Halilintar · Gempa · Taufan</p>';
  try {
    renderer.atlases = await new AssetLoader().load();
    assetsReady = true;
    show("menu");
  } catch (error) {
    panel.innerHTML =
      '<h2 id="panel-title">Aset karakter gagal dimuat</h2><p id="asset-error" class="help-note"></p>' +
      button("retry", "Coba lagi", true);
    $("#asset-error").textContent =
      error.message + ". Pastikan folder assets ikut diekstrak.";
    bind("retry", boot);
    $("#retry").focus();
  }
}
saveSettings();
scoreDisplay();
boot();
requestAnimationFrame(frame);
