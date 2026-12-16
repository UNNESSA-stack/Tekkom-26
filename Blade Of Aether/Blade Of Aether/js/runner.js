/**
 * Blade of Aether — Expedition Run (endless runner ala Dino Run)
 * Lari sampai skor target, lalu boss muncul dan dilawan secara turn-based.
 */
class ExpeditionRunner {
  constructor(game) {
    this.game = game;
    this.root = document.getElementById("runner-overlay");
    this.canvas = document.getElementById("runner-canvas");
    this.ctx = this.canvas.getContext("2d");
    this.btnPause = document.getElementById("runner-btn-pause");
    this.btnDuck = document.getElementById("runner-btn-duck");
    this.active = false;
    this.rafId = null;

    this.hero = new Image();
    this.heroBox = null;
    this.hero.onload = () => (this.heroBox = getOpaqueBounds(this.hero));
    this.hero.src = GAME_CONFIG.assets.playerIdle;

    window.addEventListener("keydown", (e) => this.onKey(e, true));
    window.addEventListener("keyup", (e) => this.onKey(e, false));
    window.addEventListener("resize", () => this.active && this.resize());
    window.addEventListener("blur", () => this.pause());
    document.addEventListener("visibilitychange", () => document.hidden && this.pause());

    this.canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.jump();
    });
    this.btnPause.addEventListener("click", () => {
      this.btnPause.blur();
      this.mode === "PAUSED" ? this.resume() : this.pause();
    });
    this.btnDuck.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.setDuck(true);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      this.btnDuck.addEventListener(ev, () => this.setDuck(false))
    );
    document.getElementById("runner-btn-menu").addEventListener("click", () => this.game.openMainMenu());
  }

  start(bossIndex, { onBoss, onDeath }) {
    this.stop();
    const cfg = GAME_CONFIG.runner;
    this.cfg = cfg;
    this.bossIndex = bossIndex;
    this.boss = GAME_CONFIG.enemies[bossIndex];
    this.target = cfg.targetScores[bossIndex];
    this.onBoss = onBoss;
    this.onDeath = onDeath;

    this.mode = "READY"; // READY -> RUN -> WARNING, atau PAUSED
    this.score = 0;
    this.orbCount = 0;
    this.distance = 0;
    this.time = 0;
    this.speed = cfg.startSpeed[bossIndex];
    this.y = 0; // tinggi di atas tanah
    this.vy = 0;
    this.ducking = false;
    this.invincible = 0;
    this.warningTime = 0;
    this.obstacles = [];
    this.orbs = [];
    this.texts = [];
    this.nextSpawn = 500;

    this.active = true;
    this.root.classList.remove("hidden");
    this.btnPause.textContent = "Pause (P)";
    document.activeElement?.blur();
    this.loadBackground();
    this.resize();

    this.last = performance.now();
    const loop = (now) => {
      if (!this.active) return;
      const dt = Math.min(0.033, (now - this.last) / 1000);
      this.last = now;
      if (this.mode === "RUN" || this.mode === "WARNING") this.update(dt);
      if (!this.active) return;
      this.draw();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.active = false;
    cancelAnimationFrame(this.rafId);
    this.root.classList.add("hidden");
  }

  loadBackground() {
    this.bg = null;
    const img = new Image();
    img.onload = () => (this.bg = img);
    img.onerror = () => {
      if (!img.src.endsWith(GAME_CONFIG.assets.background)) img.src = GAME_CONFIG.assets.background;
    };
    img.src = this.boss.bgImage;
  }

  resize() {
    const w = this.root.clientWidth;
    const h = this.root.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.scale = Math.min(h / 600, w / 900);
    this.W = w / this.scale;
    this.H = h / this.scale;
    this.groundY = this.H - 110;
    this.ctx.setTransform(dpr * this.scale, 0, 0, dpr * this.scale, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
  }

  onKey(e, down) {
    if (!this.active) return;
    const k = e.code;
    if (["Space", "ArrowUp", "KeyW"].includes(k)) {
      e.preventDefault();
      if (down && !e.repeat) this.jump();
    } else if (["ArrowDown", "KeyS"].includes(k)) {
      e.preventDefault();
      this.setDuck(down);
    } else if (down && (k === "KeyP" || k === "Escape")) {
      this.mode === "PAUSED" ? this.resume() : this.pause();
    }
  }

  jump() {
    if (this.mode === "PAUSED") return this.resume();
    if (this.mode === "READY") this.mode = "RUN";
    if (this.y === 0) {
      this.vy = 880;
      SFX.playDodge();
    }
  }

  setDuck(on) {
    this.ducking = on;
    if (on && this.y > 0) this.vy = Math.min(this.vy, -600); // turun cepat
  }

  pause() {
    if (!this.active || (this.mode !== "RUN" && this.mode !== "WARNING")) return;
    this.resumeMode = this.mode;
    this.mode = "PAUSED";
    this.ducking = false;
    this.btnPause.textContent = "Lanjut (P)";
  }

  resume() {
    if (this.mode !== "PAUSED") return;
    this.mode = this.resumeMode;
    this.btnPause.textContent = "Pause (P)";
  }

  heroX() {
    return Math.max(90, this.W * 0.16);
  }

  spawn() {
    const x = this.W + 60;
    const flying = Math.random() < this.cfg.flyerChance[this.bossIndex];
    if (flying) {
      // Terbang setinggi kepala: harus menunduk
      this.obstacles.push({ type: "flyer", x, bottom: 74, w: 62, h: 44 });
    } else {
      const h = 42 + Math.random() * 34;
      const w = 34 + Math.random() * 34;
      this.obstacles.push({ type: "spike", x, bottom: 0, w, h });
    }
    // Jarak antar rintangan mengikuti kecepatan, jadi selalu bisa dilewati
    const gap = this.speed * (1.1 + Math.random() * 0.65);

    if (Math.random() < 0.7) {
      const high = Math.random() < 0.5;
      for (let i = 0; i < 3; i++) {
        this.orbs.push({ x: x + gap * 0.42 + i * 40, h: high ? 135 + (i === 1 ? 20 : 0) : 45 });
      }
    }
    this.nextSpawn = gap;
  }

  update(dt) {
    this.time += dt;
    this.speed = Math.min(this.cfg.maxSpeed, this.speed + this.cfg.acceleration * dt);
    const move = this.speed * dt;
    this.distance += move;
    this.invincible = Math.max(0, this.invincible - dt);

    if (this.y > 0 || this.vy > 0) {
      this.vy -= 2400 * dt;
      this.y = Math.max(0, this.y + this.vy * dt);
      if (this.y === 0) this.vy = 0;
    }

    if (this.mode === "RUN") {
      this.score += move / 45;
      this.nextSpawn -= move;
      if (this.nextSpawn <= 0) this.spawn();
      if (this.score >= this.target) {
        this.score = this.target;
        this.mode = "WARNING";
        this.obstacles = [];
        this.orbs = [];
        SFX.playThunder();
      }
    } else {
      this.warningTime += dt;
      if (this.warningTime >= 2) {
        this.stop();
        this.onBoss({ orbs: this.orbCount });
        return;
      }
    }

    const px = this.heroX();
    const height = this.ducking && this.y === 0 ? 60 : 105;
    const hit = { l: px - 24, r: px + 24, b: this.y, t: this.y + height };

    this.obstacles.forEach((o) => {
      o.x -= move;
      const touching =
        o.x - o.w / 2 + 8 < hit.r && o.x + o.w / 2 - 8 > hit.l && o.bottom + 6 < hit.t && o.bottom + o.h - 8 > hit.b;
      if (touching && this.invincible === 0) this.takeHit();
    });
    if (!this.active) return;

    this.orbs = this.orbs.filter((orb) => {
      orb.x -= move;
      if (Math.abs(orb.x - px) < 36 && orb.h > hit.b - 14 && orb.h < hit.t + 14) {
        this.collectOrb();
        return false;
      }
      return orb.x > -40;
    });
    this.obstacles = this.obstacles.filter((o) => o.x > -80);
    this.texts = this.texts.filter((t) => (t.life -= dt) > 0);
  }

  collectOrb() {
    const s = this.game.state;
    this.orbCount++;
    this.score = Math.min(this.target, this.score + this.cfg.orbScore);
    s.playerSl = Math.min(100, s.playerSl + this.cfg.orbGradient);
    if (this.orbCount % this.cfg.orbsPerAp === 0 && s.playerAp < GAME_CONFIG.player.maxAp) {
      s.playerAp++;
      this.addText("+1 AP", "#f3d999");
    }
    SFX.playHover();
  }

  takeHit() {
    const s = this.game.state;
    s.playerHp = Math.max(0, s.playerHp - this.cfg.hitDamage);
    this.invincible = 1.2;
    this.addText(`-${this.cfg.hitDamage} HP`, "#ff6b6b");
    SFX.playHit(true);
    this.game.triggerShake();
    if (s.playerHp <= 0) {
      this.stop();
      this.onDeath({ score: Math.floor(this.score) });
    }
  }

  addText(text, color) {
    this.texts.push({ text, color, life: 0.9 });
  }

  // ------------------------------------------------------------------ gambar
  draw() {
    const { ctx, W, H, groundY } = this;
    const colors = ["#e6c27a", "#66d9e8", "#ff4d6d"];
    const accent = colors[this.bossIndex];

    ctx.fillStyle = "#0d0b12";
    ctx.fillRect(0, 0, W, H);
    if (this.bg) {
      // Parallax: gambar dicerminkan bergantian agar sambungannya mulus
      const bw = (this.bg.width / this.bg.height) * H;
      const offset = (this.distance * 0.18) % (bw * 2);
      for (let i = 0; i * bw - offset < W; i++) {
        const x = i * bw - offset;
        ctx.save();
        if (i % 2) {
          ctx.translate(x + bw, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(this.bg, 0, 0, bw, H);
        } else {
          ctx.drawImage(this.bg, x, 0, bw + 1, H);
        }
        ctx.restore();
      }
    }
    ctx.fillStyle = ["rgba(30,18,6,0.35)", "rgba(4,24,40,0.45)", "rgba(40,4,28,0.58)"][this.bossIndex];
    ctx.fillRect(0, 0, W, H);

    // Tanah
    ctx.fillStyle = "#14111c";
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = accent;
    ctx.fillRect(0, groundY, W, 3);
    ctx.globalAlpha = 0.35;
    for (let x = -(this.distance % 90); x < W; x += 90) {
      ctx.fillRect(x, groundY + 22, 34, 3);
      ctx.fillRect(x + 48, groundY + 56, 18, 3);
    }
    ctx.globalAlpha = 1;

    this.obstacles.forEach((o) => this.drawObstacle(o, accent));

    this.orbs.forEach((orb) => {
      const y = groundY - orb.h;
      ctx.save();
      ctx.translate(orb.x, y);
      ctx.rotate(Math.PI / 4);
      ctx.shadowColor = "#fff3bf";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#f3d999";
      ctx.fillRect(-8, -8, 16, 16);
      ctx.restore();
    });

    this.drawHero();
    this.drawHud(accent);
  }

  drawObstacle(o, accent) {
    const { ctx, groundY } = this;
    ctx.save();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.fillStyle = "#0b0910";
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    if (o.type === "spike") {
      const l = o.x - o.w / 2;
      ctx.moveTo(l, groundY);
      ctx.lineTo(l + o.w * 0.2, groundY - o.h * 0.65);
      ctx.lineTo(l + o.w * 0.38, groundY - o.h * 0.4);
      ctx.lineTo(l + o.w * 0.55, groundY - o.h);
      ctx.lineTo(l + o.w * 0.75, groundY - o.h * 0.45);
      ctx.lineTo(l + o.w * 0.88, groundY - o.h * 0.7);
      ctx.lineTo(l + o.w, groundY);
    } else {
      const y = groundY - o.bottom - o.h / 2;
      const flap = Math.sin(this.time * 14) * 12;
      ctx.moveTo(o.x - o.w / 2, y);
      ctx.lineTo(o.x - 8, y - 10);
      ctx.lineTo(o.x + o.w / 2, y - 14 - flap);
      ctx.lineTo(o.x + 12, y + 4);
      ctx.lineTo(o.x + o.w / 2, y + 16 + flap * 0.4);
      ctx.lineTo(o.x - 8, y + 14);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawHero() {
    const { ctx, groundY } = this;
    if (this.invincible > 0 && Math.floor(this.time * 14) % 2) return;
    const duck = this.ducking && this.y === 0;
    const running = this.mode !== "READY" && this.y === 0;
    const bob = running ? Math.abs(Math.sin(this.time * 14)) * 7 : 0;
    const h = 130;
    const box = this.heroBox || { x: 0, y: 0, w: this.hero.naturalWidth, h: this.hero.naturalHeight };
    if (!box.h) return;
    const w = (box.w / box.h) * h;

    ctx.save();
    ctx.translate(this.heroX(), groundY - this.y - bob);
    ctx.rotate(this.y > 0 ? -0.08 : running ? 0.1 : 0);
    ctx.scale(duck ? 1.2 : 1, duck ? 0.55 : 1);
    ctx.drawImage(this.hero, box.x, box.y, box.w, box.h, -w / 2, -h, w, h);
    ctx.restore();
  }

  drawHud(accent) {
    const { ctx, W, H } = this;
    const s = this.game.state;
    const text = (str, x, y, size, color = "#f5efe6", align = "left") => {
      ctx.font = `900 ${size}px Georgia, serif`;
      ctx.textAlign = align;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#050408";
      ctx.strokeText(str, x, y);
      ctx.fillStyle = color;
      ctx.fillText(str, x, y);
    };
    const bar = (x, y, w, ratio, color) => {
      ctx.fillStyle = "#09070c";
      ctx.fillRect(x, y, w, 12);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w * Math.max(0, Math.min(1, ratio)), 12);
      ctx.strokeStyle = "#c9a259";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, 12);
    };

    text(`HP ${Math.round(s.playerHp)}`, 20, 32, 17);
    bar(20, 42, 200, s.playerHp / GAME_CONFIG.player.maxHp, "#51b96a");
    text(`AP ${s.playerAp}/${GAME_CONFIG.player.maxAp}   GRADIENT ${Math.round(s.playerSl)}%`, 20, 78, 15, "#e6c27a");

    text(`ACT ${this.bossIndex + 1} — ${this.boss.locationName}`, W / 2, 32, 18, "#f5efe6", "center");
    const barW = Math.min(300, W * 0.32);
    bar(W / 2 - barW / 2, 44, barW, this.score / this.target, accent);
    text(`SKOR ${Math.floor(this.score)} / ${this.target}`, W / 2, 80, 15, "#e6c27a", "center");

    const px = this.heroX();
    this.texts.forEach((t) => text(t.text, px, this.groundY - 170 - (0.9 - t.life) * 40, 22, t.color, "center"));

    const veil = () => {
      ctx.fillStyle = "rgba(6,5,10,0.6)";
      ctx.fillRect(0, H * 0.3, W, 130);
    };
    if (this.mode === "READY") {
      veil();
      text("Tekan SPACE / Tap untuk mulai lari", W / 2, H * 0.3 + 50, 28, "#e6c27a", "center");
      text("Lompat: SPACE / ↑      Menunduk: ↓ / S      Kumpulkan Chroma ◆", W / 2, H * 0.3 + 95, 16, "#f5efe6", "center");
    } else if (this.mode === "PAUSED") {
      veil();
      text("PAUSE", W / 2, H * 0.3 + 62, 40, "#e6c27a", "center");
      text("Tekan P atau SPACE untuk lanjut", W / 2, H * 0.3 + 100, 16, "#f5efe6", "center");
    } else if (this.mode === "WARNING") {
      veil();
      text("⚠ BOSS MUNCUL ⚠", W / 2, H * 0.3 + 52, 32, "#ff4d6d", "center");
      text(this.boss.name, W / 2, H * 0.3 + 100, 36, "#f5efe6", "center");
    }
  }
}

/** Kotak area gambar yang tidak transparan (null jika canvas diblokir, mis. file://) */
function getOpaqueBounds(img) {
  try {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[(y * w + x) * 4 + 3] > 40) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    return x1 < 0 ? null : { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  } catch {
    return null;
  }
}
