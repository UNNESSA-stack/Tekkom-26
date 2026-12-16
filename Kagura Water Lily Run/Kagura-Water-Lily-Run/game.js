(()=>{'use strict';
const W=1280,H=720,GY=585,TAU=Math.PI*2;
const PS=.74; /* skala karakter utama (-26%) */
const LAND_TIME=.14;
const cv=document.getElementById('c');
let ctx=cv.getContext('2d');
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.floor(Math.random()*a.length)];

/* ================= ASSETS ================= */
const A={bg:null,bg2:null,bg3:null,en3:null,spr:null,bg4:null,en4:null,bg5:null,en5:null};
A.run=null; // sprite lari opsional; null memakai animasi sebelumnya
/* ===== SISTEM LEVEL ===== */
const L1_DUR=60;   /* durasi Level 1 (detik) */
const L3_DUR=75;   /* durasi Level 3 (detik) sebelum transisi ke Level 4 */
const L4_DUR=75;   /* durasi Level 4 (detik) sebelum transisi ke Level 5 */
const WITCH_AT=45; /* detik sebelum Penjaga Gerhana muncul */
const BOSS_AT=55;  /* detik di Level 5 sebelum boss muncul */
const DUR=[0,L1_DUR,60,L3_DUR,L4_DUR]; /* Level 5 dan 6 berakhir saat boss kalah */
const ULT_LOTUS=2,ULT_KILL=7,ULT_BOSS=3; /* isi meter ultimate per teratai / per musuh dikalahkan / per pukulan ke boss (dikali ultGain karakter). Teratai sengaja kecil: ultimate harus didapat dari melawan musuh */
const TR_DUR=4.6;  /* durasi animasi transisi menuju Level 2 (detik) */
const TR_SWAP=1.25;/* detik ke dalam transisi saat stage berpindah ke 2 */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{console.warn('Aset gagal dimuat:',src);r(null)};i.src=src;});}
const SP={n:6,cw:0,ch:0};
/* ================= KARAKTER (bisa diganti di layar judul) =================
   Tiap karakter: sprite lari 8 frame (run), sprite aksi 6 frame (spr: 3=udara, 4=mendarat/terkena, 5=tebas/ultimate),
   potret HUD (por), warna aksen, warna efek, dan gaya ultimate. Untuk menambah karakter, tambahkan satu objek di CHARS
   lalu muat asetnya di bagian Promise.all (lihat akhir berkas). */
const CHARS=[
  {id:'kagura',name:'Kagura',sub:'Payung Teratai',perk:'★ Ultimate terisi +30% cepat',perk2:'★ C: Layang Teratai',glide:true,ultGain:1.3,ultDur:1.3,weapon:'payung',acc:'217,166,255',fx:'255,150,230',fx2:'255,200,255',ultName:'Badai Teratai',
   ult:{flash:'255,170,240',r1:'255,120,230',r2:'190,140,255',parts:['255,130,230','200,150,255','255,230,250']}},
  {id:'hoshi',name:'Hoshi',sub:'Rubah Lentera',perk:'★ Lentera menarik teratai',perk2:'★ Z: ayunan tongkat',swing:true,magnet:260,scale:1.12,weapon:'tongkat lentera',
   tail:{rx:[248, 241, 243, 225, 240, 242, 240, 226],ry:[210, 213, 210, 203, 210, 214, 210, 203],len:125,amp:7},acc:'124,240,216',fx:'110,255,215',fx2:'255,225,150',ultName:'Pusaran Lentera',
   ult:{flash:'120,255,225',r1:'90,255,210',r2:'255,215,120',parts:['120,255,220','255,220,130','230,255,250']}},
  {id:'raika',name:'Raika',sub:'Penari Kipas Petir',perk:'★ Tebasan kipas +35% luas',perk2:'★ Skill: Lempar Kipas  [C]',fan:true,atkR:1.35,weapon:'kipas besi',acc:'255,214,90',fx:'255,235,120',fx2:'140,200,255',ultName:'Tarian Guntur',ultc:[.5,.5],
   ult:{flash:'170,215,255',r1:'255,235,110',r2:'110,170,255',parts:['255,235,110','120,180,255','255,255,255']}},
  {id:'tanuki',name:'Tanuki',sub:'Penari Gendang Maple',perk:'★ Perisai daun otomatis',perk2:'★ Tahan 1 hit / 7 detik',shield:7,drum:true,weapon:'tsuzumi',acc:'255,150,70',fx:'255,175,85',fx2:'255,230,150',ultName:'Hujan Daun Maple',ultc:[.5,.5],ultNormal:true,ultSpin:14,
   outline:{col:'rgba(70,24,10,.9)',r:3.5},
   ult:{flash:'255,160,70',r1:'255,120,40',r2:'255,215,110',parts:['255,90,40','255,160,50','255,215,100']}}];
let CH=CHARS[0];
const charOk=c=>!!(c&&(c.run||c.spr));
/* Outline gelap tipis, dirender SEKALI per lembar sprite (ukuran sama, jadi seluruh kode frame tetap berlaku).
   Sprite Kagura berwarna terang/ungu muda; outline gelap memisahkan siluetnya dari latar ungu. */
const OUTLINE_COL='rgba(28,10,62,.92)',OUTLINE_R=4.5; /* warna & tebal outline Kagura (piksel sprite sumber; di layar sekitar 2,3 px) */
function outlineSheet(img,col,r){
  const w=img.width,h=img.height,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');
  const t=document.createElement('canvas');t.width=w;t.height=h;const tg=t.getContext('2d');
  for(let k=0;k<16;k++){const a=k/16*TAU;tg.drawImage(img,Math.cos(a)*r,Math.sin(a)*r);}
  tg.globalCompositeOperation='source-in';tg.fillStyle=col;tg.fillRect(0,0,w,h); // semua salinan geser jadi satu warna
  g.drawImage(t,0,0);
  g.globalCompositeOperation='destination-out';for(let k=0;k<3;k++)g.drawImage(img,0,0); // hapus outline di bawah area sprite (jubah tembus pandang tidak jadi gelap)
  g.globalCompositeOperation='source-over';g.drawImage(img,0,0); // sprite asli di atas
  return o;
}
function setChar(i){
  const c=CHARS[i];if(!charOk(c)||!isOwned(c))return;
  if(c.id==='kagura'){ // hanya Kagura; karakter lain tidak diubah
    try{if(c.run&&!c.runO)c.runO=outlineSheet(c.run,OUTLINE_COL,OUTLINE_R);if(c.spr&&!c.sprO)c.sprO=outlineSheet(c.spr,OUTLINE_COL,OUTLINE_R);}catch(e){}
  }
  if(c.outline){try{if(c.run&&!c.runO)c.runO=outlineSheet(c.run,c.outline.col,c.outline.r);if(c.spr&&!c.sprO)c.sprO=outlineSheet(c.spr,c.outline.col,c.outline.r);}catch(e){}}
  CH=c;A.run=c.runO||c.run;A.spr=c.sprO||c.spr;A.por=c.por;
  if(A.spr){{const n=Math.round(A.spr.width/458);SP.n=(n>6&&Math.abs(A.spr.width-n*458)<2)?n:6;}SP.cw=A.spr.width/SP.n;SP.ch=A.spr.height;}
  drawPlayer.runRig=null; /* rig cadangan hanya untuk sprite Kagura lama */
  try{localStorage.setItem('kagura_char',c.id);}catch(e){}
}
function cycleChar(d){
  const ids=CHARS.map((c,i)=>i).filter(i=>charOk(CHARS[i])&&isOwned(CHARS[i]));if(ids.length<2)return;
  const k=ids.indexOf(CHARS.indexOf(CH));setChar(ids[(k+d+ids.length)%ids.length]);Snd.ui();
}
const CARD={w:312,h:112,gap:18,y:596};
function charCards(){
  const ids=CHARS.map((c,i)=>i).filter(i=>charOk(CHARS[i]));
  CARD.w=Math.min(312,Math.floor((W-60-CARD.gap*Math.max(0,ids.length-1))/Math.max(1,ids.length)));
  const x0=W/2-(ids.length*CARD.w+(ids.length-1)*CARD.gap)/2;
  return ids.map((ci,k)=>({ci,x:x0+k*(CARD.w+CARD.gap)}));
}
function charCardAt(px,py){
  const cs=charCards();if(cs.length<2)return -1;
  for(const c of cs)if(px>=c.x&&px<=c.x+CARD.w&&py>=CARD.y&&py<=CARD.y+CARD.h)return c.ci;
  return -1;
}
function drawCharSelect(){
  const cs=charCards();if(cs.length<2)return;
  txt('◀  PILIH KARAKTER  ▶   (← → / A D atau ketuk kartu)',W/2,CARD.y-12,14,'#e9d8ff','center','700');
  for(const {ci,x} of cs){
    const c=CHARS[ci],sel=c===CH,y=CARD.y;
    ctx.save();
    ctx.beginPath();ctx.roundRect(x,y,CARD.w,CARD.h,16);
    const g=ctx.createLinearGradient(0,y,0,y+CARD.h);g.addColorStop(0,sel?'rgba(54,26,120,.92)':'rgba(30,14,70,.78)');g.addColorStop(1,'rgba(14,6,44,.9)');
    ctx.fillStyle=g;if(sel){ctx.shadowColor=`rgba(${c.acc},.85)`;ctx.shadowBlur=22;}ctx.fill();ctx.shadowBlur=0;
    ctx.lineWidth=sel?3:1.5;ctx.strokeStyle=sel?`rgba(${c.acc},.95)`:'rgba(255,255,255,.25)';ctx.stroke();
    ctx.beginPath();ctx.roundRect(x,y,CARD.w,CARD.h,16);ctx.clip();
    if(c.run){const f=Math.floor(T*(sel?9:5))%8,sc=.29;ctx.globalAlpha=sel?1:.62;ctx.drawImage(c.run,f*458,0,458,360,x+2,y+CARD.h-360*sc-6,458*sc,360*sc);ctx.globalAlpha=1;}
    const ky=c.perk2?[26,44,62,96]:[32,52,74,95],tx=CARD.w<300?116:128;
    txt(c.name,x+tx,y+ky[0],24,sel?'#fff':'#cdbcf0','left','800');
    txt(c.sub,x+tx,y+ky[1],13,`rgb(${c.acc})`,'left','700');
    txt(c.perk,x+tx,y+ky[2],12,'#ffe9a8','left','600');
    if(c.perk2)txt(c.perk2,x+tx,y+79,12,'#ffe9a8','left','600');
    txt('Ultimate: '+c.ultName,x+tx,y+ky[3],12,'#bba6ee','left','600');
    if(!isOwned(c)){ /* kartu terkunci: harga + ajakan ke Toko */
      ctx.fillStyle='rgba(8,3,28,.93)';ctx.fillRect(x,y,CARD.w,CARD.h);
      drawLock(x+tx+12,y+30,1.1);txt('TERKUNCI',x+tx+34,y+36,15,'#ffd5f0','left','800');
      lotusShape(x+tx+12,y+72,.5,0);txt(PRICE[c.id]+' teratai',x+tx+34,y+74,18,'#ffe9a8','left','800');
      txt('Ketuk untuk beli di Toko',x+tx,y+100,11,'#bba6ee','left','600');
    }
    ctx.restore();
  }
}
function charHint(){
  if(charCards().filter(c=>isOwned(CHARS[c.ci])).length<2)return;
  if(!(state==='over'&&over_t>.8||state==='win'&&win_t>1.6))return;
  txt('◀ ▶  ganti karakter: '+CH.name,W/2,H-24,16,'#e9d8ff','center','700');
}

/* sprite kipas lempar: digambar sekali lewat kode (poros di (84,136), pusat putar di (84,89)) */
const FANSPR=(()=>{const c=document.createElement('canvas');c.width=c.height=168;const g=c.getContext('2d');if(!g)return c;
  const px=84,py=136,R=86,a0=-Math.PI/2-1.08,a1=-Math.PI/2+1.08,N=9;
  for(let i=0;i<N;i++){const s=a0+(a1-a0)*i/N,e=a0+(a1-a0)*(i+1)/N,mid=i>=3&&i<=5;
    g.beginPath();g.moveTo(px,py);g.arc(px,py,R,s,e);g.closePath();
    g.fillStyle=mid?(i===4?'#2f63ff':'#4b86ff'):(i%2?'#dfe3f4':'#f7f5ff');g.fill();}
  g.strokeStyle='#3b2b24';g.lineWidth=2;
  for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*R,py+Math.sin(a)*R);g.stroke();}
  g.strokeStyle='#f2c14e';g.lineWidth=6;g.beginPath();g.arc(px,py,R-1,a0,a1);g.stroke();
  g.lineWidth=5;for(const a of [a0,a1]){g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*R,py+Math.sin(a)*R);g.stroke();}
  g.fillStyle='#3b2b24';g.beginPath();g.roundRect(px-6,py-4,12,26,4);g.fill();
  g.fillStyle='#f2c14e';g.beginPath();g.arc(px,py,6,0,TAU);g.fill();
  const bx=px,by=py-R*.55,k=22,B=[[.2,-1],[-.5,.15],[-.05,.15],[-.25,1],[.5,-.25],[.08,-.25],[.45,-1]];
  g.beginPath();B.forEach(([x,y],i)=>i?g.lineTo(bx+x*k,by+y*k):g.moveTo(bx+x*k,by+y*k));g.closePath();
  g.fillStyle='#ffe566';g.fill();g.lineWidth=1.5;g.strokeStyle='#fff6c2';g.stroke();
  return c;})();
/* glow sprites (cached) */
const glowCache={};
function glow(color){if(glowCache[color])return glowCache[color];const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,color);gr.addColorStop(.35,color.replace(/[\d.]+\)$/,'.35)'));gr.addColorStop(1,color.replace(/[\d.]+\)$/,'0)'));g.fillStyle=gr;g.fillRect(0,0,128,128);return glowCache[color]=c;}
function glowAt(x,y,r,color,a=1){ctx.globalAlpha=a;ctx.drawImage(glow(color),x-r,y-r,r*2,r*2);ctx.globalAlpha=1;}

/* ================= AUDIO (WebAudio sintesis, tanpa file) ================= */
const Snd=(()=>{
  let ac,master,sfx,mus,nb,muted=false,step=0,nextT=0,level=0,dawnMusic=false;
  const SC=[0,2,3,7,8,12,14,15,19,20]; // skala hirajoshi ala koto
  const F=d=>220*Math.pow(2,SC[d]/12);
  const DAWN_MELODY=[0,3,5,-1,4,3,2,-1,1,3,6,-1,5,3,2,-1];
  const MEL=[[5,-1,3,-1,4,3,2,-1],[2,3,-1,4,5,-1,7,-1],[5,4,3,-1,2,0,-1,1],[3,-1,2,3,4,-1,5,-1]];
  function init(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    master=ac.createGain();master.gain.value=muted?0:.8;master.connect(ac.destination);
    sfx=ac.createGain();sfx.gain.value=.65;sfx.connect(master);
    mus=ac.createGain();mus.gain.value=.3;mus.connect(master);
    const d=ac.createDelay();d.delayTime.value=.31;const fb=ac.createGain();fb.gain.value=.38;d.connect(fb);fb.connect(d);mus.connect(d);d.connect(master);
    nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const ch=nb.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;
    nextT=ac.currentTime+.15;setInterval(sched,90);}
  function resume(){init();if(ac&&ac.state==='suspended')ac.resume();}
  function tone(f,t,dur,type,vol,dest,to){if(!ac||!isFinite(f)||(to&&!isFinite(to)))return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(Math.max(25,to),t+dur);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest);o.start(t);o.stop(t+dur+.05);}
  function noise(t,dur,vol,dest,f0,f1,q=1){if(!ac)return;const s=ac.createBufferSource();s.buffer=nb;const b=ac.createBiquadFilter();b.type='bandpass';b.Q.value=q;b.frequency.setValueAtTime(f0,t);b.frequency.exponentialRampToValueAtTime(f1,t+dur);const g=ac.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(b);b.connect(g);g.connect(dest);s.start(t);s.stop(t+dur+.05);}
  function pluck(f,t,v){tone(f,t,.9,'triangle',v,mus);tone(f*2,t,.35,'sine',v*.35,mus);}
  function sched(){if(!ac||ac.state!=='running')return;const sd=60/(92+level*3)/2;
    while(nextT<ac.currentTime+.3){
      if(dawnMusic){
        const i=step%DAWN_MELODY.length,n=DAWN_MELODY[i];
        if(n>=0)pluck(F(n)*1.5,nextT,.14);
        if(i%4===0)tone(F(i<8?0:2)/2,nextT,1.42,'sine',.16,mus);
        nextT+=.36;step++;continue;
      }
      const s=step%32,bar=Math.floor(s/8),i=s%8,m=MEL[(bar+(Math.floor(step/32)%2)*2)%4][i];
      if(m>=0)pluck(F(m),nextT,.16);
      if(i===0){tone(F(0)/2,nextT,sd*7,'sine',.22,mus);tone(F(0),nextT,sd*3,'triangle',.05,mus);}
      if(i===4&&bar%2)tone(F(3)/2,nextT,sd*3,'sine',.14,mus);
      if(level>=1&&(i===0||i===4)){tone(130,nextT,.2,'sine',.3,mus,45);}
      if(level>=2&&i%2===1)noise(nextT,.05,.05,mus,7000,9000,2);
      if(level>=3&&i===6)tone(F(7),nextT,.4,'sine',.07,mus);
      nextT+=sd;step++;}}
  const S={
    resume,get muted(){return muted;},
    set level(v){level=Math.min(4,v);},
    dawn(on){if(dawnMusic!==on){dawnMusic=on;step=0;}},
    breeze(){if(ac)noise(ac.currentTime,.60,.12,sfx,480,900,.7);},
    glide(){if(!ac)return;const t=ac.currentTime;
      noise(t,.38,.12,sfx,850,1700,.75);
      tone(523,t,.35,'sine',.12,sfx);tone(785,t+.08,.38,'triangle',.085,sfx);
    },
    toggle(){muted=!muted;if(master)master.gain.value=muted?0:.8;},
    duck(on){if(mus)mus.gain.setTargetAtTime(on?.08:.3,ac.currentTime,.1);},
    jump(d){if(!ac)return;const t=ac.currentTime;tone(d?520:360,t,.18,'sine',.3,sfx,d?1100:760);},
    coin(n){if(!ac)return;const t=ac.currentTime,f=F(n%7+3);tone(f*2,t,.3,'triangle',.28,sfx);tone(f*3,t+.06,.35,'sine',.18,sfx);},
    slash(){if(!ac)return;const t=ac.currentTime;noise(t,.22,.35,sfx,1200,5200,.8);tone(700,t,.15,'triangle',.12,sfx,200);},
    pop(){if(!ac)return;const t=ac.currentTime;tone(620,t,.16,'square',.14,sfx,160);tone(900,t+.04,.2,'sine',.2,sfx,300);},
    hit(){if(!ac)return;const t=ac.currentTime;tone(220,t,.4,'sawtooth',.28,sfx,50);noise(t,.3,.3,sfx,900,120);},
    crow(){if(!ac||muted)return;const t=ac.currentTime;
      noise(t,1.4,.045,sfx,240,135,.8);
      tone(73,t,.95,'sine',.04,sfx,51);
      for(const [delay,pitch] of [[0,650],[.27,540]]){
        noise(t+delay,.2,.065,sfx,pitch*2,pitch,2.4);
        tone(pitch,t+delay,.15,'sawtooth',.018,sfx,pitch*.56);
      }},
    warn(){if(!ac)return;const t=ac.currentTime;tone(880,t,.08,'sine',.07,sfx,1000);},
    ult(){if(!ac)return;const t=ac.currentTime;noise(t,1.1,.5,sfx,200,6000,.6);[0,3,5,7].forEach((d,i)=>tone(F(d)*2,t+i*.07,1.1,'sine',.22,sfx));tone(70,t,.9,'sine',.5,sfx,30);},
    drum(){if(!ac)return;const t=ac.currentTime;tone(300,t,.22,'sine',.4,sfx,115);noise(t,.07,.22,sfx,2200,900,1.3);tone(560,t+.012,.12,'triangle',.12,sfx,260);},
    shield(){if(!ac)return;const t=ac.currentTime;[4,6,9].forEach((d,i)=>tone(F(d)*2,t+i*.06,.45,'triangle',.16,sfx));},
    block(){if(!ac)return;const t=ac.currentTime;noise(t,.3,.32,sfx,4200,900,.9);tone(F(9),t,.35,'triangle',.22,sfx,F(4));tone(180,t,.25,'sine',.3,sfx,70);},
    ready(){if(!ac)return;const t=ac.currentTime;[5,7,9].forEach((d,i)=>tone(F(d),t+i*.09,.4,'triangle',.2,sfx));},
    over(){if(!ac)return;const t=ac.currentTime;[7,4,3,0].forEach((d,i)=>tone(F(d),t+i*.28,.7,'triangle',.28,sfx));},
    ui(){if(!ac)return;const t=ac.currentTime;tone(F(5),t,.2,'triangle',.22,sfx);tone(F(7),t+.08,.25,'triangle',.2,sfx);}
  };return S;})();

/* ================= STATE ================= */
let newRec=false,state='load',T=0,time=0,spd=0,score=0,lotus=0,best=0,combo=0,comboT=0,flash=0,flashC='255,255,255',level=0,coinChain=0,over_t=0,slow=1;
let boss=null,win_t=0,flockCall=-1,darkSceneTime=0;
let stage=1,stT=0,inTrans=false,tr=0,trFrom=1,bgFrom=1,bgTo=1,bgMix=1; /* stage: 1/2 • stT: waktu di stage ini • tr: waktu transisi • bgMix: 0=Level1, 1=Level2 */
try{best=+localStorage.getItem('kagura_best')||0;}catch(e){}
/* ===== EKONOMI TOKO: dompet teratai, karakter yang dimiliki, Kunci Bangkit (tersimpan permanen) ===== */
const PRICE={hoshi:500,raika:1000,tanuki:1500}; /* harga karakter (teratai) */
const KEY_PRICE=200,MAX_KEYS=99;                 /* harga 1 Kunci Bangkit & batas simpan */
let bank=0,rvKeys=0;const owned={kagura:1};
try{bank=+localStorage.getItem('kagura_bank')||0;rvKeys=+localStorage.getItem('kagura_keys')||0;
  const o=JSON.parse(localStorage.getItem('kagura_owned')||'{}');if(o&&typeof o==='object')Object.assign(owned,o);}catch(e){}
Object.assign(owned,{kagura:1,hoshi:1,raika:1,tanuki:1}); /* semua karakter sudah terbuka */
function saveEco(){try{localStorage.setItem('kagura_bank',bank);localStorage.setItem('kagura_keys',rvKeys);localStorage.setItem('kagura_owned',JSON.stringify(owned));}catch(e){}}
const isOwned=c=>!!(c&&owned[c.id]);
function earn(n){lotus+=n;bank+=n;saveEco();} /* teratai yang diambil masuk skor lari + dompet permanen */
const P={x:230,y:GY,vy:0,ground:true,jumps:0,hp:3,max:3,inv:0,atk:0,atkCd:0,ult:0,ultT:0,land:0,hurt:0,anim:0,ready:false,fanCd:0,throwT:0,glideT:0,glideCd:0,shT:0,shOn:false,shAge:0,shBreak:0,ultWave:0,waveN:0,waveX:0,waveY:0};
let tfan=null; /* kipas yang sedang dilempar (Raika) */
const FAN_CD=3.2,GLIDE_TIME=1.05,GLIDE_CD=5.2,GLIDE_FALL=86;
const SKILL_BTN={x:W-96,y:H-112,r:42};
let enemies=[],queue=[],lots=[],parts=[],rings=[],floats=[],leafFx=[],hBeams=[],rkBlast=null;
let spawnT=0,lotT=0;
let pondSpawns=0;
const keys={};

function reset(){fade=.8;Snd.duck(false);time=0;score=0;lotus=0;combo=0;level=0;coinChain=0;over_t=0;slow=1;flash=0;
  sceneTravel.fill(0);dawn=null;dawnPointer=null;Snd.dawn(false);
  stage=1;stT=0;inTrans=false;tr=0;trFrom=1;bgFrom=1;bgTo=1;bgMix=1;boss=null;win_t=0;flockCall=-1;darkSceneTime=0;
  Object.assign(P,{y:GY,vy:0,ground:true,jumps:0,hp:3,max:3,inv:0,atk:0,atkCd:0,ult:0,ultT:0,land:0,hurt:0,ready:false,fanCd:0,throwT:0,glideT:0,glideCd:0,shT:0,shOn:false,shAge:0,shBreak:0,ultWave:0,waveN:0,waveX:0,waveY:0});tfan=null;
  enemies=[];queue=[];lots=[];parts=[];rings=[];floats=[];leafFx=[];hBeams=[];rkBlast=null;spawnT=3;lotT=1;pondSpawns=0;newRec=false;}

/* ================= AMBIENT (parallax) ================= */
const petals=Array.from({length:55},()=>({x:rnd(0,W),y:rnd(0,H),s:rnd(.6,1.6),r:rnd(0,TAU),vr:rnd(-2,2),ph:rnd(0,TAU),z:rnd(.4,1.5)}));
const flies=Array.from({length:45},()=>({x:rnd(0,W),y:rnd(120,GY+60),ph:rnd(0,TAU),z:rnd(.1,.5),r:rnd(1.5,3.5),c:Math.random()<.35?'rgba(205,255,140,.8)':'rgba(255,190,255,.8)'}));
const skyL=Array.from({length:8},()=>({x:rnd(0,W),y:rnd(60,330),ph:rnd(0,TAU),s:rnd(.5,1),z:rnd(.12,.3)}));
const mist=Array.from({length:5},(_,i)=>({x:i*300,y:300+i*55,w:rnd(520,760),h:rnd(70,120),z:.05+i*.045,a:.12+i*.02}));
let gOff=0,wOff=0,fade=1;
const sceneTravel=new Float64Array(8);
const GROUND_DUST=[null,'196,205,150','128,204,157','202,197,145','216,240,255','255,161,86','151,142,215'];
const leaves=Array.from({length:18},()=>({x:rnd(0,W),y:rnd(60,500),s:rnd(.7,1.3),r:rnd(0,TAU),vr:rnd(-1.5,1.5),ph:rnd(0,TAU),z:rnd(.3,.9),c:Math.random()<.35?'232,216,80':'110,210,120'}));
const rays=(()=>{const c=document.createElement('canvas');c.width=W+120;c.height=GY;const g=c.getContext('2d');
  for(let i=0;i<6;i++){const x0=60+i*220,w=60+(i%3)*28,gr=g.createLinearGradient(x0,0,x0-200,GY);gr.addColorStop(0,'rgba(215,195,255,.6)');gr.addColorStop(1,'rgba(215,195,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x0,0);g.lineTo(x0+w,0);g.lineTo(x0+w-340,GY);g.lineTo(x0-340,GY);g.fill();}return c;})();

/* ================= INPUT ================= */
function press(k){
  if(state==='shop'){shopKey(k);return;}
  if(state==='revive'){reviveKey(k);return;}
  if(state==='title'&&k==='s'){openShop();return;}
  if((state==='title'||state==='over'&&over_t>.8||state==='win'&&win_t>1.6)&&(k==='ArrowLeft'||k==='ArrowRight'||k==='a'||k==='d')){cycleChar(k==='ArrowLeft'||k==='a'?-1:1);return;}
  if((state==='over'&&over_t>.8||state==='win'&&win_t>1.6)&&k==='h'){goHome();return;}
  if(state==='title'||state==='over'&&over_t>.8||state==='win'&&win_t>1.6){if(k==='Enter'||k===' '||k==='r'){Snd.ui();reset();state='play';}return;}
  if(state==='pause'){if(k==='h'){goHome();return;}if(k==='p'||k==='Escape'||k==='Enter'){state='play';Snd.duck(false);}return;}
  if(state!=='play')return;
  if(k==='p'||k==='Escape'){state='pause';Snd.duck(true);return;}
  if(k==='r'){reset();return;}
  if(stage===7)return;
  if(k===' '||k==='ArrowUp'||k==='w')jump();
  if(k==='z'||k==='j'||k==='x'&&false)attack();
  if(k==='x'||k==='k')ultimate();
  if(k==='c'||k==='l')useCharacterSkill();
}
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(['ArrowUp','ArrowDown',' ','Escape'].includes(e.key))e.preventDefault();
  Snd.resume();if(k==='m'){Snd.toggle();return;}if(e.repeat)return;keys[k]=true;press(k);});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;keys[k]=false;
  if((k===' '||k==='ArrowUp'||k==='w')&&P.vy<-320)P.vy*=.55;});
addEventListener('blur',()=>{
  for(const key of Object.keys(keys))keys[key]=false;
  dawnPointer=null;
  if(state==='play'){state='pause';Snd.duck(true);}
});
cv.addEventListener('pointerdown',e=>{Snd.resume();const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height*H;
  if((state==='pause'||state==='play')&&Math.hypot(x*W-HOME_BTN.x,py-HOME_BTN.y)<HOME_BTN.r+10){if(state==='pause')goHome();else press('p');return;} /* saat main: ketuk rumah = jeda dulu (anti salah pencet) */
  if(state==='pause'&&inRect(x*W,py,PAUSE_HOME)){goHome();return;}
  if(((state==='over'&&over_t>.8)||(state==='win'&&win_t>1.6))&&inRect(x*W,py,HOME_RECT)){goHome();return;}
  if(state==='play'&&Math.hypot(x*W-PAUSE_BTN.x,py-PAUSE_BTN.y)<PAUSE_BTN.r+10){press('p');return;}
  if(state==='play'&&stage===7){
    if(dawnPointer===null){dawnPointer=e.pointerId;cv.setPointerCapture(e.pointerId);}
    return;
  }
  if(state==='play'&&(CH.fan||CH.glide)&&Math.hypot(x*W-SKILL_BTN.x,py-SKILL_BTN.y)<SKILL_BTN.r+14){useCharacterSkill();return;}
  if(state==='shop'){shopPointer(x*W,py);return;}
  if(state==='revive'){revivePointer(x*W,py);return;}
  if(state==='title'){if(inRect(x*W,py,SHOP_BTN)){openShop();return;}const ci=charCardAt(x*W,py);if(ci>=0){if(!isOwned(CHARS[ci])){openShop(ci);return;}if(CHARS[ci]!==CH){setChar(ci);Snd.ui();}return;}}
  if(state!=='play'){press(state==='pause'?'p':'Enter');return;}
  if(x>.7)attack();else jump();});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  cv.addEventListener(event,e=>{if(dawnPointer===e.pointerId)dawnPointer=null;});
}
cv.addEventListener('dblclick',()=>{if(stage!==7)ultimate();});

/* ================= PLAYER ACTIONS ================= */
function canGlide(){
  return CH.glide&&stage<7&&!inTrans&&!P.ground&&P.glideCd<=0&&P.ultT<=0&&P.hurt<=.25;
}

function useCharacterSkill(){
  if(CH.fan){throwFan();return;}
  if(state!=='play'||!canGlide())return;
  P.glideT=GLIDE_TIME;
  P.glideCd=GLIDE_CD;
  P.vy=clamp(P.vy,-95,GLIDE_FALL);
  Snd.glide();
  ring(P.x+22,P.y-134,77,CH.fx,.47,3);
  burst(P.x+19,P.y-133,18,CH.fx2,190,1);
}

function updateKaguraGlide(dt){
  P.glideCd=Math.max(0,P.glideCd-dt);
  const floating=Math.min(P.glideT,dt);
  if(floating===0){P.vy+=2300*dt;return;}
  P.glideT-=floating;
  P.vy=Math.min(GLIDE_FALL,P.vy+580*floating)+2300*(dt-floating);
  if(Math.random()<floating*38){
    parts.push({x:P.x+21+rnd(-38,25),y:P.y-135+rnd(-9,12),vx:rnd(-230,-115),
      vy:rnd(-15,36),life:.49,max:.49,s:rnd(4,8),c:CH.fx,add:1,g:56,pet:1,shr:1});
  }
}
function jump(){if(P.hurt>.25)return;if(P.ground){P.vy=-880;P.ground=false;P.jumps=1;Snd.jump(0);if(CH.id==='tanuki')leafBurst(P.x-10,GY-20,10,170,120);burst(P.x-10,GY,8,CH.fx,150,1);groundDust(P.x-10,GY,7,.8);ring(P.x-10,GY+6,40,'200,230,255',.4,2,1);}
  else if(P.jumps<2){P.glideT=0;P.vy=-800;P.jumps=2;Snd.jump(1);if(CH.id==='tanuki')leafBurst(P.x,P.y-40,14,220,60);burst(P.x,P.y-30,14,CH.fx2,200,1);ring(P.x,P.y-30,56,CH.fx);}}
function attack(){if(P.atkCd>0||P.ultT>0)return;P.atk=.3;P.atkCd=.46;if(CH.drum){Snd.drum();ring(P.x+96,P.y-78,128,CH.fx2,.4,2);}else Snd.slash();
  if(CH.swing&&CH.stf){swingHits=new Set();swingBoss=false;swingTrail.length=0;swingPrev=null;return;}
  ring(P.x+72+((CH.atkR||1)-1)*60,P.y-78,90*(CH.atkR||1),CH.fx);
  for(let i=0;i<14;i++){const a=rnd(-1,1);parts.push({x:P.x+48,y:P.y-78,vx:Math.cos(a)*rnd(200,520),vy:Math.sin(a)*rnd(200,420)-60,life:.4,max:.4,s:rnd(3,6),c:CH.fx,add:1,g:0});}}
function throwFan(){if(!CH.fan||state!=='play'||tfan||P.fanCd>0||P.ultT>0||P.hurt>.25)return;
  P.fanCd=FAN_CD;P.throwT=.26;Snd.slash();
  const x=P.x+70,y=P.y-78;
  tfan={ph:0,t:0,x,y,x0:x,y0:y,xt:x,yt:y,rot:0,hit:new Set(),bossHit:false,tr:[]};
  ring(x,y,70,CH.fx,.35,3);burst(x,y,16,CH.fx2,380,1);}
function updateFan(dt){
  P.fanCd=Math.max(0,P.fanCd-dt);P.throwT=Math.max(0,P.throwT-dt);
  const f=tfan;if(!f)return;
  f.t+=dt;f.rot+=dt*20;
  const OUT=.5,BACK=.58,R=50;
  if(f.ph===0){const u=Math.min(1,f.t/OUT),e=1-(1-u)*(1-u)*(1-u),D=Math.min(720,W-90-f.x0);
    f.x=f.x0+D*e;f.y=f.y0;
    if(u>=1){f.ph=1;f.t=0;f.xt=f.x;f.yt=f.y;f.hit.clear();f.bossHit=false;}}
  else{const u=Math.min(1,f.t/BACK),e=Math.pow(u,1.6),tx=P.x+44,ty=P.y-78;
    f.x=f.xt+(tx-f.xt)*e;f.y=f.yt+(ty-f.yt)*e-Math.sin(Math.PI*e)*70;
    if(u>=1){burst(tx,ty,10,CH.fx,220,1);ring(tx,ty,46,CH.fx2,.3,2);Snd.coin(3);tfan=null;return;}}
  f.tr.push({x:f.x,y:f.y});if(f.tr.length>9)f.tr.shift();
  for(let i=0;i<2&&parts.length<700;i++)parts.push({x:f.x+rnd(-8,8),y:f.y+rnd(-8,8),vx:rnd(-70,70),vy:rnd(-70,70),life:.28,max:.28,s:rnd(2,4),c:pick([CH.fx,CH.fx2]),add:1,g:0});
  for(const e of enemies){if(e.dead||e.type==='shard'||e.type==='snowball'||e.type==='cursedRoot'||f.hit.has(e))continue;
    const dx=e.x-f.x,dy=e.y-f.y;if(dx*dx+dy*dy<(R+e.rx)*(R+e.rx)){f.hit.add(e);kill(e);}}
  if(bossOpen()&&!f.bossHit){const bx=boss.x-f.x,by=boss.y+10-f.y;if(bx*bx+by*by<(R+90)*(R+90)){f.bossHit=true;hitBoss(1);}}
}
const WAVE_T=[.10,.27,.44];
function ultimate(){if(P.ult<100||P.ultT>0||state!=='play')return;P.glideT=0;P.ult=0;P.ultT=CH.ultDur||1.1;if(CH.ultDur&&CH.beamImg)startLanternBeams();if(CH.waveImg){P.ultWave=1.7;P.waveN=0;P.waveX=P.x;P.waveY=P.y;}P.stormHit=0;P.inv=Math.max(P.inv,(CH.ultDur||1.1)+(CH.id==='kagura'?.15:.3));Snd.ult();if(CH.ultAnim){startRaikaUlt();return;}flash=CH.glide?.27:.7;flashC=CH.ult.flash;
  ring(P.x,P.y-68,CH.glide?630:1500,CH.ult.r1,1.0,6);
  ring(P.x,P.y-68,CH.glide?360:900,CH.ult.r2,.8,4);
  const sparkCount=CH.glide?64:120;
  for(let i=0;i<sparkCount;i++){const a=rnd(0,TAU),v=rnd(200,900);parts.push({x:P.x,y:P.y-68,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.6,1.3),max:1.3,s:rnd(3,9),c:pick(CH.ult.parts),add:1,g:0,pet:Math.random()<.4});}
  if(!CH.ultDur){enemies.forEach(e=>kill(e));if(boss&&!boss.dead)hitBoss(6,true);}}

/* ================= FX HELPERS ================= */
function burst(x,y,n,c,v,add){for(let i=0;i<n&&parts.length<700;i++){const a=rnd(0,TAU),s=rnd(.3,1)*v;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-20,life:rnd(.3,.7),max:.7,s:rnd(2,5),c,add,g:200});}}
function ring(x,y,r,c,life=.5,w=3,flat=0){rings.push({x,y,r,c,life,max:life,w,flat});}
function groundDust(x,y,n,strength=1){
  for(let i=0;i<n&&parts.length<700;i++){
    const life=rnd(.22,.4);
    parts.push({x:x+rnd(-12,12),y:y-2,vx:rnd(-140,75)*strength,vy:rnd(-135,-45)*strength,
      life,max:life,s:rnd(1.5,3.5),c:GROUND_DUST[stage],add:stage===5,g:320,shr:1});
  }
}
function ftext(x,y,t,c='255,230,250'){floats.push({x,y,t,c,life:.9});}

