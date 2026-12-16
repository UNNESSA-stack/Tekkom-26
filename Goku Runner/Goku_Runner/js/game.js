const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height, GROUND = 250;

// ---------- Asset ----------
const img = {};
['player','slide','thorn','bird','rock','cloud','awan','chichi','hug'].forEach(k => {
  img[k] = new Image(); img[k].src = 'assets/' + k + '.svg';
});
const PW = 44, PH = 50;                               // ukuran MC berdiri
const SW = 56, SH = 24;                               // ukuran MC saat slide

// ---------- Efek suara ----------
let soundOn = true, audio, masterVolume = 0.5;
function getAudio() {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  return audio;
}
function beep(freq, dur, type='square') {
  if (!soundOn) return;
  const ac = getAudio();
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.12 * masterVolume, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}

// ---------- State ----------
let player, obstacles, items, clouds, speed, score, hi, state, frame, nextGap;
let fly, grace, itemCd, slide, slideCd, lastMile, ducking = false;
let end = null, death = null, groundX = 0, failures = 0;                  // ending (10000 poin)
const END_SCORE = 10000;
hi = 0;

function reset() {
  player = { x: 60, y: GROUND - PH, w: PW, h: PH, vy: 0 };
  obstacles = []; items = []; clouds = [{x:200,y:60},{x:550,y:90}];
  fly = 0; grace = 0; slide = 0; slideCd = 0; lastMile = 0;
  itemCd = 900 + Math.random() * 900;
  speed = 7; score = 0; frame = 0; nextGap = 70; state = 'play';
  end = null; death = null; groundX = 0;
}
reset(); state = 'start';
const mainMenu = document.getElementById('mainMenu');
const settingsPanel = document.getElementById('settingsPanel');
const gameOverPanel = document.getElementById('gameOverPanel');
const volumeSlider = document.getElementById('volume');
const volumeValue = document.getElementById('volumeValue');
function showMenu(){
  mainMenu.classList.remove('hidden');
  settingsPanel.classList.add('hidden');
  gameOverPanel.classList.add('hidden');
  state='start';
}
document.getElementById('playBtn').addEventListener('click', () => { mainMenu.classList.add('hidden'); settingsPanel.classList.add('hidden'); gameOverPanel.classList.add('hidden'); reset(); });
document.getElementById('settingsBtn').addEventListener('click', () => { mainMenu.classList.add('hidden'); settingsPanel.classList.remove('hidden'); });
document.getElementById('backBtn').addEventListener('click', showMenu);
document.getElementById('retryBtn').addEventListener('click', () => {
  gameOverPanel.classList.add('hidden');
  reset();
});
document.getElementById('gameOverMenuBtn').addEventListener('click', showMenu);
volumeSlider.addEventListener('input', () => { masterVolume=Number(volumeSlider.value)/100; volumeValue.textContent=volumeSlider.value+'%'; });


const onGround = () => player.y + player.h >= GROUND - 0.5;

// ---------- Input ----------
const canRestartEnding = () => end && end.phase === 'done' && end.doneT > 90;
function jump() {
  if (state === 'ending') { if (canRestartEnding()) reset(); return; }
  if (state !== 'play') {
    if (state === 'start') { mainMenu.classList.add('hidden'); reset(); }
    else if (state === 'over') { gameOverPanel.classList.add('hidden'); reset(); }
    return;
  }
  if (onGround()) {
    slide = 0; player.w = PW; player.h = PH; player.y = GROUND - PH;
    player.vy = -13; beep(520, 0.1);
  }
}
function startSlide() {                       // meluncur di tanah
  if (state === 'play' && fly <= 0 && slide <= 0 && slideCd <= 0 && onGround()) {
    slide = 38; beep(200, 0.12, 'sawtooth');
  }
}
addEventListener('keydown', e => {
  if (['Space','ArrowUp','KeyW'].includes(e.code)) {
    e.preventDefault();
    if (!(e.repeat && state !== 'play')) jump();
  }
  if (['ArrowDown','KeyS'].includes(e.code)) {
    e.preventDefault(); ducking = true;
    if (!e.repeat) startSlide();
  }
  if (e.code === 'Enter' && (state === 'over' || (state === 'ending' && canRestartEnding()))) {
    gameOverPanel.classList.add('hidden');
    reset();
  }
});
addEventListener('keyup', e => { if (['ArrowDown','KeyS'].includes(e.code)) ducking = false; });

