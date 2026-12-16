// Manajemen DOM, transisi layar (state view), HUD, dialog bantuan, dan panel Records/Missions.

const STATE = {
  MENU: "MENU",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  GAME_OVER: "GAME_OVER",
};

const element = (id) => document.getElementById(id);
const bestFormat = new Intl.NumberFormat("en-US");
const helpDialog = element("help-dialog");
const recordsDialog = element("records-dialog");
const heartIcons = Array.from(element("hearts").children);
const playButtons = Array.from(document.querySelectorAll('[data-action="play"]'));
const touchButtons = Array.from(document.querySelectorAll("[data-control]"));
const volumeSlider = element("volume-slider");

let activeRecordsTab = "leaderboard";
let leaderboardFilter = "all";

function updateMissionBadge() {
  const completed = MISSIONS.filter((m) => missionProgress[m.id]?.done).length;
  const label = completed + "/" + MISSIONS.length;
  element("mission-badge").textContent = label;
  element("missions-tab-count").textContent = label;
  updateNextMission();
}

function updateNextMission() {
  const chip = element("home-next-mission");
  const pending = MISSIONS.filter((m) => !missionProgress[m.id]?.done);
  chip.classList.toggle("all-done", pending.length === 0);
  if (pending.length === 0) {
    element("next-mission-tag").textContent = "Missions";
    element("next-mission-title").textContent = "All Completed";
    element("next-mission-progress").textContent = MISSIONS.length + " / " + MISSIONS.length;
    return;
  }
  // Pilih misi belum selesai dengan progres persentase tertinggi agar terasa paling dekat dicapai.
  let focus = pending[0];
  let bestRatio = -1;
  for (const mission of pending) {
    const ratio = (missionProgress[mission.id]?.best ?? 0) / mission.target;
    if (ratio > bestRatio) {
      bestRatio = ratio;
      focus = mission;
    }
  }
  const state = missionProgress[focus.id];
  element("next-mission-tag").textContent = "Next Mission";
  element("next-mission-title").textContent = focus.title;
  element("next-mission-progress").textContent = bestFormat.format(state.best) + " / " + bestFormat.format(focus.target);
}

function makeModeButtons() {
  const container = element("mode-buttons");
  for (const mode of GAME_MODES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "mode-pill";
    button.dataset.mode = mode.id;
    button.innerHTML = "<span>" + mode.name + "</span><small>" + mode.short + "</small>";
    container.append(button);
  }
  const filters = element("leaderboard-filters");
  for (const [id, label] of [["all", "All Modes"], ...GAME_MODES.map((m) => [m.id, m.name])]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.lbFilter = id;
    button.textContent = label;
    filters.append(button);
  }
}

function syncMode() {
  for (const pill of document.querySelectorAll("button[data-mode]")) {
    pill.setAttribute("aria-pressed", String(pill.dataset.mode === selectedMode.id));
  }
  element("home-screen").dataset.activeMode = selectedMode.id;
  element("mode-note").textContent = selectedMode.description;
  const playLabels = {
    endless: "Play Endless",
    "time-attack": "Play 60s Sprint",
    "sudden-death": "Play Sudden Death",
  };
  element("home-play-label").textContent = playLabels[selectedMode.id] || "Play Now";
}

function makeVenueButtons() {
  const container = element("venue-buttons");
  for (const venue of VENUES) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "venue-pill";
    button.dataset.venue = venue.id;
    button.style.setProperty("--venue-accent", venue.accent);
    button.title = venue.name + " — " + venue.subtitle;
    button.textContent = venue.short;
    container.append(button);
  }
}

function syncVenue() {
  element("home-screen").dataset.activeVenue = selectedVenue.id;
  element("home-venue-name").textContent = selectedVenue.name;
  element("rail-venue-name").textContent = selectedVenue.name;
  element("game-screen").setAttribute("aria-label", selectedVenue.name);
  for (const pill of document.querySelectorAll("button[data-venue]")) {
    pill.setAttribute("aria-pressed", String(pill.dataset.venue === selectedVenue.id));
  }
}

