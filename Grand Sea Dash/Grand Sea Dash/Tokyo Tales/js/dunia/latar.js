/* dunia/latar.js — pemandangan komplek: rumah, pohon, pipa, awan, tanah, cahaya (bahan gambar utama) */
const poly = (pts, color) => {
  ctx.fillStyle = color; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill();
};
const line = (x1, y1, x2, y2, color, w = 1) => {
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
};
const pane = (x, y, w, h) => {
  rrect(x - 2, y - 2, w + 4, h + 4, 2, '#8a6a55');
  rrect(x, y, w, h, 1, curZ === 1 ? (Math.sin(state.time * 3 + x) > -0.8 ? '#e6d36a' : '#6f6030') : '#9fd0e8');
  poly([[x, y + h], [x + w * 0.5, y], [x + w * 0.75, y], [x + w * 0.2, y + h]], 'rgba(255,255,255,.35)');
  line(x + w / 2, y, x + w / 2, y + h, '#f4efe4', 1.5);
};
function house(x, base, w, h, roof, dark) {
  const wall = ctx.createLinearGradient(x, 0, x + w, 0);
  wall.addColorStop(0, '#fff3d6'); wall.addColorStop(0.7, '#efdfbf'); wall.addColorStop(1, '#c9b48e');
  rrect(x, base - h, w, h, 0, wall);
  casts.push({ x, w, h: h + 20 });
  for (const [y, extra] of [[base - h, 12], [base - h * 0.5, 8]]) {
    poly([[x - extra, y + 4], [x + 14, y - 22], [x + w - 14, y - 22], [x + w + extra, y + 4]], roof);
    for (let i = 1; i < 12; i++) line(x + 14 + (w - 28) * i / 12, y - 21, x - extra + (w + extra * 2) * i / 12, y + 3, dark, 0.8);
    rrect(x - extra, y + 2, w + extra * 2, 4, 2, dark);
    rrect(x - extra + 4, y + 6, w + extra * 2 - 8, 12, 0, 'rgba(70,45,40,.3)');     // bayangan di bawah atap
  }
  pane(x + 14, base - h + 14, 30, 24); pane(x + w - 46, base - h + 14, 30, 24);
  pane(x + 14, base - h * 0.5 + 14, 34, 26);
  rrect(x + w - 40, base - 44, 24, 44, 2, '#a9693f');
  const ao = ctx.createLinearGradient(0, base - 24, 0, base);
  ao.addColorStop(0, 'rgba(60,50,60,0)'); ao.addColorStop(1, 'rgba(60,50,60,.3)');
  ctx.fillStyle = ao; ctx.fillRect(x, base - 24, w, 24);
}
function tree(x, base, s) {
  const bark = ctx.createLinearGradient(x - 6 * s, 0, x + 6 * s, 0);
  bark.addColorStop(0, '#9a6e46'); bark.addColorStop(1, '#5d3f27');
  poly([[x - 5 * s, base], [x - 3 * s, base - 55 * s], [x + 3 * s, base - 55 * s], [x + 6 * s, base]], bark);
  casts.push({ x: x - 22 * s, w: 44 * s, h: 100 * s });
  for (const [dx, dy, r, c] of [[-24, -62, 22, '#4f8f3c'], [24, -62, 22, '#4f8f3c'], [0, -70, 30, '#5fa447'],
    [-18, -84, 20, '#6fb553'], [18, -84, 20, '#6fb553'], [0, -96, 18, '#86c862'], [-8, -90, 9, '#a2d877']]) ball(x + dx * s, base + dy * s, r * s, c, mixColor(c, '#1f4a2c', 0.55));
}
function cloud(x, y, s) {                               // awan lembut tanpa tepi keras
  for (const [dx, dy, r, a] of [[0, 4, 26, 0.55], [28, -8, 34, 0.7], [58, 0, 28, 0.65], [84, 8, 20, 0.5], [40, 8, 30, 0.8]]) {
    const cx = x + dx * s, cy = y + dy * s, rr = r * s * 1.25;
    const g = ctx.createRadialGradient(cx, cy - rr * 0.15, rr * 0.1, cx, cy, rr);
    g.addColorStop(0, `rgba(255,252,244,${a})`); g.addColorStop(0.6, `rgba(255,250,240,${a * 0.55})`); g.addColorStop(1, 'rgba(255,250,240,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
  }
}
function pipe(x, y) {
  const body = ctx.createLinearGradient(0, y - 13, 0, y + 13);
  body.addColorStop(0, '#dde2e4'); body.addColorStop(0.45, '#a1a8ad'); body.addColorStop(1, '#6b7378');
  rrect(x, y - 13, 70, 26, 4, body);
  circle(x, y, 13, '#b4babe'); circle(x, y, 8.5, '#4d5358');
}

const shade = (x, y, rx, ry) => {                 // bayangan lembut di tanah
  ctx.fillStyle = 'rgba(40,45,70,.22)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
};
let curZ = 0;                                       // suasana yang sedang digambar
let casts = [];                                     // benda yang melempar bayangan ke tanah
const ball = (x, y, r, c1, c2) => {                 // bola dengan sisi terang dan gelap
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
};
let orbit = null;                                   // posisi matahari & bulan (game lari)

/** Pemandangan setinggi 360 satuan; base = garis tanah */
function scene(width, base, scroll, z = zone) {
  casts = [];
  const th = THEMES[z];
  curZ = z;
  const g = ctx.createLinearGradient(0, 0, 0, base);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, 360);
  if (z === 1) {                                      // bintang malam festival
    for (let i = 0; i < 60; i++) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(state.time * 1.5 + i));
      circle((i * 97) % width, (i * 53) % (base * 0.6), i % 5 ? 1 : 1.8, '#fff');
    }
    ctx.globalAlpha = 1;
    const mx = width * 0.72;                          // bulan besar yang pucat
    circle(mx, 78, 60, 'rgba(235,235,190,.16)'); circle(mx, 78, 36, '#f6f1c9');
    circle(mx - 11, 70, 6, '#dcd6a8'); circle(mx + 9, 90, 8, '#dcd6a8'); circle(mx + 12, 64, 4, '#dcd6a8');
  }
  if (z === 2) {                                      // matahari besar di atas laut
    circle(width * 0.62, base - 78, 62, 'rgba(255,220,150,.28)'); circle(width * 0.62, base - 78, 40, '#fff1b8');
  }
  if (orbit && z === 0) {                                      // paling belakang: tertutup awan, rumah, dan pohon
    circle(orbit.sunX, orbit.sunY, 34, 'rgba(255,240,170,.35)'); circle(orbit.sunX, orbit.sunY, 23, '#ffe680');
    circle(WIDTH - orbit.sunX, 520 - orbit.sunY, 19, '#fffbe0');
  }
  if (fwScene) fwSky(width);
  if (z !== 1) for (let i = -1; i * 330 < width + 330; i++) cloud(i * 330 + 60 - wrapX(scroll * 0.15, 330), 70 + (i & 1) * 40, i & 1 ? 0.8 : 1.15);
  if (z !== 2) for (let i = -1, off = wrapX(scroll * 0.4, 90); i * 90 < width + 90; i++) {      // rumah jauh
    const x = i * 90 - off;
    rrect(x, base - 100, 70, 60, 0, '#d5dde0');
    poly([[x - 6, base - 98], [x + 35, base - 126], [x + 76, base - 98]], '#8fa9bd');
  }
  const off = wrapX(scroll, 760);
  if (z === 2) sea(width, base, scroll);
  for (let o = -off; o < width + 100; o += 760) {
    if (z === 2) { palms(o, base); continue; }
    house(o + 20, base - 22, 150, 140, '#c8664a', '#9c4634');
    house(o + 430, base - 30, 130, 118, '#5d7fa8', '#42607f');
    rrect(o - 5, base - 54, 770, 54, 0, '#cfc9bb'); rrect(o - 5, base - 58, 770, 7, 2, '#b4ad9d');   // tembok
    for (let r = 0; r < 3; r++) {
      line(o, base - 36 + r * 16, o + 760, base - 36 + r * 16, '#b9b2a2');
      for (let x = (r % 2) * 18; x < 760; x += 36) line(o + x, base - 52 + r * 16, o + x, base - 36 + r * 16, '#b9b2a2');
    }
    rrect(o - 5, base - 51, 770, 7, 0, 'rgba(40,45,70,.18)');
    shade(o + 232, base, 52, 8); shade(o + 620, base, 46, 7); shade(o + 306, base, 18, 4); shade(o + 380, base, 52, 7);
    (z === 1 ? deadTree : tree)(o + 220, base, 1.15); (z === 1 ? deadTree : tree)(o + 610, base, 1);
    rrect(o + 292, base - 230, 9, 230, 3, '#8d8f8c');                              // tiang listrik
    for (const y of [222, 206]) { rrect(o + 272, base - y, 50, 4, 2, '#6d6f6c'); }
    for (const y of [220, 204]) {
      ctx.strokeStyle = 'rgba(60,60,70,.55)'; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(o + 296, base - y); ctx.quadraticCurveTo(o + 676, base - y + 40, o + 1056, base - y); ctx.stroke();
    }
    pipe(o + 345, base - 13); pipe(o + 372, base - 13); pipe(o + 358, base - 35);
  }
  if (fwScene) fwTint(width, base);
  if (z === 1) fog(width, base, scroll);
  if (th.tint) { ctx.fillStyle = th.tint; ctx.fillRect(0, 0, width, base); }
  if (z === 1) bats(width);
}
function ground(width, y, scroll, z = zone) {
  const gc = THEMES[z].ground;
  rrect(0, y, width, 360 - y, 0, gc[0]);
  rrect(0, y, width, 9, 0, gc[1]); rrect(0, y + 38, width, 360 - y - 38, 0, gc[2]);
  rrect(0, y + 36, width, 7, 0, gc[3]);
  for (let x = -wrapX(scroll, 46); x < width; x += 46) {
    triangle(x, y + 2, x + 4, y - 6, x + 8, y + 2, gc[3]);
    rrect(x + 8, y + 20, 12, 4, 2, gc[4]); rrect(x + 4, y + 48, 38, 12, 3, gc[5]);
  }
  for (const c of casts) {                              // bayangan panjang jatuh ke tanah
    const len = Math.min(46, c.h * 0.3), lean = c.h * 0.32;
    const sg = ctx.createLinearGradient(0, y, 0, y + len);
    sg.addColorStop(0, 'rgba(35,38,75,.5)'); sg.addColorStop(1, 'rgba(35,38,75,0)');
    poly([[c.x, y], [c.x + c.w, y], [c.x + c.w + lean, y + len], [c.x + lean, y + len]], sg);
  }
  const ao = ctx.createLinearGradient(0, y, 0, y + 16);
  ao.addColorStop(0, 'rgba(30,30,60,.3)'); ao.addColorStop(1, 'rgba(30,30,60,0)');
  ctx.fillStyle = ao; ctx.fillRect(0, y, width, 16);
}

/** Berkas cahaya miring dan tepi layar yang sedikit gelap: memberi kesan ruang */
function lighting() {
  ctx.fillStyle = 'rgba(255,246,210,.07)';
  for (let i = 0; i < 3; i++) {
    const x = i * 230 + 40; ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 70, 0); ctx.lineTo(x - 90, HEIGHT); ctx.lineTo(x - 170, HEIGHT); ctx.fill();
  }
  const v = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.55, HEIGHT * 0.45, WIDTH / 2, HEIGHT * 0.55, HEIGHT);
  v.addColorStop(0, 'rgba(20,20,60,0)'); v.addColorStop(1, 'rgba(20,20,60,.3)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, WIDTH, HEIGHT);
}