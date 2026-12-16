(function(){
'use strict';
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=960,H=480,GY=418,G=3600,JV=1200,DX=70,TAU=Math.PI*2;
function resize(){const d=Math.min(window.devicePixelRatio||1,2);cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);}
resize();window.addEventListener('resize',resize);

// ---- Aset gambar (folder image/) ----
const A={karakter:[],bg:{}};let total=0,loaded=0;
function img(src){total++;const i=new Image();i.onload=i.onerror=()=>{loaded++;};i.src=src;return i;}
for(let i=1;i<=8;i++)A.karakter.push(img('image/karakter/run'+i+'.png'));
A.coin=img('image/coin/coin.png');
A.box=img('image/obstacle/redbox.png');
A.boom=img('image/effect/explode.png');
A.bg.sky=img('image/background/cyberpunk-sky.png');
A.bg.mid=img('image/background/cyberpunk-mid.png');
A.bg.ground=img('image/background/cyberpunk-ground.png');
A.bg.fg=img('image/background/cyberpunk-foreground.png');
const ok=i=>i&&i.complete&&i.naturalWidth>0;

// ---- Suara (Web Audio, tanpa file) ----
const AC=window.AudioContext||window.webkitAudioContext;
let ac=null,muted=false;
try{muted=localStorage.getItem('karakter-mute')==='1';}catch(e){}
function audioInit(){
  if(!ac&&AC){try{ac=new AC();}catch(e){}}
  if(ac&&ac.state!=='running'){
    try{ac.resume();}catch(e){}
    try{
      const b=ac.createBuffer(1,1,22050),n=ac.createBufferSource();
      n.buffer=b;n.connect(ac.destination);n.start(0);
    }catch(e){}
  }
}
['pointerup','touchend','click','keydown'].forEach(n=>window.addEventListener(n,audioInit,true));
function toggleMute(){
  muted=!muted;
  try{localStorage.setItem('karakter-mute',muted?'1':'0');}catch(e){}
}
function tone(f1,f2,dur,type,vol,delay){
  if(!ac||muted)return;
  if(ac.state!=='running'){ac.resume().then(()=>tone(f1,f2,dur,type,vol,delay)).catch(()=>{});return;}
  type=type||'square';vol=vol||0.15;
  const t=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();
  o.type=type;
  o.frequency.setValueAtTime(f1,t);
  o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(vol,t);
  g.gain.exponentialRampToValueAtTime(0.001,t+dur);
  o.connect(g);g.connect(ac.destination);
  o.start(t);o.stop(t+dur);
}
const SOUND_FILES={
  jump:'sound/jump.wav',
  coin:'sound/coin.wav',
  over:'sound/gameover.wav',
  pause:'sound/pause.wav',
  hi:'sound/newrecord.wav'
};
const SFX_VOLUME={jump:0.1,coin:0.2,over:0.4,pause:0.3,hi:0.4};
const BEEP={
  jump:()=>tone(300,700,0.15),
  coin:()=>{tone(988,988,0.08);tone(1319,1319,0.15,'square',0.15,0.07);},
  over:()=>tone(400,50,0.5,'sawtooth',0.2),
  pause:()=>tone(600,450,0.08,'triangle',0.15),
  hi:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,0.12,'square',0.12,i*0.1));}
};
const snd={},sfx={};
Object.keys(SOUND_FILES).forEach(k=>{
  const a=new Audio();a.preload='auto';a.volume=SFX_VOLUME[k];
  a.addEventListener('error',()=>{a.failed=true;});
  a.src=SOUND_FILES[k];snd[k]=a;
  sfx[k]=()=>{
    if(muted)return;
    if(a.failed){BEEP[k]();return;}
    const c=a.cloneNode();c.volume=a.volume;
    c.play().catch(()=>{});
  };
});

// ---- Musik latar (BGM) ----
const BGM_FILE='sound/bgm.mp3';
const bgm=new Audio(BGM_FILE);
bgm.loop=true;
bgm.volume=1;
bgm.preload='auto';
function syncBgm(){
  if(S==='run'&&!muted){if(bgm.paused)bgm.play().catch(()=>{});}
  else{
    if(!bgm.paused)bgm.pause();
    if((S==='over'||S==='ready')&&bgm.currentTime>0)bgm.currentTime=0;
  }
}