/* ================= ENEMIES ================= */
const POND_SURFACE=GY-37,FISH_WARNING=.76;
const POND_ENEMY_ORDER=['koi','koi','crab','puffer','ray','koi','crab','puffer','ray'];
const POND_FISH={
  koi:{distance:690,duration:1.72,height:138,width:126,maxHeight:84},
  puffer:{distance:630,duration:1.53,height:74,width:100,maxHeight:88},
  ray:{distance:910,duration:2.65,height:208,width:152,maxHeight:93,anchor:.33}
};
const ETYPES={
  ghost:{rx:26,ry:28,name:'ghost'},
  wisp:{rx:17,ry:19,name:'wisp'},
  lantern:{rx:25,ry:30,name:'lantern'},
  zombie:{rx:23,ry:36,name:'zombie'},
  shadow:{rx:23,ry:26,name:'shadow'},
  koi:{rx:38,ry:23,c:'255,173,109'},
  puffer:{rx:34,ry:29,c:'178,175,255'},
  ray:{rx:43,ry:23,c:'109,220,255'},
  crab:{rx:43,ry:30,c:'255,91,118'},
  leaf:{rx:24,ry:19,name:'leaf'},
  kappa:{rx:25,ry:34,name:'kappa'},
  tengu:{rx:36,ry:26,name:'tengu'},
  mist:{rx:28,ry:33,name:'mist'},
  yuki:{rx:24,ry:36,name:'yuki'},
  fox:{rx:38,ry:26,name:'fox'},
  snowball:{rx:46,ry:46,name:'snowball'},
  shard:{rx:14,ry:22,name:'shard'},
  oni:{rx:34,ry:40,name:'oni'},
  fireball:{rx:22,ry:28,name:'fireball'},
  hound:{rx:38,ry:27,y:GY-29,art:'anjing-bayangan',w:126,c:'231,137,227'},
  clothCrow:{rx:38,ry:22,y:GY-162,art:'gagak-kain',w:132,c:'195,188,252'},
  puppet:{rx:29,ry:42,y:GY-43,art:'boneka-jahit',w:108,c:'249,145,218'},
  cursedRoot:{rx:30,ry:28,y:GY-28,art:'akar-kutukan',w:115,c:'255,138,194'}
};
const EC={ghost:'150,215,255',wisp:'60,230,235',zombie:'170,245,100',lantern:'255,150,70',shadow:'255,80,190',leaf:'150,230,100',kappa:'120,230,140',tengu:'255,110,110',mist:'170,170,255',yuki:'170,230,255',fox:'150,200,255',snowball:'215,238,255',shard:'120,220,255',oni:'255,120,70',fireball:'255,150,60'}; /* warna efek per jenis musuh */
const GROUND=['zombie','kappa'];GROUND.push('fox','snowball','oni','hound','puppet','cursedRoot'); /* musuh darat Level 4 ikut aturan isolasi */
function safeSpawn(type,y){ /* validasi: jarak vertikal antarmusuh & zombie selalu terisolasi */
  const near=queue.map(q=>({y:q.y,type:q.type})).concat(enemies.filter(e=>e.x>W-520));
  for(const o of near){if(Math.abs(o.y-y)<130)return false;if(GROUND.includes(type)||GROUND.includes(o.type))return false;}return true;}
/* Daftar musuh Level 2–6. Musuh kolam Level 1 memakai urutan sendiri. */
function enemyPool(){
  if(stage===6){
    if(stT<7)return ['hound'];
    if(stT<13)return ['clothCrow'];
    if(stT<19)return ['cursedRoot'];
    if(stT<25)return ['puppet'];
    return ['hound','clothCrow','puppet','cursedRoot'];
  }
  if(stage===5){const w=['oni','oni','fireball','fireball'];if(stT>8)w.push('tengu','wisp');if(stT>16)w.push('ghost','shadow');if(stT>26)w.push('fox','kappa');return w;}
  if(stage===4){const w=['snowball','yuki'];if(stT>5)w.push('fox');if(stT>18)w.push('fox','yuki','snowball');return w;}
  if(stage===3){const w=['kappa','kappa','tengu','mist'];if(stT>10)w.push('mist','tengu');if(stT>12)w.push('wisp','leaf');if(stT>22)w.push('ghost');if(stT>34)w.push('zombie');return w;}
  const w=['ghost','ghost','ghost','leaf'];if(stT>6)w.push('wisp');if(stT>16)w.push('zombie');if(stT>26)w.push('lantern');if(stT>36)w.push('shadow');if(stT>60)w.push('ghost','wisp');return w;}
function ghostCap(){return stage>=3?1:stT<35?1:stT<80?2:3;} /* batas hantu sekaligus (di layar + antrean) */
function diffF(){return stage===1?.8+.1*clamp(stT/L1_DUR,0,1):stage===2?.85+Math.min(.95,stT/110):.95+Math.min(.9,stT/110);} /* faktor kecepatan musuh */
function planSpawn(){
  if(stage<5&&stT>DUR[stage]-4)return true; /* beri layar bersih menjelang transisi */
  if(boss||(stage===6&&stT>=WITCH_AT-5))return true; /* kosongkan jalur menjelang boss */
  if(stage===1){
    const type=POND_ENEMY_ORDER[pondSpawns++%POND_ENEMY_ORDER.length];
    if(type==='crab'){
      spawn({type,x:W+52,y:GY-31});
    }else{
      const fish=POND_FISH[type];
      queue.push({type,t:FISH_WARNING,x:P.x+fish.distance-95,y:POND_SURFACE});
      Snd.warn();
    }
    return true;
  }
  const w=enemyPool();
  for(let tr=0;tr<8;tr++){const type=pick(w);let y=type==='zombie'?GY-36:rnd(GY-290,GY-70);
    if(type==='ghost'){if(stage<2)continue;if(enemies.filter(e=>e.type==='ghost').length+queue.filter(q=>q.type==='ghost').length>=ghostCap())continue;
      if(Math.random()<.5)y=clamp(P.y-76+rnd(-60,60),GY-300,GY-60);}
    if(type==='kappa')y=GY-34;
    if(type==='tengu')y=clamp(P.y-70+rnd(-30,30),GY-300,GY-60);
    if(type==='yuki')y=rnd(GY-250,GY-190);
    if(type==='fox')y=GY-26;
    if(type==='snowball')y=GY-50;
    if(type==='oni')y=GY-40;
    if(ETYPES[type].art)y=ETYPES[type].y;
    let qx;if(type==='fireball'){y=-60;qx=rnd(P.x+120,W-100);}
    if(!safeSpawn(type,y))continue;queue.push({t:type==='tengu'?1.4:.9,type,y,x:qx});Snd.warn();return true;}
  return false;}
function spawn(q){const d=ETYPES[q.type],f=diffF();
  const e={type:q.type,x:q.x!==undefined?q.x:W+70,y:q.y,by:q.y,rx:d.rx,ry:d.ry,t:rnd(0,3),vy:0,hop:rnd(.2,.8),sp:rnd(0,1),f,dead:false,pulse:.4,wv:rnd(14,34),hv:rnd(.8,1.15)};
  enemies.push(e);
  if(POND_FISH[q.type]){
    e.travel=0;
    fishSplash(e.x);
  }else if(q.type!=='fireball'&&q.type!=='crab'){
    const color=ETYPES[q.type].c||EC[q.type];
    burst(W-30,q.y,12,color,160,1);ring(W-40,q.y,50,color,.4,2);
  }}
function fishSplash(x){
  ring(x,POND_SURFACE+3,40,'179,243,239',.34,1,1);
  burst(x,POND_SURFACE,9,'199,246,245',112,1);
}
function updatePondFish(e,dt){
  const fish=POND_FISH[e.type];
  const elapsed=Math.min(dt,fish.duration-e.travel);
  e.travel+=elapsed;
  e.x-=fish.distance*elapsed/fish.duration;
  const progress=e.travel/fish.duration;
  if(e.type==='ray'){
    // Naik dari kolam, meluncur di atas papan, lalu turun kembali.
    const lift=easeAttack(progress/.24)*(1-easeAttack((progress-.92)/.08));
    e.y=POND_SURFACE-(fish.height+6*Math.sin(e.travel*5))*lift;
  }else e.y=POND_SURFACE-4*fish.height*progress*(1-progress);
  if(progress>=1){
    e.dead=true;
    fishSplash(e.x);
  }
}
function updEnemy(e,dt){
  e.t+=dt;e.pulse=Math.max(0,e.pulse-dt);
  const base=spd*.32;
  if(POND_FISH[e.type])updatePondFish(e,dt);
  else if(e.type==='crab')e.x-=(spd*.90+75*e.f)*dt;
  else if(ETYPES[e.type].art)updateDarkEnemy(e,dt);
  else if(e.type==='ghost'){e.x-=(base+150*e.f+e.sp*50)*dt;if(e.x<W*.95){const ty=P.y-72;e.y+=clamp(ty-e.y,-1,1)*Math.min(Math.abs(ty-e.y)*3,95*e.f*e.hv)*dt;}e.y+=Math.sin(e.t*(3.2+e.sp*1.8))*e.wv*dt;}
  else if(e.type==='wisp'){e.x-=(base+270*e.f)*dt;e.y=clamp(e.by+Math.sin(e.t*5.2)*130,GY-330,GY-40);if(Math.random()<dt*40)parts.push({x:e.x+18,y:e.y+4,vx:rnd(10,60),vy:rnd(-20,20),life:.6,max:.6,s:rnd(5,10),c:'60,230,235',add:1,g:0,shr:1});}
  else if(e.type==='lantern'){e.x-=(base+190*e.f)*dt;e.y=clamp(e.by+Math.sin(e.t*2.7)*95,GY-300,GY-45);if(Math.random()<dt*16)parts.push({x:e.x+rnd(-8,8),y:e.y-30,vx:rnd(10,50),vy:rnd(-90,-40),life:.55,max:.55,s:rnd(2,4),c:'255,170,70',add:1,g:0,shr:1});}
  else if(e.type==='shadow'){e.x-=(base+235*e.f)*dt;e.y=clamp(e.by+Math.sin(e.t*6)*42,GY-320,GY-45);if(Math.random()<dt*26)parts.push({x:e.x+22,y:e.y+rnd(-14,14),vx:rnd(40,140),vy:rnd(-30,30),life:.35,max:.35,s:rnd(2,4),c:'255,90,200',add:1,g:0,shr:1});}
  else if(e.type==='leaf'){e.x-=(base+175*e.f)*dt;e.y=clamp(e.by+Math.sin(e.t*3.4)*85,GY-300,GY-45);if(Math.random()<dt*10)parts.push({x:e.x+20,y:e.y,vx:rnd(10,50),vy:rnd(10,40),life:.7,max:.7,s:rnd(3,6),c:'150,225,100',add:0,g:30,pet:1});}
  else if(e.type==='kappa'){e.x-=(spd*.55+110*e.f)*dt;e.hop-=dt;const gy=GY-34;if(e.y>=gy&&e.hop<=0){e.vy=-640;e.hop=1.25;}e.vy+=1900*dt;e.y+=e.vy*dt;if(e.y>gy){if(e.vy>200)groundDust(e.x,GY,4,.6);e.y=gy;e.vy=0;}}
  else if(e.type==='tengu'){e.x-=(base+300*e.f)*dt;e.y+=Math.sin(e.t*8)*10*dt;if(Math.random()<dt*14)parts.push({x:e.x+36,y:e.y+rnd(-14,14),vx:rnd(20,90),vy:rnd(-10,25),life:.4,max:.4,s:rnd(3,6),c:'255,150,150',add:1,g:0,shr:1});}
  else if(e.type==='mist'){e.x-=(base+150*e.f)*dt;e.y=clamp(e.by+Math.sin(e.t*2.2)*70,GY-300,GY-55);if(Math.random()<dt*12)parts.push({x:e.x+22,y:e.y+10,vx:rnd(10,50),vy:rnd(-20,10),life:.5,max:.5,s:rnd(4,8),c:'190,190,255',add:1,g:0,shr:1});}
  else if(e.type==='yuki'){e.x-=(spd*.18+55*e.f)*dt;e.y=e.by+Math.sin(e.t*2.2)*26;e.cast=Math.max(0,(e.cast||0)-dt);
    if(e.drop===undefined)e.drop=.9;e.drop-=dt;
    if(e.drop<=0&&e.x<W-110&&e.x>P.x+380){e.drop=1.25;e.cast=.35;enemies.push({type:'shard',x:e.x-10,y:e.y+30,by:GY-24,rx:14,ry:22,t:0,vy:0,hop:0,sp:0,f:e.f,dead:false,pulse:.3,wv:0,hv:1});burst(e.x-10,e.y+30,6,'170,230,255',120,1);}
    if(Math.random()<dt*14)parts.push({x:e.x+rnd(-22,22),y:e.y+rnd(10,40),vx:rnd(10,50),vy:rnd(10,40),life:.7,max:.7,s:rnd(2,4),c:'190,235,255',add:1,g:0,shr:1});}
  else if(e.type==='fox'){if(!e.ph){e.ph='run';e.pt=0;}
    if(e.ph==='run'){e.x-=(spd*.4+340*e.f)*dt;e.y=GY-26;if(e.x<W*.74){e.ph='stop';e.pt=.6;burst(e.x,GY-20,10,'150,200,255',150,1);}}
    else if(e.ph==='stop'){e.pt-=dt;e.x-=16*dt;e.y=GY-26;if(Math.random()<dt*30)parts.push({x:e.x+rnd(-20,20),y:GY-4,vx:rnd(-60,60),vy:rnd(-90,-20),life:.4,max:.4,s:rnd(2,4),c:'190,235,255',add:1,g:200,shr:1});
      if(e.pt<=0){e.ph='lunge';e.vy=-430;ring(e.x,GY,70,'150,200,255',.4,2,1);}}
    else if(e.ph==='lunge'){e.x-=720*dt;e.vy+=1900*dt;e.y+=e.vy*dt;if(e.y>=GY-26&&e.vy>0){e.y=GY-26;e.vy=0;e.ph='run2';groundDust(e.x,GY,5,.6);}}
    else{e.x-=(spd*.4+420)*dt;e.y=GY-26;}
    if(e.ph!=='stop'&&Math.random()<dt*22)parts.push({x:e.x+30,y:e.y+rnd(-10,16),vx:rnd(20,80),vy:rnd(-30,10),life:.35,max:.35,s:rnd(3,6),c:'170,215,255',add:1,g:0,shr:1});}
  else if(e.type==='snowball'){e.x-=(spd*.55+240*e.f)*dt;e.y=GY-50;if(Math.random()<dt*26)parts.push({x:e.x+36,y:GY-rnd(2,18),vx:rnd(20,90),vy:rnd(-80,-20),life:.45,max:.45,s:rnd(3,6),c:'225,242,255',add:0,g:300,shr:1});}
  else if(e.type==='oni'){if(!e.ph){e.ph='walk';e.pt=0;}e.y=GY-40;
    if(e.ph==='walk'){e.x-=(spd*.45+95*e.f)*dt;if(e.x<P.x+170){e.ph='wind';e.pt=.55;burst(e.x,GY-60,8,'255,90,50',160,1);}}
    else if(e.ph==='wind'){e.pt-=dt;e.x-=10*dt;if(Math.random()<dt*24)parts.push({x:e.x+rnd(-20,20),y:GY-rnd(40,100),vx:rnd(-30,30),vy:rnd(-90,-30),life:.4,max:.4,s:rnd(2,4),c:'255,110,60',add:1,g:0,shr:1});if(e.pt<=0){e.ph='swing';e.pt=.35;Snd.slash();}}
    else if(e.ph==='swing'){e.pt-=dt;e.x-=10*dt;if(e.pt<=0)e.ph='walk2';}
    else{e.x-=(spd*.45+120*e.f)*dt;}}
  else if(e.type==='fireball'){e.x-=spd*.15*dt;e.y+=1050*dt;if(Math.random()<dt*40)parts.push({x:e.x+rnd(-12,12),y:e.y-rnd(10,40),vx:rnd(-20,20),vy:rnd(-60,-10),life:.35,max:.35,s:rnd(3,7),c:'255,150,50',add:1,g:0,shr:1});
    if(e.y>=GY-26){e.dead=true;burst(e.x,GY-10,22,'255,150,60',360,1);ring(e.x,GY,100,'255,120,50',.45,3,1);Snd.pop();}}
  else if(e.type==='shard'){e.x-=spd*dt;e.vy+=1500*dt;e.y+=e.vy*dt;if(e.y>GY-24){e.y=GY-24;e.vy=0;}if(Math.random()<dt*5)parts.push({x:e.x+rnd(-12,12),y:e.y+rnd(-20,10),vx:rnd(-10,10),vy:rnd(-30,-5),life:.5,max:.5,s:rnd(1.5,3),c:'190,240,255',add:1,g:0,shr:1});}
  else{e.x-=(spd*.82+150*e.f)*dt;e.hop-=dt;if(e.y>=GY-36&&e.hop<=0){e.vy=-520;e.hop=rnd(.7,1.2);}e.vy+=1900*dt;e.y+=e.vy*dt;if(e.y>GY-36){e.y=GY-36;e.vy=0;}}
  if(e.type==='ghost'&&Math.random()<dt*14)parts.push({x:e.x+20,y:e.y+10,vx:rnd(10,50),vy:rnd(-20,10),life:.5,max:.5,s:rnd(4,8),c:'150,215,255',add:0,g:0,shr:1});
  if(e.x<-100)e.dead=true;}
function kill(e,noScore=false){if(e.dead)return;e.dead=true;Snd.pop();
  const c=ETYPES[e.type].c||EC[e.type]||'230,200,255';
  burst(e.x,e.y,22,c,320,1);ring(e.x,e.y,70,c,.45,3);
  for(let i=0;i<5;i++)parts.push({x:e.x,y:e.y,vx:rnd(-150,150),vy:rnd(-250,-60),life:.9,max:.9,s:rnd(6,10),c:'255,150,220',add:0,g:300,pet:1});
  if(!noScore){comboT=2.2;combo=Math.min(5,combo+1);const pts=50*combo;score+=pts;ftext(e.x,e.y-30,'+'+pts+(combo>1?'  x'+combo:''));}
  if(!noScore&&P.ult<100){P.ult=Math.min(100,P.ult+ULT_KILL*(CH.ultGain||1));if(P.ult>=100&&!P.ready){P.ready=true;Snd.ready();ftext(P.x,P.y-175,'ULTIMATE SIAP!  (X)','255,150,255');}}
}

/* ================= LOTUS ================= */
function spawnLotus(){const pat=pick(['arc','line','wave','high']);const n=5,y0=pat==='line'?GY-rnd(70,110):GY-rnd(80,140);
  for(let i=0;i<n;i++){let y;if(pat==='arc')y=y0-Math.sin(i/(n-1)*Math.PI)*120;else if(pat==='line')y=y0;else if(pat==='wave')y=y0-60-Math.sin(i*1.3)*60;else y=GY-230-Math.sin(i/(n-1)*Math.PI)*40;lots.push({x:W+60+i*70,y,t:rnd(0,3),got:false});}}

/* ================= UPDATE ================= */
function update(dt){
  if(state==='play'||state==='over'){time+=dt*(state==='over'?0:1);}
  if(state==='play'||state==='over'){
    const dts=state==='over'?dt*slow:dt;
    level=Math.floor(time/22);Snd.level=level;
    const target=stage===1?340+Math.min(60,stT*1.35):stage===2?400+Math.min(240,stT*2.3):stage===3?430+Math.min(280,stT*2.0):stage===4?450+Math.min(250,stT*2.0):470+Math.min(230,stT*2.0);spd+=(target-spd)*Math.min(1,dt*2);
    if(state==='play')world(dts);else{spd+=(0-spd)*Math.min(1,dt*3);overTick(dt);}
  }else if(state==='title'||state==='shop'||state==='pause'||state==='revive'){if(state==='title'||state==='shop'){spd+=(190-spd)*Math.min(1,dt*2);}
    if(state==='shop'){shopConfirmT-=dt;if(shopConfirmT<=0)shopConfirm=-1;shopMsgT=Math.max(0,shopMsgT-dt);}
    if(state==='revive'){rv_t-=dt;if(rv_t<=0)giveUp();}}
  else if(state==='win'){win_t+=dt;spd+=(0-spd)*Math.min(1,dt*1.2);fx(dt*.7);if(win_t<1.6&&boss&&Math.random()<dt*16)burst(boss.x+rnd(-90,90),boss.y+rnd(-70,70),14,'255,190,100',380,1);}
  /* decor always scrolls */
  const sp=(state==='pause'||state==='revive')?0:spd*(state==='over'?slow:1);
  if(state==='title'||state==='shop'||(state==='play'&&stage<7))sceneTravel[stage]+=sp*dt;
  if(state==='play'){
    if(bgMix>0&&bgTo!==stage)sceneTravel[bgTo]+=(bgTo===7?DAWN_SPEED:sp)*dt;
    if(bgMix<1&&bgFrom!==stage)sceneTravel[bgFrom]+=sp*dt;
    if(stage===6||(bgFrom===6&&bgMix<1)){
      darkSceneTime+=dt;
      if(darkSceneTime>=FLOCK_START){
        const cycle=Math.floor((darkSceneTime-FLOCK_START)/FLOCK_PERIOD);
        if(cycle!==flockCall){flockCall=cycle;Snd.crow();}
      }
    }
  }
  gOff+=sp*dt;wOff+=sp*.6*dt;
  if(state==='title')P.anim+=dt*8;
  for(const m of mist){m.x-=sp*m.z*dt;if(m.x<-m.w)m.x+=W+m.w*2;}
  for(const l of skyL){l.x-=(sp*l.z+10)*dt;l.y-=6*dt;if(l.x<-60||l.y<20){l.x=W+rnd(20,200);l.y=rnd(250,420);}}
  for(const f of flies){f.x-=(sp*f.z+8)*dt;f.y+=Math.sin(T*1.3+f.ph)*10*dt;if(f.x<-10){f.x=W+10;f.y=rnd(120,GY+60);}}
  for(const p of petals){p.x-=(sp*p.z*.9+40*p.z)*dt;p.y+=(30+20*p.s)*dt;p.r+=p.vr*dt;if(p.x<-20||p.y>H+20){p.x=W+rnd(0,300);p.y=rnd(-40,H*.7);}}
  for(const l of leaves){l.x-=(sp*l.z*.8+22*l.z)*dt;l.y+=(16*l.z+Math.sin(T*1.3+l.ph)*16)*dt;l.r+=l.vr*dt;if(l.x<-20||l.y>GY){l.x=W+rnd(10,200);l.y=rnd(30,300);}}
  for(const f of snow){f.x-=(sp*f.z*.35+16+14*f.z)*dt+Math.sin(T*.8+f.ph)*10*dt;f.y+=(22+34*f.z)*dt;if(f.x<-10||f.y>H+10){f.x=W+rnd(0,160);f.y=rnd(-40,H*.5);}}
  for(const f of embers){f.x-=(sp*f.z*.3+12*f.z)*dt+Math.sin(T*1.1+f.ph)*8*dt;f.y-=(26+40*f.z)*dt;if(f.y<-10||f.x<-10){f.x=rnd(0,W+160);f.y=H+rnd(0,40);}}
  fade=Math.max(0,fade-dt*2);
}
function updateStage(dt){
  if(!inTrans&&stage<5&&stT>=DUR[stage]){inTrans=true;tr=0;trFrom=stage;Snd.ready();}
  if(inTrans){
    tr+=dt;
    if(stage===trFrom&&tr>=TR_SWAP){
      stage=trFrom+1;stT=0;spawnT=1.5;
      if(stage===7)startDawn();
      else{
        Snd.warn();P.max++;P.hp=Math.min(P.max,P.hp+1);
        ftext(P.x+10,P.y-200,'+1 NYAWA','255,140,190');Snd.ready();
      }
    }
    if(tr>=TR_DUR){inTrans=false;tr=0;spawnT=Math.max(spawnT,1.5);}
  }else stT+=dt;
  if(inTrans){bgFrom=trFrom;bgTo=trFrom+1;bgMix=clamp((tr-.5)/1.5,0,1);}
  else{bgFrom=bgTo=stage;bgMix=1;}
}
function world(dt){
  if(stage===7){updateStage(dt);updateDawn(dt);fx(dt);return;}
  /* player physics */
  P.inv=Math.max(0,P.inv-dt);P.atk=Math.max(0,P.atk-dt);P.atkCd=Math.max(0,P.atkCd-dt);P.hurt=Math.max(0,P.hurt-dt);P.land=Math.max(0,P.land-dt);
  if(P.ultT>0)P.ultT-=dt;
  if(CH.id==='kagura'&&P.ultT>0)kaguraStormSweep();
  updateLanternBeams();updateRaikaUlt(dt);
  if(P.ultWave>0){P.ultWave-=dt;const tw=1.7-P.ultWave;while(P.waveN<WAVE_T.length&&tw>=WAVE_T[P.waveN]){Snd.drum();P.waveN++;}}
  if(CH.shield){if(P.shOn)P.shAge+=dt;if(P.shBreak>0)P.shBreak-=dt;}
  if(CH.shield&&!P.shOn&&state==='play'){P.shT+=dt;if(P.shT>=CH.shield){P.shOn=true;P.shT=0;P.shAge=0;Snd.shield();}}
  if(CH.glide)updateKaguraGlide(dt);
  else P.vy+=2300*dt;
  P.y+=P.vy*dt;
  if(P.y>=GY){if(!P.ground){P.land=LAND_TIME;if(CH.id==='tanuki')leafBurst(P.x-8,GY-10,12,210,140);burst(P.x-20,GY,10,'255,180,235',180,1);groundDust(P.x-8,GY,11);ring(P.x-8,GY+6,58,'200,230,255',.45,2,1);}P.y=GY;P.vy=0;P.ground=true;P.jumps=0;P.glideT=0;}
  P.anim+=dt*(spd/52);updateLeafFx(dt);
  if(P.ground&&P.land<=0&&Math.random()<dt*7)groundDust(P.x-14,GY,1,.38);
  /* attack hit test */
  if(CH.swing&&CH.stf)swingTick();
  else if(P.atk>.1){const aR=CH.atkR||1,cx=P.x+72+(aR-1)*60,cy=P.y-78,ar=98*aR;for(const e of enemies){if(e.dead||e.type==='shard'||e.type==='snowball'||e.type==='cursedRoot')continue;const dx=e.x-cx,dy=e.y-cy;if(dx*dx+dy*dy<(ar+e.rx)*(ar+e.rx))kill(e);}
    if(bossOpen()){const bx=boss.x-cx,by=boss.y+10-cy;if(bx*bx+by*by<(ar+90)*(ar+90))hitBoss(1);}}
  updateFan(dt);
  updateStage(dt);
  if(stage===7){fx(dt);return;}
  if(!inTrans&&stage===5&&!boss&&stT>=BOSS_AT)startBoss();
  if(!inTrans&&stage===6&&!boss&&stT>=WITCH_AT)startWitch();
  if(boss&&!boss.dead){
    if(stage===6)updateWitch(dt);
    else updBoss(dt);
  }
  /* spawning (dimatikan selama transisi) */
  if(!inTrans){spawnT-=dt;if(spawnT<=0){const ok=planSpawn();
    if(stage>=2){if(ok&&stT>60&&Math.random()<.2)planSpawn();const k=clamp(stT/120,0,1);spawnT=ok?(stage===2?3.2:3.0)-1.5*k*k*(3-2*k)+rnd(0,.6-.25*k):.35;}
    else{const k=clamp(stT/L1_DUR,0,1);spawnT=ok?3.1-.7*k+rnd(0,.7):.35;}}}
  for(const q of queue)q.t-=dt;queue=queue.filter(q=>{if(q.t<=0){spawn(q);return false;}return true;});
  lotT-=dt;if(lotT<=0){spawnLotus();lotT=rnd(2.6,4);}
  /* enemies */
  for(const e of enemies){updEnemy(e,dt);if(e.dead)continue;
    const cx=P.x,cy=P.y-58,dx=(e.x-cx)/(24+e.rx),dy=(e.y-cy)/(40+e.ry);
    if(P.inv<=0&&!inTrans&&(e.type!=='cursedRoot'||e.ph==='active')&&(dx*dx+dy*dy<1||(e.type==='oni'&&e.ph==='swing'&&e.pt>.1&&Math.pow((e.x-70-cx)/120,2)+Math.pow((e.y-cy)/80,2)<1)))hurt(e);
    else if(!e.dead&&!e.passed&&e.x<P.x-50){e.passed=true;score+=15;ftext(P.x+10,P.y-180,'+15 lolos','200,255,235');}}
  enemies=enemies.filter(e=>!e.dead);
  /* lotus */
  for(const l of lots){l.x-=spd*dt;l.t+=dt;if(l.got)continue;
    if(CH.magnet){const mx=P.x-l.x,my=(P.y-62)-l.y,md=Math.hypot(mx,my),R=P.ultT>0?3000:CH.magnet; /* tarikan lentera */
      if(md<R&&md>2){const v=(P.ultT>0?1500:520+(R-md)*2.2)*dt;l.x+=mx/md*v;l.y+=my/md*v;if(Math.random()<.35&&parts.length<700)parts.push({x:l.x,y:l.y,vx:rnd(-20,20),vy:rnd(-20,20),life:.28,max:.28,s:rnd(2,3.5),c:CH.fx,add:1,g:0});}}
    const dx=l.x-P.x,dy=l.y-(P.y-62);
    if(dx*dx+dy*dy<(34+24)*(34+24)){l.got=true;earn(1);score+=10;coinChain++;Snd.coin(coinChain);burst(l.x,l.y,10,'255,190,240',180,1);ring(l.x,l.y,40,'255,200,240',.35,2);ftext(l.x,l.y-20,'+10');
      if(P.ult<100){P.ult=Math.min(100,P.ult+ULT_LOTUS*(CH.ultGain||1));if(P.ult>=100&&!P.ready){P.ready=true;Snd.ready();ftext(P.x,P.y-175,'ULTIMATE SIAP!  (X)','255,150,255');}}}}
  lots=lots.filter(l=>!l.got&&l.x>-60);
  score+=spd*dt*.012;
  comboT-=dt;if(comboT<=0)combo=0;
  if(P.ult<100)P.ready=false;
  fx(dt);
}
function hurt(e){
  if(CH.shield&&P.shOn){ /* Daun Pengecoh: perisai menahan satu serangan */
    P.shOn=false;P.shT=0;P.shBreak=.5;P.inv=Math.max(P.inv,.9);flash=.22;flashC='255,170,80';Snd.block();
    ring(P.x,P.y-90,170,CH.fx,.5,4);burst(P.x,P.y-90,26,CH.fx,360,1);
    for(let i=0;i<14&&parts.length<700;i++){const a=rnd(0,TAU),v=rnd(120,420);parts.push({x:P.x,y:P.y-90,vx:Math.cos(a)*v,vy:Math.sin(a)*v-60,life:rnd(.6,1.1),max:1.1,s:rnd(5,9),c:pick(['255,90,40','255,160,50','255,215,100']),add:0,g:220,pet:1});}
    if(e)kill(e,true);return;}
  P.hp--;P.glideT=0;P.inv=1.7;P.hurt=.45;P.vy=-430;P.ground=false;P.jumps=1;combo=0;flash=.35;flashC='255,60,120';Snd.hit();
  burst(P.x,P.y-60,18,'255,120,170',320,1);if(e)kill(e,true);
  if(P.hp<=0){if(rvKeys>0&&state==='play')startRevive();else gameOver();}}
function gameOver(){state='over';over_t=0;slow=.25;Snd.over();Snd.duck(true);const s=Math.floor(score);if(s>best){best=s;newRec=true;try{localStorage.setItem('kagura_best',best);}catch(e){}}}
function overTick(dt){over_t+=dt;slow=Math.min(1,.25+over_t*.1);fx(dt*.5);P.anim+=0;}
function fx(dt){
  for(const p of parts){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;}
  parts=parts.filter(p=>p.life>0);if(parts.length>700)parts.splice(0,parts.length-700);
  for(const r of rings)r.life-=dt;rings=rings.filter(r=>r.life>0);
  for(const f of floats){f.life-=dt;f.y-=40*dt;}floats=floats.filter(f=>f.life>0);
  flash=Math.max(0,flash-dt*1.4);
}

/* ================= DRAW: BACKGROUND ================= */
const BACKDROPS=[
  null,
  {asset:'bg', pan:160, surface:692, colors:['#0f3a2c','#1f6b55','#0a2a22']},
  {asset:'bg2', pan:132, surface:640, right:1048, topCrop:30, colors:['#06122e','#15353a','#04101a']},
  {asset:'bg3', pan:152, surface:815, colors:['#cfe8a8','#5f7042','#1c3a26']},
  {asset:'bg4', pan:144, surface:739, colors:['#0a1c4a','#6a92c8','#0c1c3a']},
  {asset:'bg5', pan:176, surface:779, colors:['#2a0505','#683421','#1c0503']},
  {asset:'bg6', pan:156, surface:757, colors:['#100e26','#2a2254','#131128']}
];
// Warna cahaya sekitar, dari pantulan danau hingga bara.
const SCENE_LIGHT=[null,'150,235,200','107,216,190','235,222,162','150,213,255','255,156,83','168,155,231','246,216,154'];
const CAMERA_MARGIN_X=16,CAMERA_MARGIN_Y=12;
const BACKDROP_DRIFT=.009; // bagian dari laju jalan untuk gerak latar jauh
function backdropPan(travel,span){
  const range=span*.70;
  // Mulai dari komposisi yang sama dan perlahan mendekati tepi dalam satu arah.
  return span*.19-range*Math.expm1(-travel*BACKDROP_DRIFT/range);
}
const fadeCanvas=document.createElement('canvas');
fadeCanvas.width=W+CAMERA_MARGIN_X*2;
fadeCanvas.height=H+CAMERA_MARGIN_Y*2;
const fadeCtx=fadeCanvas.getContext('2d');

function drawBackdrop(n,travel=sceneTravel[n]){
  const {asset,surface,pan,right,topCrop=18,colors}=BACKDROPS[n];
  const image=A[asset];
  if(!image){
    const gradient=ctx.createLinearGradient(0,0,0,H);
    gradient.addColorStop(0,colors[0]);
    gradient.addColorStop(GY/H,colors[1]);
    gradient.addColorStop((GY+2)/H,colors[2]);
    gradient.addColorStop(1,colors[2]);
    ctx.fillStyle=gradient;
    ctx.fillRect(-CAMERA_MARGIN_X,-CAMERA_MARGIN_Y,fadeCanvas.width,fadeCanvas.height);
    return null;
  }

  // Garis pijakan tetap sejajar saat ilustrasi bergeser.
  const sourceWidth=right??image.width;
  const width=W+CAMERA_MARGIN_X*2+pan;
  const x=-CAMERA_MARGIN_X-backdropPan(travel,pan);
  const scaleX=width/sourceWidth;
  const scaleY=clamp(scaleX,(GY+CAMERA_MARGIN_Y)/surface,(GY+topCrop)/surface);
  const floorHeight=H-GY+CAMERA_MARGIN_Y;
  const y=GY-surface*scaleY;
  // Pertahankan skala yang sama di sekitar jalur. Penyesuaian bingkai
  // dimulai lebih bawah, di permukaan air atau sisi tebing.
  const foregroundStart=surface+42;
  const foregroundY=GY+42*scaleY;
  const foregroundHeight=image.height-foregroundStart;
  const foregroundScale=(GY+floorHeight-foregroundY)/foregroundHeight;
  ctx.drawImage(image,0,0,sourceWidth,foregroundStart,x,y,width,foregroundY-y);
  ctx.drawImage(image,0,foregroundStart,sourceWidth,foregroundHeight,x,foregroundY,width,foregroundHeight*foregroundScale);

  return {
    x,y,scaleX,scaleY,
    px:sourceX=>x+sourceX*scaleX,
    py:sourceY=>sourceY<=foregroundStart?y+sourceY*scaleY:foregroundY+(sourceY-foregroundStart)*foregroundScale
  };
}


/* ================= JALAN BERGERAK (tekstur asli ikut bergulir) =================
   Saat game dimuat, bagian jalan dipotong dari gambar latar, disambung mulus jadi ubin, lalu digulirkan
   mengikuti kecepatan lari. Ubin dibuat otomatis dari gambar, jadi aman kalau gambar latar kamu ganti.
   top = offset awal dari garis pijak (GY), h = tinggi ubin (0 = sampai bawah layar), xs = bagian gambar yang diambil. */
const ROAD_CFG=[null,
  {top:-14,h:104,xs:[40,780]},   /* Level 1: dek kayu (air di bawahnya tetap diam) */
  {top:-8,h:0,xs:[240,900]},      /* Level 2: akar & tanah */
  {top:-4,h:0,xs:[200,840]},      /* Level 3: tembok batu berlumut */
  {top:-16,h:0,xs:[100,780]},     /* Level 4: es & batu (menghindari air terjun di kanan) */
  {top:-12,h:0,xs:[300,1000]},    /* Level 5: lempeng batu & retakan lava */
  {top:-3,h:0,xs:[150,1000]}];    /* Level 6: jalan batu hitam */
