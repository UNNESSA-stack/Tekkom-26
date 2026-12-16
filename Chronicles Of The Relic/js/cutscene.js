/**
 * Opening Cutscene Sinematik (11 Tahap Alur Cerita dengan Background Hand-Painted & Animasi Sprite)
 */
class CutsceneManager {
  constructor(knightImg, dragonSheetImg, bgImages, audio, ui) {
    this.knightImg = knightImg;
    this.dragonSheetImg = dragonSheetImg;
    this.bgImages = bgImages;
    this.audio = audio;
    this.ui = ui;

    this.active = false;
    this.timer = 0;
    this.sceneIndex = 0;
    this.onComplete = null;

    this.scenes = [
      { dur: 3.2, speaker: 'Narator', text: 'Kerajaan Eldoria menemukan petunjuk tentang Artefak Kuno di reruntuhan peradaban yang hilang.' },
      { dur: 3.2, speaker: 'Raja Eldoria', text: '"Wahai Kesatria, temukan artefak itu di Lembah Naga dan bawa kembali ke benteng kerajaan!"' },
      { dur: 3.0, speaker: 'Narator', text: 'Sang Kesatria menempuh perjalanan panjang melewati hutan berkabut menuju reruntuhan kuno.' },
      { dur: 3.2, speaker: 'Narator', text: 'Di ruang utama reruntuhan, berdiri patung naga raksasa yang membisu selama ribuan tahun.' },
      { dur: 3.0, speaker: 'Kesatria', text: '"Itu dia... Artefak Kuno berkilau tepat di bawah kaki patung naga tersebut."' },
      { dur: 2.8, speaker: 'Narator', text: 'Sang Kesatria meraih artefak itu. Seketika, cahaya biru memancar menerangi ruangan!' },
      { dur: 3.0, speaker: 'Narator', text: 'Tiba-tiba... batu patung mulai retak! Mata merah menyala menembus kegelapan!' },
      { dur: 3.0, speaker: 'Naga Kuno', text: '*GRROOOAAARRR!* Penjaga abadi artefak itu terbangun dari tidur panjangnya!' },
      { dur: 3.2, speaker: 'Kesatria', text: '"Patung itu hidup! Aku harus segera lari keluar dari reruntuhan ini!"' },
      { dur: 3.0, speaker: 'Narator', text: 'Sang Kesatria menerobos gerbang reruntuhan yang runtuh, namun Naga Kuno terus mengejar dari langit!' },
      { dur: 2.4, speaker: 'Narator', text: 'Pelarian dimulai. Bertahanlah sejauh mungkin dan bawa pulang Artefak Kuno!' }
    ];
  }

  start(onComplete) {
    this.active = true;
    this.timer = 0;
    this.sceneIndex = 0;
    this.onComplete = onComplete;
    this.audio.playMusic('cutscene');
    this.ui.showCutscene(true);
    this.updateSubtitle();
  }

  skip() {
    if (!this.active) return;
    this.finish();
  }

  finish() {
    this.active = false;
    this.ui.showCutscene(false);
    if (this.onComplete) this.onComplete();
  }

  updateSubtitle() {
    const s = this.scenes[this.sceneIndex];
    if (s) this.ui.setCutsceneText(s.speaker, s.text);
  }

  update(dt) {
    if (!this.active) return;
    this.timer += dt;
    const current = this.scenes[this.sceneIndex];
    if (!current) {
      this.finish();
      return;
    }
    if (this.timer >= current.dur) {
      this.timer = 0;
      this.sceneIndex++;
      if (this.sceneIndex === 5) this.audio.playArtifactChime();
      if (this.sceneIndex === 7) this.audio.playDragonRoar();
      if (this.sceneIndex >= this.scenes.length) {
        this.finish();
      } else {
        this.updateSubtitle();
      }
    }
  }

  draw(ctx, w, h) {
    if (!this.active) return;
    const idx = this.sceneIndex;
    const p = Math.min(1, this.timer / (this.scenes[idx]?.dur || 3));

    ctx.save();

    if (idx >= 6 && idx <= 9) {
      const mag = idx === 7 ? 8 : 3.5;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Pilih background hand-painted sesuai fase cerita
    let bg = this.bgImages[0]; // Ancient Ruins
    if (idx <= 1 && this.bgImages[4]) bg = this.bgImages[4]; // Kingdom
    else if (idx === 2 && this.bgImages[1]) bg = this.bgImages[1]; // Forest

    if (bg && bg.complete && bg.naturalWidth > 0) {
      const zoom = 1 + p * 0.06;
      const dw = w * zoom;
      const dh = h * zoom;
      ctx.drawImage(bg, (w - dw) / 2, (h - dh) / 2, dw, dh);
      ctx.fillStyle = idx >= 3 && idx <= 8 ? 'rgba(10, 8, 16, 0.45)' : 'rgba(10, 8, 16, 0.25)';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = '#120f17';
      ctx.fillRect(0, 0, w, h);
    }

    const groundY = h * 0.78;

    // Patung Naga / Naga Bangun (scene 3 - 10)
    if (idx >= 3 && this.dragonSheetImg && this.dragonSheetImg.complete && this.dragonSheetImg.naturalWidth > 0) {
      ctx.save();
      const fw = this.dragonSheetImg.naturalWidth / 2;
      const fh = this.dragonSheetImg.naturalHeight / 2;
      const dx = idx <= 7 ? w * 0.58 : w * (0.28 - p * 0.12);
      const dy = idx <= 6 ? groundY - 235 : groundY - 250 - Math.sin(p * Math.PI) * 35;
      let col = 0;
      let row = idx >= 7 ? 1 : 0;
      if (idx >= 8) { col = Math.floor(p * 6) % 2; row = 0; }
      if (idx <= 6) {
        ctx.filter = idx === 6 ? 'grayscale(65%) contrast(130%)' : 'grayscale(95%) brightness(75%)';
      }
      ctx.drawImage(this.dragonSheetImg, col * fw, row * fh, fw, fh, dx, dy, 260, 225);
      ctx.restore();
    }

    // Artefak Kuno (scene 4 - 5)
    if (idx === 4 || idx === 5) {
      const ax = w * 0.54;
      const ay = groundY - 42 - (idx === 5 ? p * 35 : 0);
      const g = ctx.createRadialGradient(ax, ay, 3, ax, ay, 42);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#38bdf8');
      g.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(ax, ay, 42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Knight
    if (this.knightImg && this.knightImg.complete && this.knightImg.naturalWidth > 0) {
      const fw = this.knightImg.naturalWidth / 4;
      const fh = this.knightImg.naturalHeight / 4;
      let row = 0;
      let col = Math.floor(p * 8) % 4;
      let kx = w * 0.25;
      if (idx === 2 || idx === 3) { row = 1; kx = w * (0.15 + p * 0.25); }
      else if (idx === 5) { row = 2; kx = w * 0.45; }
      else if (idx >= 8) { row = 1; kx = w * (0.38 + p * 0.25); }
      ctx.drawImage(this.knightImg, col * fw, row * fh, fw, fh, kx, groundY - 96, 86, 96);
    }

    ctx.fillStyle = '#07050a';
    ctx.fillRect(0, 0, w, 44);
    ctx.fillRect(0, h - 44, w, 44);

    let fade = 0;
    if (p < 0.14) fade = 1 - p / 0.14;
    else if (p > 0.88) fade = (p - 0.88) / 0.12;
    if (fade > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(1, fade * 0.85)})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }
}
