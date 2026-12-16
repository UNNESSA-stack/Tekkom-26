// Pilihan gambar musuh. Ubah di sini musuh mana memakai gambar mana (gambar disiapkan oleh
// tools/prepare_enemies.py dan terdaftar di js/enemy_art.js).
//   art        nama gambar di ENEMY_ART (null = pakai sprite Tiny Swords bawaan)
//   height     tinggi di layar (piksel)
//   radius     radius tabrakan (opsional)
//   footY      geser vertikal (positif = turun), untuk merapikan posisi kaki
//   attackTime lama animasi serang (detik), untuk sheet serang dan gerakan serang buatan
//   frameStarts detik mulai tiap frame serang (4 frame). Disetel agar frame hantaman muncul tepat
//               saat damage terjadi di enemy.js (mis. prajurit kena di detik 0.42 = frame ke-3).
const ENEMY_SKINS = {
  warrior: { art: 'skeleton', height: 92, footY: 6, attackTime: 0.64, frameStarts: [0, 0.26, 0.42, 0.53] },
  archer: { art: 'shaman', height: 84, footY: 6, attackTime: 0.62, frameStarts: [0, 0.22, 0.42, 0.52], projectile: 'orb' },
  lancer: { art: 'ogre', height: 122, radius: 20, footY: 6, attackTime: 0.95, frameStarts: [0, 0.3, 0.55, 0.8] },
  boss: { art: 'minotaur', height: 180, radius: 32, footY: 8, attackTime: 1.0, frameStarts: [0, 0.35, 0.75, 0.9] }
};

// Sprite untuk gambar kustom. Memakai nama fungsi yang sama dengan AnimatedSprite
// (play, update, draw), jadi kode musuh tidak perlu tahu beda keduanya.
// Jika ada sheet animasi (walk/attack) dipakai; jika hanya gambar diam, geraknya dibuat lewat kode:
// naik-turun saat jalan, bernapas saat diam, miring ke belakang lalu menghantam saat menyerang.
class SkinSprite {
  constructor(skin) {
    this.skin = skin;
    this.art = ENEMY_ART[skin.art];
    this.current = 'idle';      // idle, walk, attack
    this.time = 0;
    this.finished = false;
    this.height = skin.height;
    this.attackTime = skin.attackTime || 0.6;
  }

  // Nama animasi dari kode musuh: run -> walk, shoot -> attack
  play(name, restart = false) {
    const map = { run: 'walk', shoot: 'attack' };
    const target = map[name] || name;
    if (this.current === target && !restart) return;
    this.current = target;
    this.time = 0;
    this.finished = false;
  }

  update(dt) {
    this.time += dt;
    if (this.current === 'attack' && this.time >= this.attackTime) this.finished = true;
  }

  // Ambil gambar dan potongan frame. Mengembalikan null jika gambar belum dimuat.
  frameFor(kind) {
    const e = this.art[kind];
    if (!e) return null;
    const img = Assets.get('art:' + this.skin.art + ':' + kind);
    if (!img) return null;
    let i = 0;
    if (e.frames > 1) {
      if (kind === 'attack') {
        const starts = this.skin.frameStarts;
        if (starts) {                                  // frame terakhir yang waktu mulainya sudah lewat
          for (let n = 0; n < e.frames; n++) if (this.time >= starts[n]) i = n;
        } else {
          i = Math.min(e.frames - 1, Math.floor((this.time / this.attackTime) * e.frames));
        }
      } else {
        i = Math.floor(this.time * 9) % e.frames;
      }
    }
    return { img, sx: i * e.w, w: e.w, h: e.h };
  }

  draw(ctx, x, y, flip = false, alpha = 1) {
    const kind = this.current;
    let f = null;
    let procedural = true;
    if (kind === 'attack' && this.art.attack) { f = this.frameFor('attack'); procedural = false; }
    else if (kind === 'walk' && this.art.walk) { f = this.frameFor('walk'); procedural = false; }
    else if (kind === 'idle' && this.art.walk) { f = this.frameFor('walk'); if (f) f.sx = 0; }   // diam: frame jalan pertama + bernapas (procedural)
    if (!f) f = this.frameFor('static') || this.frameFor('walk');
    if (!f) return;

    // skala: tinggi badan karakter pada gambar (ENEMY_REF_H) menjadi skin.height di layar
    const k = this.skin.height / (typeof ENEMY_REF_H !== 'undefined' ? ENEMY_REF_H : 192);
    let lift = 0, sx = 1, sy = 1, lean = 0, push = 0;
    if (procedural) {
      const t = this.time;
      if (kind === 'walk') {                       // melangkah: melompat kecil dan bergoyang
        lift = Math.abs(Math.sin(t * 10)) * 5;
        lean = Math.sin(t * 10) * 0.05;
        sy = 1 - 0.03 * Math.sin(t * 20);
      } else if (kind === 'attack') {
        const p = Math.min(1, t / this.attackTime);
        if (p < 0.6) {                             // aba-aba: mencondong ke belakang dan meninggi
          const q = p / 0.6;
          lean = 0.26 * q;
          sy = 1 + 0.07 * q;
        } else {                                   // menghantam: condong ke depan dan menyempit
          const q = (p - 0.6) / 0.4;
          lean = 0.26 - 0.62 * Math.min(1, q * 1.6);
          sy = 1.07 - 0.2 * Math.min(1, q * 1.6);
          push = -12 * Math.min(1, q * 1.6);
        }
      } else {                                     // diam: bernapas pelan
        sy = 1 + Math.sin(t * 3) * 0.018;
      }
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y + (this.skin.footY || 0)));   // titik kaki
    ctx.scale(flip ? -1 : 1, 1);                   // gambar asli menghadap kiri
    ctx.translate(push, -lift);
    ctx.rotate(lean);                              // lean > 0 = condong ke belakang (jauh dari arah hadap)
    ctx.scale(sx, sy);
    ctx.drawImage(f.img, f.sx, 0, f.w, f.h, -f.w * k / 2, -f.h * k, f.w * k, f.h * k);
    ctx.restore();
  }
}

// Membuat sprite kustom untuk jenis musuh, atau null jika tidak diatur/gambarnya belum ada.
function buildSkinSprite(type) {
  const skin = ENEMY_SKINS[type];
  if (!skin || !skin.art || typeof ENEMY_ART === 'undefined' || !ENEMY_ART[skin.art]) return null;
  return new SkinSprite(skin);
}