function syncPhase() {
  const phase = PHASES[selectedPhase] || PHASES[0];
  element("home-screen").dataset.activePhase = phase.id;
  for (const pill of document.querySelectorAll("button[data-phase]")) {
    pill.setAttribute("aria-pressed", String(Number(pill.dataset.phase) === selectedPhase));
  }
}

function renderRecords() {
  const showLeaderboard = activeRecordsTab === "leaderboard";
  element("tab-leaderboard").setAttribute("aria-selected", String(showLeaderboard));
  element("tab-missions").setAttribute("aria-selected", String(!showLeaderboard));
  element("panel-leaderboard").hidden = !showLeaderboard;
  element("panel-missions").hidden = showLeaderboard;

  for (const btn of document.querySelectorAll("[data-lb-filter]")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.lbFilter === leaderboardFilter));
  }

  const list = element("leaderboard-list");
  list.innerHTML = "";
  const entries = (leaderboardFilter === "all"
    ? leaderboard
    : leaderboard.filter((entry) => entry.mode === leaderboardFilter)).slice(0, 10);
  element("leaderboard-empty").hidden = entries.length > 0;
  entries.forEach((entry, index) => {
    const character = CHARACTERS.find((c) => c.id === entry.characterId) || CHARACTERS[0];
    const mode = GAME_MODES.find((m) => m.id === entry.mode) || GAME_MODES[0];
    const li = document.createElement("li");
    li.className = "lb-row";
    li.dataset.rank = String(index + 1);
    li.innerHTML =
      '<span class="lb-rank">#' + (index + 1) + '</span>' +
      '<img src="assets/portraits/' + character.id + '.webp" alt="">' +
      '<div class="lb-meta"><strong>' + character.name + '<span class="lb-mode-tag">' + mode.name + '</span></strong>' +
      '<small>' + bestFormat.format(entry.distance) + ' m · ' + entry.balls + ' balls · ' + entry.maxCombo + '× max combo' +
      (entry.date ? ' · ' + entry.date : '') + '</small></div>' +
      '<span class="lb-score">' + bestFormat.format(entry.score) + '</span>';
    list.append(li);
  });

  const completed = MISSIONS.filter((m) => missionProgress[m.id]?.done).length;
  element("missions-progress-text").textContent = completed + " of " + MISSIONS.length + " missions completed";
  element("missions-progress-bar").max = MISSIONS.length;
  element("missions-progress-bar").value = completed;

  const missionsList = element("missions-list");
  missionsList.innerHTML = "";
  for (const mission of MISSIONS) {
    const state = missionProgress[mission.id];
    const pct = Math.min(100, Math.round(state.best / mission.target * 100));
    const li = document.createElement("li");
    li.className = "mission-item" + (state.done ? " done" : "");
    li.innerHTML =
      '<div><h3>' + mission.title + '</h3><p>' + mission.description + '</p></div>' +
      '<span class="mission-status">' + (state.done ? "COMPLETED" : bestFormat.format(state.best) + " / " + bestFormat.format(mission.target)) + '</span>' +
      '<div class="mission-bar"><i style="width:' + pct + '%"></i></div>';
    missionsList.append(li);
  }
}

function openRecords(tab = activeRecordsTab) {
  if (gameState === STATE.PLAYING) pauseGame();
  activeRecordsTab = tab;
  renderRecords();
  if (!recordsDialog.open) recordsDialog.showModal();
}

function showBestScores() {
  element("home-best").textContent = bestFormat.format(highScore);
  const personal = bestFormat.format(characterBests[selected.id]);
  element("home-character-best").textContent = personal;

  let topId = "";
  let topScore = 0;
  for (const { id } of CHARACTERS) {
    if (characterBests[id] > topScore) {
      topScore = characterBests[id];
      topId = id;
    }
  }
  for (const card of document.querySelectorAll("[data-character]")) {
    card.classList.toggle("top-champion", Boolean(topId) && card.dataset.character === topId);
  }
}

