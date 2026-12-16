(() => {
  "use strict";
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const board = $("#board"), dino = $("#dino"), entities = $("#entities");
  const scoreEl = $("#score"), coinEl = $("#coin"), diamondEl = $("#diamond"), livesEl = $("#lives");
  const powerPill = $("#power-pill"), powerName = $("#power-name"), powerTime = $("#power-time");
  const bossArena = $("#boss-arena"), bossEl = $("#boss"), bossHealthEl = $("#boss-health");
  const bossTitle = $("#boss-title"), bossLevelEl = $("#boss-level"), bossMessage = $("#boss-message");
  const characterScreen = $("#character-screen"), gameOverScreen = $("#game-over"), pauseScreen = $("#pause-screen");
  // Tiap tema: gambar background, warna tanah [garis, atas, bawah, garis-putus], dan rintangan yang muncul.
  const THEMES = [
    { img: "images/bg-city-hd.jpg", ground: ["#c4c9d6", "#8b909c", "#555a68", "#d3d7e2"], obstacles: ["rock", "crystal"] },
    { img: "images/bg-neon.jpg", ground: ["#ff55d6", "#3a1b6b", "#1a0c3c", "#4de2ff"], obstacles: ["crystal", "rock"] },
    { img: "images/bg-hutan.jpg", ground: ["#7fae78", "#3b6b52", "#1f3f37", "#9fd29a"], obstacles: ["stump", "rock"] },
    { img: "images/bg-pantai.jpg", ground: ["#f6dfae", "#e8c88a", "#b98f58", "#fff1cf"], obstacles: ["rock", "stump"] },
    { img: "images/bg-gurun2.jpg", ground: ["#e8c77a", "#d9a24f", "#a8742f", "#f3dba0"], obstacles: ["cactus", "rock"] },
    { img: "images/bg-snow.jpg", ground: ["#ffffff", "#e9f1fb", "#b9cbe3", "#ffffff"], obstacles: ["rock", "crystal"] }
  ];
  const backgrounds = THEMES.map(t => t.img);
  const characterClasses = ["character-0", "character-1", "character-2", "character-3"];
  const HERO_COSTS = [0, 150, 250, 400];
  const SKIN_COSTS = { default: 0, gold: 20, neon: 35, shadow: 50 };
  const HERO_NAMES = ["Kapten Bara", "Nova", "Sentinel", "Phantom"];
  const STORE_KEY = "superhero-run-save-v1";
  const ACHIEVEMENTS = [
    { id:"score10k", title:"Pelari Legendaris", desc:"Mencapai 10.000 poin dalam satu permainan", icon:"🏁" },
    { id:"score10kClean", title:"Tanpa Terluka", desc:"Mencapai 10.000 poin tanpa terkena damage", icon:"🛡️" },
    { id:"diamond100", title:"Kolektor Berlian", desc:"Mengumpulkan total 100 berlian", icon:"💎" },
    { id:"diamond500", title:"Gudang Berlian", desc:"Mengumpulkan total 500 berlian", icon:"💠" },
    { id:"coin5000", title:"Kantong Tebal", desc:"Mengumpulkan total 5.000 koin", icon:"🪙" },
    { id:"coin10000", title:"Raja Koin", desc:"Mengumpulkan total 10.000 koin", icon:"👑" },
    { id:"boss1", title:"Pertemuan Pertama", desc:"Melawan boss pertama", icon:"👾" },
    { id:"boss2", title:"Pemburu Boss", desc:"Melawan boss kedua", icon:"⚔️" },
    { id:"boss10", title:"Penakluk Legenda", desc:"Mengalahkan boss ke-10", icon:"🏆" },
    { id:"allHeroesSkins", title:"Kolektor Lengkap", desc:"Membuka semua karakter dan semua skin", icon:"🌟" },
    { id:"fiveBossClean", title:"Sang Tak Tersentuh", desc:"Mengalahkan 5 boss tanpa terkena damage di antaranya", icon:"💫" }
  ];
  let saveData = loadSave();
  function loadSave() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      return { coins: Math.max(0, Number(saved?.coins) || 0), diamonds: Math.max(0, Number(saved?.diamonds) || 0),
        unlocked: Array.isArray(saved?.unlocked) ? [...new Set([0, ...saved.unlocked.map(Number).filter(n => n >= 0 && n < 4)])] : [0],
        skins: Array.isArray(saved?.skins) ? [...new Set(["default", ...saved.skins])] : ["default"],
        skin: ["default","gold","neon","shadow"].includes(saved?.skin) ? saved.skin : "default",
        achievements: Array.isArray(saved?.achievements) ? saved.achievements : [], totalCoins: Math.max(0, Number(saved?.totalCoins) || 0),
        totalDiamonds: Math.max(0, Number(saved?.totalDiamonds) || 0) };
    } catch (_) { return { coins: 0, diamonds: 0, unlocked: [0], skins: ["default"], skin: "default", achievements: [], totalCoins: 0, totalDiamonds: 0 }; }
  }
  function saveProgress() { try { localStorage.setItem(STORE_KEY, JSON.stringify(saveData)); } catch (_) {} }
  function unlockAchievement(id) {
    if (saveData.achievements.includes(id)) return;
    const item = ACHIEVEMENTS.find(a => a.id === id); if (!item) return;
    saveData.achievements.push(id); saveProgress(); renderAchievements();
    const status = $("#achievement-toast");
    if (status) { status.textContent = `${item.icon} ACHIEVEMENT TERBUKA: ${item.title}`; status.classList.remove("hidden"); clearTimeout(status._timer); status._timer = setTimeout(() => status.classList.add("hidden"), 2800); }
  }
  function renderAchievements() {
    const list = $("#achievement-list"); if (!list) return;
    list.innerHTML = "";
    ACHIEVEMENTS.forEach(a => {
      const unlocked = saveData.achievements.includes(a.id);
      const row = document.createElement("article"); row.className = `achievement-item ${unlocked ? "unlocked" : "locked-achievement"}`;
      row.innerHTML = `<span class="achievement-icon">${a.icon}</span><span class="achievement-copy"><b>${a.title}</b><small>${a.desc}</small></span><strong>${unlocked ? "TERBUKA ✓" : "TERKUNCI"}</strong>`;
      list.appendChild(row);
    });
    const count = saveData.achievements.length; $("#achievement-count").textContent = `${count}/${ACHIEVEMENTS.length}`;
  }
  function checkCollectionAchievements() {
    if (saveData.totalDiamonds >= 100) unlockAchievement("diamond100");
    if (saveData.totalDiamonds >= 500) unlockAchievement("diamond500");
    if (saveData.totalCoins >= 5000) unlockAchievement("coin5000");
    if (saveData.totalCoins >= 10000) unlockAchievement("coin10000");
    if (saveData.unlocked.length === HERO_NAMES.length && saveData.skins.length === Object.keys(SKIN_COSTS).length) unlockAchievement("allHeroesSkins");
  }
  function openResetWarning() {
    $("#reset-confirm-panel").classList.remove("hidden");
  }
  function closeResetWarning() {
    $("#reset-confirm-panel").classList.add("hidden");
  }
  function resetAllProgress() {
    // Reset hanya data game ini; data browser/aplikasi lain tidak disentuh.
    try { localStorage.removeItem(STORE_KEY); } catch (_) {}
    saveData = { coins: 0, diamonds: 0, unlocked: [0], skins: ["default"], skin: "default", achievements: [], totalCoins: 0, totalDiamonds: 0 };
    selectedCharacter = 0;
    saveProgress();
    closeResetWarning();
    $("#shop-panel")?.classList.add("hidden");
    if ($("#shop-status")) $("#shop-status").textContent = "";
    setCharacter(0);
    updateWallet();
    renderAchievements();
    if (typeof coins !== "undefined") coins = 0;
    if (typeof diamonds !== "undefined") diamonds = 0;
    if (coinEl) coinEl.textContent = "0";
    if (diamondEl) diamondEl.textContent = "0";
  }

  function updateWallet() {
    $("#wallet-coins").textContent = saveData.coins;
    $("#wallet-diamonds").textContent = saveData.diamonds;
    $("#saved-coins").textContent = saveData.coins;
    $("#saved-diamonds").textContent = saveData.diamonds;
    $$(".character-card").forEach(card => {
      const i = Number(card.dataset.character), owned = saveData.unlocked.includes(i);
      card.classList.toggle("locked", !owned);
      card.querySelector("small").textContent = owned ? (i === 0 ? "Gratis" : "Sudah dimiliki") : `🪙 ${HERO_COSTS[i]}`;
    });
    $("#skin-select").value = saveData.skin;
    const shopHeroes = $("#shop-heroes");
    if (shopHeroes) {
      shopHeroes.innerHTML = "";
      HERO_NAMES.forEach((name, i) => {
        const button = document.createElement("button");
        button.type = "button"; button.className = "secondary-button";
        button.textContent = saveData.unlocked.includes(i) ? `${name} — DIMILIKI` : `Beli ${name} — ${HERO_COSTS[i]} koin`;
        button.disabled = saveData.unlocked.includes(i);
        button.addEventListener("click", () => buyHero(i));
        shopHeroes.appendChild(button);
      });
    }
  }

  // ===== PENGATURAN GAME (boleh diubah) =====
  const START_LIVES = 3;          // nyawa awal
  const MAX_LIVES = 5;            // nyawa maksimal
  const HEART_EVERY = 800;        // nyawa tambahan muncul setiap kelipatan skor ini
  const POWER_EVERY = [11, 16];   // kotak power muncul tiap 11-16 detik
  const POWER_TIME = { gun: 10, sword: 10, shield: 15, rocket: 999 }; // lama power (detik)
  const POWERS = {
    gun: { icon: "🔫", label: "TEMBAK" },
    sword: { icon: "⚔️", label: "PEDANG" },
    shield: { icon: "🛡️", label: "PELINDUNG" },
    rocket: { icon: "🚀", label: "ROKET" }
  };
  const gravity = 1450, jumpVelocity = 610;

  let selectedCharacter = 0, running = false, paused = false, isDucking = false;
  let jumpCount = 0, y = 0, velocityY = 0, score = 0, coins = 0, diamonds = 0, lives = START_LIVES;
  let lastTime = 0, spawnTimer = 0, coinTimer = 0, diamondTimer = 0, powerTimer = 0;
  let backgroundIndex = 0, backgroundLayer = 0, nextBgScore = 1200, nextHeartScore = HEART_EVERY;
  let rafId = 0, lastScoreTick = 0, speed = 360;
  let power = null, powerLeft = 0, shootTimer = 0, swingTimer = 0, swordAttackTimer = 0, swordAttackActive = false, swordHitBoss = false, invulnLeft = 0;
  let entitiesList = [], bullets = [];
  // Boss pertama muncul pada 1.000 poin; berikutnya pada 3.000, 6.000, 9.000, dan seterusnya.
  let bossActive = false, bossLevel = 0, nextBossScore = 1000;
  let bossHP = 0, bossMaxHP = 0, bossShotTimer = 0, bossPowerTimer = 0;
  let bossShots = [], enemyShots = [];
  let tookDamageThisRun = false, bossTookDamage = false, cleanBossStreak = 0, rocketTimer = 0;

  const coinAudio = safeAudio("audio/coin.wav"), jumpAudio = safeAudio("audio/jump.wav"), loseAudio = safeAudio("audio/lose.wav");
  const shootAudio = safeAudio("audio/shoot.wav"), slashAudio = safeAudio("audio/slash.wav"), hitAudio = safeAudio("audio/hit.wav");
  const boomAudio = safeAudio("audio/boom.wav"), powerAudio = safeAudio("audio/powerup.wav"), heartAudio = safeAudio("audio/heart.wav");
  function safeAudio(src) { const a = new Audio(src); a.preload = "auto"; return a; }
  function play(a) { try { a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch (_) {} }

  // Bagian senjata & pelindung menempel di badan dino
  const part = (cls) => { const e = document.createElement("div"); e.className = cls + " hidden"; dino.appendChild(e); return e; };
  const gunEl = part("weapon-gun"), swordEl = part("weapon-sword"), shieldEl = part("shield-bubble"), rocketEl = part("weapon-rocket");

  function setCharacter(index) {
    selectedCharacter = Math.max(0, Math.min(3, index));
    if (!saveData.unlocked.includes(selectedCharacter)) { buyHero(selectedCharacter); return; }
    $$(".character-card").forEach(c => c.classList.toggle("selected", Number(c.dataset.character) === selectedCharacter));
    dino.className = `${characterClasses[selectedCharacter]} skin-${saveData.skin} running`;
  }
  $$(".character-card").forEach(c => c.addEventListener("click", () => setCharacter(Number(c.dataset.character))));
  function buyHero(index) {
    const cost = HERO_COSTS[index];
    if (saveData.unlocked.includes(index)) { selectedCharacter = index; setCharacter(index); return; }
    if (saveData.coins < cost) { alert(`Koin belum cukup. ${HERO_NAMES[index]} membutuhkan ${cost} koin.`); return; }
    saveData.coins -= cost; saveData.unlocked.push(index); saveData.unlocked.sort(); saveProgress();
    selectedCharacter = index; updateWallet(); setCharacter(index); checkCollectionAchievements();
    $("#shop-status").textContent = `${HERO_NAMES[index]} berhasil dibeli!`;
  }
  $("#buy-skin-button").addEventListener("click", () => {
    const skin = $("#skin-select").value, cost = SKIN_COSTS[skin];
    if (!saveData.skins.includes(skin)) {
      if (saveData.diamonds < cost) { alert(`Berlian belum cukup. Skin ini membutuhkan ${cost} berlian.`); return; }
      saveData.diamonds -= cost; saveData.skins.push(skin);
    }
    saveData.skin = skin; saveProgress(); updateWallet(); checkCollectionAchievements();
    $("#shop-status").textContent = `Skin ${skin} aktif.`;
    dino.className = `${characterClasses[selectedCharacter]} skin-${saveData.skin} ${running ? "running" : ""}`;
  });
  $("#open-shop-button").addEventListener("click", () => $("#shop-panel").classList.remove("hidden"));
  $("#close-shop-button").addEventListener("click", () => $("#shop-panel").classList.add("hidden"));
  function openAchievements() { renderAchievements(); $("#achievement-panel").classList.remove("hidden"); }
  $("#open-achievements-button").addEventListener("click", openAchievements);
  $("#game-achievements-button").addEventListener("click", openAchievements);
  $("#close-achievements-button").addEventListener("click", () => $("#achievement-panel").classList.add("hidden"));

  function setBackground(index) {
    backgroundIndex = index % backgrounds.length;
    const nextLayer = 1 - backgroundLayer;
    const next = $(`.background-${nextLayer === 0 ? "a" : "b"}`), current = $(`.background-${backgroundLayer === 0 ? "a" : "b"}`);
    next.style.backgroundImage = `url("${backgrounds[backgroundIndex]}")`; next.style.opacity = "1"; current.style.opacity = "0";
    backgroundLayer = nextLayer; applyGround(backgroundIndex);
  }
  function applyGround(i) { ["--g-top", "--g-a", "--g-b", "--g-stripe"].forEach((k, n) => board.style.setProperty(k, THEMES[i].ground[n])); }
  $(".background-a").style.backgroundImage = `url("${backgrounds[0]}")`;
  applyGround(0);
  backgrounds.forEach(src => { const img = new Image(); img.src = src; });

  const setScore = (v) => { score = v; scoreEl.textContent = score; };
  const setLives = (v) => { lives = Math.max(0, Math.min(MAX_LIVES, v)); livesEl.textContent = "♥".repeat(lives) + "♡".repeat(MAX_LIVES - lives); };

  function refreshPower() {
    gunEl.classList.toggle("hidden", power !== "gun");
    swordEl.classList.toggle("hidden", power !== "sword");
    shieldEl.classList.toggle("hidden", power !== "shield");
    rocketEl.classList.toggle("hidden", power !== "rocket");
    powerPill.classList.toggle("hidden", !power);
    if (power) { powerName.textContent = `${POWERS[power].icon} ${POWERS[power].label}`; powerTime.textContent = Math.ceil(powerLeft); }
  }
  function givePower() {
    const keys = ["gun", "sword", "shield"];
    if (bossActive) {
      const roll = Math.random();
      power = roll < .03 ? "rocket" : roll < .68 ? "gun" : "sword";
      powerLeft = 999; // senjata bertahan sampai boss dikalahkan
      bossMessage.textContent = power === "rocket" ? "ROKET LANGKA AKTIF! Rudal otomatis memburu boss." : power === "gun" ? "TEMBAKAN AKTIF! Tembakan otomatis mengenai boss." : "PEDANG AKTIF! Serangan otomatis aktif.";
    } else {
      power = keys[Math.floor(Math.random() * keys.length)];
      powerLeft = POWER_TIME[power];
    }
    shootTimer = 0; swingTimer = 0; swordAttackTimer = 0; swordAttackActive = false; swordHitBoss = false; swordEl.classList.remove("attacking"); dino.classList.add("weapon-ready"); refreshPower(); play(powerAudio);
  }

  function startGame() {
    setScore(0); coins = 0; diamonds = 0; tookDamageThisRun = false; cleanBossStreak = 0; rocketTimer = 0; y = 0; velocityY = 0; jumpCount = 0; isDucking = false;
    setLives(START_LIVES); power = null; invulnLeft = 0; refreshPower();
    speed = 360; spawnTimer = .7; coinTimer = .35; diamondTimer = 12 + Math.random() * 6;
    powerTimer = 7 + Math.random() * 3; nextHeartScore = HEART_EVERY; nextBgScore = 1200; lastScoreTick = 0;
    bossActive = false; bossLevel = 0; nextBossScore = 1000; bossHP = 0; bossMaxHP = 0;
    bossShotTimer = 0; bossPowerTimer = 0; bossArena.classList.add("hidden"); board.classList.remove("boss-mode");
    bossShots.forEach(s => s.el.remove()); bossShots = []; enemyShots.forEach(s => s.el.remove()); enemyShots = [];
    entitiesList.forEach(i => i.el.remove()); entitiesList = [];
    bullets.forEach(b => b.el.remove()); bullets = [];
    bossShots.forEach(s => s.el.remove()); bossShots = [];
    coinEl.textContent = "0"; diamondEl.textContent = "0"; updateWallet();
    dino.style.bottom = "55px"; dino.className = `${characterClasses[selectedCharacter]} skin-${saveData.skin} running`;
    characterScreen.classList.add("hidden"); gameOverScreen.classList.add("hidden"); pauseScreen.classList.add("hidden");
    if (backgroundIndex !== 0) setBackground(0);
    running = true; paused = false; lastTime = performance.now(); $("#pause-button").textContent = "Ⅱ";
    cancelAnimationFrame(rafId); rafId = requestAnimationFrame(loop);
  }

  function addEntity(el, data) { entities.appendChild(el); entitiesList.push({ el, ...data }); }
  function safeSpawnX(kind) {
    // Pisahkan jalur pickup dan monster agar koin/berlian/nyawa/power box tidak tertutup rintangan.
    let x = board.clientWidth + (kind === "obstacle" ? 48 : 34);
    if (kind === "obstacle") {
      for (const item of entitiesList) if (["coin", "diamond", "power", "heart"].includes(item.type) && item.x > board.clientWidth - 220 && x < item.x + 175) x = item.x + 175;
    } else {
      for (const item of entitiesList) if ((item.type === "box" || item.type === "bird") && item.x > board.clientWidth - 260 && x < item.x + 190) x = item.x + 190;
    }
    return x;
  }
  function spawnObstacle() {
    // Monster darat, monster terbang, dan penembak memiliki jalur masuk yang bervariasi.
    const ground = ["monster-crystal", "monster-lava", "monster-goblin", "monster-spider"];
    const flying = ["monster-drone", "monster-wisp"];
    const isFlying = Math.random() < Math.min(.46, .24 + score / 28000);
    const kind = isFlying ? flying[Math.floor(Math.random() * flying.length)] : ground[Math.floor(Math.random() * ground.length)];
    const el = document.createElement("div");
    el.className = `obstacle ${kind}`;
    const shooter = Math.random() < .38;
    if (shooter) el.classList.add("monster-shooter");
    el.setAttribute("aria-label", `Monster ${kind.replace("monster-", "")}${shooter ? " penembak" : ""}`);
    const y = isFlying ? 125 + Math.random() * 125 : undefined;
    addEntity(el, { type: isFlying ? "bird" : "box", x: safeSpawnX("obstacle"), y, flying: isFlying, shooter, shotTimer: .9 + Math.random() * 1.2, phase: Math.random() * Math.PI * 2, baseY: y });
  }
  function spawnFloat(type, cls, minY, rangeY, label) {
    const el = document.createElement("div"); el.className = cls; if (label) el.setAttribute("aria-label", label);
    const variedMin = Math.max(125, minY + (Math.random() * 48 - 12));
    const variedRange = Math.max(35, rangeY + (Math.random() * 35 - 12));
    addEntity(el, { type, x: safeSpawnX("pickup"), y: variedMin + Math.random() * variedRange });
  }
  function spawnCoinGroup() {
    // Variasi pola: tangga naik/turun, lengkungan, zig-zag, dan kelompok acak pada ketinggian lompatan.
    const count = 2 + Math.floor(Math.random() * 4);
    const startX = safeSpawnX("pickup");
    const mode = Math.floor(Math.random() * 5);
    const base = 132 + Math.random() * 48;
    for (let n = 0; n < count; n++) {
      const el = document.createElement("div"); el.className = "coin"; el.setAttribute("aria-label", "Koin");
      let cy;
      if (mode === 0) cy = base + n * (18 + Math.random() * 5);
      else if (mode === 1) cy = base + (count - 1 - n) * (17 + Math.random() * 5);
      else if (mode === 2) cy = base + Math.sin((n / Math.max(1, count - 1)) * Math.PI) * (48 + Math.random() * 24);
      else if (mode === 3) cy = base + (n % 2 ? 42 : 0) + Math.random() * 12;
      else cy = 125 + Math.random() * 125;
      cy = Math.max(118, Math.min(265, cy + (Math.random() * 13 - 6)));
      addEntity(el, { type: "coin", x: startX + n * (48 + Math.random() * 12), y: cy, phase: n * .7 });
    }
  }
  const isObstacle = (it) => it.type === "box" || it.type === "bird";
  const rectsOverlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

  function burstAt(r, color) {
    const x = r.left + r.width / 2, bottom = board.clientHeight - r.top - r.height / 2;
    for (let i = 0; i < 8; i++) {
      const p = document.createElement("i"); p.className = "spark";
      p.style.left = `${x}px`; p.style.bottom = `${bottom}px`; p.style.background = color; entities.appendChild(p);
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50;
      p.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${-Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 450, easing: "ease-out" }).onfinish = () => p.remove();
    }
  }
  function removeItem(i) { entitiesList[i].el.remove(); entitiesList.splice(i, 1); }
  function destroyObstacle(i) { burstAt(entitiesList[i].el.getBoundingClientRect(), "#ffd45a"); removeItem(i); setScore(score + 10); play(boomAudio); }

  function fireBullet() {
    const r = dino.getBoundingClientRect(), el = document.createElement("div"); el.className = "bullet";
    const x = r.right - 4; el.style.left = `${x}px`; el.style.bottom = `${board.clientHeight - (r.top + r.height * .5) - 10}px`;
    entities.appendChild(el); bullets.push({ el, x }); play(shootAudio);
  }

  function fireRocket() {
    const r = dino.getBoundingClientRect(), el = document.createElement("div"); el.className = "rocket-projectile";
    const x = r.right - 8; el.style.left = `${x}px`; el.style.top = `${r.top + r.height * .38}px`;
    entities.appendChild(el); bullets.push({ el, x, rocket: true }); play(shootAudio);
  }

  function takeHit(i) {
    tookDamageThisRun = true; if (bossActive) bossTookDamage = true;
    burstAt(entitiesList[i].el.getBoundingClientRect(), "#ff6a4d"); removeItem(i); play(hitAudio);
    if (power === "shield") { power = null; refreshPower(); invulnLeft = .8; dino.classList.add("hurt"); return; } // pelindung pecah, nyawa aman
    setLives(lives - 1); invulnLeft = 1.6; dino.classList.add("hurt");
    if (lives <= 0) endGame();
  }


  function startBoss() {
    bossActive = true; bossTookDamage = false; bossLevel++;
    if (bossLevel === 1) unlockAchievement("boss1"); if (bossLevel === 2) unlockAchievement("boss2");
    bossMaxHP = 8 + bossLevel * 4; bossHP = bossMaxHP;
    bossShotTimer = Math.max(.62, 1.25 - bossLevel * .035); bossPowerTimer = .8;
    bossLevelEl.textContent = `BOSS ${bossLevel}`;
    const bossForms = [
      { name: "GOLEM ES ABADI", cls: "boss-type-0" },
      { name: "NAGA SIBER UNGU", cls: "boss-type-1" },
      { name: "TITAN MAGMA", cls: "boss-type-2" },
      { name: "LEVIATHAN LAUT", cls: "boss-type-3" },
      { name: "KSATRIA KEHAMPAAN", cls: "boss-type-4" }
    ];
    const bossForm = bossForms[(bossLevel - 1) % bossForms.length];
    bossTitle.textContent = bossForm.name;
    bossEl.className = `boss-monster ${bossForm.cls} boss-awake`;
    bossEl.style.setProperty("--boss-phase", String(bossLevel % 5));
    bossHealthEl.style.width = "100%";
    bossMessage.textContent = "Ambil POWER BOX! Senjata akan aktif sampai boss kalah.";
    bossArena.classList.remove("hidden"); board.classList.add("boss-mode");
    // Bersihkan rintangan lama agar arena boss terasa seperti pertarungan tersendiri.
    entitiesList.forEach(item => item.el.remove()); entitiesList = [];
    bullets.forEach(b => b.el.remove()); bullets = [];
    power = null; powerLeft = 0; refreshPower(); dino.classList.remove("weapon-ready");
    spawnFloat("power", "powerbox", 118, 30, "POWER BOX untuk melawan boss");
  }

  function damageBoss(amount) {
    if (!bossActive) return;
    bossHP = Math.max(0, bossHP - amount);
    bossHealthEl.style.width = `${(bossHP / bossMaxHP) * 100}%`;
    bossEl.classList.remove("hit"); void bossEl.offsetWidth; bossEl.classList.add("hit");
    burstAt(bossEl.getBoundingClientRect(), "#ffdf70");
    if (bossHP <= 0) defeatBoss();
  }

  function defeatBoss() {
    if (!bossTookDamage) cleanBossStreak++; else cleanBossStreak = 0;
    if (bossLevel >= 10) unlockAchievement("boss10");
    if (cleanBossStreak >= 5) unlockAchievement("fiveBossClean");
    bossActive = false;
    bossArena.classList.add("hidden"); board.classList.remove("boss-mode");
    bossShots.forEach(s => s.el.remove()); bossShots = []; enemyShots.forEach(s => s.el.remove()); enemyShots = [];
    power = null; powerLeft = 0; refreshPower(); dino.classList.remove("weapon-ready");
    setScore(score + bossLevel * 500);
    nextBossScore += bossLevel === 1 ? 2000 : 3000;
    speed = Math.min(360 + score * .12, 590);
    bossMessage.textContent = "Boss berhasil dikalahkan!";
    // Kembali ke mode berlari normal setelah jeda singkat.
    bossMessage.textContent = `BOSS ${bossLevel} KALAH! Lanjutkan berlari!`;
    spawnTimer = 1.1; coinTimer = 1.4; diamondTimer = 5;
  }

  function fireBossShot() {
    const br = bossEl.getBoundingClientRect(), boardRect = board.getBoundingClientRect();
    const el = document.createElement("div");
    const pattern = bossLevel % 4;
    el.className = `boss-shot boss-shot-${pattern}`;
    const x = br.left - boardRect.left + 12;
    const y0 = br.top - boardRect.top + br.height * (pattern === 1 ? .35 : .58);
    el.style.left = `${x}px`; el.style.top = `${y0}px`;
    entities.appendChild(el);
    const target = dino.getBoundingClientRect();
    const targetY = target.top - boardRect.top + target.height * .55;
    const vy = pattern === 0 ? -35 : pattern === 1 ? 110 : pattern === 2 ? -105 : (targetY-y0)*.55;
    bossShots.push({ el, x, y:y0, vx:-(320 + bossLevel * 24), vy, curve:pattern===3 ? 150 : pattern===2 ? -110 : 0, age:0 });
    bossEl.classList.add("boss-attacking");
    setTimeout(() => bossEl.classList.remove("boss-attacking"), 360);
  }

  function fireMonsterShot(item) {
    const r = item.el.getBoundingClientRect(), br = board.getBoundingClientRect(), target = dino.getBoundingClientRect();
    const el = document.createElement("div"); el.className = "monster-shot";
    const x = r.left - br.left + r.width * .15, y0 = r.top - br.top + r.height * .52;
    el.style.left = `${x}px`; el.style.top = `${y0}px`; entities.appendChild(el);
    const dx = Math.max(1, target.left - r.left), dy = (target.top + target.height*.55) - (r.top + r.height*.52);
    const mag = Math.hypot(dx,dy) || 1, velocity = 300;
    enemyShots.push({el,x,y:y0,vx:velocity*dx/mag,vy:velocity*dy/mag,age:0});
  }

  function endGame() {
    if (!running) return; running = false; paused = false; dino.classList.remove("running", "hurt");
    power = null; refreshPower();
    saveData.coins += coins; saveData.diamonds += diamonds; saveProgress(); updateWallet(); checkCollectionAchievements(); renderAchievements();
    $("#shop-panel").classList.add("hidden");
    $("#final-score").textContent = score; $("#final-coins").textContent = coins; $("#final-diamonds").textContent = diamonds;
    gameOverScreen.classList.remove("hidden"); play(loseAudio); cancelAnimationFrame(rafId);
  }

  function loop(now) {
    if (!running || paused) return;
    const dt = Math.min((now - lastTime) / 1000 || 0, .035); lastTime = now;
    if (y > 0 || velocityY > 0) {
      y += velocityY * dt; velocityY -= gravity * dt;
      if (y <= 0) { y = 0; velocityY = 0; jumpCount = 0; dino.classList.remove("jumping"); if (!isDucking) dino.classList.add("running"); }
    }
    dino.style.bottom = `${55 + y}px`;
    if (!bossActive && now - lastScoreTick > 70) {
      setScore(score + 1); lastScoreTick = now; speed = Math.min(360 + score * .12, 590);
    }
    if (score >= 10000) { unlockAchievement("score10k"); if (!tookDamageThisRun) unlockAchievement("score10kClean"); }
    if (!bossActive && score >= nextBossScore) startBoss();

    if (!bossActive) {
      spawnTimer -= dt;
      if (spawnTimer <= 0) { spawnObstacle(); spawnTimer = Math.max(.72, 1.22 + Math.random() * .48 - score / 11000); }
      coinTimer -= dt;
      if (coinTimer <= 0) { spawnCoinGroup(); coinTimer = .48 + Math.random() * .32; }
      diamondTimer -= dt;
      if (diamondTimer <= 0) { spawnFloat("diamond", "diamond", 145, 95, "Berlian, bonus 50 poin"); diamondTimer = 12 + Math.random() * 7; }
      powerTimer -= dt;
      if (powerTimer <= 0) { spawnFloat("power", "powerbox", 150, 90, "Kotak power"); powerTimer = POWER_EVERY[0] + Math.random() * (POWER_EVERY[1] - POWER_EVERY[0]); }
      if (score >= nextHeartScore) { spawnFloat("heart", "heart-pickup", 150, 90, "Nyawa tambahan"); nextHeartScore += HEART_EVERY; }
    } else {
      bossShotTimer -= dt;
      if (bossShotTimer <= 0) { fireBossShot(); bossShotTimer = Math.max(.65, 1.65 - bossLevel * .12); }
      bossPowerTimer -= dt;
      if (bossPowerTimer <= 0 && !power) {
        spawnFloat("power", "powerbox", 155, 55, "Ambil POWER BOX untuk menyerang");
        bossPowerTimer = 2.7;
      }
    }

    if (invulnLeft > 0) { invulnLeft -= dt; if (invulnLeft <= 0) dino.classList.remove("hurt"); }
    if (power) {
      if (!bossActive) powerLeft -= dt;
      if (!bossActive && powerLeft <= 0) { power = null; dino.classList.remove("weapon-ready"); refreshPower(); }
      else {
        powerTime.textContent = Math.ceil(powerLeft);
        if (power === "gun") { shootTimer -= dt; if (shootTimer <= 0) { fireBullet(); shootTimer = .45; } }
        if (power === "sword") {
          if (swordAttackActive) {
            swordAttackTimer -= dt;
            if (swordAttackTimer <= 0) {
              swordAttackActive = false;
              swordEl.classList.remove("attacking");
            }
          }
          if (swingTimer > 0) swingTimer -= dt;
          // Pedang menyerang otomatis secara berkala selama power masih aktif.
          if (!swordAttackActive && swingTimer <= 0) attackWithSword();
        }
        if (power === "rocket" && bossActive) { rocketTimer -= dt; if (rocketTimer <= 0) { fireRocket(); rocketTimer = 1.35; } }
      }
    }

    const dr = dino.getBoundingClientRect();
    const hitbox = { left: dr.left + 12, right: dr.right - 10, top: dr.top + (isDucking ? 20 : 12), bottom: dr.bottom - 5 };
    // Jangkauan pedang dibuat sedang: dimulai di area depan tubuh,
    // lalu sedikit melewati ujung karakter. Tidak mengenai musuh yang terlalu
    // dekat/di belakang pemain dan tidak menjangkau musuh yang terlalu jauh.
    // Area ini tetap mengikuti gerakan visual pedang ketika tombol A ditekan.
    const swordRect = power === "sword" && swordAttackActive && !swordEl.classList.contains("hidden") ? swordEl.getBoundingClientRect() : null;
    const swordZone = swordRect ? {
      left: Math.max(swordRect.left + swordRect.width * .10, dr.left + dr.width * .70),
      right: Math.min(swordRect.right + dr.width * .48, dr.right + dr.width * .42),
      top: Math.max(swordRect.top + swordRect.height * .12, dr.top + dr.height * .24),
      bottom: Math.min(swordRect.bottom - swordRect.height * .08, dr.bottom - dr.height * .10)
    } : null;
    if (bossActive && swordAttackActive && !swordHitBoss && swordZone && rectsOverlap(swordZone, bossEl.getBoundingClientRect())) {
      damageBoss(1 + Math.floor(bossLevel / 3)); swordHitBoss = true;
    }
    for (let i = entitiesList.length - 1; i >= 0; i--) {
      const item = entitiesList[i]; item.x -= speed * dt; item.el.style.left = `${item.x}px`;
      if (item.y !== undefined) {
        if (item.flying) item.y = item.baseY + Math.sin(now / 260 + item.phase) * 17;
        item.el.style.bottom = `${item.y}px`;
      }
      // Penembak hanya boleh menyerang sebelum melewati pemain.
      // Setelah seluruh badan monster melewati sisi pemain, statusnya dikunci
      // agar monster tersebut tidak dapat menembak lagi selama masih di layar.
      const playerRightEdge = dino.offsetLeft + dino.offsetWidth;
      if (item.shooter && !item.passedPlayer && item.x + item.el.offsetWidth < playerRightEdge) {
        item.passedPlayer = true;
      }
      if (item.shooter && !item.passedPlayer && !bossActive) {
        item.shotTimer -= dt;
        if (item.shotTimer <= 0 && item.x < board.clientWidth - 80 && item.x > playerRightEdge) {
          fireMonsterShot(item);
          item.shotTimer = 1.65 + Math.random() * 1.0;
        }
      }
      if (item.x < -120) { removeItem(i); continue; }
      const r = item.el.getBoundingClientRect();
      if (swordZone && isObstacle(item) && rectsOverlap(swordZone, r)) { destroyObstacle(i); continue; }
      const target = { left: r.left + 7, right: r.right - 7, top: r.top + 5, bottom: r.bottom - 5 };
      if (!rectsOverlap(hitbox, target)) continue;
      switch (item.type) {
        case "coin": coins++; saveData.totalCoins++; coinEl.textContent = coins; play(coinAudio); removeItem(i); checkCollectionAchievements(); break;
        case "diamond": diamonds++; saveData.totalDiamonds++; diamondEl.textContent = diamonds; setScore(score + 50); play(coinAudio); removeItem(i); checkCollectionAchievements(); break;
        case "power": burstAt(r, "#b99aff"); removeItem(i); givePower(); break;
        case "heart":
          burstAt(r, "#ff7a95"); removeItem(i); play(heartAudio);
          if (lives < MAX_LIVES) setLives(lives + 1); else setScore(score + 100); // nyawa penuh = bonus 100 poin
          break;
        default:
          if (item.type === "bird" && isDucking) break; // lolos di bawah burung
          if (invulnLeft > 0) break;
          takeHit(i); if (!running) return;
      }
    }

    for (let b = bullets.length - 1; b >= 0; b--) {
      const bu = bullets[b]; bu.x += (bu.rocket ? 620 : 900) * dt; bu.el.style.left = `${bu.x}px`;
      if (bu.x > board.clientWidth + 50) { bu.el.remove(); bullets.splice(b, 1); continue; }
      const br = bu.el.getBoundingClientRect();
      if (bossActive && rectsOverlap(br, bossEl.getBoundingClientRect())) {
        damageBoss(bu.rocket ? 5 + Math.floor(bossLevel / 2) : 1 + Math.floor(bossLevel / 3));
        if (bu.rocket) burstAt(br, "#ff9b42");
        bu.el.remove(); bullets.splice(b, 1); continue;
      }
      for (let i = entitiesList.length - 1; i >= 0; i--) {
        if (isObstacle(entitiesList[i]) && rectsOverlap(br, entitiesList[i].el.getBoundingClientRect())) {
          destroyObstacle(i); bu.el.remove(); bullets.splice(b, 1); break;
        }
      }
    }


    for (let s = bossShots.length - 1; s >= 0; s--) {
      const shot = bossShots[s]; shot.age += dt; shot.x += shot.vx * dt; shot.y += shot.vy * dt + shot.curve * dt * Math.sin(shot.age * 4);
      shot.el.style.left = `${shot.x}px`; shot.el.style.top = `${shot.y}px`;
      const sr = shot.el.getBoundingClientRect();
      if (shot.x < -60 || shot.y < -60 || shot.y > board.clientHeight + 60) { shot.el.remove(); bossShots.splice(s, 1); continue; }
      if (rectsOverlap(hitbox, sr) && invulnLeft <= 0) {
        tookDamageThisRun = true; bossTookDamage = true;
        shot.el.remove(); bossShots.splice(s, 1);
        setLives(lives - 1); invulnLeft = 1.4; dino.classList.add("hurt"); play(hitAudio);
        if (lives <= 0) { endGame(); return; }
      }
    }
    for (let s = enemyShots.length - 1; s >= 0; s--) {
      const shot = enemyShots[s]; shot.age += dt; shot.x += shot.vx * dt; shot.y += shot.vy * dt;
      shot.el.style.left = `${shot.x}px`; shot.el.style.top = `${shot.y}px`;
      const sr = shot.el.getBoundingClientRect();
      if (shot.x < -30 || shot.x > board.clientWidth + 30 || shot.y < -30 || shot.y > board.clientHeight + 30) { shot.el.remove(); enemyShots.splice(s,1); continue; }
      if (rectsOverlap(hitbox, sr) && invulnLeft <= 0) {
        tookDamageThisRun = true; shot.el.remove(); enemyShots.splice(s,1);
        setLives(lives-1); invulnLeft=1.25; dino.classList.add("hurt"); play(hitAudio);
        if (lives <= 0) { endGame(); return; }
      }
    }
    if (!bossActive && score >= nextBgScore) { setBackground(backgroundIndex + 1); nextBgScore += 1200; }
    rafId = requestAnimationFrame(loop);
  }

  function jump() {
    if (!running || paused || isDucking || jumpCount >= 2) return;
    jumpCount++; velocityY = jumpVelocity * (jumpCount === 2 ? .88 : 1);
    dino.classList.remove("running"); dino.classList.add("jumping"); play(jumpAudio);
  }
  function duck(on) {
    if (!running || paused) return;
    isDucking = on && y === 0; dino.classList.toggle("ducking", isDucking);
    if (isDucking) dino.classList.remove("running"); else if (y === 0) dino.classList.add("running");
  }
  function togglePause() {
    if (!running) return; paused = !paused; pauseScreen.classList.toggle("hidden", !paused);
    $("#pause-button").textContent = paused ? "▶" : "Ⅱ";
    if (!paused) { lastTime = performance.now(); rafId = requestAnimationFrame(loop); }
  }
  function showMenu() {
    running = false; paused = false; cancelAnimationFrame(rafId); power = null; refreshPower(); dino.classList.remove("hurt", "weapon-ready"); bossActive = false; bossArena.classList.add("hidden"); board.classList.remove("boss-mode");
    gameOverScreen.classList.add("hidden"); pauseScreen.classList.add("hidden"); characterScreen.classList.remove("hidden");
  }

  $("#start-button").addEventListener("click", startGame); $("#retry-button").addEventListener("click", startGame);
  $("#menu-button").addEventListener("click", showMenu); $("#pause-menu-button").addEventListener("click", showMenu);
  $("#reset-progress-button").addEventListener("click", openResetWarning);
  $("#reset-progress-gameover-button").addEventListener("click", openResetWarning);
  $("#cancel-reset-button").addEventListener("click", closeResetWarning);
  $("#confirm-reset-button").addEventListener("click", resetAllProgress);
  $("#pause-button").addEventListener("click", togglePause); $("#resume-button").addEventListener("click", togglePause);
  function attackWithSword() {
    if (!running || paused || power !== "sword" || swordAttackActive || swingTimer > 0) return;
    swordAttackActive = true;
    swordAttackTimer = .30;
    swingTimer = .48;
    swordHitBoss = false;
    swordEl.classList.add("attacking");
    play(slashAudio);
  }

  window.addEventListener("keydown", event => {
    if (event.code === "Enter" && !running) { startGame(); return; }
    if (["Space", "ArrowUp", "ArrowDown"].includes(event.code)) event.preventDefault();
    if (["Space", "ArrowUp", "KeyW"].includes(event.code)) { if (!event.repeat) jump(); }
    else if (["ArrowDown", "KeyS"].includes(event.code)) duck(true);
    else if (["Escape", "KeyP"].includes(event.code)) togglePause();
  });
  window.addEventListener("keyup", event => { if (["ArrowDown", "KeyS"].includes(event.code)) duck(false); });
  board.addEventListener("pointerdown", event => { if (event.target.closest("button") || event.target.closest(".panel")) return; jump(); });
  setCharacter(0); setLives(START_LIVES); updateWallet(); renderAchievements();
})();
