/* dunia/kembang-api.js — Festival Kembang Api di game terbang (tiap 250 m) */
// ===== Festival Kembang Api (game terbang): tiap 250 m langit gelap dan kembang api meledak 12 detik =====
const FW_STEP = 250, FW_LEN = 12;
let fw = { time: 0, bursts: [], next: 0, banner: 0, mark: 0 };
const fwReset = () => { fw = { time: 0, bursts: [], next: 0, banner: 0, mark: 0 }; };
const RISE = 0.75, LIFE = 2.7;                          // detik naik, total hidup satu kembang api
let fwScene = false;                                    // true hanya saat latar game terbang digambar
const fwEnv = () => (fw.time > 0 ? Math.min(1, (FW_LEN - fw.time) / 1.5, fw.time / 1.5) : 0);
function fwUpdate(dt) {
  const n = Math.floor(state.score / FW_STEP);
  if (n > fw.mark) { fw.mark = n; fw.time = FW_LEN; fw.banner = 2.4; }
  fw.banner = Math.max(0, fw.banner - dt);
  if (fw.time > 0) {
    fw.time -= dt; fw.next -= dt;
    if (fw.next <= 0) {
      fw.next = 0.5 + Math.random() * 0.55;
      const hue = Math.random() * 360;
      fw.bursts.push({ x: 90 + Math.random() * (WIDTH - 180), y: 40 + Math.random() * 95, age: 0, hue,
        parts: Array.from({ length: 44 }, (_, i) => ({ a: i / 44 * Math.PI * 2 + Math.random() * 0.1, v: (i % 2 ? 98 : 62) + Math.random() * 12 })) });
    }
  }
  for (const b of fw.bursts) b.age += dt;
  fw.bursts = fw.bursts.filter(b => b.age < LIFE);
}
/** Langit malam + kembang api. Dipanggil dari scene() sebelum awan dan rumah, jadi selalu di belakang bangunan */
function fwSky(width) {
  const e = fwEnv();
  if (e <= 0 && !fw.bursts.length) return;
  ctx.fillStyle = `rgba(10,8,52,${0.68 * e})`; ctx.fillRect(0, 0, width, 360);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 40; i++) {                        // bintang muncul bersama malam
    ctx.globalAlpha = e * (0.3 + 0.6 * Math.abs(Math.sin(state.time * 1.4 + i)));
    ctx.fillRect((i * 83) % width, (i * 47) % 170, i % 4 ? 1.4 : 2.2, i % 4 ? 1.4 : 2.2);
  }
  ctx.globalAlpha = 1;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (const b of fw.bursts) {
    if (b.age < RISE) {                                 // roket naik dengan ekor
      const k = 1 - Math.pow(1 - b.age / RISE, 2.2), y = 300 + (b.y - 300) * k;
      for (let s = 0; s < 8; s++) {
        const kk = Math.max(0, k - s * 0.018), yy = 300 + (b.y - 300) * kk;
        ctx.fillStyle = `hsla(${b.hue},90%,75%,${0.55 * (1 - s / 8)})`; ctx.beginPath(); ctx.arc(b.x, yy, 2.4 - s * 0.2, 0, Math.PI * 2); ctx.fill();
      }
      continue;
    }
    const tt = b.age - RISE, fade = Math.pow(Math.max(0, 1 - tt / (LIFE - RISE)), 1.3);
    if (tt < 0.25) {                                    // kilatan saat meledak
      const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 60);
      g.addColorStop(0, `hsla(${b.hue},100%,85%,${0.6 * (1 - tt / 0.25)})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(b.x - 60, b.y - 60, 120, 120);
    }
    const pos = (q, u) => {                             // melambat karena hambatan udara, lalu jatuh pelan
      const d = q.v * (1 - Math.exp(-2.2 * u)) / 2.2 * 2.2;
      return [b.x + Math.cos(q.a) * d, b.y + Math.sin(q.a) * d + 38 * u * u];
    };
    for (const q of b.parts) {
      const [x, y] = pos(q, tt), [px0, py0] = pos(q, Math.max(0, tt - 0.09));
      ctx.strokeStyle = `hsla(${(b.hue + q.a * 18) % 360},95%,72%,${fade * 0.85})`; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = `hsla(${b.hue},100%,88%,${fade * (0.6 + 0.4 * Math.sin(tt * 30 + q.a * 9))})`;
      ctx.beginPath(); ctx.arc(x, y, 1.7, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function fwTint(width, base) {                          // bangunan ikut tampak malam
  const e = fwEnv();
  if (e > 0) { ctx.fillStyle = `rgba(14,10,58,${0.32 * e})`; ctx.fillRect(0, 0, width, base); }
}
const fwBanner = () => {
  if (fw.banner > 0) { ctx.globalAlpha = Math.min(1, fw.banner); drawText('Festival Kembang Api', WIDTH / 2, 72, 24, 'center', '#fff'); ctx.globalAlpha = 1; }
};