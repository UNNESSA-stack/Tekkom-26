(function(){
'use strict';
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const G=3600,JV=1200,TAU=Math.PI*2;
let W=960,H=480,GY=418,scale=1,DX=70;
let viewportWidth=window.innerWidth,viewportHeight=window.innerHeight;
function resize(){
  const d=Math.min(window.devicePixelRatio||1,2),width=window.innerWidth,height=window.innerHeight;
  viewportWidth=width;viewportHeight=height;
  scale=Math.max(1,Math.min(1.5,height/600));
  W=width/scale;H=height/scale;GY=H*0.875;DX=Math.min(70,W*0.08);
  cv.width=Math.round(width*d);cv.height=Math.round(height*d);
  ctx.setTransform(d*scale,0,0,d*scale,0,0);
}
resize();
if('serviceWorker' in navigator){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./service-worker.js').catch(error=>{
      console.error('Gagal mendaftarkan service worker:',error);
    });
  });
}

const fullscreenButton=document.getElementById('fullscreen');
const autoFullscreenInput=document.getElementById('auto-fullscreen');
const autoFullscreenStatus=document.getElementById('fullscreen-auto-status');
const closeMenuButton=document.getElementById('close-menu');
const gameMenu=document.querySelector('.game-menu');
const AUTO_FULLSCREEN_PREFERENCE_KEY='dino-auto-fullscreen';
const isMobileDevice=navigator.maxTouchPoints>0&&window.matchMedia('(pointer: coarse)').matches;
const orientationMode=window.matchMedia('(orientation: portrait)');
const fullscreenDisplayMode=window.matchMedia('(display-mode: fullscreen)');
const isInstalledPwa=fullscreenDisplayMode.matches||
  window.matchMedia('(display-mode: standalone)').matches||
  navigator.standalone===true;
const fullscreenSupported=typeof document.documentElement.requestFullscreen==='function';
let autoFullscreenEnabled=isMobileDevice,autoFullscreenPending=false;
try{
  const saved=localStorage.getItem(AUTO_FULLSCREEN_PREFERENCE_KEY);
  if(saved!==null)autoFullscreenEnabled=saved==='true';
}catch(error){console.error('Gagal membaca pengaturan fullscreen otomatis:',error);}
autoFullscreenInput.checked=autoFullscreenEnabled;
autoFullscreenInput.disabled=!isMobileDevice||!fullscreenSupported||fullscreenDisplayMode.matches;
const leaderboardList=document.getElementById('leaderboard-list');
const leaderboardDate=document.getElementById('leaderboard-date');
const connectionStatus=document.getElementById('connection-status');
const scoreForm=document.getElementById('score-form');
const playerNameInput=document.getElementById('player-name');
const submitScoreButton=document.getElementById('submit-score');
const scoreStatus=document.getElementById('score-status');
const tutorialOverlay=document.getElementById('tutorial-overlay');
const tutorialDismissButton=document.getElementById('tutorial-dismiss');
const showTutorialButton=document.getElementById('show-tutorial');
const masterVolumeInput=document.getElementById('master-volume');
const musicVolumeInput=document.getElementById('music-volume');
const sfxVolumeInput=document.getElementById('sfx-volume');
const masterVolumeValue=document.getElementById('master-volume-value');
const musicVolumeValue=document.getElementById('music-volume-value');
const sfxVolumeValue=document.getElementById('sfx-volume-value');
let lastRunScore=null,submittedRunScore=null,pendingRunId=null,syncingScores=false;
if(!fullscreenSupported||fullscreenDisplayMode.matches){
  fullscreenButton.hidden=true;
  if(isMobileDevice&&!fullscreenSupported&&!fullscreenDisplayMode.matches){
    autoFullscreenStatus.textContent='Browser ini tidak mendukung mode layar penuh.';
    autoFullscreenStatus.hidden=false;
  }
}
function setAutoFullscreenStatus(message){
  autoFullscreenStatus.textContent=message;
  autoFullscreenStatus.hidden=!message;
}
async function lockInstalledPwaLandscape(){
  if(!isInstalledPwa)return;
  const orientation=screen.orientation;
  if(!orientation||typeof orientation.lock!=='function'){
    console.warn('Browser tidak menyediakan penguncian orientasi; PWA akan mengandalkan pengaturan orientation di manifest.');
    return;
  }
  try{await orientation.lock('landscape');}
  catch(error){console.warn('Tidak dapat mengunci orientasi PWA ke landscape; browser mungkin menerapkan aturan dari manifest:',error);}
}
async function enterAutoFullscreen(){
  if(!autoFullscreenEnabled||!isMobileDevice||!fullscreenSupported||fullscreenDisplayMode.matches||document.fullscreenElement)return;
  try{
    await document.documentElement.requestFullscreen();
    autoFullscreenPending=false;
    setAutoFullscreenStatus('');
  }catch(error){
    console.error('Fullscreen otomatis diblokir browser:',error);
    autoFullscreenPending=true;
    setAutoFullscreenStatus('Browser membatasi fullscreen otomatis. Ketuk layar atau tombol fullscreen untuk mencoba lagi.');
  }
}
async function exitAutoFullscreen(){
  if(!document.fullscreenElement){
    autoFullscreenPending=false;
    if(fullscreenSupported)setAutoFullscreenStatus('');
    return;
  }
  try{
    await document.exitFullscreen();
    autoFullscreenPending=false;
    setAutoFullscreenStatus('');
  }catch(error){
    console.error('Tidak dapat keluar dari fullscreen otomatis:',error);
    setAutoFullscreenStatus('Browser tidak dapat keluar dari mode layar penuh secara otomatis.');
  }
}
closeMenuButton.addEventListener('click',()=>{
  gameMenu.open=false;
  gameMenu.querySelector('summary').focus();
});
fullscreenButton.addEventListener('click',async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    autoFullscreenPending=false;
    setAutoFullscreenStatus('');
    gameMenu.open=false;
  }catch(error){
    console.error('Tidak dapat mengubah mode layar penuh:',error);
    setAutoFullscreenStatus('Browser tidak dapat mengubah mode layar penuh.');
  }
});
autoFullscreenInput.addEventListener('change',()=>{
  autoFullscreenEnabled=autoFullscreenInput.checked;
  autoFullscreenPending=false;
  setAutoFullscreenStatus('');
  try{localStorage.setItem(AUTO_FULLSCREEN_PREFERENCE_KEY,String(autoFullscreenEnabled));}
  catch(error){console.error('Gagal menyimpan pengaturan fullscreen otomatis:',error);}
  if(autoFullscreenEnabled&&!orientationMode.matches)enterAutoFullscreen();
});
document.addEventListener('fullscreenchange',()=>{
  const active=Boolean(document.fullscreenElement)||fullscreenDisplayMode.matches;
  fullscreenButton.textContent=active?'Keluar dari layar penuh':'Masuk layar penuh';
  if(active){
    autoFullscreenPending=false;
    setAutoFullscreenStatus('');
  }
});
lockInstalledPwaLandscape();

