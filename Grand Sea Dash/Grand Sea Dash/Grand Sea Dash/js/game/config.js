/* config.js — SEMUA angka permainan ada di sini. Ubah di sini untuk menyetel keseimbangan. */
window.CFG = {
  // Ukuran kanvas & posisi dek
  W: 640,
  H: 360,
  GROUND: 300,

  // Fisika lompat
  gravity: 2200,
  jumpV: 780,

  // Kecepatan dunia (naik seiring jarak)
  startSpeed: 300,
  maxSpeed: 640,
  accel: 0.02,

  // Nyawa & waktu kebal setelah kena
  lives: 3,
  maxLives: 5,
  invuln: 1.4,

  // Posisi & hitbox pemain
  px: 80,
  standH: 62,
  duckH: 40,
  halfW: 13,

  // Jarak mulai munculnya camar & peluru meriam
  gullAfter: 1200,
  ballAfter: 2200,

  // Parameter efek skill & item
  magnetRange: 230,
  shieldTime: 3.5,
  magnetTime: 6,
  slashRange: 250
};

// Cooldown (detik) tiap skill
window.SKILLS = {
  leap: { cd: 6 },
  slash: { cd: 9 },
  shield: { cd: 14 },
  magnet: { cd: 12 }
};