const ROAD_TILE=Array(BACKDROPS.length).fill(null);
const wrapX=(x,span,pad)=>((x%span)+span)%span-pad;
/* cari lebar ubin yang ujung kiri & kanannya paling mirip supaya sambungannya nyaris tak terlihat */
function roadPeriod(cx,xa,y0,span,h,L){
  const d=cx.getImageData(xa,y0,span,h).data;let best=0,bs=1e18;
  for(let tw=340;tw<=span-L;tw+=2){
    let s=0;
    for(let c=0;c<L;c+=2)for(let r=0;r<h;r+=3){const a=(r*span+c)*4,b=a+tw*4;s+=Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1])+Math.abs(d[a+2]-d[b+2]);}
    s*=1+(span-tw)/(span*3);
    if(s<bs){bs=s;best=tw;}
  }
  return best||Math.min(600,span-L);
}
function buildRoadTiles(){
  const src=document.createElement('canvas');src.width=fadeCanvas.width;src.height=fadeCanvas.height;
  const sx=src.getContext('2d',{willReadFrequently:true});
  for(let n=1;n<BACKDROPS.length;n++){
    const cfg=ROAD_CFG[n];if(!cfg||!A[BACKDROPS[n].asset])continue;
    try{
      const main=ctx;
      ctx=sx;sx.setTransform(1,0,0,1,0,0);sx.clearRect(0,0,src.width,src.height);
      sx.save();sx.translate(CAMERA_MARGIN_X,CAMERA_MARGIN_Y);
      try{drawBackdrop(n,0);}finally{sx.restore();ctx=main;}
      const y0=GY+cfg.top+CAMERA_MARGIN_Y,h=cfg.h||(src.height-y0),L=56;
      const xa=CAMERA_MARGIN_X+cfg.xs[0],span=cfg.xs[1]-cfg.xs[0];
      let tw=Math.min(600,span-L);
      try{tw=roadPeriod(sx,xa,y0,span,h,L);}catch(e){} /* dibuka lewat file:// -> canvas tak bisa dibaca, pakai lebar tetap */
      const t=document.createElement('canvas');t.width=tw;t.height=h;const g=t.getContext('2d');
      g.drawImage(src,xa+tw,y0,L,h,0,0,L,h);                      /* lanjutan di ujung kiri */
      g.drawImage(src,xa+L,y0,tw-L,h,L,0,tw-L,h);
      for(let i=0;i<L;i++){g.globalAlpha=i/L;g.drawImage(src,xa+i,y0,1,h,i,0,1,h);} /* pudarkan sambungan */
      g.globalAlpha=1;
      const fm=g.createLinearGradient(0,0,0,h);                    /* tepi atas (dan bawah) memudar halus */
      fm.addColorStop(0,'rgba(0,0,0,0)');fm.addColorStop(Math.min(.3,10/h),'#000');
      if(cfg.h){fm.addColorStop(1-8/h,'#000');fm.addColorStop(1,'rgba(0,0,0,0)');}
      g.globalCompositeOperation='destination-in';g.fillStyle=fm;g.fillRect(0,0,tw,h);g.globalCompositeOperation='source-over';
      ROAD_TILE[n]={cv:t,w:tw,y:GY+cfg.top};
    }catch(e){console.warn('Ubin jalan Level '+n+' gagal dibuat:',e);ROAD_TILE[n]=null;}
  }
}
function drawRoadTile(n){
  const t=ROAD_TILE[n];if(!t)return;
  const off=Math.floor(gOff)%t.w;
  for(let x=-off-CAMERA_MARGIN_X;x<W+CAMERA_MARGIN_X;x+=t.w)ctx.drawImage(t.cv,x,t.y);
}

/* ================= EFEK TIPIS DI ATAS JALAN (berbeda tiap level) ================= */
const ROAD_FX=[null,
  {glint:'255,226,150',hia:.16,gl:'sparkle',fg:'222,92,44',kind:'leaf'},
  {glint:'120,255,225',hia:.12,gl:'mote',fg:'90,255,200',kind:'glow'},
  {glint:'230,255,170',hia:.12,gl:'mote',fg:'120,200,80',kind:'leaf'},
  {glint:'205,240,255',hia:.18,gl:'sparkle',fg:'235,248,255',kind:'snow'},
  {glint:'255,140,60',hia:.18,gl:'mote',fg:'255,130,50',kind:'ember'}];
const windLn=Array.from({length:7},()=>({x:rnd(0,W),y:rnd(GY-190,GY-24),w:rnd(60,260),z:rnd(.6,1.3),a:rnd(.03,.075),th:Math.random()<.3?2:1}));
const gGl=Array.from({length:12},()=>({x:rnd(0,W),y:rnd(-6,52),s:rnd(.6,1.4),ph:rnd(0,TAU),z:rnd(.95,1.12)}));
const fgBits=Array.from({length:12},(_,i)=>({x:i/12*(W+240),y:rnd(0,1),s:rnd(.7,1.5),ph:rnd(0,TAU)}));
function drawRoadFX(n){
  const f=ROAD_FX[n];if(!f||state==='load')return;
  const v=gOff,k=clamp(spd/420,0,1.6);
  ctx.save();ctx.globalCompositeOperation='lighter';
  /* garis angin: sedikit, panjang bervariasi, baru jelas saat lari kencang */
  const wk=clamp((k-.8)*2.2,0,1);
  if(wk>.02)for(const w of windLn){const x=wrapX(w.x-v*w.z*1.1,W+300,150);ctx.fillStyle=`rgba(${f.glint},${w.a*wk})`;ctx.fillRect(x,w.y,w.w*(.6+k*.5),w.th);}
  /* sorot cahaya lembut yang lewat di permukaan jalan */
  const hx=wrapX(-v*1.25+T*30,W+560,280);
  ctx.save();ctx.translate(hx,GY+22);ctx.scale(1,.32);
  const hg=ctx.createRadialGradient(0,0,0,0,0,130);hg.addColorStop(0,`rgba(${f.glint},${f.hia})`);hg.addColorStop(1,`rgba(${f.glint},0)`);
  ctx.fillStyle=hg;ctx.fillRect(-130,-130,260,260);ctx.restore();
  /* kilau khas level di permukaan jalan: bintang es/sakura atau butir cahaya */
  for(const g of gGl){
    const x=wrapX(g.x-v*g.z,W+200,100),y=GY+g.y,tw=Math.pow(.5+.5*Math.sin(T*(2+g.s*2)+g.ph),4);
    if(tw<.03)continue;
    if(f.gl==='sparkle'){const r=(5+8*g.s)*tw,q=r*.18;ctx.globalAlpha=.85*tw;ctx.fillStyle=`rgb(${f.glint})`;
      ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+q,y-q);ctx.lineTo(x+r,y);ctx.lineTo(x+q,y+q);ctx.lineTo(x,y+r);ctx.lineTo(x-q,y+q);ctx.lineTo(x-r,y);ctx.lineTo(x-q,y-q);ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
    else glowAt(x,y,8+6*g.s,`rgba(${f.glint},.7)`,.25+.5*tw);
  }
  ctx.restore();
  /* lapisan depan yang melintas lebih cepat dari jalan (parallax) */
  ctx.save();
  for(const b of fgBits){
    const x=wrapX(b.x-v*1.7*b.s,W+260,130),y=GY+34+b.y*(H-GY-52),sc=b.s;
    if(f.kind==='petal'){ctx.fillStyle=`rgba(${f.fg},.5)`;ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(T*1.5+b.ph)*.7);ctx.beginPath();ctx.ellipse(0,0,10*sc,5*sc,0,0,TAU);ctx.fill();ctx.restore();}
    else if(f.kind==='leaf'){ctx.fillStyle=`rgba(${f.fg},.55)`;ctx.save();ctx.translate(x,y+Math.sin(T*2+b.ph)*6);ctx.rotate(T*2+b.ph);ctx.beginPath();ctx.ellipse(0,0,9*sc,3.5*sc,0,0,TAU);ctx.fill();ctx.restore();}
    else if(f.kind==='snow'){ctx.fillStyle=`rgba(${f.fg},.4)`;ctx.fillRect(x,y,12*sc*(.6+k*.5),1.6);ctx.beginPath();ctx.arc(x,y+.8,2*sc,0,TAU);ctx.fill();}
    else if(f.kind==='glow'){ctx.globalCompositeOperation='lighter';glowAt(x,y,16*sc,`rgba(${f.fg},.6)`,.5+.4*Math.sin(T*2.4+b.ph));ctx.globalCompositeOperation='source-over';}
    else{ctx.globalCompositeOperation='lighter';glowAt(x,y-((T*30+b.ph*20)%26),12*sc,`rgba(${f.fg},.7)`,.55+.35*Math.sin(T*7+b.ph));ctx.globalCompositeOperation='source-over';}
  }
  ctx.restore();
}

/* ================= LATAR JAUH YANG TERUS HIDUP =================
   Awan tipis berjalan pelan, bintang berkelip, bulan berdenyut. Semua bergerak terus meski gambar latar nyaris diam. */
const FAR=[null,
  null,
  {stars:'190,255,238',cloud:'80,190,180',add:true},
  {cloud:'255,255,238',add:false,ca:.55},
  {stars:'215,238,255',cloud:'185,222,255',add:true},
  {cloud:'50,8,6',add:false,ca:1.3},
  {cloud:'115,102,170',add:true,ca:.5}];
const farStars=Array.from({length:55},()=>({x:rnd(0,W),y:rnd(6,230),r:rnd(.7,1.7),ph:rnd(0,TAU),sp:rnd(1.2,3.2),z:rnd(.01,.05)}));
const farCloud=Array.from({length:6},(_,i)=>({x:i/6*(W+600),y:rnd(24,250),w:rnd(300,560),h:rnd(26,56),v:rnd(5,13),a:rnd(.07,.13)}));
function drawFarLife(n,frame){
  const f=FAR[n];if(!f)return;
  ctx.save();
  ctx.globalCompositeOperation=f.add?'lighter':'source-over';
  for(const c of farCloud){
    const x=wrapX(c.x-T*c.v-gOff*.03,W+700,350),y=c.y+Math.sin(T*.2+c.x)*6;
    const g=ctx.createRadialGradient(x,y,0,x,y,c.w/2);
    g.addColorStop(0,`rgba(${f.cloud},${c.a*(f.ca||1)})`);g.addColorStop(1,`rgba(${f.cloud},0)`);
    ctx.save();ctx.translate(x,y);ctx.scale(1,c.h/(c.w/2));ctx.translate(-x,-y);ctx.fillStyle=g;ctx.fillRect(x-c.w/2,y-c.w/2,c.w,c.w);ctx.restore();
  }
  ctx.globalCompositeOperation='lighter';
  if(f.stars)for(const s of farStars){
    const x=wrapX(s.x-gOff*s.z,W+40,20),tw=Math.pow(.5+.5*Math.sin(T*s.sp+s.ph),3);
    ctx.fillStyle=`rgba(${f.stars},${.15+.7*tw})`;ctx.beginPath();ctx.arc(x,s.y,s.r*(.7+.5*tw),0,TAU);ctx.fill();
  }
  if(f.moon&&frame){const p=.5+.5*Math.sin(T*.9);glowAt(frame.px(f.moon[0]),frame.py(f.moon[1]),210+14*p,'rgba(230,195,255,.5)',.35+.2*p);}
  ctx.restore();
}

/* ================= LEVEL 6: PURE DARK ================= */
const FLOCK_START=1.4,FLOCK_PERIOD=16;
const DARK_FLOCK=[
  {lag:0,dy:0,scale:1,phase:0},
  {lag:.30,dy:25,scale:.78,phase:1.7},
  {lag:.55,dy:-21,scale:.90,phase:3.2},
  {lag:.81,dy:8,scale:.73,phase:4.4},
  {lag:1.18,dy:-4,scale:.63,phase:5.1}
];
const DARK_LOTUS=[[167,385],[217,415],[674,466],[1558,450],[1594,435]];

function drawPureDark(frame){
  const clock=darkSceneTime;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<4;i++){
    const x=wrapX(340*i-clock*(29+i*6),W+820,410);
    ctx.save();
    ctx.translate(x,330+i*47+Math.sin(clock*.43+i)*18);
    ctx.scale(1,.11+i*.012);
    glowAt(0,0,340,'rgba(104,91,181,.25)',.26);
    ctx.restore();
  }
  if(frame)for(const [x,y] of DARK_LOTUS){
    const pulse=.44+.22*Math.sin(clock*1.7+x*.11);
    glowAt(frame.px(x),frame.py(y),19,'rgba(171,148,255,.47)',pulse);
  }
  ctx.restore();

  if(!frame||clock<FLOCK_START)return;
  const flight=(clock-FLOCK_START)%FLOCK_PERIOD;
  for(const bird of DARK_FLOCK){
    const u=(flight-bird.lag)/7;
    if(u<=0||u>=1)continue;
    const x=frame.px(1490)-u*(frame.px(1490)+60);
    const y=frame.py(318)-118*Math.sin(u*Math.PI*.81)+bird.dy+Math.sin(u*22+bird.phase)*5;
    const wing=Math.sin((flight-bird.lag)*16+bird.phase);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(bird.scale,bird.scale);
    ctx.globalAlpha=clamp(Math.min(u*9,(1-u)*8),0,.93);
    ctx.fillStyle='#100e24';
    ctx.strokeStyle='rgba(166,151,222,.75)';
    ctx.lineWidth=1.15;
    ctx.beginPath();
    ctx.moveTo(-16,2);
    ctx.quadraticCurveTo(-13,-5,-6,-4);
    ctx.quadraticCurveTo(-8,-9-wing*3,-12,-17-wing*10);
    ctx.quadraticCurveTo(1,-15-wing*14,6,-3);
    ctx.quadraticCurveTo(10,-11+wing*8,20,-16+wing*10);
    ctx.lineTo(15,-3+wing*3);
    ctx.lineTo(9,3);
    ctx.lineTo(19,8);
    ctx.lineTo(6,8);
    ctx.quadraticCurveTo(-5,7,-11,2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function updateDarkEnemy(e,dt){
  if(!e.ph){e.ph='approach';e.pt=0;e.age=0;}
  e.age+=dt;
  const speed=spd*.58;
  if(e.type==='cursedRoot'){
    e.x-=spd*.88*dt;
    if(e.ph==='approach'&&e.x<P.x+510){e.ph='wind';e.pt=.58;Snd.warn();}
    if(e.ph==='wind'){
      e.pt-=dt;
      if(e.pt<=0){e.ph='active';ring(e.x,GY,57,'247,137,210',.32,2,1);}
    }
    return;
  }
  if(e.ph==='approach'){
    e.x-=(speed+110)*dt;
    if(e.x<P.x+(e.type==='puppet'?180:500)){e.ph='wind';e.pt=e.type==='puppet'?.58:.56;Snd.warn();}
  }else if(e.ph==='wind'){
    e.x-=18*dt;
    e.pt-=dt;
    if(e.pt<=0){e.ph='dash';e.age=0;}
  }else{
    e.x-=(speed+(e.type==='hound'?395:e.type==='puppet'?255:300))*dt;
  }
  if(e.type==='clothCrow'){
    const lift=e.ph==='dash'?Math.max(0,1-e.age*3)*46:46;
    e.y=e.by-lift+Math.sin(e.t*10)*5;
  }
}

function drawDarkEnemy(e){
  const {img,w,c}=ETYPES[e.type];
  const wind=e.ph==='wind';
  if(e.type==='cursedRoot'&&e.ph!=='active'){
    drawDarkWarning(e.x,GY,44,Math.max(0,e.pt)/.58,false);
    return;
  }
  if(wind)drawDarkWarning(e.x,e.type==='clothCrow'?e.by:GY,w*.46,Math.max(0,e.pt)/.58,e.type==='clothCrow');
  const dy=e.type==='clothCrow'?Math.sin(e.t*13)*4:e.type==='cursedRoot'?0:-Math.abs(Math.sin(e.t*13))*3;
  const h=img?w*img.height/img.width:e.ry*2;
  const foot=e.type==='clothCrow'?e.y+h*.47:GY+3;
  ctx.save();
  if(img)ctx.drawImage(img,e.x-w/2,foot-h+dy,w,h);
  else{ctx.fillStyle='rgb('+c+')';ctx.fillRect(e.x-e.rx,e.y-e.ry,e.rx*2,e.ry*2);}
  ctx.restore();
}

function drawDarkWarning(x,y,half,remaining,air){
  ctx.save();
  const progress=1-clamp(remaining,0,1);
  ctx.lineWidth=2;
  ctx.fillStyle=air?'rgba(165,145,255,.19)':'rgba(255,127,192,.22)';
  ctx.strokeStyle=air?'#b9adff':'#ffa3d2';
  ctx.beginPath();
  ctx.roundRect(x-half,y-(air?19:12),half*2,air?38:15,5);
  ctx.fill();ctx.stroke();
  ctx.fillStyle=ctx.strokeStyle;
  ctx.fillRect(x-half,y+(air?21:4),half*2*progress,3);
  ctx.restore();
}

const WITCH_TELL=[.98,.98,.85],WITCH_STRIKE=.36;
function easeAttack(n){const p=clamp(n,0,1);return p*p*(3-2*p);}
function startWitch(){
  boss={x:W+240,y:GY-94,hp:20,max:20,ph:1,t:0,hit:0,flash:0,dead:false,
    st:'enter',cd:0,next:'root',attack:'root',chain:0};
  ftext(W/2,H/2-55,'PENJAGA GERHANA','225,189,255');
  Snd.warn();
}

function updateWitch(dt){
  const b=boss;
  b.t+=dt;
  b.hit=Math.max(0,b.hit-dt);
  b.flash=Math.max(0,b.flash-dt);
  const position=b.st==='enter'?452:b.st==='recover'?384:455;
  b.x+=(position-b.x)*Math.min(1,dt*(b.st==='recover'?7:3.4));
  b.y=GY-94+Math.sin(b.t*2.6)*4;
  if(b.st==='enter'){
    if(Math.abs(b.x-position)<8){b.st='recover';b.cd=1.45;}
    return;
  }
  b.cd-=dt;
  if(b.st==='recover'&&b.cd<=0){
    b.st='tell';
    b.attack=b.ph===1?'root':b.next;
    b.next=b.attack==='root'?'crow':'root';
    b.cd=WITCH_TELL[b.ph-1];
    Snd.warn();
    return;
  }
  if(b.st==='tell'&&b.cd<=0){
    b.st='strike';b.cd=WITCH_STRIKE;
    Snd.slash();
    return;
  }
  if(b.st!=='strike')return;
  const age=WITCH_STRIKE-b.cd;
  if(P.inv<=0&&age>=.08&&age<=.27){
    const inLane=b.attack==='root'?P.y>GY-70:P.y<GY-82&&P.y>GY-235;
    if(inLane)hurt(null);
  }
  if(b.cd>0)return;
  if(b.ph===3&&b.chain===0){
    b.chain=1;b.st='tell';b.attack=b.next;b.cd=WITCH_TELL[b.ph-1];Snd.warn();
  }else{
    b.chain=0;b.st='recover';b.cd=b.ph===3?1.7:1.9;
  }
}

/* Pisahkan tongkat di titik genggaman supaya bisa berputar tanpa menggeser tangan. */
function buildWitchRig(im){
  const mask=[
    [0,0],[232,0],[231,130],[232,185],[223,215],[216,244],
    [217,270],[227,312],[234,462],[234,550],[230,640],[0,640]
  ];
  function makeLayer(){
    const canvas=document.createElement('canvas');
    canvas.width=im.width;canvas.height=im.height;
    const g=canvas.getContext('2d');
    g.drawImage(im,0,0);
    return {canvas,g};
  }
  const figure=makeLayer(),staff=makeLayer();
  for(const [layer,mode] of [[figure,'destination-out'],[staff,'destination-in']]){
    const g=layer.g;
    g.globalCompositeOperation=mode;
    g.beginPath();
    for(let i=0;i<mask.length;i++){
      const [x,y]=mask[i];
      if(i===0)g.moveTo(x*im.width/960,y*im.height/640);
      else g.lineTo(x*im.width/960,y*im.height/640);
    }
    g.closePath();g.fill();
  }
  return {figure:figure.canvas,staff:staff.canvas};
}

function drawWitch(b){
  const im=A.witch,w=306,h=im?w*im.height/im.width:204;
  const tele=b.st==='tell',strike=b.st==='strike',crow=b.attack==='crow';
  const wind=tele?easeAttack(1-b.cd/WITCH_TELL[b.ph-1]):0;
  const swing=strike?clamp(1-b.cd/WITCH_STRIKE,0,1):0;
  const followThrough=easeAttack(swing/.26)*(1-easeAttack((swing-.52)/.48));
  if(tele||strike){
    const dangerY=crow?GY-174:GY;
    drawDarkWarning(P.x+35,dangerY,141,tele?b.cd/WITCH_TELL[b.ph-1]:0,crow);
    if(strike&&crow){
      const bird=ETYPES.clothCrow.img;
      if(bird)ctx.drawImage(bird,P.x+285-swing*520,dangerY-37,107,74);
    }
    if(strike&&!crow){
      const root=ETYPES.cursedRoot.img;
      if(root){
        const rise=Math.min(1,swing*3,b.cd/.13);
        if(rise>0)for(const x of [P.x-58,P.x+14,P.x+86])ctx.drawImage(root,x-54,GY-77*rise,108,77*rise);
      }
    }
  }

  const release=strike?1-easeAttack(swing/.25):0;
  const staffAngle=(crow?.51:-.25)*(wind+release)+(crow?.08:.50)*followThrough;
  const lean=(crow?.08:-.19)*(wind+release)+.21*followThrough;
  const stretch=1+(crow?.09:.05)*(wind+release)-.095*followThrough;
  const x=b.x-w*.43-14*followThrough;
  const y=GY+(b.st==='recover'?3:0)-11*(crow?wind+release:0);
  ctx.save();
  ctx.translate(x,y);
  ctx.transform(1,0,lean,stretch,0,0);
  const gripX=w*(201/960),gripY=-h*(1-249/640);
  const lampX=w*(131/960),lampY=-h*(1-200/640);
  const fxAlpha=tele?.22+.65*wind:strike?.56*(1-swing):.18;
  if(A.witchRig){
    const {figure,staff}=A.witchRig;
    ctx.drawImage(figure,0,-h,w,h);
    ctx.save();
    ctx.translate(gripX,gripY);
    ctx.rotate(staffAngle);
    ctx.drawImage(staff,-gripX,-h-gripY,w,h);
    ctx.globalCompositeOperation='lighter';
    glowAt(lampX-gripX,lampY-gripY,tele?42:30,'rgba(184,129,255,.55)',fxAlpha);
    ctx.restore();
  }else if(im)ctx.drawImage(im,0,-h,w,h);
  else{ctx.fillStyle='#8157be';ctx.fillRect(w*.27,-h,w*.29,h);}
  if(b.flash>0&&im){
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=Math.min(.37,b.flash);
    if(A.witchRig)ctx.drawImage(A.witchRig.figure,0,-h,w,h);
    else ctx.drawImage(im,0,-h,w,h);
  }
  ctx.restore();

  if(b.st==='recover'){
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const pulse=.32+.12*Math.sin(8*b.t);
    glowAt(b.x+12,GY-67,34,'rgba(255,215,161,.48)',pulse);
    ctx.restore();
  }
}

function drawLayer(n){
  if(n===7){drawDawnBackdrop();return;}
  const frame=drawBackdrop(n);
  ctx.save();
  drawFarLife(n,frame);
  drawRoadTile(n);
  if(n===1)drawBg(frame);
  else if(n===2)drawBg2(frame);
  else if(n===3)drawBg3(frame);
  else if(n===4)drawBg4(frame);
  else if(n===5)drawBg5(frame);
  else drawPureDark(frame);
  drawRoadFX(n);
  ctx.restore();
}

function drawScenery(){
  if(bgMix>=1){drawLayer(bgTo);return;}
  drawLayer(bgFrom);
  if(bgMix<=0)return;

  // Gabungkan gambar dan efek level tujuan sebelum memudarkannya sebagai satu lapisan.
  const mainCtx=ctx;
  ctx=fadeCtx;
  ctx.clearRect(0,0,fadeCanvas.width,fadeCanvas.height);
  ctx.save();
  ctx.translate(CAMERA_MARGIN_X,CAMERA_MARGIN_Y);
  try{drawLayer(bgTo);}
  finally{ctx.restore();ctx=mainCtx;}
  ctx.save();
  ctx.globalAlpha=bgMix;
  ctx.drawImage(fadeCanvas,-CAMERA_MARGIN_X,-CAMERA_MARGIN_Y);
  ctx.restore();
}

function drawWater(frame,image,left,right,top,bottom){
  ctx.save();
  ctx.beginPath();
  ctx.rect(frame.px(left),frame.py(top),frame.px(right)-frame.px(left),frame.py(bottom)-frame.py(top));
  ctx.clip();
  const band=4;
  for(let y=top;y<bottom;y+=band){
    const strength=Math.sin(Math.PI*(y-top)/(bottom-top));
    const shift=Math.sin(y*.105+T*2.8)*strength*4;
    const height=Math.min(band,bottom-y);
    const destY=frame.py(y);
    ctx.drawImage(image,left-8,y,right-left+16,height,frame.px(left-8)+shift,destY,
      (right-left+16)*frame.scaleX,frame.py(y+height)-destY);
  }
  ctx.restore();
}

/* ---- LEVEL 1: HUTAN AIR TERJUN (dek kayu, kolam teal, sinar matahari) ----
   Semua koordinat di bawah memakai ukuran gambar asli 1672x941 (diubah ke layar lewat frame.px / frame.py). */
const LOTUS1=[[115,552],[148,578],[1554,541],[1510,572]]; /* kuncup teratai */
const FALL1={a:[346,296],b:[448,540],base:[440,548]};       /* alur air terjun: atas -> kaki air terjun */
const L1_MAPLE=['222,70,42','240,130,46','196,50,36','226,176,52'];
function l1Maple(s){ctx.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,r=(i%2?.46:1)*s;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}
const sunRays=(()=>{const c=document.createElement('canvas');c.width=W+220;c.height=GY;const g=c.getContext('2d');
  for(let i=0;i<7;i++){const x0=900+i*95,w=34+(i%3)*22,gr=g.createLinearGradient(x0,0,x0-330,GY);gr.addColorStop(0,'rgba(255,240,170,.8)');gr.addColorStop(1,'rgba(255,240,170,0)');
    g.fillStyle=gr;g.beginPath();g.moveTo(x0,0);g.lineTo(x0+w,0);g.lineTo(x0+w-420,GY);g.lineTo(x0-420,GY);g.fill();}return c;})();
const dust1=Array.from({length:30},()=>({x:rnd(640,1300),y:rnd(40,520),ph:rnd(0,TAU),s:rnd(.6,1.6),sp:rnd(.4,1.2)}));
const glint1=Array.from({length:22},()=>({x:rnd(420,1330),y:rnd(566,670),ph:rnd(0,TAU),s:rnd(.6,1.4),sp:rnd(1.5,3.5)}));
const dapple1=Array.from({length:9},(_,i)=>({x:i/9*(W+200),y:rnd(-4,40),w:rnd(70,150),ph:rnd(0,TAU),a:rnd(.05,.12)}));
function drawBg(frame){
  const gl=ctx.globalCompositeOperation;
  if(frame){
    drawWater(frame,A.bg,330,1340,556,676);   /* kolam */
    drawWater(frame,A.bg,200,1520,850,938);   /* air di bawah dek */
  }
  ctx.globalCompositeOperation='lighter';
  if(frame){
    /* --- air terjun: garis air mengalir + cahaya kaki air terjun --- */
    const [ax,ay]=FALL1.a,[bx,by]=FALL1.b,px=frame.px,py=frame.py;
    ctx.save();ctx.beginPath();
    const poly=[[322,292],[412,292],[466,384],[476,542],[428,546],[398,440],[342,336]];
    poly.forEach(([x,y],i)=>i?ctx.lineTo(px(x),py(y)):ctx.moveTo(px(x),py(y)));ctx.closePath();ctx.clip();
    for(let i=0;i<22;i++){
      const t=(T*.55+i*.173)%1,u=((i*37)%22)/22*2-1,hw=18+18*t,len=.1+.06*((i*7)%3);
      const x0=ax+(bx-ax)*t+u*hw*(.7+.3*t),y0=ay+(by-ay)*t,x1=ax+(bx-ax)*Math.min(1,t+len)+u*hw,y1=ay+(by-ay)*Math.min(1,t+len);
      ctx.strokeStyle=`rgba(225,252,255,${.42*Math.sin(Math.PI*t)})`;ctx.lineWidth=(1.2+(i%3)*.8)*frame.scaleX;
      ctx.beginPath();ctx.moveTo(px(x0),py(y0));ctx.lineTo(px(x1),py(y1));ctx.stroke();}
    ctx.restore();
    /* aliran tipis di sisi kiri & kanan */
    for(let i=0;i<8;i++){const t=(T*.7+i*.21)%1,sx=i<4?336+i*4:470+(i-4)*9,sy0=i<4?316:362,sy1=i<4?492:500,y=sy0+(sy1-sy0)*t;
      ctx.fillStyle=`rgba(225,252,255,${.5*Math.sin(Math.PI*t)})`;ctx.fillRect(px(sx),py(y),1.6,14*frame.scaleY);}
    const [cx,cy]=FALL1.base,pu=.5+.5*Math.sin(T*2.2);
    glowAt(px(cx),py(cy),100*frame.scaleX,'rgba(190,255,245,.55)',.22+.1*pu);
    /* kabut percikan naik dari kaki air terjun */
    for(let i=0;i<8;i++){const t=(T*.32+i/8)%1,x=cx+Math.sin(i*2.1)*46+t*26,y=cy-t*86,r=(24+t*40)*frame.scaleX;
      glowAt(px(x),py(y),r,'rgba(215,250,255,.5)',.3*Math.sin(Math.PI*t));}
    /* tetesan melompat */
    for(let i=0;i<16;i++){const t=(T*1.1+i*.29)%1,dir=(i%2?1:-1),x=cx+dir*(8+((i*13)%46))*t*1.4,y=cy+4-(70+((i*11)%40))*4*t*(1-t);
      ctx.fillStyle=`rgba(240,255,255,${.85*(1-t)})`;ctx.beginPath();ctx.arc(px(x),py(y),(1+(i%3)*.5)*frame.scaleX*1.4,0,TAU);ctx.fill();}
    /* riak melebar di kolam */
    ctx.lineWidth=1.5;
    for(let i=0;i<4;i++){const t=(T*.4+i/4)%1,rx=(24+t*210)*frame.scaleX;
      ctx.strokeStyle=`rgba(220,255,255,${.5*(1-t)})`;ctx.beginPath();ctx.ellipse(px(cx+18),py(cy+16),rx,rx*.14,0,0,TAU);ctx.stroke();}
    /* kilau di permukaan kolam */
    for(const g of glint1){const tw=Math.pow(.5+.5*Math.sin(T*g.sp+g.ph),5);if(tw<.05)continue;glowAt(px(g.x),py(g.y),(7+8*g.s)*frame.scaleX,'rgba(255,248,205,.9)',.85*tw);}
    /* teratai berdenyut lembut */
    for(let i=0;i<LOTUS1.length;i++){const [x,y]=LOTUS1[i],p=.5+.5*Math.sin(T*1.5+i*1.3);glowAt(px(x),py(y),46*frame.scaleX,'rgba(255,170,205,.5)',.1+.2*p);}
    /* silau matahari dari kanan atas */
    const sp=.5+.5*Math.sin(T*.6);
    glowAt(px(1560),py(30),430*frame.scaleX,'rgba(255,236,150,.55)',.14+.08*sp);
  }
  /* berkas sinar matahari: bergoyang & berkedip pelan */
  ctx.globalAlpha=.13+.06*Math.sin(T*.7);ctx.drawImage(sunRays,-40+Math.sin(T*.33)*18,0);
  ctx.globalAlpha=.08+.05*Math.sin(T*1.1+1.7);ctx.drawImage(sunRays,-120+Math.sin(T*.27+2)*26,0);
  ctx.globalAlpha=1;
  /* debu cahaya melayang di dalam berkas sinar */
  for(const d of dust1){const x=wrapX(d.x-gOff*.07+Math.sin(T*d.sp*.5+d.ph)*26,W+60,30),y=d.y+Math.sin(T*.4*d.sp+d.ph)*18,a=.25+.5*Math.pow(.5+.5*Math.sin(T*1.6*d.sp+d.ph),2);
    glowAt(x,y,5+4*d.s,'rgba(255,246,190,.9)',a);}
  /* bercak cahaya sela daun di atas dek kayu (ikut bergulir bersama dek) */
  for(const d of dapple1){const x=wrapX(d.x-gOff+Math.sin(T*.5+d.ph)*14,W+260,130),a=d.a*(.6+.4*Math.sin(T*.9+d.ph));
    ctx.save();ctx.translate(x,GY+10+d.y);ctx.scale(1,.3);const g2=ctx.createRadialGradient(0,0,0,0,0,d.w);g2.addColorStop(0,`rgba(255,215,140,${a})`);g2.addColorStop(1,'rgba(255,215,140,0)');ctx.fillStyle=g2;ctx.fillRect(-d.w,-d.w,d.w*2,d.w*2);ctx.restore();}
  ctx.globalCompositeOperation='source-over';
  /* kabut tipis di atas air */
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<mist.length;i++){const m=mist[i],cy=474+i*20+Math.sin(T*.3+i)*8,cx=m.x+m.w/2,g2=ctx.createRadialGradient(cx,cy,0,cx,cy,m.w/2);
    g2.addColorStop(0,`rgba(190,238,225,${m.a*.9})`);g2.addColorStop(1,'rgba(190,238,225,0)');
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,m.h/(m.w/2)*.7);ctx.translate(-cx,-cy);ctx.fillStyle=g2;ctx.fillRect(m.x,cy-m.w/2,m.w,m.w);ctx.restore();}
  ctx.globalCompositeOperation='source-over';
  /* daun melayang (di belakang karakter) */
  for(const l of leaves){ctx.save();ctx.translate(l.x,l.y);ctx.rotate(l.r);ctx.scale(1,.45+.55*Math.abs(Math.cos(l.r*1.3+l.ph)));ctx.fillStyle=`rgba(${l.c},${.25+l.z*.4})`;const s=9*l.s;ctx.beginPath();ctx.moveTo(-s,0);ctx.quadraticCurveTo(0,-s*.6,s,0);ctx.quadraticCurveTo(0,s*.6,-s,0);ctx.fill();ctx.restore();}
  /* daun maple kecil di belakang karakter (yang besar lewat di depan) */
  for(const p of petals){if(p.z>=1)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.scale(1,.55+.45*Math.sin(p.r*2+p.ph));ctx.fillStyle=`rgba(${L1_MAPLE[Math.floor(p.ph/1.6)%4]},.7)`;l1Maple(5.5*p.s);ctx.restore();}
  /* kunang-kunang hijau-emas */
  ctx.globalCompositeOperation='lighter';
  for(const f of flies){const a=.5+Math.sin(T*2+f.ph)*.5;glowAt(f.x,f.y,10+f.r*3,f.r>2.6?'rgba(255,230,140,.85)':'rgba(200,255,150,.85)',a);}
  ctx.globalCompositeOperation=gl;
}
/* ---- LEVEL 2: HAUNTED SHRINE NIGHT ---- */
const LANT2=[[685,300],[947,285],[1068,303],[1040,148],[882,88],[1078,106],[717,412],[757,415],[822,418],[863,420],[497,380],[327,380]]; /* posisi lentera pada gambar 1456x736 */
function drawBg2(frame){
  if(frame)drawWater(frame,A.bg2,347,1005,551,619);
  ctx.fillStyle='rgba(3,6,24,.08)';
  ctx.fillRect(0,0,W,H);
  /* kabut hantu */
  for(const m of mist){const g2=ctx.createRadialGradient(m.x+m.w/2,m.y,0,m.x+m.w/2,m.y,m.w/2);g2.addColorStop(0,'rgba(130,230,215,'+(m.a*1.5)+')');g2.addColorStop(1,'rgba(130,230,215,0)');ctx.save();ctx.translate(m.x+m.w/2,m.y);ctx.scale(1,m.h/(m.w/2));ctx.translate(-(m.x+m.w/2),-m.y);ctx.fillStyle=g2;ctx.fillRect(m.x,m.y-m.w/2,m.w,m.w);ctx.restore();}
  /* kelip lentera & kunang-kunang hijau */
  ctx.globalCompositeOperation='lighter';
  if(frame){for(let i=0;i<LANT2.length;i++){const [x,y]=LANT2[i],fl=.55+.45*Math.sin(T*5+i*1.9)*Math.sin(T*2.3+i);glowAt(frame.px(x),frame.py(y),38,'rgba(255,120,60,.55)',clamp(fl,.25,1)*.65);}}
  ctx.globalAlpha=1;
  for(const f of flies){const al=.45+Math.sin(T*2+f.ph)*.45;glowAt(f.x,f.y,9+f.r*3,'rgba(150,255,170,.65)',al);}
}
/* ---- LEVEL 3: HUTAN BAMBU & KABUT PAGI ---- */
const LANT3=[[215,450],[320,432],[405,466],[583,468],[1098,330],[1293,356],[1560,520],[1285,730],[590,742],[1100,325]]; /* lentera pada gambar 1672x941 */
function drawBg3(frame){
  /* berkas cahaya matahari bergetar lembut */
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<3;i++){const x0=330+i*150,w=70+i*18,gr=ctx.createLinearGradient(x0,0,x0+170,GY);gr.addColorStop(0,`rgba(255,248,180,${(.09+.04*Math.sin(T*.7+i*2))})`);gr.addColorStop(1,'rgba(255,248,180,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(x0,0);ctx.lineTo(x0+w,0);ctx.lineTo(x0+w+230,GY);ctx.lineTo(x0+90,GY);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
  /* kabut tipis berlapis (bergeser mengikuti kecepatan lari) */
  for(const m of mist){const g2=ctx.createRadialGradient(m.x+m.w/2,m.y+60,0,m.x+m.w/2,m.y+60,m.w/2);g2.addColorStop(0,'rgba(240,255,245,'+(m.a*1.1)+')');g2.addColorStop(1,'rgba(240,255,245,0)');ctx.save();ctx.translate(m.x+m.w/2,m.y+60);ctx.scale(1,m.h/(m.w/2));ctx.translate(-(m.x+m.w/2),-(m.y+60));ctx.fillStyle=g2;ctx.fillRect(m.x,m.y+60-m.w/2,m.w,m.w);ctx.restore();}
  /* kelip lentera batu & kunang-kunang emas */
  ctx.globalCompositeOperation='lighter';
  if(frame){for(let i=0;i<LANT3.length;i++){const [x,y]=LANT3[i],fl=clamp(.6+.4*Math.sin(T*3.1+i*1.7),.3,1);glowAt(frame.px(x),frame.py(y),34,'rgba(255,190,90,.55)',fl*.65);}}
  for(const f of flies){const al=.45+Math.sin(T*2+f.ph)*.45;glowAt(f.x,f.y,8+f.r*3,'rgba(255,240,150,.7)',al*.8);}
  ctx.globalCompositeOperation='source-over';
  /* daun bambu melayang */
  for(const l of leaves){ctx.save();ctx.globalAlpha=.25+l.z*.4;ctx.translate(l.x,l.y);ctx.rotate(l.r);ctx.scale(1,.45+.55*Math.abs(Math.cos(l.r*1.3+l.ph)));ctx.fillStyle='rgb(120,190,80)';const s2=10*l.s;ctx.beginPath();ctx.moveTo(-s2,0);ctx.quadraticCurveTo(0,-s2*.5,s2,0);ctx.quadraticCurveTo(0,s2*.5,-s2,0);ctx.fill();ctx.restore();}
}
/* kabut penghalang: menutupi sebagian layar sebelah kanan (musuh jadi samar), tidak pernah menutupi Kagura */
function drawFog3(){const w=bw(3);if(w<=0||state==='title'||state==='load')return;
  const pulse=.5+.5*Math.sin(T*.35),base=.55*w*(.35+.65*pulse);
  for(let i=0;i<4;i++){const fx=((i*430-wOff*.5)%(W+600)+W+600)%(W+600)-300,fade=clamp((fx-380)/220,0,1),al=base*fade*(.55+.45*Math.sin(T*.5+i*1.7));if(al<=.01)continue;
    const cy=GY-120+Math.sin(T*.3+i)*26,g=ctx.createRadialGradient(fx,cy,0,fx,cy,270);g.addColorStop(0,`rgba(232,250,238,${al})`);g.addColorStop(1,'rgba(232,250,238,0)');
    ctx.save();ctx.translate(fx,cy);ctx.scale(1,.75);ctx.translate(-fx,-cy);ctx.fillStyle=g;ctx.fillRect(fx-270,cy-270,540,540);ctx.restore();}}
/* ---- LEVEL 4: FROZEN KINGDOM ---- */
const snow=Array.from({length:110},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(1.2,3.4),ph:rnd(0,TAU),z:rnd(.2,1.2)}));
const LANT4=[[193,232],[330,528],[439,392],[497,400],[563,403],[614,410],[1570,608],[1262,330],[1330,300],[1400,362],[710,505]]; /* lentera pada gambar 1672x941 */
function drawBg4(frame){
  ctx.fillStyle='rgba(4,10,42,.08)';
  ctx.fillRect(0,0,W,H);
  /* aurora bergetar lembut di langit */
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){const x0=120+i*270+Math.sin(T*.25+i*1.3)*40,w=150,gr=ctx.createLinearGradient(0,0,0,250);const al=.05+.035*Math.sin(T*.6+i*1.9);gr.addColorStop(0,`rgba(90,255,210,${al})`);gr.addColorStop(1,'rgba(90,255,210,0)');ctx.fillStyle=gr;ctx.fillRect(x0,0,w,250);}
  /* kelip lentera */
  if(frame){for(let i=0;i<LANT4.length;i++){const [x,y]=LANT4[i],fl=clamp(.6+.4*Math.sin(T*3.3+i*1.7),.3,1);glowAt(frame.px(x),frame.py(y),32,'rgba(255,175,90,.5)',fl*.6);}}
  ctx.globalCompositeOperation='source-over';
  /* kabut es tipis */
  for(const m of mist){const g2=ctx.createRadialGradient(m.x+m.w/2,m.y+90,0,m.x+m.w/2,m.y+90,m.w/2);g2.addColorStop(0,'rgba(200,235,255,'+(m.a*.95)+')');g2.addColorStop(1,'rgba(200,235,255,0)');ctx.save();ctx.translate(m.x+m.w/2,m.y+90);ctx.scale(1,m.h/(m.w/2));ctx.translate(-(m.x+m.w/2),-(m.y+90));ctx.fillStyle=g2;ctx.fillRect(m.x,m.y+90-m.w/2,m.w,m.w);ctx.restore();}
  /* salju turun perlahan (lapisan belakang) */
  for(const f of snow){if(f.z>=.75)continue;ctx.fillStyle=`rgba(235,247,255,${.35+f.z*.5})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*f.z+.6,0,TAU);ctx.fill();}
}
/* ---- EFEK HIDUP LEVEL 5: letusan gunung, asap, riak panas, lava mengalir, kilat, kabut api, percikan lantai ---- */
const CR5={x:1300,y:225}; /* posisi kawah gunung pada gambar 1672x941 */
const sky5=Array.from({length:7},(_,i)=>({x:i/7*(W+700),y:rnd(20,230),sz:rnd(280,480),sp:rnd(6,16)}));
const smoke5=Array.from({length:18},(_,i)=>({o:i/18,sp:rnd(.07,.11),dx:rnd(-60,40),sz:rnd(.8,1.3),ph:rnd(0,TAU)}));
const bombs5=Array.from({length:9},()=>({per:rnd(2.6,5.5),off:rnd(0,6),vx:rnd(-150,150),vy:rnd(260,420),s:rnd(1.6,3)}));
const streak5=Array.from({length:34},()=>({x:rnd(0,1),y:rnd(0,1),w:rnd(40,130),sp:rnd(8,26),ph:rnd(0,TAU)}));
const fall5=[[260,590,160,125],[1375,525,145,160],[1135,580,70,85]]; /* area air terjun lava: x,y,lebar,tinggi (koordinat gambar) */
const flow5=Array.from({length:36},(_,i)=>({k:i%3,u:rnd(0,1),v:rnd(0,1),sp:rnd(.5,1.1)}));
const fog5=Array.from({length:6},(_,i)=>({x:i/6*(W+500),y:rnd(0,1),sz:rnd(260,420),sp:rnd(10,22)}));
const cracks5=[[104,811],[341,812],[526,838],[789,832],[1034,831],[1295,831],[1536,805]];
const spark5=Array.from({length:27},(_,i)=>{
  const [x,y]=cracks5[i%cracks5.length];
  return {x:x+rnd(-15,15),y,ph:rnd(0,1),sp:rnd(.25,.6),h:rnd(34,100),r:rnd(1,2.2),sw:rnd(0,TAU)};
});
let bolt5={t:0,timer:2.5,pts:[]},heat5=0,lastT5=0;
function glx(c,x,y,w,h,al){ctx.globalAlpha=clamp(al,0,1);ctx.drawImage(glow(c),x-w/2,y-h/2,w,h);}
function fx5(frame){
  const {px:X,py:Y,x:ox,y:oy,scaleX:k,scaleY:ky}=frame;
  const dt=clamp(T-lastT5,0,.05);lastT5=T;
  const rage=(boss&&!boss.dead)?1:0;heat5+=(rage-heat5)*Math.min(1,dt*1.5); /* makin panas saat boss muncul */
  const pu=.5+.5*Math.sin(T*1.6),fl=.5+.5*Math.sin(T*9+Math.sin(T*3)*2);
  /* 1. riak panas: potongan gambar digeser bergelombang di atas danau lava & kaki gunung */
  const im=A.bg5,y0=Y(560),y1=Y(746);
  for(let y=y0;y<y1;y+=4){
    const f=(y-y0)/(y1-y0),amp=(1.2+2.6*f)*(1+.5*heat5),height=Math.min(4,y1-y);
    const dx=Math.sin(y*.09+T*2.4)*amp+Math.sin(y*.031-T*1.3)*amp*.6;
    ctx.drawImage(im,0,(y-oy)/ky,im.width,height/ky,ox+dx,y,im.width*k,height);
  }
  /* 2. awan merah gelap melayang pelan di langit */
  for(const s of sky5){const x=((s.x-T*s.sp)%(W+700)+W+700)%(W+700)-350;glx('rgba(28,3,3,1)',x,s.y,s.sz*2,s.sz*.8,.2);}
  /* 3. kepulan asap dari kawah */
  for(const s of smoke5){const p=(T*s.sp+s.o)%1,x=X(CR5.x-40*p+Math.sin(T*.5+s.ph)*20*p+s.dx*p*.5),y=Y(CR5.y-p*280),r=(26+p*95)*k*s.sz;glx('rgba(22,3,2,1)',x,y,r*2,r*2,Math.sin(p*Math.PI)*.3);}
  ctx.globalCompositeOperation='lighter';
  /* 4. cahaya kawah berdenyut + dasar asap terang oleh lava */
  glx('rgba(255,110,30,1)',X(CR5.x),Y(CR5.y+10),340*k*(1+.25*heat5),260*k*(1+.25*heat5),(.3+.22*pu+.2*heat5));
  glx('rgba(255,225,150,1)',X(CR5.x),Y(CR5.y+5),120*k,90*k,(.25+.3*fl));
  for(const s of smoke5){const p=(T*s.sp+s.o)%1;if(p>.35)continue;const r=(26+p*95)*k*s.sz;glx('rgba(255,100,30,1)',X(CR5.x-40*p+Math.sin(T*.5+s.ph)*20*p+s.dx*p*.5),Y(CR5.y-p*280),r*1.6,r*1.6,(.35-p)*.8);}
  /* 5. bom lava terlempar dari kawah (lintasan parabola + ekor) */
  for(const b of bombs5){const t=(T+b.off)%b.per;if(t>2.6)continue;
    for(let j=0;j<4;j++){const tt=t-j*.045;if(tt<0)continue;const bx=CR5.x+b.vx*tt*.6,by=CR5.y-b.vy*tt+330*tt*tt;if(by>CR5.y+130)continue;
      const al=clamp(1-t/2.6,0,1)*(1-j*.25);glx('rgba(255,170,60,1)',X(bx),Y(by),(9+b.s*4)*k*(1-j*.15),(9+b.s*4)*k*(1-j*.15),al*.9);}}
  /* 6. kilat vulkanik di langit (lebih sering saat boss) */
  bolt5.timer-=dt*(1+heat5);
  if(bolt5.timer<=0){const pts=[];let x=rnd(250,1050),y=-10;pts.push([x,y]);const ty=rnd(190,300);while(y<ty){y+=rnd(18,36);x+=rnd(-34,34);pts.push([x,y]);}bolt5.pts=pts;bolt5.t=1;bolt5.timer=rnd(3,7)/(1+heat5*.8);}
  if(bolt5.t>0){bolt5.t=Math.max(0,bolt5.t-dt*3.2);const f=bolt5.t*(.6+.4*Math.sin(T*70));
    ctx.globalAlpha=clamp(f*.3,0,1);ctx.fillStyle='rgb(255,140,80)';ctx.fillRect(0,0,W,Y(430));
    if(bolt5.t>.3){const pt=bolt5.pts;ctx.globalAlpha=1;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pt[0][0],pt[0][1]);for(let i=1;i<pt.length;i++)ctx.lineTo(pt[i][0],pt[i][1]);
      ctx.strokeStyle=`rgba(255,120,60,${clamp(bolt5.t*.35,0,1)})`;ctx.lineWidth=7;ctx.stroke();ctx.strokeStyle=`rgba(255,235,205,${clamp(bolt5.t,0,1)})`;ctx.lineWidth=2;ctx.stroke();}}
  /* 7. danau lava: kilau bergeser + kecerahan berdenyut */
  const lg=ctx.createLinearGradient(0,Y(640),0,Y(750));lg.addColorStop(0,'rgba(255,90,20,0)');lg.addColorStop(1,`rgba(255,110,30,${.05+.07*pu+.05*heat5})`);ctx.globalAlpha=1;ctx.fillStyle=lg;ctx.fillRect(0,Y(640),W,Y(750)-Y(640));
  for(const s of streak5){const x=X(250+((s.x*1200-T*s.sp*1.5)%1200+1200)%1200),f=s.y,y=Y(662+f*84),ww=s.w*k*(.6+.4*f);glx('rgba(255,170,60,1)',x,y,ww,ww*.14,(.25+.25*Math.sin(T*1.7+s.ph)));}
  /* 8. air terjun lava: kilatan mengalir turun + percik di dasar */
  for(const f of flow5){const ar=fall5[f.k],v=(f.v+T*f.sp*.7)%1;glx('rgba(255,210,110,1)',X(ar[0]+f.u*ar[2]),Y(ar[1]+v*ar[3]),9*k,34*k,Math.sin(v*Math.PI)*.5);}
  for(const ar of fall5)glx('rgba(255,120,40,1)',X(ar[0]+ar[2]/2),Y(ar[1]+ar[3]),ar[2]*1.1*k,60*k,(.3+.2*pu));
  /* 9. kabut api tipis bergulir di atas lava */
  for(const f of fog5){const x=((f.x-T*f.sp-gOff*.15)%(W+500)+W+500)%(W+500)-250;glx('rgba(255,95,40,1)',x,Y(560+f.y*150),f.sz*2,f.sz*.7,.09);}
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
}
function fx5ground(frame){
  for(const s of spark5){
    const p=(T*s.sp+s.ph)%1;
    const x=wrapX(frame.px(s.x)-gOff,W+240,120)+Math.sin(T*2+s.sw)*12*p,y=frame.py(s.y)-p*s.h;
    glx('rgba(255,160,50,1)',x,y,s.r*7,s.r*7,(1-p)*Math.min(1,p*8)*.75);
  }
  ctx.globalAlpha=1;
}
/* ---- LEVEL 5: GERBANG TORII NERAKA ---- */
const embers=Array.from({length:150},()=>({x:rnd(0,W),y:rnd(0,H),r:rnd(1,2.8),ph:rnd(0,TAU),z:rnd(.2,1.2)}));
const LANT5=[[90,245],[552,352],[68,582],[1618,597],[1622,380],[1400,420],[1262,505]]; /* lentera pada gambar 1672x941 */
function drawBg5(frame){
  if(frame)fx5(frame);
  ctx.globalCompositeOperation='lighter';
  if(frame){
    for(let i=0;i<LANT5.length;i++){
      const [x,y]=LANT5[i],fl=clamp(.6+.4*Math.sin(T*3.7+i*1.9),.3,1);
      glowAt(frame.px(x),frame.py(y),34,'rgba(255,170,70,.55)',fl*.65);
    }
    fx5ground(frame);
  }
  for(const f of embers){if(f.z>=.7)continue;ctx.fillStyle=`rgba(255,${140+Math.floor(f.z*80)},60,${(.3+f.z*.5)*(.65+.35*Math.sin(T*7+f.ph*3))})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*f.z+.8,0,TAU);ctx.fill();}
}