// ---- Aset gambar (folder image/) ----
const A={dino:{dead:[],idle:[],jump:[],run:[],walk:[]},crow:[],bg:[]};let total=0,loaded=0;
function img(src){total++;const i=new Image();i.onload=i.onerror=()=>{loaded++;};i.src=src;return i;}
function loadDinoFrames(name,count){
  const frames=A.dino[name.toLowerCase()];
  for(let i=1;i<=count;i++)frames.push(img(`image/dino/${name}${i}.png`));
}
loadDinoFrames('Dead',8);
loadDinoFrames('Idle',10);
loadDinoFrames('Jump',12);
loadDinoFrames('Run',8);
loadDinoFrames('Walk',10);
A.coin=img('image/coin/coin.png');
A.barrel=img('image/obstacle/exploding_barrel.png');
for(let i=0;i<8;i++)A.crow.push(img(`image/obstacle/crow/${String(i).padStart(2,'0')}.png`));
['desert','mountain','snow','graveyard'].forEach(n=>A.bg.push(img('image/background/bg-'+n+'.jpg')));
const ok=i=>i.complete&&i.naturalWidth>0;
const AUDIO_SETTINGS_KEY='dino-audio-settings';
const LEGACY_MUSIC_PREFERENCE_KEY='dino-background-music-enabled';
const backgroundMusic=new Audio('music/arcade.ogg');
backgroundMusic.loop=true;
backgroundMusic.preload='auto';
const footstepSfx=new Audio('music/footstep.wav');
const explosionSfx=new Audio('music/explode.wav');
const gameOverSfx=new Audio('music/gameover.wav');
const menuSfx=new Audio('music/menu.wav');
footstepSfx.loop=true;
menuSfx.loop=true;
for(const audio of [footstepSfx,explosionSfx,gameOverSfx,menuSfx])audio.preload='auto';
function readAudioSettings(){
  try{
    const saved=localStorage.getItem(AUDIO_SETTINGS_KEY);
    if(saved===null){
      return {
        master:100,
        music:localStorage.getItem(LEGACY_MUSIC_PREFERENCE_KEY)==='false'?0:100,
        sfx:100
      };
    }
    const stored=JSON.parse(saved);
    if(!stored||typeof stored!=='object')throw new Error('Pengaturan audio tersimpan tidak valid.');
    const value=(key,fallback)=>Number.isInteger(stored[key])&&stored[key]>=0&&stored[key]<=100?stored[key]:fallback;
    return {master:value('master',100),music:value('music',100),sfx:value('sfx',100)};
  }catch(error){
    console.error('Gagal membaca pengaturan audio:',error);
    return {master:100,music:100,sfx:100};
  }
}
const audioSettings=readAudioSettings();
const volumeControls=[
  {input:masterVolumeInput,output:masterVolumeValue,key:'master'},
  {input:musicVolumeInput,output:musicVolumeValue,key:'music'},
  {input:sfxVolumeInput,output:sfxVolumeValue,key:'sfx'}
];
function applyAudioSettings(){
  const master=audioSettings.master/100;
  backgroundMusic.volume=0.35*master*audioSettings.music/100;
  footstepSfx.volume=0.35*master*audioSettings.sfx/100;
  explosionSfx.volume=0.65*master*audioSettings.sfx/100;
  gameOverSfx.volume=0.55*master*audioSettings.sfx/100;
  menuSfx.volume=0.3*master*audioSettings.sfx/100;
}
for(const control of volumeControls){
  control.input.value=String(audioSettings[control.key]);
  control.output.textContent=audioSettings[control.key]+'%';
  control.input.addEventListener('input',()=>{
    audioSettings[control.key]=Number(control.input.value);
    control.output.textContent=audioSettings[control.key]+'%';
    applyAudioSettings();
    try{localStorage.setItem(AUDIO_SETTINGS_KEY,JSON.stringify(audioSettings));}
    catch(error){console.error('Gagal menyimpan pengaturan audio:',error);}
    syncGameAudio();
  });
}
applyAudioSettings();
function syncLoopAudio(audio,shouldPlay,name,rewindOnPause=false){
  if(shouldPlay){
    if(audio.paused)audio.play().catch(error=>console.error(`Gagal memutar audio ${name}:`,error));
  }else if(!audio.paused){
    audio.pause();
    if(rewindOnPause)audio.currentTime=0;
  }
}
function syncGameAudio(){
  const masterEnabled=audioSettings.master>0;
  const effectsEnabled=masterEnabled&&audioSettings.sfx>0;
  syncLoopAudio(backgroundMusic,masterEnabled&&audioSettings.music>0&&S==='run','musik latar');
  syncLoopAudio(footstepSfx,effectsEnabled&&S==='run'&&D&&D.z===0&&D.vz===0,'footstep',true);
  syncLoopAudio(menuSfx,effectsEnabled&&S==='pause','menu',true);
}
function playSfx(audio,name){
  if(audio.volume===0){
    audio.pause();
    audio.currentTime=0;
    return Promise.resolve(false);
  }
  audio.pause();
  audio.currentTime=0;
  return audio.play().then(()=>true,error=>{
    console.error(`Gagal memutar audio ${name}:`,error);
    return false;
  });
}
let gameOverSfxPending=false;
explosionSfx.addEventListener('ended',()=>{
  if(!gameOverSfxPending)return;
  gameOverSfxPending=false;
  playSfx(gameOverSfx,'gameover');
});
function playDeathSfx(){
  gameOverSfxPending=true;
  playSfx(explosionSfx,'explode').then(started=>{
    if(!started&&gameOverSfxPending){
      gameOverSfxPending=false;
      playSfx(gameOverSfx,'gameover');
    }
  });
}
function stopDeathSfx(){
  gameOverSfxPending=false;
  for(const audio of [explosionSfx,gameOverSfx]){
    audio.pause();
    audio.currentTime=0;
  }
}
const BARREL_FRAME={x:32,y:80,w:32,h:48};
const BARREL_EXPLOSION_FRAMES=[
  {x:112,y:64,w:64,h:80},
  {x:192,y:48,w:96,h:96},
  {x:0,y:192,w:96,h:112},
  {x:96,y:192,w:96,h:128},
  {x:192,y:192,w:96,h:128},
  {x:0,y:336,w:96,h:112},
  {x:96,y:336,w:96,h:112},
  {x:192,y:320,w:96,h:128},
  {x:0,y:448,w:96,h:112},
  {x:0,y:576,w:96,h:64},
  {x:96,y:576,w:96,h:64},
  {x:192,y:576,w:96,h:64}
];
const BARREL_EXPLOSION_FRAME_SECONDS=0.06;