// ---- Tema warna atmosfer & partikel cahaya ----
// ---- Peta bergantian otomatis ----
// Satu map berganti setiap 400 skor. Map selain Cyber City digambar langsung
// dengan Canvas, jadi tidak membutuhkan file gambar tambahan.
const MAPS=[
  {name:'CYBER CITY',kind:'city',tint:'rgba(56,189,248,0.08)',particle:'#38bdf8'},
  {name:'FOREST',kind:'forest',tint:'rgba(34,197,94,0.07)',particle:'#86efac'},
  {name:'DESERT',kind:'desert',tint:'rgba(251,191,36,0.08)',particle:'#fde68a'},
  {name:'SNOW',kind:'snow',tint:'rgba(125,211,252,0.08)',particle:'#e0f2fe'}
];
const MAP_SCORE_INTERVAL=400;
const particles=Array.from({length:28},()=>({
  x:Math.random()*W,
  y:40+Math.random()*(GY-60),
  r:1.5+Math.random()*2.5,
  vx:20+Math.random()*45,
  vy:(Math.random()-0.5)*18,
  a:0.35+Math.random()*0.55
}));

let hi=0;try{hi=parseInt(localStorage.getItem('karakter-hi')||'0',10)||0;}catch(e){}
const rnd=(a,b)=>a+Math.random()*(b-a);
let S='ready',D,obs,coins,speed,dist,score,coinCount,nextSpawn,t0,overAt=0,newHi=false;
let jumpHeld=false,duckHeld=false,jumpBuf=0,boom={t:-1,x:0,y:0},curBg=0,prevBg=0,fade=1;
// ---- Obstacle tambahan + event tanah merekah (tambahan, sistem lama dipertahankan) ----
let nextCrackScore=280,crackDebris=[],crackWarning=0,cameraShake=0;
const EXTRA_OBSTACLE_MIN_SCORE=120;

function reset(){
  D={z:0,vz:0,duck:false,anim:0};obs=[];coins=[];speed=420;dist=0;score=0;coinCount=0;
  nextSpawn=700;t0=0;newHi=false;boom.t=-1;curBg=0;prevBg=0;fade=1;
  // Reset khusus fitur tambahan. Map, BGM, skor, dan kontrol lama tetap sama.
  nextCrackScore=280;crackDebris=[];crackWarning=0;cameraShake=0;
}
reset();
function start(){if(loaded<total)return;audioInit();reset();S='run';}
function gameOver(){
  S='over';overAt=performance.now();sfx.over();
  boom={t:0,x:DX+55,y:GY-45-D.z};
  const m=Math.floor(score);
  if(m>hi){hi=m;newHi=true;setTimeout(sfx.hi,700);try{localStorage.setItem('karakter-hi',String(hi));}catch(e){}}
}
function togglePause(){if(S==='run'){S='pause';sfx.pause();}else if(S==='pause'){S='run';sfx.pause();}}
const canRestart=()=>performance.now()-overAt>500;
function press(){
  audioInit();
  if(S==='ready'){if(loaded<total)return;start();jumpBuf=0.12;}
  else if(S==='over'){if(canRestart())start();}
  else if(S==='pause'){S='run';sfx.pause();}
  else jumpBuf=0.12;
  jumpHeld=true;
}
window.addEventListener('keydown',e=>{
  const k=e.code;
  if(k==='Space'||k==='ArrowUp'||k==='KeyW'){e.preventDefault();if(!e.repeat)press();}
  else if(k==='ArrowDown'||k==='KeyS'){e.preventDefault();duckHeld=true;}
  else if(k==='KeyM'){audioInit();toggleMute();}
  else if(k==='KeyP'||k==='Escape')togglePause();
  else if(k==='Enter'||k==='KeyR'){if((S==='over'&&canRestart())||S==='ready')start();}
});
window.addEventListener('keyup',e=>{
  const k=e.code;
  if(k==='Space'||k==='ArrowUp'||k==='KeyW')jumpHeld=false;
  else if(k==='ArrowDown'||k==='KeyS')duckHeld=false;
});
cv.addEventListener('pointerdown',e=>{
  e.preventDefault();
  const r=cv.getBoundingClientRect(),y=(e.clientY-r.top)/r.height,x=(e.clientX-r.left)/r.width;
  if(x>0.78&&y>0.1&&y<0.2){audioInit();toggleMute();return;}
  if(S==='run'&&y>0.62)duckHeld=true;else press();
});
['pointerup','pointercancel','pointerleave'].forEach(n=>cv.addEventListener(n,()=>{jumpHeld=false;duckHeld=false;}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S==='run')S='pause';});
window.addEventListener('blur',()=>{if(S==='run')S='pause';});