/* ---- sprite Level 5 (Oni, bola api, Kitsune ekor sembilan) dari atlas; titik pijak kaki (ax,ay) tiap sprite ---- */
const EN5={oni0:{x:0,y:0,w:298,h:268,ax:198,ay:268,sc:.44},oni1:{x:310,y:0,w:283,h:327,ax:175,ay:327,sc:.44},fire:{x:610,y:0,w:192,h:248,ax:89,ay:248,sc:.34},
  oni2:{x:0,y:340,w:470,h:273,ax:153,ay:273,sc:.44},boss1:{x:480,y:340,w:419,h:319,ax:198,ay:319,sc:.62},boss2:{x:0,y:670,w:492,h:400,ax:243,ay:400,sc:.56},boss3:{x:510,y:670,w:664,h:496,ax:334,ay:496,sc:.45}};
function spr5(m,x,y,flip,sc){const im=A.en5;ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(im,m.x,m.y,m.w,m.h,-m.ax*sc,-m.ay*sc,m.w*sc,m.h*sc);ctx.restore();}
function drawEn5(e){const x=e.x,y=e.y,t=e.t;
  if(!A.en5){ctx.fillStyle='#ff8a4a';ctx.beginPath();ctx.ellipse(x,y,e.rx,e.ry,0,0,TAU);ctx.fill();return;}
  if(e.type==='fireball'){ctx.globalCompositeOperation='lighter';glowAt(x,y,76,'rgba(255,120,40,.45)',.9);ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(x,y+40);ctx.rotate(Math.sin(t*14)*.08);spr5(EN5.fire,0,0,false,EN5.fire.sc);ctx.restore();return;}
  const ph=e.ph||'walk',key=ph==='wind'?'oni1':ph==='swing'?'oni2':'oni0',m=EN5[key];
  ctx.globalCompositeOperation='lighter';
  if(ph==='wind')glowAt(x,y,100,'rgba(255,60,40,.4)',.55+.45*Math.sin(t*30));else glowAt(x,y,70,'rgba(255,120,60,.2)',.7);
  ctx.globalCompositeOperation='source-over';
  const bob=ph==='walk'||ph==='walk2'?-Math.abs(Math.sin(t*9))*6:0,jit=ph==='wind'?Math.sin(t*60)*2:0;
  spr5(m,x+jit,y+40+bob,true,m.sc);}

/* ---- BOSS: KITSUNE EKOR SEMBILAN (3 fase). Melayang di dekat Kagura sehingga bisa ditebas; menyerang dengan hujan bola api & sapuan ekor ---- */
const BOSS_HP=22,BXH=440;
const KITSUNE_TELL=[.95,.8,.65],KITSUNE_SWEEP=.45,KITSUNE_CAST=.27;
function saveBest(){const s=Math.floor(score);if(s>best){best=s;newRec=true;try{localStorage.setItem('kagura_best',best);}catch(e){}}}
function startBoss(){boss={hp:BOSS_HP,max:BOSS_HP,x:W+280,y:GY-150,t:0,ph:1,st:'enter',cd:1.8,n:0,hit:0,flash:0,dead:false,rn:0,rt:0,tt:0,sw:0,cast:0,dbl:false};
  ftext(W/2,H/2-60,'BOSS!','255,140,90');Snd.warn();flash=.4;flashC='255,90,60';}
function bossOpen(){
  return !!boss&&!boss.dead&&boss.hit<=0&&(stage!==6||boss.st==='recover');
}
function hitBoss(n,force){const b=boss;if(!b||b.dead||(!force&&!bossOpen()))return;
  const witch=stage===6,color=witch?'200,160,255':'255,170,90';
  b.hp-=n;b.hit=.35;b.flash=.25;score+=120*n;Snd.pop();burst(b.x,b.y,18,color,300,1);ring(b.x,b.y,90,witch?'242,194,255':'255,200,120',.4,3);
  if(P.ult<100){P.ult=Math.min(100,P.ult+ULT_BOSS*(CH.ultGain||1));if(P.ult>=100&&!P.ready){P.ready=true;Snd.ready();ftext(P.x,P.y-175,'ULTIMATE SIAP!  (X)','255,150,255');}}
  if(b.hp<=0){bossDie();return;}
  const ph=b.hp>b.max*2/3?1:b.hp>b.max/3?2:3;
  if(ph>b.ph){b.ph=ph;b.hit=.9;b.flash=.6;flash=witch?.23:.5;flashC=witch?color:'255,120,60';ftext(W/2,200,'FASE '+ph+'!',color);Snd.ready();b.st=witch?'recover':'idle';b.cd=1.6;b.chain=0;}}
function bossDie(){const b=boss;b.dead=true;b.hp=0;score+=2500;flash=1;flashC=stage===6?'227,205,255':'255,230,180';Snd.ult();
  for(let i=0;i<160;i++){const a=rnd(0,TAU),v=rnd(150,800);parts.push({x:b.x,y:b.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.8,1.8),max:1.8,s:rnd(3,9),c:pick(['255,160,60','255,210,120','255,120,200','255,240,230']),add:1,g:0,pet:Math.random()<.35});}
  enemies=[];queue=[];
  if(stage===5){
    boss=null;inTrans=true;tr=0;trFrom=5;
    ftext(W/2,260,'KITSUNE TERKALAHKAN!','255,230,160');
  }else{
    boss=null;inTrans=true;tr=0;trFrom=6;
    ftext(W/2,260,'PENJAGA GERHANA TERKALAHKAN!','230,205,255');
  }
}
function updBoss(dt){const b=boss;b.t+=dt;b.hit=Math.max(0,b.hit-dt);b.flash=Math.max(0,b.flash-dt);b.cast=Math.max(0,b.cast-dt);b.y=GY-150+Math.sin(b.t*2.1)*14;
  const ph=b.ph;
  if(b.st==='enter'){b.x+=(BXH-b.x)*Math.min(1,dt*1.5);if(b.x-BXH<6){b.x=BXH;b.st='idle';b.cd=1.6;}}
  else if(b.st==='idle'){b.cd-=dt;if(b.cd<=0){b.n++;if(b.n%2){b.st='rain';b.rn=[2,3,4][ph-1];b.rt=0;}else{b.st='tele';b.tt=KITSUNE_TELL[ph-1];}}}
  else if(b.st==='rain'){b.rt-=dt;
    if(b.rt<=0&&b.rn>0){b.rn--;b.rt=.5-.06*ph;b.cast=KITSUNE_CAST;queue.push({t:.9,type:'fireball',x:clamp(P.x+rnd(-10,360),P.x-20,W-90),y:-60});Snd.warn();burst(b.x-30,b.y+20,8,'255,160,70',160,1);}
    if(b.rn<=0&&b.rt<=-.7){b.st='idle';b.cd=[2.0,1.7,1.4][ph-1];}}
  else if(b.st==='tele'){b.tt-=dt;if(b.tt<=0){b.st='sweep';b.sw=KITSUNE_SWEEP;Snd.slash();}}
  else if(b.st==='sweep'){b.sw-=dt;const zx0=b.x-345,zx1=b.x-30;
    if(Math.random()<dt*50)parts.push({x:rnd(zx0,zx1),y:GY-rnd(2,40),vx:rnd(-40,40),vy:rnd(-120,-40),life:.35,max:.35,s:rnd(3,6),c:'255,150,60',add:1,g:0,shr:1});
    if(P.inv<=0&&!inTrans&&P.y>GY-52&&P.x>zx0&&P.x<zx1)hurt(null);
    if(b.sw<=0){if(ph===3&&!b.dbl){b.dbl=true;b.st='tele';b.tt=.55;}else{b.dbl=false;b.st='idle';b.cd=[2.0,1.7,1.4][ph-1];}}}}
function drawKitsuneSweep(x0,x1,progress){
  const end=x1-(x1-x0)*easeAttack(progress/.64);
  const fade=1-easeAttack((progress-.49)/.51);
  if(fade<=0)return;
  ctx.save();
  ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
  for(let i=0;i<3;i++){
    ctx.strokeStyle=['rgba(255,74,28,.58)','rgba(255,146,51,.86)','rgba(255,224,151,.98)'][i];
    ctx.globalAlpha=fade*(.76+.12*i);
    ctx.lineWidth=[26,13,4][i];
    ctx.beginPath();ctx.moveTo(x1-10,GY-85+i*7);
    ctx.bezierCurveTo(x1-43,GY-15+i*4,(x1+end)/2+29,GY-20,end,GY-38-i*2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoss(){
  const b=boss;
  if(!b)return;
  if(stage===6){drawWitch(b);return;}
  if(!A.en5)return;
  const winding=b.st==='tele',sweeping=b.st==='sweep';
  const wind=winding?easeAttack(1-b.tt/(b.dbl?.55:KITSUNE_TELL[b.ph-1])):0;
  const sweep=sweeping?clamp(1-b.sw/KITSUNE_SWEEP,0,1):0;
  const lunge=sweeping?easeAttack(sweep/.29)*(1-easeAttack((sweep-.46)/.54)):0;
  const isCasting=b.st==='rain'&&b.cast>0;
  const cast=isCasting?1-b.cast/KITSUNE_CAST:0;
  const recoil=isCasting?Math.sin(Math.PI*cast):0;
  const ready=b.st==='idle'&&b.n%2===0?easeAttack(1-b.cd/.30):0;
  let x0=b.x-345,x1=b.x-30;
  if(winding||sweeping){
    const pul=.5+.5*Math.sin(b.t*(winding?26:40));
    ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=winding?`rgba(255,60,40,${.14+.2*pul})`:`rgba(255,170,60,${.4+.2*pul})`;
    ctx.fillRect(x0,GY-52,x1-x0,56);
    ctx.fillStyle=`rgba(255,200,120,${.5+.3*pul})`;
    ctx.fillRect(x0,GY-52,x1-x0,2);
    ctx.restore();
  }

  const m=EN5['boss'+b.ph];
  const x=b.x+26*wind-58*lunge+18*recoil-4*ready;
  const y=b.y+95-19*wind+46*lunge-10*ready;
  const pitch=.12*wind-.24*lunge-.19*recoil+.09*ready;
  ctx.save();ctx.globalCompositeOperation='lighter';
  glowAt(x,y-95,170,b.ph===1?'rgba(255,150,190,.3)':b.ph===2?'rgba(255,150,60,.35)':'rgba(190,90,255,.4)',.9);
  if(winding)glowAt(x,y-95,192,'rgba(255,79,42,.4)',.33+.5*wind);
  ctx.globalCompositeOperation='source-over';
  ctx.translate(x,y);ctx.rotate(pitch);
  ctx.scale(1+.16*lunge-.07*wind,1-.23*lunge+.11*wind+.065*recoil);
  spr5(m,0,0,true,m.sc);
  if(b.flash>0){
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(b.flash*2.2,0,.8);
    spr5(m,0,0,true,m.sc);
  }
  if(isCasting||ready>0){
    const mouthY=-m.h*m.sc*.75;
    ctx.globalCompositeOperation='lighter';
    glowAt(-30-cast*40,mouthY-cast*16,27+14*cast,'rgba(255,146,66,.7)',recoil+ready*.35);
    ctx.fillStyle=`rgba(255,231,163,${.72*(recoil+ready*.35)})`;
    ctx.beginPath();ctx.ellipse(-30-cast*48,mouthY-cast*16,4+recoil*10,4+recoil*5,-.2,0,TAU);ctx.fill();
  }
  ctx.restore();
  if(sweeping)drawKitsuneSweep(x0,x1,sweep);
}
function drawBossBar(){const b=boss;if(!b||b.dead)return;const w=520,x=W/2-w/2,y=98;panel(x-12,y-6,w+24,44,14);txt(stage===6?'NENEK SIHIR PENJAGA GERHANA':'KITSUNE EKOR SEMBILAN',W/2,y+12,13,stage===6?'#ead7ff':'#ffd5b0','center','700');
  ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.roundRect(x,y+20,w,12,6);ctx.fill();
  const g=ctx.createLinearGradient(x,0,x+w,0);g.addColorStop(0,stage===6?'#906cff':'#ff7a3a');g.addColorStop(1,stage===6?'#ef8ae6':'#ff3a7a');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y+20,Math.max(0,w*b.hp/b.max),12,6);ctx.fill();
  ctx.fillStyle='rgba(20,0,10,.8)';for(const f of[1/3,2/3])ctx.fillRect(x+w*f-1,y+18,2,16);}
function winScreen(){ctx.fillStyle=`rgba(22,12,45,${Math.min(.55,win_t*.4)})`;ctx.fillRect(0,0,W,H);if(win_t<1.2)return;
  const a=Math.min(1,(win_t-1.2)*1.6);ctx.globalAlpha=a;ctx.save();ctx.translate(0,(1-a)*26);
  panel(W/2-300,170,600,300,24);txt(CH.name.toUpperCase()+' MENANG!',W/2,252,54,'#ffe08a','center','800');txt('Fajar terbit di Kuil Tanpa Bulan',W/2,292,20,'#ffd5f0','center','500');
  txt('Skor  '+Math.floor(score),W/2,356,36,'#fff','center','700');txt('Teratai  '+lotus+'   •   Terbaik  '+best,W/2,394,20,'#ffd5f0','center','500');
  if(newRec)txt('✦ REKOR BARU! ✦',W/2,426,20,'#ffe27a','center','700');
  if(win_t>1.6&&Math.floor(T*1.6)%2===0)txt('ENTER / SPASI / R untuk main lagi',W/2,452,22,'#fff','center','700');ctx.restore();ctx.globalAlpha=1;
  if(win_t>1.6)drawBtn(HOME_RECT,'⌂  BERANDA  (H)','dark',17);}
const BANNER={7:{title:'PURE LIGHT',sub:'Taman Fajar · Naga Fajar menunggumu.',g1:'#ccecff',c1:'#fff4cf',g2:'#848bfa',c2:'#fff4cf'},6:{title:'PURE DARK',sub:'Kuil Tanpa Bulan',g1:'#b5a4ff',c1:'#ebdeff',g2:'#623edb',c2:'#e6cfff'},5:{title:'GERBANG TORII NERAKA',sub:'Neraka api… hadapi Oni, bola api, lalu Kitsune Ekor Sembilan.',g1:'#ff9a5a',c1:'#ffd2b0',g2:'#ff3a2a',c2:'#ffe0cc'},4:{title:'FROZEN KINGDOM',sub:'Dunia salju dan es… waspadai Yuki-onna, rubah es, dan bola salju raksasa.',g1:'#7fe8ff',c1:'#d4f6ff',g2:'#4f8cff',c2:'#d9efff'},2:{title:'HAUNTED SHRINE',sub:'Malam turun… para hantu mulai bermunculan. Tebas dengan Z!',g1:'#5fe8d0',c1:'#9ff5e6',g2:'#7a4bff',c2:'#bfe9ff'},
  3:{title:'HUTAN BAMBU & KABUT PAGI',sub:'Kabut menyelimuti hutan… waspadai Kappa, Tengu, dan bayangan kabut.',g1:'#d8ff7a',c1:'#eaffb0',g2:'#3fbf7a',c2:'#dcffe6'}};
function drawTransition(){
  if(!inTrans)return;const p=clamp(tr/TR_DUR,0,1),bump=Math.sin(Math.PI*p);
  ctx.fillStyle=`rgba(3,4,20,${.5*bump})`;ctx.fillRect(0,0,W,H);
  const bar=78*clamp(bump*2.2,0,1);ctx.fillStyle='#02020c';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar); /* bilah sinematik */
  const a=clamp(Math.min(tr-.9,3.7-tr)*2.5,0,1);if(a<=0)return;
  ctx.save();ctx.globalAlpha=a;ctx.translate(W/2,H/2-10);const sc=1+(1-a)*.08;ctx.scale(sc,sc);
  const TT=BANNER[trFrom+1]||BANNER[2];
  ctx.shadowColor=TT.g1;ctx.shadowBlur=36;txt('LEVEL '+(trFrom+1),0,-6,40,TT.c1,'center','700');
  let sz=84;ctx.font='800 '+sz+'px "Segoe UI",system-ui,sans-serif';while(sz>40&&ctx.measureText(TT.title).width>1020){sz-=4;ctx.font='800 '+sz+'px "Segoe UI",system-ui,sans-serif';}
  ctx.shadowColor=TT.g2;ctx.shadowBlur=44;txt(TT.title,0,64,sz,'#fff','center','800');ctx.shadowBlur=0;
  txt(TT.sub,0,112,22,TT.c2,'center','500');
  ctx.restore();}
/* ================= DRAW: OBJECTS ================= */
function lotusShape(x,y,s,t,a=1){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.globalAlpha=a;
  for(let ring=0;ring<2;ring++){const n=ring?6:8,len=ring?20:28;for(let i=0;i<n;i++){const ang=(i/(n-1)-.5)*(ring?2.2:2.9);ctx.save();ctx.rotate(ang);const gr=ctx.createLinearGradient(0,0,0,-len);gr.addColorStop(0,ring?'#ffd5f0':'#ff7fc8');gr.addColorStop(1,ring?'#ffffff':'#ffc2ea');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-9,-len*.55,0,-len);ctx.quadraticCurveTo(9,-len*.55,0,0);ctx.fill();ctx.restore();}}
  ctx.fillStyle='#fff3a8';ctx.beginPath();ctx.arc(0,-4,5,0,TAU);ctx.fill();ctx.restore();ctx.globalAlpha=1;}
function drawLotus(){for(const l of lots){const by=l.y+Math.sin(l.t*3)*5;
  ctx.globalCompositeOperation='lighter';glowAt(l.x,by,46,'rgba(255,130,220,.7)',.8);ctx.globalCompositeOperation='source-over';lotusShape(l.x,by+8,.95+Math.sin(l.t*4)*.04,l.t);}}

function eyeGlow(x,y,r,col='rgba(80,230,255,.9)',iris='#5ff0ff',dark='#0b3a55'){ctx.globalCompositeOperation='lighter';glowAt(x,y,r*2.4,col,.9);ctx.globalCompositeOperation='source-over';
  ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(x,y,r,r*1.15,0,0,TAU);ctx.fill();ctx.fillStyle=iris;ctx.beginPath();ctx.ellipse(x,y+r*.1,r*.72,r*.9,0,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-r*.3,y-r*.35,r*.35,0,TAU);ctx.fill();ctx.beginPath();ctx.arc(x+r*.3,y+r*.3,r*.15,0,TAU);ctx.fill();}
function drawGhostBody(x,y,R,t,tailRight){
  const w=Math.sin(t*6)*3;ctx.beginPath();ctx.moveTo(x-R,y);ctx.arc(x,y,R,Math.PI,0);
  const bot=y+R*1.05;ctx.lineTo(x+R,bot-4);
  for(let i=0;i<4;i++){const px=x+R-(i+.5)*(R*2/4);ctx.quadraticCurveTo(px+R/4,bot+8+w*(i%2?1:-1),px,bot-4+(i%2?-2:2));}
  ctx.lineTo(x-R,bot-4);ctx.closePath();
  const g=ctx.createLinearGradient(0,y-R,0,bot);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#a9d6ff');ctx.fillStyle=g;ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='rgba(100,185,255,.85)';ctx.stroke();}
/* sprite musuh Level 3 dari atlas (menghadap kiri -> gambar dicerminkan) */
const EN3={kappa:{n:5,cw:112,ch:132,y:0,sc:.74},tengu:{n:4,cw:180,ch:140,y:132,sc:.64},mist:{n:4,cw:130,ch:172,y:272,sc:.72}};
function drawEn3(e){const m=EN3[e.type],im=A.en3,x=e.x,y=e.y,t=e.t;
  if(e.type==='mist'){const near=clamp((W*.64-x)/(W*.26),0,1);ctx.globalAlpha*=.3+.7*near;}
  if(!im){ctx.fillStyle='#c8d8ff';ctx.beginPath();ctx.ellipse(x,y,e.rx,e.ry,0,0,TAU);ctx.fill();return;}
  let f;if(e.type==='kappa')f=e.y<GY-36?4:Math.floor(t*9)%4;else if(e.type==='tengu')f=Math.floor(t*12)%4;else f=Math.floor(t*5)%4;
  const dw=m.cw*m.sc,dh=m.ch*m.sc;
  ctx.globalCompositeOperation='lighter';
  if(e.type==='mist')glowAt(x,y,64,'rgba(170,170,255,.28)',.8);
  else if(e.type==='tengu')glowAt(x,y,70,'rgba(255,90,90,.22)',.8);
  else glowAt(x,y,54,'rgba(120,230,140,.18)',.7);
  ctx.globalCompositeOperation='source-over';
  ctx.save();ctx.translate(x,e.type==='kappa'?y+36-dh/2:y);ctx.scale(-1,1);
  ctx.drawImage(im,f*m.cw,m.y,m.cw,m.ch,-dw/2,-dh/2,dw,dh);ctx.restore();}
/* sprite musuh Level 4 dari atlas (Yuki-onna, rubah es, bola salju raksasa, pecahan es; semua dicerminkan agar menghadap kiri) */
const EN4={yuki:{cw:240,ch:230,y:0,sc:.6},fox:{cw:250,ch:210,y:230,sc:.64},ball:{cw:270,ch:210,y:440,sc:.68,cx:[140,170,195],cy:[125,118,128]},shard:{x:0,y:650,w:125,h:121,sc:.5}};
function drawEn4(e){const im=A.en4,x=e.x,y=e.y,t=e.t;
  if(!im){ctx.fillStyle='#cfe8ff';ctx.beginPath();ctx.ellipse(x,y,e.rx,e.ry,0,0,TAU);ctx.fill();return;}
  if(e.type==='yuki'){const m=EN4.yuki,f=e.cast>0?3:[0,1,2,1][Math.floor(t*5)%4],dw=m.cw*m.sc,dh=m.ch*m.sc;
    ctx.globalCompositeOperation='lighter';glowAt(x,y,80,'rgba(150,225,255,.3)',.8);ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(im,f*m.cw,m.y,m.cw,m.ch,-dw/2,-dh/2,dw,dh);ctx.restore();}
  else if(e.type==='fox'){const m=EN4.fox,ph=e.ph||'run',f=ph==='lunge'?3:ph==='stop'?0:[1,2,0][Math.floor(t*11)%3],dw=m.cw*m.sc,dh=m.ch*m.sc;
    ctx.globalCompositeOperation='lighter';glowAt(x,y,ph==='stop'?84+Math.sin(t*30)*8:66,ph==='stop'?'rgba(255,110,140,.35)':'rgba(150,200,255,.28)',.85);ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(x+(ph==='stop'?Math.sin(t*60)*2:0),y+30);ctx.scale(-1,ph==='stop'?.9:1);ctx.drawImage(im,f*m.cw,m.y,m.cw,m.ch,-dw/2,-dh,dw,dh);ctx.restore();}
  else if(e.type==='snowball'){const m=EN4.ball,f=1+Math.floor(t*8)%2,dw=m.cw*m.sc,dh=m.ch*m.sc;
    ctx.globalCompositeOperation='lighter';glowAt(x,y,84,'rgba(190,225,255,.25)',.8);ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(t*9)*.1);ctx.scale(-1,1);ctx.drawImage(im,f*m.cw,m.y,m.cw,m.ch,-m.cx[f]*m.sc,-m.cy[f]*m.sc,dw,dh);ctx.restore();}
  else{const m=EN4.shard,dw=m.w*m.sc,dh=m.h*m.sc;
    ctx.globalCompositeOperation='lighter';glowAt(x,y,44,'rgba(120,220,255,.4)',.9);ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.translate(x,y);if(e.vy>1)ctx.rotate(e.t*6);ctx.drawImage(im,m.x,m.y,m.w,m.h,-dw/2,-dh/2,dw,dh);ctx.restore();}}
