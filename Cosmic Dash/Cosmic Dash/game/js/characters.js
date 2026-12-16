/* =========================================================================
 * COSMIC DASH — characters.js
 * Data karakter, katalog shop, dan "rig" gambar vektor untuk tiap karakter.
 * Setiap karakter punya siluet sendiri dan animasi:
 * idle, run, jump, slide, skill, hurt.
 * Koordinat rig: (0,0) = telapak kaki, menghadap kanan, tinggi ±80 px.
 * ========================================================================= */
'use strict';

CD.CHARACTERS = [
  {
    id: 'nova', name: 'NOVA', title: 'The Speedster', price: 0, color: '#38e1ff', accent: '#ffb02e',
    desc: 'Kurir komet dari sabuk Vela. Syalnya terbakar saat ia berlari terlalu cepat.',
    skill: { id: 'dash', name: 'Cosmic Dash', cooldown: 12, duration: 3.2,
      desc: 'Melesat 2,2× lebih cepat, kebal, dan menabrak hancur semua rintangan. Saat boss: menerjang langsung ke tubuh boss.' },
    stats: { speed: 5, defense: 3, power: 3 }, hp: 3, pace: 1.06, power: 1,
  },
  {
    id: 'astra', name: 'ASTRA', title: 'The Guardian', price: 0, color: '#a57bff', accent: '#ffd45e',
    desc: 'Ksatria penjaga gerbang orbit. Lambat marah, mustahil digeser.',
    skill: { id: 'shield', name: 'Energy Shield', cooldown: 11, duration: 9,
      desc: 'Kubah heksagonal menahan 1 tabrakan lalu meledak membersihkan jalur. Proyektil boss dipantulkan balik.' },
    stats: { speed: 2, defense: 5, power: 3 }, hp: 4, pace: 0.96, power: 1,
  },
  {
    id: 'zen', name: 'ZEN', title: 'The Collector', price: 250, color: '#4dffb0', accent: '#ff6bd6',
    desc: 'Makhluk lumut luar angkasa yang tidak bisa melewatkan benda berkilau.',
    skill: { id: 'magnet', name: 'Magnetic Field', cooldown: 13, duration: 7,
      desc: 'Menarik semua coin & energy core. Proyektil boss ditangkap ke orbit lalu dilempar kembali.' },
    stats: { speed: 3, defense: 3, power: 2 }, hp: 3, pace: 1, power: 0.9,
  },
  {
    id: 'rex', name: 'REX', title: 'The Destroyer', price: 600, color: '#ff5c7a', accent: '#52f3ff',
    desc: 'Keturunan reptil purba dengan meriam plasma menggantikan lengan kanannya.',
    skill: { id: 'blast', name: 'Plasma Blast', cooldown: 8, duration: 0.5,
      desc: 'Menembakkan bola plasma yang menembus dan menghancurkan semua rintangan. Damage besar ke boss.' },
    stats: { speed: 3, defense: 3, power: 5 }, hp: 3, pace: 0.99, power: 1.3,
  },
  {
    id: 'luna', name: 'LUNA', title: 'The Phantom', price: 900, color: '#d9c8ff', accent: '#7c5cff',
    desc: 'Gema dari bulan yang sudah hilang. Tidak sepenuhnya berada di dimensi ini.',
    skill: { id: 'phase', name: 'Phase Shift', cooldown: 11, duration: 4.5,
      desc: 'Menembus alien, laser, ranjau & energi boss (batu & puing tetap padat). Tiap yang ditembus melukai boss.' },
    stats: { speed: 4, defense: 2, power: 4 }, hp: 2, pace: 1.02, power: 1.15,
  },
];

CD.getCharacter = (id) => CD.CHARACTERS.find((c) => c.id === id) || CD.CHARACTERS[0];

/* ---------- Katalog shop ---------- */
CD.UPGRADES = [
  { id: 'hull', name: 'Hull Plating', desc: '+1 nyawa maksimum per level.', prices: [350, 900] },
  { id: 'coolant', name: 'Coolant Core', desc: 'Cooldown skill −10% per level.', prices: [200, 450, 800] },
  { id: 'amplifier', name: 'Power Amplifier', desc: 'Durasi power-up +20% per level.', prices: [150, 350, 650] },
  { id: 'cannon', name: 'Core Cannon', desc: 'Damage ke boss +15% per level.', prices: [250, 500, 900] },
  { id: 'fortune', name: 'Star Fortune', desc: '+12% peluang coin bernilai ganda per level.', prices: [180, 400, 750] },
];