// ---- Logika ----
function karakterBox(){
  return D.duck?{x:DX+18,y:GY-D.z-56,w:74,h:50}:{x:DX+24,y:GY-D.z-88,w:58,h:84};
}
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const BS=52;
// Obstacle tambahan dipilih sesekali setelah permainan berjalan.
// Jika tidak terpilih, cabang crate/fly asli di bawah tetap berjalan seperti sebelumnya.
function spawnExtraObstacle(){
  if(score<EXTRA_OBSTACLE_MIN_SCORE)return null;
  const r=Math.random();
  if(r<0.12)return {t:'spike',x:W+40,w:76,h:42,y:GY-42,cols:1,rows:1};
  if(r<0.21)return {t:'saw',x:W+40,w:50,h:50,y:GY-50,cols:1,rows:1};
  if(r<0.29)return {t:'laser',x:W+40,w:112,h:16,y:GY-78,cols:1,rows:1};
  return null;
}
function spawn(){
  let o=spawnExtraObstacle();
  if(!o&&score>150&&Math.random()<0.25)o={t:'fly',x:W+40,w:BS,h:BS,y:GY-66-BS,cols:1,rows:1};
  else if(!o){
    const rows=Math.random()<0.3?2:1,cols=rows===1&&Math.random()<0.25?2:1;
    o={t:'crate',x:W+40,w:BS*cols,h:BS*rows,y:GY-BS*rows,cols,rows};
  }
  obs.push(o);
  if(Math.random()<0.6)for(let i=0;i<3;i++)coins.push({x:o.x+o.w/2+(i-1)*40,y:GY-rnd(130,160)-(i===1?12:0),r:14});
  nextSpawn=dist+o.w+speed*rnd(0.85,1.6);
}
// ---- Event tanah merekah / jurang ----
// Tahap visual berkembang ketika retakan mendekati pemain.
function crackProgress(o){
  return Math.max(0,Math.min(1,(W+80-o.x)/620));
}
function crackGap(o){
  const p=crackProgress(o);
  const width=34+p*86;
  return {x:o.x+(o.w-width)/2,w:width,progress:p};
}
function spawnGroundCrack(){
  obs.push({t:'groundCrack',x:W+80,w:180,h:70,y:GY-70,age:0,debrisTimer:0});
  crackWarning=2.0;
  nextCrackScore=score+rnd(500,650);
}
function emitCrackDebris(o){
  for(let i=0;i<2;i++){
    crackDebris.push({
      x:o.x+rnd(32,o.w-32),y:GY-rnd(3,12),
      vx:rnd(-80,55),vy:rnd(-255,-115),
      size:rnd(3,7),life:rnd(0.45,0.85),spin:rnd(-4,4),angle:rnd(0,TAU)
    });
  }
}
function updateCrackEffects(dt,dx){
  crackWarning=Math.max(0,crackWarning-dt);
  cameraShake=0;
  for(const o of obs){
    if(o.t!=='groundCrack')continue;
    o.age+=dt;
    const p=crackProgress(o);
    // Getaran bertambah saat celah tanah mendekati posisi karakter.
    if(o.x<720&&o.x>-o.w){
      const intensity=Math.max(0,1-Math.abs(o.x-235)/500);
      cameraShake=Math.max(cameraShake,intensity*5.5);
    }
    // Kerikil menyembur dari retakan di permukaan tanah, bukan jatuh dari langit.
    if(o.x< W-130 && o.x>DX+75 && p>0.08){
      o.debrisTimer-=dt;
      if(o.debrisTimer<=0){emitCrackDebris(o);o.debrisTimer=0.085;}
    }
  }
  for(const p of crackDebris){
    p.life-=dt;
    p.x+=(p.vx-dx)*dt;
    p.y+=p.vy*dt;
    p.vy+=620*dt;
    p.angle+=p.spin*dt;
  }
  crackDebris=crackDebris.filter(p=>p.life>0&&p.y<GY+12);
}