function drawPondFish(type,x,y,scale,angle,flap=1){
  const fish=POND_FISH[type],image=fish.img;
  ctx.save();
  ctx.beginPath();ctx.rect(0,0,W,POND_SURFACE+8);ctx.clip();
  ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale*flap);
  if(image){
    const width=Math.min(fish.width,fish.maxHeight*image.width/image.height);
    const height=width*image.height/image.width;
    ctx.drawImage(image,-width*(fish.anchor??.5),-height/2,width,height);
  }else{
    ctx.fillStyle=`rgb(${ETYPES[type].c})`;
    ctx.beginPath();ctx.ellipse(-6,0,fish.width*.32,fish.maxHeight*.32,0,0,TAU);
    ctx.moveTo(18,0);ctx.lineTo(fish.width*.44,-20);ctx.lineTo(fish.width*.44,20);ctx.closePath();ctx.fill();
    ctx.fillStyle='#281a42';ctx.beginPath();ctx.arc(-fish.width*.22,-5,3.5,0,TAU);ctx.fill();
  }
  ctx.restore();
}
function drawFishWarning(q){
  const progress=clamp(1-q.t/FISH_WARNING,0,1);
  const x=q.x,y=POND_SURFACE+4;
  ctx.save();
  if(q.type==='puffer'){
    ctx.globalAlpha=.5+.22*progress;
    drawPondFish(q.type,x,y+12-12*progress,.37+.39*progress,.1);
    ctx.globalAlpha=1;
  }
  const width=16+31*progress;
  ctx.lineWidth=2;
  ctx.strokeStyle=`rgba(195,255,242,${.38+progress*.5})`;
  ctx.beginPath();ctx.ellipse(x,y,width,width*.19,0,0,TAU);ctx.stroke();
  ctx.strokeStyle='rgba(205,255,245,.35)';
  ctx.beginPath();ctx.ellipse(x,y,width*.65,width*.13,0,0,TAU);ctx.stroke();
  ctx.restore();
}
const CRAB_FRAME_W=500,CRAB_FRAME_H=328,CRAB_FLOOR=322;
function buildCrabWalk(image){
  const body=new Path2D();
  body.rect(0,0,CRAB_FRAME_W,CRAB_FRAME_H);
  // Pangkal capit dan kedua kelompok kaki menjadi poros gerak.
  const pieces=[
    {pivot:[132,181],edge:[[0,0],[186,0],[177,109],[155,151],[141,184],[106,199],[0,193]],swing:.12},
    {pivot:[145,207],edge:[[0,194],[104,198],[147,192],[180,216],[223,245],[249,262],[251,328],[0,328]],swing:.11,lift:12},
    {pivot:[432,193],edge:[[433,172],[500,170],[500,328],[417,328],[403,311],[408,271],[422,225]],swing:-.12,lift:-12}
  ];
  for(const piece of pieces){
    const mask=new Path2D();
    piece.edge.forEach(([x,y],i)=>i?mask.lineTo(x,y):mask.moveTo(x,y));
    mask.closePath();
    body.addPath(mask);
    piece.mask=mask;
  }
  return Array.from({length:12},(_,i)=>{
    const frame=document.createElement('canvas');
    frame.width=CRAB_FRAME_W;frame.height=CRAB_FRAME_H;
    const g=frame.getContext('2d'),phase=i*TAU/12,step=Math.sin(phase);
    for(const {pivot:[x,y],mask,swing,lift=0} of pieces){
      g.save();
      g.translate(x,y-Math.max(0,step*lift));
      g.rotate(step*swing);
      g.translate(-x,-y);
      g.clip(mask);
      g.drawImage(image,0,0,CRAB_FRAME_W,CRAB_FRAME_H);
      g.restore();
    }
    g.clip(body,'evenodd');
    g.drawImage(image,0,0,CRAB_FRAME_W,CRAB_FRAME_H);
    return frame;
  });
}
function drawCrab(e){
  const scale=.24,frames=A.crabWalk;
  if(frames){
    const pose=frames[Math.floor(e.t*32)%frames.length];
    ctx.drawImage(pose,e.x-CRAB_FRAME_W*scale*.5,GY-CRAB_FLOOR*scale,CRAB_FRAME_W*scale,CRAB_FRAME_H*scale);
  }else{
    ctx.fillStyle='#eb2449';ctx.beginPath();ctx.ellipse(e.x,e.y+6,40,23,0,0,TAU);ctx.fill();
  }
}
function drawEnemy(e){
  const fish=POND_FISH[e.type];
  if(fish){
    const progress=e.travel/fish.duration;
    const bend=(1-2*progress)*(e.type==='koi'?.50:.22);
    const flap=e.type==='ray'?1+.16*Math.sin(e.travel*15):1;
    drawPondFish(e.type,e.x,e.y,1,bend,flap);
    return;
  }
  const x=e.x,y=e.y,t=e.t;
  {const hg=clamp((GY-y)/330,0,1),sw=(e.rx+14)*(1-hg*.45);if(hg<.95){ctx.fillStyle=`rgba(10,0,30,${.26*(1-hg)})`;ctx.beginPath();ctx.ellipse(x,GY+5,sw,4.5*(1-hg*.4),0,0,TAU);ctx.fill();}}
  ctx.save();
  if(e.pulse>0)ctx.globalAlpha=1-e.pulse*1.2;
  if(e.type==='crab')drawCrab(e);
  else if(e.type==='ghost'){const R=30+Math.sin(t*5)*1.5;ctx.translate(0,Math.sin(t*4)*3);ctx.globalAlpha*=.9+.1*Math.sin(t*6.5+e.sp*6);
    ctx.globalCompositeOperation='lighter';glowAt(x,y,70,'rgba(110,210,255,.38)',.8);ctx.globalCompositeOperation='source-over';
    drawGhostBody(x,y,R,t);ctx.fillStyle='#fff';ctx.strokeStyle='rgba(100,185,255,.85)';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(x+R*.95,y+R*.45+Math.sin(t*8)*3,7,5,.5,0,TAU);ctx.fill();ctx.stroke();ctx.beginPath();ctx.ellipse(x-R*.9,y+R*.5-Math.sin(t*8)*3,7,5,-.5,0,TAU);ctx.fill();ctx.stroke();
    eyeGlow(x-11,y-4,8);eyeGlow(x+8,y-4,8);ctx.fillStyle='rgba(255,130,190,.55)';ctx.beginPath();ctx.ellipse(x-20,y+8,6,3.5,0,0,TAU);ctx.ellipse(x+17,y+8,6,3.5,0,0,TAU);ctx.fill();
    ctx.fillStyle='#2a6fa8';ctx.beginPath();ctx.ellipse(x-2,y+11,4,5+Math.sin(t*6),0,0,TAU);ctx.fill();}
  else if(e.type==='wisp'){ctx.globalCompositeOperation='lighter';glowAt(x,y,58,'rgba(30,220,230,.55)',.9);
    ctx.lineCap='round';for(let i=0;i<3;i++){ctx.strokeStyle=`rgba(90,240,240,${.5-i*.12})`;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+30,y-12+i*12);ctx.lineTo(x+78+i*18+Math.sin(t*20+i)*6,y-12+i*12);ctx.stroke();}
    ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#0aa6d8';ctx.beginPath();ctx.moveTo(x-17,y-12);ctx.lineTo(x-14,y-31);ctx.lineTo(x-4,y-18);ctx.closePath();ctx.moveTo(x+4,y-18);ctx.lineTo(x+13,y-30);ctx.lineTo(x+17,y-10);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(x,y,20,Math.PI/2,Math.PI*1.5);ctx.bezierCurveTo(x+20,y-20,x+50,y-6+Math.sin(t*14)*5,x+62,y+Math.sin(t*10)*8);ctx.bezierCurveTo(x+50,y+8,x+20,y+20,x,y+20);
    const g=ctx.createLinearGradient(x-20,y,x+60,y);g.addColorStop(0,'#d6fff8');g.addColorStop(.35,'#19d6e0');g.addColorStop(1,'rgba(20,110,255,.15)');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='rgba(150,255,245,.85)';ctx.lineWidth=2;ctx.stroke();
    eyeGlow(x-7,y-3,6,'rgba(200,255,255,.9)','#ffffff','#04435a');eyeGlow(x+6,y-3,6,'rgba(200,255,255,.9)','#ffffff','#04435a');ctx.fillStyle='#04435a';ctx.beginPath();ctx.arc(x-1,y+8,3,0,Math.PI);ctx.fill();}
  else if(e.type==='lantern'){ctx.translate(x,y);ctx.rotate(Math.sin(t*3)*.15);ctx.translate(-x,-y);
    ctx.globalCompositeOperation='lighter';glowAt(x,y,92,'rgba(255,120,50,.65)',.95);ctx.globalCompositeOperation='source-over';
    for(let i=-1;i<=1;i++){const fh=15+Math.sin(t*13+i*2)*5+(i?0:8),fx=x+i*9;ctx.fillStyle=i?'#ff7a2a':'#ffd23a';ctx.beginPath();ctx.moveTo(fx-5,y-34);ctx.quadraticCurveTo(fx-4,y-34-fh*.6,fx+Math.sin(t*9+i)*3,y-34-fh);ctx.quadraticCurveTo(fx+4,y-34-fh*.5,fx+5,y-34);ctx.fill();}
    ctx.fillStyle='#2a1038';ctx.fillRect(x-14,y-34,28,7);ctx.fillRect(x-14,y+27,28,7);
    const g=ctx.createRadialGradient(x,y,4,x,y,34);g.addColorStop(0,'#ffe08a');g.addColorStop(1,'#ff4a2a');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(x,y,26,30,0,0,TAU);ctx.fill();
    ctx.strokeStyle='rgba(120,20,60,.55)';ctx.lineWidth=2;for(let i=-2;i<=2;i++){ctx.beginPath();ctx.ellipse(x,y,26,Math.abs(i)*7.5+1,0,0,Math.PI,i<0);ctx.stroke();}
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x,y-6,11,13,0,0,TAU);ctx.fill();ctx.strokeStyle='#c0305a';ctx.stroke();ctx.fillStyle='#4a1a80';ctx.beginPath();ctx.arc(x+Math.sin(t*2)*2,y-5,6,0,TAU);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-2,y-8,2.4,0,TAU);ctx.fill();
    ctx.fillStyle='#ff6f9a';ctx.beginPath();ctx.moveTo(x-8,y+12);ctx.quadraticCurveTo(x,y+22,x+8,y+12);ctx.quadraticCurveTo(x+4,y+34+Math.sin(t*8)*3,x-4,y+26);ctx.fill();}
  else if(e.type==='shadow'){const fl=.78+Math.sin(t*18)*.18;ctx.globalAlpha*=fl;
    ctx.globalCompositeOperation='lighter';glowAt(x,y,72,'rgba(40,90,255,.4)',.9);ctx.globalCompositeOperation='source-over';
    ctx.beginPath();ctx.moveTo(x-24,y-8);ctx.lineTo(x-20,y-34);ctx.lineTo(x-8,y-22);ctx.quadraticCurveTo(x,y-26,x+8,y-22);ctx.lineTo(x+20,y-34);ctx.lineTo(x+24,y-8);
    ctx.quadraticCurveTo(x+27,y+16,x+18,y+22);for(let i=0;i<4;i++){const px=x+18-(i+1)*9;ctx.lineTo(px+4,y+30+Math.sin(t*9+i)*3);ctx.lineTo(px,y+22);}ctx.quadraticCurveTo(x-27,y+16,x-24,y-8);ctx.closePath();
    const g=ctx.createLinearGradient(0,y-30,0,y+30);g.addColorStop(0,'#4d5468');g.addColorStop(1,'#151822');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#3aa8ff';ctx.lineWidth=2.5;ctx.stroke();
    eyeGlow(x-9,y-4,6.5,'rgba(255,60,200,.95)','#ff7ae0','#3a0630');eyeGlow(x+9,y-4,6.5,'rgba(255,60,200,.95)','#ff7ae0','#3a0630');
    ctx.fillStyle='#bfe8ff';ctx.beginPath();ctx.moveTo(x-9,y+8);for(let i=0;i<5;i++){ctx.lineTo(x-9+i*4.5+2.2,y+14);ctx.lineTo(x-9+(i+1)*4.5,y+8);}ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(120,210,255,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x-22,y+4);ctx.lineTo(x-14,y+10);ctx.lineTo(x-18,y+14);ctx.stroke();}
  else if(e.type==='leaf'){ctx.translate(x,y);ctx.rotate(Math.sin(t*3)*.22);ctx.translate(-x,-y);
    ctx.globalCompositeOperation='lighter';glowAt(x,y,60,'rgba(190,255,90,.3)',.8);ctx.globalCompositeOperation='source-over';
    const fl=Math.sin(t*12)*6;ctx.fillStyle='#d8ee5a';for(const sg of[-1,1]){ctx.beginPath();ctx.moveTo(x-8,y-2);ctx.quadraticCurveTo(x-22,y-26-fl*sg,x-34,y-14-fl*sg);ctx.quadraticCurveTo(x-22,y-6,x-8,y-2);ctx.fill();break;}
    ctx.beginPath();ctx.moveTo(x-28,y+8);ctx.bezierCurveTo(x-26,y-30,x+10,y-36,x+34,y-12);ctx.bezierCurveTo(x+16,y+18,x-12,y+24,x-28,y+8);
    const g=ctx.createLinearGradient(x-28,y-30,x+30,y+20);g.addColorStop(0,'#86e07a');g.addColorStop(1,'#2f9a4a');if(stage===1){ctx.save();ctx.shadowColor='rgba(6,22,12,.95)';ctx.shadowBlur=18;ctx.fillStyle=g;ctx.fill();ctx.restore();}ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=stage===1?'#fff6b8':'#1f7038';ctx.lineWidth=stage===1?2.8:2;ctx.stroke();
    ctx.strokeStyle='#ffe45c';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-30,y+10);ctx.quadraticCurveTo(x,y-6,x+34,y-12);ctx.stroke();
    ctx.lineWidth=1.5;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-12+i*13,y-4-i*2);ctx.lineTo(x-4+i*13,y+10-i*1.5);ctx.stroke();}
    ctx.fillStyle='#ffe45c';ctx.beginPath();ctx.ellipse(x-31,y+11,4,3,.5,0,TAU);ctx.fill();
    eyeGlow(x-4,y-9,6,'rgba(255,235,90,.8)','#f2dc4a','#2a5a1a');eyeGlow(x+12,y-11,5.2,'rgba(255,235,90,.8)','#f2dc4a','#2a5a1a');
    ctx.fillStyle='rgba(255,230,90,.7)';ctx.beginPath();ctx.ellipse(x-12,y-1,4,2.5,0,0,TAU);ctx.ellipse(x+19,y-3,3.5,2.2,0,0,TAU);ctx.fill();
    ctx.fillStyle='#1f5a2a';ctx.beginPath();ctx.arc(x+4,y-1,3,.1,Math.PI-.1);ctx.fill();}
  else if(e.type==='kappa'||e.type==='tengu'||e.type==='mist'){drawEn3(e);}
  else if(e.type==='yuki'||e.type==='fox'||e.type==='snowball'||e.type==='shard'){drawEn4(e);}
  else if(e.type==='oni'||e.type==='fireball'){drawEn5(e);}
  else if(ETYPES[e.type].art){drawDarkEnemy(e);}
  else{const ph=e.t*14,gy=e.y;ctx.globalCompositeOperation='lighter';glowAt(x,gy-6,62,'rgba(150,255,90,.3)',.8);ctx.globalCompositeOperation='source-over';
    ctx.fillStyle='#2f9a6a';ctx.fillRect(x-9,gy+14,7,18+Math.sin(ph)*5);ctx.fillRect(x+3,gy+14,7,18-Math.sin(ph)*5);
    ctx.fillStyle='#46c28f';ctx.beginPath();ctx.roundRect(x-15,gy-2,30,26,6);ctx.fill();ctx.fillStyle='#2a8a5e';ctx.fillRect(x-15,gy+16,30,4);ctx.beginPath();ctx.moveTo(x-15,gy+24);ctx.lineTo(x-9,gy+30);ctx.lineTo(x-3,gy+24);ctx.lineTo(x+4,gy+30);ctx.lineTo(x+10,gy+24);ctx.fill();
    ctx.fillStyle='#b8f060';ctx.fillRect(x-30,gy+2+Math.sin(ph)*2,16,6);ctx.fillRect(x-30,gy+10-Math.sin(ph)*2,16,6);
    ctx.fillStyle='#a6f0d2';ctx.beginPath();ctx.ellipse(x,gy-16,23,21,0,0,TAU);ctx.fill();ctx.strokeStyle='#3fae88';ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle='#b6f23a';for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(x+i*8-5,gy-30);ctx.lineTo(x+i*8+Math.sin(t*10+i)*3,gy-44-(i&1?4:0));ctx.lineTo(x+i*8+5,gy-30);ctx.fill();}
    ctx.fillStyle='#eaff9a';ctx.fillRect(x-4,gy-38,8,16);ctx.fillStyle='#c0305a';ctx.fillRect(x-1.5,gy-34,3,8);
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x-9,gy-14,7,0,TAU);ctx.arc(x+8,gy-15,5.5,0,TAU);ctx.fill();ctx.fillStyle='#164a2a';ctx.beginPath();ctx.arc(x-10,gy-14,3.2,0,TAU);ctx.arc(x+7,gy-15,2.5,0,TAU);ctx.fill();
    ctx.fillStyle='#3a1a40';ctx.beginPath();ctx.arc(x-1,gy-4,9,.1,Math.PI-.1);ctx.fill();ctx.fillStyle='#ff7aa0';ctx.beginPath();ctx.ellipse(x+3,gy+2,4,3.5+Math.sin(t*10),0,0,TAU);ctx.fill();
    ctx.strokeStyle='#2a7a50';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-18,gy-6);ctx.lineTo(x-12,gy-4);ctx.moveTo(x-16,gy-3);ctx.lineTo(x-14,gy-8);ctx.stroke();}
  ctx.restore();}

/* Ekor bergoyang: bagian ekor digambar sebagai irisan vertikal yang digeser naik-turun seperti gelombang.
   Makin jauh dari pangkal ekor (rx), makin besar ayunannya; kepala/rambut (di atas ry-62) dan kaki (di bawah ry+95) tetap. */
function drawSpriteTail(img,sx,dx,dy,dw,dh,fi){
  const t=CH.tail,sc=dw/458,rx=t.rx[fi],ry=t.ry[fi],y0=ry-62,y1=ry+95,x0=Math.max(0,rx-t.len-20),SW=6,SL=10;
  const sm=u=>u*u*(3-2*u),ph=T*(7+Math.min(4,spd/150));
  ctx.drawImage(img,sx+rx,0,458-rx,360,dx+rx*sc,dy,(458-rx)*sc,dh);                 /* sisi kanan: badan utuh */
  ctx.drawImage(img,sx+x0,0,rx-x0,y0,dx+x0*sc,dy,(rx-x0)*sc,y0*sc);                 /* kiri-atas: kepala & rambut */
  ctx.drawImage(img,sx+x0,y1,rx-x0,360-y1,dx+x0*sc,dy+y1*sc,(rx-x0)*sc,(360-y1)*sc); /* kiri-bawah: kaki */
  for(let x=x0;x<rx;x+=SW){
    const d=rx-x-SW/2,k=Math.pow(clamp(d/t.len,0,1.2),1.2),w=Math.min(SW,rx-x);
    for(let y=y0;y<y1;y+=SL){
      const h=Math.min(SL,y1-y),wy=y<y0+40?sm((y-y0)/40):y>y1-30?1-sm((y-(y1-30))/30):1;
      const off=Math.sin(ph-d*.05)*t.amp*k*wy;
      ctx.drawImage(img,sx+x,y,w,h+.5,dx+x*sc,dy+(y+off)*sc,w*sc+.4,(h+.5)*sc);
    }
  }
}
/* ===== Hoshi: tongkat terpisah dari badan. Lapisan: cahaya -> tongkat -> badan. Lentera menggantung & menyala hidup. ===== */
const HST={"meta":{"poleA":{"sx":0,"sy":0,"w":67,"h":244,"ox":282,"oy":60},"lanA":{"sx":71,"sy":0,"w":65,"h":96,"ox":299,"oy":78},"poleB":{"sx":140,"sy":0,"w":67,"h":226,"ox":280,"oy":34},"lanB":{"sx":211,"sy":0,"w":68,"h":93,"ox":298,"oy":52},"gripA":[302.5,163.0],"gripB":[311.0,137.0],"pivotA":[329.5,91.0],"pivotB":[326.0,64.0]},"poses":{"run0":{"group":"A","ang":0,"dx":4,"dy":1,"ddx":2,"ddy":4},"run1":{"group":"A","ang":-2,"dx":1,"dy":6,"ddx":1,"ddy":12},"run2":{"group":"A","ang":0,"dx":0,"dy":0,"ddx":0,"ddy":0},"run3":{"group":"A","ang":0,"dx":-3,"dy":-10,"ddx":-6,"ddy":-6},"run4":{"group":"A","ang":-3,"dx":1,"dy":2,"ddx":3,"ddy":8},"run5":{"group":"A","ang":-3,"dx":0,"dy":5,"ddx":1,"ddy":12},"run6":{"group":"A","ang":0,"dx":-1,"dy":0,"ddx":-1,"ddy":1},"run7":{"group":"A","ang":0,"dx":-6,"dy":-9,"ddx":-11,"ddy":-3},"act0":{"group":"A","ang":0,"dx":4,"dy":1,"ddx":2,"ddy":4},"act1":{"group":"A","ang":0,"dx":0,"dy":0,"ddx":0,"ddy":0},"act2":{"group":"A","ang":-3,"dx":1,"dy":2,"ddx":3,"ddy":8},"act3":{"group":"B","ang":0,"dx":0,"dy":0,"ddx":0,"ddy":0},"act4":{"group":"B","ang":1,"dx":-15,"dy":23,"ddx":-15,"ddy":27},"act5":{"group":"B","ang":0,"dx":-58,"dy":0,"ddx":-58,"ddy":0}}};
const HLAN={A:[331.4,118.9],B:[331.5,89.1]}; /* pusat lentera pada sprite sumber */
const HL={a:0,w:0,t:-1,px:0,py:0,ok:false};
let swingHits=new Set(),swingBoss=false,swingTrail=[],swingPrev=null;
const easeIO=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
function lerpPose(a,b,m){return {group:a.group,ang:a.ang+(b.ang-a.ang)*m,dx:a.dx+(b.dx-a.dx)*m,dy:a.dy+(b.dy-a.dy)*m,ddx:a.ddx+(b.ddx-a.ddx)*m,ddy:a.ddy+(b.ddy-a.ddy)*m};}
/* Garis waktu ayunan (u 0..1 selama P.atk .3 -> 0): ancang-ancang ke belakang, ayun cepat ke depan, lalu kembali. */
function swingState(){
  const u=clamp(1-P.atk/.3,0,1);let phi,slide,sig,hit=false;
  if(u<.22){const e=1-Math.pow(1-u/.22,2);phi=-1.15*e;slide=70*e;sig=1+.1*e;}
  else if(u<.62){const e=easeIO((u-.22)/.40);phi=-1.15+2.98*e;slide=70;sig=1.15;hit=true;}
  else{const e=(u-.62)/.38,s=e*e*(3-2*e);phi=1.83*(1-s);slide=70*(1-s);sig=1.15-.15*s;}
  return {u,phi,slide,sig,hit,lunge:Math.sin(Math.PI*clamp((u-.1)/.6,0,1))*16};
}
/* titik pada tongkat setelah ayunan (koordinat frame 458x360). Sumbu tongkat B: arah (.187,1) dari titik genggam. */
function swingXf(sw,phi){
  const M=HST.meta,gB=M.gripB,p5=HST.poses.act5,hand=[gB[0]+p5.dx,gB[1]+p5.dy],dn=Math.hypot(.187,1),ps=[gB[0]+sw.slide*.187/dn,gB[1]+sw.slide/dn],c=Math.cos(phi),s=Math.sin(phi);
  const pt=q=>{const x=q[0]-ps[0],y=q[1]-ps[1];return [hand[0]+sw.sig*(x*c-y*s),hand[1]+sw.sig*(x*s+y*c)];};
  return {hand,ps,pt,c,s};
}
/* uji kena: seluruh tongkat (kapsul) + bola lentera, pada beberapa sudut antara frame lalu dan sekarang */
function swingTick(){
  if(!(P.atk>0)||P.ultT>0)return;const sw=swingState();if(!sw.hit){swingPrev=null;return;}
  const Dh=250*PS*(CH.scale||1),kk=Dh/360,off=40*PS*(CH.scale||1),M=HST.meta,gB=M.gripB,dn=Math.hypot(.187,1);
  const Q1=[gB[0]-85*.187/dn,gB[1]-85/dn],Q2=[gB[0]+103*.187/dn,gB[1]+103/dn],pv=M.pivotB,lc=HLAN.B;
  const toC=q=>[P.x+off+sw.lunge+(q[0]-229)*kk,P.y-Dh+6+q[1]*kk];
  const prev=swingPrev===null?sw.phi:swingPrev;swingPrev=sw.phi;
  const steps=[prev+(sw.phi-prev)*(1/3),prev+(sw.phi-prev)*(2/3),sw.phi];
  const segDist=(px,py,a,b)=>{const vx=b[0]-a[0],vy=b[1]-a[1],t=clamp(((px-a[0])*vx+(py-a[1])*vy)/(vx*vx+vy*vy||1),0,1);return Math.hypot(px-(a[0]+vx*t),py-(a[1]+vy*t));};
  const RC=20,RL=34;
  const hitAt=(ex,ey,er,A,B,L)=>segDist(ex,ey,A,B)<=RC+er||Math.hypot(ex-L[0],ey-L[1])<=RL+er;
  for(const ph of steps){
    const X=swingXf(sw,ph),A=toC(X.pt(Q1)),B=toC(X.pt(Q2)),H=X.pt(pv),a=HL.a,ca=Math.cos(a),sa=Math.sin(a),v=[lc[0]-pv[0],lc[1]-pv[1]];
    const L=toC([H[0]+sw.sig*(v[0]*ca-v[1]*sa),H[1]+sw.sig*(v[0]*sa+v[1]*ca)]);
    for(const e of enemies){if(e.dead||e.type==='shard'||e.type==='snowball'||e.type==='cursedRoot'||swingHits.has(e))continue;if(hitAt(e.x,e.y,e.rx,A,B,L)){swingHits.add(e);kill(e);}}
    if(bossOpen()&&!swingBoss&&hitAt(boss.x,boss.y+10,90,A,B,L)){swingBoss=true;hitBoss(1);}
  }
}
/* menggambar tongkat (tiang + kait, lalu lentera yang menggantung) dalam koordinat frame 458x360; ctx sudah di-translate/scale */
function drawStaffLayer(p,sw){
  const S=CH.stf,M=HST.meta,g=p.group,G=M['grip'+g],PV=M['pivot'+g],PO=M['pole'+g],LA=M['lan'+g],img=S.atlas;
  let H,sig=1;
  ctx.save();
  if(sw){const X=swingXf(sw,sw.phi);sig=sw.sig;
    ctx.translate(X.hand[0],X.hand[1]);ctx.rotate(sw.phi);ctx.scale(sig,sig);ctx.translate(-X.ps[0],-X.ps[1]);
    ctx.drawImage(img,PO.sx,PO.sy,PO.w,PO.h,PO.ox,PO.oy,PO.w,PO.h);H=X.pt(PV);}
  else{ctx.translate(G[0]+p.dx,G[1]+p.dy);ctx.rotate(-p.ang*Math.PI/180);ctx.translate(-G[0],-G[1]);
    ctx.drawImage(img,PO.sx,PO.sy,PO.w,PO.h,PO.ox,PO.oy,PO.w,PO.h);H=[PV[0]+p.ddx,PV[1]+p.ddy];}
  ctx.restore();
  /* bandul lentera: pegas teredam; saat diayun tertinggal di belakang ujung kait */
  const dt=HL.t<0?0:clamp(T-HL.t,0,.05);HL.t=T;
  const idle=.07*Math.sin(T*2.4)+.035*Math.sin(T*5.7+1);let tgt=idle;
  if(sw&&dt>0&&HL.ok){const vx=(H[0]-HL.px)/dt;tgt=clamp(vx*.00028,-1,1)+idle*.3;}
  HL.px=H[0];HL.py=H[1];HL.ok=!!sw;
  if(dt>0){const OM=15,ZE=.32;HL.w+=(-(OM*OM)*(HL.a-tgt)-2*ZE*OM*HL.w)*dt;HL.a+=HL.w*dt;HL.a=clamp(HL.a,-1.3,1.3);}
  const a=HL.a,ca=Math.cos(a),sa=Math.sin(a),lc=HLAN[g],v=[lc[0]-PV[0],lc[1]-PV[1]],Lc=[H[0]+sig*(v[0]*ca-v[1]*sa),H[1]+sig*(v[0]*sa+v[1]*ca)];
  if(sw&&sw.u>.12&&sw.u<.9){swingTrail.push([Lc[0],Lc[1]]);if(swingTrail.length>9)swingTrail.shift();}else if(swingTrail.length)swingTrail.shift();
  if(swingTrail.length>1){ /* jejak cahaya lentera */
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=1;i<swingTrail.length;i++){const al=i/swingTrail.length;ctx.strokeStyle=`rgba(${CH.fx2},${.55*al})`;ctx.lineWidth=4+22*al;ctx.beginPath();ctx.moveTo(swingTrail[i-1][0],swingTrail[i-1][1]);ctx.lineTo(swingTrail[i][0],swingTrail[i][1]);ctx.stroke();}
    ctx.restore();}
  ctx.save();ctx.translate(H[0],H[1]);ctx.rotate(a);ctx.scale(sig,sig);ctx.translate(-PV[0],-PV[1]);
  ctx.drawImage(img,LA.sx,LA.sy,LA.w,LA.h,LA.ox,LA.oy,LA.w,LA.h);
  const fl=.82+.10*Math.sin(T*11.7)+.06*Math.sin(T*27.1+1.3)+.04*Math.sin(T*5.3); /* kedip api */
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.max(0,(fl-.72)*.55);
  ctx.drawImage(img,LA.sx,LA.sy,LA.w,LA.h,LA.ox,LA.oy,LA.w,LA.h);ctx.restore();
  ctx.save();ctx.globalCompositeOperation='lighter';
  const R=62*sig,gr=ctx.createRadialGradient(Lc[0],Lc[1],0,Lc[0],Lc[1],R);
  gr.addColorStop(0,`rgba(255,196,110,${.42*fl})`);gr.addColorStop(.45,`rgba(255,170,80,${.16*fl})`);gr.addColorStop(1,'rgba(255,150,60,0)');
  ctx.fillStyle=gr;ctx.fillRect(Lc[0]-R,Lc[1]-R,R*2,R*2);ctx.restore();
}
/* daun maple digambar lewat kode (dipakai perisai & Hujan Daun Maple) */
function mapleLeaf(x,y,s,rot,fill,stroke){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(s,s);
  const h=[[0,-1],[.14,-.62],[.46,-.78],[.36,-.32],[.84,-.38],[.56,.02],[.78,.32],[.26,.3],[.06,.42],[.05,.78]];
  ctx.beginPath();ctx.moveTo(0,-1);for(let i=1;i<h.length;i++)ctx.lineTo(h[i][0],h[i][1]);
  ctx.lineTo(0,.95);for(let i=h.length-1;i>=1;i--)ctx.lineTo(-h[i][0],h[i][1]);ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=.1;ctx.strokeStyle=stroke;ctx.stroke();}
  ctx.beginPath();ctx.moveTo(0,-.7);ctx.lineTo(0,1.05);ctx.lineWidth=.07;ctx.strokeStyle='rgba(255,230,160,.8)';ctx.stroke();
  ctx.restore();
}
const MAPLE_COL=['#e53a1d','#ff7a1f','#ffb23a','#c92a1a'];
/* Perisai Tanuki: cincin oval emas + pita merah + daun maple (aset gambar) */
function drawShieldRing(){
  if(P.hp<=0)return;
  const Dh=250*PS*(CH.scale||1),img=CH.shieldImg,S=Dh*1.18,cx=P.x+Dh*.03,cy=P.y-Dh*.47;
  const prog=P.shOn?1:clamp(P.shT/CH.shield,0,1);
  const draw=(sc,al,sx)=>{ctx.save();ctx.translate(cx,cy);ctx.scale(sc*(sx||1),sc);ctx.globalAlpha=clamp(al,0,1);ctx.drawImage(img,-S/2,-S/2,S,S);ctx.restore();};
  ctx.save();
  if(P.shBreak>0){ /* pecah: cincin mengembang lalu memudar */
    const k=1-P.shBreak/.5;ctx.globalCompositeOperation='lighter';draw(1+.7*k,1-k,1);draw(1+.35*k,.7*(1-k),1);ctx.globalCompositeOperation='source-over';
  }
  if(P.shOn){
    const pop=clamp(P.shAge/.3,0,1),e=1-Math.pow(1-pop,3),pul=.5+.5*Math.sin(T*4);
    const sc=(.55+.45*e)*(1+.012*Math.sin(T*3.1)),sx=1+.035*Math.sin(T*2.2);
    draw(sc,.9+.1*pul,sx);
    ctx.globalCompositeOperation='lighter';draw(sc,.2+.16*pul,sx); /* kilau emas */
  }
  ctx.restore();
}
/* Ultimate Tanuki: 3 cincin gelombang suara meluncur ke depan dari gendang, makin besar */
function drawSoundWaves(){
  const img=CH.waveImg;if(!img||P.ultWave<=0)return;
  const Dh=250*PS*(CH.scale||1),t=1.7-P.ultWave,ox=P.waveX+Dh*.30,oy=P.waveY-Dh*.60,asp=img.width/img.height;
  ctx.save();
  for(let i=0;i<WAVE_T.length;i++){
    const a=t-WAVE_T[i];if(a<=0)continue;
    const e=Math.pow(Math.min(1,a/.6),.8),h=Dh*(.35+1.15*e),w=h*asp,x=ox+1500*a;
    const al=Math.min(1,a/.06)*clamp((W+160-x)/320,0,1);if(al<=0)continue;
    ctx.globalAlpha=al;ctx.globalCompositeOperation='source-over';ctx.drawImage(img,x-w/2,oy-h/2,w,h);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al*.55;ctx.drawImage(img,x-w/2,oy-h/2,w,h);
    if(CH.waveThin){const ht=h*1.12,wt=ht*CH.waveThin.width/CH.waveThin.height,xt=x-70;ctx.globalAlpha=al*.5;ctx.drawImage(CH.waveThin,xt-wt/2,oy-ht/2,wt,ht);}
  }
  ctx.restore();
}
function drawLeafShield(){
  if(!CH.shield)return;
  if(CH.shieldImg){drawShieldRing();return;}
  if(P.hp<=0)return;
  const n=P.shOn?6:Math.floor(6*P.shT/CH.shield);if(n<=0&&!P.shOn)return;
  const cx=P.x+6,cy=P.y-92,rx=84,ry=108,sp=T*(P.shOn?2.4:1.6),pul=.5+.5*Math.sin(T*5);
  ctx.save();
  if(P.shOn){ctx.globalCompositeOperation='lighter';glowAt(cx,cy,118,'rgba(255,170,70,.55)',.22+.16*pul);ctx.globalCompositeOperation='source-over';
    ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,TAU);ctx.lineWidth=2.5;ctx.strokeStyle=`rgba(255,215,130,${.35+.25*pul})`;ctx.stroke();}
  for(let i=0;i<n;i++){const a=sp+i/6*TAU,lx=cx+Math.cos(a)*rx,ly=cy+Math.sin(a)*ry,front=Math.sin(a)>0;
    ctx.globalAlpha=(P.shOn?1:.7)*(front?1:.75);
    mapleLeaf(lx,ly,P.shOn?17:13,a+Math.PI/2+Math.sin(T*3+i)*.3,MAPLE_COL[i%4],'rgba(80,20,10,.7)');}
  ctx.restore();
}
function drawMapleRain(u,e,al){
  const n=84;ctx.save();
  for(let i=0;i<n;i++){
    const sp=.5+(i%7)/7*.95,a=i*2.39996+u*(4.2+(i%3)*.9),r=70+e*1150*sp,x=P.x+Math.cos(a)*r,y=P.y-68+Math.sin(a)*r*.72;
    if(x<-60||x>W+60||y<-60||y>H+60)continue;
    ctx.globalAlpha=al*(.55+.45*((i%5)/4));
    mapleLeaf(x,y,13+(i%5)*5.5,a*2+i,MAPLE_COL[i%4],'rgba(90,25,10,.55)');
  }
  ctx.restore();
}
/* ===== Efek Tanuki: aura hangat, daun maple berputar, jejak daun saat lari/lompat ===== */
function leafBurst(x,y,n,spd,up){for(let i=0;i<n&&leafFx.length<90;i++){const a=rnd(0,TAU),v=rnd(.4,1)*spd;leafFx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.7-(up||0),r:rnd(0,TAU),vr:rnd(-6,6),s:rnd(7,15),life:rnd(.6,1.1),max:1.1,c:MAPLE_COL[i%4],sw:rnd(0,TAU)});}}
function updateLeafFx(dt){
  if(CH.id==='tanuki'&&state==='play'&&P.hp>0){
    if(Math.random()<dt*(P.ground?9:16))leafFx.push({x:P.x-40+rnd(-18,10),y:P.y-rnd(30,150)*PS,vx:-rnd(80,200),vy:rnd(-30,40),r:rnd(0,TAU),vr:rnd(-5,5),s:rnd(6,12),life:rnd(.5,.9),max:.9,c:MAPLE_COL[Math.floor(rnd(0,4))],sw:rnd(0,TAU)});
  }
  for(const l of leafFx){l.life-=dt;l.sw+=dt*6;l.x+=(l.vx+Math.sin(l.sw)*40)*dt;l.y+=l.vy*dt;l.vy+=120*dt;l.vx*=1-1.2*dt;l.r+=l.vr*dt;}
  leafFx=leafFx.filter(l=>l.life>0);
}
function drawTanukiAura(){
  if(CH.id!=='tanuki')return;
  const cx=P.x,cy=P.y-92*PS,pul=.5+.5*Math.sin(T*3.2),air=P.ground?0:1;
  ctx.save();ctx.globalCompositeOperation='lighter';
  glowAt(cx,cy,(150+16*pul+30*air)*PS,'rgba(255,120,40,.5)',.34+.12*pul);   /* aura oranye lebar */
  glowAt(cx,cy+10,(92+10*pul)*PS,'rgba(255,215,120,.6)',.3+.1*pul);        /* inti emas */
  if(air){glowAt(cx,P.y-40*PS,70*PS,'rgba(255,170,70,.6)',.28);}
  /* cincin api maple tipis berdenyut */
  ctx.globalAlpha=.16+.1*pul;ctx.strokeStyle='rgba(255,190,90,1)';ctx.lineWidth=2.2;
  ctx.beginPath();ctx.ellipse(cx,cy,(78+6*pul)*PS,(108+6*pul)*PS,0,0,TAU);ctx.stroke();
  ctx.restore();
  /* daun maple mengorbit pelan */
  ctx.save();
  for(let i=0;i<7;i++){const a=T*1.5+i*TAU/7,rx=(92+10*Math.sin(T*2+i))*PS,ry=(118)*PS,x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry*.8,front=Math.sin(a)>0;
    ctx.globalAlpha=front?.55:.3;mapleLeaf(x,y,(7+(i%3)*2.5)*PS,a*2+i,MAPLE_COL[i%4],'rgba(80,20,10,.5)');}
  ctx.restore();
  /* jejak daun */
  ctx.save();
  for(const l of leafFx){ctx.globalAlpha=Math.min(1,l.life/l.max*1.6)*.9;mapleLeaf(l.x,l.y,l.s,l.r,l.c,'rgba(80,20,10,.5)');}
  ctx.restore();
}
/* ===== Ulti Hoshi: lentera muncul di langit lalu menjatuhkan pilar cahaya satu per satu (~3 detik) ===== */
const BEAM_N=9,BEAM_DUR=.6,BEAM_R=100;
function startLanternBeams(){
  const x0=P.x+110,x1=W-50,order=[...Array(BEAM_N).keys()].sort(()=>Math.random()-.5);
  hBeams=[];
  for(let i=0;i<BEAM_N;i++){
    const x=x0+(x1-x0)*i/(BEAM_N-1)+rnd(-22,22);
    hBeams.push({x,ly:rnd(80,230),tl:.25+rnd(0,.5),ts:.95+order[i]*.2,fired:false,hitB:false});
  }
}
function updateLanternBeams(){
  if(!hBeams.length)return;
  if(P.ultT<=0){hBeams=[];return;}
  const el=(CH.ultDur||1.1)-P.ultT;
  for(const b of hBeams){
    if(el<b.ts||el>b.ts+BEAM_DUR)continue;
    if(!b.fired){b.fired=true;ring(b.x,GY+4,150,CH.ult.r2,.5,3,1);burst(b.x,GY-10,12,CH.fx,260,1);burst(b.x,GY-10,6,CH.fx2,200,1);}
    for(const e of enemies){if(!e.dead&&Math.abs(e.x-b.x)<BEAM_R+(e.rx||0))kill(e);}
    if(boss&&!boss.dead&&!b.hitB&&Math.abs(boss.x-b.x)<BEAM_R+120){b.hitB=true;hitBoss(3,true);}
  }
}
function drawLanternBeams(){
  const img=CH.beamImg;if(!img||!hBeams.length||P.ultT<=0)return;
  const el=(CH.ultDur||1.1)-P.ultT,end=CH.ultDur;
  ctx.save();
  for(const b of hBeams){
    const lanA=clamp((el-b.tl)/.3,0,1)*clamp((end-.2-el)/.3,0,1);if(lanA<=0)continue;
    const bob=Math.sin(T*3+b.x*.02)*4,ly=b.ly+bob,lw=54,lh=lw*300/160;
    /* cahaya hangat di sekitar lentera */
    ctx.globalCompositeOperation='lighter';glowAt(b.x,ly+lh*.45,70,'rgba(255,200,110,.7)',.55*lanA);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=lanA;ctx.drawImage(img,100,0,160,300,b.x-lw/2,ly,lw,lh);
    /* pilar cahaya: tumbuh cepat dari lentera ke tanah, bertahan, lalu memudar */
    const p=(el-b.ts)/BEAM_DUR;
    if(p>0&&p<1){
      const g=Math.min(1,p/.18),al=p<.65?1:1-(p-.65)/.35,top=ly+lh-2,full=GY+8-top,h=full*g,wBase=BEAM_R*2.2*(1+.06*Math.sin(T*30));
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=al*.95;ctx.drawImage(img,0,300,358,1145*g,b.x-wBase/2,top,wBase,h);
      ctx.globalAlpha=al*.45;ctx.drawImage(img,0,300,358,1145*g,b.x-wBase/2,top,wBase,h);
      glowAt(b.x,GY+2,110*g,'rgba(255,215,130,.8)',.6*al);
    }
  }
  ctx.restore();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
/* ===== Ulti Raika: kipas diputar dulu (5 pose), lalu dihembuskan ke depan: gelombang angin petir menyapu layar ===== */
const RK_T=[.14,.28,.42,.56,.66,.76,.86,.95,1.04,1.13],RK_F=[0,1,2,3,1,2,3,1,2,3],RK_TB=1.13,RK_BL=.85;
const RK_OX=330,RK_OY=154,RK_CX=215,RK_CY=150; /* titik kipas (hembusan) & pusat putaran, koordinat frame 458x420 */
function startRaikaUlt(){
  rkBlast={fired:false,boss:false};
  ring(P.x,P.y-190*PS,150,CH.ult.r2,.45,3);
}
function rkGeom(Dh){const sc=Dh/360,top=P.y-Dh+6-60*sc;return{sc,top,ox:P.x+(RK_OX-229)*sc,oy:top+RK_OY*sc,cx:P.x+(RK_CX-229)*sc,cy:top+RK_CY*sc};}
function updateRaikaUlt(dt){
  if(!CH.ultAnim||!rkBlast){return;}
  if(P.ultT<=0){rkBlast=null;return;}
  const el=CH.ultDur-P.ultT,g=rkGeom(250*PS*(CH.scale||1));
  if(el<RK_TB){ /* putaran: percikan listrik mengikuti lintasan kipas */
    const ang=8*el+14*el*el,R=120*g.sc;
    for(let i=0;i<2&&parts.length<700;i++){const a=ang+i*2.1;parts.push({x:g.cx+Math.cos(a)*R,y:g.cy+Math.sin(a)*R*.9,vx:rnd(-70,70),vy:rnd(-70,70),life:.35,max:.35,s:rnd(2,4.5),c:Math.random()<.5?CH.ult.r1:CH.ult.r2,add:1,g:0});}
    return;
  }
  if(!rkBlast.fired){
    rkBlast.fired=true;flash=.55;flashC=CH.ult.flash;Snd.slash();
    ring(g.ox,g.oy,520,CH.ult.r1,.55,5);ring(g.ox,g.oy,320,CH.ult.r2,.45,3);
    for(let i=0;i<70&&parts.length<700;i++){const a=rnd(-.7,.7),v=rnd(300,1500);parts.push({x:g.ox,y:g.oy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:rnd(.4,.9),max:.9,s:rnd(2.5,6),c:pick(CH.ult.parts),add:1,g:0});}
  }
  const p=clamp((el-RK_TB)/RK_BL,0,1);if(p<=0)return;
  const Lmax=W-g.ox+120,e=1-Math.pow(1-Math.min(1,p/.55),2),front=g.ox+Lmax*e;
  for(const en of enemies){if(!en.dead&&en.x>P.x-20&&en.x<front)kill(en);}
  if(boss&&!boss.dead&&!rkBlast.boss&&p>.4&&boss.x<W+200){rkBlast.boss=true;hitBoss(6,true);}
  if(p<.7&&parts.length<700){const a=rnd(-.5,.5),x=g.ox+Lmax*e*rnd(.2,1);parts.push({x,y:g.oy+rnd(-1,1)*Lmax*e*.2,vx:rnd(200,700),vy:rnd(-60,60),life:.3,max:.3,s:rnd(2,4),c:pick(CH.ult.parts),add:1,g:0});}
}
/* ---- efek tambahan ulti Raika: pusaran petir (assets/raika-vortex.webp), partikel terkumpul, kilat bergerigi ---- */
function rkRand(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function rkVortex(x,y,size,rot,al){
  const img=CH.vortex;if(!img||al<=0.01||size<2)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=Math.min(1,al)*.85;ctx.drawImage(img,-size/2,-size/2,size,size); /* lapisan normal: bentuk pusaran tetap terlihat di atas cahaya terang */
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=Math.min(1,al)*.55;ctx.drawImage(img,-size/2,-size/2,size,size);ctx.restore();}
function rkBolt(x1,y1,x2,y2,seed,w){
  const n=9,pts=[[x1,y1]],len=Math.hypot(x2-x1,y2-y1),nx=-(y2-y1)/len,ny=(x2-x1)/len;
  for(let i=1;i<n;i++){const u=i/n,j=(rkRand(seed*13.7+i)-.5)*len*.16;pts.push([x1+(x2-x1)*u+nx*j,y1+(y2-y1)*u+ny*j]);}
  pts.push([x2,y2]);
  ctx.lineJoin='round';ctx.lineCap='round';
  for(const [lw,col,a] of [[w*3.2,'rgba(110,170,255,1)',.45],[w,'rgba(255,245,170,1)',.95]]){
    ctx.globalAlpha=a;ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}}
/* fase mengumpulkan tenaga: pusaran di poros putaran, partikel tersedot ke tengah, cincin menyempit, orb membesar di ujung kipas */
function rkChargeBack(el,g){
  const sc=g.sc,k=Math.min(1,el/RK_TB),ang=8*el+14*el*el;
  const dim=.3*Math.min(1,el/.25)*(el>RK_TB?Math.max(0,1-(el-RK_TB)/.3):1);
  if(dim>0){ctx.save();ctx.fillStyle='rgba(6,12,46,'+dim+')';ctx.fillRect(-80,-80,W+160,H+160);ctx.restore();}
  rkVortex(g.cx,g.cy,(90+380*k*k)*sc,ang*.7,.55+.45*k);}
function rkChargeFront(el,g){
  const sc=g.sc,k=Math.min(1,el/RK_TB);
  ctx.save();ctx.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){ /* partikel energi melingkar masuk ke pusat */
    const ph=i/26,u=(el*1.5+ph*7.13)%1,a=ph*TAU*3.7+u*2.4,r=(1-u)*300*sc+8;
    glowAt(g.cx+Math.cos(a)*r,g.cy+Math.sin(a)*r*.9,(5+7*u)*sc*1.4,i%3?'rgba(255,235,120,1)':'rgba(120,180,255,1)',(.25+.7*u)*Math.min(1,el/.2));}
  ctx.lineWidth=3;
  for(let j=0;j<2;j++){const u=(el*1.2+j*.5)%1,r=(1-u)*320*sc+30*sc;ctx.globalAlpha=.65*u*Math.min(1,el/.2);ctx.strokeStyle='rgba(255,235,120,1)';ctx.lineWidth=2+4*u;ctx.beginPath();ctx.ellipse(g.cx,g.cy,r,r*.9,0,0,TAU);ctx.stroke();}
  rkVortex(g.cx,g.cy,(90+380*k*k)*sc*.8,-(8*el+14*el*el)*.5,.3*k); /* lapisan kedua di depan badan, berputar berlawanan */
  const q=Math.max(0,Math.min(1,(el-.45)/(RK_TB-.45))); /* orb tenaga di ujung kipas, makin terang menjelang dihembuskan */
  if(q>0){glowAt(g.ox,g.oy,(40+120*q)*sc,'rgba(255,240,150,1)',.35+.55*q);rkVortex(g.ox,g.oy,(40+150*q)*sc,el*16,.5+.5*q);}
  ctx.restore();}
/* fase dihembuskan: pusaran di mulut, kepala & ekor hembusan, kilat bergerigi sepanjang hembusan */
function rkBlastFront(el,g,p,L,Hh,al){
  const sc=g.sc,sd=Math.floor(T*18),fx=g.ox+L;
  ctx.save();ctx.globalCompositeOperation='lighter';
  const m=Math.max(0,1-p/.45);rkVortex(g.ox,g.oy,(240+520*Math.min(1,p/.3))*sc,el*13,m*.95);
  for(const f of [.3,.55,.8]){rkVortex(g.ox+L*f,g.oy,Math.min(Hh*.5,(110+240*f)*sc*1.3),(f<.5?-1:1)*el*11+f*6,al*.55);}
  rkVortex(g.ox+L*.93,g.oy,Math.min(Hh*.9,560*sc*1.5),-el*9,Math.min(1,al*1.1));
  glowAt(fx,g.oy,Math.min(Hh*.5,300*sc),'rgba(190,225,255,1)',.5*al);
  for(let b=0;b<6;b++){const s=sd*7+b*31,ex=g.ox+L*(.55+.45*rkRand(s)),ey=g.oy+(rkRand(s+3)-.5)*Hh*.7,sy=g.oy+(rkRand(s+5)-.5)*Hh*.15;
    ctx.globalAlpha=al;rkBolt(g.ox+L*.02,sy,ex,ey,s,2.4*sc+1);}
  ctx.restore();}
function drawRaikaUlt(Dh){
  const U=CH.ultAnim;if(!U||!U.sheet||!rkBlast)return false;
  const el=CH.ultDur-P.ultT,g=rkGeom(Dh),sc=g.sc;
  let f=4;for(let i=0;i<RK_T.length;i++){if(el<RK_T[i]){f=RK_F[i];break;}}
  if(el<RK_TB+.3)rkChargeBack(el,g);
  /* cahaya listrik di belakang badan saat berputar */
  if(el<RK_TB+.1){ctx.save();ctx.globalCompositeOperation='lighter';glowAt(g.cx,g.cy+20*sc,(150+60*Math.min(1,el/RK_TB))*sc,'rgba(110,170,255,.7)',.25+.25*Math.min(1,el/RK_TB));ctx.restore();}
  ctx.drawImage(U.sheet,f*458,0,458,420,P.x-229*sc,g.top,458*sc,420*sc);
  if(el<RK_TB)rkChargeFront(el,g);
  /* busur petir yang mengelilingi lintasan kipas */
  if(el<RK_TB+.08){
    const k=Math.min(1,el/.3)*(el>RK_TB?Math.max(0,1-(el-RK_TB)/.08):1),ang=8*el+14*el*el,R=120*sc;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=0;i<3;i++){const a0=ang+i*TAU/3;
      ctx.globalAlpha=.55*k;ctx.strokeStyle='rgba(110,170,255,1)';ctx.lineWidth=9*sc+3;ctx.beginPath();ctx.ellipse(g.cx,g.cy,R,R*.9,0,a0,a0+1.15);ctx.stroke();
      ctx.globalAlpha=.95*k;ctx.strokeStyle='rgba(255,235,120,1)';ctx.lineWidth=3.5*sc+1;ctx.beginPath();ctx.ellipse(g.cx,g.cy,R,R*.9,0,a0+.15,a0+1.0);ctx.stroke();}
    ctx.restore();
  }
  /* hembusan: kerucut angin petir melebar dari kipas ke kanan layar */
  const p=(el-RK_TB)/RK_BL;
  if(p>0&&p<1&&U.blast){
    const Lmax=W-g.ox+120,e=1-Math.pow(1-Math.min(1,p/.55),2),L=Lmax*e,Hh=L*822/1613*1.05,al=(p<.12?p/.12:1)*(p>.6?Math.max(0,1-(p-.6)/.4):1);
    ctx.save();ctx.translate(g.ox,g.oy);
    ctx.globalCompositeOperation='lighter';glowAt(0,0,120+80*e,'rgba(150,200,255,.9)',.7*al);
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=al*.95;ctx.drawImage(U.blast,0,-Hh*.533,L,Hh);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al*.6;ctx.drawImage(U.blast,0,-Hh*.533,L,Hh);
    ctx.restore();
    rkBlastFront(el,g,p,L,Hh,al);
  }
  return true;
}
/* ================= EFEK PAYUNG DAN TERATAI KAGURA ================= */
function lotusSpark(x,y,r){
  ctx.beginPath();
  ctx.moveTo(x,y-r);
  ctx.quadraticCurveTo(x+r*.11,y-r*.13,x+r*.62,y);
  ctx.quadraticCurveTo(x+r*.11,y+r*.13,x,y+r);
  ctx.quadraticCurveTo(x-r*.11,y+r*.13,x-r*.62,y);
  ctx.quadraticCurveTo(x-r*.11,y-r*.13,x,y-r);
  ctx.fill();
}