CD.CONSUMABLES = [
  { id: 'headstart', name: 'Starter Shield', desc: 'Mulai run dengan shield. Terpakai 1 per run.', price: 60 },
];

CD.TRAILS = [
  { id: 'none', name: 'Standard', desc: 'Debu lintasan biasa.', price: 0, colors: [] },
  { id: 'stardust', name: 'Stardust', desc: 'Serbuk bintang keemasan.', price: 200, colors: ['#ffd45e', '#fff4c2'] },
  { id: 'pulse', name: 'Pink Pulse', desc: 'Denyut neon merah muda.', price: 350, colors: ['#ff4fc3', '#ff9ae0'] },
  { id: 'aurora', name: 'Aurora', desc: 'Pita cahaya cyan–ungu.', price: 500, colors: ['#37e8ff', '#7c5cff', '#4dffb0'] },
  { id: 'void', name: 'Void Shards', desc: 'Pecahan kristal gelap.', price: 700, colors: ['#8b5cff', '#2b1a66', '#ff3b6b'] },
];

/* ---------- Rig gambar ---------- */
(function () {
  const INK = '#0b0826';
  const TAU = Math.PI * 2;

  /* Bentuk berisi warna + garis tepi tinta */
  function shape(ctx, fill, build, line = 3) {
    ctx.beginPath();
    build(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    if (line) {
      ctx.lineWidth = line;
      ctx.strokeStyle = INK;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }
  const ellipse = (ctx, fill, x, y, rx, ry, rot = 0, line = 3) =>
    shape(ctx, fill, (c) => c.ellipse(x, y, rx, ry, rot, 0, TAU), line);
  const poly = (ctx, fill, pts, line = 3) =>
    shape(ctx, fill, (c) => {
      pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
      c.closePath();
    }, line);

  /* Anggota gerak 2 ruas: garis tinta tebal lalu warna di atasnya */
  function limb(ctx, x, y, kx, ky, fx, fy, width, color) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [w, c] of [[width + 5, INK], [width, color]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(kx, ky);
      ctx.lineTo(fx, fy);
      ctx.stroke();
    }
  }

  /* Posisi kaki/lengan untuk tiap state animasi */
  function legPose(p, side, hipX, hipY, len) {
    const phase = p.t * 13 + (side ? Math.PI : 0);
    if (p.state === 'jump') {
      return side
        ? [hipX - 10, hipY + len * 0.35, hipX - 17, hipY + len * 0.65]
        : [hipX + 12, hipY + len * 0.25, hipX + 8, hipY + len * 0.7];
    }
    if (p.state === 'run' || p.state === 'skill') {
      const swing = Math.sin(phase);
      const lift = Math.max(0, Math.cos(phase));
      const fx = hipX + swing * len * 0.62;
      const fy = -3 - lift * len * 0.45;
      return [(hipX + fx) / 2 + 5 + lift * 4, (hipY + fy) / 2, fx, fy];
    }
    const x = hipX + (side ? -6 : 6);
    return [x + 2, hipY + len * 0.5, x, -3];
  }

  function eye(ctx, x, y, r, p, iris) {
    if (p.state === 'hurt') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - r, y - r);
      ctx.lineTo(x + r, y + r);
      ctx.moveTo(x + r, y - r);
      ctx.lineTo(x - r, y + r);
      ctx.stroke();
      return;
    }
    const blink = (p.t % 3.4) > 3.25;
    if (blink && p.state === 'idle') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - r, y);
      ctx.lineTo(x + r, y);
      ctx.stroke();
      return;
    }
    ellipse(ctx, '#ffffff', x, y, r, r * 1.15, 0, 2);
    ellipse(ctx, iris, x + r * 0.28, y, r * 0.55, r * 0.7, 0, 0);
    ellipse(ctx, '#ffffff', x + r * 0.45, y - r * 0.35, r * 0.2, r * 0.2, 0, 0);
  }

  /* ===== NOVA: pelari ramping, jambul komet & syal panjang ===== */
  function nova(ctx, p) {
    const bob = p.state === 'run' ? Math.abs(Math.sin(p.t * 13)) * 3 : Math.sin(p.t * 3) * 1.5;
    const hipY = -30 - bob;
    const flow = p.state === 'idle' ? 0.35 : 1;
    /* syal */
    const wave = (i) => Math.sin(p.t * 11 - i) * 5 * flow;
    shape(ctx, '#ffb02e', (c) => {
      c.moveTo(0, -52 - bob);
      c.quadraticCurveTo(-24, -58 - bob + wave(1), -34 - 22 * flow, -50 - bob + wave(2) + (1 - flow) * 22);
      c.lineTo(-28 - 18 * flow, -45 - bob + wave(2) + (1 - flow) * 22);
      c.quadraticCurveTo(-20, -48 - bob + wave(1), -2, -43 - bob);
      c.closePath();
    });
    const back = legPose(p, 1, -3, hipY, 30);
    limb(ctx, -3, hipY, back[0], back[1], back[2], back[3], 7, '#1e5fb8');
    ellipse(ctx, '#e8f6ff', back[2] + 3, back[3] + 1, 8, 4.5);
    limb(ctx, -5, -46 - bob, -15 - Math.sin(p.t * 13) * 5, -38 - bob, -8 - Math.sin(p.t * 13) * 12, -30 - bob, 5.5, '#1e5fb8');
    /* torso */
    shape(ctx, '#2b86e8', (c) => {
      c.moveTo(-9, hipY + 2);
      c.quadraticCurveTo(-12, -52 - bob, 2, -55 - bob);
      c.quadraticCurveTo(16, -46 - bob, 8, hipY + 2);
      c.closePath();
    });
    poly(ctx, '#38e1ff', [[2, -50 - bob], [9, -43 - bob], [3, -42 - bob], [7, -33 - bob], [-3, -43 - bob], [2, -43 - bob]], 0);
    const front = legPose(p, 0, 3, hipY, 30);
    limb(ctx, 3, hipY, front[0], front[1], front[2], front[3], 7.5, '#2b86e8');
    ellipse(ctx, '#ffffff', front[2] + 4, front[3] + 1, 9, 5);
    /* kepala + jambul komet */
    const hy = -66 - bob;
    shape(ctx, '#38e1ff', (c) => {
      c.moveTo(6, hy - 13);
      c.quadraticCurveTo(-18, hy - 28, -36, hy - 17 + wave(0) * 0.5);
      c.quadraticCurveTo(-22, hy - 10, -26, hy - 2 + wave(1) * 0.5);
      c.quadraticCurveTo(-14, hy - 1, -8, hy + 7);
      c.closePath();
    });
    ellipse(ctx, '#ffd9c2', 3, hy, 15, 14);
    shape(ctx, '#2b86e8', (c) => {
      c.moveTo(-12, hy + 2);
      c.quadraticCurveTo(-12, hy - 19, 8, hy - 16);
      c.quadraticCurveTo(19, hy - 13, 18, hy - 5);
      c.quadraticCurveTo(2, hy - 10, -12, hy + 2);
    });
    eye(ctx, 9, hy, 4.6, p, '#1b3fa0');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(10, hy + 6, 3.5, 0.2, p.state === 'hurt' ? 1 : 2.4);
    ctx.stroke();
    const arm = p.state === 'skill' ? [16, -42, 28, -46] : [6 + Math.sin(p.t * 13) * 7, -36, 14 + Math.sin(p.t * 13) * 12, -38];
    limb(ctx, 2, -48 - bob, arm[0], arm[1] - bob, arm[2], arm[3] - bob, 6, '#38e1ff');
  }

  /* ===== ASTRA: ksatria berbahu lebar dengan kubah helm ===== */
  function astra(ctx, p) {
    const bob = p.state === 'run' ? Math.abs(Math.sin(p.t * 11)) * 3 : Math.sin(p.t * 2.4) * 1.5;
    const hipY = -24 - bob;
    shape(ctx, '#5b2fb8', (c) => {
      const w = Math.sin(p.t * 8) * 4;
      c.moveTo(-10, -52 - bob);
      c.quadraticCurveTo(-34, -40 + w, -36, -12 + w);
      c.lineTo(-22, -18);
      c.lineTo(-20, -8 - w * 0.4);
      c.lineTo(-6, -30);
      c.closePath();
    });
    const back = legPose(p, 1, -7, hipY, 24);
    limb(ctx, -7, hipY, back[0], back[1], back[2], back[3], 10, '#4b3a8f');
    poly(ctx, '#7a5fd0', [[back[2] - 8, back[3] + 3], [back[2] - 5, back[3] - 8], [back[2] + 8, back[3] - 7], [back[2] + 11, back[3] + 3]]);
    /* badan besar */
    shape(ctx, '#8f6bff', (c) => {
      c.moveTo(-12, hipY + 3);
      c.lineTo(-22, -48 - bob);
      c.quadraticCurveTo(0, -62 - bob, 23, -48 - bob);
      c.lineTo(13, hipY + 3);
      c.closePath();
    });
    poly(ctx, '#ffd45e', [[2, -48 - bob], [10, -43 - bob], [10, -35 - bob], [2, -30 - bob], [-6, -35 - bob], [-6, -43 - bob]]);
    ellipse(ctx, '#fff7cf', 2, -39 - bob, 3.5, 3.5, 0, 0);
    const front = legPose(p, 0, 7, hipY, 24);
    limb(ctx, 7, hipY, front[0], front[1], front[2], front[3], 11, '#6d50c8');
    poly(ctx, '#b9a0ff', [[front[2] - 8, front[3] + 3], [front[2] - 5, front[3] - 9], [front[2] + 9, front[3] - 8], [front[2] + 13, front[3] + 3]]);
    /* helm kubah */
    const hy = -66 - bob;
    ellipse(ctx, '#c9b6ff', 3, hy, 15, 14);
    shape(ctx, '#17103d', (c) => {
      c.moveTo(0, hy - 6);
      c.quadraticCurveTo(20, hy - 9, 17, hy + 4);
      c.quadraticCurveTo(10, hy + 10, 1, hy + 5);
      c.closePath();
    }, 2);
    ctx.fillStyle = p.state === 'hurt' ? '#ff5c7a' : '#6ff6ff';
    const blink = p.state === 'idle' && p.t % 3.4 > 3.25 ? 1 : 4;
    ctx.fillRect(5, hy - 2, 3, blink);
    ctx.fillRect(12, hy - 2, 3, blink);
    poly(ctx, '#ffd45e', [[-2, hy - 13], [3, hy - 26], [8, hy - 13]]);
    /* pauldron & lengan */
    const raise = p.state === 'skill';
    const swing = p.state === 'run' ? Math.sin(p.t * 11) * 8 : 0;
    if (raise) limb(ctx, 14, -48 - bob, 28, -58 - bob, 30, -74 - bob, 9, '#7a5fd0');
    else limb(ctx, 14, -46 - bob, 22 + swing, -34 - bob, 24 + swing * 1.3, -24 - bob, 9, '#7a5fd0');
    ellipse(ctx, '#ffd45e', raise ? 30 : 24 + swing * 1.3, raise ? -76 - bob : -24 - bob, 7, 7);
    ellipse(ctx, '#a57bff', 17, -50 - bob, 12, 10, 0.4);
    ellipse(ctx, '#6d50c8', -18, -50 - bob, 11, 9, -0.4);
  }

  /* ===== ZEN: makhluk bulat kecil, tas kolektor & antena cincin ===== */
  function zen(ctx, p) {
    const squash = p.state === 'run' ? Math.sin(p.t * 26) * 0.05 : Math.sin(p.t * 3) * 0.035;
    const bob = p.state === 'run' ? Math.abs(Math.sin(p.t * 13)) * 5 : 0;
    const cy = -34 - bob;
    /* ransel */
    shape(ctx, '#ff6bd6', (c) => CD.U.roundRect(c, -34, cy - 15, 22, 30, 8));
    ellipse(ctx, '#ffd45e', -25, cy - 3, 4, 4, 0, 2);
    const back = legPose(p, 1, -8, cy + 18, 18);
    limb(ctx, -8, cy + 18, back[0], back[1], back[2], back[3], 7, '#1f9e77');
    ellipse(ctx, '#1f9e77', back[2] + 3, back[3], 8, 4.5);
    /* badan */
    ellipse(ctx, '#4dffb0', 0, cy, 25 * (1 + squash), 27 * (1 - squash));
    ellipse(ctx, '#c4ffe4', 6, cy + 10, 14, 12, 0, 0);
    ellipse(ctx, '#26c98b', -13, cy - 13, 4, 4, 0, 0);
    ellipse(ctx, '#26c98b', -17, cy - 2, 2.5, 2.5, 0, 0);
    const front = legPose(p, 0, 8, cy + 18, 18);
    limb(ctx, 8, cy + 18, front[0], front[1], front[2], front[3], 7.5, '#26c98b');
    ellipse(ctx, '#26c98b', front[2] + 4, front[3], 9, 5);
    /* kacamata goggle + mata besar */
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#3b2a78';
    ctx.beginPath();
    ctx.moveTo(-23, cy - 10);
    ctx.lineTo(24, cy - 9);
    ctx.stroke();
    ellipse(ctx, '#7c5cff', 2, cy - 8, 11, 11);
    ellipse(ctx, '#7c5cff', 20, cy - 8, 8, 10);
    eye(ctx, 3, cy - 8, 7, p, '#14634a');
    eye(ctx, 20, cy - 8, 5, p, '#14634a');
    shape(ctx, '#12482f', (c) => {
      const open = p.state === 'jump' || p.state === 'skill' ? 6 : p.state === 'hurt' ? 2 : 3.5;
      c.ellipse(13, cy + 8, 5, open, 0, 0, TAU);
    }, 2);
    /* antena cincin magnet */
    const sway = Math.sin(p.t * 6) * 4 - (p.state === 'idle' ? 0 : 6);
    limb(ctx, -2, cy - 25, -8 + sway * 0.5, cy - 36, -6 + sway, cy - 44, 2.5, '#26c98b');
    ctx.lineWidth = 6.5;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.arc(-6 + sway, cy - 50, 7, 0.9, Math.PI * 2 + 0.2);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#ffd45e';
    ctx.stroke();
    const wave = p.state === 'skill' ? -18 : Math.sin(p.t * 13) * 7;
    limb(ctx, 18, cy + 5, 28, cy + 9, 32, cy + 4 + wave * 0.7, 5, '#26c98b');
  }

  /* ===== REX: reptil kekar, ekor, duri, dan meriam lengan ===== */
  function rex(ctx, p) {
    const bob = p.state === 'run' ? Math.abs(Math.sin(p.t * 12)) * 3.5 : Math.sin(p.t * 2.6) * 1.5;
    const hipY = -28 - bob;
    const tail = Math.sin(p.t * (p.state === 'run' ? 12 : 3)) * 5;
    shape(ctx, '#d93a63', (c) => {
      c.moveTo(-6, -44 - bob);
      c.quadraticCurveTo(-30, -36, -50, -40 + tail);
      c.quadraticCurveTo(-30, -18, -4, -24 - bob);
      c.closePath();
    });
    for (let i = 0; i < 3; i++) {
      poly(ctx, '#52f3ff', [[-16 - i * 10, -37 + (tail * i) / 3], [-24 - i * 10, -48 + (tail * i) / 2], [-27 - i * 10, -36 + (tail * i) / 3]], 2);
    }
    const back = legPose(p, 1, -7, hipY, 28);
    limb(ctx, -7, hipY, back[0] + 3, back[1], back[2], back[3], 10, '#a8274e');
    ellipse(ctx, '#a8274e', back[2] + 5, back[3], 10, 5);
    shape(ctx, '#ff5c7a', (c) => {
      c.moveTo(-13, hipY + 4);
      c.quadraticCurveTo(-18, -56 - bob, 6, -58 - bob);
      c.quadraticCurveTo(24, -44 - bob, 10, hipY + 4);
      c.closePath();
    });
    ellipse(ctx, '#ffd1a8', 7, -37 - bob, 8, 13, 0.1, 0);
    poly(ctx, '#2a1b5e', [[-14, -49 - bob], [12, -33 - bob], [10, -27 - bob], [-16, -43 - bob]], 2);
    const front = legPose(p, 0, 4, hipY, 28);
    limb(ctx, 4, hipY, front[0] + 4, front[1], front[2], front[3], 11, '#ff5c7a');
    ellipse(ctx, '#ff5c7a', front[2] + 6, front[3], 11, 5.5);
    /* kepala dengan rahang & tanduk */
    const hy = -66 - bob;
    for (let i = 0; i < 3; i++) poly(ctx, '#52f3ff', [[-9 + i * 2, hy - 5 + i * 8], [-22 + i * 2, hy - 9 + i * 10], [-8 + i * 2, hy + 3 + i * 8]], 2);
    const jaw = p.state === 'skill' || p.state === 'hurt' ? 6 : 0;
    shape(ctx, '#ffd1a8', (c) => {
      c.moveTo(0, hy + 5);
      c.lineTo(28, hy + 5 + jaw);
      c.quadraticCurveTo(22, hy + 15 + jaw, 0, hy + 13);
      c.closePath();
    });
    shape(ctx, '#ff5c7a', (c) => {
      c.moveTo(-12, hy + 8);
      c.quadraticCurveTo(-14, hy - 17, 8, hy - 14);
      c.quadraticCurveTo(32, hy - 8, 31, hy + 5);
      c.lineTo(2, hy + 7);
      c.closePath();
    });
    poly(ctx, '#fff1d6', [[-2, hy - 12], [-6, hy - 27], [8, hy - 13]]);
    poly(ctx, '#ffffff', [[17, hy + 6], [20, hy + 11], [23, hy + 6]], 1.5);
    eye(ctx, 8, hy - 4, 4.6, p, '#7a0f2e');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, hy - 11);
    ctx.lineTo(14, hy - 8);
    ctx.stroke();
    ellipse(ctx, INK, 26, hy - 3, 1.5, 1.5, 0, 0);
    /* meriam plasma */
    const aim = p.state === 'skill';
    const sw = p.state === 'run' ? Math.sin(p.t * 12) * 4 : 0;
    const ax = aim ? 12 : 6 + sw;
    const ay = (aim ? -43 : -34) - bob;
    limb(ctx, 0, -48 - bob, ax - 4, ay - 3, ax + 4, ay, 8, '#d93a63');
    shape(ctx, '#3b2a78', (c) => CD.U.roundRect(c, ax, ay - 8, 25, 16, 6));
    ellipse(ctx, '#52f3ff', ax + 25, ay, 4.5, 6.5, 0, 2);
    CD.glow(ctx, ax + 27, ay, aim ? 24 : 9 + Math.sin(p.t * 5) * 2, '#52f3ff', 0.9);
  }

  /* ===== LUNA: roh melayang bertudung sabit, tanpa kaki ===== */
  function luna(ctx, p) {
    const hover = Math.sin(p.t * 4) * 4;
    const speed = p.state === 'idle' ? 0 : 1;
    const cy = -38 + hover - (p.state === 'jump' ? 4 : 0);
    const w = (i) => Math.sin(p.t * 9 + i * 1.7) * 5;
    CD.glow(ctx, 0, cy, 48, '#7c5cff', 0.45);
    /* jubah berumbai */
    shape(ctx, '#7c5cff', (c) => {
      c.moveTo(-4, cy - 16);
      c.quadraticCurveTo(24, cy - 4, 14, cy + 22);
      c.quadraticCurveTo(4, cy + 17 + w(0), -2 - speed * 8, cy + 32 + w(1) * 0.6);
      c.quadraticCurveTo(-8, cy + 17, -18 - speed * 14, cy + 28 + w(2) * 0.8);
      c.quadraticCurveTo(-20, cy + 14, -32 - speed * 20, cy + 14 + w(3));
      c.quadraticCurveTo(-16, cy + 2, -15, cy - 10);
      c.closePath();
    });
    shape(ctx, '#4b32b0', (c) => {
      c.moveTo(0, cy - 10);
      c.quadraticCurveTo(9, cy + 8, 1, cy + 22);
      c.quadraticCurveTo(-8, cy + 6, 0, cy - 10);
    }, 0);
    /* tudung dengan ujung sabit */
    const hy = cy - 23;
    shape(ctx, '#d9c8ff', (c) => {
      c.moveTo(-17, hy + 10);
      c.bezierCurveTo(-26, hy - 22, 14, hy - 30, 20, hy - 5);
      c.quadraticCurveTo(22, hy + 14, 5, hy + 16);
      c.quadraticCurveTo(-8, hy + 15, -17, hy + 10);
    });
    shape(ctx, '#d9c8ff', (c) => {
      c.moveTo(-6, hy - 18);
      c.bezierCurveTo(-22, hy - 36, -42, hy - 22 + w(1) * 0.5, -40, hy - 6 + w(2) * 0.5);
      c.bezierCurveTo(-34, hy - 20, -22, hy - 18, -16, hy - 6);
      c.closePath();
    });
    ellipse(ctx, '#1b1047', 6, hy + 1, 11, 11.5, 0, 2);
    if (p.state === 'hurt') {
      eye(ctx, 3, hy, 3, p, '#fff');
      eye(ctx, 12, hy, 3, p, '#fff');
      ctx.fillStyle = '#ff8fb0';
      ctx.fillRect(2, hy + 6, 11, 2);
    } else {
      const h = p.state === 'idle' && p.t % 3.4 > 3.25 ? 0.6 : p.state === 'skill' ? 5 : 3.8;
      CD.glow(ctx, 8, hy, 12, '#7df9ff', 0.7);
      ellipse(ctx, '#ffffff', 3.5, hy, 2.4, h, 0, 0);
      ellipse(ctx, '#ffffff', 11.5, hy, 2.4, h, 0, 0);
    }
    /* sabit di dahi & tangan roh */
    shape(ctx, '#ffd45e', (c) => {
      c.arc(7, hy - 16, 5, 0.3, 4.4);
      c.quadraticCurveTo(6, hy - 13, 12, hy - 14.5);
    }, 1.5);
    const hand = p.state === 'skill' ? -14 : w(0) * 0.6;
    ellipse(ctx, '#d9c8ff', 23, cy + hand * 0.8, 5.5, 5);
    ellipse(ctx, '#b9a3f5', -22, cy + 2 - hand * 0.4, 4.5, 4);
  }

  const RIGS = { nova, astra, zen, rex, luna };
  const SHEET_ROWS = ['idle', 'run', 'jump', 'slide', 'skill', 'hurt'];
  CD.SHEET = { frame: 160, frames: 8, anchorX: 80, anchorY: 140, rows: SHEET_ROWS };

  /**
   * Gambar karakter dengan kaki di (x, y).
   * pose = { state: 'idle'|'run'|'jump'|'slide'|'skill'|'hurt', t: detik, vy }
   */
  CD.drawCharacter = function (ctx, id, x, y, pose, scale = 1) {
    const sheet = CD.Assets.get('char_' + id);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (sheet) {
      const { frame, frames, anchorX, anchorY } = CD.SHEET;
      const row = Math.max(0, SHEET_ROWS.indexOf(pose.state));
      const col = Math.floor(pose.t * 12) % frames;
      ctx.drawImage(sheet, col * frame, row * frame, frame, frame, -anchorX, -anchorY, frame, frame);
      ctx.restore();
      return;
    }

    let p = pose;
    if (pose.state === 'slide') {
      /* Meluncur: seluruh rig direbahkan & dipipihkan */
      ctx.translate(8, -2);
      if (id === 'zen' || id === 'luna') ctx.scale(1.28, 0.55);
      else {
        ctx.translate(14, -15);
        ctx.scale(1, 0.72);
        ctx.rotate(-1.35);
        ctx.scale(0.82, 0.82);
      }
      p = { ...pose, state: 'jump' };
    } else if (pose.state === 'jump') {
      const k = CD.U.clamp((pose.vy || 0) / 900, -1, 1);
      ctx.translate(0, -30);
      ctx.rotate(k * 0.14);
      ctx.scale(1 - Math.abs(k) * 0.06, 1 + Math.abs(k) * 0.08);
      ctx.translate(0, 30);
    } else if (pose.state === 'hurt') {
      ctx.translate(-4 + Math.sin(pose.t * 50) * 2, 0);
      ctx.rotate(-0.16);
    } else if (pose.state === 'run') {
      ctx.rotate(0.05);
    } else if (pose.state === 'skill') {
      ctx.rotate(0.1);
    }
    (RIGS[id] || nova)(ctx, p);
    ctx.restore();
  };
})();
