(()=>{
'use strict';

/* ================= PENGATURAN ================= */
// Ubah ke true jika kamu punya rekaman suara sendiri di folder "assets/audio/" (mis. assets/audio/apel.mp3).
// Jika false (default) atau file tidak ada, nama buah dibacakan oleh suara bawaan browser (bahasa Indonesia).
const USE_RECORDINGS=false;
const BASE_SPEED=250;   // kecepatan awal (piksel/detik); makin kecil makin lambat
const MAX_SPEED=400;    // kecepatan maksimum
const DUCK_LEVEL=.2;    // volume musik saat nama buah dibacakan (0-1)

const W=960,H=480,GY=400;
const FONT='"Baloo 2","Comic Sans MS","Chalkboard SE",sans-serif';
const EMOJI='"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const RAINBOW=['#ff595e','#ff924c','#ffbf00','#52b788','#1982c4','#6a4c93'];

const ITEMS=[
 {key:'apel',name:'Apel',e:'🍎',type:'Buah'},
 {key:'pisang',name:'Pisang',e:'🍌',type:'Buah'},
 {key:'anggur',name:'Anggur',e:'🍇',type:'Buah'},
 {key:'jeruk',name:'Jeruk',e:'🍊',type:'Buah'},
 {key:'stroberi',name:'Stroberi',e:'🍓',type:'Buah'},
 {key:'semangka',name:'Semangka',e:'🍉',type:'Buah'},
 {key:'nanas',name:'Nanas',e:'🍍',type:'Buah'},
 {key:'pir',name:'Pir',e:'🍐',type:'Buah'},
 {key:'mangga',name:'Mangga',e:'🥭',type:'Buah'},
 {key:'melon',name:'Melon',e:'🍈',type:'Buah'},
 {key:'ceri',name:'Ceri',e:'🍒',type:'Buah'},
 {key:'kiwi',name:'Kiwi',e:'🥝',type:'Buah'},
 {key:'lemon',name:'Lemon',e:'🍋',type:'Buah'},
 {key:'kelapa',name:'Kelapa',e:'🥥',type:'Buah'},
 {key:'wortel',name:'Wortel',e:'🥕',type:'Sayur'},
 {key:'jagung',name:'Jagung',e:'🌽',type:'Sayur'},
 {key:'tomat',name:'Tomat',e:'🍅',type:'Sayur',amb:true},
 {key:'brokoli',name:'Brokoli',e:'🥦',type:'Sayur'},
 {key:'terong',name:'Terong',e:'🍆',type:'Sayur'},
 {key:'kentang',name:'Kentang',e:'🥔',type:'Sayur'},
 {key:'timun',name:'Timun',e:'🥒',type:'Sayur',amb:true},
 {key:'cabai',name:'Cabai',e:'🌶️',type:'Sayur',amb:true},
 {key:'bawang',name:'Bawang Putih',e:'🧄',type:'Sayur'},
 {key:'persik',name:'Persik',e:'🍑',type:'Buah'},
 {key:'alpukat',name:'Alpukat',e:'🥑',type:'Buah'},
 {key:'rambutan',name:'Rambutan',e:'🍒',type:'Buah',draw:drawRambutan},
 {key:'manggis',name:'Manggis',e:'🍇',type:'Buah',draw:drawManggis},
 {key:'salak',name:'Salak',e:'🥥',type:'Buah',draw:drawSalak},
 {key:'bawangbombai',name:'Bawang Bombai',e:'🧅',type:'Sayur'},
 {key:'ubi',name:'Ubi',e:'🍠',type:'Sayur',amb:true},
 {key:'sawi',name:'Sawi',e:'🥬',type:'Sayur'},
 {key:'bayam',name:'Bayam',e:'🥬',type:'Sayur',draw:drawBayam},
 {key:'kacangpanjang',name:'Kacang Panjang',e:'🥒',type:'Sayur',draw:drawKacang},
 {key:'jamur',name:'Jamur',e:'🍄',type:'Sayur',amb:true}
];

/* Ikon gambar sendiri (untuk yang tidak punya emoji). Area gambar: -20..20 */
function drawBayam(c){
  c.lineCap='round';
  c.fillStyle='#e76f51';c.fillRect(-3,12,6,8);
  for(const l of [{r:-.55,x:-3},{r:.55,x:3},{r:0,x:0}]){
    c.save();c.translate(l.x,14);c.rotate(l.r);
    c.fillStyle='#2e9d4a';c.beginPath();c.ellipse(0,-13,8,14,0,0,6.283);c.fill();
    c.strokeStyle='#8fd694';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-2);c.lineTo(0,-24);c.stroke();
    c.restore();
  }
}
function drawKacang(c){
  c.lineCap='round';
  const bean=(dx,col,hi)=>{
    c.strokeStyle=col;c.lineWidth=5;c.beginPath();c.moveTo(-16+dx,-16);c.bezierCurveTo(8+dx,-12,-14+dx,6,14+dx,16);c.stroke();
    c.strokeStyle=hi;c.lineWidth=1.5;c.beginPath();c.moveTo(-16+dx,-17);c.bezierCurveTo(8+dx,-13,-14+dx,5,14+dx,15);c.stroke();
  };
  bean(-5,'#2f9e44','#7bd389');bean(5,'#51b85e','#a5e6ad');
}
function drawRambutan(c){
  c.lineCap='round';
  for(let i=0;i<24;i++){
    const a=i/24*6.283,ca=Math.cos(a),sa=Math.sin(a);
    c.strokeStyle='#d62839';c.lineWidth=2.4;c.beginPath();c.moveTo(ca*10,2+sa*10);c.lineTo(ca*16,2+sa*16);c.stroke();
    c.strokeStyle='#8ac926';c.lineWidth=2;c.beginPath();c.moveTo(ca*15,2+sa*15);c.lineTo(ca*17.5,2+sa*17.5);c.stroke();
  }
  c.fillStyle='#e63946';c.beginPath();c.arc(0,2,12,0,6.283);c.fill();
  c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(-4,-3,3,5,.6,0,6.283);c.fill();
}
function drawManggis(c){
  c.fillStyle='#5b2a86';c.beginPath();c.arc(0,3,14,0,6.283);c.fill();
  c.fillStyle='#7d3cae';c.beginPath();c.ellipse(-5,-1,4,8,.5,0,6.283);c.fill();
  c.fillStyle='#4caf50';
  for(let i=0;i<4;i++){c.save();c.translate(0,-9);c.rotate(i*1.5708+.4);c.beginPath();c.ellipse(0,-5,3,6,0,0,6.283);c.fill();c.restore();}
  c.fillStyle='#7bc96f';c.beginPath();c.arc(0,-9,3,0,6.283);c.fill();
}
function drawSalak(c){
  c.fillStyle='#8b4a2b';c.beginPath();
  c.moveTo(0,-17);c.quadraticCurveTo(15,-5,10,9);c.quadraticCurveTo(0,19,-10,9);c.quadraticCurveTo(-15,-5,0,-17);c.fill();
  c.strokeStyle='#5c2d14';c.lineWidth=1.3;
  for(let r=0;r<5;r++)for(let k=-2;k<=2;k++){
    const x=k*5+(r%2?2.5:0),y=-10+r*5.5;
    if(Math.abs(x)<12-Math.abs(y)*.25){c.beginPath();c.arc(x,y,2.6,.2,Math.PI-.2);c.stroke();}
  }
}

/* ================= KARAKTER ================= */
const CHARS=[
 {id:'kiko',name:'Kiko si Rubah',tag:'Si penjelajah daun',body:'#ff8c42',belly:'#ffe8c7',muzzle:'#fff3e0',leg:'#6b3f2a',earIn:'#ffb3c1',
  ears:'fox',tail:'fox',tip:'#ffffff',neck:'scarf',neckCol:'#2ec4b6',acc:'sprout',nose:'#3a2a2a',nsz:1},
 {id:'pipi',name:'Pipi si Kelinci',tag:'Si pelompat manis',body:'#ffc2d9',belly:'#ffffff',muzzle:'#ffffff',leg:'#e58bb0',earIn:'#ff8fb8',
  ears:'long',tail:'puff',tip:'#ffffff',neck:'bowtie',neckCol:'#ff4d8d',acc:'flower',nose:'#ff6b9d',nsz:.8,teeth:true},
 {id:'momo',name:'Momo si Kucing',tag:'Si bintang biru',body:'#6ec6ff',belly:'#e3f4ff',muzzle:'#e3f4ff',leg:'#3a8fd0',earIn:'#ffb3c1',
  ears:'cat',tail:'cat',tip:'#2a6fb0',neck:'bell',neckCol:'#e63946',acc:'star',nose:'#ff7aa2',nsz:.8,whisk:true,stripes:'#3a8fd0'},
 {id:'bobo',name:'Bobo si Beruang',tag:'Si pesta madu',body:'#b5835a',belly:'#f1d7b0',muzzle:'#f1d7b0',leg:'#7a4f2e',earIn:'#8d5a37',
  ears:'round',tail:'nub',tip:'#b5835a',neck:'kerchief',neckCol:'#ff595e',acc:'hat',nose:'#3a2a2a',nsz:1.4}
];
let chosen=0;
try{const c=Number(localStorage.getItem('kikoChar'));if(c>=0&&c<CHARS.length)chosen=c;}catch(e){}

/* ================= CANVAS ================= */
const canvas=document.getElementById('c');
const ctx=canvas.getContext('2d');
(function fit(){const d=Math.min(window.devicePixelRatio||1,2);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);})();