function drawGlideWake(x,y,age,opacity){
  const length=102+110*easeAttack(age/.27);
  ctx.save();
  ctx.translate(x,y);
  ctx.globalCompositeOperation='lighter';
  glowAt(-9,3,87,'rgba(180,120,252,.44)',.68*opacity);
  ctx.lineCap='round';
  for(let i=0;i<3;i++){
    const drift=Math.sin(age*9.7-i*.91)*7;
    const level=11*i;
    const ribbon=ctx.createLinearGradient(-length,0,43,0);
    ribbon.addColorStop(0,'rgba(155,139,255,0)');
    ribbon.addColorStop(.43,i===1?'rgba(131,241,223,.46)':'rgba(184,143,255,.54)');
    ribbon.addColorStop(.84,i===1?'#c6fff0':'#f6ceff');
    ribbon.addColorStop(1,'rgba(255,243,255,.10)');
    ctx.strokeStyle=ribbon;
    ctx.globalAlpha=opacity*(.73-i*.13);
    ctx.lineWidth=7.2-i*1.8;
    ctx.beginPath();
    ctx.moveTo(39,level-6);
    ctx.bezierCurveTo(8,level-19,-45,level+drift,-length,level+39-drift);
    ctx.stroke();
    ctx.lineWidth=1.55;
    ctx.beginPath();
    ctx.moveTo(32,level-10);
    ctx.bezierCurveTo(-7,level-25,-57,level+drift-10,-length,level+32-drift);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGlideCanopy(x,y,age,opacity){
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(-.11);
  ctx.lineCap='round';
  ctx.globalAlpha=.82*opacity;
  ctx.strokeStyle='#591b83';
  ctx.lineWidth=5.8;
  ctx.beginPath();ctx.ellipse(0,0,65,22,0,-2.77,-.47);ctx.stroke();
  const edge=ctx.createLinearGradient(-65,0,64,0);
  edge.addColorStop(0,'rgba(231,184,255,0)');
  edge.addColorStop(.32,'#dbc2ff');
  edge.addColorStop(.66,'#fff1fb');
  edge.addColorStop(1,'#b3ffec');
  ctx.strokeStyle=edge;
  ctx.lineWidth=2.7;
  ctx.beginPath();ctx.ellipse(0,0,65,22,0,-2.77,-.47);ctx.stroke();
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){
    const a=-2.71+i*.56+.06*Math.sin(age*10+i);
    const twinkle=.56+.44*Math.sin(age*14+i*2.35);
    ctx.globalAlpha=opacity*twinkle;
    ctx.fillStyle=i%2?'#d7ffed':'#ffdefa';
    lotusSpark(Math.cos(a)*65,Math.sin(a)*22,4+4*twinkle);
  }
  ctx.restore();
}

function drawLotusSlash(){
  const u=1-P.atk/.3,alpha=(1-u)*Math.min(1,u/.075);
  const radius=74+u*67,from=-1.4+u*.68,to=.48+u*.93;
  ctx.save();
  ctx.translate(P.x+38,P.y-79);
  ctx.scale(1,.85);
  ctx.globalCompositeOperation='lighter';
  const shine=ctx.createLinearGradient(18,-radius,88,radius*.75);
  shine.addColorStop(0,'rgba(196,121,255,0)');
  shine.addColorStop(.43,'#ffd3f4');
  shine.addColorStop(.7,'#fff0fc');
  shine.addColorStop(1,'rgba(238,105,179,0)');
  ctx.globalAlpha=alpha;
  ctx.fillStyle=shine;
  ctx.beginPath();ctx.arc(0,0,radius,from,to);
  ctx.quadraticCurveTo(radius*.35,radius*.55,Math.cos(from)*radius,Math.sin(from)*radius);
  ctx.fill();
  ctx.lineWidth=2;
  ctx.strokeStyle='#fff0ff';
  ctx.beginPath();ctx.arc(0,0,radius+5,from+.28,to-.13);ctx.stroke();
  for(let i=0;i<6;i++){
    const a=from+(to-from)*(i+.34)/6,spread=radius+10+(i%3)*7;
    ctx.beginPath();ctx.ellipse(Math.cos(a)*spread,Math.sin(a)*spread,6-i*.4,2.9,a-.7,0,TAU);
    ctx.fillStyle=i%2?'#ffd6f6':'#f4abff';ctx.fill();
  }
  ctx.restore();
}

const KAGURA_RELEASE=.107;
function kaguraCastPose(progress){
  const wind=easeAttack(progress/.086)*(1-easeAttack((progress-.086)/.10));
  const thrust=easeAttack((progress-.080)/.14)*(1-easeAttack((progress-.34)/.65));
  const x=24*thrust-10*wind,y=5*wind-5*thrust;
  const angle=-.16*wind+.051*thrust;
  const c=Math.cos(angle),s=Math.sin(angle);
  // Titik jangkar ada di sisi depan payung pada frame serang.
  return {x,y,angle,tipX:P.x+x+112*c+99*s,tipY:P.y+y+112*s-99*c};
}

/* Badai Teratai: musuh gugur tepat saat ujung pusaran melewatinya; boss kena 3 denyut x2 (total tetap 6).
   Meter ultimate tidak terisi selama badai agar tidak bisa disambung terus. */
function kaguraStormSweep(){
  const pr=clamp(1-P.ultT/(CH.ultDur||1.1),0,1);
  if(pr<=KAGURA_RELEASE)return;
  const release=pr-KAGURA_RELEASE,pose=kaguraCastPose(pr);
  const spread=easeAttack(release/.38),drift=easeAttack((release-.20)/.70);
  const front=pose.tipX+5+143*drift+(134+701*spread)*.92;
  const keep=P.ult;
  for(const e of enemies){if(!e.dead&&e.x>P.x-60&&e.x<=front)kill(e);}
  const pulses=[.16,.38,.60];
  while(boss&&!boss.dead&&P.stormHit<pulses.length&&pr>=pulses[P.stormHit]){P.stormHit++;hitBoss(2,true);}
  P.ult=keep;
}

function drawKaguraVortex(progress,pose){
  if(progress<=KAGURA_RELEASE)return;
  const release=progress-KAGURA_RELEASE;
  const spread=easeAttack(release/.38),drift=easeAttack((release-.20)/.70);
  const opacity=easeAttack(release/.14)*(1-easeAttack((release-.48)/.415));
  const width=134+701*spread,height=(64+265*spread)*clamp((pose.tipY+55)/350,.48,1);
  ctx.save();
  ctx.translate(pose.tipX+5+143*drift,pose.tipY-28*drift);
  ctx.rotate(.05-.11*spread);
  if(A.kaguraVortex){
    ctx.globalAlpha=.96*opacity;
    ctx.drawImage(A.kaguraVortex,-width*.065,-height*.755,width,height);
  }
  ctx.globalCompositeOperation='lighter';
  const shine=ctx.createLinearGradient(0,0,width,0);
  shine.addColorStop(0,'#e2fff0');
  shine.addColorStop(.27,'#ffd6fa');
  shine.addColorStop(1,'rgba(214,176,255,0)');
  ctx.strokeStyle=shine;ctx.lineCap='round';
  for(let i=0;i<2;i++){
    ctx.globalAlpha=opacity*(i===0?.53:.34);
    ctx.lineWidth=i===0?3.1:1.8;
    ctx.beginPath();ctx.moveTo(0,i*9-3);
    ctx.bezierCurveTo(width*.15,height*(.06+i*.1),width*.38,-height*.01,width*.69,-height*(.19+i*.12));
    ctx.stroke();
  }
  for(let i=0;i<8;i++){
    const p=(i+1)/9;
    const a=release*11+p*8;
    ctx.globalAlpha=opacity*(.38+.22*Math.sin(a));
    ctx.fillStyle=i%3===0?'#fff2c0':'#e9d3ff';
    lotusSpark(p*width,Math.sin(a)*height*.15-p*height*.39,2+4*p);
  }
  ctx.restore();
}

function drawKaguraCastLight(progress,pose){
  const charge=easeAttack(progress/KAGURA_RELEASE);
  const after=Math.max(0,progress-KAGURA_RELEASE);
  const opacity=charge*(1-easeAttack(after/.29));
  if(opacity<=0)return;
  const size=5+13*charge;
  ctx.save();
  ctx.translate(pose.tipX,pose.tipY);
  ctx.globalCompositeOperation='lighter';
  glowAt(0,0,size+25,'rgba(242,167,255,.62)',.78*opacity);
  ctx.globalAlpha=opacity;
  for(let i=0;i<5;i++){
    ctx.save();ctx.rotate((i-2)*.68);
    ctx.fillStyle=i%2?'#ffd9fc':'#d0fff3';
    ctx.beginPath();ctx.moveTo(0,1);
    ctx.quadraticCurveTo(-size*.42,-size*.49,0,-size*1.08);
    ctx.quadraticCurveTo(size*.42,-size*.49,0,1);
    ctx.fill();ctx.restore();
  }
  ctx.fillStyle='#fff3bc';
  lotusSpark(0,0,size*.66);
  ctx.restore();
}

function drawPlayer(){
  const img=A.spr,Dh=250*PS*(CH.scale||1);let f;
  if(P.ultT>0||P.atk>0||P.throwT>0){f=5;if(CH.id==='tanuki'&&SP.n>=9&&P.throwT<=0){const ta=P.ultT>0?1.1-P.ultT:.3-P.atk,k=P.ultT>0?2:1;f=ta<.07*k?6:ta<.2*k?7:8;}}else if(P.hurt>0)f=3;else if(!P.ground)f=3;else if(P.land>0)f=4;else f=[0,1,2,1][Math.floor(P.anim)%4];
  if(P.hurt>0&&P.hp>0)f=4;
  const bob=P.ground&&P.land<=0&&P.ultT<=0&&P.atk<=0?Math.sin(P.anim*Math.PI*.5)*4:0;
  // Bayangan melebar dan memudar saat Kagura menjauh dari permukaan.
  const height=clamp((GY-P.y)/250,0,1);
  ctx.save();
  ctx.translate(P.x,GY+3);
  ctx.scale(1,.16+.08*height);
  const radius=42+18*height;
  const shadow=ctx.createRadialGradient(0,0,0,0,0,radius);
  shadow.addColorStop(0,`rgba(8,8,17,${.6-.43*height})`);
  shadow.addColorStop(.46,`rgba(8,8,17,${.35-.26*height})`);
  shadow.addColorStop(1,'rgba(8,8,17,0)');
  ctx.fillStyle=shadow;
  ctx.fillRect(-radius,-radius,radius*2,radius*2);
  ctx.restore();

  // Cahaya sekitar mengikuti latar yang terlihat, termasuk saat transisi.
  ctx.globalCompositeOperation='lighter';
  for(const n of new Set([bgFrom,bgTo])){
    const weight=bw(n),color=SCENE_LIGHT[n];
    if(weight>0&&color)glowAt(P.x,P.y-64*PS,94*PS,`rgba(${color},.13)`,weight);
  }
  ctx.globalCompositeOperation='source-over';
  /* Kantung gelap lembut di belakang karakter: siluet terang tidak larut di latar ungu/terang. */
  {const r=150*PS+40,cy=P.y-80*PS,g=ctx.createRadialGradient(P.x,cy,0,P.x,cy,r);
    g.addColorStop(0,'rgba(12,4,32,.50)');g.addColorStop(.55,'rgba(12,4,32,.26)');g.addColorStop(1,'rgba(12,4,32,0)');
    ctx.save();ctx.translate(P.x,cy);ctx.scale(.85,1.2);ctx.translate(-P.x,-cy);ctx.fillStyle=g;ctx.fillRect(P.x-r,cy-r,r*2,r*2);ctx.restore();}
  drawTanukiAura();
  const gliding=CH.glide&&P.glideT>0;
  const storm=CH.glide&&P.ultT>0;
  const glideAge=gliding?GLIDE_TIME-P.glideT:0;
  const glideOpacity=gliding?Math.min(glideAge/.085,P.glideT/.18,1):0;
  const canopyX=P.x+(P.atk>0?57:22),canopyY=P.y-(P.atk>0?113:135);
  const stormProgress=storm?clamp(1-P.ultT/(CH.ultDur||1.1),0,1):0;
  const castPose=storm?kaguraCastPose(stormProgress):null;
  if(gliding)drawGlideWake(canopyX,canopyY,glideAge,glideOpacity);
  if(castPose)drawKaguraVortex(stormProgress,castPose);
  const blink=P.inv>0&&Math.floor(T*16)%2===0;
  if(blink&&P.ultT<=0){ctx.globalAlpha=.35;}
  const freeStep=P.ground&&P.hurt<=0&&P.atk<=0&&P.ultT<=0&&P.throwT<=0;
  const running=freeStep&&P.land<=0;
  const hoshiLanding=freeStep&&P.land>0&&CH.id==='hoshi';
  const clock=drawPlayer.runClock||(drawPlayer.runClock={anim:P.anim,time,step:0}); // fase visual khusus langkah
  const restarted=time<clock.time||P.anim<clock.anim,delta=restarted?0:Math.max(0,P.anim-clock.anim); // restart tanpa lompatan fase
  if(restarted)clock.step=0;clock.anim=P.anim;clock.time=time; // konsumsi waktu juga saat aksi lain agar tidak mengejar ketertinggalan
  if(CH.ultAnim&&P.ultT>0&&drawRaikaUlt(Dh)){ /* animasi ulti Raika menggantikan pose biasa */ }
  else if(A.run&&(running||hoshiLanding)){
    ctx.save(); /* Kagura: badan naik-turun tiap langkah + payung/rambut mengayun (kaki tetap berpijak). Karakter lain tidak diubah. */
    if(CH.id==='kagura'){const ph=clock.step/8*TAU; // satu siklus lari = 8 langkah frame, dua pijakan
      ctx.translate(P.x,P.y);ctx.translate(0,-Math.abs(Math.sin(ph))*5*PS*1.35);
      ctx.transform(1,0,-.05*Math.sin(ph-.6),1,0,0);ctx.rotate(.018*Math.sin(ph*2));ctx.translate(-P.x,-P.y);}
    const cadence=7.4+.6*clamp((spd-340)/360,0,1),animRate=state==='title'?8:Math.max(1,spd)/52; // ritme sedang: satu siklus 1–1.08 detik
    const beats=drawPlayer.runBeats||(drawPlayer.runBeats=[1.18,.82,.90,1.10,1.18,.82,1.05,.95]); // lebih lama menapak, lebih singkat saat kaki terangkat; jumlah tetap 8
    if(hoshiLanding){
      const remaining=P.land/LAND_TIME,impact=remaining*remaining;
      // Pakai langkah kedua (frame 1) yang lututnya menekuk dan telapaknya menapak di y=352.
      clock.step=beats[0]+beats[1]*.55*(1-remaining);
      const soleY=P.y+6-Dh*(360-352)/360;
      ctx.translate(P.x,soleY);
      ctx.transform(1,0,-.085*impact,1-.08*impact,0,0);
      ctx.translate(-P.x,-soleY);
    }else if(state==='play'||state==='title')clock.step=(clock.step+delta/animRate*cadence)%8; // pause membekukan fase langkah
    let part=clock.step,runFrame=0;while(runFrame<7&&part+1e-9>=beats[runFrame])part=Math.max(0,part-beats[runFrame++]); // urutan asli, batas fase tahan galat pembulatan
    const dw=458*Dh/360,fraction=part/beats[runFrame]; // PS, posisi, dan skala sprite utuh tetap
    const u=clamp((fraction-.62)/.38,0,1),mix=u*u*(3-2*u); // transisi singkat lebih mengalir tanpa menahan pose kaki terangkat
    if(CH.stf){ /* Hoshi: tongkat terpisah; urutan cahaya -> tongkat -> badan */
      const S=CH.stf,k=Dh/360,dx0=P.x-dw/2,dy0=P.y-Dh+6,fi2=(runFrame+1)%8;
      const lay=(sheet,key)=>{
        if(mix===0){drawSpriteTail(sheet,runFrame*458,dx0,dy0,dw,Dh,runFrame);return;}
        const c=drawPlayer[key]||(drawPlayer[key]=(()=>{const cc=document.createElement('canvas');cc.width=458;cc.height=360;return cc;})()),g=c.getContext('2d');
        g.clearRect(0,0,458,360);g.globalCompositeOperation='source-over';g.globalAlpha=1-mix;g.drawImage(sheet,runFrame*458,0,458,360,0,0,458,360);
        g.globalCompositeOperation='lighter';g.globalAlpha=mix;g.drawImage(sheet,fi2*458,0,458,360,0,0,458,360);g.globalAlpha=1;g.globalCompositeOperation='source-over';
        drawSpriteTail(c,0,dx0,dy0,dw,Dh,mix>.5?fi2:runFrame);};
      lay(S.runG,'blendG');
      ctx.save();ctx.translate(dx0,dy0);ctx.scale(k,k);drawStaffLayer(lerpPose(HST.poses['run'+runFrame],HST.poses['run'+fi2],mix),null);ctx.restore();
      lay(S.runC,'blendC');
    }
    else if(mix===0){if(CH.tail)drawSpriteTail(A.run,runFrame*458,P.x-dw/2,P.y-Dh+6,dw,Dh,runFrame);else ctx.drawImage(A.run,runFrame*458,0,458,360,P.x-dw/2,P.y-Dh+6,dw,Dh);} // pose utama tetap persis sprite
    else{ // pencampuran hanya saat beralih pose
      if(!drawPlayer.runBlend){ // canvas kecil dipakai ulang khusus untuk transisi lari
        const c=document.createElement('canvas');c.width=458;c.height=360;drawPlayer.runBlend=c;
      }
      const c=drawPlayer.runBlend,g=c.getContext('2d');g.clearRect(0,0,458,360); // hindari jejak frame sebelumnya
      g.globalCompositeOperation='source-over';g.globalAlpha=1-mix;g.drawImage(A.run,runFrame*458,0,458,360,0,0,458,360);
      g.globalCompositeOperation='lighter';g.globalAlpha=mix;g.drawImage(A.run,((runFrame+1)%8)*458,0,458,360,0,0,458,360); // campuran premultiplied menjaga kepekatan badan
      g.globalAlpha=1;g.globalCompositeOperation='source-over'; // keadaan canvas transisi dipulihkan
      if(CH.tail)drawSpriteTail(c,0,P.x-dw/2,P.y-Dh+6,dw,Dh,mix>.5?(runFrame+1)%8:runFrame);else ctx.drawImage(c,P.x-dw/2,P.y-Dh+6,dw,Dh); // PS, jangkar gambar, dan blink asli tetap
    }
    ctx.restore();
  }
  else if(CH.stf&&A.spr){ /* Hoshi: pose aksi berlapis; frame 5 + P.atk = ayunan tongkat sungguhan */
    const S=CH.stf,sc=Dh/360,dw=458*sc,off=(f===5?40*PS*(CH.scale||1):0),sw=(f===5&&P.atk>0&&P.ultT<=0&&CH.swing)?swingState():null;
    ctx.save();ctx.translate(P.x-dw/2+off+(sw?sw.lunge:0),P.y-Dh+6+bob);ctx.scale(sc,sc);
    ctx.drawImage(S.sprG,f*458,0,458,360,0,0,458,360);
    drawStaffLayer(HST.poses['act'+f],sw);
    ctx.drawImage(S.sprC,f*458,0,458,360,0,0,458,360);
    ctx.restore();
  }
  else if(img&&running){ // cadangan lari sebelumnya bila aset baru gagal/tidak valid
    /* Cache lokal animasi; frame 3–5 dan berkas sprite tidak disentuh. */
    if(!drawPlayer.runRig){
      const masks=[
        [[277,215],[300,215],[365,250],[365,360],[110,360],[110,290],[146,290],[152,272],[188,258],[222,237],[253,218]], // seluruh kaki lama, termasuk sepatu yang tertutup rok
        [[133,294],[145,294],[150,306],[159,313],[164,319],[156,342],[148,358],[129,359],[122,343],[120,320],[125,305]] // sepatu asli
      ];
      const path=(g,points)=>{g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();}; // mask sumber
      const cut=points=>{const c=document.createElement('canvas');c.width=SP.cw;c.height=SP.ch;const g=c.getContext('2d');if(points){path(g,points);g.clip();}g.drawImage(img,0,0,SP.cw,SP.ch,0,0,SP.cw,SP.ch);return c;}; // sekali saja
      const body=cut();const g=body.getContext('2d');g.globalCompositeOperation='destination-out';
      path(g,masks[0]);g.fill(); // hilangkan kaki lama agar tidak berbayang ganda
      drawPlayer.runRig={body,shoe:cut(masks[1])};
    }
    const sc=Dh/SP.ch,dw=SP.cw*sc,rig=drawPlayer.runRig;
    /* P.anim * 52 = jarak dunia; selama menapak telapak bergerak mundur tepat secepat jalan. */
    const contact=.54,stride=150*sc/contact,cycle=P.anim*52/stride,phase=cycle%1; // jalan: selalu ada kaki menapak
    const rise=-Math.cos(phase*TAU*2)*.65; // badan lebih tenang saat membawa payung
    ctx.save();ctx.translate(P.x-dw/2,P.y-Dh+6);ctx.scale(sc,sc); // posisi dasar dan PS tetap
    const piece=(part,a,b,c,d)=>{ // rotasi + panjang tulang, tekstur asli mengikuti sendi
      const angle=Math.atan2(d[1]-c[1],d[0]-c[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);
      ctx.save();ctx.translate(c[0],c[1]);ctx.rotate(angle);const k=Math.hypot(d[0]-c[0],d[1]-c[1])/Math.hypot(b[0]-a[0],b[1]-a[1]);ctx.scale(k,k);ctx.translate(-a[0],-a[1]);ctx.drawImage(part,0,0);ctx.restore();
    };
    const leg=(offset,front)=>{ // kaki berselisih setengah siklus; lutut selalu menekuk ke depan
      const t=(phase+offset)%1,stance=t<contact,u=stance?t/contact:(t-contact)/(1-contact); // dukungan dua kaki saat berganti pijakan
      const lift=stance?0:Math.sin(Math.PI*u)**2; // sentuh/lepas tanah tanpa lompatan posisi
      const foot=[stance?325-150*u:175+150*u*u*(3-2*u)-(150*(1-contact)/contact)*u*(1-u)*(1-2*u),310-18*lift]; // ayunan rendah seperti langkah biasa
      const roll=stance?.10*Math.cos(Math.PI*u):-.10*Math.cos(Math.PI*u)+.08*lift,cs=Math.cos(roll),sn=Math.sin(roll); // tumit menuju ujung sepatu
      const sole=[foot[0]-5,foot[1]+49],ankle=[sole[0]+5*cs+49*sn,sole[1]+5*sn-49*cs]; // pivot telapak tetap menapak
      const hip=[front?284:263,216+rise],dx=ankle[0]-hip[0],dy=ankle[1]-hip[1],d=Math.hypot(dx,dy); // panggul mengikuti badan
      const bend=stance?4+7*Math.sin(Math.PI*u)**2:9+15*lift; // lutut rileks saat menapak, menekuk ringan saat mengayun
      const target=[hip[0]+dx*.5+dy*bend/d,hip[1]+dy*.5-dx*bend/d],calf=Math.hypot(target[0]-ankle[0],target[1]-ankle[1]); // arah lutut yang alami
      const knee=[ankle[0]+(target[0]-ankle[0])*52/calf,ankle[1]+(target[1]-ankle[1])*52/calf]; // panjang betis tetap; paha masuk di balik pakaian
      const normal=(a,b)=>{const n=Math.hypot(b[0]-a[0],b[1]-a[1]);return [-(b[1]-a[1])/n,(b[0]-a[0])/n];}; // arah kontur kulit
      const top=normal(hip,knee),bottom=normal(knee,ankle),mid=normal(hip,ankle),r=front?13:11,q=5,k=front?9:8; // paha, lutut, pergelangan
      const tx=dx/d*11,ty=dy/d*11; // tangen bersama membuat sambungan lutut mulus
      ctx.beginPath();ctx.moveTo(hip[0]+top[0]*r,hip[1]+top[1]*r);
      ctx.bezierCurveTo(hip[0]+dx*.18+top[0]*r,hip[1]+dy*.18+top[1]*r,knee[0]-tx+mid[0]*k,knee[1]-ty+mid[1]*k,knee[0]+mid[0]*k,knee[1]+mid[1]*k); // kontur paha
      ctx.bezierCurveTo(knee[0]+tx+mid[0]*k,knee[1]+ty+mid[1]*k,ankle[0]-dx*.1+bottom[0]*q,ankle[1]-dy*.1+bottom[1]*q,ankle[0]+bottom[0]*q,ankle[1]+bottom[1]*q); // kontur betis
      ctx.lineTo(ankle[0]-bottom[0]*q,ankle[1]-bottom[1]*q);
      ctx.bezierCurveTo(ankle[0]-dx*.1-bottom[0]*q,ankle[1]-dy*.1-bottom[1]*q,knee[0]+tx-mid[0]*k,knee[1]+ty-mid[1]*k,knee[0]-mid[0]*k,knee[1]-mid[1]*k);
      ctx.bezierCurveTo(knee[0]-tx-mid[0]*k,knee[1]-ty-mid[1]*k,hip[0]+dx*.18-top[0]*r,hip[1]+dy*.18-top[1]*r,hip[0]-top[0]*r,hip[1]-top[1]*r);ctx.closePath(); // sisi dalam kaki menyatu
      const shade=ctx.createLinearGradient(hip[0]-r,hip[1],ankle[0]+r,ankle[1]);shade.addColorStop(0,front?'#e4abc7':'#bb88a7');shade.addColorStop(.55,front?'#ffe4e9':'#e5bdd2');shade.addColorStop(1,'#d5a1bc');ctx.fillStyle=shade;ctx.fill();ctx.lineWidth=.65;ctx.strokeStyle=front?'#b7819b':'#986b89';ctx.stroke(); // gradasi lembut mengikuti sprite
      piece(rig.shoe,[142,359],[142,319],sole,[sole[0]+40*sn,sole[1]-40*cs]); // sepatu asli menutup ujung betis
    };
    leg(.5,false);leg(0,true); // urutan kedalaman kaki tetap
    ctx.drawImage(rig.body,0,rise);ctx.restore(); // badan menutup sambungan panggul
  }
  else if(img){
    const sc=Dh/SP.ch,dw=SP.cw*sc;
    ctx.save();
    if(gliding||storm){
      ctx.shadowColor=gliding?`rgba(174,194,255,${.68*glideOpacity})`:'rgba(255,159,226,.67)';
      ctx.shadowBlur=gliding?12:18*Math.sin(Math.PI*stormProgress);
    }
    ctx.translate(P.x,P.y);
    if(castPose){
      ctx.translate(castPose.x,castPose.y);
      ctx.rotate(castPose.angle);
    }
    ctx.drawImage(img,f*SP.cw,0,SP.cw,SP.ch,-dw/2+(f===5?40*PS*(CH.scale||1):0),-Dh+6+bob,dw,Dh);
    ctx.restore();
  }
  else{ctx.fillStyle='#ff9ad0';ctx.beginPath();ctx.ellipse(P.x,P.y-70,30,60,0,0,TAU);ctx.fill();ctx.fillStyle='#c060ff';ctx.beginPath();ctx.arc(P.x+10,P.y-150,50,Math.PI,0);ctx.fill();}
  ctx.globalAlpha=1;
  if(gliding)drawGlideCanopy(canopyX,canopyY,glideAge,glideOpacity);
  if(castPose)drawKaguraCastLight(stormProgress,castPose);
  if(P.atk>0&&CH.glide)drawLotusSlash();
  else if(P.atk>0&&!(CH.swing&&CH.stf)){const a=P.atk/.3;ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(${CH.fx},${a})`;ctx.lineWidth=11*a+2;ctx.lineCap='round';ctx.beginPath();ctx.arc(P.x+24+((CH.atkR||1)-1)*60,P.y-78,92*(CH.atkR||1),-1.1,1.1*(1-a)+.1);ctx.stroke();ctx.globalCompositeOperation='source-over';}
  drawLeafShield();
  drawSoundWaves();
  drawLanternBeams();
  if(P.ultT>0&&CH.ultfx&&!CH.ultAnim){ /* pusaran lentera: mengembang sambil berputar, memudar di akhir */
    const u=clamp(((CH.ultDur||1.1)-P.ultT)/1.1,0,1),e=1-(1-u)*(1-u),size=260+1500*e,al=u<.12?u/.12:Math.max(0,1-(u-.12)/.88);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al;ctx.translate(P.x,P.y-68);ctx.rotate(u*(CH.ultSpin||7));
    const uc=CH.ultc||[.375,.51];if(CH.ultNormal){ctx.globalCompositeOperation='source-over';ctx.globalAlpha=al*.95;ctx.drawImage(CH.ultfx,-size*uc[0],-size*uc[1],size,size);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=al*.5;}
    ctx.drawImage(CH.ultfx,-size*uc[0],-size*uc[1],size,size);ctx.restore();
    if(CH.id==='tanuki')drawMapleRain(u,e,al);
  }
}

/* ================= DRAW: FX / HUD ================= */
function drawTFan(){
  const f=tfan;if(!f||(state!=='play'&&state!=='pause'))return;
  ctx.save();ctx.globalCompositeOperation='lighter';
  glowAt(f.x,f.y,86,'rgba(255,225,110,.9)',.55);
  /* jejak kilat bergerigi di belakang kipas */
  for(let i=1;i<f.tr.length;i++){const a=f.tr[i-1],b=f.tr[i],al=i/f.tr.length,mx=(a.x+b.x)/2+rnd(-9,9),my=(a.y+b.y)/2+rnd(-9,9);
    ctx.strokeStyle=`rgba(${i%2?CH.fx:CH.fx2},${.75*al})`;ctx.lineWidth=1+3*al;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(mx,my);ctx.lineTo(b.x,b.y);ctx.stroke();}
  ctx.restore();
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.scale(.55,.55);ctx.drawImage(FANSPR,-84,-89);ctx.restore();
}
function drawSkillButton(){
  if(!(CH.fan||CH.glide)||(state!=='play'&&state!=='pause'))return;
  const b=SKILL_BTN,pul=.5+.5*Math.sin(T*6);
  const floating=CH.glide&&P.glideT>0;
  const ready=CH.glide?canGlide():!tfan&&P.fanCd<=0;
  const progress=CH.glide
    ?floating?P.glideT/GLIDE_TIME:1-P.glideCd/GLIDE_CD
    :tfan?0:1-P.fanCd/FAN_CD;
  ctx.save();
  ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,TAU);ctx.fillStyle='rgba(18,10,48,.8)';ctx.fill();
  ctx.lineWidth=4;ctx.strokeStyle='rgba(255,255,255,.18)';ctx.stroke();
  if(progress>0){
    ctx.beginPath();ctx.arc(b.x,b.y,b.r,-Math.PI/2,-Math.PI/2+TAU*clamp(progress,0,1));
    ctx.strokeStyle=floating?'#ffd998':`rgba(${CH.acc},${CH.glide&&!ready&&P.glideCd<=0?.47:1})`;
    if(ready||floating){ctx.shadowColor=`rgb(${CH.acc})`;ctx.shadowBlur=8+8*pul;}
    ctx.stroke();ctx.shadowBlur=0;
  }
  ctx.globalAlpha=ready||floating?1:.45;
  if(CH.glide)hudUmbrella(b.x,b.y+3,1.28);
  else{ctx.translate(b.x,b.y+4);ctx.scale(.3,.3);ctx.drawImage(FANSPR,-84,-89);}
  ctx.restore();
  txt(CH.glide?'C · LAYANG':'C',b.x,b.y+b.r+18,14,'#ffe9a8','center','700');
}
function drawFx(){
  ctx.globalCompositeOperation='lighter';
  for(const r of rings){const k=1-r.life/r.max;ctx.strokeStyle=`rgba(${r.c.includes(',')?r.c:'255,200,255'},${(1-k)*.9})`;ctx.lineWidth=r.w*(1-k)+1;const rr=r.r*(.15+.85*Math.sqrt(k));ctx.beginPath();if(r.flat)ctx.ellipse(r.x,r.y,rr,rr*.22,0,0,TAU);else ctx.arc(r.x,r.y,rr,0,TAU);ctx.stroke();}
  for(const p of parts){if(!p.add)continue;const a=p.life/p.max;ctx.fillStyle=`rgba(${p.c},${a})`;const s=p.s*(p.shr?a:1);if(p.pet){ctx.beginPath();ctx.ellipse(p.x,p.y,s*1.4,s*.7,p.life*6,0,TAU);ctx.fill();}else{ctx.beginPath();ctx.arc(p.x,p.y,s,0,TAU);ctx.fill();}}
  ctx.globalCompositeOperation='source-over';
  for(const p of parts){if(p.add)continue;const a=p.life/p.max;ctx.fillStyle=`rgba(${p.c},${a*(p.pet?1:.6)})`;const s=p.s*(p.shr?(.4+a):1);ctx.beginPath();if(p.pet)ctx.ellipse(p.x,p.y,s*1.2,s*.65,p.life*7,0,TAU);else ctx.arc(p.x,p.y,s,0,TAU);ctx.fill();}
  ctx.font='bold 22px system-ui,sans-serif';ctx.textAlign='center';
  for(const f of floats){const fa=Math.min(1,f.life*2.2);ctx.lineJoin='round';ctx.strokeStyle=`rgba(18,6,40,${.92*fa})`;ctx.lineWidth=6;ctx.strokeText(f.t,f.x,f.y);ctx.fillStyle=`rgba(${f.c},${fa})`;ctx.fillText(f.t,f.x,f.y);}
  /* peringatan musuh */
  for(const q of queue){const a=.5+.5*Math.sin(T*24);
    if(POND_FISH[q.type]){drawFishWarning(q);continue;}
    if(q.type==='fireball'){const pu=.5+.5*Math.sin(T*22),k=1-q.t/.9;ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle=`rgba(255,80,40,${.35+.4*pu})`;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x,GY+4,38+10*k,9+3*k,0,0,TAU);ctx.stroke();ctx.fillStyle=`rgba(255,60,30,${.12+.18*pu})`;ctx.fill();ctx.restore();continue;}
    ctx.fillStyle=`rgba(${ETYPES[q.type].c||EC[q.type]},${a})`;ctx.beginPath();ctx.moveTo(W-14,q.y-20);ctx.lineTo(W-40,q.y);ctx.lineTo(W-14,q.y+20);ctx.closePath();ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 18px system-ui';ctx.fillText('!',W-22,q.y+6);}
  /* kelopak depan */
  const w4=bw(4);
  if(w4>.02){for(const f of snow){if(f.z<.75)continue;ctx.fillStyle=`rgba(240,250,255,${.55*w4})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*f.z+.8,0,TAU);ctx.fill();}}
  const w1=bw(1);
  if(w1>.02){for(const p of petals){if(p.z<1)continue;ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.scale(1,.55+.45*Math.sin(p.r*2+p.ph));ctx.fillStyle=`rgba(${L1_MAPLE[Math.floor(p.ph/1.6)%4]},${.8*w1})`;l1Maple(8*p.s);ctx.restore();}}
  const w5=bw(5);if(w5>.02){ctx.globalCompositeOperation='lighter';for(const f of embers){if(f.z<.7)continue;ctx.fillStyle=`rgba(255,${150+Math.floor(f.z*70)},70,${.6*w5*(.7+.3*Math.sin(T*8+f.ph*3))})`;ctx.beginPath();ctx.arc(f.x,f.y,f.r*f.z+.8,0,TAU);ctx.fill();}ctx.globalCompositeOperation='source-over';}
}
function heart(x,y,s,full){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.beginPath();ctx.moveTo(0,6);ctx.bezierCurveTo(-14,-4,-8,-14,0,-6);ctx.bezierCurveTo(8,-14,14,-4,0,6);ctx.closePath();
  if(full){ctx.fillStyle='#ff5fa8';ctx.shadowColor='#ff5fa8';ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;}else{ctx.strokeStyle='rgba(255,170,220,.5)';ctx.lineWidth=2;ctx.stroke();}ctx.restore();}