function update(dt){
  t0+=dt;D.anim+=dt;
  speed=Math.min(900,420+t0*9);
  dist+=speed*dt;score=dist/25;
  const st=Math.floor(score/MAP_SCORE_INTERVAL)%MAPS.length;
  if(st!==curBg){prevBg=curBg;curBg=st;fade=0;}
  if(fade<1)fade=Math.min(1,fade+dt/1.2);
  for(const p of particles){
    p.x-=(p.vx+speed*0.12)*dt;
    p.y+=p.vy*dt;
    if(p.x<-10){p.x=W+10;p.y=40+Math.random()*(GY-60);}
    if(p.y<25||p.y>GY-15)p.vy*=-1;
  }
  if(jumpBuf>0)jumpBuf-=dt;
  if(jumpBuf>0&&D.z===0&&D.vz===0){D.vz=JV;jumpBuf=0;sfx.jump();}
  if(D.z>0||D.vz>0){
    if(!jumpHeld&&D.vz>500)D.vz=500;
    D.vz-=G*dt*(duckHeld?2.2:1);
    D.z+=D.vz*dt;
    if(D.z<=0){D.z=0;D.vz=0;}
  }
  D.duck=duckHeld&&D.z===0;
  if(dist>=nextSpawn)spawn();
  // Event tanah merekah muncul di sela obstacle biasa agar tidak menumpuk.
  if(score>=nextCrackScore&&obs.length===0)spawnGroundCrack();
  const dx=speed*dt;
  obs.forEach(o=>{o.x-=dx;});
  obs=obs.filter(o=>o.x+o.w>-10);
  updateCrackEffects(dt,dx);
  coins.forEach(c=>c.x-=dx);coins=coins.filter(c=>c.x>-30);
  const b=karakterBox();
  for(const o of obs){
    if(o.t==='groundCrack'){
      const gap=crackGap(o);
      // Saat celah sudah terbuka, pemain harus melompat cukup tinggi untuk melewatinya.
      const danger={x:gap.x+5,y:GY-72,w:Math.max(0,gap.w-10),h:72};
      if(gap.progress>0.66&&D.z<76&&hit(b,danger)){gameOver();return;}
      continue;
    }
    let box={x:o.x+5,y:o.y+5,w:o.w-10,h:o.h-10};
    if(o.t==='spike')box={x:o.x+10,y:o.y+12,w:o.w-20,h:o.h-12};
    else if(o.t==='saw')box={x:o.x+8,y:o.y+8,w:o.w-16,h:o.h-16};
    // Laser dan drone berada di atas jalur kaki: merunduk akan menghindarinya.
    if(hit(b,box)){gameOver();return;}
  }
  coins=coins.filter(c=>{if(hit(b,{x:c.x-c.r,y:c.y-c.r,w:c.r*2,h:c.r*2})){coinCount++;sfx.coin();return false;}return true;});
}

