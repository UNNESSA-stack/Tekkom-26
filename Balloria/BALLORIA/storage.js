// Penyimpanan lokal (localStorage): rekor global, rekor karakter, leaderboard, dan misi.

// File lokal atau mode privat dapat membatasi akses penyimpanan.
function readSaved(key) {
  try {
    const current = localStorage.getItem("balloria:" + key);
    if (current !== null) return current;

    // Salin data lama saat pertama kali dibaca setelah pergantian nama.
    const previous = localStorage.getItem("goalbound:" + key);
    if (previous !== null) writeSaved(key, previous);
    return previous;
  } catch {
    return null;
  }
}

function writeSaved(key, value) {
  try {
    localStorage.setItem("balloria:" + key, value);
  } catch {
    // Game tetap dapat dimainkan ketika penyimpanan browser dibatasi.
  }
}

function validScore(value) {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function readCharacterBests() {
  let saved;
  try {
    saved = JSON.parse(readSaved("character-bests"));
  } catch {
    // Rekor global dan pengaturan lain disimpan terpisah dari objek ini.
  }
  return Object.fromEntries(CHARACTERS.map(({ id }) => [id, validScore(saved?.[id])]));
}

function readLeaderboard() {
  try {
    const parsed = JSON.parse(readSaved("leaderboard"));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((entry) => entry && validScore(entry.score) > 0 && CHARACTERS.some((c) => c.id === entry.characterId))
      .map((entry) => ({
        score: validScore(entry.score),
        characterId: entry.characterId,
        mode: GAME_MODES.some((m) => m.id === entry.mode) ? entry.mode : "endless",
        distance: validScore(entry.distance),
        balls: validScore(entry.balls),
        maxCombo: validScore(entry.maxCombo),
        date: typeof entry.date === "string" ? entry.date : "",
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);
  } catch {
    return [];
  }
}

function readMissions() {
  let saved = {};
  try {
    saved = JSON.parse(readSaved("missions")) || {};
  } catch {
    saved = {};
  }
  return Object.fromEntries(MISSIONS.map(({ id, target }) => {
    const entry = saved?.[id];
    const done = Boolean(entry?.done);
    const best = Math.min(target, validScore(Number(entry?.best)));
    return [id, { done, best: done ? target : best }];
  }));
}

let highScore = validScore(Number(readSaved("high-score")));
const characterBests = readCharacterBests();
let leaderboard = readLeaderboard();
const missionProgress = readMissions();

function saveMissions() {
  writeSaved("missions", JSON.stringify(missionProgress));
  updateMissionBadge();
}

function missionValue(mission) {
  if (!run) return 0;
  switch (mission.id) {
    case "balls-30": return run.collected;
    case "reach-night":
    case "endurance-60": return Math.floor(run.elapsed);
    case "skills-3": return run.skillsUsed;
    case "combo-20": return run.maxCombo;
    case "opponents-5": return run.opponentsDodged;
    case "time-attack-1200": return run.mode === "time-attack" ? Math.floor(run.score) : 0;
    case "sudden-death-1500": return run.mode === "sudden-death" ? Math.floor(run.score) : 0;
    default: return 0;
  }
}

function checkMissions(persistBest = false) {
  if (!run) return;
  let changed = false;
  for (const mission of MISSIONS) {
    const state = missionProgress[mission.id];
    const current = Math.min(mission.target, missionValue(mission));
    if (current > state.best) {
      state.best = current;
      if (persistBest) changed = true;
    }
    if (!state.done && current >= mission.target) {
      state.done = true;
      state.best = mission.target;
      run.completedMissions.push(mission);
      showToast("MISSION COMPLETE!", mission.title, "#7ff7b8", 2.1);
      sound("mission");
      changed = true;
    }
  }
  if (changed) saveMissions();
}

function recordScore() {
  if (!run) return "";
  const points = Math.floor(run.score);
  const saved = readCharacterBests();
  for (const { id } of CHARACTERS) characterBests[id] = Math.max(characterBests[id], saved[id]);
  highScore = Math.max(highScore, validScore(Number(readSaved("high-score"))));
  const globalRecord = points > highScore;
  const characterRecord = points > characterBests[run.characterId];
  if (globalRecord) {
    highScore = points;
    writeSaved("high-score", points);
  }
  if (characterRecord) {
    characterBests[run.characterId] = points;
    writeSaved("character-bests", JSON.stringify(characterBests));
  }
  showBestScores();
  if (globalRecord) return "New high score!";
  return characterRecord ? "New character record!" : "";
}

function recordLeaderboardEntry() {
  if (!run || run.recorded) return;
  const score = Math.floor(run.score);
  if (score <= 0) return;
  run.recorded = true;
  const now = new Date();
  const date = now.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  leaderboard.push({
    score,
    characterId: run.characterId,
    mode: run.mode,
    distance: Math.floor(run.distance / CONFIG.pixelsPerMeter),
    balls: run.collected,
    maxCombo: run.maxCombo,
    date,
  });
  // Simpan hingga 10 skor terbaik untuk tiap mode agar setiap mode tetap punya klasemen lengkap.
  const kept = [];
  for (const mode of GAME_MODES) {
    const modeEntries = leaderboard
      .filter((item) => item.mode === mode.id)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    kept.push(...modeEntries);
  }
  leaderboard = kept.sort((a, b) => b.score - a.score);
  writeSaved("leaderboard", JSON.stringify(leaderboard));
}