function panel(x,y,w,h,r=16){ctx.fillStyle='rgba(25,8,60,.62)';ctx.strokeStyle='rgba(255,170,240,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();ctx.stroke();}
function txt(t,x,y,size,col='#fff',al='left',w='600'){ctx.font=`${w} ${size}px "Segoe UI",system-ui,sans-serif`;ctx.textAlign=al;ctx.fillStyle=col;ctx.fillText(t,x,y);}
/* ================= HUD ATAS (gaya baru: bingkai ungu-emas, warna aksen mengikuti level) ================= */
const HUD_ACC=[null,'217,166,255','124,240,216','214,240,138','159,216,255','255,176,112','190,160,255','246,216,154']; /* aksen tiap level */
const HUD_GOLD='245,217,138';
const PAUSE_BTN={x:W-54,y:50,r:27};
const HOME_BTN={x:W-54-62,y:50,r:27},PAUSE_HOME={x:W/2+20,y:470,w:270,h:58},HOME_RECT={x:W/2-110,y:486,w:220,h:46}; /* muncul saat jeda: kembali ke beranda untuk ganti karakter */
function hudPlate(x,y,w,h,acc,s=10){ /* papan miring berornamen */
  ctx.save();ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(x+s,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w-s,y+h);ctx.lineTo(x,y+h);ctx.closePath();
  const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(46,22,108,.88)');g.addColorStop(1,'rgba(18,8,52,.88)');
  ctx.fillStyle=g;ctx.shadowColor=`rgba(${acc},.5)`;ctx.shadowBlur=14;ctx.fill();ctx.shadowBlur=0;
  const bg=ctx.createLinearGradient(x,0,x+w,0);bg.addColorStop(0,`rgba(${HUD_GOLD},.95)`);bg.addColorStop(.5,`rgba(${acc},.9)`);bg.addColorStop(1,`rgba(${HUD_GOLD},.95)`);
  ctx.strokeStyle=bg;ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x+s+6,y+4.5);ctx.lineTo(x+w-4,y+4.5);ctx.strokeStyle=`rgba(${HUD_GOLD},.25)`;ctx.lineWidth=1;ctx.stroke();
  const dx=x+w-s/2,dy=y+h/2;ctx.fillStyle=`rgb(${HUD_GOLD})`;ctx.beginPath();ctx.moveTo(dx,dy-4);ctx.lineTo(dx+3.5,dy);ctx.lineTo(dx,dy+4);ctx.lineTo(dx-3.5,dy);ctx.closePath();ctx.fill();
  ctx.restore();
}
function hudRing(cx,cy,r,acc,glow,fill=true){ /* cincin emas bulat */
  ctx.save();ctx.shadowColor=`rgba(${acc},${.55+.35*glow})`;ctx.shadowBlur=14+12*glow;
  ctx.beginPath();ctx.arc(cx,cy,r+3,0,TAU);if(fill){ctx.fillStyle='#1a0a40';ctx.fill();}ctx.shadowBlur=0;
  const g=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);g.addColorStop(0,`rgb(${HUD_GOLD})`);g.addColorStop(.5,`rgb(${acc})`);g.addColorStop(1,`rgb(${HUD_GOLD})`);
  ctx.strokeStyle=g;ctx.lineWidth=3;ctx.beginPath();ctx.arc(cx,cy,r+3,0,TAU);ctx.stroke();
  ctx.fillStyle=`rgb(${HUD_GOLD})`;ctx.beginPath();ctx.moveTo(cx,cy-r-9);ctx.lineTo(cx+3.5,cy-r-4.5);ctx.lineTo(cx,cy-r-0);ctx.lineTo(cx-3.5,cy-r-4.5);ctx.closePath();ctx.fill();
  ctx.restore();
}
function hudPortrait(cx,cy,r,acc){
  const ready=P.ult>=100,pul=ready?.5+.5*Math.sin(T*6):0;
  ctx.save();ctx.shadowColor=`rgba(${acc},.6)`;ctx.shadowBlur=14;ctx.beginPath();ctx.arc(cx,cy,r+4,0,TAU);ctx.fillStyle='#1a0a40';ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
  if(A.por)ctx.drawImage(A.por,cx-r,cy-r,r*2,r*2);
  else{const g=ctx.createLinearGradient(cx,cy-r,cx,cy+r);g.addColorStop(0,'#b48cff');g.addColorStop(1,'#ff9ad0');ctx.fillStyle=g;ctx.fillRect(cx-r,cy-r,r*2,r*2);txt(CH.name[0],cx,cy+14,40,'#fff','center','800');}
  if(P.hurt>0){ctx.fillStyle=`rgba(255,60,100,${Math.min(.4,P.hurt)})`;ctx.fillRect(cx-r,cy-r,r*2,r*2);}
  ctx.restore();
  hudRing(cx,cy,r,acc,pul,false);
}
function hudUmbrella(cx,cy,sc){
  ctx.save();ctx.translate(cx,cy);ctx.scale(sc,sc);
  ctx.beginPath();ctx.arc(0,-2,16,Math.PI,0);
  for(let i=0;i<4;i++){const x0=16-i*8;ctx.quadraticCurveTo(x0-4,4,x0-8,-2);}
  ctx.closePath();
  const g=ctx.createLinearGradient(0,-18,0,4);g.addColorStop(0,'#ffd0f4');g.addColorStop(1,'#d07cff');ctx.fillStyle=g;ctx.fill();
  ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=1.2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,-18);ctx.lineTo(-8,-2);ctx.moveTo(0,-18);ctx.lineTo(0,-2);ctx.moveTo(0,-18);ctx.lineTo(8,-2);ctx.strokeStyle='rgba(120,40,160,.55)';ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,-2);ctx.lineTo(0,12);ctx.quadraticCurveTo(0,18,-5,16);ctx.strokeStyle='#ffe9fb';ctx.lineWidth=2;ctx.lineCap='round';ctx.stroke();
  ctx.restore();
}
function hudUltIcon(cx,cy,ready,pul){
  ctx.save();ctx.translate(cx,cy);
  if(CH.id==='hoshi'){ /* lentera kertas */
    if(ready){ctx.globalCompositeOperation='lighter';glowAt(0,0,34,'rgba(255,200,120,.7)',.35+.35*pul);ctx.globalCompositeOperation='source-over';}
    ctx.strokeStyle='#e8c46a';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-21);ctx.lineTo(0,-14);ctx.stroke();
    ctx.fillStyle='#e8c46a';ctx.beginPath();ctx.roundRect(-7,-14,14,4,2);ctx.roundRect(-7,9,14,4,2);ctx.fill();
    const g=ctx.createRadialGradient(0,-1,2,0,-1,14);g.addColorStop(0,'#fff6c8');g.addColorStop(1,'#ffab4a');
    ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-11,-10,22,20,8);ctx.fill();ctx.lineWidth=1;ctx.strokeStyle='#c98a2b';ctx.stroke();
    ctx.fillStyle='#e8a93a';ctx.beginPath();ctx.arc(0,0,3.2,0,TAU);ctx.fill();
    ctx.strokeStyle='#4fd6bd';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,13);ctx.lineTo(0,20);ctx.stroke();
    ctx.fillStyle='#e8c46a';ctx.beginPath();ctx.arc(0,13.5,1.6,0,TAU);ctx.fill();
  }else if(CH.id==='tanuki'){ /* daun maple */
    if(ready){ctx.globalCompositeOperation='lighter';glowAt(0,0,34,'rgba(255,150,60,.8)',.35+.35*pul);ctx.globalCompositeOperation='source-over';}
    mapleLeaf(0,1,19,Math.sin(T*2)*.12,'#ff6a1a','#7a1c0a');
  }else if(CH.id==='raika'){ /* petir */
    if(ready){ctx.globalCompositeOperation='lighter';glowAt(0,0,34,'rgba(120,180,255,.8)',.35+.35*pul);ctx.globalCompositeOperation='source-over';}
    ctx.beginPath();ctx.moveTo(5,-22);ctx.lineTo(-11,3);ctx.lineTo(-1,3);ctx.lineTo(-6,22);ctx.lineTo(12,-6);ctx.lineTo(2,-6);ctx.closePath();
    const g=ctx.createLinearGradient(0,-22,0,22);g.addColorStop(0,'#fffbc0');g.addColorStop(1,'#ffc928');ctx.fillStyle=g;ctx.fill();
    ctx.lineJoin='round';ctx.lineWidth=1.4;ctx.strokeStyle='#4f7de0';ctx.stroke();
  }else{ /* teratai */
    ctx.translate(0,9);
    for(const a of [-1.2,1.2,-.65,.65,0]){
      ctx.save();ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,-11,6.2,13,0,0,TAU);
      const g=ctx.createLinearGradient(0,-24,0,0);g.addColorStop(0,'#ffe3f7');g.addColorStop(1,'#e46bd2');ctx.fillStyle=g;ctx.fill();
      ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.8)';ctx.stroke();ctx.restore();
    }
    ctx.fillStyle='#ffd86b';ctx.beginPath();ctx.arc(0,-3,3,0,TAU);ctx.fill();
  }
  ctx.restore();
}
function drawHud(){
  const acc=HUD_ACC[stage]||HUD_ACC[1],ready=P.ult>=100,pul=.5+.5*Math.sin(T*6);
  const lvCol=stage===1?'#d9c2ff':stage===2?'#9ff5e6':stage===3?'#eaffb0':stage===4?'#bfeaff':stage===5?'#ffc9a0':'#e8d5ff';
  /* papan nama + level + sisa waktu */
  hudPlate(96,24,214,50,acc);
  ctx.font='700 26px Georgia,"Times New Roman",serif';ctx.textAlign='left';ctx.fillStyle='#f6ecff';ctx.fillText(CH.name,124,53);
  {let lab,sec;if(stage===7){
    sec=dawn.phase==='flight'?Math.ceil(DAWN_FLIGHT-dawn.flight):-1;
    lab=dawn.phase==='arrival'?'GERBANG FAJAR':dawn.phase==='flight'?'TERBANG ':'NAGA FAJAR';
   }else if(stage<5){sec=Math.max(0,Math.ceil(DUR[stage]-stT));lab='SISA ';}else if(boss){sec=-1;lab='BOSS!';}else{sec=Math.max(0,Math.ceil((stage===6?WITCH_AT:BOSS_AT)-stT));lab='BOSS ';}
   const mm=Math.floor(Math.max(0,sec)/60),ss=String(Math.max(0,sec)%60).padStart(2,'0');
   txt('LEVEL '+stage+'  ·  '+lab+(sec>=0?mm+':'+ss:''),124,69,12,lvCol,'left','700');}
  hudPortrait(62,50,42,acc);
  /* nyawa */
  if(stage!==7){for(let i=0;i<P.max;i++)heart(116+i*25,96,.9,i<P.hp);
    const kx=116+P.max*25+16;drawCharm(kx,96,.5);txt('\u00d7'+rvKeys,kx+17,101,14,rvKeys>0?'#ffe9a8':'#8e7bbd','left','800');}
  /* skor + rekor */
  hudPlate(322,24,186,50,acc);
  ctx.save();lotusShape(350,58,.62,0);ctx.restore();
  txt('SKOR',376,43,12,'#ffb6e6','left','700');txt(String(Math.floor(score)).padStart(6,'0'),376,68,28,'#fff','left','700');
  ctx.save();ctx.shadowColor='rgba(10,0,30,.95)';ctx.shadowBlur=5;{const bt='TERBAIK '+String(Math.max(best,Math.floor(score))).padStart(6,'0');ctx.font='700 12px "Segoe UI",system-ui,sans-serif';ctx.textAlign='left';ctx.lineJoin='round';ctx.strokeStyle='rgba(14,4,34,.95)';ctx.lineWidth=4;ctx.strokeText(bt,334,96);ctx.fillStyle='#fff2c4';ctx.fillText(bt,334,96);}ctx.restore();
  /* teratai */
  hudPlate(520,24,150,50,acc);
  ctx.save();lotusShape(548,58,.62,0);ctx.restore();
  txt('TERATAI',574,43,12,'#ffb6e6','left','700');txt(String(lotus),574,68,28,'#fff','left','700');
  /* Level terbang menampilkan jarak perjalanan di tempat meter ultimate. */
  if(stage===7){
    const progress=clamp(dawn.flight/DAWN_FLIGHT,0,1);
    hudPlate(752,24,262,50,acc);
    txt('GERBANG FAJAR',774,43,12,'#fff0be','left','700');
    txt(Math.floor(progress*100)+'%',996,43,12,'#fff0be','right','700');
    ctx.fillStyle='rgba(255,255,255,.15)';
    ctx.beginPath();ctx.roundRect(774,51,222,14,7);ctx.fill();
    ctx.fillStyle='#ffe2a1';
    if(progress>0){ctx.beginPath();ctx.roundRect(774,51,222*progress,14,7);ctx.fill();}
  }else{
  /* ultimate: meter terisi lewat skor/musuh, siap dipakai dengan X */
  hudPlate(752,24,262,50,acc);
  txt('ULTIMATE (X)',774,43,12,'#eadcff','left','700');
  const sTxt=P.ultT>0?'AKTIF!':ready?'SIAP!':Math.floor(P.ult)+'%';
  txt(sTxt,996,43,12,ready||P.ultT>0?(pul>.5?'#fff':'#ffd5f0'):'#bba6ee','right','700');
  const bx=774,by=51,bw=222,bh=14;
  ctx.fillStyle='rgba(255,255,255,.12)';ctx.beginPath();ctx.roundRect(bx,by,bw,bh,7);ctx.fill();
  const ug=ctx.createLinearGradient(bx,0,bx+bw,0);ug.addColorStop(0,'#a05cff');ug.addColorStop(1,'#ff6fd0');
  ctx.save();if(ready){ctx.shadowColor='#ff8fe0';ctx.shadowBlur=10+8*pul;}
  ctx.fillStyle=ug;ctx.beginPath();ctx.roundRect(bx,by,Math.max(0,bw*P.ult/100),bh,7);ctx.fill();ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(716,50,29,0,TAU);ctx.fillStyle='#1d0c4a';ctx.fill();ctx.restore();
  hudRing(716,50,29,acc,ready?pul:0);hudUltIcon(716,50,ready,pul);
  }
  /* tombol jeda (bisa diketuk) */
  hudRing(PAUSE_BTN.x,PAUSE_BTN.y,PAUSE_BTN.r-3,acc,0);
  ctx.fillStyle='#f0e4ff';
  if(state==='pause'){ctx.beginPath();ctx.moveTo(PAUSE_BTN.x-6,PAUSE_BTN.y-10);ctx.lineTo(PAUSE_BTN.x+10,PAUSE_BTN.y);ctx.lineTo(PAUSE_BTN.x-6,PAUSE_BTN.y+10);ctx.closePath();ctx.fill();}
  else{ctx.beginPath();ctx.roundRect(PAUSE_BTN.x-9,PAUSE_BTN.y-10,6,20,2);ctx.roundRect(PAUSE_BTN.x+3,PAUSE_BTN.y-10,6,20,2);ctx.fill();}
  if(state==='pause'||state==='play'){hudRing(HOME_BTN.x,HOME_BTN.y,HOME_BTN.r-3,acc,0);drawHomeIcon(HOME_BTN.x,HOME_BTN.y);}
  if(combo>1)txt('COMBO x'+combo,W/2,boss&&!boss.dead?168:128,26,'#ffd5f0','center','700');
  drawBossBar();
}
function title(){
  ctx.save();ctx.shadowColor='#ff5fd0';ctx.shadowBlur=40;const g=ctx.createLinearGradient(0,150,0,260);g.addColorStop(0,'#fff');g.addColorStop(1,'#ff9ae0');
  txt('KAGURA',W/2,235,128,g,'center','800');ctx.restore();
  txt('W A T E R   L I L Y   R U N',W/2,285,30,'#ffd5f0','center','600');txt('— Cinematic Edition —',W/2,322,20,'#c8a8ff','center','400');
  const L=[['SPASI / ↑ / W','Lompat (tekan lagi di udara: lompat ganda)'],['Z / J','Tebas '+CH.weapon+' — kalahkan hantu'],['X / K','Ultimate (isi meter dengan kalahkan musuh & teratai)']];
  if(CH.glide)L.push(['C / L','Layang Teratai di udara (atau ketuk tombol payung)']);
  if(CH.fan)L.push(['C / L','Lempar kipas (atau ketuk tombol bulat di kanan bawah)']); /* kontrol khusus karakter terpilih */
  if(CH.shield)L.push(['Pasif','Perisai daun menahan 1 serangan tiap '+CH.shield+' detik']);
  L.push(['P / Esc  •  M  •  R','Jeda  •  Suara  •  Ulang']);
  panel(W/2-330,350,660,24*L.length+24);
  L.forEach((l,i)=>{txt(l[0],W/2-310,382+i*24,16,'#ffb6e6');txt(l[1],W/2-120,382+i*24,16,'#fff');});
  if(Math.floor(T*1.6)%2===0)txt('Tekan ENTER atau SPASI untuk mulai',W/2,L.length>4?540:525,28,'#fff','center','700');
  drawEcoBar();drawShopButton();
  drawCharSelect();
  if(!A.bg||!A.bg2||!A.bg3||!A.en3||!A.spr||!A.bg4||!A.en4||!A.bg5||!A.en5)txt('Beberapa aset gagal dimuat — memakai tampilan cadangan',W/2,556,14,'#ffb0b0','center','400');
}
function overScreen(){
  ctx.fillStyle=`rgba(10,3,35,${Math.min(.6,over_t*.5)})`;ctx.fillRect(0,0,W,H);
  if(over_t<.5)return;const a=Math.min(1,(over_t-.5)*2);ctx.globalAlpha=a;ctx.save();ctx.translate(0,(1-a)*26);
  panel(W/2-250,200,500,260,24);txt('GAME OVER',W/2,270,56,'#ff9ae0','center','800');
  txt('Skor  '+Math.floor(score),W/2,332,34,'#fff','center','700');txt('Teratai  '+lotus+'   •   Terbaik  '+best,W/2,370,20,'#ffd5f0','center','500');
  if(newRec)txt('✦ REKOR BARU! ✦',W/2,402,20,'#ffe27a','center','700');
  if(over_t>.8&&Math.floor(T*1.6)%2===0)txt('ENTER / SPASI / R untuk main lagi',W/2,425,22,'#fff','center','700');
  txt('Dompet: '+bank+' teratai   •   Jimat Bangkit: '+rvKeys,W/2,449,14,'#c8a8ff','center','600');ctx.restore();ctx.globalAlpha=1;
  if(over_t>.8)drawBtn(HOME_RECT,'⌂  BERANDA  (H)','dark',17);
}
function drawHomeIcon(x,y){ctx.save();ctx.translate(x,y);ctx.fillStyle='#f0e4ff';ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(13,-1);ctx.lineTo(9,-1);ctx.lineTo(9,10);ctx.lineTo(-9,10);ctx.lineTo(-9,-1);ctx.lineTo(-13,-1);ctx.closePath();ctx.fill();ctx.fillStyle='#2a1160';ctx.fillRect(-3,2,6,8);ctx.restore();}
function goHome(){if(!(state==='pause'||(state==='over'&&over_t>.8)||(state==='win'&&win_t>1.6)))return;saveBest();reset();state='title';spd=190;Snd.duck(false);Snd.ui();}
function pauseScreen(){ctx.fillStyle='rgba(10,3,35,.6)';ctx.fillRect(0,0,W,H);txt('JEDA',W/2,H/2,72,'#fff','center','800');txt('Tekan P / Esc untuk lanjut',W/2,H/2+44,22,'#ffd5f0','center','500');txt('Ketuk ikon rumah / tombol H  =  kembali ke beranda (ganti karakter)',W/2,H/2+80,18,'#c8a8ff','center','500');
  drawBtn({x:W/2-290,y:470,w:270,h:58},'▶  LANJUT','gold',20);drawBtn(PAUSE_HOME,'⌂  BERANDA  (H)','dark',20);}