function makeRoster(container) {
  for (const character of CHARACTERS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "roster-card";
    card.dataset.character = character.id;
    card.style.setProperty("--accent", character.accent);
    card.innerHTML =
      '<img src="assets/portraits/' + character.id + '.webp" alt="">' +
      '<span class="top-crown" aria-hidden="true" title="Top scorer"><svg class="icon"><use href="#i-crown"/></svg></span>' +
      '<span class="selected-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>' +
      '<span class="card-caption"><strong class="card-name">' + character.name + '</strong>' +
      '<span class="card-title">' + character.title + '</span></span>';
    container.append(card);
  }
}

// Simpan ilustrasi yang sudah dimuat agar transisi tetap halus saat pilihan berganti cepat.
async function showChampionArt(id, src, currentId) {
  const current = element(currentId);
  const figure = current.parentElement;
  if (current.getAttribute("src") === src) return;
  let image = figure.querySelector('[src="' + src + '"]');
  if (!image) {
    image = new Image();
    image.alt = "";
    image.src = src;
    figure.append(image);
  }
  try {
    await image.decode();
  } catch {
    return;
  }
  if (selected.id === id) {
    element(currentId).removeAttribute("id");
    image.id = currentId;
  }
}

function syncCharacter() {
  for (const card of document.querySelectorAll("[data-character]")) {
    card.setAttribute("aria-pressed", String(card.dataset.character === selected.id));
  }
  const portrait = "assets/portraits/" + selected.id + ".webp";
  const preview = selected.preview || ("assets/champions/" + selected.id + ".webp");
  showChampionArt(selected.id, preview, "home-character");
  showBestScores();
  element("home-screen").style.setProperty("--champion-color", selected.color);
  const watermark = selected.name.split(" ").at(-1).toUpperCase();
  element("hero-watermark").textContent = watermark;
  element("home-character-name").textContent = selected.name;
  element("home-character-title").textContent = selected.title;
  element("home-character-number").textContent = "#" + (selected.number || "10");
  element("home-skill-name").textContent = selected.skill;
  element("home-skill-desc").textContent = selected.description;
  const cost = selected.energyCost ?? CONFIG.maxEnergy;
  const cd = selected.cooldown ?? 0;
  const metaParts = ["COST " + cost, "CD " + cd + "s"];
  if (selected.energyRefund) metaParts.push("+" + selected.energyRefund + "% REFUND");
  element("home-skill-meta").textContent = metaParts.join(" · ");
  element("home-skill").title = selected.description;
  const stats = selected.stats || { pace: 80, defense: 80, scoring: 80 };
  element("stat-pace").style.width = stats.pace + "%";
  element("stat-defense").style.width = stats.defense + "%";
  element("stat-scoring").style.width = stats.scoring + "%";
  element("stat-pace-val").textContent = stats.pace;
  element("stat-defense-val").textContent = stats.defense;
  element("stat-scoring-val").textContent = stats.scoring;
  const skillIcon = "#i-" + selected.icon;
  for (const id of ["home-skill-icon", "active-skill-icon", "touch-skill-icon"]) {
    element(id).setAttribute("href", skillIcon);
  }
  element("skill-indicator").title = selected.description;
  element("hud-portrait").src = portrait;
  const isMessi = selected.id === "messi";
  const name = isMessi ? selected.name + " — " + selected.title : selected.name;
  element("hud-portrait").alt = isMessi ? name : "";
  element("final-portrait").src = portrait;
  element("final-character").textContent = name;
}

