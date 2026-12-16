(()=>{
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d');const W=1200,H=525,ground=455;
const $=id=>document.getElementById(id);let duckHeld=false,state='menu',selected='male',score=0,coins=0,distance=0,speed=4,lives=3,hitCooldown=0,frame=0,spawn=0,nextSpawnGap=420,obstacles=[],coinItems=[],particles=[],worldTime=0,themeIndex=0,themeBlend=0,oldTheme=0,best=Number(localStorage.getItem('runboundBest')||0),last=0,wallet=Number(localStorage.getItem('runboundWallet')||0),powerups=[],activePower=null,powerTimer=0,runShield=false,runMagnet=false,runSlow=false,missionCoins=0,missionDistance=0,missionDodges=0,recentObstacleTypes=[];
const themes=[{name:'PERUMAHAN',icon:'🏠',scene:'houses',sky1:'#f7c58f',sky2:'#ffe9c2',hill:'#a8c98a',far:'#c8d9a5',ground:'#66845b',line:'#e9d99b',tree:'#4d8b61'},{name:'SEKOLAH',icon:'🏫',scene:'school',sky1:'#a9d8f4',sky2:'#e8f6ff',hill:'#83bd9b',far:'#b7d9b4',ground:'#66866b',line:'#f3e6a8',tree:'#43835d'},{name:'LAPANGAN',icon:'⚽',scene:'field',sky1:'#9bd9f5',sky2:'#e7f8ff',hill:'#8bc77f',far:'#b8df91',ground:'#4e9958',line:'#d9ef9e',tree:'#478b53'},{name:'TAMAN',icon:'🌳',scene:'park',sky1:'#b4e3d0',sky2:'#f0f6c9',hill:'#83c28e',far:'#c4dfa0',ground:'#4f8658',line:'#e7e3a0',tree:'#347b54'}];
const dayPhases=[{name:'PAGI',sky1:'#f6bd91',sky2:'#ffe9c8',sun:'#ffd17b',shade:0},{name:'SIANG',sky1:'#72c9f2',sky2:'#e3f7ff',sun:'#fff2a6',shade:0},{name:'MALAM',sky1:'#182747',sky2:'#394c73',sun:'#f1edcf',shade:.34}];

// Background artwork supplied for RUNBOUND: exact scene references.
const bg_houses=new Image();bg_houses.src='assets/images/image_01.webp';
const bg_school=new Image();bg_school.src='assets/images/image_02.webp';
const bg_field=new Image();bg_field.src='assets/images/image_03.webp';
const bg_park=new Image();bg_park.src='assets/images/image_04.webp';
const sceneBackgrounds=[bg_houses,bg_school,bg_field,bg_park];
function hexMix(a,b,t){const pa=[1,3,5].map(i=>parseInt(a.slice(i,i+2),16)),pb=[1,3,5].map(i=>parseInt(b.slice(i,i+2),16));return '#'+pa.map((v,i)=>Math.round(v+(pb[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function currentDayPalette(){const span=180,phase=Math.floor(distance/span)%3,next=(phase+1)%3,t=(distance%span)/span,a=dayPhases[phase],b=dayPhases[next];return {name:a.name,sky1:hexMix(a.sky1,b.sky1,t),sky2:hexMix(a.sky2,b.sky2,t),sun:hexMix(a.sun,b.sun,t),shade:a.shade+(b.shade-a.shade)*t,phase}}
const chars={runner1:{skin:'#e9b98f',hair:'#49352d',shirt:'#ef875b',pants:'#344b70',shoe:'#f7f2e9'},runner2:{skin:'#b97852',hair:'#29202a',shirt:'#7b9ed6',pants:'#3c526e',shoe:'#fff1d8'},runner3:{skin:'#70452f',hair:'#211b19',shirt:'#69b6a5',pants:'#343d58',shoe:'#f4eee2'}};
const runnerSprites={run1:new Image(),run2:new Image(),run3:new Image(),run4:new Image(),run5:new Image(),run6:new Image(),jump:new Image(),duck:new Image()};
runnerSprites.run1.src='assets/images/image_05.png';
runnerSprites.run2.src='assets/images/image_06.png';
runnerSprites.run3.src='assets/images/image_07.png';
runnerSprites.run4.src='assets/images/image_08.png';
runnerSprites.run5.src='assets/images/image_09.png';
runnerSprites.run6.src='assets/images/image_10.png';
runnerSprites.jump.src='assets/images/image_11.png';
runnerSprites.duck.src='assets/images/image_12.png';


const femaleSprites={};
femaleSprites.run1=new Image();femaleSprites.run1.src='assets/images/image_13.png';
femaleSprites.run2=new Image();femaleSprites.run2.src='assets/images/image_14.png';
femaleSprites.run3=new Image();femaleSprites.run3.src='assets/images/image_15.png';
femaleSprites.run4=new Image();femaleSprites.run4.src='assets/images/image_16.png';
femaleSprites.run5=new Image();femaleSprites.run5.src='assets/images/image_17.png';
femaleSprites.jump=new Image();femaleSprites.jump.src='assets/images/image_18.png';
femaleSprites.duck=new Image();femaleSprites.duck.src='assets/images/image_19.png';

function rounded(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function drawBackground(idx,alpha=1){
 const day=currentDayPalette(),img=sceneBackgrounds[idx];
 ctx.save();ctx.globalAlpha=alpha;
 ctx.fillStyle='#9ed9ee';ctx.fillRect(0,0,W,H);
 if(img&&img.complete&&img.naturalWidth){
   // Forward-only parallax: repeat the artwork in its original orientation.
   // The scene never flips direction, so buildings/trees do not appear to move backwards.
   const tileW=Math.max(W*1.65,1900);
   const tileH=tileW*(img.naturalHeight/img.naturalWidth);
   const y=(H-tileH)*.58;
   const travel=(worldTime*.24)%(tileW);
   const firstX=-travel;
   for(let tile=0;tile<3;tile++){
     const x=firstX+tile*tileW;
     ctx.drawImage(img,x,y,tileW,tileH);
   }
 }
 // A continuous playable road/path across all four locations, aligned to the runner's ground.
 // Each scene gets a surface treatment that fits its setting while keeping the same gameplay lane.
 const roadPalette=[
   {top:'#69747b',surface:'#777f87',edge:'#d5d9d8',dash:'#c7cccf'}, // neighborhood asphalt
   {top:'#8c795d',surface:'#9c896c',edge:'#e6d6b5',dash:'#f1e4c8'}, // school access path
   {top:'#477d37',surface:'#579344',edge:'#d9e7a0',dash:'#e9f0bb'}, // field running track
   {top:'#b69a69',surface:'#c8ad7b',edge:'#ead9ae',dash:'#f5e9c9'}  // park path
 ];
 const rp=roadPalette[idx%roadPalette.length];
 ctx.globalAlpha=alpha;
 ctx.fillStyle=rp.top;ctx.fillRect(0,ground-8,W,8);
 ctx.fillStyle=rp.surface;ctx.fillRect(0,ground,W,H-ground);
 ctx.fillStyle=rp.edge;ctx.fillRect(0,ground-8,W,3);
 ctx.fillRect(0,ground+5,W,2);
 // Moving lane markers make the road read as a path the runner is travelling along.
 const dashOffset=(worldTime*.9)%190;
 ctx.fillStyle=rp.dash;
 for(let dx=-dashOffset;dx<W+120;dx+=190){
   ctx.fillRect(dx,ground+Math.min(54,(H-ground)*.42),82,5);
 }
 // Subtle roadside texture scrolling in the opposite layer for a sense of speed.
 ctx.fillStyle='rgba(255,255,255,.12)';
 for(let dx=-((worldTime*.55)%125);dx<W+40;dx+=125){
   ctx.fillRect(dx,ground+14,24,2);
 }
 // Smooth day/night tint overlays the moving scene without replacing its artwork.
 if(day.shade>0){
   ctx.globalAlpha=alpha*day.shade;
   ctx.fillStyle='#101b3c';ctx.fillRect(0,0,W,H);
 }
 const phaseProgress=(distance%180)/180;
 const phase=Math.floor(distance/180)%3;
 let wash='rgba(255,177,112,.08)';
 if(phase===1)wash='rgba(120,205,255,.035)';
 if(phase===2)wash='rgba(20,35,75,.10)';
 ctx.globalAlpha=alpha*(.25+.75*Math.sin(phaseProgress*Math.PI));
 ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
 if(day.shade>.12){
   ctx.globalAlpha=alpha*Math.min(.85,(day.shade-.12)*2.8);
   ctx.fillStyle='rgba(255,255,230,.9)';
   for(let i=0;i<24;i++){const sx=(i*173+31)%W,sy=24+(i*47)%145;ctx.fillRect(sx,sy,2.2,2.2)}
 }
 ctx.restore();
}
function drawRunner(){
  const airborne=player.jumpY>0, ducking=player.duck;
  const sprites=selected==='female'?femaleSprites:runnerSprites;
  const runFrames=selected==='female'
    ?[sprites.run1,sprites.run2,sprites.run3,sprites.run4,sprites.run5]
    :[sprites.run1,sprites.run2,sprites.run3,sprites.run4,sprites.run5,sprites.run6];
  const sprite=ducking?sprites.duck:(airborne?sprites.jump:runFrames[Math.floor(frame/6)%runFrames.length]);
  const h=ducking?92:airborne?122:124;
  const aspect=(sprite.naturalWidth||100)/(sprite.naturalHeight||150);
  const w=h*aspect;
  const x=116, y=ground-h-player.jumpY+(airborne?0:Math.sin(frame*.22)*1.2);
  ctx.save();
  ctx.globalAlpha=airborne?.16:.18;
  ctx.fillStyle='#263044';ctx.beginPath();ctx.ellipse(164,ground+3,ducking?34:31,6,0,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;
  if(sprite.complete&&sprite.naturalWidth)ctx.drawImage(sprite,x,y,w,h);
  else {ctx.fillStyle='#318bd0';ctx.fillRect(145,ground-80,42,65);}
  ctx.restore();
}

let player={jumpY:0,vy:0,onGround:true,duck:false,duckTimer:0};
function drawObstacle(o){
  ctx.save();const x=o.x;
  if(o.type==='rock'){
    // Batu besar dengan permukaan bersegi dan retakan.
    ctx.fillStyle='#697586';ctx.beginPath();ctx.moveTo(x+4,ground);ctx.lineTo(x+2,ground-22);ctx.lineTo(x+17,ground-48);ctx.lineTo(x+42,ground-62);ctx.lineTo(x+68,ground-51);ctx.lineTo(x+o.w-2,ground-20);ctx.lineTo(x+o.w-5,ground);ctx.closePath();ctx.fill();
    ctx.fillStyle='#aeb9c6';ctx.beginPath();ctx.moveTo(x+18,ground-28);ctx.lineTo(x+31,ground-48);ctx.lineTo(x+49,ground-51);ctx.lineTo(x+39,ground-31);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#4d5868';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+48,ground-25);ctx.lineTo(x+57,ground-34);ctx.lineTo(x+54,ground-42);ctx.stroke();
  }else if(o.type==='thorn'){
    // Tanaman berduri dengan alas datar yang menempel rata pada permukaan jalur.
    ctx.fillStyle='#286747';ctx.beginPath();ctx.moveTo(x+3,ground-5);ctx.lineTo(x+3,ground-15);ctx.lineTo(x+o.w-3,ground-15);ctx.lineTo(x+o.w-3,ground-5);ctx.closePath();ctx.fill();
    ctx.fillStyle='#347e58';ctx.fillRect(x+5,ground-14,o.w-10,9);
    for(let i=0;i<5;i++){let bx=x+7+i*14;let tipY=ground-(i%2?48:43);ctx.fillStyle=i%2?'#55a96b':'#3c915d';ctx.beginPath();ctx.moveTo(bx,ground-12);ctx.quadraticCurveTo(bx-8,ground-31,bx+2,tipY);ctx.quadraticCurveTo(bx+14,ground-31,bx+8,ground-12);ctx.closePath();ctx.fill();ctx.fillStyle='#d8e8c5';ctx.beginPath();ctx.moveTo(bx+2,tipY+5);ctx.lineTo(bx-2,tipY-5);ctx.lineTo(bx+7,tipY+2);ctx.closePath();ctx.fill();}
    ctx.fillStyle='#8bcf83';ctx.fillRect(x+7,ground-7,o.w-14,2);
  }else if(o.type==='bird'){
    // Burung terbang mendatar ke arah karakter; paruh menghadap ke kiri, sayap mengepak, dan lajunya sedikit lebih cepat.
    const bob=Math.sin(frame*.16+o.phase)*4, flap=Math.sin(frame*.48+o.phase)*17, by=ground-62+bob;
    ctx.translate(x+o.w/2,by);ctx.scale(-1,1);ctx.fillStyle='#4b5369';ctx.beginPath();ctx.ellipse(0,0,25,15,-.08,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#68758c';ctx.beginPath();ctx.ellipse(-5,-5,17,8,-.25,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#59677d';ctx.beginPath();ctx.moveTo(-5,-3);ctx.quadraticCurveTo(-18,-flap,-31,-22-flap*.35);ctx.quadraticCurveTo(-23,4,-5,7);ctx.fill();
    ctx.beginPath();ctx.moveTo(3,-3);ctx.quadraticCurveTo(18,-flap,31,-22-flap*.35);ctx.quadraticCurveTo(23,5,3,7);ctx.fill();
    ctx.fillStyle='#f3b74e';ctx.beginPath();ctx.moveTo(22,0);ctx.lineTo(35,5);ctx.lineTo(22,9);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(13,-6,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1d2738';ctx.beginPath();ctx.arc(14,-6,2,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d99b48';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-5,13);ctx.lineTo(-8,20);ctx.moveTo(5,13);ctx.lineTo(3,20);ctx.stroke();
  }else if(o.type==='wood'){
    // Penghalang kayu seperti bingkai jalan dengan ruang kosong di tengah untuk dilewati sambil menunduk.
    rounded(x,ground-108,o.w,20,7,'#93603a');rounded(x+5,ground-104,o.w-10,5,3,'#c58a53');
    rounded(x+5,ground-88,11,88,4,'#80512f');rounded(x+o.w-16,ground-88,11,88,4,'#80512f');
    ctx.strokeStyle='#d6a06a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x+8,ground-81);ctx.lineTo(x+8,ground-9);ctx.moveTo(x+o.w-13,ground-81);ctx.lineTo(x+o.w-13,ground-9);ctx.stroke();
    ctx.fillStyle='#5b3a25';ctx.beginPath();ctx.arc(x+o.w/2,ground-104,3,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawCoin(c){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.sin(frame*.12+c.phase)*.22);ctx.fillStyle='#f7b936';ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.fill();ctx.strokeStyle='#fff0a3';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,7,0,7);ctx.stroke();ctx.fillStyle='#fff1b4';ctx.fillRect(-2,-5,4,10);ctx.restore()}
function drawPowerup(p){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle=p.type==='magnet'?'#78c9ef':p.type==='shield'?'#8ed9ad':'#b59be8';ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.fill();ctx.font='bold 19px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.type==='magnet'?'🧲':p.type==='shield'?'🛡️':'⏳',0,1);ctx.restore()}

let musicOn=true,audioCtx=null,musicTimer=null,musicStep=0;
const tune=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46,523.25,659.25,783.99,1046.5,880,783.99,659.25,587.33];
function playNote(freq,when,duration){
  if(!audioCtx||!musicOn)return;
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
  osc.type='triangle';osc.frequency.setValueAtTime(freq,when);
  gain.gain.setValueAtTime(.0001,when);gain.gain.linearRampToValueAtTime(.035,when+.025);
  gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
  osc.connect(gain);gain.connect(audioCtx.destination);osc.start(when);osc.stop(when+duration+.02);
}
function startMusic(){
  if(!musicOn)return;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume();
  if(musicTimer)return;
  musicTimer=setInterval(()=>{if(!musicOn||state==='menu')return;const now=audioCtx.currentTime;playNote(tune[musicStep%tune.length],now,.19);if(musicStep%4===0)playNote(tune[(musicStep+4)%tune.length]/2,now,.34);musicStep++;},220);
}
function stopMusic(){
  if(musicTimer){clearInterval(musicTimer);musicTimer=null}
  // Silence any note tails immediately when a run ends or music is switched off.
  if(audioCtx&&audioCtx.state!=='closed'){
    try{audioCtx.suspend()}catch(e){}
  }
}

function updateWallet(){localStorage.setItem('runboundWallet',wallet);$('wallet').textContent=wallet;$('shopWallet').textContent=wallet}
function missionHTML(){let d=Number(localStorage.getItem('missionDay')||0),today=Math.floor(Date.now()/86400000);if(d!==today){localStorage.setItem('missionDay',today);localStorage.setItem('missionClaim','0')}let claim=localStorage.getItem('missionClaim')==='1';$('missionList').innerHTML='<div class="mission"><span>🪙 Kumpulkan 20 koin dalam satu run</span><b>'+(missionCoins>=20?'SELESAI':'0/20')+'</b></div><div class="mission"><span>🏃 Tempuh jarak 500 meter</span><b>'+(missionDistance>=500?'SELESAI':'0/500')+'</b></div><div class="mission"><span>✨ Lewati 10 rintangan</span><b>'+(missionDodges>=10?'SELESAI':'0/10')+'</b></div><p style="font-size:11px">Misi diperbarui setiap hari. Hadiah misi: 30 koin per tantangan (klaim saat selesai run).</p>'}
function randomSpawnGap(){
  // Early run is deliberately gentler: fewer close obstacle sequences.
  const r=Math.random();
  if(distance<450)return r<.55?560+Math.random()*110:680+Math.random()*130;
  if(distance<1000)return r<.25?420+Math.random()*70:r<.7?520+Math.random()*90:650+Math.random()*110;
  return r<.25?380+Math.random()*80:r<.7?470+Math.random()*100:590+Math.random()*130;
}
function makeObstacle(x){
  const allTypes=['rock','thorn','bird','wood'];
  // Hindari tipe yang sama terus-menerus; sesekali pengulangan tetap dimungkinkan.
  const pool=Math.random()<.18?allTypes:allTypes.filter(t=>!recentObstacleTypes.includes(t));
  const type=pool[Math.floor(Math.random()*pool.length)];
  recentObstacleTypes.push(type);
  if(recentObstacleTypes.length>2)recentObstacleTypes.shift();
  const w=type==='wood'?92:type==='bird'?72:type==='rock'?72:76;
  const h=type==='rock'?62:type==='thorn'?48:type==='bird'?30:116;
  obstacles.push({type,x,w,h,y:ground-h,phase:Math.random()*Math.PI*2,dive:0,passed:false});
  return type;
}
function spawnPattern(){
  // Satu rintangan per kelompok; jarak antarkelompok diacak seperti versi sebelumnya.
  const obstacleX=W+30;
  const firstType=makeObstacle(obstacleX);
  if(firstType==='rock'){
    // Koin membentuk setengah lingkaran lebar di atas batu.
    // Lengkungan dibuat lebih melebar ke kiri-kanan dan lebih dekat ke batu.
    const coinCount=9;
    const arcRadiusX=104;
    const arcRadiusY=55;
    const arcCenterX=obstacleX+36;
    const arcCenterY=ground-92;
    for(let i=0;i<coinCount;i++){
      const angle=Math.PI+(Math.PI*i)/(coinCount-1);
      coinItems.push({
        x:arcCenterX+Math.cos(angle)*arcRadiusX,
        y:arcCenterY+Math.sin(angle)*arcRadiusY,
        phase:Math.random()*6,
        got:false
      });
    }
  }else{
    let count=Math.random()>.55?5:Math.random()>.25?4:3;
    let startX=W+120;
    for(let i=0;i<count;i++){
      let cy=ground-58;
      if(firstType==='wood'||firstType==='bird')cy=ground-32;
      coinItems.push({x:startX+i*43,y:cy,phase:Math.random()*6,got:false});
    }
  }
}
function collide(){
  const px=150,pw=54;let top=player.duck?ground-65:ground-116-player.jumpY;let bottom=player.duck?ground-3:ground-3-player.jumpY;
  for(const o of obstacles){
    const horizontal=px+pw>o.x+8&&px+8<o.x+o.w-8;if(!horizontal)continue;
    if(o.type==='rock'||o.type==='thorn'){
      const obstacleTop=ground-(o.type==='rock'?57:43);if(bottom>obstacleTop+4&&top<ground-2)return true;
    }else if(o.type==='bird'){
      const birdY=ground-62+Math.sin(frame*.16+o.phase)*4;const birdTop=birdY-18,birdBottom=birdY+18;
      if(bottom>birdTop+3&&top<birdBottom-3)return true;
    }else if(o.type==='wood'){
      // Balok kayu di atas: karakter aman bila benar-benar menunduk.
      const beamTop=ground-108,beamBottom=ground-88;if(top<beamBottom&&bottom>beamTop)return true;
    }
  }
  return false;
}
function updateLifeHUD(){$('lifeTag').textContent='♥ '.repeat(Math.max(0,lives)).trim()||'♡ ♡ ♡';$('lifeTag').style.color=lives===1?'#ff4d65':'#ff7188'}
function update(){if(state!=='playing')return;frame++;let effectiveSpeed=speed*(runSlow?.62:1);worldTime+=effectiveSpeed;distance+=effectiveSpeed*.012;missionDistance=distance;score=Math.floor(distance)+coins*5;// Start comfortably at 4, then ramp up steadily as the run distance grows.
speed=Math.min(9.2,4+distance*.012);player.jumpY+=player.vy;player.vy-=.58;if(player.jumpY<=0){player.jumpY=0;player.vy=0;player.onGround=true}if(player.duck&&!duckHeld)player.duck=false;spawn+=effectiveSpeed;if(spawn>=nextSpawnGap){spawn=0;spawnPattern();nextSpawnGap=obstacles.length&&obstacles[obstacles.length-1].type==='bird'? (distance<450?760+Math.random()*120:620+Math.random()*130):randomSpawnGap();if(distance>350 && Math.random()<.16)powerups.push({x:W+90,y:ground-95-Math.random()*65,type:['magnet','shield','slow'][Math.floor(Math.random()*3)]})}for(let o of obstacles){o.x-=effectiveSpeed*(o.type==='bird'?1.12:1);}obstacles=obstacles.filter(o=>{if(o.x+o.w<150&&!o.passed){o.passed=true;missionDodges++}return o.x>-150});for(let p of powerups)p.x-=effectiveSpeed;powerups=powerups.filter(p=>{if(Math.hypot(p.x-175,p.y-(ground-38-player.jumpY))<31){activePower=p.type;powerTimer=p.type==='shield'?99999:600;if(p.type==='shield')runShield=true;if(p.type==='magnet')runMagnet=true;if(p.type==='slow')runSlow=true;particles.push({x:175,y:p.y,life:35,text:p.type==='magnet'?'MAGNET!':p.type==='shield'?'SHIELD!':'SLOW!' });return false}return p.x>-40});if(powerTimer>0){powerTimer--;if(powerTimer===0){runShield=false;runMagnet=false;runSlow=false;activePower=null}}for(let c of coinItems){c.x-=effectiveSpeed;if(runMagnet&&!c.got&&c.x<390){c.x+=(175-c.x)*.09;c.y+=(ground-95-c.y)*.09}const playerTop=player.duck?ground-65:ground-116-player.jumpY;
const playerBottom=ground-3-player.jumpY;
const nearestX=Math.max(150,Math.min(c.x,204));
const nearestY=Math.max(playerTop,Math.min(c.y,playerBottom));
if(!c.got&&Math.hypot(c.x-nearestX,c.y-nearestY)<19){c.got=true;coins++;missionCoins++;wallet++;updateWallet();particles.push({x:c.x,y:c.y,life:24,text:'+1'})}}coinItems=coinItems.filter(c=>c.x>-40&&!c.got);for(let p of particles){p.life--;p.y-=.8}particles=particles.filter(p=>p.life>0);if(hitCooldown>0)hitCooldown--;if(collide()&&hitCooldown<=0){if(runShield){runShield=false;powerTimer=0;activePower=null;particles.push({x:180,y:ground-100,life:40,text:'BLOCKED!'});obstacles=obstacles.filter(o=>o.x<120||o.x>230);hitCooldown=85}else{lives--;updateLifeHUD();hitCooldown=95;player.jumpY=0;player.vy=0;player.duck=false;particles.push({x:180,y:ground-100,life:45,text:lives>0?'OUCH!':'GAME OVER'});if(lives<=0)endGame()}}$('score').textContent=score;$('coins').textContent=coins;$('distance').textContent=String(Math.floor(distance)).padStart(3,'0');$('powerTag').style.display=activePower?'block':'none';$('powerTag').textContent=activePower==='magnet'?'🧲 MAGNET':activePower==='shield'?'🛡️ SHIELD':'⏳ SLOW'}
function draw(){ctx.clearRect(0,0,W,H);let next=Math.min(3,Math.floor(score/450));if(next!==themeIndex){oldTheme=themeIndex;themeIndex=next;themeBlend=0}$('themeTag').textContent=themes[themeIndex].icon+' '+themes[themeIndex].name+' · '+currentDayPalette().name;if(themeBlend<1){themeBlend=Math.min(1,themeBlend+.008);drawBackground(oldTheme,1-themeBlend);drawBackground(themeIndex,themeBlend)}else drawBackground(themeIndex);for(let c of coinItems)drawCoin(c);for(let p of powerups)drawPowerup(p);for(let o of obstacles)drawObstacle(o);drawRunner();for(let p of particles){ctx.globalAlpha=p.life/24;ctx.fillStyle='#fff5bd';ctx.font='bold 20px system-ui';ctx.fillText(p.text,p.x,p.y);ctx.globalAlpha=1}if(state==='menu'){ctx.fillStyle='rgba(255,255,255,.35)';ctx.font='bold 17px system-ui';ctx.fillText('YOUR NEXT ADVENTURE STARTS HERE',390,225)}}
function loop(ts){let dt=Math.min(40,ts-last);last=ts;if(state==='playing')update();draw();requestAnimationFrame(loop)}
function reset(){duckHeld=false;score=0;coins=0;distance=0;speed=4;lives=3;hitCooldown=0;updateLifeHUD();missionCoins=0;missionDistance=0;missionDodges=0;powerups=[];activePower=null;powerTimer=0;runShield=false;runMagnet=false;runSlow=false;frame=0;spawn=0;nextSpawnGap=distance<450?650+Math.random()*120:420+Math.random()*150;obstacles=[];coinItems=[];particles=[];powerups=[];themeIndex=0;oldTheme=0;themeBlend=1;recentObstacleTypes=[];player={jumpY:0,vy:0,onGround:true,duck:false,duckTimer:0};$('score').textContent='0';$('coins').textContent='0';$('distance').textContent='000'}
function start(){if(musicOn)startMusic();reset();if(Number(localStorage.getItem('buy_magnet')||0)>0){runMagnet=true;activePower='magnet';powerTimer=900;localStorage.setItem('buy_magnet','0')}if(Number(localStorage.getItem('buy_shield')||0)>0){runShield=true;activePower='shield';powerTimer=99999;localStorage.setItem('buy_shield','0')}if(Number(localStorage.getItem('buy_slow')||0)>0){runSlow=true;activePower='slow';powerTimer=600;localStorage.setItem('buy_slow','0')}state='playing';$('startOverlay').classList.add('hidden');$('gameOverOverlay').classList.add('hidden');$('pauseOverlay').classList.add('hidden')}
function endGame(){if(state!=='playing')return;state='over';stopMusic();best=Math.max(best,score);localStorage.setItem('runboundBest',best);$('finalScore').textContent=score;$('finalCoins').textContent=coins;$('bestScore').textContent=best;$('finalDistance').textContent=Math.floor(distance);missionHTML();let reward=Math.floor(missionCoins/20)*30+Math.floor(missionDistance/500)*30+Math.floor(missionDodges/10)*30;if(reward>0){wallet+=reward;updateWallet();$('finalCoins').textContent=coins+' + '+reward+' bonus'}$('gameOverOverlay').classList.remove('hidden')}
function jump(){if(state==='playing'&&player.onGround){player.duck=false;player.duckTimer=0;player.onGround=false;player.vy=15.8;player.jumpY=1}}
function duck(on){duckHeld=!!on;if(state==='playing'&&player.onGround){player.duck=!!on;player.duckTimer=0}else if(!on){player.duck=false}}
function pause(){if(state==='playing'){state='paused';$('pauseOverlay').classList.remove('hidden')}}
function resume(){if(state==='paused'){state='playing';$('pauseOverlay').classList.add('hidden')}}
updateWallet();$('shopBtn').onclick=()=>{$('startOverlay').classList.add('hidden');$('shopOverlay').classList.remove('hidden');updateWallet()};$('closeShop').onclick=()=>{$('shopOverlay').classList.add('hidden');$('startOverlay').classList.remove('hidden')};$('missionBtn').onclick=()=>{$('startOverlay').classList.add('hidden');missionHTML();$('missionOverlay').classList.remove('hidden')};$('closeMission').onclick=()=>{$('missionOverlay').classList.add('hidden');$('startOverlay').classList.remove('hidden')};$('dailyBtn').onclick=()=>{let today=Math.floor(Date.now()/86400000),claimed=Number(localStorage.getItem('dailyClaim')||-1);if(claimed!==today){wallet+=25;localStorage.setItem('dailyClaim',today);updateWallet();alert('Hadiah harian +25 koin berhasil diklaim! 🎁')}else alert('Hadiah hari ini sudah diklaim. Kembali besok ya!')};document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>{let type=b.dataset.buy,cost=type==='magnet'?50:type==='shield'?70:60;if(wallet<cost){alert('Koin belum cukup. Yuk kumpulkan koin lagi!');return}wallet-=cost;localStorage.setItem('buy_'+type,'1');updateWallet();alert('Berhasil membeli '+type+' untuk run berikutnya!')});
$('characterChoices').addEventListener('click',e=>{let b=e.target.closest('[data-char]');if(!b)return;selected=b.dataset.char;document.querySelectorAll('.choice').forEach(x=>x.classList.toggle('selected',x===b))});$('playBtn').onclick=start;$('musicToggle').onclick=()=>{musicOn=!musicOn;$('musicToggle').textContent=musicOn?'♫ MUSIC ON':'♫ MUSIC OFF';if(musicOn){startMusic()}else{stopMusic()}};$('retryBtn').onclick=start;$('changeBtn').onclick=()=>{$('gameOverOverlay').classList.add('hidden');$('startOverlay').classList.remove('hidden');state='menu'};$('resumeBtn').onclick=resume;$('pauseBtn').onclick=pause;$('jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();jump()});$('duckBtn').addEventListener('pointerdown',e=>{e.preventDefault();$('duckBtn').setPointerCapture?.(e.pointerId);duck(true)});$('duckBtn').addEventListener('pointerup',e=>{e.preventDefault();duck(false)});$('duckBtn').addEventListener('pointercancel',()=>duck(false));$('duckBtn').addEventListener('lostpointercapture',()=>duck(false));
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if((e.code==='Space'||e.code==='ArrowUp')&&!e.repeat)jump();if(e.code==='ArrowDown')duck(true);if(e.code==='KeyP'&&!e.repeat){state==='playing'?pause():resume()}if(e.code==='Enter'&&(state==='menu'||state==='over'))start()});window.addEventListener('keyup',e=>{if(e.code==='ArrowDown')duck(false)});window.addEventListener('blur',()=>duck(false));canvas.addEventListener('pointerdown',e=>{if(state==='playing')jump()});let bestLabel=$('bestScore');bestLabel.textContent=best;requestAnimationFrame(loop);
})();