const PLAYER_PROFILE_KEY='dino-player-profile';
let profile={name:'',record:0,tutorialSeen:false};
try{
  const stored=JSON.parse(localStorage.getItem(PLAYER_PROFILE_KEY)||'null');
  if(stored&&typeof stored==='object'){
    profile.name=typeof stored.name==='string'?stored.name.slice(0,20):'';
    profile.record=Number.isInteger(stored.record)&&stored.record>=0?stored.record:0;
    profile.tutorialSeen=stored.tutorialSeen===true;
  }
}catch(error){console.error('Gagal membaca profil pemain:',error);}
let hi=0;
try{hi=parseInt(localStorage.getItem('dino-hi')||'0',10)||0;}
catch(error){console.error('Gagal membaca rekor pemain:',error);}
hi=Math.max(hi,profile.record);
if(hi>profile.record)profile.record=hi;
playerNameInput.value=profile.name;
function savePlayerProfile(){
  try{localStorage.setItem(PLAYER_PROFILE_KEY,JSON.stringify(profile));}
  catch(error){console.error('Gagal menyimpan profil pemain:',error);}
}
playerNameInput.addEventListener('input',()=>{
  profile.name=playerNameInput.value.slice(0,20);
  savePlayerProfile();
});
let tutorialReturnFocus=null;
function showTutorial(){
  tutorialReturnFocus=document.activeElement;
  tutorialDismissButton.textContent=profile.tutorialSeen?'Tutup tutorial':'Mengerti, mulai bermain';
  tutorialOverlay.hidden=false;
  tutorialDismissButton.focus();
}
function dismissTutorial(){
  tutorialOverlay.hidden=true;
  profile.tutorialSeen=true;
  savePlayerProfile();
  if(tutorialReturnFocus&&tutorialReturnFocus.isConnected)tutorialReturnFocus.focus();
  tutorialReturnFocus=null;
}
tutorialDismissButton.addEventListener('click',dismissTutorial);
showTutorialButton.addEventListener('click',showTutorial);
if(hi>0){
  profile.tutorialSeen=true;
  savePlayerProfile();
}
const rnd=(a,b)=>a+Math.random()*(b-a);
const LOCAL_SCORES_KEY='dino-daily-scores';
const PENDING_SCORES_KEY='dino-pending-scores';
function todayWib(){
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
  const get=type=>parts.find(part=>part.type===type).value;
  return get('year')+'-'+get('month')+'-'+get('day');
}
function readStoredScores(key){
  try{
    const stored=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(stored))throw new Error('Stored scores are not an array.');
    return stored.filter(entry=>entry&&typeof entry.id==='string'&&typeof entry.date==='string'&&typeof entry.name==='string'&&Number.isInteger(entry.score));
  }catch(error){
    console.error('Gagal membaca skor tersimpan:',error);
    return [];
  }
}
function writeStoredScores(key,entries){
  try{localStorage.setItem(key,JSON.stringify(entries));}
  catch(error){console.error('Gagal menyimpan skor di perangkat:',error);throw error;}
}
function upsertStoredScore(key,entry){
  const entries=readStoredScores(key);
  const id=entry.date+':'+entry.name.toLowerCase();
  const index=entries.findIndex(item=>item.id===id);
  if(index<0)entries.push({...entry,id});
  else{
    entries[index].score=Math.max(entries[index].score,entry.score);
    entries[index].name=entry.name;
  }
  writeStoredScores(key,entries);
  return id;
}
function renderLeaderboard(remoteEntries=[],date=todayWib()){
  const byName=new Map();
  [...remoteEntries,...readStoredScores(LOCAL_SCORES_KEY).filter(entry=>entry.date===date)].forEach(entry=>{
    if(typeof entry.name!=='string'||!Number.isInteger(entry.score))return;
    const key=entry.name.toLowerCase(),existing=byName.get(key);
    if(!existing||entry.score>existing.score)byName.set(key,{name:entry.name,score:entry.score});
  });
  const entries=[...byName.values()].sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).slice(0,10);
  leaderboardDate.textContent='WIB · '+date;
  leaderboardList.replaceChildren();
  if(entries.length===0){
    const empty=document.createElement('li');
    empty.textContent='Belum ada skor hari ini.';
    leaderboardList.append(empty);
    return;
  }
  entries.forEach(entry=>{
    const item=document.createElement('li');
    item.textContent=entry.name+' — '+entry.score+' m';
    leaderboardList.append(item);
  });
}
async function loadLeaderboard(){
  const date=todayWib();
  const cloud=window.dinoLeaderboardCloud;
  if(navigator.onLine&&cloud){
    try{
      const data=await cloud.getDailyLeaderboard();
      if(!data||!Array.isArray(data.entries))throw new Error('Respons leaderboard tidak valid.');
      connectionStatus.textContent='Terhubung · leaderboard bersama';
      renderLeaderboard(data.entries,data.date||date);
      return;
    }catch(error){
      console.error('Gagal memuat leaderboard cloud:',error);
      connectionStatus.textContent='Leaderboard cloud tidak tersedia; menampilkan skor perangkat.';
    }
  }else if(!navigator.onLine){
    connectionStatus.textContent='Offline · game tetap bisa dimainkan; skor disimpan di perangkat.';
  }else{
    connectionStatus.textContent='Cloud belum dikonfigurasi; skor tersedia di perangkat ini.';
  }
  renderLeaderboard([],date);
}
async function syncPendingScores(){
  const cloud=window.dinoLeaderboardCloud;
  if(syncingScores||!navigator.onLine||!cloud)return;
  syncingScores=true;
  let changed=false;
  try{
    const pending=readStoredScores(PENDING_SCORES_KEY);
    for(const entry of pending){
      try{
        await cloud.submitScore(entry);
        const remaining=readStoredScores(PENDING_SCORES_KEY).filter(item=>item.id!==entry.id);
        writeStoredScores(PENDING_SCORES_KEY,remaining);
        changed=true;
        if(entry.id===pendingRunId){
          pendingRunId=null;
          scoreStatus.textContent='Skor berhasil disinkronkan ke leaderboard.';
        }
      }catch(error){
        console.error('Gagal menyinkronkan skor tertunda:',error);
        connectionStatus.textContent='Sebagian skor masih menunggu koneksi.';
        break;
      }
    }
  }catch(error){
    console.error('Gagal memproses antrean skor:',error);
    connectionStatus.textContent='Antrean skor di perangkat tidak dapat dibaca.';
  }finally{
    syncingScores=false;
  }
  if(changed)await loadLeaderboard();
}
scoreForm.addEventListener('submit',async event=>{
  event.preventDefault();
  if(lastRunScore===null)return;
  const name=playerNameInput.value.trim();
  if(!/^[\p{L}\p{M}\p{N}_. -]{1,20}$/u.test(name)){
    scoreStatus.textContent='Nama harus 1–20 karakter: huruf, angka, spasi, titik, _ atau -.';
    playerNameInput.focus();
    return;
  }
  submitScoreButton.disabled=true;
  scoreStatus.textContent='Menyimpan skor...';
  const entry={date:todayWib(),name,score:lastRunScore};
  try{
    profile.name=name;
    savePlayerProfile();
    upsertStoredScore(LOCAL_SCORES_KEY,entry);
    pendingRunId=upsertStoredScore(PENDING_SCORES_KEY,entry);
    submittedRunScore=lastRunScore;
    await syncPendingScores();
    await loadLeaderboard();
    const stillPending=readStoredScores(PENDING_SCORES_KEY).some(item=>item.id===pendingRunId);
    scoreStatus.textContent=stillPending
      ?'Skor tersimpan di perangkat dan akan disinkronkan saat online.'
      :'Skor tersimpan di leaderboard harian.';
  }catch(error){
    console.error('Gagal menyimpan skor leaderboard:',error);
    scoreStatus.textContent='Skor tidak dapat disimpan di perangkat ini. Coba lagi.';
  }finally{
    submitScoreButton.disabled=lastRunScore===null||submittedRunScore===lastRunScore;
  }
});
window.addEventListener('online',()=>{syncPendingScores().then(loadLeaderboard);});
window.addEventListener('offline',()=>{loadLeaderboard();});
window.addEventListener('dino-cloud-ready',()=>{
  syncPendingScores().then(loadLeaderboard);
});
loadLeaderboard();
let S='ready',D,obs,coins,speed,dist,score,coinCount,nextSpawn,t0,overAt=0,newHi=false;
let jumpHeld=false,duckHeld=false,jumpBuf=0,curBg=0,prevBg=0,fade=1;
let resumeAfterMenu=false;
const portraitMode=window.matchMedia('(max-width: 768px) and (orientation: portrait)');
const rotateOverlay=document.getElementById('rotate-overlay');
let lastDevicePortrait=orientationMode.matches;
orientationMode.addEventListener('change',()=>{
  const isPortrait=orientationMode.matches;
  if(isPortrait===lastDevicePortrait)return;
  lastDevicePortrait=isPortrait;
  if(!isMobileDevice||!autoFullscreenEnabled)return;
  if(isPortrait)exitAutoFullscreen();
  else enterAutoFullscreen();
});
gameMenu.addEventListener('toggle',()=>{
  if(gameMenu.open){
    loadLeaderboard();
    resumeAfterMenu=S==='run';
    if(resumeAfterMenu){S='pause';syncGameAudio();}
  }else{
    if(resumeAfterMenu&&S==='pause'&&!portraitMode.matches){S='run';syncGameAudio();}
    resumeAfterMenu=false;
  }
});
function updateOrientationGate(){
  rotateOverlay.hidden=!portraitMode.matches;
  if(portraitMode.matches){
    jumpHeld=false;duckHeld=false;jumpBuf=0;
    if(S==='run'){S='pause';syncGameAudio();}
  }else if(!profile.tutorialSeen&&tutorialOverlay.hidden)showTutorial();
}
portraitMode.addEventListener('change',updateOrientationGate);
updateOrientationGate();