/* ================= STATE ================= */
let state='menu'; // menu | play | over
let G,fox;
let best=0;
try{best=Number(localStorage.getItem('kikoBest')||0)||0;}catch(e){}
let muted=false,ducked=false;
// pengaturan suara pemain (tersimpan di browser)
const S={music:.7,sfx:.8,voice:1,musicOff:false};
try{Object.assign(S,JSON.parse(localStorage.getItem('kikoSettings')||'{}'));}catch(e){}
for(const k of ['music','sfx','voice']){S[k]=Math.min(1,Math.max(0,Number(S[k])));if(isNaN(S[k]))S[k]=.7;}
function saveS(){try{localStorage.setItem('kikoSettings',JSON.stringify(S));}catch(e){}}
let AC=null,musicGain=null,sfxGain=null,schedTimer=null,nextNoteTime=0,mstep=0;
let queue=[],speaking=false,speechGen=0,pendingCheer=false,curAudio=null;
let pendingQuiz=false,quizOpen=false,paused=false;

/* ================= SUARA: EFEK ================= */
function ac(){
  if(!AC){
    try{
      AC=new (window.AudioContext||window.webkitAudioContext)();
      sfxGain=AC.createGain();sfxGain.gain.value=S.sfx;sfxGain.connect(AC.destination);
    }catch(e){}
  }
  if(AC&&AC.state==='suspended')AC.resume();
  return AC;
}
function tone(f1,f2,dur,type,vol,delay){
  if(muted)return;const a=ac();if(!a)return;
  const t=a.currentTime+(delay||0);
  const o=a.createOscillator(),g=a.createGain();
  o.type=type||'sine';
  o.frequency.setValueAtTime(f1,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+dur);
  g.gain.setValueAtTime(vol||.2,t);
  g.gain.exponentialRampToValueAtTime(.001,t+dur);
  o.connect(g);g.connect(sfxGain||a.destination);o.start(t);o.stop(t+dur+.03);
}
const sfx={
  jump:()=>tone(300,720,.18,'sine',.2),
  jump2:()=>tone(460,980,.15,'triangle',.18),
  coin:()=>{tone(880,880,.08,'square',.05);tone(1320,1320,.14,'square',.05,.07);},
  bonk:()=>{tone(240,60,.35,'sawtooth',.2);tone(130,40,.3,'square',.12,.05);},
  cheer:()=>{[523,659,784,1047].forEach((f,i)=>tone(f,f,.14,'triangle',.14,i*.09));},
  over:()=>{tone(400,300,.25,'triangle',.18);tone(300,200,.25,'triangle',.18,.25);tone(200,90,.45,'triangle',.18,.5);}
};

/* ================= SUARA: MUSIK LATAR (dibuat dengan kode, tanpa file) ================= */
const STEP=60/116/2; // satu langkah = 1/8 nada pada 116 BPM
const N={C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99,A5:880,B5:987.77,C6:1046.5};
const MEL=[
 [N.E5,0,N.G5,N.E5,N.C5,N.E5,N.G5,0],
 [N.E5,0,N.A5,N.E5,N.C5,N.E5,N.A5,0],
 [N.F5,0,N.A5,N.F5,N.C5,N.F5,N.A5,0],
 [N.G5,0,N.B5,N.G5,N.D5,N.G5,N.E5,N.D5],
 [N.G5,N.E5,N.G5,N.C6,N.G5,N.E5,N.C5,0],
 [N.A5,N.E5,N.A5,N.C6,N.A5,N.E5,N.C5,0],
 [N.A5,N.F5,N.A5,N.C6,N.A5,N.F5,N.C5,N.F5],
 [N.B5,N.G5,N.D5,N.G5,N.B5,N.G5,N.D5,0]
];
const CHORD=[[261.63,329.63,392],[220,261.63,329.63],[174.61,220,261.63],[196,246.94,293.66]];
const BASS=[130.81,110,87.31,98];
function mnote(f,t,d,type,v){
  const o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.value=f;
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(musicGain);o.start(t);o.stop(t+d+.03);
}
function scheduleStep(s,t){
  const bar=Math.floor(s/8)%8,st=s%8,ch=bar%4;
  const m=MEL[bar][st];
  if(m)mnote(m,t,STEP*1.8,'triangle',.06);
  if(st===0||st===4){
    mnote(BASS[ch]*(st===4?1.5:1),t,STEP*1.9,'sine',.11);
    const o=AC.createOscillator(),g=AC.createGain();
    o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);
    g.gain.setValueAtTime(.1,t);g.gain.exponentialRampToValueAtTime(.001,t+.14);
    o.connect(g);g.connect(musicGain);o.start(t);o.stop(t+.16);
  }
  if(st===2||st===6)CHORD[ch].forEach(f=>mnote(f,t,STEP*.9,'sine',.022));
  if(st%2===1)mnote(6000,t,.02,'triangle',.008);
}
function musicTick(){
  const a=AC;if(!a||a.state!=='running')return;
  if(nextNoteTime<a.currentTime-.1)nextNoteTime=a.currentTime+.05;
  while(nextNoteTime<a.currentTime+.3){scheduleStep(mstep%64,nextNoteTime);nextNoteTime+=STEP;mstep++;}
}
function startMusic(){
  const a=ac();if(!a)return;
  if(!musicGain){musicGain=a.createGain();musicGain.gain.value=1;musicGain.connect(a.destination);}
  if(!schedTimer){nextNoteTime=a.currentTime+.15;mstep=0;schedTimer=setInterval(musicTick,90);}
  applyMusic();
}
function applyMusic(){
  if(!musicGain||!AC)return;
  const target=(muted||S.musicOff)?0:S.music*(ducked?DUCK_LEVEL:(state==='over'?.5:1));
  musicGain.gain.cancelScheduledValues(AC.currentTime);
  musicGain.gain.setTargetAtTime(target,AC.currentTime,.12);
}
function setDuck(v){ducked=v;applyMusic();}

/* ================= SUARA: PEMBACAAN NAMA (antrean, tidak bertumpuk) ================= */
let idVoice=null;
function loadVoices(){try{idVoice=speechSynthesis.getVoices().find(x=>/^id/i.test(x.lang))||null;}catch(e){}}
if('speechSynthesis' in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices;}