// ---- Gambar ----
function drawTiledLayer(im,y,drawH,speedFactor){
  if(!ok(im))return;
  const tileW=Math.max(1,Math.round(im.width*(drawH/im.height)));
  const off=Math.floor((dist*speedFactor)%tileW);
  for(let x=-off;x<W;x+=tileW){
    ctx.drawImage(im,x,y,tileW,drawH);
  }
}
function drawParticles(){
  const b=MAPS[curBg];
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(const p of particles){
    ctx.globalAlpha=p.a;
    ctx.fillStyle=b.particle;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r,0,TAU);
    ctx.fill();
  }
  ctx.restore();
}
function skyGradient(top,bottom){
  const g=ctx.createLinearGradient(0,0,0,GY);
  g.addColorStop(0,top);g.addColorStop(1,bottom);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,GY);
}
function poly(points,color){
  ctx.fillStyle=color;ctx.beginPath();
  points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));
  ctx.closePath();ctx.fill();
}
function wrapX(x,width){
  return ((x%(W+width))+(W+width))%(W+width)-width;
}
function drawForestMap(){
  skyGradient('#8bd8ff','#d9f7ff');
  ctx.fillStyle='rgba(255,245,180,.9)';ctx.beginPath();ctx.arc(760,92,38,0,TAU);ctx.fill();
  // Pegunungan jauh
  for(let i=0;i<4;i++){
    const x=wrapX(i*330-dist*.10,420);
    poly([[x-100,300],[x+70,145+(i%2)*35],[x+240,300]],i%2?'#78b6a1':'#659d91');
  }
  // Barisan pepohonan di kejauhan
  for(let i=0;i<12;i++){
    const x=wrapX(i*112-dist*.22,90);
    const h=90+(i%4)*17;
    ctx.fillStyle=i%2?'#276b55':'#1f5a4b';
    ctx.fillRect(x+34,GY-10-h*.35,12,h*.35);
    poly([[x+40,GY-18-h],[x+4,GY-18-h*.34],[x+76,GY-18-h*.34]],i%2?'#2f8060':'#347b58');
    poly([[x+40,GY-38-h*.67],[x+10,GY-18-h*.18],[x+70,GY-18-h*.18]],'#3f9568');
  }
  ctx.fillStyle='#315d3a';ctx.fillRect(0,GY-10,W,H-GY+10);
  ctx.fillStyle='#5fa34b';ctx.fillRect(0,GY-12,W,7);
  ctx.fillStyle='rgba(190,235,130,.45)';
  for(let i=0;i<36;i++){
    const x=wrapX(i*37-dist*.9,5);
    ctx.fillRect(x,GY-17-(i%3)*2,13,2);
  }
}
function drawDesertMap(){
  skyGradient('#f9bd79','#ffe6a5');
  const sun=ctx.createRadialGradient(740,112,8,740,112,76);
  sun.addColorStop(0,'#fff8c9');sun.addColorStop(1,'rgba(255,221,130,0)');
  ctx.fillStyle=sun;ctx.fillRect(630,0,220,220);
  ctx.fillStyle='#fff0b3';ctx.beginPath();ctx.arc(740,112,34,0,TAU);ctx.fill();
  // Mesa dan bukit pasir berlapis
  for(let i=0;i<4;i++){
    const x=wrapX(i*310-dist*(.07+i*.025),360);
    const y=275+(i%2)*30;
    poly([[x-90,y],[x-50,y-65],[x+5,y-65],[x+35,y-105],[x+95,y-105],[x+145,y],[x+230,y]],i%2?'#c47c4d':'#b66d48');
  }
  poly([[0,350],[150,315],[300,350],[480,308],[680,348],[830,310],[960,340],[960,H],[0,H]],'#d99b56');
  ctx.fillStyle='#c98649';ctx.fillRect(0,GY-10,W,H-GY+10);
  ctx.fillStyle='rgba(255,220,145,.55)';
  for(let i=0;i<15;i++){
    const x=wrapX(i*95-dist*.48,65);
    ctx.fillRect(x,GY+18+(i%3)*9,45+(i%4)*8,2);
  }
}
function drawSnowMap(){
  skyGradient('#102b55','#6bb7d7');
  // Bintang
  ctx.fillStyle='rgba(255,255,255,.8)';
  for(let i=0;i<38;i++){
    const x=(i*137+31)%W,y=24+(i*53)%210;
    ctx.fillRect(x,y,2,2);
  }
  // Cahaya aurora
  ctx.save();ctx.globalAlpha=.38;ctx.strokeStyle='#7cf4df';ctx.lineWidth=14;
  ctx.beginPath();ctx.moveTo(-60,160);ctx.bezierCurveTo(180,40,340,225,520,115);
  ctx.bezierCurveTo(700,10,830,155,1020,55);ctx.stroke();ctx.restore();
  for(let i=0;i<5;i++){
    const x=wrapX(i*260-dist*.09,300);
    poly([[x-100,345],[x+45,150+(i%2)*32],[x+185,345]],i%2?'#a8d6e8':'#d5edf5');
    poly([[x+15,192+(i%2)*32],[x+45,150+(i%2)*32],[x+75,195+(i%2)*32],[x+52,185+(i%2)*32],[x+42,199+(i%2)*32]],'#ffffff');
  }
  ctx.fillStyle='#dff5ff';ctx.fillRect(0,GY-10,W,H-GY+10);
  ctx.fillStyle='#ffffff';ctx.fillRect(0,GY-13,W,5);
  ctx.fillStyle='rgba(100,170,200,.35)';
  for(let i=0;i<18;i++){
    const x=wrapX(i*70-dist*.7,40);
    ctx.fillRect(x,GY+14+(i%4)*8,35,2);
  }
}
function drawMapScene(index){
  const map=MAPS[index];
  if(map.kind==='city'){
    drawTiledLayer(A.bg.sky,0,H,0.18);
    drawTiledLayer(A.bg.mid,0,GY+8,0.45);
    ctx.fillStyle=map.tint;ctx.fillRect(0,0,W,GY);
    drawTiledLayer(A.bg.ground,GY-10,H-GY+10,1.0);
  }else if(map.kind==='forest')drawForestMap();
  else if(map.kind==='desert')drawDesertMap();
  else if(map.kind==='snow')drawSnowMap();
}
function drawBgBack(){
  ctx.save();
  if(fade<1){
    ctx.globalAlpha=1-fade;
    drawMapScene(prevBg);
  }
  ctx.globalAlpha=fade;
  drawMapScene(curBg);
  ctx.restore();
  drawParticles();
}
function drawBgFront(){
  if(MAPS[curBg].kind==='city'){
    drawTiledLayer(A.bg.fg,GY-76,84,1.0);
  }else if(MAPS[curBg].kind==='forest'){
    // Rumput kecil di lapisan depan
    ctx.fillStyle='#244b31';
    for(let i=0;i<28;i++){
      const x=wrapX(i*43-dist*1.05,12);
      ctx.fillRect(x,GY-7,2,7+(i%3)*2);
      ctx.fillRect(x+4,GY-5,2,5);
    }
  }else if(MAPS[curBg].kind==='desert'){
    // Kaktus siluet yang bergerak lebih lambat dari tanah
    ctx.fillStyle='#527044';
    for(let i=0;i<5;i++){
      const x=wrapX(i*245+95-dist*.55,28);
      ctx.fillRect(x,GY-57,10,57);
      ctx.fillRect(x-11,GY-42,12,8);
      ctx.fillRect(x-11,GY-51,7,15);
      ctx.fillRect(x+8,GY-32,12,8);
      ctx.fillRect(x+13,GY-42,7,18);
    }
  }else if(MAPS[curBg].kind==='snow'){
    // Cemara tertutup salju di tepi depan
    for(let i=0;i<6;i++){
      const x=wrapX(i*205+40-dist*.62,48);
      ctx.fillStyle='#31566b';ctx.fillRect(x+20,GY-45,8,45);
      poly([[x+24,GY-92],[x,GY-40],[x+48,GY-40]],'#315d78');
      poly([[x+24,GY-72],[x+5,GY-24],[x+43,GY-24]],'#477f98');
      poly([[x+24,GY-92],[x+12,GY-65],[x+36,GY-65]],'#f4fdff');
    }
  }
}
function drawKarakter(){
  if(boom.t>0.12)return;
  const i=D.z>0?2:Math.floor(D.anim*14)%8,im=A.karakter[i];
  ctx.save();ctx.translate(DX,GY-D.z);
  if(D.duck)ctx.scale(1.12,0.6);
  if(ok(im))ctx.drawImage(im,0,-107.5,110,113);
  else{ctx.fillStyle='#8cc63f';ctx.fillRect(10,-90,70,90);}
  ctx.restore();
}
// ---- Gambar obstacle tambahan (tanpa file gambar baru) ----
function drawSpike(o){
  ctx.save();
  ctx.fillStyle='#321b2a';ctx.fillRect(o.x,GY-5,o.w,7);
  const count=3,step=o.w/count;
  for(let i=0;i<count;i++){
    const x=o.x+i*step;
    ctx.beginPath();ctx.moveTo(x+2,GY-4);ctx.lineTo(x+step*.5,GY-o.h);ctx.lineTo(x+step-2,GY-4);ctx.closePath();
    ctx.fillStyle=i%2?'#f472b6':'#e11d48';ctx.fill();
    ctx.lineWidth=3;ctx.strokeStyle='#57152f';ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+step*.5,GY-o.h+7);ctx.lineTo(x+step*.5,GY-8);ctx.strokeStyle='rgba(255,220,240,.65)';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.restore();
}
function drawSaw(o){
  const cx=o.x+o.w/2,cy=o.y+o.h/2,r=o.w*.43;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(dist*.018);
  ctx.fillStyle='#273449';ctx.beginPath();ctx.arc(0,0,r*.76,0,TAU);ctx.fill();
  for(let i=0;i<12;i++){
    ctx.rotate(TAU/12);
    ctx.beginPath();ctx.moveTo(-5,r*.55);ctx.lineTo(0,r+7);ctx.lineTo(5,r*.55);ctx.closePath();
    ctx.fillStyle=i%2?'#e2e8f0':'#94a3b8';ctx.fill();ctx.strokeStyle='#263244';ctx.lineWidth=2;ctx.stroke();
  }
  ctx.beginPath();ctx.arc(0,0,r*.43,0,TAU);ctx.fillStyle='#64748b';ctx.fill();ctx.strokeStyle='#e2e8f0';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.fillStyle='#111827';ctx.fill();
  ctx.restore();
}
function drawLaser(o){
  const pulse=.65+.35*Math.sin(dist*.035);
  ctx.save();
  ctx.fillStyle='#29354d';ctx.fillRect(o.x,o.y-10,10,38);ctx.fillRect(o.x+o.w-10,o.y-10,10,38);
  ctx.fillStyle='#f43f5e';ctx.fillRect(o.x-2,o.y-14,14,8);ctx.fillRect(o.x+o.w-12,o.y-14,14,8);
  ctx.globalAlpha=pulse;ctx.shadowColor='#ff2e88';ctx.shadowBlur=18;
  ctx.fillStyle='#f0abfc';ctx.fillRect(o.x+8,o.y+3,o.w-16,5);
  ctx.fillStyle='#fb7185';ctx.fillRect(o.x+8,o.y+9,o.w-16,3);
  ctx.restore();
}
function drawDrone(o){
  const bob=Math.sin(dist*.02)*3,cx=o.x+o.w/2,cy=o.y+o.h/2+bob;
  ctx.save();
  ctx.strokeStyle='#334155';ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(cx-14,cy-5);ctx.lineTo(cx-28,cy-15);ctx.moveTo(cx+14,cy-5);ctx.lineTo(cx+28,cy-15);ctx.stroke();
  ctx.fillStyle='#0f172a';
  for(const dx of [-29,29]){ctx.beginPath();ctx.ellipse(cx+dx,cy-16,13,4,0,0,TAU);ctx.fill();}
  ctx.beginPath();ctx.moveTo(cx-23,cy-5);ctx.lineTo(cx-14,cy-19);ctx.lineTo(cx+14,cy-19);ctx.lineTo(cx+23,cy-5);ctx.lineTo(cx+15,cy+15);ctx.lineTo(cx-15,cy+15);ctx.closePath();
  ctx.fillStyle='#475569';ctx.fill();ctx.strokeStyle='#0b1220';ctx.lineWidth=3;ctx.stroke();
  ctx.fillStyle='#fb315e';ctx.shadowColor='#fb315e';ctx.shadowBlur=12;ctx.beginPath();ctx.ellipse(cx,cy,7,5,0,0,TAU);ctx.fill();
  ctx.restore();
}
function drawGroundCrack(o){
  const gap=crackGap(o),p=gap.progress;
  const center=gap.x+gap.w/2;
  ctx.save();
  // Retakan tipis memanjang sebelum tanah benar-benar amblas.
  ctx.strokeStyle='#39251f';ctx.lineWidth=2+5*p;ctx.beginPath();
  ctx.moveTo(o.x+5,GY-5);ctx.lineTo(o.x+28,GY-9);ctx.lineTo(o.x+45,GY-3);ctx.lineTo(center-10,GY-12);
  ctx.lineTo(center-2,GY-4);ctx.lineTo(center+8,GY-11);ctx.lineTo(o.x+o.w-25,GY-4);ctx.lineTo(o.x+o.w-5,GY-8);ctx.stroke();
  if(p>.18){
    // Celah gelap di bawah permukaan, dengan sisi tanah yang bergerigi.
    const left=gap.x,right=gap.x+gap.w;
    ctx.fillStyle='#100d16';ctx.beginPath();
    ctx.moveTo(left,GY-5);ctx.lineTo(left+8,GY+5);ctx.lineTo(left+15,GY+19);ctx.lineTo(left+22,GY+8);
    ctx.lineTo(left+30,H);ctx.lineTo(right-30,H);ctx.lineTo(right-22,GY+34);ctx.lineTo(right-14,GY+12);ctx.lineTo(right-7,GY+22);ctx.lineTo(right,GY-5);
    ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(249,115,22,'+(0.12+0.28*p)+')';ctx.fillRect(left+10,GY+25,Math.max(0,gap.w-20),4);
    // Pinggiran tanah yang pecah.
    ctx.fillStyle='#7c3f2a';ctx.beginPath();ctx.moveTo(left-8,GY-7);ctx.lineTo(left+10,GY+4);ctx.lineTo(left+16,GY-1);ctx.lineTo(left+25,GY+12);ctx.lineTo(left+31,GY-4);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(right+8,GY-7);ctx.lineTo(right-10,GY+4);ctx.lineTo(right-17,GY-1);ctx.lineTo(right-24,GY+12);ctx.lineTo(right-30,GY-4);ctx.closePath();ctx.fill();
  }
  // Serpihan di sekitar permukaan retak.
  if(p>.12){
    ctx.fillStyle='#a66b45';
    for(let i=0;i<5;i++){
      const x=o.x+18+i*31;
      const y=GY-10-((i%2)*5);
      ctx.fillRect(x,y,5,4);
    }
  }
  ctx.restore();
}
function drawCrackDebris(){
  ctx.save();
  for(const p of crackDebris){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
    ctx.globalAlpha=Math.max(0,Math.min(1,p.life/.25));
    ctx.fillStyle='#526174';ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size);
    ctx.fillStyle='#b8794d';ctx.fillRect(-p.size/2,-p.size/2,p.size*.55,Math.max(2,p.size*.35));
    ctx.restore();
  }
  ctx.restore();
}

