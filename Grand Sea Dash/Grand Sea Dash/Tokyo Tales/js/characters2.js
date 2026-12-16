/* ==========================================================
   characters.js — tokoh dari SPRITESHEET (grid 8 kolom x 9 baris)
   ========================================================== */

const CHARACTERS = {
  doraemon_run: {
    name: 'Doraemon Pelari',
    desc: 'Berlari lincah & menunduk',
    src: 'assets/doraemon-runner.webp', // Gunakan file .webp / .png transparan
    height: 54,
    cols: 8,
    rows: 9,
    // Pemetaan animasi: { row: indeks_baris (mulai 0), frames: daftar_kolom, fps: kecepatan }
    anims: {
      stand: { row: 0, frames: [0, 1, 2, 3, 4, 5], fps: 6 },
      run:   { row: 1, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 14 },
      duck:  { row: 5, frames: [3, 4, 5], fps: 6 }, // Pose menunduk/bersembunyi
      float: { row: 4, frames: [1, 2, 3], fps: 8 }, // Pose melompat
    }
  },
  doraemon_copter: {
    name: 'Doraemon Baling-Baling',
    desc: 'Terbang dengan baling-baling bambu',
    src: 'assets/doraemon-copter.webp', // Gunakan file .webp / .png transparan
    height: 56,
    cols: 8,
    rows: 9,
    anims: {
      stand: { row: 0, frames: [0, 1, 2, 3, 4, 5], fps: 6 },
      run:   { row: 1, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 14 },
      duck:  { row: 5, frames: [5, 6, 7], fps: 6 }, // Pose merunduk
      float: { row: 1, frames: [0, 1, 2, 3, 4, 5, 6, 7], fps: 16 }, // Baling-baling berputar cepat
    }
  }
};

const CHARACTER_IDS = Object.keys(CHARACTERS);
const SPRITES = {};

/** Muat semua spritesheet tokoh */
function loadSprites(onDone) {
  let left = CHARACTER_IDS.length;
  const finish = () => { if (--left === 0 && onDone) onDone(); };
  for (const id of CHARACTER_IDS) {
    const img = new Image();
    img.onload = () => { SPRITES[id] = img; finish(); };
    img.onerror = finish;
    img.src = CHARACTERS[id].src;
  }
}

/** Tokoh yang dipakai sebuah game */
function characterFor(game) {
  return CHARACTERS[settings.character] ? settings.character : game.defaultCharacter;
}

/** Skala supaya tokoh tampil setinggi `pixels` piksel */
function scaleFor(id, pixels) {
  return pixels / CHARACTERS[id].height;
}

function drawCharacter(id, x, y, opts = {}) {
  const { scale = 1, facing = 1, mode = 'stand', flipV = false, angle = 0, anchor = 'feet', t = state.time } = opts;
  const ch = CHARACTERS[id];
  const img = SPRITES[id];

  // Hitung ukuran 1 frame dari total ukuran spritesheet
  const frameW = img ? img.width / ch.cols : ch.height;
  const frameH = img ? img.height / ch.rows : ch.height;

  const h = ch.height * scale;
  const w = h * (frameW / frameH);

  // Pilih animasi sesuai mode, fallback ke 'stand'
  const anim = (ch.anims && ch.anims[mode]) || (ch.anims && ch.anims.stand) || { row: 0, frames: [0], fps: 1 };
  const frameIdx = anim.frames[Math.floor(t * anim.fps) % anim.frames.length];
  const sx = frameIdx * frameW;
  const sy = anim.row * frameH;

  // Gerakan halus tambahan (bobbing ringan saat melayang)
  let bob = 0;
  if (mode === 'float') bob = Math.sin(t * 6) * 2 * scale;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(angle);
  ctx.scale(facing, flipV ? -1 : 1);

  const top = anchor === 'center' ? -h / 2 : -h;

  if (img) {
    // Potong (crop) frame spesifik dari spritesheet
    ctx.drawImage(img, sx, sy, frameW, frameH, -w / 2, top, w, h);
  } else {
    rrect(-w / 2, top, w, h, 8, 'rgba(255,255,255,.3)');
  }
  ctx.restore();
}

/** Kartu potret tokoh (untuk layar pilih karakter) */
function drawPortrait(canvasEl, id) {
  const w = canvasEl.width, h = canvasEl.height;
  withContext(canvasEl.getContext('2d'), () => {
    const water = ctx.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, '#8ad4ea');
    water.addColorStop(1, '#3f8fc8');
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ecd9a4';
    ctx.fillRect(0, h * 0.88, w, h * 0.12);

    // Gunakan pose melayang untuk Doraemon Baling-Baling, dan pose berdiri untuk Doraemon Pelari
    const previewMode = id === 'doraemon_copter' ? 'float' : 'stand';
    drawCharacter(id, w / 2, h * 0.90, { scale: scaleFor(id, h * 0.68), mode: previewMode });
  });
}