function ttsSpeak(text,done){
  if(!('speechSynthesis' in window)){setTimeout(done,900);return;}
  try{
    const u=new SpeechSynthesisUtterance(text);
    u.lang='id-ID';if(idVoice)u.voice=idVoice;
    u.rate=.9;u.pitch=1.25;u.volume=S.voice;
    u.onend=done;u.onerror=done;
    speechSynthesis.speak(u);
  }catch(e){setTimeout(done,900);}
}
function warmTTS(){ // "pemanasan" mesin suara agar nama pertama langsung terdengar tanpa jeda
  try{const u=new SpeechSynthesisUtterance('ya');u.lang='id-ID';u.volume=0;u.rate=2;speechSynthesis.speak(u);}catch(e){}
}
function speakWord(e,done){
  if(USE_RECORDINGS&&e.rec){
    const a=new Audio('assets/audio/'+e.rec+'.mp3');curAudio=a;a.volume=S.voice;
    a.addEventListener('ended',done,{once:true});
    a.addEventListener('error',()=>ttsSpeak(e.text,done),{once:true});
    a.play().catch(()=>{});
  }else ttsSpeak(e.text,done);
}
// Semua ucapan masuk antrean: yang pertama langsung diucapkan, sisanya menunggu giliran (tidak bertumpuk)
function idleCheck(){ // dipanggil saat tidak ada suara yang sedang diucapkan
  setDuck(false);
  let delay=0;
  if(pendingCheer){pendingCheer=false;sfx.cheer();delay=900;}
  if(pendingQuiz){
    pendingQuiz=false;
    setTimeout(()=>{if(state==='play'&&!G.dead&&!quizOpen)startQuiz();},delay+200);
  }
}
function processQueue(){
  if(speaking)return;
  const e=queue.shift();
  if(!e){idleCheck();return;}
  speaking=true;setDuck(true);
  if(e.card&&e.item)G.learn={item:e.item,t:0,minT:1.6,hold:true,fade:0};
  const gen=speechGen;let done=false,tm=null;
  const finish=()=>{
    if(done||gen!==speechGen)return;
    done=true;clearTimeout(tm);speaking=false;
    if(e.card&&G.learn&&G.learn.item===e.item)G.learn.hold=false;
    setTimeout(processQueue,120); // jeda singkat sebelum ucapan berikutnya
  };
  tm=setTimeout(finish,3500); // pengaman jika browser tidak memanggil onend
  speakWord(e,finish);
}
function say(text,opts){
  opts=opts||{};
  if(muted){
    if(opts.card&&opts.item)G.learn={item:opts.item,t:0,minT:1.8,hold:false,fade:0};
    return;
  }
  const e={text,item:opts.item||null,card:!!opts.card,rec:opts.rec||null};
  queue.push(e);
  if(e.card){ // saat bermain, simpan paling banyak 2 nama yang menunggu
    let n=queue.filter(x=>x.card).length;
    while(n>2){queue.splice(queue.findIndex(x=>x.card),1);n--;}
  }
  processQueue();
}
function resetAudio(){
  speechGen++;queue=[];speaking=false;pendingCheer=false;pendingQuiz=false;ducked=false;
  try{speechSynthesis.cancel();}catch(e){}
  try{if(curAudio){curAudio.pause();curAudio=null;}}catch(e){}
  applyMusic();
}

/* ================= GAME ================= */
function reset(){
  G={t:0,dist:0,speed:BASE_SPEED,coins:0,lives:3,obs:[],items:[],parts:[],learn:null,praise:null,bonk:null,
     shake:0,flash:0,nextObs:750,nextItem:450,learned:new Map(),bag:[],dead:false,deadT:0,bonus:0};
  fox={x:150,y:GY,vy:0,vx:0,jumps:0,onGround:true,hurt:0,inv:0,rot:0,spinT:1,squash:0};
}
reset();

function pr(n){const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x);}
function nextItem(){
  if(!G.bag.length){G.bag=ITEMS.slice();for(let i=G.bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[G.bag[i],G.bag[j]]=[G.bag[j],G.bag[i]];}}
  return G.bag.pop();
}

/* ===== partikel ===== */
function burst(x,y,n,cols,kind,spd){
  for(let i=0;i<n;i++){
    const a=Math.random()*6.283,s=(spd||300)*(.4+Math.random()*.8),l=.7+Math.random()*.5;
    G.parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-100,g:kind==='dot'?-60:700,life:l,l0:l,kind:kind||'star',
      col:cols[i%cols.length],size:kind==='dot'?7+Math.random()*8:8+Math.random()*10,rot:Math.random()*6,vr:(Math.random()-.5)*12});
  }
}
function puff(x,y,n){burst(x,y-4,n,['#fff6e5','#e8d9bf'],'dot',110);}
function star(cx,cy,r,rot,c){
  c=c||ctx;
  c.beginPath();
  for(let i=0;i<10;i++){const a=rot+i*Math.PI/5-Math.PI/2,rr_=i%2?r*.45:r;c.lineTo(cx+Math.cos(a)*rr_,cy+Math.sin(a)*rr_);}
  c.closePath();
}

/* ===== aksi ===== */
function jump(){
  if(state!=='play'||G.dead||paused||quizOpen)return;
  const f=fox;if(f.hurt>.5)return;
  if(f.onGround){
    f.vy=-860;f.onGround=false;f.jumps=1;f.squash=-.2;sfx.jump();puff(f.x-10,GY,4);
  }else if(f.jumps<2){
    f.vy=-760;f.jumps=2;f.squash=-.15;sfx.jump2();
    burst(f.x,f.y-30,8,['#ffd23f','#fff','#ff9f1c'],'star',160);
  }
}
function collect(it,idx){
  G.items.splice(idx,1);
  G.coins++;
  G.learned.set(it.item.key,(G.learned.get(it.item.key)||0)+1);
  sfx.coin();
  say(it.item.name,{item:it.item,card:true,rec:it.item.key}); // langsung diucapkan jika tidak ada suara lain
  burst(it.x,it.y,14,['#ffd23f','#ff595e','#52b788','#1982c4','#fff'],'star',320);
  if(G.coins%5===0){
    G.praise={t:0,text:['Hebat!','Pintar!','Keren!','Mantap!'][Math.floor(Math.random()*4)]+' 🎉'};
    burst(W/2,120,30,RAINBOW,'conf',420);
    if(speaking||queue.length)pendingCheer=true;else sfx.cheer(); // sorak menunggu nama selesai dibacakan
  }
  if(G.coins%10===0){ // kuis muncul setiap 10 koin, setelah nama selesai dibacakan
    pendingQuiz=true;
    if(!speaking&&!queue.length)idleCheck();
  }
}
function hit(){
  const f=fox;
  G.lives--;f.hurt=.9;f.inv=2;f.vy=-640;f.vx=-260;f.onGround=false;f.spinT=0;
  G.shake=.45;G.flash=.35;sfx.bonk();
  burst(f.x+10,f.y-60,16,['#ffd23f','#fff','#ff9f1c'],'star',380);
  puff(f.x,GY,8);
  G.bonk={t:0,x:f.x+40,y:f.y-110,text:['BONK!','DUAR!','AUW!','BOING!'][Math.floor(Math.random()*4)]};
  if(G.lives<=0){G.dead=true;G.deadT=0;}
}

/* ===== update ===== */
function update(dt){
  const f=fox;
  G.t+=dt;
  const sp=G.dead?0:G.speed;
  if(!G.dead){
    G.speed=Math.min(BASE_SPEED+(G.dist/60)*.45,MAX_SPEED);
    G.dist+=sp*dt;
  }else{
    G.deadT+=dt;
    if(G.deadT>1.3&&state==='play')endGame();
  }
  f.hurt=Math.max(0,f.hurt-dt);f.inv=Math.max(0,f.inv-dt);
  f.vy+=2300*dt;f.y+=f.vy*dt;
  if(f.y>=GY){
    if(f.vy>200){f.squash=.28;puff(f.x,GY,5);}
    f.y=GY;f.vy=0;f.onGround=true;f.jumps=0;
  }
  f.x+=f.vx*dt;f.vx*=Math.pow(.02,dt);
  f.x+=(150-f.x)*Math.min(1,dt*3);
  f.squash+=(0-f.squash)*Math.min(1,dt*12);
  if(f.spinT<.57){f.spinT+=dt;f.rot=-6.283*Math.min(1,f.spinT/.57);}else f.rot=0;

  if(!G.dead){
    for(const o of G.obs)o.x-=sp*dt;
    G.obs=G.obs.filter(o=>o.x+o.w>-60);
    for(const i of G.items)i.x-=sp*dt;
    G.items=G.items.filter(i=>i.x>-60);

    G.nextObs-=sp*dt;
    if(G.nextObs<=0){spawnObs();G.nextObs=Math.max(520,G.speed*1.15)+Math.random()*320;}
    G.nextItem-=sp*dt;
    if(G.nextItem<=0){spawnItem();G.nextItem=380+Math.random()*260;}

    if(f.inv<=0){
      const hb={x:f.x-22,y:f.y-66,w:44,h:64};
      for(const o of G.obs){
        const ob={x:o.x+7,y:GY-o.h+7,w:o.w-14,h:o.h-7};
        if(hb.x<ob.x+ob.w&&hb.x+hb.w>ob.x&&hb.y<ob.y+ob.h&&hb.y+hb.h>ob.y){hit();break;}
      }
    }
    for(let i=G.items.length-1;i>=0;i--){
      const it=G.items[i];
      if(Math.hypot(it.x-f.x,(it.y-6)-(f.y-42))<46)collect(it,i);
    }
  }

  for(const p of G.parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.rot+=p.vr*dt;}
  G.parts=G.parts.filter(p=>p.life>0);
  G.shake=Math.max(0,G.shake-dt);G.flash=Math.max(0,G.flash-dt);
  if(G.learn){
    G.learn.t+=dt;
    if(!G.learn.hold&&G.learn.t>G.learn.minT){G.learn.fade+=dt;if(G.learn.fade>.5)G.learn=null;}
  }
  if(G.praise){G.praise.t+=dt;if(G.praise.t>1.5)G.praise=null;}
  if(G.bonk){G.bonk.t+=dt;if(G.bonk.t>.95)G.bonk=null;}
}
function spawnObs(){
  const r=Math.random();
  const o=r<.36?{t:'rock',w:54,h:44}:r<.68?{t:'log',w:80,h:36}:{t:'bush',w:50,h:58};
  o.x=W+60;
  G.obs.push(o);
  for(const i of G.items)if(Math.abs(i.x-o.x)<120)i.y=GY-150;
}
function spawnItem(){
  const x=W+60;
  let y=[GY-42,GY-95,GY-140][Math.floor(Math.random()*3)];
  for(const o of G.obs)if(Math.abs(o.x-x)<120)y=GY-150;
  G.items.push({x,y,item:nextItem(),ph:Math.random()*6});
}
function endGame(){
  state='over';sfx.over();
  queue=[];pendingCheer=false;pendingQuiz=false; // nama yang sedang dibacakan dibiarkan selesai
  applyMusic();
  const m=score();
  if(m>best){best=m;try{localStorage.setItem('kikoBest',String(best));}catch(e){}}
  document.getElementById('stats').textContent='Jarak: '+m+' m  •  Koin: '+G.coins+' 🧺  •  Rekor: '+best+' m';
  const box=document.getElementById('learned');box.innerHTML='';
  if(!G.learned.size){box.innerHTML='<span class="chip">Belum ada, ayo coba lagi!</span>';}
  for(const [k] of G.learned){
    const it=ITEMS.find(x=>x.key===k);
    const s=document.createElement('span');s.className='chip';
    s.appendChild(iconCanvas(it,14));s.appendChild(document.createTextNode(it.name));box.appendChild(s);
  }
  document.getElementById('over').hidden=false;
}