function drawObs(o){
  if(o.t==='groundCrack'){drawGroundCrack(o);return;}
  if(o.t==='spike'){drawSpike(o);return;}
  if(o.t==='saw'){drawSaw(o);return;}
  if(o.t==='laser'){drawLaser(o);return;}
  if(o.t==='fly'){drawDrone(o);return;}
  // Peti lama tetap memakai gambar redbox.png seperti sebelumnya.
  if(!ok(A.box)){ctx.fillStyle='#b30f0f';ctx.fillRect(o.x,o.y,o.w,o.h);return;}
  for(let r=0;r<o.rows;r++)for(let c=0;c<o.cols;c++)ctx.drawImage(A.box,o.x+c*BS,o.y+r*BS,BS,BS);
}
function outline(txt,x,y,al){
  ctx.textAlign=al;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#000';
  ctx.strokeText(txt,x,y);ctx.fillStyle='#fff';ctx.fillText(txt,x,y);
}
const FONT='"Orbitron","Arial Black",system-ui,sans-serif';
function draw(time){
  ctx.fillStyle='#071024';ctx.fillRect(0,0,W,H);
  ctx.save();
  if(cameraShake>0){
    ctx.translate((Math.random()-.5)*cameraShake,(Math.random()-.5)*cameraShake*.65);
  }
  drawBgBack();
  if(ok(A.coin)){
    ctx.imageSmoothingEnabled=false;
    const f=Math.floor(time*10)%5;
    coins.forEach(c=>ctx.drawImage(A.coin,f*16,0,16,16,c.x-14,c.y-14+Math.sin(time*5+c.x*0.02)*2,28,28));
    ctx.imageSmoothingEnabled=true;
  }
  obs.forEach(drawObs);
  drawCrackDebris();
  drawKarakter();
  if(boom.t>=0&&boom.t<0.5&&ok(A.boom)){
    const f=Math.min(11,Math.floor(boom.t*24));
    ctx.drawImage(A.boom,f*128,0,128,128,boom.x-100,boom.y-100,200,200);
  }
  drawBgFront();
  ctx.font='800 30px '+FONT;
  outline('SCORE : '+Math.floor(score)+' M',28,38,'left');
  outline('COIN : '+coinCount,W-28,38,'right');
  ctx.font='800 14px '+FONT;
  outline('REKOR : '+hi+' M',28,72,'left');
  ctx.font='800 12px '+FONT;
  outline('MAP: '+MAPS[curBg].name,W/2,72,'center');
  ctx.font='800 14px '+FONT;
  outline(muted?'SUARA: MATI (M)':'SUARA: ON (M)',W-28,72,'right');
  if(crackWarning>0&&S==='run'){
    ctx.font='800 19px '+FONT;
    outline('AWAS! TANAH RETAK — LOMPAT!',W/2,120,'center');
  }
  if(S!=='run'){
    if(S!=='ready'){ctx.fillStyle='rgba(0,0,0,0.38)';ctx.fillRect(0,0,W,H);}
    ctx.font='800 36px '+FONT;
    if(loaded<total)outline('MEMUAT...',W/2,150,'center');
    else if(S==='ready')outline('TEKAN SPASI / KETUK UNTUK MULAI',W/2,150,'center');
    else if(S==='pause'){outline('JEDA',W/2,140,'center');ctx.font='800 17px '+FONT;outline('Tekan P atau ketuk untuk lanjut',W/2,190,'center');}
    else{
      outline('GAME OVER',W/2,110,'center');
      ctx.font='800 22px '+FONT;
      outline('Skor Kamu: '+Math.floor(score)+' m   Koin: '+coinCount,W/2,162,'center');
      if(newHi)outline('REKOR BARU!',W/2,202,'center');
      ctx.font='800 16px '+FONT;
      outline('RETRY: Enter / Spasi / ketuk',W/2,246,'center');
    }
  }
  ctx.restore();
}
let last=0;
function frame(t){
  requestAnimationFrame(frame);
  const dt=Math.min(Math.max((t-last)/1000,0),0.033);last=t;
  if(boom.t>=0)boom.t+=dt;
  if(S==='run')update(dt);
  syncBgm();
  draw(t/1000);
}
requestAnimationFrame(frame);
})();