function updateSoundUI() {
  const icon = muted ? "#i-muted" : "#i-sound";
  for (const id of ["sound-icon", "hud-sound-icon"]) element(id).setAttribute("href", icon);
  for (const id of ["sound-button", "hud-sound-button"]) {
    element(id).setAttribute("aria-pressed", String(!muted));
    element(id).title = muted ? "Turn sound on" : "Mute sound";
  }
  updatePreviewButton();
  volumeSlider.value = volume;
  volumeSlider.title = "Volume " + volume + "%";
}

function updatePreviewButton() {
  const paused = soundtrack.paused;
  const playing = musicPlaying && !paused;
  const status = muted || volume === 0 ? "Muted" : playing ? "Playing" : "Paused";
  // Selama fade-out, lagu yang terdengar masih milik karakter sebelumnya.
  const audible = playing && CHARACTERS.find(({ id }) => soundtrack.getAttribute("src") === "assets/audio/characters/" + id + ".mp3");
  const artist = audible || selected;
  for (const indicator of document.querySelectorAll(".music-status")) {
    indicator.dataset.status = status;
    indicator.querySelector("[data-track-name]").textContent = artist.name + " — " + artist.title;
    indicator.querySelector(".track-state").textContent = status;
    if (indicator.matches("button")) {
      indicator.setAttribute("aria-label", (paused ? "Play" : "Pause") + " soundtrack · " + artist.name + " · " + status);
    }
  }
  updateTrackProgress();
}

function updateTrackProgress() {
  const fill = element("track-progress-fill");
  if (!fill) return;
  const pct = soundtrack.duration > 0 ? Math.min(100, Math.max(0, soundtrack.currentTime / soundtrack.duration * 100)) : 0;
  fill.style.width = pct.toFixed(1) + "%";
}

function toggleFullscreen() {
  const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  change.catch(() => {
    element("fullscreen-button").title = "Fullscreen unavailable";
  });
}

function setState(next) {
  gameState = next;
  const inArena = next === STATE.PLAYING || next === STATE.PAUSED || next === STATE.GAME_OVER;
  const onHome = next === STATE.MENU;
  element("arena").dataset.view = onHome ? "menu" : "game";
  document.body.classList.toggle("playing", next === STATE.PLAYING);
  canvas.hidden = !(inArena || (onHome && assetsReady));
  element("home-screen").classList.toggle("stage-live", assetsReady);
  element("home-screen").hidden = !onHome;
  element("game-screen").hidden = !inArena;
  element("touch-controls").hidden = !inArena;
  element("keyboard-guide").hidden = !inArena;
  element("pause-panel").hidden = next !== STATE.PAUSED;
  element("over-panel").hidden = next !== STATE.GAME_OVER;
  element("pause-button").disabled = next !== STATE.PLAYING;
  for (const button of touchButtons) button.disabled = next !== STATE.PLAYING || run.intro > 0;
  element("countdown").hidden = next !== STATE.PLAYING || !(run.intro > 0 || run.elapsed < 0.45);
  if (onHome) element("nav-home").setAttribute("aria-current", "page");
  else element("nav-home").removeAttribute("aria-current");
}

function showHelp() {
  if (gameState === STATE.PLAYING) pauseGame();
  if (!helpDialog.open) helpDialog.showModal();
}

function showCountdown(label) {
  const countdown = element("countdown");
  countdown.textContent = label;
  countdown.hidden = false;
  countdown.classList.toggle("go", label === "GO!");
  if (!reducedMotion.matches) {
    countdown.animate([{ opacity: 0.65, scale: "1.12" }, { opacity: 1, scale: "1" }], { duration: 180 });
  }
  sound(label === "GO!" ? "go" : "tick");
}