/* ================= GAMBAR: LATAR ================= */
function rr(x,y,w,h,r){
  ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function hills(off,base,amp,col){
  ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(0,GY);
  for(let x=0;x<=W;x+=8){
    const wx=x+off;
    ctx.lineTo(x,base-Math.sin(wx/110)*amp-Math.sin(wx/47+1)*amp*.35);
  }
  ctx.lineTo(W,GY);ctx.closePath();ctx.fill();
}
function cloud(x,y,s,face){
  ctx.fillStyle='rgba(255,255,255,.95)';
  ctx.beginPath();
  ctx.arc(x,y,24*s,0,6.283);ctx.arc(x+28*s,y-12*s,30*s,0,6.283);ctx.arc(x+62*s,y,24*s,0,6.283);
  ctx.rect(x,y,62*s,24*s);ctx.fill();
  if(face){
    ctx.fillStyle='#3d405b';
    ctx.beginPath();ctx.arc(x+22*s,y+2*s,3*s,0,6.283);ctx.arc(x+42*s,y+2*s,3*s,0,6.283);ctx.fill();
    ctx.strokeStyle='#3d405b';ctx.lineWidth=2*s;ctx.beginPath();ctx.arc(x+32*s,y+6*s,6*s,.2,2.9);ctx.stroke();
    ctx.fillStyle='rgba(255,130,150,.5)';
    ctx.beginPath();ctx.arc(x+14*s,y+10*s,4*s,0,6.283);ctx.arc(x+50*s,y+10*s,4*s,0,6.283);ctx.fill();
  }
}
function drawBG(){
  const t=G.t,d=G.dist;
  const g=ctx.createLinearGradient(0,0,0,GY);
  g.addColorStop(0,'#6fd0ff');g.addColorStop(.65,'#c9f2ff');g.addColorStop(1,'#fff6c8');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(840,85);
  ctx.save();ctx.rotate(t*.4);ctx.fillStyle='rgba(255,210,63,.55)';
  for(let i=0;i<12;i++){ctx.rotate(Math.PI/6);ctx.beginPath();ctx.moveTo(-7,-50);ctx.lineTo(0,-72);ctx.lineTo(7,-50);ctx.fill();}
  ctx.restore();
  ctx.fillStyle='#ffd23f';ctx.beginPath();ctx.arc(0,0,44,0,6.283);ctx.fill();
  ctx.fillStyle='#3d405b';ctx.beginPath();ctx.arc(-14,-6,4.5,0,6.283);ctx.arc(14,-6,4.5,0,6.283);ctx.fill();
  ctx.strokeStyle='#3d405b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,4,16,.25,2.9);ctx.stroke();
  ctx.fillStyle='rgba(255,120,120,.5)';ctx.beginPath();ctx.arc(-26,8,6,0,6.283);ctx.arc(26,8,6,0,6.283);ctx.fill();
  ctx.restore();
  RAINBOW.forEach((c,i)=>{
    ctx.strokeStyle=c;ctx.globalAlpha=.5;ctx.lineWidth=14;
    ctx.beginPath();ctx.arc(520,GY+60,330-i*14,Math.PI,0);ctx.stroke();
  });
  ctx.globalAlpha=1;
  const cx=[60,360,640,930,1180];
  cx.forEach((x0,i)=>{
    const sx=((x0-d*.12)%1300+1300)%1300-160;
    cloud(sx,70+(i%3)*38+Math.sin(t*.8+i)*4,.9+(i%2)*.3,i===1);
  });
  hills(d*.12,GY-95,26,'#a8e66b');
  hills(d*.28+200,GY-55,24,'#76d14a');
  const sp=300,off=d*.5;
  const base=Math.floor(off/sp);
  for(let k=-1;k<5;k++){
    const idx=base+k,x=k*sp-(off%sp)+60+pr(idx)*120;
    const fruit=['#ff4d4d','#ffb703','#ff7b00','#c77dff'][Math.floor(pr(idx+9)*4)];
    const s=.85+pr(idx+3)*.4,y=GY-4;
    ctx.fillStyle='#8a5a2f';ctx.fillRect(x-7*s,y-52*s,14*s,52*s);
    ctx.fillStyle='#3fae3b';ctx.beginPath();ctx.arc(x,y-78*s,40*s,0,6.283);ctx.arc(x-28*s,y-58*s,26*s,0,6.283);ctx.arc(x+28*s,y-58*s,26*s,0,6.283);ctx.fill();
    ctx.fillStyle=fruit;
    for(let j=0;j<5;j++){ctx.beginPath();ctx.arc(x+(pr(idx+j*7)-.5)*70*s,y-(58+pr(idx+j*13)*40)*s,5*s,0,6.283);ctx.fill();}
  }
}
function drawGround(){
  const d=G.dist;
  ctx.fillStyle='#a56a3a';ctx.fillRect(0,GY,W,H-GY);
  ctx.fillStyle='#8f5a30';
  const b=Math.floor(d/70);
  for(let k=-1;k<16;k++){
    const idx=b+k,x=k*70-(d%70)+pr(idx)*40,y=GY+32+pr(idx+5)*40;
    ctx.beginPath();ctx.ellipse(x,y,9+pr(idx+2)*8,4+pr(idx+7)*3,0,0,6.283);ctx.fill();
  }
  ctx.fillStyle='#58c840';ctx.fillRect(0,GY,W,16);
  ctx.fillStyle='#4aa936';ctx.fillRect(0,GY+14,W,3);
  ctx.fillStyle='#58c840';
  const o=d%36;
  for(let x=-36;x<W+36;x+=36){ctx.beginPath();ctx.arc(x-o+18,GY+14,9,0,Math.PI);ctx.fill();}
  const b2=Math.floor(d/150);
  for(let k=-1;k<8;k++){
    const idx=b2+k;if(pr(idx+11)<.35)continue;
    const x=k*150-(d%150)+pr(idx)*100,y=GY+9;
    ctx.fillStyle=RAINBOW[Math.abs(idx)%6];
    for(let i=0;i<5;i++){const a=i*1.2566;ctx.beginPath();ctx.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,3.2,0,6.283);ctx.fill();}
    ctx.fillStyle='#fff6a0';ctx.beginPath();ctx.arc(x,y,2.4,0,6.283);ctx.fill();
  }
}