function reset(){
  D={z:0,vz:0,duck:false,anim:0};obs=[];coins=[];speed=320;dist=0;score=0;coinCount=0;
  nextSpawn=700;t0=0;newHi=false;curBg=0;prevBg=0;fade=1;
  jumpHeld=false;duckHeld=false;jumpBuf=0;
  lastRunScore=null;submittedRunScore=null;pendingRunId=null;submitScoreButton.disabled=true;
  scoreForm.hidden=true;scoreStatus.textContent='';
}
reset();
window.addEventListener('resize',()=>{
  const dimensionsChanged=window.innerWidth!==viewportWidth||window.innerHeight!==viewportHeight;
  resize();
  if(dimensionsChanged){reset();S='ready';syncGameAudio();}
});
function start(){
  if(portraitMode.matches||loaded<total)return;
  stopDeathSfx();
  reset();S='run';syncGameAudio();
}
function gameOver(){
  S='over';overAt=performance.now();syncGameAudio();
  const m=Math.floor(score);
  lastRunScore=m;submitScoreButton.disabled=false;
  scoreForm.hidden=false;
  playerNameInput.value=profile.name;
  scoreStatus.textContent='Skor '+m+' m · reset leaderboard pukul 00.00 WIB.';
  if(m>hi){
    hi=m;newHi=true;profile.record=hi;
    try{localStorage.setItem('dino-hi',String(hi));}
    catch(error){console.error('Gagal menyimpan rekor pemain:',error);}
    savePlayerProfile();
  }
}
function togglePause(){
  if(portraitMode.matches)return;
  if(S==='run'){S='pause';syncGameAudio();}
  else if(S==='pause'){S='run';syncGameAudio();}
}
const canRestart=()=>performance.now()-overAt>500;
function isEditableTarget(target){
  return target instanceof Element&&(target.matches('input,textarea,select')||target.isContentEditable);
}
function press(){
  if(portraitMode.matches)return;
  if(S==='ready'){if(loaded<total)return;start();jumpBuf=0.12;}
  else if(S==='over'){if(canRestart())start();}
  else if(S==='pause'){S='run';syncGameAudio();}
  else jumpBuf=0.12;
  jumpHeld=true;
}
window.addEventListener('keydown',e=>{
  const k=e.code;
  if(!tutorialOverlay.hidden){
    if(k==='Escape'){e.preventDefault();dismissTutorial();}
    else if(k==='Tab'){e.preventDefault();tutorialDismissButton.focus();}
    else if(e.target!==tutorialDismissButton||(k!=='Enter'&&k!=='Space'))e.preventDefault();
    return;
  }
  if(gameMenu.open){if(k==='Escape')gameMenu.open=false;return;}
  if(e.isComposing||isEditableTarget(e.target))return;
  if(k==='Space'||k==='ArrowUp'||k==='KeyW'){e.preventDefault();if(!e.repeat)press();}
  else if(k==='ArrowDown'||k==='KeyS'){e.preventDefault();duckHeld=true;}
  else if(k==='KeyP'||k==='Escape')togglePause();
  else if(k==='Enter'||k==='KeyR'){if((S==='over'&&canRestart())||S==='ready')start();}
});
window.addEventListener('keyup',e=>{
  const k=e.code;
  if(e.isComposing||isEditableTarget(e.target))return;
  if(k==='Space'||k==='ArrowUp'||k==='KeyW')jumpHeld=false;
  else if(k==='ArrowDown'||k==='KeyS')duckHeld=false;
});
cv.addEventListener('pointerdown',e=>{
  if(autoFullscreenPending)enterAutoFullscreen();
  e.preventDefault();
  const r=cv.getBoundingClientRect(),y=(e.clientY-r.top)/r.height;
  if(S==='run'&&y>0.62)duckHeld=true;else press();
});
['pointerup','pointercancel','pointerleave'].forEach(n=>cv.addEventListener(n,()=>{jumpHeld=false;duckHeld=false;}));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S==='run'){S='pause';syncGameAudio();}});
window.addEventListener('blur',()=>{if(S==='run'){S='pause';syncGameAudio();}});