function updateHud() {
  const score = element("score");
  const scoreText = bestFormat.format(Math.floor(run.score));
  if (score.textContent !== scoreText) score.textContent = scoreText;
  score.classList.toggle("long-score", scoreText.length > 5);
  element("ball-count").textContent = bestFormat.format(run.collected);
  const protectedNow = run.player.invulnerable > 0 && run.player.hp > 0;
  element("hearts").setAttribute("aria-label", run.player.hp + " of " + run.player.maxHp + " hearts" + (protectedNow ? ", briefly protected" : ""));
  element("hud-player").classList.toggle("protected", protectedNow);
  for (let i = 0; i < heartIcons.length; i++) {
    heartIcons[i].toggleAttribute("hidden", i >= run.player.maxHp);
    heartIcons[i].classList.toggle("empty", i >= run.player.hp);
  }

  const active = run.player.hp > 0 && skillIsActive();
  const cost = skillEnergyCost();
  const cooling = run.player.hp > 0 && !active && run.skillCooldown > 0;
  const ready = skillReady();
  const energy = element("energy-bar");
  energy.max = cost;
  energy.value = Math.min(cost, run.energy);
  const state = active ? "active" : cooling ? "cooldown" : ready ? "ready" : "charging";
  energy.parentElement.dataset.state = state;
  element("energy-number").textContent = Math.min(100, Math.floor(run.energy / cost * 100)) + "%";
  touchButtons[2].classList.toggle("skill-ready", ready);

  const clock = phaseAt(run.elapsed, run.startPhase);
  const phase = PHASES[clock.blend >= 0.5 ? clock.phase : clock.previous];
  element("phase-label").textContent = phase.name;
  element("phase-icon").setAttribute("href", "#i-" + phase.icon);

  const indicator = element("skill-indicator");
  let message = selected.skill;
  if (run.intro > 0) message = "Get ready";
  else if (active) {
    if (activeAbility("dribble") && selected.duration - run.skillTime >= DRIBBLE_INTRO) message = "DODGE 1×";
    if (activeAbility("guard")) message = "SMASH ALL";
    if (activeAbility("rhythm")) message = selected.scoreMultiplier + "× FLOW";
  } else if (cooling) message = run.energy >= cost ? "WAIT CD" : "COOLDOWN";
  else if (ready) message = "E — Ready";
  indicator.dataset.state = state;
  element("active-skill-emblem").hidden = run.intro > 0;
  const skillText = element("active-skill-text");
  if (skillText.textContent !== message) skillText.textContent = message;
  const time = element("skill-time");
  const countdown = active && run.skillTime > 0
    ? (Math.ceil(run.skillTime * 10) / 10).toFixed(1) + "s"
    : cooling ? (Math.ceil(run.skillCooldown * 10) / 10).toFixed(1) + "s" : "";
  if (time.textContent !== countdown) time.textContent = countdown;

  const comboEl = element("hud-combo");
  const showCombo = run.combo >= 3 && run.player.hp > 0;
  comboEl.hidden = !showCombo;
  if (showCombo) {
    const mult = comboMultiplier();
    element("combo-count").textContent = run.combo + "× COMBO";
    element("combo-mult").textContent = mult > 1 ? mult + "×" : "";
    comboEl.dataset.tier = mult >= 2 ? "3" : mult >= 1.5 ? "2" : "1";
  }

  const magnetEl = element("hud-magnet");
  const magnetOn = run.magnetTime > 0 && run.player.hp > 0;
  magnetEl.hidden = !magnetOn;
  if (magnetOn) {
    element("magnet-time").textContent = (Math.ceil(run.magnetTime * 10) / 10).toFixed(1) + "s";
  }

  const timerEl = element("hud-timer");
  const hasTimer = run.modeConfig.timeLimit > 0;
  timerEl.hidden = !hasTimer;
  if (hasTimer) {
    timerEl.textContent = (Math.ceil(run.timeLeft * 10) / 10).toFixed(1) + "s";
    timerEl.classList.toggle("urgent", run.timeLeft <= 10 && run.intro === 0);
  }

  const modeEl = element("hud-mode");
  const showModeTag = run.mode === "sudden-death";
  modeEl.hidden = !showModeTag;
  if (showModeTag) modeEl.textContent = "SUDDEN DEATH · 2×";
}