/* ================= GAMBAR: RINTANGAN ================= */
function face(cx,cy,s){
  ctx.fillStyle='#fff';
  ctx.beginPath();ctx.arc(cx-8*s,cy,5.5*s,0,6.283);ctx.arc(cx+8*s,cy,5.5*s,0,6.283);ctx.fill();
  ctx.fillStyle='#222';
  ctx.beginPath();ctx.arc(cx-7*s,cy+1*s,2.6*s,0,6.283);ctx.arc(cx+9*s,cy+1*s,2.6*s,0,6.283);ctx.fill();
  ctx.strokeStyle='#222';ctx.lineWidth=2.4*s;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(cx-14*s,cy-9*s);ctx.lineTo(cx-3*s,cy-5*s);ctx.moveTo(cx+14*s,cy-9*s);ctx.lineTo(cx+3*s,cy-5*s);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-6*s,cy+11*s);ctx.lineTo(cx-2*s,cy+8*s);ctx.lineTo(cx+2*s,cy+11*s);ctx.lineTo(cx+6*s,cy+8*s);ctx.stroke();
}
function drawObs(o){
  const x=o.x,y=GY;
  ctx.fillStyle='rgba(0,0,0,.15)';ctx.beginPath();ctx.ellipse(x+o.w/2,y+3,o.w*.6,6,0,0,6.283);ctx.fill();
  if(o.t==='rock'){
    ctx.fillStyle='#8d99ae';ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-4,y-o.h*1.25,x+o.w+4,y-o.h*1.25,x+o.w,y);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.ellipse(x+o.w*.3,y-o.h*.7,9,5,-.6,0,6.283);ctx.fill();
    face(x+o.w/2,y-o.h*.45,.85);
  }else if(o.t==='log'){
    ctx.fillStyle='#8b5a2b';rr(x,y-o.h,o.w,o.h,10);ctx.fill();
    ctx.strokeStyle='#6f4520';ctx.lineWidth=2;
    for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x+18+i*14,y-o.h+5);ctx.lineTo(x+18+i*14,y-5);ctx.stroke();}
    ctx.fillStyle='#e9c490';ctx.beginPath();ctx.ellipse(x+8,y-o.h/2,9,o.h/2-1,0,0,6.283);ctx.fill();
    ctx.strokeStyle='#b88a52';ctx.beginPath();ctx.ellipse(x+8,y-o.h/2,5,o.h/2-8,0,0,6.283);ctx.stroke();
    face(x+o.w*.62,y-o.h*.5,.65);
  }else{
    ctx.fillStyle='#2f8f3a';
    for(let i=0;i<6;i++){
      const px=x+4+i*(o.w-8)/5;
      ctx.beginPath();ctx.moveTo(px-6,y-o.h*.55);ctx.lineTo(px,y-o.h-(i%2?0:7));ctx.lineTo(px+6,y-o.h*.55);ctx.fill();
    }
    ctx.fillStyle='#3fae3b';ctx.beginPath();ctx.ellipse(x+o.w/2,y-o.h*.38,o.w/2,o.h*.4,0,0,6.283);ctx.fill();
    face(x+o.w/2,y-o.h*.4,.75);
  }
}

/* ================= GAMBAR: KARAKTER (dipakai di game & menu) ================= */
function drawCharacter(c,ch,o){
  const t=o.t,dz=o.dizzy,onG=o.onG,S=o.s||1;
  c.save();
  if(o.alpha!=null)c.globalAlpha=o.alpha;
  c.translate(o.x,o.y);
  c.scale(S*(1+o.squash),S*(1-o.squash));
  c.translate(0,-38);c.rotate(o.rot);c.translate(0,38);
  c.lineCap='round';c.lineJoin='round';

  // ekor
  if(ch.tail==='fox'){
    c.save();c.translate(-26,-36);c.rotate(-.35+Math.sin(t*(onG?12:5))*.25);
    c.beginPath();c.ellipse(-30,0,34,14,0,0,6.283);c.fillStyle=ch.body;c.fill();
    c.save();c.clip();c.fillStyle=ch.tip;c.fillRect(-70,-20,22,40);c.restore();
    c.restore();
  }else if(ch.tail==='puff'){
    c.fillStyle=ch.tip;c.beginPath();c.arc(-34,-36+Math.sin(t*(onG?14:5))*2,11,0,6.283);c.fill();
    c.strokeStyle='#f3d9e6';c.lineWidth=2;c.stroke();
  }else if(ch.tail==='cat'){
    const w=Math.sin(t*(onG?9:4))*10;
    c.strokeStyle=ch.body;c.lineWidth=9;
    c.beginPath();c.moveTo(-26,-36);c.quadraticCurveTo(-60,-30,-54+w*.3,-70+w*.5);c.stroke();
    c.strokeStyle=ch.tip;c.beginPath();c.moveTo(-54+w*.3,-64+w*.5);c.lineTo(-54+w*.3,-71+w*.5);c.stroke();
  }else{
    c.fillStyle=ch.body;c.beginPath();c.arc(-32,-40,9,0,6.283);c.fill();
  }

  // kaki
  c.strokeStyle=ch.leg;c.lineWidth=9;
  const legs=[[-18,0],[-8,Math.PI],[10,Math.PI*.5],[20,Math.PI*1.5]];
  for(const [lx,ph] of legs){
    let fx=lx,fy=-3;
    if(onG){const s=Math.sin(t*14+ph);fx=lx+s*9;fy=-3-Math.max(0,Math.cos(t*14+ph))*7;}
    else if(dz){fx=lx+(lx>0?10:-10);fy=-12;}
    else{fx=lx+(lx>0?8:-8);fy=-14;}
    c.beginPath();c.moveTo(lx,-22);c.lineTo(fx,fy);c.stroke();
  }

  // badan
  c.fillStyle=ch.body;c.beginPath();c.ellipse(0,-36,32,22,0,0,6.283);c.fill();
  c.fillStyle=ch.belly;c.beginPath();c.ellipse(4,-28,22,11,0,0,6.283);c.fill();
  if(ch.stripes){
    c.strokeStyle=ch.stripes;c.lineWidth=4;
    for(const sx of [-16,-6,4]){c.beginPath();c.moveTo(sx,-57);c.lineTo(sx+1,-49);c.stroke();}
  }

  // hiasan leher
  const fl=Math.sin(t*12);
  if(ch.neck==='scarf'){
    c.fillStyle=ch.neckCol;c.beginPath();
    c.moveTo(10,-54);c.quadraticCurveTo(-8,-60+fl*5,-28,-48+fl*6);
    c.lineTo(-26,-38+fl*6);c.quadraticCurveTo(-6,-46,12,-42);c.closePath();c.fill();
    c.fillStyle='#ffd23f';
    c.beginPath();c.moveTo(-14,-54+fl*3);c.lineTo(-8,-55+fl*3);c.lineTo(-8,-44+fl*3);c.lineTo(-14,-44+fl*3);c.fill();
    c.fillStyle=ch.neckCol;c.beginPath();c.ellipse(18,-48,12,8,.3,0,6.283);c.fill();
  }else if(ch.neck==='bowtie'){
    c.fillStyle=ch.neckCol;c.beginPath();
    c.moveTo(20,-46);c.lineTo(6,-56);c.lineTo(6,-36);c.closePath();
    c.moveTo(20,-46);c.lineTo(34,-56);c.lineTo(34,-36);c.closePath();c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(20,-46,4,0,6.283);c.fill();
  }else if(ch.neck==='bell'){
    c.fillStyle=ch.neckCol;c.beginPath();c.ellipse(18,-47,13,5,.3,0,6.283);c.fill();
    c.fillStyle='#ffd23f';c.beginPath();c.arc(25,-41,5.5,0,6.283);c.fill();
    c.strokeStyle='#b8860b';c.lineWidth=1.5;c.beginPath();c.moveTo(21,-41);c.lineTo(29,-41);c.stroke();
  }else if(ch.neck==='kerchief'){
    c.fillStyle=ch.neckCol;c.beginPath();c.moveTo(6,-52);c.lineTo(34,-50);c.lineTo(21,-30);c.closePath();c.fill();
    c.fillStyle='#fff';
    for(const [px,py] of [[14,-46],[26,-45],[20,-38]]){c.beginPath();c.arc(px,py,2,0,6.283);c.fill();}
  }

  // telinga
  const tri=(a,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(a[2],a[3]);c.lineTo(a[4],a[5]);c.closePath();c.fill();};
  if(ch.ears==='fox'){
    tri([8,-72,4,-108,28,-84],ch.body);tri([26,-86,46,-108,46,-72],ch.body);
    tri([11,-78,10,-98,24,-85],ch.earIn);tri([31,-86,41,-99,43,-78],ch.earIn);
  }else if(ch.ears==='cat'){
    tri([8,-74,6,-102,28,-84],ch.body);tri([26,-84,44,-102,46,-72],ch.body);
    tri([11,-78,10,-95,23,-85],ch.earIn);tri([30,-85,41,-95,43,-78],ch.earIn);
  }else if(ch.ears==='long'){
    const sw=onG?Math.sin(t*12)*.12:(dz?.5:-.25);
    for(const ex of [16,34]){
      c.save();c.translate(ex,-82);c.rotate(-.18+sw+(ex>20?.2:0));
      c.fillStyle=ch.body;c.beginPath();c.ellipse(0,-22,8,26,0,0,6.283);c.fill();
      c.fillStyle=ch.earIn;c.beginPath();c.ellipse(0,-22,4,19,0,0,6.283);c.fill();
      c.restore();
    }
  }else{
    c.fillStyle=ch.body;c.beginPath();c.arc(9,-82,11,0,6.283);c.arc(43,-82,11,0,6.283);c.fill();
    c.fillStyle=ch.earIn;c.beginPath();c.arc(9,-82,5.5,0,6.283);c.arc(43,-82,5.5,0,6.283);c.fill();
  }

  // kepala
  c.fillStyle=ch.body;c.beginPath();c.arc(26,-62,24,0,6.283);c.fill();
  c.fillStyle=ch.muzzle;c.beginPath();c.ellipse(36,-54,17,11,0,0,6.283);c.fill();

  // aksesori kepala (ciri khas)
  if(ch.acc==='sprout'){
    c.save();c.translate(26,-86);c.rotate(Math.sin(t*8)*.15);
    c.strokeStyle='#3fae3b';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,-10);c.stroke();
    c.fillStyle='#52b788';
    c.save();c.translate(0,-10);c.rotate(-.7);c.beginPath();c.ellipse(-8,0,9,4.5,0,0,6.283);c.fill();c.restore();
    c.save();c.translate(0,-10);c.rotate(.7);c.beginPath();c.ellipse(8,0,9,4.5,0,0,6.283);c.fill();c.restore();
    c.restore();
  }else if(ch.acc==='flower'){
    c.save();c.translate(25,-82);
    c.fillStyle='#ff8fb8';
    for(let i=0;i<5;i++){const a=i*1.2566;c.beginPath();c.arc(Math.cos(a)*5,Math.sin(a)*5,4,0,6.283);c.fill();}
    c.fillStyle='#ffd23f';c.beginPath();c.arc(0,0,3.2,0,6.283);c.fill();
    c.restore();
  }else if(ch.acc==='star'){
    c.fillStyle='#ffd23f';c.strokeStyle='#ff9f1c';c.lineWidth=1.5;
    star(28,-80,7,Math.sin(t*3)*.2,c);c.fill();c.stroke();
  }else if(ch.acc==='hat'){
    c.save();c.translate(27,-84);c.rotate(.2);
    c.fillStyle='#ff595e';c.beginPath();c.moveTo(-11,0);c.lineTo(0,-28);c.lineTo(11,0);c.closePath();c.fill();
    c.strokeStyle='#ffd23f';c.lineWidth=3;
    c.beginPath();c.moveTo(-7,-8);c.lineTo(7,-8);c.moveTo(-4,-17);c.lineTo(4,-17);c.stroke();
    c.fillStyle='#ffd23f';c.beginPath();c.arc(0,-29,4.5,0,6.283);c.fill();
    c.restore();
  }

  // hidung, kumis, gigi
  c.fillStyle=ch.nose;c.beginPath();c.ellipse(50,-58,4.5*ch.nsz,3.5*ch.nsz,0,0,6.283);c.fill();
  if(ch.whisk){
    c.strokeStyle='#3a2a2a';c.lineWidth=1.5;
    c.beginPath();c.moveTo(46,-56);c.lineTo(63,-61);c.moveTo(46,-54);c.lineTo(64,-54);c.moveTo(46,-52);c.lineTo(62,-47);c.stroke();
  }
  if(ch.teeth&&!dz){
    c.fillStyle='#fff';c.strokeStyle='#e0b8c8';c.lineWidth=1;
    c.beginPath();c.rect(42,-52,5,6);c.fill();c.stroke();
  }
  // mata
  for(const ex of [20,37]){
    if(dz){
      c.strokeStyle='#3a2a2a';c.lineWidth=2.5;
      c.beginPath();c.arc(ex,-68,6,0,5);c.stroke();
      c.beginPath();c.arc(ex,-68,2.5,0,5);c.stroke();
    }else if(o.blink){
      c.strokeStyle='#3a2a2a';c.lineWidth=2.5;
      c.beginPath();c.arc(ex,-67,5,.1,Math.PI-.1);c.stroke();
    }else{
      c.fillStyle='#2b2020';c.beginPath();c.ellipse(ex,-68,5.5,7,0,0,6.283);c.fill();
      c.fillStyle='#fff';c.beginPath();c.arc(ex+1.6,-71,2.3,0,6.283);c.fill();
    }
  }
  c.fillStyle='rgba(255,105,135,.55)';c.beginPath();c.arc(14,-56,5,0,6.283);c.fill();
  if(dz){c.fillStyle='#3a2a2a';c.beginPath();c.ellipse(43,-50,3,4.2,0,0,6.283);c.fill();}
  else{c.strokeStyle='#3a2a2a';c.lineWidth=2;c.beginPath();c.arc(43,-54,5,.3,2.6);c.stroke();}
  c.restore();
}
function drawFox(){
  const f=fox,t=G.t;
  const dizzy=f.hurt>0||G.dead;
  const onG=f.onGround&&!dizzy;
  const bob=onG?Math.abs(Math.sin(t*14))*4:0;
  ctx.fillStyle='rgba(0,0,0,.18)';
  ctx.beginPath();ctx.ellipse(f.x,GY+3,34*(1-Math.min(.6,(GY-f.y)/300)),7,0,0,6.283);ctx.fill();
  const al=(f.inv>0&&!dizzy&&Math.floor(t*14)%2===0)?.45:null;
  drawCharacter(ctx,CHARS[chosen],{x:f.x,y:f.y-bob,t,rot:f.rot,squash:f.squash,onG,dizzy,blink:(t%3.4)<.12,alpha:al,s:1});
  if(dizzy){
    ctx.fillStyle='#ffd23f';ctx.strokeStyle='#ff9f1c';ctx.lineWidth=2;
    for(let k=0;k<3;k++){
      const a=t*9+k*2.094;
      star(f.x+26+Math.cos(a)*32,f.y-104+Math.sin(a)*10,8,a);ctx.fill();ctx.stroke();
    }
  }
}