// ---- Logika ----
function dinoBox(){
  return D.duck?{x:DX+18,y:GY-D.z-56,w:74,h:50}:{x:DX+24,y:GY-D.z-88,w:58,h:84};
}
const hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const BS=52,BARREL_HEIGHT=BS*1.15,MIN_OBSTACLE_GAP_SECONDS=1,MAX_OBSTACLE_GAP_SECONDS=2.2,SCENE_FADE_SECONDS=2.4;
function spawn(){
  let o;
  if(score>150&&Math.random()<0.25)o={t:'fly',x:W+40,w:BS,h:BARREL_HEIGHT,y:GY-66-BARREL_HEIGHT,cols:1,rows:1};
  else{
    const rows=Math.random()<0.3?2:1,cols=rows===1&&Math.random()<0.25?2:1;
    o={t:'crate',x:W+40,w:BS*cols,h:BARREL_HEIGHT*rows,y:GY-BARREL_HEIGHT*rows,cols,rows};
  }
  obs.push(o);
  if(Math.random()<0.6)for(let i=0;i<3;i++)coins.push({x:o.x+o.w/2+(i-1)*40,y:GY-rnd(130,160)-(i===1?12:0),r:14});
  nextSpawn=dist+o.w+speed*rnd(MIN_OBSTACLE_GAP_SECONDS,MAX_OBSTACLE_GAP_SECONDS);
}
function update(dt){
  t0+=dt;D.anim+=dt;
  speed=Math.min(720,320+t0*7);
  dist+=speed*dt;score=dist/25;
  const st=Math.floor(score/400)%4;
  if(st!==curBg){prevBg=curBg;curBg=st;fade=0;}
  if(fade<1)fade=Math.min(1,fade+dt/SCENE_FADE_SECONDS);
  if(jumpBuf>0)jumpBuf-=dt;
  if(jumpBuf>0&&D.z===0&&D.vz===0){D.vz=JV;jumpBuf=0;}
  if(D.z>0||D.vz>0){
    if(!jumpHeld&&D.vz>500)D.vz=500;
    D.vz-=G*dt*(duckHeld?2.2:1);
    D.z+=D.vz*dt;
    if(D.z<=0){D.z=0;D.vz=0;}
  }
  D.duck=duckHeld&&D.z===0;
  syncGameAudio();
  if(dist>=nextSpawn)spawn();
  const dx=speed*dt;
  obs.forEach(o=>o.x-=dx);obs=obs.filter(o=>o.x+o.w>-10);
  coins.forEach(c=>c.x-=dx);coins=coins.filter(c=>c.x>-30);
  const b=dinoBox();
  for(const o of obs)if(hit(b,{x:o.x+5,y:o.y+5,w:o.w-10,h:o.h-10})){
    if(o.t!=='fly')o.explosionAt=performance.now();
    playDeathSfx();
    gameOver();
    return;
  }
  coins=coins.filter(c=>{if(hit(b,{x:c.x-c.r,y:c.y-c.r,w:c.r*2,h:c.r*2})){coinCount++;return false;}return true;});
}