let startY = 0;                               // sentuh: tap = lompat, swipe bawah = slide
canvas.addEventListener('pointerdown', e => { startY = e.clientY; });
canvas.addEventListener('pointerup', e => {
  if (state === 'play' && e.clientY - startY > 25) startSlide(); else jump();
});

// ---------- Rintangan ----------
function spawn() {
  const r = Math.random(); let o, extra = 0;
  if (score < 150 || r < 0.28) {                       // kaktus tunggal (kecil/besar)
    const big = Math.random() < 0.4;
    o = { type:'cactus', n:1, w: big ? 40 : 30, h: big ? 72 : 50 };
  } else if (r < 0.45) {                               // kaktus berkelompok 2-3
    const n = Math.random() < 0.5 ? 2 : 3;
    o = { type:'cactus', n, w: n * 30, h: 50 };
  } else if (r < 0.63) {                               // Ki Blast rendah -> harus SLIDE
    o = { type:'blast', w:38, h:30, y:GROUND-63, k:0.15 };
  } else if (r < 0.77) {                               // Ki Blast tinggi -> atur waktu lompatan
    o = { type:'blast', w:38, h:30, y:GROUND-98, k:0.3 };
  } else if (score > 250) {                            // BARU: batu berduri memantul
    o = { type:'rock', w:36, h:36, k:0.25 }; extra = 12;
  } else {
    o = { type:'cactus', n:1, w:30, h:50 };
  }
  o.x = W; o.t = Math.random() * 10; o.k = o.k || 0;
  if (o.y === undefined) o.y = GROUND - o.h;
  obstacles.push(o);
  nextGap = 42 + Math.random() * 50 + extra;           // jarak acak
}

function hit(a, b) {                                   // AABB + hitbox diperkecil 6px
  const m = 6;
  return a.x+m < b.x+b.w-m && a.x+a.w-m > b.x+m &&
         a.y+m < b.y+b.h-m && a.y+a.h-m > b.y+m;
}

// ---------- Update ----------
function update(dt) {
  frame += dt;
  speed = Math.min(18, speed + 0.003 * dt);
  score += speed * dt * 0.1;
  groundX += speed * 0.5 * dt;

  if (fly > 0) {                                       // mode terbang (Awan Emas)
    fly -= dt; slide = 0; player.w = PW; player.h = PH; player.vy = 0;
    const target = GROUND - player.h - 120 + Math.sin(frame * 0.1) * 6;
    player.y += (target - player.y) * 0.12 * dt;
    if (fly <= 0) grace = 50;
  } else {
    grace = Math.max(0, grace - dt);
    slideCd = Math.max(0, slideCd - dt);
    if (slide > 0) { slide -= dt; if (slide <= 0) slideCd = 10; }
    if (onGround() && player.vy >= 0) {                // di tanah: kaki selalu menapak
      const sl = slide > 0;
      player.w = sl ? SW : PW; player.h = sl ? SH : PH;
      player.y = GROUND - player.h; player.vy = 0;
    } else {                                           // di udara
      player.vy += 0.65 * dt;
      if (ducking) player.vy += 1.2 * dt;              // turun cepat
      player.y += player.vy * dt;
      if (player.y + player.h > GROUND) { player.y = GROUND - player.h; player.vy = 0; }
    }
  }

  // Awan Emas (jarang: tiap ~20-40 detik)
  itemCd -= dt;
  if (itemCd <= 0) {
    items.push({ x: W, y: GROUND - 100 - Math.random() * 20, w: 56, h: 30 });
    itemCd = 1200 + Math.random() * 1200;
  }
  items.forEach(i => i.x -= speed * dt);
  items = items.filter(i => {
    if (fly <= 0 && hit(player, i)) { fly = 300; beep(660, 0.15, 'triangle'); return false; }
    return i.x + i.w > 0;
  });

  // rintangan
  nextGap -= dt;
  if (nextGap <= 0) spawn();
  obstacles.forEach(o => {
    o.x -= speed * (1 + o.k) * dt; o.t += dt;
    if (o.type === 'rock') o.y = GROUND - o.h - Math.abs(Math.sin(o.t * 0.07)) * 85;  // memantul
  });
  obstacles = obstacles.filter(o => o.x + o.w > 0);
  clouds.forEach(c => { c.x -= speed * 0.2 * dt; if (c.x < -80) { c.x = W + 20; c.y = 30 + Math.random()*80; } });

  if (score >= END_SCORE) { startEnding(); return; }   // capai 10000 -> ending

  if (fly <= 0 && grace <= 0) {
    const collided = obstacles.find(o => hit(player, o));
    if (collided) {
      state = 'dying';
      death = { type: collided.type, t: 0, x: player.x, y: player.y, angle: 0 };
      failures++;
      beep(150, 0.4, 'sawtooth');
      if (score > hi) { hi = Math.floor(score); }
    }
  }
  const mile = Math.floor(score / 100);
  if (mile > lastMile) { lastMile = mile; beep(880, 0.08); }
}