/* ================= GAMBAR: ITEM, EFEK, HUD ================= */
function drawItem(it){
  const t=G.t,y=it.y+Math.sin(t*4+it.ph)*6;
  ctx.fillStyle='rgba(255,255,255,.88)';ctx.beginPath();ctx.arc(it.x,y,29,0,6.283);ctx.fill();
  ctx.strokeStyle='#ffd23f';ctx.lineWidth=4;ctx.stroke();
  ctx.fillStyle='#ffd23f';star(it.x+22,y-24,6,t*3);ctx.fill();
  drawIcon(ctx,it.item,it.x,y,38);
}
function elastic(x){const c=1.70158;x=Math.min(1,x)-1;return 1+(c+1)*x*x*x+c*x*x;}
function drawSpaced(text,cx,y,gap){
  const ws=[...text].map(ch=>ctx.measureText(ch).width);
  let x=cx-(ws.reduce((a,b)=>a+b,0)+gap*(ws.length-1))/2;
  ctx.textAlign='left';
  [...text].forEach((ch,i)=>{
    ctx.strokeText(ch,x,y);ctx.fillStyle=RAINBOW[i%6];ctx.fillText(ch,x,y);x+=ws[i]+gap;
  });
}
function drawLearn(){
  const L=G.learn;if(!L)return;
  const s=elastic(L.t/.5),a=Math.max(0,1-L.fade/.5);
  ctx.save();ctx.globalAlpha=a;
  const cx=W/2,cy=205;
  const gr=ctx.createRadialGradient(cx,cy,10,cx,cy,190*s);
  gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gr;ctx.beginPath();ctx.arc(cx,cy,190*s,0,6.283);ctx.fill();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.sin(L.t*5)*.08);ctx.scale(s,s);
  drawIcon(ctx,L.item,0,6,150);ctx.restore();
  ctx.save();ctx.translate(cx,335);ctx.scale(s,s);
  ctx.font='800 68px '+FONT;ctx.textBaseline='alphabetic';ctx.lineWidth=12;ctx.lineJoin='round';ctx.strokeStyle='#fff';
  drawSpaced(L.item.name.toUpperCase(),0,0,6);
  ctx.font='800 26px '+FONT;ctx.textAlign='center';
  const pw=110;rr(-pw/2,18,pw,36,18);ctx.fillStyle=L.item.type==='Buah'?'#ff6b6b':'#52b788';ctx.fill();
  ctx.fillStyle='#fff';ctx.fillText(L.item.type,0,45);
  ctx.restore();ctx.restore();
}
function drawBonk(){
  const b=G.bonk;if(!b)return;
  const s=elastic(b.t/.25),a=b.t>.6?Math.max(0,1-(b.t-.6)/.35):1;
  ctx.save();ctx.globalAlpha=a;ctx.translate(b.x,b.y-b.t*40);ctx.rotate(-.2);ctx.scale(s,s);
  ctx.font='800 64px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=12;ctx.lineJoin='round';
  ctx.strokeStyle='#d62828';ctx.strokeText(b.text,0,0);ctx.fillStyle='#ffd23f';ctx.fillText(b.text,0,0);
  ctx.restore();
}
function drawParts(){
  for(const p of G.parts){
    const a=Math.max(0,p.life/p.l0);ctx.globalAlpha=a;ctx.fillStyle=p.col;
    if(p.kind==='star'){star(p.x,p.y,p.size,p.rot);ctx.fill();}
    else if(p.kind==='dot'){ctx.beginPath();ctx.arc(p.x,p.y,p.size*a,0,6.283);ctx.fill();}
    else{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillRect(-5,-3,10,6);ctx.restore();}
  }
  ctx.globalAlpha=1;
}
function pill(x,y,w,text){
  rr(x,y,w,42,21);ctx.fillStyle='rgba(255,255,255,.88)';ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='#ffd23f';ctx.stroke();
  ctx.fillStyle='#3d405b';ctx.font='800 24px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,x+w/2,y+23);
}
function drawHUD(){
  ctx.font='30px '+EMOJI;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#000';
  for(let i=0;i<3;i++)ctx.fillText(i<G.lives?'❤️':'🤍',34+i*40,36);
  const m=score();
  pill(150,14,150,'🏃 '+m+' m');
  pill(312,14,120,'🧺 '+G.coins);
  pill(444,14,170,'⭐ Rekor '+Math.max(best,m));
  if(G.learned.size){
    ctx.font='800 15px '+FONT;ctx.fillStyle='#fff';ctx.textAlign='left';ctx.fillText('Koleksi:',14,GY+62);
    const gap=Math.min(34,(W-140)/G.learned.size),isz=Math.min(26,gap*.85);
    let i=0;
    for(const [k] of G.learned){drawIcon(ctx,ITEMS.find(x=>x.key===k),110+i*gap,GY+62,isz);i++;}
  }
  if(G.praise){
    const P=G.praise,s=elastic(P.t/.4),a=P.t>1.1?Math.max(0,1-(P.t-1.1)/.4):1;
    ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,92);ctx.scale(s,s);
    ctx.font='800 60px '+FONT;ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=12;ctx.lineJoin='round';
    ctx.strokeStyle='#fff';ctx.strokeText(P.text,0,0);ctx.fillStyle='#ff6b35';ctx.fillText(P.text,0,0);
    ctx.restore();
  }
}