function vignette(){const g=ctx.createRadialGradient(W/2,H/2,H*.45,W/2,H/2,H*.95);g.addColorStop(0,'rgba(15,0,40,0)');g.addColorStop(1,`rgba(15,0,40,${.5*(1-bw(3)-bw(4)-bw(5)-bw(6)-bw(7))})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const w2=bw(2),w3=bw(3);
  if(w2>0){const g2=ctx.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,H*.95);g2.addColorStop(0,'rgba(0,6,22,0)');g2.addColorStop(1,`rgba(0,6,22,${.6*w2})`);ctx.fillStyle=g2;ctx.fillRect(0,0,W,H);}
  if(w3>0){const g3=ctx.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.95);g3.addColorStop(0,'rgba(10,40,20,0)');g3.addColorStop(1,`rgba(10,40,20,${.38*w3})`);ctx.fillStyle=g3;ctx.fillRect(0,0,W,H);}
  const w4v=bw(4);if(w4v>0){const g4=ctx.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.95);g4.addColorStop(0,'rgba(10,30,70,0)');g4.addColorStop(1,`rgba(10,30,70,${.34*w4v})`);ctx.fillStyle=g4;ctx.fillRect(0,0,W,H);}
  const w5v=bw(5);if(w5v>0){const g5=ctx.createRadialGradient(W/2,H/2,H*.4,W/2,H/2,H*.95);g5.addColorStop(0,'rgba(40,0,0,0)');g5.addColorStop(1,`rgba(40,0,0,${(.36+.06*Math.sin(T*1.6))*w5v})`);ctx.fillStyle=g5;ctx.fillRect(0,0,W,H);}}
function bw(n){return bgTo===n?bgMix:(bgFrom===n&&bgFrom!==bgTo?1-bgMix:0);} /* bobot visual level n (0..1) saat cross-fade */

/* ================= LEVEL 7: PURE LIGHT ================= */
const DAWN_SPEED=250,DAWN_FLIGHT=40,DAWN_BOARD=4.25,DAWN_TAKEOFF=1.25,DAWN_END=5;
const DAWN_X=340,DAWN_LANDING=553,DAWN_MIN_Y=201,DAWN_MAX_Y=525;
const DAWN_ASCEND=[' ','ArrowUp','w'];
const DAWN_GOLD='255,222,137';
const RIDER_SEAT={kagura:[242,259],hoshi:[234,265],raika:[232,266],tanuki:[238,262]};
const dawnEase=t=>{const u=clamp(t,0,1);return u*u*(3-2*u);};
let dawn=null,dawnPointer=null;

function startDawn(){
  const routes=[
    [1.0,359,343],[5.1,355,259],[9.5,258,261],[13.3,284,431],
    [17.9,443,419],[22.5,405,310],[27.0,302,236],[31.2,255,387],[35.3,382,346]
  ];
  const petals=routes.flatMap(([at,y0,y1])=>Array.from({length:6},(_,i)=>({
    at:at*DAWN_SPEED+i*64,y:y0+(y1-y0)*dawnEase(i/5),got:false
  })));
  const hazards=[
    {kind:'mist',at:7.8,y:466},{kind:'arch',at:10.25,y:264},
    {kind:'mist',at:15.9,y:275},{kind:'arch',at:18.69,y:427},
    {kind:'mist',at:25,y:472},{kind:'arch',at:27.78,y:253},
    {kind:'mist',at:34.4,y:235}
  ];
  dawn={phase:'boarding',t:0,flight:0,distance:0,x:W+145,y:225,vy:0,tilt:0,lift:false,
    slow:0,feedback:0,petals,hazards,exitY:0};
  enemies=[];queue=[];lots=[];parts=[];rings=[];floats=[];leafFx=[];hBeams=[];
  rkBlast=null;tfan=null;P.glideT=0;P.glideCd=0;P.ultT=0;P.ultWave=0;P.atk=0;P.throwT=0;P.hurt=0;combo=0;
  Snd.dawn(true);
}

function updateDawn(dt){
  const d=dawn;
  d.t+=dt;
  if(d.phase!=='flight')sceneTravel[7]+=DAWN_SPEED*dt;
  if(d.phase==='boarding'){
    const p=dawnEase(d.t/2.6);
    d.x=W+145+(DAWN_X-W-145)*p;
    d.y=225+(DAWN_LANDING-225)*p-38*Math.sin(p*Math.PI);
    d.tilt=.16*Math.sin(Math.PI*p);
    if(d.t>=DAWN_BOARD&&!inTrans){
      d.phase='takeoff';d.t=0;Snd.breeze();
    }
    return;
  }
  if(d.phase==='takeoff'){
    const p=dawnEase(d.t/DAWN_TAKEOFF);
    d.y=DAWN_LANDING+(365-DAWN_LANDING)*p;
    d.tilt=-.16*Math.sin(Math.PI*p);
    if(d.t>=DAWN_TAKEOFF){d.phase='flight';d.t=0;}
    return;
  }
  if(d.phase==='arrival'){
    if(d.t>=DAWN_END){
      state='win';win_t=0;score+=1000;saveBest();Snd.duck(true);Snd.ready();
    }
    return;
  }

  d.lift=dawnPointer!==null||DAWN_ASCEND.some(key=>keys[key]);
  d.flight=Math.min(DAWN_FLIGHT,d.flight+dt);
  d.slow=Math.max(0,d.slow-dt);
  d.feedback=Math.max(0,d.feedback-dt);
  const speed=d.slow>0?.61:1;
  const desired=(d.lift?-224:158)*speed;
  d.vy+=(desired-d.vy)*Math.min(1,dt*4.8);
  d.y=clamp(d.y+d.vy*dt,DAWN_MIN_Y,DAWN_MAX_Y);
  if(d.y===DAWN_MIN_Y||d.y===DAWN_MAX_Y)d.vy=0;
  d.tilt+=((d.vy/224)*.16-d.tilt)*Math.min(1,dt*6);
  const travel=DAWN_SPEED*speed*dt;
  d.distance+=travel;
  sceneTravel[7]+=travel;

  for(const h of d.hazards){
    const dx=h.at*DAWN_SPEED-d.distance,dy=d.y+13-h.y;
    if(h.hit)continue;
    const hit=h.kind==='arch'?Math.abs(dx)<36&&Math.abs(dy)>103:Math.hypot(dx/85,dy/46)<1;
    if(hit){
      h.hit=true;d.slow=1.05;d.feedback=1.15;
      burst(d.x+15,d.y+20,12,'216,175,251',115,1);Snd.breeze();
    }
  }
  for(const p of d.petals){
    const dx=p.at-d.distance,dy=d.y+13-p.y;
    if(!p.got&&dx*dx+dy*dy<45*45){
      p.got=true;earn(1);score+=25;coinChain++;
      burst(d.x+14,p.y,8,DAWN_GOLD,135,1);Snd.coin(coinChain);
    }
  }
  if(d.flight>=DAWN_FLIGHT){
    d.phase='arrival';d.exitY=d.y;d.t=0;d.tilt=0;d.lift=false;
    parts=[];Snd.breeze();
  }
}

function drawDawnBackdrop(){
  const d=dawn;
  const travel=sceneTravel[7];
  const margin=25;
  const backdrop=A.dawn;
  if(backdrop){
    const scale=Math.max((W+2*margin)/backdrop.width,(H+2*margin)/backdrop.height)*1.13;
    const w=backdrop.width*scale,h=backdrop.height*scale;
    const span=w-W-2*margin;
    ctx.drawImage(backdrop,-margin-backdropPan(travel,span),-margin,w,h);
  }else{
    const sky=ctx.createLinearGradient(0,0,0,H);
    sky.addColorStop(0,'#739be3');sky.addColorStop(.67,'#c7c9ff');sky.addColorStop(1,'#f9d9c1');
    ctx.fillStyle=sky;ctx.fillRect(-margin,-margin,W+2*margin,H+2*margin);
  }
  if(!d)return;
  ctx.save();
  for(let i=0;i<4;i++){
    const x=wrapX(i*425-travel*(.08+i*.025),W+660,330);
    ctx.save();ctx.translate(x,492+57*i);ctx.scale(1,.20);
    glowAt(0,0,216,'rgba(255,239,255,.48)',.22+.05*i);
    ctx.restore();
  }
  ctx.restore();
  if(d.phase==='arrival'&&d.t>2.25&&A.dawnShrine){
    const im=A.dawnShrine,s=Math.max((W+2*margin)/im.width,(H+2*margin)/im.height);
    const pan=dawnEase((d.t-2.25)/(DAWN_END-2.25));
    ctx.save();
    ctx.globalAlpha=dawnEase((d.t-2.25)/.83);
    ctx.drawImage(im,-margin-pan*12,-margin,im.width*s+12,im.height*s);
    ctx.restore();
  }
}

function drawDawnHazards(){
  const d=dawn;
  if(d.phase!=='flight')return;
  for(const h of d.hazards){
    const x=d.x+h.at*DAWN_SPEED-d.distance;
    if(x<-130||x>W+130)continue;
    if(h.kind==='mist'){
      ctx.save();
      ctx.translate(x,h.y);
      ctx.scale(1,.52);
      glowAt(0,0,106,'rgba(82,41,134,.8)',h.hit?.42:.94);
      glowAt(-33,-3,46,'rgba(169,101,214,.72)',.68);
      glowAt(24,8,55,'rgba(182,107,209,.65)',.66);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle='rgba(244,213,255,.68)';ctx.lineWidth=2;
      for(let i=0;i<3;i++){
        const y=h.y+(i-1)*12+Math.sin(d.flight*4+i)*3;
        ctx.beginPath();ctx.moveTo(x-40,y);
        ctx.bezierCurveTo(x-12,y-13,x+18,y+13,x+43,y-3);
        ctx.stroke();
      }
      ctx.restore();
    }else{
      const edge=118;
      for(const side of [-1,1]){
        ctx.save();
        ctx.translate(x,h.y+side*edge);ctx.scale(1,side);
        ctx.beginPath();ctx.moveTo(20,0);ctx.quadraticCurveTo(-32,19,-31,97);
        ctx.quadraticCurveTo(-27,164,-12,720);ctx.lineTo(21,720);
        ctx.quadraticCurveTo(15,166,1,87);ctx.quadraticCurveTo(-9,30,20,0);
        const g=ctx.createLinearGradient(-31,0,16,0);
        g.addColorStop(0,'#7387b3');g.addColorStop(.68,'#eee7f2');g.addColorStop(1,'#fff6d5');
        ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#777ba8';ctx.lineWidth=2;ctx.stroke();
        ctx.strokeStyle='#f3cc83';ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(-17,161);ctx.quadraticCurveTo(-31,40,15,5);ctx.stroke();
        ctx.restore();
      }
    }
  }
}

function drawDawnLotus(){
  const d=dawn;
  if(d.phase!=='flight')return;
  for(const p of d.petals){
    if(p.got)continue;
    const x=d.x+p.at-d.distance;
    if(x<-40||x>W+40)continue;
    const y=p.y+Math.sin(d.flight*3+p.at*.02)*4;
    glowAt(x,y,29,'rgba(255,225,128,.78)',.76);
    ctx.save();ctx.translate(x,y+4);
    ctx.strokeStyle='#ad713a';ctx.lineWidth=1.4;
    for(let i=-2;i<=2;i++){
      ctx.save();ctx.rotate(i*.48);
      ctx.fillStyle=i===0?'#fffae1':Math.abs(i)===1?'#ffe09a':'#eeb765';
      ctx.beginPath();ctx.moveTo(0,0);
      ctx.quadraticCurveTo(-9,-11,0,-20);
      ctx.quadraticCurveTo(9,-11,0,0);
      ctx.fill();ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
}

function drawDawnRider(x,y,standing=false){
  const img=CH.stf?CH.stf.sprC:A.spr;
  if(!img)return;
  const [anchorX,anchorY]=standing?[229,349]:RIDER_SEAT[CH.id];
  const scale=.31*(CH.scale||1);
  const frame=standing?4:3;
  ctx.drawImage(img,frame*SP.cw,0,SP.cw,SP.ch,x-anchorX*scale,y-anchorY*scale,SP.cw*scale,SP.ch*scale);
}

function drawDawnMount(){
  const d=dawn;
  if(!d)return;
  const board=d.phase==='boarding';
  const ridden=!board||d.t>=3.85;
  let x=d.x,y=d.y,angle=d.tilt,scale=1,opacity=1;
  if(d.phase==='arrival'){
    if(d.t<2.65){
      const u=dawnEase(d.t/2.5);
      x=DAWN_X+(W*.88-DAWN_X)*u;y=d.exitY+(356-d.exitY)*u;
      angle=-.05*Math.sin(Math.PI*u);scale=1-.38*u;
      opacity=1-dawnEase((d.t-2.20)/.42);
    }else{
      const u=dawnEase((d.t-2.65)/2.35);
      x=100+610*u;y=266-92*u;scale=.59-.29*u;
      opacity=dawnEase((d.t-2.65)/.5)*(1-dawnEase((d.t-4.48)/.52));
    }
  }
  const flap=board?Math.sin(d.t*8)*.025*Math.max(0,1-d.t/2.6):Math.sin(d.t*6.7)*.055;
  if(!board)y+=Math.sin(d.t*4.3)*5;
  const mount=A.dragon,width=434,height=mount?width*mount.height/mount.width:178;
  ctx.save();
  ctx.globalAlpha=opacity;
  ctx.translate(x,y);
  ctx.rotate(angle);
  ctx.scale(scale,scale*(1+flap));
  if(mount)ctx.drawImage(mount,-width*.692,-height*.61,width,height);
  else{
    ctx.fillStyle='#abc9ed';ctx.beginPath();ctx.ellipse(-30,15,92,26,0,0,TAU);ctx.fill();
    ctx.fillStyle='#dcecff';ctx.beginPath();ctx.ellipse(55,-18,40,19,-.25,0,TAU);ctx.fill();
  }
  if(ridden)drawDawnRider(-1,2);
  ctx.restore();
  if(!ridden){
    if(d.t<2.75)drawDawnRider(P.x-14,628,true);
    else{
      const u=dawnEase((d.t-2.75)/1.10);
      drawDawnRider(P.x-14+(x-P.x+13)*u,600+(y-598)*u-60*Math.sin(Math.PI*u));
    }
  }

  if(d.phase==='flight'){
    ctx.save();
    ctx.lineCap='round';
    for(let i=0;i<12;i++){
      const sx=wrapX(i*139-d.distance*(.65+i%3*.16),W+120,60),sy=124+(i*69)%518;
      ctx.strokeStyle=i%3===0?'rgba(255,242,198,.50)':'rgba(254,252,255,.37)';
      ctx.lineWidth=i%3===0?2:1;
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+22+(i%4)*9,sy-2);ctx.stroke();
    }
    ctx.restore();
  }
}

function drawDawnOverlay(){
  const d=dawn;
  if(!d||state!=='play')return;
  if(d.phase==='arrival'){
    const veil=Math.sin(Math.PI*clamp((d.t-1.87)/1.62,0,1));
    ctx.fillStyle='rgba(255,247,220,'+Math.max(0,veil)*.89+')';ctx.fillRect(0,0,W,H);
    if(d.t>3.36){
      panel(W/2-202,H-89,404,44,14);
      txt('Kuil Tanpa Bulan menyambut fajar',W/2,H-61,21,'#ffedc0','center','700');
    }
    return;
  }
  const hint=d.feedback>0?'Naga melambat sebentar':d.phase==='takeoff'||d.phase==='flight'&&d.flight<5
    ?'Tahan SPASI / layar untuk naik · Lepas untuk turun':'';
  if(hint){
    panel(W/2-265,H-82,530,41,14);
    txt(hint,W/2,H-55,20,'#fff3d1','center','700');
  }
}

/* ================= TOKO (beranda) & KUNCI BANGKIT ================= */
const SHOP_ITEMS=[{type:'char',id:'hoshi'},{type:'char',id:'raika'},{type:'char',id:'tanuki'},{type:'key'}];
const SHOP_BTN={x:W-230,y:22,w:200,h:50},SHOP_BACK={x:W/2-120,y:640,w:240,h:50},SHOP_CARD={w:250,h:410,gap:24,y:156};
const RV_TIME=6,RV_YES={x:W/2-290,y:392,w:270,h:62},RV_NO={x:W/2+20,y:392,w:270,h:62};
let shopSel=0,shopConfirm=-1,shopConfirmT=0,shopMsg='',shopMsgT=0,rv_t=0;
const inRect=(px,py,r)=>px>=r.x&&px<=r.x+r.w&&py>=r.y&&py<=r.y+r.h;
const shopSay=m=>{shopMsg=m;shopMsgT=2.6;};
function shopX(i){const n=SHOP_ITEMS.length;return W/2-(n*SHOP_CARD.w+(n-1)*SHOP_CARD.gap)/2+i*(SHOP_CARD.w+SHOP_CARD.gap);}
function shopBtnRect(i){return{x:shopX(i)+18,y:SHOP_CARD.y+SHOP_CARD.h-72,w:SHOP_CARD.w-36,h:52};}
function openShop(ci){
  if(state!=='title')return;
  let sel=SHOP_ITEMS.findIndex(it=>it.type==='char'&&!isOwned(CHARS.find(c=>c.id===it.id)));if(sel<0)sel=SHOP_ITEMS.length-1;
  if(ci!=null&&ci>=0){const k=SHOP_ITEMS.findIndex(it=>CHARS[ci]&&it.id===CHARS[ci].id);if(k>=0)sel=k;}
  shopSel=sel;shopConfirm=-1;shopMsgT=0;state='shop';Snd.ui();
}
function closeShop(){if(state!=='shop')return;state='title';shopConfirm=-1;Snd.ui();}
function shopBuy(i){
  const it=SHOP_ITEMS[i];shopSel=i;let price,ci=-1;
  if(it.type==='key'){price=KEY_PRICE;if(rvKeys>=MAX_KEYS){shopSay('Jimat sudah penuh ('+MAX_KEYS+')');return;}}
  else{ci=CHARS.findIndex(c=>c.id===it.id);const c=CHARS[ci];
    if(!c||!charOk(c)){shopSay('Karakter ini belum tersedia');return;}
    if(isOwned(c)){shopSay(c.name+' sudah kamu miliki');return;}
    price=PRICE[c.id];}
  if(bank<price){shopConfirm=-1;shopSay('Teratai belum cukup — kurang '+(price-bank));Snd.warn();return;}
  if(shopConfirm!==i){shopConfirm=i;shopConfirmT=3;Snd.ui();return;} /* ketukan pertama = konfirmasi */
  bank-=price;shopConfirm=-1;
  if(it.type==='key'){rvKeys++;shopSay('Jimat Bangkit +1  (punya '+rvKeys+')');}
  else{owned[CHARS[ci].id]=1;setChar(ci);shopSay(CHARS[ci].name+' terbuka & langsung dipilih!');}
  saveEco();Snd.ready();
}
function shopKey(k){
  if(k==='Escape'||k==='Backspace'||k==='s'){closeShop();return;}
  if(k==='ArrowLeft'||k==='a'){shopSel=(shopSel+SHOP_ITEMS.length-1)%SHOP_ITEMS.length;shopConfirm=-1;Snd.ui();return;}
  if(k==='ArrowRight'||k==='d'){shopSel=(shopSel+1)%SHOP_ITEMS.length;shopConfirm=-1;Snd.ui();return;}
  if(k==='Enter'||k===' ')shopBuy(shopSel);
}
function shopPointer(px,py){
  if(inRect(px,py,SHOP_BACK)){closeShop();return;}
  for(let i=0;i<SHOP_ITEMS.length;i++){
    if(inRect(px,py,shopBtnRect(i))){shopBuy(i);return;}
    if(inRect(px,py,{x:shopX(i),y:SHOP_CARD.y,w:SHOP_CARD.w,h:SHOP_CARD.h})){if(shopSel!==i){shopSel=i;shopConfirm=-1;Snd.ui();}return;}
  }
}
function drawLock(x,y,s=1){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.strokeStyle='#ffd5f0';ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(0,-4,6.5,Math.PI,0);ctx.lineTo(6.5,2);ctx.moveTo(-6.5,-4);ctx.lineTo(-6.5,2);ctx.stroke();
  ctx.fillStyle='#ffd5f0';ctx.beginPath();ctx.roundRect(-10,1,20,14,3);ctx.fill();
  ctx.fillStyle='#2a1160';ctx.beginPath();ctx.arc(0,7,2.4,0,TAU);ctx.fill();ctx.fillRect(-1,7,2,4.5);
  ctx.restore();
}
function drawCharm(x,y,s=1){ /* Jimat Bangkit (omamori): kantong merah-emas bertali */
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.lineJoin='round';
  ctx.strokeStyle='#ffd86b';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,-19,6,Math.PI,0);ctx.stroke();
  const g=ctx.createLinearGradient(0,-17,0,17);g.addColorStop(0,'#ff6f80');g.addColorStop(1,'#bf2040');
  ctx.beginPath();ctx.roundRect(-12,-17,24,34,5);ctx.fillStyle=g;ctx.fill();ctx.lineWidth=2.2;ctx.strokeStyle='#ffd86b';ctx.stroke();
  ctx.fillStyle='#ffd86b';ctx.beginPath();ctx.roundRect(-12,-17,24,7,[5,5,0,0]);ctx.fill();
  ctx.fillStyle='#fff1b8';ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(6.5,2.5);ctx.lineTo(0,10);ctx.lineTo(-6.5,2.5);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#ffd86b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,17);ctx.lineTo(0,23);ctx.stroke();
  ctx.fillStyle='#ffd86b';ctx.beginPath();ctx.arc(0,25.5,2.6,0,TAU);ctx.fill();
  ctx.restore();
}
function drawBtn(r,label,kind,size=18){
  const C={gold:['#ffe38a','#e8a93a','#3a1d00'],green:['#9af0b4','#3fbf7a','#04210f'],dark:['rgba(78,40,150,.95)','rgba(36,18,86,.95)','#f0e4ff'],grey:['rgba(70,60,95,.8)','rgba(46,38,70,.8)','#a89dc4']}[kind];
  ctx.save();const g=ctx.createLinearGradient(0,r.y,0,r.y+r.h);g.addColorStop(0,C[0]);g.addColorStop(1,C[1]);
  ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,14);ctx.fillStyle=g;
  if(kind==='gold'||kind==='green'){ctx.shadowColor=C[1];ctx.shadowBlur=14;}
  ctx.fill();ctx.shadowBlur=0;ctx.lineWidth=2;ctx.strokeStyle='rgba(255,255,255,.35)';ctx.stroke();ctx.restore();
  txt(label,r.x+r.w/2,r.y+r.h/2+size*.35,size,C[2],'center','800');
}
function drawEcoBar(){ /* dompet teratai + jumlah kunci */
  hudPlate(30,22,330,50,'217,166,255');
  ctx.save();lotusShape(60,57,.62,0);ctx.restore();
  txt('TERATAI',86,41,11,'#ffb6e6','left','700');txt(String(bank),86,64,24,'#fff','left','700');
  drawCharm(222,48,.6);
  txt('JIMAT',248,41,11,'#ffe9a8','left','700');txt('\u00d7 '+rvKeys,248,64,24,'#fff','left','700');
}
function drawShopButton(){
  const pulse=.5+.5*Math.sin(T*3);
  drawBtn(SHOP_BTN,'TOKO  (S)',pulse>.5?'gold':'gold',20);
}
function drawShopCard(it,i){
  const x=shopX(i),y=SHOP_CARD.y,w=SHOP_CARD.w,h=SHOP_CARD.h,sel=i===shopSel,cx=x+w/2;
  let c=null,name,sub,perks,price,acc,status;
  if(it.type==='key'){name='Jimat Bangkit';sub='Hidup kedua';acc='255,216,107';price=KEY_PRICE;
    perks=['★ Bangkit saat nyawa habis','★ Nyawa terisi, musuh disapu','★ Andalan lawan boss'];status=rvKeys>=MAX_KEYS?'full':'buy';}
  else{c=CHARS.find(ch=>ch.id===it.id);name=c.name;sub=c.sub;acc=c.acc;price=PRICE[c.id];
    perks=[c.perk,c.perk2||'','Ultimate: '+c.ultName];status=!charOk(c)?'na':isOwned(c)?'owned':'buy';}
  ctx.save();ctx.beginPath();ctx.roundRect(x,y,w,h,18);
  const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,sel?'rgba(58,28,128,.95)':'rgba(32,15,74,.88)');g.addColorStop(1,'rgba(14,6,44,.95)');
  ctx.fillStyle=g;if(sel){ctx.shadowColor=`rgba(${acc},.85)`;ctx.shadowBlur=24;}ctx.fill();ctx.shadowBlur=0;
  ctx.lineWidth=sel?3:1.5;ctx.strokeStyle=sel?`rgba(${acc},.95)`:'rgba(255,255,255,.25)';ctx.stroke();ctx.restore();
  /* ikon */
  const py=y+86;
  if(it.type==='key'){
    ctx.save();ctx.globalCompositeOperation='lighter';const gl=ctx.createRadialGradient(cx,py,6,cx,py,70);gl.addColorStop(0,'rgba(255,216,107,.55)');gl.addColorStop(1,'rgba(255,216,107,0)');ctx.fillStyle=gl;ctx.fillRect(cx-80,py-80,160,160);ctx.restore();
    ctx.save();ctx.translate(cx,py);ctx.rotate(Math.sin(T*2)*.07);drawCharm(0,0,2.1);ctx.restore();
  }else{
    ctx.save();ctx.shadowColor=`rgba(${acc},.7)`;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(cx,py,58,0,TAU);ctx.fillStyle='#1a0a40';ctx.fill();ctx.restore();
    ctx.save();ctx.beginPath();ctx.arc(cx,py,54,0,TAU);ctx.clip();
    if(c.por)ctx.drawImage(c.por,cx-54,py-54,108,108);else{ctx.fillStyle='#6a3cc0';ctx.fillRect(cx-54,py-54,108,108);txt(name[0],cx,py+14,44,'#fff','center','800');}
    if(status==='owned'){ctx.fillStyle='rgba(8,3,28,.35)';ctx.fillRect(cx-54,py-54,108,108);}
    ctx.restore();
    ctx.lineWidth=3;ctx.strokeStyle=`rgba(${acc},.9)`;ctx.beginPath();ctx.arc(cx,py,57,0,TAU);ctx.stroke();
  }
  txt(name,cx,y+176,26,'#fff','center','800');
  txt(sub,cx,y+198,14,`rgb(${acc})`,'center','700');
  perks.forEach((t,k)=>{if(t)txt(t,cx,y+228+k*22,13,k===2&&it.type==='char'?'#bba6ee':'#ffe9a8','center','600');});
  if(it.type==='key')txt('Kamu punya: '+rvKeys,cx,y+300,14,'#ffd5f0','center','700');
  /* harga + tombol */
  const br=shopBtnRect(i),afford=bank>=price;
  if(status!=='full'){ctx.save();if(status==='owned')ctx.globalAlpha=.5;lotusShape(cx-38,y+h-85,.5,0);ctx.restore();txt(String(price),cx-18,y+h-81,22,status==='owned'?'#a89dc4':afford?'#ffe9a8':'#ff9aa8','left','800');}
  if(status==='owned')drawBtn(br,'DIMILIKI  ✓','green',17);
  else if(status==='full')drawBtn(br,'JIMAT PENUH','grey',17);
  else if(status==='na')drawBtn(br,'BELUM TERSEDIA','grey',15);
  else if(shopConfirm===i)drawBtn(br,'YAKIN? KETUK LAGI','green',16);
  else if(!afford)drawBtn(br,'KURANG '+(price-bank),'grey',17);
  else drawBtn(br,'BELI','gold',20);
}
function drawShop(){
  ctx.fillStyle='rgba(10,3,35,.88)';ctx.fillRect(0,0,W,H);
  ctx.save();ctx.shadowColor='#ff5fd0';ctx.shadowBlur=26;txt('TOKO',W/2,84,60,'#ffd5f0','center','800');ctx.restore();
  txt('Belanja dengan teratai yang kamu kumpulkan saat berlari',W/2,118,17,'#c8a8ff','center','500');
  drawEcoBar();
  SHOP_ITEMS.forEach((it,i)=>drawShopCard(it,i));
  if(shopMsgT>0){ctx.save();ctx.globalAlpha=Math.min(1,shopMsgT*2);txt(shopMsg,W/2,618,20,'#ffe9a8','center','700');ctx.restore();}
  drawBtn(SHOP_BACK,'◀  KEMBALI  (Esc)','dark',17);
  txt('← →  pilih   •   Enter / Spasi  beli',W-24,H-14,12,'#9d8bd0','right','500');
}

/* ----- Kunci Bangkit: saat nyawa habis, tawarkan bangkit (pakai 1 kunci) ----- */
const reviveReady=()=>RV_TIME-rv_t>.6; /* jeda singkat supaya tombol lompat/serang tidak langsung memakai kunci */
function startRevive(){state='revive';rv_t=RV_TIME;Snd.warn();Snd.duck(true);flash=.3;flashC='255,60,120';}
function giveUp(){if(state!=='revive')return;gameOver();}
function reviveNow(){
  if(state!=='revive'||rvKeys<=0)return;
  rvKeys--;saveEco();
  P.hp=Math.min(P.max,Math.max(3,Math.ceil(P.max/2))); /* nyawa terisi setengah (minimal 3) */
  P.inv=3;P.hurt=0;P.ultT=0;P.vy=0;P.y=GY;P.ground=true;P.jumps=0;P.glideT=0;P.atk=0;P.atkCd=0;
  if(CH.shield){P.shOn=true;P.shT=0;P.shAge=0;}
  for(const e of enemies)kill(e,true);queue=[]; /* musuh & serangan di layar disapu bersih */
  flash=.7;flashC='255,240,170';Snd.ready();Snd.duck(false);
  ring(P.x,P.y-68,520,'255,226,140',.9,6);ring(P.x,P.y-68,300,'255,255,255',.7,4);burst(P.x,P.y-68,40,'255,226,140',520,1);
  ftext(P.x+10,P.y-210,'BANGKIT!','255,230,140');
  state='play';
}
function reviveKey(k){if(!reviveReady())return;if(k==='Enter'||k===' '||k==='y')reviveNow();else if(k==='Escape'||k==='n')giveUp();}
function revivePointer(px,py){if(!reviveReady())return;if(inRect(px,py,RV_YES))reviveNow();else if(inRect(px,py,RV_NO))giveUp();}
function drawRevive(){
  const age=RV_TIME-rv_t,a=Math.min(1,age*4);
  ctx.fillStyle=`rgba(10,3,35,${.6*a})`;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.globalAlpha=a;ctx.translate(0,(1-a)*20);
  panel(W/2-320,150,640,350,26);
  ctx.save();ctx.shadowColor='#ffd86b';ctx.shadowBlur=26;txt('BANGKIT LAGI?',W/2,222,56,'#ffe08a','center','800');ctx.restore();
  ctx.save();ctx.translate(W/2-160,276);ctx.rotate(Math.sin(T*3)*.08);drawCharm(0,0,1.5);ctx.restore();
  txt('Jimat Bangkit  \u00d7 '+rvKeys,W/2-90,286,28,'#fff','left','700');
  txt('Nyawa terisi lagi & musuh di layar disapu bersih',W/2,334,18,'#ffd5f0','center','500');
  const bw=520,bx=W/2-bw/2,by=352,f=clamp(rv_t/RV_TIME,0,1);
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.roundRect(bx,by,bw,10,5);ctx.fill();
  ctx.fillStyle=f>.35?'#ffd86b':'#ff6a8a';ctx.beginPath();ctx.roundRect(bx,by,Math.max(8,bw*f),10,5);ctx.fill();
  txt(String(Math.ceil(rv_t)),bx+bw+22,by+11,20,'#fff','center','800');
  const ok=reviveReady();
  drawBtn(RV_YES,'GUNAKAN JIMAT',ok?'gold':'grey',20);drawBtn(RV_NO,'MENYERAH',ok?'dark':'grey',20);
  txt('Enter / Spasi  =  bangkit        Esc  =  menyerah',W/2,482,13,'#bba6ee','center','600');
  ctx.restore();
}

/* ================= LOOP ================= */
function render(){
  ctx.save();
  drawScenery();
  if(stage===7){
    drawDawnHazards();drawDawnLotus();drawDawnMount();
  }else{
    if(state==='play'||state==='over'||state==='pause'||state==='win'||state==='revive'){drawLotus();for(const e of enemies)drawEnemy(e);drawBoss();}
    drawFog3();
    if(state==='title'){ctx.fillStyle='rgba(10,3,35,.45)';ctx.fillRect(0,0,W,H);} /* peredam latar judul sebelum gambar karakter */
    if(state!=='load'&&state!=='shop')drawPlayer();
    drawTFan();
  }
  drawFx();
  ctx.restore();
  vignette();
  if(fade>0){ctx.fillStyle=`rgba(10,3,35,${Math.min(1,fade)})`;ctx.fillRect(0,0,W,H);}
  if(flash>0){ctx.fillStyle=`rgba(${flashC},${flash*.2})`;ctx.fillRect(0,0,W,H);}
  if(state==='title')title();
  else if(state==='shop')drawShop();
  else{
    if(stage===7)drawDawnOverlay();
    drawTransition();drawHud();
    if(stage!==7)drawSkillButton();
    if(state==='pause')pauseScreen();
    if(state==='over')overScreen();
    if(state==='revive')drawRevive();
    if(state==='win')winScreen();
    charHint();
  }
  if(Snd.muted)txt('🔇',W-30,H-24,22,'#fff','center','400');
}
let last=performance.now();
/* slow-motion saat ulti Raika: pelan waktu memutar kipas, hampir berhenti sesaat ketika dihembuskan, lalu kembali normal */
let tScale=1;
function ultTimeTarget(){
  if(state!=='play'||!CH.ultAnim||!rkBlast||P.ultT<=0)return 1;
  const el=CH.ultDur-P.ultT;
  return el<RK_TB?.55:el<RK_TB+.14?.3:1;}
function loop(now){const dt=Math.min(.033,(now-last)/1000);last=now;T+=dt;
  {const tg=ultTimeTarget();tScale+=(tg-tScale)*Math.min(1,dt*(tg<tScale?14:6));if(Math.abs(tg-tScale)<.003)tScale=tg;}
  if(state==='load'){ctx.fillStyle='#0a0420';ctx.fillRect(0,0,W,H);txt('Memuat aset…',W/2,H/2,28,'#ffd5f0','center','600');}
  else{update(dt*tScale);render();}
  requestAnimationFrame(loop);}
requestAnimationFrame(loop);

/* tangkapan galat global supaya Console bersih dari crash diam-diam */
addEventListener('error',e=>console.warn('Galat:',e.message));

Promise.all([loadImg('assets/forest-waterfall-pond.webp'),loadImg('assets/kagura-sprite-sheet.webp'),loadImg('assets/haunted-shrine-night.jpg'),loadImg('assets/bamboo-mist-morning.jpg'),loadImg('assets/level3-enemies.webp'),loadImg('assets/frozen-kingdom-aurora.webp'),loadImg('assets/level4-enemies.webp'),loadImg('assets/kagura-run-8frame.webp'),loadImg('assets/kagura-run-matched.webp'),loadImg('assets/lava-torii-inferno.jpg'),loadImg('assets/level5-enemies.webp'),loadImg('assets/kagura-portrait.webp'),loadImg('assets/hoshi-run-8frame.webp'),loadImg('assets/hoshi-sprite-sheet.webp'),loadImg('assets/hoshi-portrait.webp'),loadImg('assets/hoshi-ult-fx.webp'),loadImg('assets/raika-run-8frame.webp'),loadImg('assets/raika-sprite-sheet.webp'),loadImg('assets/raika-portrait.webp'),loadImg('assets/raika-ult-fx.webp'),loadImg('assets/hoshi-run-nostaff.webp'),loadImg('assets/hoshi-run-glow.webp'),loadImg('assets/hoshi-sprite-nostaff.webp'),loadImg('assets/hoshi-sprite-glow.webp'),loadImg('assets/hoshi-staff.webp'),loadImg('assets/tanuki-run-8frame.webp'),loadImg('assets/tanuki-sprite-sheet.webp'),loadImg('assets/tanuki-portrait.webp'),loadImg('assets/tanuki-ult-fx.webp'),loadImg('assets/tanuki-shield.webp'),loadImg('assets/tanuki-wave.webp'),loadImg('assets/tanuki-wave-thin.webp'),loadImg('assets/hoshi-beam.webp'),loadImg('assets/raika-ult-sheet.webp'),loadImg('assets/raika-blast.webp'),loadImg('assets/raika-vortex.webp'),
  loadImg('assets/pure-dark-background.webp'),loadImg('assets/pure-dark-witch.webp'),
  loadImg('assets/pure-light-taman-fajar.webp'),loadImg('assets/pure-light-naga-fajar.webp'),
  loadImg('assets/pure-light-kuil-saat-fajar.webp'),loadImg('assets/kagura-ult-vortex.webp'),
  loadImg('assets/level1-koi.webp'),loadImg('assets/level1-puffer.webp'),loadImg('assets/level1-crab.webp'),loadImg('assets/level1-pari-biru-v36.webp'),
  ...Object.values(ETYPES).filter(type=>type.art).map(type=>loadImg('assets/pure-dark-'+type.art+'.webp'))
]).then(([bg,sp,bg2,bg3,en3,bg4,en4,run,matched,bg5,en5,por,hrun,hspr,hpor,hult,rrun,rspr,rpor,rult,hrc,hrg,hsc,hsg,hst,trun,tspr,tpor,tult,tshd,twv,twt,hbm,rus,rbl,rvx,bg6,witch,dawnBg,dragon,dawnShrine,kaguraVortex,koi,puffer,crab,ray,...darkSprites])=>{
  A.bg6=bg6;A.witch=witch;A.witchRig=witch?buildWitchRig(witch):null;A.dawn=dawnBg;A.dragon=dragon;A.dawnShrine=dawnShrine;A.kaguraVortex=kaguraVortex;
  Object.values(ETYPES).filter(type=>type.art).forEach((type,index)=>{type.img=darkSprites[index];});
  POND_FISH.koi.img=koi;POND_FISH.puffer.img=puffer;POND_FISH.ray.img=ray;
  A.crabWalk=crab?buildCrabWalk(crab):null;
 // muat sprite lari terpisah
  A.run=matched&&matched.width===458*8&&matched.height===360?matched:run&&run.width===458*8&&run.height===360?run:null; // ukuran salah juga memakai cadangan
  A.bg=bg;A.spr=sp;A.bg2=bg2;A.bg3=bg3;A.en3=en3;A.bg4=bg4;A.en4=en4;A.bg5=bg5;A.en5=en5;A.por=por;if(sp){{const n=Math.round(sp.width/458);SP.n=(n>6&&Math.abs(sp.width-n*458)<2)?n:6;}SP.cw=sp.width/SP.n;SP.ch=sp.height;}
  /* tangkapan ulang bila sprite tidak valid */
  if(sp&&(SP.cw<10||SP.ch<10))A.spr=null;
  /* simpan aset tiap karakter, lalu pakai karakter pilihan terakhir */
  CHARS[0].run=A.run;CHARS[0].spr=A.spr;CHARS[0].por=A.por;
  CHARS[1].run=hrun&&hrun.width===458*8&&hrun.height===360?hrun:null;CHARS[1].spr=hspr&&hspr.width===458*6&&hspr.height===360?hspr:null;CHARS[1].por=hpor;CHARS[1].ultfx=hult;CHARS[1].beamImg=hbm&&hbm.width===358&&hbm.height===1445?hbm:null;if(CHARS[1].beamImg)CHARS[1].ultDur=3.2;
  if(!(CHARS[1].run&&CHARS[1].spr))CHARS[1].run=CHARS[1].spr=null; /* karakter dipakai hanya bila asetnya lengkap */
  /* Hoshi dengan tongkat terpisah: dipakai hanya bila kelima aset valid; kalau tidak, sprite lama tetap dipakai */
  CHARS[1].stf=(hrc&&hrg&&hsc&&hsg&&hst&&hrc.width===458*8&&hrc.height===360&&hrg.width===458*8&&hsc.width===458*6&&hsg.width===458*6&&CHARS[1].run&&CHARS[1].spr)?{runC:hrc,runG:hrg,sprC:hsc,sprG:hsg,atlas:hst}:null;
  CHARS[2].run=rrun&&rrun.width===458*8&&rrun.height===360?rrun:null;CHARS[2].spr=rspr&&rspr.width===458*6&&rspr.height===360?rspr:null;CHARS[2].por=rpor;CHARS[2].ultfx=rult;CHARS[2].vortex=rvx&&rvx.width>0?rvx:null;CHARS[2].ultAnim=(rus&&rus.width===458*5&&rus.height===420&&rbl&&rbl.width===1613)?{sheet:rus,blast:rbl}:null;if(CHARS[2].ultAnim)CHARS[2].ultDur=2.1;
  if(!(CHARS[2].run&&CHARS[2].spr))CHARS[2].run=CHARS[2].spr=null; /* Raika dipakai hanya bila asetnya lengkap */
  CHARS[3].run=trun&&trun.width===458*8&&trun.height===360?trun:null;CHARS[3].spr=tspr&&(tspr.width===458*6||tspr.width===458*9)&&tspr.height===360?tspr:null;CHARS[3].por=tpor;CHARS[3].ultfx=tult;CHARS[3].shieldImg=tshd&&tshd.width>0?tshd:null;CHARS[3].waveImg=twv&&twv.width>0?twv:null;CHARS[3].waveThin=twt&&twt.width>0?twt:null;
  if(!(CHARS[3].run&&CHARS[3].spr))CHARS[3].run=CHARS[3].spr=null; /* Tanuki dipakai hanya bila asetnya lengkap */
  {let sv='kagura';try{sv=localStorage.getItem('kagura_char')||'kagura';}catch(e){}const si=CHARS.findIndex(c=>c.id===sv);setChar(si>=0&&charOk(CHARS[si])&&isOwned(CHARS[si])?si:0);}
  try{buildRoadTiles();}catch(e){console.warn('buildRoadTiles gagal:',e);}
  reset();state='title';spd=190;fade=1;
});
})();