// ---------- Animasi kalah sesuai jenis rintangan ----------
function updateDeath(dt) {
  if (!death) return;
  death.t += dt;
  if (death.type === 'cactus') death.angle += 0.18 * dt;
  else if (death.type === 'rock') death.angle += 0.28 * dt;
  else death.angle += 0.12 * dt;
  if (death.t > 52) {
    state = 'over';
    gameOverPanel.classList.remove('hidden');
  }
}

// ---------- Ending (10000 poin) ----------
function jingle(notes, step, type='triangle') {
  notes.forEach((f, i) => setTimeout(() => beep(f, 0.18, type), i * step));
}
function startEnding() {
  state = 'ending'; score = END_SCORE;
  if (score > hi) { hi = END_SCORE; }
  fly = 0; grace = 0; slide = 0; slideCd = 0; obstacles = []; items = [];
  player.w = PW; player.h = PH;
  end = { t: 0, phase: 'walk', cx: W + 40, hugT: 0, doneT: 0, hx: 0, hearts: [], pWalk: false };
  jingle([784, 988, 1175], 120);
}
function updateEnding(dt) {
  end.t += dt;
  speed = Math.max(0, speed - 0.25 * dt);               // lari melambat
  groundX += speed * 0.5 * dt;
  frame += dt;
  clouds.forEach(c => { c.x -= (0.3 + speed * 0.2) * dt; if (c.x < -80) { c.x = W + 20; c.y = 30 + Math.random() * 80; } });

  if (!onGround() || player.vy < 0) {                  // mendarat dulu kalau masih di udara
    player.vy += 0.65 * dt; player.y += player.vy * dt;
    if (player.y + player.h > GROUND) { player.y = GROUND - player.h; player.vy = 0; }
  } else { player.y = GROUND - player.h; player.vy = 0; }

  if (end.phase === 'walk') {
    if (end.t > 60) end.cx -= 2.4 * dt;                // Chi-Chi muncul dari kanan
    end.pWalk = end.t > 80 && speed <= 0.01;
    if (end.pWalk) player.x += 1.6 * dt;               // MC berjalan menghampiri
    if (end.cx - (player.x + player.w) <= 4) {         // bertemu -> berpelukan
      end.phase = 'hug'; end.hugT = 0; end.pWalk = false;
      end.hx = ((player.x + player.w) + end.cx) / 2;
      jingle([523, 659, 784, 1047], 140);
    }
  } else {
    end.hugT += dt;
    if (end.phase === 'hug' && Math.floor(end.hugT / 8) !== Math.floor((end.hugT - dt) / 8))
      end.hearts.push({ x: end.hx - 25 + Math.random() * 50, y: GROUND - 55, v: 0.6 + Math.random() * 0.6, s: 14 + Math.random() * 14 });
    end.hearts.forEach(h => { h.y -= h.v * dt; });
    end.hearts = end.hearts.filter(h => h.y > -20);
    if (end.phase === 'hug' && end.hugT > 240) { end.phase = 'done'; end.doneT = 0; jingle([523, 659, 784, 1047, 1319], 160); }
    if (end.phase === 'done') end.doneT += dt;
  }
}
function bubble(text, cx, y, fg) {                      // balon dialog sederhana
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 20, x = Math.max(4, Math.min(W - w - 4, cx - w / 2));
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#333'; ctx.lineWidth = 2;
  ctx.fillRect(x, y - 26, w, 26); ctx.strokeRect(x, y - 26, w, 26);
  ctx.beginPath(); ctx.moveTo(cx - 5, y); ctx.lineTo(cx, y + 8); ctx.lineTo(cx + 5, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#222'; ctx.fillText(text, x + w / 2, y - 8);
  ctx.lineWidth = 1;
}
function drawEnding(fg) {
  if (end.phase === 'walk') {
    const bob = Math.sin(frame * 0.5) * 2;
    ctx.drawImage(img.chichi, end.cx, GROUND - 50 + (end.t > 60 ? bob : 0), 44, 50);
    const gap = end.cx - (player.x + player.w);
    if (gap < 330 && gap > 170) bubble('Chi-Chi...?', player.x + 22, player.y - 12, fg);
    else if (gap <= 170) bubble('Kamu akhirnya datang!', end.cx + 22, GROUND - 62, fg);
  } else {
    const t = end.hugT, sq = 1 + Math.sin(t * 0.12) * 0.015;
    ctx.drawImage(img.hug, end.hx - 40, GROUND - 50 * sq - 0, 80, 50 * sq);
    end.hearts.forEach(h => {
      ctx.globalAlpha = Math.max(0, Math.min(1, h.y / 120));
      ctx.fillStyle = '#ff4d6d'; ctx.font = h.s + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('♥', h.x, h.y); ctx.globalAlpha = 1;
    });
    if (t > 20 && end.phase === 'hug') {
      ctx.globalAlpha = Math.min(1, (t - 20) / 30);
      ctx.fillStyle = fg; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Akhirnya kita bertemu lagi... ♥', W / 2, 110);
      ctx.globalAlpha = 1;
    }
    if (end.phase === 'done') {
      const a = Math.min(1, end.doneT / 60);
      ctx.fillStyle = 'rgba(15,10,30,' + (0.6 * a) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = 'bold 56px sans-serif'; ctx.fillText('TAMAT', W / 2, 105);
      ctx.font = '20px sans-serif'; ctx.fillText('Goku dan Chi-Chi akhirnya bertemu!  Skor akhir: ' + END_SCORE, W / 2, 145);
      if (end.doneT > 90) { ctx.font = '16px sans-serif'; ctx.fillText('Tekan Enter / tap untuk main lagi', W / 2, 180); }
      ctx.globalAlpha = 1;
    }
  }
}

// ---------- Latar lembah pegunungan ----------
function drawMountainPath() {
  // Langit pagi yang cerah: perjalanan Goku menuju tempat Chi-Chi.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#79c9ed'); sky.addColorStop(0.62, '#d7f0d0'); sky.addColorStop(1, '#a9d18d');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Matahari lembut di balik awan.
  ctx.fillStyle = 'rgba(255,245,176,.22)'; ctx.beginPath(); ctx.arc(660, 66, 62, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#fff1b5'; ctx.beginPath(); ctx.arc(660, 66, 25, 0, Math.PI*2); ctx.fill();

  // Pegunungan hijau dan puncak batu di kejauhan.
  ctx.fillStyle = '#789b83'; ctx.beginPath();
  ctx.moveTo(0,178); ctx.lineTo(90,88); ctx.lineTo(160,158); ctx.lineTo(270,72); ctx.lineTo(365,165);
  ctx.lineTo(485,92); ctx.lineTo(580,160); ctx.lineTo(700,82); ctx.lineTo(800,155);
  ctx.lineTo(800,GROUND); ctx.lineTo(0,GROUND); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#527b62'; ctx.beginPath();
  ctx.moveTo(0,194); ctx.quadraticCurveTo(170,130,330,190); ctx.quadraticCurveTo(520,115,800,185);
  ctx.lineTo(800,GROUND); ctx.lineTo(0,GROUND); ctx.closePath(); ctx.fill();

  // Jalur tanah berkelok di kaki lembah.
  ctx.fillStyle = '#b98a59'; ctx.beginPath(); ctx.moveTo(0,210);
  ctx.quadraticCurveTo(180,175,340,210); ctx.quadraticCurveTo(560,245,800,198);
  ctx.lineTo(800,GROUND); ctx.lineTo(0,GROUND); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d0a16b'; ctx.beginPath(); ctx.moveTo(0,225);
  ctx.quadraticCurveTo(210,195,390,228); ctx.quadraticCurveTo(600,255,800,218);
  ctx.lineTo(800,GROUND); ctx.lineTo(0,GROUND); ctx.closePath(); ctx.fill();

  // Pepohonan kecil dan semak di sepanjang jalur.
  for (let i=0;i<10;i++) {
    const x=(i*97+28)%W, y=174+(i%3)*12, h=18+(i%3)*5;
    ctx.fillStyle='#76543b'; ctx.fillRect(x-2,y,4,13);
    ctx.fillStyle=i%2?'#39764a':'#4d8b50';
    ctx.beginPath(); ctx.arc(x,y-5,h*.55,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x-7,y+1,h*.35,0,Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+7,y+1,h*.35,0,Math.PI*2); ctx.fill();
  }
}


// ---------- Gambar ----------
function draw() {
  const night = Math.floor(score / 500) % 2 === 1;
  drawMountainPath();
  const fg = '#eaf6ff';

  clouds.forEach(c => ctx.drawImage(img.cloud, c.x, c.y, 70, 30));

  ctx.fillStyle = '#8b6848'; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.fillStyle = '#6b9b54'; ctx.fillRect(0, GROUND, W, 5);
  for (let i = 0; i < 24; i++) {
    const x = ((i * 73 - groundX) % (W + 73) + W + 73) % (W + 73);
    ctx.fillStyle = i % 2 ? '#6e5139' : '#b58b5e';
    ctx.fillRect(x, GROUND + 10 + (i % 4) * 8, 10 + (i % 3) * 3, 2);
  }

  items.forEach(i => ctx.drawImage(img.awan, i.x, i.y + Math.sin(frame * 0.15) * 4, i.w, i.h));
  if (fly > 0 && (fly > 60 || Math.floor(frame / 5) % 2))
    ctx.drawImage(img.awan, player.x - 8, player.y + player.h - 10, 60, 30);

  const hugging = state === 'ending' && end.phase !== 'walk';
  ctx.globalAlpha = grace > 0 ? 0.5 : 1;
  if (state === 'over') {
    // Karakter disembunyikan setelah animasi kalah selesai.
  }
  else if (state === 'dying' && death) {
    const t = death.t, fade = Math.max(0.15, 1 - t/65);
    ctx.save();
    let dx = 0, dy = 0, rot = death.angle;
    if (death.type === 'cactus') { dx = Math.sin(t*.25)*10; dy = -Math.sin(Math.min(t/18,1)*Math.PI)*22; }
    else if (death.type === 'rock') { dx = t*.65; dy = Math.sin(t*.22)*7; }
    else { dx = t*1.15; dy = -Math.sin(t*.18)*9; }
    ctx.globalAlpha = fade;
    ctx.translate(player.x + player.w/2 + dx, player.y + player.h/2 + dy);
    ctx.rotate(rot);
    ctx.drawImage(img.player, -player.w/2, -player.h/2, player.w, player.h);
    ctx.restore();
    // Efek visual berbeda untuk tiap benturan, tanpa detail grafis.
    ctx.save();
    if (death.type === 'blast') {
      ctx.strokeStyle = `rgba(100,225,255,${fade})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(player.x+player.w/2+dx, player.y+player.h/2+dy, 8+t*1.2, 0, Math.PI*2); ctx.stroke();
    } else if (death.type === 'rock') {
      ctx.fillStyle = `rgba(180,180,180,${fade})`;
      for(let i=0;i<5;i++){ const a=i*1.25+t*.08; ctx.beginPath(); ctx.arc(player.x+22+Math.cos(a)*(12+t*.7),player.y+25+Math.sin(a)*(8+t*.5),3,0,Math.PI*2); ctx.fill(); }
    } else {
      ctx.fillStyle = `rgba(255,205,80,${fade})`;
      for(let i=0;i<5;i++){ const a=i*1.26+t*.05; const x=player.x+22+Math.cos(a)*(15+t*.3), y=player.y+22+Math.sin(a)*(12+t*.3); ctx.fillRect(x,y,4,4); }
    }
    ctx.restore();
  }
  else if (hugging) { /* pemain digambar di sprite pelukan */ }
  else if (slide > 0 && fly <= 0) {
    ctx.fillStyle = fg;                                // debu saat slide
    for (let i = 0; i < 3; i++) ctx.fillRect(player.x - 10 - i * 12, GROUND - 5 - i * 3, 9, 2);
    ctx.drawImage(img.slide, player.x, player.y, 56, 24);
  } else {
    const bob = ((state === 'play' && fly <= 0 && onGround()) || (state === 'ending' && end.pWalk)) ? Math.sin(frame * 0.5) * 2 : 0;
    ctx.drawImage(img.player, player.x, player.y + bob, 44, 50);
  }
  ctx.globalAlpha = 1;

  obstacles.forEach(o => {
    if (o.type === 'cactus') {
      for (let i = 0; i < o.n; i++) ctx.drawImage(img.thorn, o.x + i * 30, o.y, o.w / o.n, o.h);
    } else if (o.type === 'blast') {
      // Bola energi Ki: inti terang dengan aura dan cincin berdenyut.
      const pulse = 1 + Math.sin(frame * 0.45) * 0.10;
      const cx = o.x + o.w/2, cy = o.y + o.h/2 + Math.sin(frame * 0.3) * 2;
      ctx.save();
      ctx.shadowBlur = 18; ctx.shadowColor = '#42d9ff';
      const aura = ctx.createRadialGradient(cx,cy,2,cx,cy,19*pulse);
      aura.addColorStop(0,'rgba(255,255,255,1)');
      aura.addColorStop(0.28,'rgba(108,238,255,.95)');
      aura.addColorStop(0.7,'rgba(30,126,255,.72)');
      aura.addColorStop(1,'rgba(30,126,255,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(cx,cy,19*pulse,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = 'rgba(190,250,255,.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx,cy,20*pulse,10*pulse,frame*.08,0,Math.PI*2); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx,cy,5*pulse,0,Math.PI*2); ctx.fill();
      ctx.restore();
    } else {
      ctx.save(); ctx.translate(o.x + o.w/2, o.y + o.h/2); ctx.rotate(-o.t * 0.15);
      ctx.drawImage(img.rock, -o.w/2, -o.h/2, o.w, o.h); ctx.restore();
    }
  });

  if (state === 'ending') drawEnding(fg);

  ctx.fillStyle = fg; ctx.font = 'bold 20px monospace'; ctx.textAlign = 'right';
  ctx.fillText('HI ' + String(hi).padStart(5,'0') + '  SCORE ' + String(Math.floor(score)).padStart(5,'0'), W - 15, 30);
  ctx.textAlign='left'; ctx.font='bold 14px monospace'; ctx.fillText('TOTAL GAGAL: ' + failures, 15, 25);

  if (fly > 0) {
    ctx.fillStyle = '#ffb703'; ctx.fillRect(15, 38, 120 * fly / 300, 8);
    ctx.strokeStyle = fg; ctx.strokeRect(15, 38, 120, 8);
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('AWAN EMAS', 15, 30);
  }

  ctx.fillStyle = fg; ctx.textAlign = 'center';
  if (state === 'start') {
    ctx.font = 'bold 28px sans-serif'; ctx.fillText('Bantu Goku menemui Chi-Chi!', W/2, 130);
    ctx.font = '16px sans-serif'; ctx.fillText('↑ lompat  |  ↓ slide', W/2, 162);
  } else if (state === 'dying') {
    ctx.font = 'bold 28px sans-serif'; ctx.fillText(
      death && death.type === 'cactus' ? 'TERKENA DURI!' : death && death.type === 'rock' ? 'TERHANTAM BATU!' : 'TERKENA KI BLAST!',
      W/2, 125);
  } else if (state === 'over') {
    ctx.font = 'bold 36px sans-serif'; ctx.fillText('GAME OVER', W/2, 125);
    ctx.font = '18px sans-serif'; ctx.fillText('Total gagal: ' + failures + '  |  Tekan Enter untuk coba lagi', W/2, 160);
  }
}

// ---------- Game loop ----------
let last = 0;
function loop(t) {
  const dt = Math.min((t - last) / 16.67, 3); last = t;
  if (state === 'play') update(dt);
  else if (state === 'dying') updateDeath(dt);
  else if (state === 'ending') updateEnding(dt);
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