function draw(){
  ctx.save();
  if(G.shake>0)ctx.translate((Math.random()-.5)*G.shake*28,(Math.random()-.5)*G.shake*28);
  drawBG();
  drawLearn();
  drawGround();
  for(const o of G.obs)drawObs(o);
  for(const i of G.items)drawItem(i);
  drawFox();
  drawParts();
  drawBonk();
  if(state!=='menu')drawHUD();
  if(G.flash>0){ctx.fillStyle='rgba(255,255,255,'+(G.flash/.35*.5)+')';ctx.fillRect(-20,-20,W+40,H+40);}
  ctx.restore();
}

/* ================= MENU PILIH KARAKTER ================= */
const previews=[];
(function buildMenu(){
  const box=document.getElementById('chars');
  CHARS.forEach((ch,i)=>{
    const b=document.createElement('button');b.type='button';b.className='card'+(i===chosen?' sel':'');
    const cv=document.createElement('canvas');cv.width=280;cv.height=300;
    const n=document.createElement('b');n.textContent=ch.name;
    const s=document.createElement('small');s.textContent=ch.tag;
    b.append(cv,n,s);
    b.addEventListener('click',()=>{
      chosen=i;try{localStorage.setItem('kikoChar',String(i));}catch(e){}
      box.querySelectorAll('.card').forEach((el,j)=>el.classList.toggle('sel',j===i));
      previews[i].hop=1;
      ac();startMusic();
      tone(660,990,.12,'triangle',.12);
    });
    box.appendChild(b);
    previews.push({c:cv.getContext('2d'),ch,hop:0});
  });
})();
function drawPreviews(dt){
  const t=performance.now()/1000;
  previews.forEach((p,i)=>{
    const c=p.c;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,140,150);
    p.hop=Math.max(0,p.hop-dt*2.2);
    const air=p.hop>0,lift=air?Math.sin((1-p.hop)*Math.PI)*34:0;
    const tt=t+i*.7,bob=air?0:Math.abs(Math.sin(tt*14))*4;
    c.fillStyle='rgba(0,0,0,.12)';c.beginPath();c.ellipse(66,141,Math.max(14,32-lift*.4),6,0,0,6.283);c.fill();
    drawCharacter(c,p.ch,{x:66,y:138-lift-bob,t:tt,rot:0,squash:0,onG:!air,dizzy:false,blink:(tt%3.4)<.12,alpha:null,s:.95});
  });
}

/* ================= LOOP & INPUT ================= */
let last=0;
function loop(ts){
  const dt=Math.min(.05,(ts-last)/1000||0);last=ts;
  if(state==='play'||state==='over'){if(!paused&&!quizOpen)update(dt);}
  else{G.t+=dt;G.dist+=120*dt;drawPreviews(dt);}
  draw();
  requestAnimationFrame(loop);
}
function start(){
  ac();resetAudio();warmTTS();reset();state='play';quizOpen=false;paused=false;
  document.getElementById('menu').hidden=true;
  document.getElementById('over').hidden=true;
  startMusic();applyMusic();
}
document.getElementById('startIntro').addEventListener('click',()=>{
  ac();warmTTS(); // buka izin audio browser dari sentuhan pertama
  document.getElementById('intro').hidden=true;
  document.getElementById('menu').hidden=false;
});
document.getElementById('play').addEventListener('click',start);
document.getElementById('retry').addEventListener('click',start);
document.getElementById('change').addEventListener('click',()=>{
  resetAudio();reset();state='menu';
  document.getElementById('over').hidden=true;
  document.getElementById('menu').hidden=false;
  applyMusic();
});
const muteBtn=document.getElementById('mute'),musicBtn=document.getElementById('music');
muteBtn.addEventListener('click',()=>{
  muted=!muted;muteBtn.textContent=muted?'🔇':'🔊';muteBtn.classList.toggle('off',muted);
  if(muted)resetAudio();
  else{ac();startMusic();}
  applyMusic();muteBtn.blur();
});
musicBtn.addEventListener('click',()=>{toggleMusic();musicBtn.blur();});
/* ================= IKON ================= */
function drawIcon(c,it,x,y,size){
  if(it.draw){c.save();c.translate(x,y);c.scale(size/40,size/40);it.draw(c);c.restore();}
  else{c.font=size+'px '+EMOJI;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.fillText(it.e,x,y+size*.05);}
}
function iconCanvas(it,px){
  const cv=document.createElement('canvas');cv.width=cv.height=px*2;
  drawIcon(cv.getContext('2d'),it,px,px,px*1.7);
  return cv;
}
function score(){return Math.floor(G.dist/60)+G.bonus;}

/* ================= PENGATURAN SUARA ================= */
const setEl=document.getElementById('settings');
const vMusic=document.getElementById('vMusic'),vSfx=document.getElementById('vSfx'),vVoice=document.getElementById('vVoice'),tMusic=document.getElementById('tMusic');
function syncUI(){
  vMusic.value=Math.round(S.music*100);vSfx.value=Math.round(S.sfx*100);vVoice.value=Math.round(S.voice*100);
  tMusic.textContent=S.musicOff?'OFF':'ON';tMusic.classList.toggle('off',S.musicOff);
  musicBtn.classList.toggle('off',S.musicOff);
}
function toggleMusic(){
  S.musicOff=!S.musicOff;saveS();
  if(!S.musicOff){ac();startMusic();}
  applyMusic();syncUI();
}
vMusic.addEventListener('input',()=>{S.music=vMusic.value/100;saveS();applyMusic();});
vMusic.addEventListener('change',()=>{ac();startMusic();});
vSfx.addEventListener('input',()=>{S.sfx=vSfx.value/100;saveS();if(sfxGain)sfxGain.gain.value=S.sfx;});
vSfx.addEventListener('change',()=>{sfx.coin();});
vVoice.addEventListener('input',()=>{S.voice=vVoice.value/100;saveS();});
vVoice.addEventListener('change',()=>{if(!muted&&!speaking&&!queue.length)say('Apel');});
tMusic.addEventListener('click',toggleMusic);
document.getElementById('gear').addEventListener('click',()=>{paused=true;setEl.hidden=false;ac();});
document.getElementById('closeSet').addEventListener('click',()=>{paused=false;setEl.hidden=true;});
syncUI();