// ---- Gambar ----
function drawBg(i,alpha){
  const im=A.bg[i];
  if(!ok(im))return;
  const off=dist%W,blur=S==='run'?Math.min(7,speed*0.012):0;
  if(blur>0){
    ctx.globalAlpha=alpha*0.06;
    ctx.drawImage(im,blur-off,0,W,H);ctx.drawImage(im,W+blur-off,0,W,H);
    ctx.globalAlpha=alpha*0.12;
    ctx.drawImage(im,blur*0.45-off,0,W,H);ctx.drawImage(im,W+blur*0.45-off,0,W,H);
  }
  ctx.globalAlpha=alpha;
  ctx.drawImage(im,-off,0,W,H);ctx.drawImage(im,W-off,0,W,H);
  ctx.globalAlpha=1;
}
function drawDino(){
  let frames,index;
  if(S==='over'){
    frames=A.dino.dead;
    index=Math.min(frames.length-1,Math.floor(Math.max(0,performance.now()-overAt)/1000*12));
  }else if(D.z>0||D.vz>0){
    frames=A.dino.jump;
    const maxJumpHeight=JV*JV/(2*G);
    index=Math.min(frames.length-1,Math.floor(Math.min(1,D.z/maxJumpHeight)*frames.length));
  }else if(S==='run'&&D.duck){
    frames=A.dino.walk;
    index=Math.floor(D.anim*10)%frames.length;
  }else if(S==='run'){
    frames=A.dino.run;
    index=Math.floor(D.anim*14)%frames.length;
  }else{
    frames=A.dino.idle;
    index=Math.floor(performance.now()/1000*7)%frames.length;
  }
  const im=frames[index],duck=S==='run'&&D.duck;
  const drawWidth=180*(duck?1.12:1),drawHeight=125*(duck?0.68:1);
  const groundAnchor=111*(duck?0.68:1);
  const verticalOffset=S==='over'?0:D.z;
  if(im&&ok(im)){
    ctx.drawImage(im,DX-3-(drawWidth-180)/2,GY-verticalOffset-groundAnchor,drawWidth,drawHeight);
  }else{
    ctx.fillStyle='#8cc63f';
    ctx.fillRect(DX+10,GY-verticalOffset-(duck?56:90),70,duck?50:90);
  }
}
function drawObs(o){
  if(o.explosionAt!==undefined){
    const elapsed=(performance.now()-o.explosionAt)/1000;
    const index=Math.floor(elapsed/BARREL_EXPLOSION_FRAME_SECONDS);
    if(index>=BARREL_EXPLOSION_FRAMES.length)return;
    const frame=BARREL_EXPLOSION_FRAMES[index],size=BS*2;
    if(ok(A.barrel)){
      ctx.drawImage(A.barrel,frame.x,frame.y,frame.w,frame.h,o.x+o.w/2-size/2,o.y+o.h/2-size/2,size,size);
    }
    return;
  }
  const yy=o.t==='fly'?o.y+Math.sin(dist*0.02)*3:o.y;
  if(o.t==='fly'){
    const frame=A.crow[Math.floor(t0*12)%A.crow.length];
    if(ok(frame)){
      ctx.save();
      ctx.translate(o.x+o.w,yy);
      ctx.scale(-1,1);
      ctx.drawImage(frame,0,0,o.w,o.h);
      ctx.restore();
      return;
    }
  }
  const barrelWidth=BARREL_HEIGHT*2/3;
  for(let r=0;r<o.rows;r++)for(let c=0;c<o.cols;c++){
    if(ok(A.barrel))ctx.drawImage(A.barrel,BARREL_FRAME.x,BARREL_FRAME.y,BARREL_FRAME.w,BARREL_FRAME.h,o.x+c*BS+(BS-barrelWidth)/2,yy+r*BARREL_HEIGHT,barrelWidth,BARREL_HEIGHT);
    else{ctx.fillStyle='#b30f0f';ctx.fillRect(o.x+c*BS,yy+r*BARREL_HEIGHT,BS,BARREL_HEIGHT);}
  }
}
function outline(txt,x,y,al){
  ctx.textAlign=al;ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#000';
  ctx.strokeText(txt,x,y);ctx.fillStyle='#fff';ctx.fillText(txt,x,y);
}
const FONT='"Orbitron","Arial Black",system-ui,sans-serif';
function draw(time){
  ctx.fillStyle='#fbb048';ctx.fillRect(0,0,W,H);
  const sceneBlend=fade*fade*(3-2*fade);
  if(sceneBlend<1)drawBg(prevBg,1);
  drawBg(curBg,sceneBlend);
  if(ok(A.coin)){
    ctx.imageSmoothingEnabled=false;
    const f=Math.floor(time*10)%5;
    coins.forEach(c=>ctx.drawImage(A.coin,f*16,0,16,16,c.x-14,c.y-14+Math.sin(time*5+c.x*0.02)*2,28,28));
    ctx.imageSmoothingEnabled=true;
  }
  obs.forEach(drawObs);
  drawDino();
  const uiFont=size=>Math.max(14/scale,Math.min(size,size/scale));
  ctx.font='800 '+uiFont(30)+'px '+FONT;
  outline('SCORE : '+Math.floor(score)+' M',28,38,'left');
  outline('COIN : '+coinCount,W-28,38,'right');
  ctx.font='800 '+uiFont(14)+'px '+FONT;
  outline('REKOR : '+hi+' M',28,72,'left');
  if(S!=='run'){
    if(S!=='ready'){ctx.fillStyle='rgba(0,0,0,0.38)';ctx.fillRect(0,0,W,H);}
    ctx.font='800 '+uiFont(36)+'px '+FONT;
    if(loaded<total)outline('MEMUAT...',W/2,150,'center');
    else if(S==='ready')outline('TEKAN SPASI / KETUK UNTUK MULAI',W/2,150,'center');
    else if(S==='pause'){outline('JEDA',W/2,140,'center');ctx.font='800 '+uiFont(17)+'px '+FONT;outline('Tekan P atau ketuk untuk lanjut',W/2,190,'center');}
    else{
      const overScale=Math.min(1,H/480);
      outline('GAME OVER',W/2,110*overScale,'center');
      ctx.font='800 '+uiFont(22)+'px '+FONT;
      outline('Skor Kamu: '+Math.floor(score)+' m   Koin: '+coinCount,W/2,162*overScale,'center');
      if(newHi)outline('REKOR BARU!',W/2,202*overScale,'center');
      ctx.font='800 '+uiFont(16)+'px '+FONT;
      outline('RETRY: Enter / Spasi / ketuk',W/2,246*overScale,'center');
    }
  }
}
let last=0;
function frame(t){
  requestAnimationFrame(frame);
  const dt=Math.min(Math.max((t-last)/1000,0),0.033);last=t;
  if(S==='run')update(dt);
  draw(t/1000);
}
requestAnimationFrame(frame);
})();