/* ================= KUIS ================= */
const EM={kiko:'🦊',pipi:'🐰',momo:'🐱',bobo:'🐻'};
const quizEl=document.getElementById('quiz'),qTag=document.getElementById('qtag'),qText=document.getElementById('qtext'),
      qBody=document.getElementById('qbody'),qFb=document.getElementById('qfb'),qRepeat=document.getElementById('qrepeat');
let quizAnswered=false,quizSpeakText='';

function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function learnedItems(){return [...G.learned.keys()].map(k=>ITEMS.find(x=>x.key===k));}
function pickOthers(target,n){
  let pool=learnedItems().filter(x=>x!==target);
  if(pool.length<n)pool=pool.concat(shuffle(ITEMS.filter(x=>x!==target&&!pool.includes(x))));
  return shuffle(pool).slice(0,n);
}
function mkChoice(children){
  const b=document.createElement('button');b.type='button';b.className='choice';
  children.forEach(c=>b.appendChild(c));return b;
}
function txt(t,cls){const d=document.createElement('div');if(cls)d.className=cls;d.textContent=t;return d;}
function setQ(display,speech){qText.textContent=display;quizSpeakText=speech;say(speech);}
function popConfetti(){
  const em=['⭐','🎉','✨','🌟','🍎','🥕'];
  for(let i=0;i<26;i++){
    const s=document.createElement('span');s.textContent=em[i%em.length];
    s.style.cssText='position:fixed;left:50%;top:45%;font-size:'+(20+Math.random()*22)+'px;pointer-events:none;z-index:60';
    document.body.appendChild(s);
    const dx=(Math.random()-.5)*window.innerWidth*.8,dy=(Math.random()-.8)*window.innerHeight*.6,rot=(Math.random()-.5)*540;
    const a=s.animate([
      {transform:'translate(-50%,-50%) scale(.4)',opacity:1},
      {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) rotate('+rot+'deg) scale(1.2)',opacity:0}
    ],{duration:1100+Math.random()*500,easing:'cubic-bezier(.2,.8,.3,1)'});
    a.onfinish=()=>s.remove();
  }
}
function quizSuccess(speech){
  G.bonus+=10;G.praise={t:0,text:'Bonus +10 ⭐'};
  qFb.textContent='🎉 Hebat! Bonus +10';
  sfx.cheer();popConfetti();say(speech||'Hebat!');
}
function answerSingle(ok,chosenBtn,correctBtn,item,goodSpeech,badSpeech){
  if(quizAnswered)return;quizAnswered=true;
  qBody.querySelectorAll('button').forEach(b=>b.disabled=true);
  if(ok){chosenBtn.classList.add('good');quizSuccess(goodSpeech);}
  else{
    chosenBtn.classList.add('bad');correctBtn.classList.add('good');
    qFb.textContent=(item.type&&correctBtn.textContent.match(/Buah|Sayur/))?'Ups! '+item.name+' itu '+item.type.toLowerCase()+' 🙂':'Ups! Yang benar: '+item.name+' 🙂';
    say(badSpeech,{item,rec:item.key}); // tanpa pengurangan nyawa, tampilkan jawaban benar + sebut namanya
  }
  closeQuizSoon();
}
function closeQuizSoon(){
  const t0=performance.now();
  const iv=setInterval(()=>{
    const el=performance.now()-t0;
    if((!speaking&&!queue.length&&el>1500)||el>6000){clearInterval(iv);closeQuiz();}
  },150);
}
function closeQuiz(){
  quizEl.hidden=true;quizOpen=false;
  fox.inv=Math.max(fox.inv,1.4); // sebentar kebal agar anak tidak langsung menabrak setelah lanjut bermain
}
function startQuiz(){
  const L=learnedItems();
  if(!L.length)return;
  let type=['listen','cat','match'][Math.floor(Math.random()*3)];
  const catPool=L.filter(x=>!x.amb);
  if(type==='cat'&&!catPool.length)type='listen';
  if(type==='match'&&L.length<3)type='listen';
  quizOpen=true;quizAnswered=false;
  qBody.innerHTML='';qFb.textContent='';
  const ch=CHARS[chosen];
  qTag.textContent=EM[ch.id]+' Kuis '+ch.name.split(' ')[0]+'!';

  if(type==='listen'){ // Tebak nama: dengar nama, pilih gambar
    const target=L[Math.floor(Math.random()*L.length)];
    const opts=shuffle([target,...pickOthers(target,2)]);
    const btns=new Map();
    setQ('Mana yang namanya '+target.name.toUpperCase()+'?','Mana yang namanya '+target.name+'?');
    opts.forEach(it=>{
      const b=mkChoice([iconCanvas(it,56)]);btns.set(it,b);
      b.addEventListener('click',()=>answerSingle(it===target,b,btns.get(target),target,'Hebat!',target.name));
      qBody.appendChild(b);
    });
  }else if(type==='cat'){ // Buah atau sayur?
    const target=catPool[Math.floor(Math.random()*catPool.length)];
    const head=document.createElement('div');head.className='qhead';
    const cv=iconCanvas(target,70);cv.className='bigicon';head.appendChild(cv);head.appendChild(txt(target.name,'qname'));
    qBody.appendChild(head);
    setQ('Ini buah atau sayur?',target.name+'. Buah atau sayur?');
    const fact=target.name+' itu '+target.type.toLowerCase();
    const bs={};
    ['Buah','Sayur'].forEach(k=>{
      const b=mkChoice([txt((k==='Buah'?'🍎 ':'🥕 ')+k)]);bs[k]=b;
      b.addEventListener('click',()=>answerSingle(k===target.type,b,bs[target.type],target,'Betul! '+fact,fact));
      qBody.appendChild(b);
    });
  }else{ // Pasangkan gambar dengan nama
    const trio=shuffle(L.slice()).slice(0,3);
    const left=shuffle(trio.slice()),right=shuffle(trio.slice());
    setQ('Pasangkan gambar dengan namanya!','Pasangkan gambar dengan namanya!');
    const pair=document.createElement('div');pair.className='pair';
    const cl=document.createElement('div');cl.className='col';
    const cr=document.createElement('div');cr.className='col';
    let sel=null,selBtn=null,done=0,mistakes=0;
    const lb=new Map();
    left.forEach(it=>{
      const b=mkChoice([iconCanvas(it,44)]);lb.set(it,b);
      b.addEventListener('click',()=>{
        if(quizAnswered||b.classList.contains('good'))return;
        if(selBtn)selBtn.classList.remove('sel');
        sel=it;selBtn=b;b.classList.add('sel');
      });
      cl.appendChild(b);
    });
    right.forEach(it=>{
      const b=mkChoice([txt(it.name)]);
      b.addEventListener('click',()=>{
        if(quizAnswered||b.classList.contains('good'))return;
        if(!sel){qFb.textContent='Pilih gambarnya dulu ya 👈';return;}
        const l=lb.get(sel);
        if(sel===it){
          l.classList.remove('sel');l.classList.add('good');b.classList.add('good');l.disabled=true;b.disabled=true;
          done++;qFb.textContent='';sel=null;selBtn=null;
          say(it.name,{item:it,rec:it.key});
          if(done===3){
            quizAnswered=true;
            if(mistakes===0)quizSuccess('Hebat!');
            else{qFb.textContent='👍 Bagus! Semua berhasil dipasangkan';say('Bagus!');}
            closeQuizSoon();
          }
        }else{
          mistakes++;
          const nm=sel.name;
          l.classList.remove('sel');
          [l,b].forEach(x=>{x.classList.remove('bad');void x.offsetWidth;x.classList.add('bad');});
          setTimeout(()=>{l.classList.remove('bad');b.classList.remove('bad');},450);
          say('Ini '+nm);
          sel=null;selBtn=null;qFb.textContent='Coba lagi ya! 💪';
        }
      });
      cr.appendChild(b);
    });
    pair.appendChild(cl);pair.appendChild(cr);qBody.appendChild(pair);
  }
  quizEl.hidden=false;
}
qRepeat.addEventListener('click',()=>{if(!speaking&&!queue.length&&quizSpeakText)say(quizSpeakText);});

document.addEventListener('keydown',e=>{
  if(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'){
    if(state==='play'){e.preventDefault();jump();}
  }
});
document.getElementById('wrap').addEventListener('pointerdown',e=>{
  if(state==='play'){e.preventDefault();jump();}
});
document.addEventListener('visibilitychange',()=>{
  if(!AC)return;
  if(document.hidden)AC.suspend();else AC.resume();
});

(document.fonts&&document.fonts.load?document.fonts.load('800 40px "Baloo 2"'):Promise.resolve())
  .catch(()=>{}).then(()=>requestAnimationFrame(loop));
})();
