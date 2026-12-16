(() => {
  'use strict';
  const canvas = document.querySelector('#game');
  const ctx = canvas.getContext('2d');
  const overlay = document.querySelector('#overlay');
  const announcement = document.querySelector('#announcement');
  const flash = document.querySelector('#hit-flash');
  const dialogueBox = document.querySelector('#dialogue-box');
  const dialogueText = document.querySelector('#dialogue-text');
  const dialogueSpeaker = document.querySelector('#dialogue-speaker');
  const dialogueChoices = document.querySelector('#dialogue-choices');
  const endingLayer = document.querySelector('#ending-layer');
  const endingTitle = document.querySelector('#ending-title');
  const scoreEl = document.querySelector('#score');
  const moneyEl = document.querySelector('#money');
  const phaseLabel = document.querySelector('#phase-label');
  const missionTitle = document.querySelector('#mission-title');
  const targetLabel = document.querySelector('#target-label');
  const audioToggle = document.querySelector('#audio-toggle');
  const audioToggleLabel = document.querySelector('#audio-toggle-label');
  const H = 300, ground = 250;
  let W = 800, playerX = 108, renderScale = 1;
  const assetPaths = {
    forest: 'assets/hutan.jpg', fire: 'assets/karhutla.jpg',
    palm: 'assets/palm.png', coin: 'assets/coin.png', skull: 'assets/skull.png', explosion: 'assets/explosion.png',
    firefighter: 'assets/firefighter.png', firetruck: 'assets/firetruck.png', ghost:'assets/ghost.png'
  };
  for(const animation of ['idle','run','jump'])for(let index=0;index<5;index++)assetPaths[`${animation}${index}`]=`assets/frames/${animation}-${index}.png`;
  for(let index=0;index<5;index++)assetPaths[`walk${index}`]=`assets/frames/walk-${index}.png`;
  const images = {};
  const pixelForest = window.PixelForestBackground ? new window.PixelForestBackground() : null;
  const palaceCutscene = window.PalaceCutscene ? new window.PalaceCutscene() : null;
  const pixelMining = window.PixelMiningBackground ? new window.PixelMiningBackground() : null;
  const protestCutscene = window.ProtestCutscene ? new window.ProtestCutscene() : null;
  const phaseSettings = [null,
    {speed:180,bg:45,gap:[300,400],name:'FASE 1 · HUTAN',reward:10},
    {speed:200,bg:50,gap:[350,450],name:'FASE 2 · INFLASI',reward:5},
    {speed:225,bg:56,gap:[400,500],name:'FASE 3 · KARHUTLA',reward:5}
  ];
  const miningSettings = [null,
    {speed:195,bg:48,gap:[310,410],name:'TAMBANG 1 · PEMBUKAAN',reward:5},
    {speed:220,bg:54,gap:[340,440],name:'TAMBANG 2 · PENEBANGAN',reward:5},
    {speed:245,bg:60,gap:[370,470],name:'TAMBANG 3 · EKSPLOITASI',reward:5}
  ];
  const chaseSettings = {speed:315,bg:82,gap:[380,520],name:'FASE 4 · PENGEJARAN',reward:5};
  const CHASE_ZOOM = 0.78;
  const miningObstacleKinds = ['pit','log','tools'];
  const state = {mode:'ready',chapter:'forest',miningStage:1,miningTransition:null,lastMiningKind:'',protestTriggered:false,camY:0,camVelY:0,chasers:[],projectiles:[],throwCooldown:2.8,throwingChaserIndex:-1,throwWindup:0,obstaclesSuppressed:false,obsAlpha:1,score:0,money:0,phase:1,elapsed:0,lastFrame:0,lastScoreTick:0,world:0,bgOffset:0,obstacles:[],coins:[],jumpAt:null,deadAt:0,deathKind:'',announcementDone:new Set(),explosionFrame:0,phaseTransition:null,fireBlend:0,firstCoinDialogueShown:false,dialogueSequence:null,runAnimationTime:0,slowdownElapsed:0,checkpointReached:false,ending:null};
  const audioPaths={menu:'assets/audio/bg-menu.mp3',fireMusic:'assets/audio/bg-karhutla.mp3',miningMusic:'assets/audio/bg-mining.mp3',chaseBg:'assets/audio/bg-chase.mp3',deathMusic:'assets/audio/bg-death.mp3',fireAmbience:'assets/audio/ambience-karhutla.mp3',forestAmbience:'assets/audio/ambience-hutan.mp3',chill:'assets/audio/bg-chill.mp3',coin:'assets/audio/sfx-coin.mp3',jump:'assets/audio/sfx-jump.mp3',death:'assets/audio/sfx-death.mp3',cigarette:'assets/audio/sfx-cigarette.mp3',walk:'assets/audio/sfx-walk.mp3',voiceBos:'assets/audio/voice-bos.mp3',voiceDamkar:'assets/audio/voice-damkar.mp3',voiceGhost:'assets/audio/voice-ghost.mp3',voiceKacung:'assets/audio/voice-kacung.mp3',voiceCharacter:'assets/audio/voice-character.mp3'};
  const loopLevels={menu:.3,fireMusic:.36,miningMusic:.34,chaseBg:.24,deathMusic:.34,fireAmbience:.21,forestAmbience:.19,chill:.3,walk:.16};
  const loopAudio={};
  for(const key of ['menu','fireMusic','miningMusic','chaseBg','deathMusic','fireAmbience','forestAmbience','chill','walk']){const audio=new Audio(audioPaths[key]);audio.loop=true;audio.preload=key==='forestAmbience'?'none':'auto';audio.volume=0;loopAudio[key]=audio;}
  const chaseTracks=['assets/audio/chase-funk-abnormal.m4a','assets/audio/chase-gozalo.m4a','assets/audio/chase-matadora.m4a','assets/audio/chase-uranium.m4a'];
  const chaseMusic=new Audio();chaseMusic.preload='auto';chaseMusic.volume=0;
  const recentChaseTracks=[];let currentChaseTrack='',chaseMusicFade=null,chaseMusicTarget=0;
  const voiceFiles={
    Bos:'voiceBos',
    Damkar:'voiceDamkar',
    Hantu:'voiceGhost',
    Kacung:'voiceKacung',
    Karakter:'voiceCharacter',
    'Karakter Utama':'voiceCharacter',
    Warga:'voiceDamkar',
    'Warga 1':'voiceDamkar',
    'Warga 2':'voiceDamkar',
    'Pemimpin Warga':'voiceDamkar',
    'Pekerja Tambang':'voiceKacung',
    'Mandor Pekerja Tambang':'voiceKacung'
  };
  const dialogueVolume=.96,sfxVolumes={coin:.14,jump:.06,death:.34,cigarette:.28};
  const audioFades=new Map(),audioFadeTargets=new Map(),activeSfx=new Set();
  let audioEnabled=false,audioUnlocked=false,audioPreferenceSet=false,activeVoice=null;

  function updateAudioToggle(){
    if(!audioToggle)return;
    audioToggle.setAttribute('aria-pressed',String(audioEnabled));
    audioToggle.setAttribute('aria-label',audioEnabled?'Matikan audio':'Aktifkan audio');
    if(audioToggleLabel)audioToggleLabel.textContent=audioEnabled?'AUDIO AKTIF':'AKTIFKAN AUDIO';
  }
  function fadeLoopAudio(key,target,duration=900){
    const audio=loopAudio[key];if(!audio)return;
    if(target>0&&(!audioEnabled||!audioUnlocked))return;
    if(audioFadeTargets.get(key)===target)return;
    audioFadeTargets.set(key,target);
    const previous=audioFades.get(key);if(previous)cancelAnimationFrame(previous);
    if(target>0&&audio.paused){audio.currentTime=0;audio.volume=0;audio.play().catch(()=>{});}
    const from=audio.volume,start=performance.now();
    if(duration<=0){audio.volume=target;if(target===0){audio.pause();audio.currentTime=0;}audioFades.delete(key);return;}
    const frame=()=>{
      const progress=Math.min(1,(performance.now()-start)/duration),ease=progress*progress*(3-2*progress);
      audio.volume=from+(target-from)*ease;
      if(progress<1){audioFades.set(key,requestAnimationFrame(frame));return;}
      audioFades.delete(key);audio.volume=target;
      if(target===0){audio.pause();audio.currentTime=0;}
    };
    audioFades.set(key,requestAnimationFrame(frame));
  }
  function isChaseAudioActive(){
    const ended=['ready','dead','over'].includes(state.mode),stage=state.ending?.stage||'';
    const escapeSprinting=state.mode==='ending'&&((stage==='protest-escape'&&state.ending.elapsed>=.42)||stage==='chase-fade'||stage==='chase-title-1'||stage==='chase-title-2');
    return (state.chapter==='chase'&&!ended)||escapeSprinting;
  }
  function fadeChaseMusic(target,duration=1500){
    if(target>0&&(!audioEnabled||!audioUnlocked))return;
    if(chaseMusicTarget===target&&(target===0||(!chaseMusic.paused&&currentChaseTrack)))return;
    chaseMusicTarget=target;
    if(chaseMusicFade){cancelAnimationFrame(chaseMusicFade);chaseMusicFade=null;}
    if(target>0&&!currentChaseTrack){
      const recent=new Set(recentChaseTracks.slice(-2));
      const available=chaseTracks.filter(track=>!recent.has(track));
      currentChaseTrack=available[Math.floor(Math.random()*available.length)];
      recentChaseTracks.push(currentChaseTrack);
      if(recentChaseTracks.length>2)recentChaseTracks.shift();
      chaseMusic.src=currentChaseTrack;chaseMusic.currentTime=0;chaseMusic.volume=0;chaseMusic.load();
    }
    if(target>0&&chaseMusic.paused){chaseMusic.play().catch(()=>{});}
    const from=chaseMusic.volume,start=performance.now();
    if(duration<=0){
      chaseMusic.volume=target;
      if(target===0){chaseMusic.pause();chaseMusic.currentTime=0;currentChaseTrack='';}
      return;
    }
    const frame=()=>{
      const progress=Math.min(1,(performance.now()-start)/duration),ease=progress*progress*(3-2*progress);
      chaseMusic.volume=from+(target-from)*ease;
      if(progress<1){chaseMusicFade=requestAnimationFrame(frame);return;}
      chaseMusicFade=null;chaseMusic.volume=target;
      if(target===0){chaseMusic.pause();chaseMusic.currentTime=0;currentChaseTrack='';}
    };
    chaseMusicFade=requestAnimationFrame(frame);
  }
  chaseMusic.addEventListener('ended',()=>{
    currentChaseTrack='';
    if(audioEnabled&&audioUnlocked&&isChaseAudioActive()){
      const target=chaseMusicTarget||.2;chaseMusicTarget=0;
      fadeChaseMusic(target,1100);
    }
  });
  function syncBackgroundAudio(){
    const ended=['ready','dead','over'].includes(state.mode),stage=state.ending?.stage||'';
    const dialogueDuck=state.dialogueSequence?.lines?.length ? .55 : 1;
    const audioActive=audioEnabled&&audioUnlocked;
    const menuOn=state.mode==='ready';
    const deathMusicOn=state.mode==='dead'||state.mode==='over';
    const fireChapter=state.chapter==='forest'&&state.phase===3;
    const forestChill=state.chapter==='forest'&&state.phase<3&&!ended&&state.mode!=='ready';
    const forestAmbienceOn=state.chapter==='forest'&&state.phase<3&&!ended;
    const miningChill=state.chapter==='mining'&&state.mode==='running'&&state.miningStage<3;
    const escapeSprinting=state.mode==='ending'&&((stage==='protest-escape'&&state.ending.elapsed>=.42)||stage==='chase-fade'||stage==='chase-title-1'||stage==='chase-title-2');
    const chaseAudioOn=(state.chapter==='chase'&&!ended)||escapeSprinting;
    const miningFire=state.chapter==='mining'&&state.miningStage===3&&!ended&&!escapeSprinting;
    const palaceWalking=state.mode==='ending'&&(stage==='palace-enter'||(stage==='palace-exit'&&state.ending.elapsed>=.6)||stage==='protest-walk'||stage==='protest-escape'||(stage==='protest-argument'&&Boolean(protestCutscene?.isHeroMoving?.())));
    const ghostStages=['ghost-black','ghost-walk','ghost-dialogue','ghost-fade','ghost-return-black'];
    const fireOverStages=['rescue-fade','good-title','mystery-title','final-black','palace-fade-in','palace-enter','palace-dialogue','palace-exit','palace-fade-out','mining-reveal','mining-dialogue'];
    const protestStages=['protest-notice','protest-walk','protest-ask','protest-pan-right','protest-argument','protest-escape','chase-fade','chase-title-1','chase-title-2'];
    const fireMusicOn=(fireChapter&&!ended&&state.mode!=='ending')||(miningFire&&!ended&&!protestStages.includes(stage));
    const fireAmbienceOn=fireChapter&&!ended&&!ghostStages.includes(stage)&&!fireOverStages.includes(stage);
    const miningMusicOn=state.chapter==='mining'&&!ended&&!escapeSprinting;
    fadeLoopAudio('menu',audioActive&&menuOn?loopLevels.menu:0,menuOn?700:1000);
    fadeLoopAudio('deathMusic',audioActive&&deathMusicOn?loopLevels.deathMusic:0,deathMusicOn?1100:900);
    fadeLoopAudio('chill',audioActive&&(forestChill||miningChill)?loopLevels.chill*dialogueDuck:0,forestChill||miningChill?1100:1200);
    fadeLoopAudio('forestAmbience',audioActive&&forestAmbienceOn?loopLevels.forestAmbience*dialogueDuck:0,forestAmbienceOn?1300:1600);
    fadeLoopAudio('fireMusic',audioActive&&fireMusicOn?loopLevels.fireMusic*dialogueDuck:0,fireMusicOn?1600:900);
    fadeLoopAudio('fireAmbience',audioActive&&fireAmbienceOn?loopLevels.fireAmbience*dialogueDuck:0,fireAmbienceOn?1100:1400);
    fadeLoopAudio('miningMusic',audioActive&&miningMusicOn?loopLevels.miningMusic*dialogueDuck:0,miningMusicOn?1300:900);
    fadeLoopAudio('chaseBg',audioActive&&chaseAudioOn?loopLevels.chaseBg*dialogueDuck:0,chaseAudioOn?1600:900);
    fadeChaseMusic(audioActive&&chaseAudioOn?.2*dialogueDuck:0,chaseAudioOn?1800:900);
    fadeLoopAudio('walk',audioActive&&palaceWalking?loopLevels.walk:0,palaceWalking?180:220);
  }
  function unlockAudio(){
    audioUnlocked=true;
    if(!audioPreferenceSet)audioEnabled=true;
    updateAudioToggle();syncBackgroundAudio();
  }
  function tryMenuAutoplay(){
    const menu=loopAudio.menu;menu.volume=0;
    menu.play().then(()=>{
      if(audioPreferenceSet&&!audioEnabled){menu.pause();menu.currentTime=0;return;}
      audioEnabled=true;audioUnlocked=true;updateAudioToggle();syncBackgroundAudio();
    }).catch(()=>{if(!audioPreferenceSet)updateAudioToggle();});
  }
  function stopActiveVoice(){if(activeVoice){activeVoice.pause();activeVoice.currentTime=0;activeVoice=null;}}
  function playDialogueVoice(speaker){
    if(!audioEnabled||!audioUnlocked)return;
    const key=voiceFiles[speaker]||voiceFiles.Karakter;stopActiveVoice();
    const audio=new Audio(audioPaths[key]);audio.volume=dialogueVolume;audio.loop=true;audio.preload='auto';activeVoice=audio;
    audio.play().catch(()=>{});
  }
  function playAudioEffect(name){
    if(!audioEnabled||!audioUnlocked||!audioPaths[name])return;
    const audio=new Audio(audioPaths[name]);audio.volume=sfxVolumes[name]??.65;audio.preload='auto';activeSfx.add(audio);
    audio.addEventListener('ended',()=>activeSfx.delete(audio),{once:true});audio.play().catch(()=>activeSfx.delete(audio));
  }
  function setAudioEnabled(enabled){
    audioPreferenceSet=true;audioEnabled=enabled;
    if(enabled)audioUnlocked=true;
    else{stopActiveVoice();fadeChaseMusic(0,0);for(const audio of activeSfx){audio.pause();audio.currentTime=0;}activeSfx.clear();}
    updateAudioToggle();syncBackgroundAudio();
  }

  function loadImage(key, path) {
    return new Promise((resolve, reject) => {
      const img = new Image(); img.onload=()=>{images[key]=img;resolve();}; img.onerror=()=>reject(new Error(`Tidak dapat memuat ${path}`)); img.src=path;
    });
  }
  function resizeGame(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    canvas.width=Math.round(rect.width);canvas.height=Math.round(rect.height);
    renderScale=canvas.height/H;W=canvas.width/renderScale;playerX=W*.135;
    ctx.setTransform(renderScale,0,0,renderScale,0,0);
    if(state.mode==='ready')drawWorld(performance.now(),0,0);
  }
  function sprite(key, frame, x, y, w, h, count=5) {
    const img=images[key], source=img;if(!img)return;
    const fw=img.naturalWidth/count;
    ctx.drawImage(source,Math.floor(frame%count)*fw,0,fw,img.naturalHeight,x,y,w,h);
  }
  function drawSafetyHelmet(cx,topY){
    ctx.save();
    ctx.translate(cx,topY);
    ctx.lineJoin='round';ctx.lineCap='round';
    // Cel-shaded yellow hard hat matching protagonist's thick dark outline style
    ctx.fillStyle='#f7c931';ctx.strokeStyle='#18161f';ctx.lineWidth=1.8;
    ctx.beginPath();
    ctx.moveTo(-11.5,5.5);
    ctx.quadraticCurveTo(-11.5,-5.5,0,-6.2);
    ctx.quadraticCurveTo(11.5,-5.5,11.5,5.5);
    ctx.closePath();
    ctx.fill();ctx.stroke();
    // Warm right-side gold shading
    ctx.fillStyle='#d99d1c';
    ctx.beginPath();
    ctx.moveTo(2,-5.8);
    ctx.quadraticCurveTo(10.5,-4.5,10.8,5);
    ctx.lineTo(4.5,5);
    ctx.quadraticCurveTo(5.5,-2,2,-5.8);
    ctx.closePath();
    ctx.fill();
    // Top center safety crest ridge
    ctx.fillStyle='#ffe166';ctx.strokeStyle='#18161f';ctx.lineWidth=1.4;
    ctx.beginPath();
    ctx.moveTo(-2.2,-6.5);ctx.lineTo(2.8,-6.5);ctx.lineTo(3.6,3.2);ctx.lineTo(-2.8,3.2);ctx.closePath();
    ctx.fill();ctx.stroke();
    // Specular shine spot on upper-left dome
    ctx.fillStyle='#fff6b3';
    ctx.beginPath();ctx.ellipse(-5.5,-1.5,2.5,1.2,-0.45,0,Math.PI*2);ctx.fill();
    // Forward-pointing helmet brim
    ctx.fillStyle='#f0b922';ctx.strokeStyle='#18161f';ctx.lineWidth=1.7;
    ctx.beginPath();
    ctx.moveTo(-12.5,5.2);
    ctx.quadraticCurveTo(1,3.2,14.8,5.6);
    ctx.quadraticCurveTo(14.5,8.0,11.5,7.8);
    ctx.quadraticCurveTo(0,6.6,-12,7.2);
    ctx.closePath();
    ctx.fill();ctx.stroke();
    ctx.restore();
  }
  function getWorldViewW(){return state.chapter==='chase'?W/CHASE_ZOOM:W;}
  function getActivePlayerX(){return state.chapter==='chase'?getWorldViewW()*.50-21:playerX;}
  function drawCharacterAt(key, frame, baseX, jumpHeight=0, faceLeft=false, withHelmet=false) {
    const img=images[`${key}${Math.floor(frame%5)}`];if(!img)return;
    const characterHeight=60,width=characterHeight*img.naturalWidth/img.naturalHeight;
    const drawX=baseX+21-width/2,drawY=ground-characterHeight-jumpHeight;
    ctx.save();
    if(faceLeft){ctx.translate(baseX+21,0);ctx.scale(-1,1);ctx.drawImage(img,-width/2,drawY,width,characterHeight);}
    else ctx.drawImage(img,drawX,drawY,width,characterHeight);
    ctx.restore();
    if(withHelmet){
      const fIdx=Math.floor(frame%5);
      const bob=key==='run'?(fIdx%2===0?-0.8:0.8):key==='jump'?-1.5:0;
      const shiftX=(key==='run'?2.2:key==='jump'?1.5:0.8)*(faceLeft?-1:1);
      drawSafetyHelmet(baseX+21+shiftX,drawY+4.5+bob);
    }
  }
  function drawCharacter(key, frame, jumpHeight=0) {
    drawCharacterAt(key,frame,getActivePlayerX(),jumpHeight,false,state.chapter==='mining'||state.chapter==='chase');
  }
  function activePhaseConfig(){
    if(state.chapter==='chase')return chaseSettings;
    return state.chapter==='mining'?miningSettings[state.miningStage]:phaseSettings[state.phase];
  }
  function randomGap(){const range=activePhaseConfig().gap;return range[0]+Math.random()*(range[1]-range[0]);}
  function nextMiningObstacleKind(){
    const pool=miningObstacleKinds.filter(k=>k!==state.lastMiningKind);
    const kind=pool[Math.floor(Math.random()*pool.length)];
    state.lastMiningKind=kind;
    return kind;
  }
  function obstacleWidth(o){
    if(o.kind==='pit')return 56;
    if(o.kind==='log')return 52;
    if(o.kind==='tools')return 48;
    return 48;
  }
  function resetGame(){
    if(state.chapter==='chase'){startChaseGameplay(true);return;}
    if(state.chapter==='mining'){startMiningGameplay(true);return;}
    state.mode='running';state.chapter='forest';state.protestTriggered=false;state.camY=0;state.camVelY=0;state.chasers=[];state.projectiles=[];state.obstaclesSuppressed=false;state.obsAlpha=1;state.score=0;state.money=0;state.phase=1;state.elapsed=0;state.world=0;state.bgOffset=0;if(pixelForest)pixelForest.reset();state.obstacles=[];state.coins=[];state.jumpAt=null;state.lastScoreTick=performance.now();state.lastFrame=0;state.announcementDone.clear();state.phaseTransition=null;state.fireBlend=0;state.firstCoinDialogueShown=false;state.dialogueSequence=null;state.runAnimationTime=0;state.slowdownElapsed=0;state.checkpointReached=false;dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;dialogueText.textContent='';
    if(missionTitle)missionTitle.textContent='Cari duit buat beli ipong kupih';
    if(targetLabel)targetLabel.innerHTML='TARGET <b>750</b>';
    phaseLabel.textContent=phaseSettings[1].name;
    overlay.querySelector('.title-mark').innerHTML='<span>WNI</span> RUN';overlay.querySelector('.intro-copy').textContent='BERLARI DAN KUMPULKAN UANG SEBANYAK-BANYAKNYA';overlay.querySelector('#start-button').innerHTML='<span>▶</span> MULAI BERLARI';overlay.querySelector('.hint').textContent='TEKAN TOMBOL UNTUK MULAI';
    state.obstacles.push({x:W+100,kind:'palm'});state.obstacles.push({x:W+100+350+Math.random()*40,kind:'palm'});
    state.coins.push({x:(state.obstacles[0].x+48+state.obstacles[1].x)/2,claimed:false});
    scoreEl.textContent='0000';moneyEl.textContent='0000';overlay.classList.add('hidden');announcement.className='announcement';announcement.textContent='';
    syncBackgroundAudio();requestAnimationFrame(loop);
  }
  function startMiningGameplay(isRetry=false){
    state.mode='running';state.chapter='mining';state.miningStage=1;state.miningTransition=null;state.lastMiningKind='';state.protestTriggered=false;state.camY=0;state.camVelY=0;state.chasers=[];state.projectiles=[];state.obstaclesSuppressed=false;state.obsAlpha=1;
    state.score=0;if(isRetry)state.money=0;
    state.elapsed=0;state.world=0;state.bgOffset=0;if(pixelMining)pixelMining.reset();
    state.obstacles=[];state.coins=[];state.jumpAt=null;state.lastScoreTick=performance.now();state.lastFrame=0;
    state.announcementDone.clear();state.phaseTransition=null;state.dialogueSequence=null;state.runAnimationTime=0;state.slowdownElapsed=0;state.ending=null;
    document.body.classList.remove('cinematic-mode');
    endingLayer.classList.remove('active');endingLayer.setAttribute('aria-hidden','true');endingLayer.style.backgroundColor='rgba(0,0,0,0)';endingTitle.textContent='';endingTitle.style.opacity='0';
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;dialogueSpeaker.hidden=true;dialogueText.textContent='';
    overlay.classList.add('hidden');announcement.className='announcement';announcement.textContent='';
    phaseLabel.textContent=miningSettings[1].name;
    if(missionTitle)missionTitle.textContent='Bertahanlah sebagai buruh di area pertambangan.';
    if(targetLabel)targetLabel.innerHTML='TAHAP <b>1/3</b> · +500';
    scoreEl.textContent='0000';moneyEl.textContent=String(state.money).padStart(4,'0');
    const firstX=W+120,secondX=firstX+360+Math.random()*45;
    const k1=nextMiningObstacleKind(),k2=nextMiningObstacleKind();
    state.obstacles.push({x:firstX,kind:k1});state.obstacles.push({x:secondX,kind:k2});
    state.coins.push({x:(firstX+obstacleWidth(state.obstacles[0])+secondX)/2,claimed:false});
    syncBackgroundAudio();requestAnimationFrame(loop);
  }
  function createChasePack(){
    return [
      {slot:0,isForeman:true,toolPose:'point',seed:0.1,scale:1.0,jumpAt:null,jumpH:0,throwing:false},
      {slot:1,isForeman:false,toolPose:'pickaxe',seed:1.3,scale:0.96,jumpAt:null,jumpH:0,throwing:false},
      {slot:2,isForeman:false,toolPose:'shovel',seed:2.5,scale:0.94,jumpAt:null,jumpH:0,throwing:false},
      {slot:3,isForeman:false,toolPose:'pickaxe',seed:3.7,scale:0.91,jumpAt:null,jumpH:0,throwing:false}
    ];
  }
  function startChaseGameplay(isRetry=false){
    state.mode='running';state.chapter='chase';state.miningStage=3;state.miningTransition=null;state.lastMiningKind='';
    state.camY=0;state.camVelY=0;state.chasers=createChasePack();state.projectiles=[];state.throwCooldown=2.8;state.throwingChaserIndex=-1;state.throwWindup=0;state.obstaclesSuppressed=false;state.obsAlpha=1;
    if(isRetry){state.score=2000;}
    state.elapsed=0;state.world=0;state.bgOffset=0;
    state.obstacles=[];state.coins=[];state.jumpAt=null;state.lastScoreTick=performance.now();state.lastFrame=0;
    state.announcementDone.clear();state.phaseTransition=null;state.dialogueSequence=null;state.runAnimationTime=0;state.slowdownElapsed=0;state.ending=null;
    document.body.classList.remove('cinematic-mode');
    endingLayer.classList.remove('active');endingLayer.setAttribute('aria-hidden','true');endingLayer.style.backgroundColor='rgba(0,0,0,0)';endingTitle.textContent='';endingTitle.style.opacity='0';
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;dialogueSpeaker.hidden=true;dialogueText.textContent='';
    overlay.classList.add('hidden');announcement.className='announcement';announcement.textContent='';
    phaseLabel.textContent=chaseSettings.name;
    if(missionTitle)missionTitle.textContent='Lari sekuat tenaga! Hindari rintangan dan lemparan alat tambang!';
    if(targetLabel)targetLabel.innerHTML='KABUR · <b>SECEPATNYA</b>';
    scoreEl.textContent=String(state.score).padStart(4,'0');moneyEl.textContent=String(state.money).padStart(4,'0');
    const vw=getWorldViewW();
    const firstX=vw+120,secondX=firstX+430+Math.random()*65;
    const k1=nextMiningObstacleKind(),k2=nextMiningObstacleKind();
    state.obstacles.push({x:firstX,kind:k1});state.obstacles.push({x:secondX,kind:k2});
    state.coins.push({x:(firstX+obstacleWidth(state.obstacles[0])+secondX)/2,claimed:false});
    syncBackgroundAudio();requestAnimationFrame(loop);
  }
  function beginProtestCutscene(){
    state.mode='ending';state.ending={stage:'protest-notice',elapsed:0,shoutStarted:false};
    state.dialogueSequence=null;state.obstacles=[];state.coins=[];state.projectiles=[];state.jumpAt=null;state.camY=0;state.camVelY=0;
    if(protestCutscene)protestCutscene.reset();
    document.body.classList.add('cinematic-mode');overlay.classList.add('hidden');
    endingLayer.classList.add('active');endingLayer.setAttribute('aria-hidden','false');setEndingCard('',0,0);
    startDialogueSequence([{speaker:'Karakter Utama',text:'Ada apa ini?',holdAfter:1.1}],performance.now());
    syncBackgroundAudio();
  }
  function startOrJump(){
    unlockAudio();
    if(state.mode==='over'){
      if(state.chapter==='chase'){resetGame();return;}
      if(state.chapter==='mining'){returnToMiningMenu();return;}
      returnToTitle();return;
    }
    if(state.mode==='ready'){resetGame();return;}
    if(state.mode==='running'&&state.jumpAt===null){state.jumpAt=performance.now();playAudioEffect('jump');}
  }
  function jumpHeight(now){if(state.jumpAt===null)return 0;const t=(now-state.jumpAt)/1000;if(t>=1){state.jumpAt=null;return 0;}return Math.sin(Math.PI*t)*115;}
  function currentPhase(){return state.score<=250?1:state.score<=500?2:3;}
  function currentMiningStage(){return state.score<=500?1:state.score<=1000?2:3;}
  function announceMiningStage(stage){
    if(state.announcementDone.has(`m${stage}`))return;state.announcementDone.add(`m${stage}`);
    announcement.innerHTML=stage===2?'<span class="announcement-title">PENEBANGAN MASIF</span><span class="announcement-detail">PEPOHONAN MULAI JARANG, ALAT BERAT SEMAKIN BANYAK BERDATANGAN.</span>':'<span class="announcement-title">EKSPLOITASI PARAH</span><span class="announcement-detail">HUTAN HABIS TERKERUK, ASAP ALAT BERAT MENYELIMUTI PERTAMBANGAN.</span>';
    announcement.className=`announcement show invasi${stage===3?' bencana':''}`;
    setTimeout(()=>{announcement.classList.add('fade-out');setTimeout(()=>{
      announcement.className='announcement';
      if(state.mode!=='running'||state.chapter!=='mining'||state.miningStage!==stage)return;
      const lines=stage===2?[
        {speaker:'Karakter',text:'Wowww',holdAfter:1},
        {speaker:'Karakter',text:'Semakin dalam aku masuk, semakin banyak juga pohon yang ditebang ya',holdAfter:1},
        {speaker:'Karakter',text:'Yaa gak heran sih',holdAfter:1},
        {speaker:'Karakter',text:'Namanya juga area per tambangan',holdAfter:1}
      ]:[
        {speaker:'Karakter',text:'Pemandangannya semakin parah disini',holdAfter:1},
        {speaker:'Karakter',text:'Apakah memang semua pertambangan begini?',holdAfter:1}
      ];
      startDialogueSequence(lines,performance.now());
    },500);},3000);
  }
  function announcePhase(phase){
    if(state.announcementDone.has(phase))return;state.announcementDone.add(phase);
    announcement.innerHTML=phase===2?'<span class="announcement-title">INFLASI</span><span class="announcement-detail">NILAI RUPIAH MENURUT, POIN DARI KOIN YANG KAMU DAPATKAN KINI BERKURANG.</span>':'BENCANA ALAM';announcement.className=`announcement show${phase===2?' invasi':''}${phase===3?' bencana':''}`;
    if(phase===2){setTimeout(()=>{announcement.classList.add('fade-out');setTimeout(()=>{announcement.className='announcement';if(state.mode==='running'&&state.phase===2)startDialogueSequence([{text:'apa ini? inflasi?',holdAfter:1},{text:'Halah!! Orang desa kayak aku kan ga pake dolar',holdAfter:1},{text:'Aman aja lahh',holdAfter:1},{text:'Tunggu...',holdAfter:1},{text:'Rupiah yang kudapatkan berkurang menjadi lima?',holdAfter:1},{text:'apa yang terjadi?',holdAfter:1}],performance.now());},500);},3500);}
    else {setTimeout(()=>{announcement.classList.add('blink');setTimeout(()=>{announcement.className='announcement';},1000);},3500);}
  }
  function updatePhase(){
    if(state.chapter==='mining'){
      const next=currentMiningStage();
      if(next!==state.miningStage){
        state.miningTransition={from:state.miningStage,to:next,elapsed:0,duration:2.4};
        state.miningStage=next;
        phaseLabel.textContent=miningSettings[next].name;
        if(targetLabel)targetLabel.innerHTML=next<3?`TAHAP <b>${next}/3</b> · +500`:'TARGET <b>2000</b>';
        announceMiningStage(next);syncBackgroundAudio();
      }
      return;
    }
    const next=currentPhase();if(next!==state.phase){if(next===3)state.phaseTransition={elapsed:0,duration:2.6,dialogueStarted:false};state.phase=next;phaseLabel.textContent=phaseSettings[next].name;announcePhase(next);syncBackgroundAudio();}
  }
  function startDialogueSequence(lines,now,options={}){
    const waitForInput=options.waitForInput??options.waitForEnter??(state.mode!=='running');
    state.dialogueSequence={lines,index:0,lineStartedAt:now,showChoicesOnComplete:options.showChoicesOnComplete??false,waitForInput,revealed:false};
    dialogueBox.classList.toggle('await-enter',waitForInput);
    dialogueText.textContent='';dialogueSpeaker.textContent='';dialogueSpeaker.hidden=true;dialogueChoices.hidden=true;
    dialogueBox.classList.add('visible');dialogueBox.setAttribute('aria-hidden','false');syncBackgroundAudio();
  }
  function advanceDialogueByInput(){
    const sequence=state.dialogueSequence;
    if(!sequence||!sequence.waitForInput)return false;
    const now=performance.now();
    const line=sequence.lines[sequence.index];
    if(!line)return false;
    if(sequence.revealed){
      sequence.index++;
      sequence.lineStartedAt=now;
      sequence.revealed=false;
      stopActiveVoice();
    }else{
      sequence.revealed=true;
    }
    updateDialogue(now);
    return true;
  }
  function startFirstCoinDialogue(now){state.firstCoinDialogueShown=true;startDialogueSequence([{text:'Aku bisa mendapatkan 10 Rupiah hanya dengan mengambil satu koin?',totalDuration:5},{text:'Kerenn',totalDuration:2}],now,{waitForInput:false});}
  function updateDialogue(now){
    const sequence=state.dialogueSequence;if(!sequence)return;
    let elapsed=(now-sequence.lineStartedAt)/1000,line=sequence.lines[sequence.index];
    while(line&&!sequence.waitForInput&&elapsed>=(line.totalDuration??line.text.length/32+(line.holdAfter??1))){
      sequence.lineStartedAt+=(line.totalDuration??line.text.length/32+(line.holdAfter??1))*1000;
      sequence.index++;line=sequence.lines[sequence.index];elapsed=(now-sequence.lineStartedAt)/1000;
    }
    if(!line){const showChoices=sequence.showChoicesOnComplete;state.dialogueSequence=null;stopActiveVoice();syncBackgroundAudio();if(showChoices){state.mode='choice';dialogueSpeaker.textContent='';dialogueSpeaker.hidden=true;dialogueText.textContent='Pilih tindakanmu:';dialogueText.dataset.typing='false';dialogueChoices.hidden=false;}else{dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueSpeaker.textContent='';dialogueSpeaker.hidden=true;dialogueText.textContent='';}return;}
    if(sequence.audioLineIndex!==sequence.index){sequence.audioLineIndex=sequence.index;playDialogueVoice(line.speaker||'Karakter');}
    dialogueSpeaker.textContent=line.speaker?`${line.speaker}:`:'';dialogueSpeaker.hidden=!line.speaker;
    const visibleCharacters=sequence.waitForInput&&sequence.revealed?line.text.length:Math.min(line.text.length,Math.floor(elapsed*32));
    dialogueText.textContent=line.text.slice(0,visibleCharacters);
    dialogueText.dataset.typing=visibleCharacters<line.text.length?'true':'false';
    if(visibleCharacters>=line.text.length)stopActiveVoice();
    if(sequence.waitForInput&&visibleCharacters>=line.text.length)sequence.revealed=true;
  }
  function drawBackground(dt,now=performance.now()){
    const isStaticBg=dt<=0||['dialogue','choice','ending','ready','dead','over'].includes(state.mode);
    if((state.chapter==='mining'||state.chapter==='chase')&&pixelMining){
      const vw=getWorldViewW();
      let stageFrom=state.miningStage,stageTo=state.miningStage,blend=1;
      if(state.chapter==='chase'){stageFrom=3;stageTo=3;blend=1;}
      else if(state.miningTransition){
        if(state.mode==='running')state.miningTransition.elapsed+=dt;
        const t=Math.min(1,state.miningTransition.elapsed/state.miningTransition.duration);
        blend=t*t*(3-2*t);
        stageFrom=state.miningTransition.from;stageTo=state.miningTransition.to;
        if(t>=1)state.miningTransition=null;
      }
      const cfg=activePhaseConfig();
      if(!isStaticBg)pixelMining.update(dt,cfg.bg,cfg.speed);
      const topY=state.chapter==='chase'?-(H/CHASE_ZOOM-H):0;
      pixelMining.drawBackground(ctx,vw,stageFrom,stageTo,blend,isStaticBg,state.camY,topY);
      pixelMining.drawGround(ctx,vw,stageFrom,stageTo,blend,state.camY);
      if(state.chapter==='chase'&&!isStaticBg){
        // Subtle rushing speed lines across the wide panoramic view!
        ctx.save();
        ctx.strokeStyle='rgba(255, 232, 196, 0.14)';
        ctx.lineWidth=1.5;
        for(let i=0;i<9;i++){
          const lx=((vw-((now*0.72+i*149)%(vw+140)))+vw)%(vw+140)-70;
          const ly=-40+(i*34)%265;
          ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(lx+44+(i%3)*18,ly);ctx.stroke();
        }
        ctx.restore();
      }
      return;
    }
    if(!pixelForest&&!images.forest)return;
    let fireBlend=state.phase===3?1:0;
    if(state.phaseTransition&&state.phase===3){
      if(state.mode==='running')state.phaseTransition.elapsed+=dt;
      const t=Math.min(1,state.phaseTransition.elapsed/state.phaseTransition.duration);
      fireBlend=t*t*(3-2*t);
      if(t>=.5&&!state.phaseTransition.dialogueStarted&&state.mode==='running'){
        state.phaseTransition.dialogueStarted=true;
        startDialogueSequence([{text:'Apa ini?',holdAfter:1},{text:'Kebakaran Hutan?!?!',holdAfter:1},{text:'Siapa yang membakarnya?',holdAfter:1}],performance.now());
      }
      if(t>=1)state.phaseTransition=null;
    }
    state.fireBlend=fireBlend;
    const bgSpeed=state.phase===3?phaseSettings[2].bg+(phaseSettings[3].bg-phaseSettings[2].bg)*fireBlend:phaseSettings[state.phase].bg;
    const groundSpeed=phaseSettings[state.phase].speed;
    if(pixelForest&&!isStaticBg)pixelForest.update(dt,bgSpeed,groundSpeed);
    state.bgOffset=(state.bgOffset+bgSpeed*dt)%W;
    const x=-state.bgOffset;
    const drawTiles=image=>{ctx.drawImage(image,x,0,W,H);ctx.drawImage(image,x+W,0,W,H);};
    if(fireBlend<1){
      if(pixelForest)pixelForest.drawForest(ctx,W,1-fireBlend);
      else if(images.forest){ctx.globalAlpha=1-fireBlend;drawTiles(images.forest);}
    }
    if(fireBlend>0){
      if(pixelForest)pixelForest.drawFire(ctx,W,fireBlend,isStaticBg);
      else if(images.fire){ctx.globalAlpha=fireBlend;drawTiles(images.fire);}
    }
    ctx.globalAlpha=1;
    const topShade=ctx.createLinearGradient(0,0,0,72);
    if(fireBlend<1){
      topShade.addColorStop(0,`rgba(8,22,14,${(.46*(1-fireBlend)).toFixed(3)})`);
      topShade.addColorStop(1,'rgba(8,22,14,0)');
      ctx.fillStyle=topShade;ctx.fillRect(0,0,W,72);
    }
    if(fireBlend>0){
      const fireTopShade=ctx.createLinearGradient(0,0,0,72);
      fireTopShade.addColorStop(0,`rgba(16,6,12,${(.38*fireBlend).toFixed(3)})`);
      fireTopShade.addColorStop(1,'rgba(16,6,12,0)');
      ctx.fillStyle=fireTopShade;ctx.fillRect(0,0,W,72);
    }
    const gradient=ctx.createLinearGradient(0,180,0,H);gradient.addColorStop(0,'rgba(17,34,25,0)');gradient.addColorStop(1,'rgba(12,26,19,.22)');ctx.fillStyle=gradient;ctx.fillRect(0,180,W,H-180);
    if(pixelForest){
      if(fireBlend<1)pixelForest.drawGround(ctx,W,1-fireBlend);
      if(fireBlend>0)pixelForest.drawFireGround(ctx,W,fireBlend);
    }else{
      const mixColor=(a,b,t)=>{const aa=[parseInt(a.slice(1,3),16),parseInt(a.slice(3,5),16),parseInt(a.slice(5,7),16)],bb=[parseInt(b.slice(1,3),16),parseInt(b.slice(3,5),16),parseInt(b.slice(5,7),16)];return `rgb(${aa.map((v,i)=>Math.round(v+(bb[i]-v)*t)).join(',')})`;};
      ctx.fillStyle=mixColor('#27412c','#37252d',fireBlend);ctx.fillRect(0,ground,W,H-ground);
      ctx.fillStyle=mixColor('#52733d','#603743',fireBlend);ctx.fillRect(0,ground,W,2);
    }
  }
  function drawPlayer(now,height){
    const px=getActivePlayerX();
    const isJump=state.jumpAt!==null,standing=['ready','dialogue','choice'].includes(state.mode);
    const runRate=state.chapter==='chase'?92:125;
    const frame=isJump?Math.floor(now/90)%5:standing?Math.floor(now/320)%5:Math.floor(state.runAnimationTime/runRate)%5;
    const key=state.mode==='dead'?(state.deathKind==='skull'?'skull':'explosion'):isJump?'jump':standing?'idle':'run';
    if(key==='explosion'){sprite(key,Math.floor((now-state.deadAt)/70),px-13,ground-72,64,64,1);return;}
    if(key==='skull'){sprite(key,0,px+5,ground-25,24,24,1);return;}
    drawCharacter(key,frame,height);
  }
  function drawBurningObstacle(obstacle,now,opacity=1){
    if(opacity<=0)return;ctx.save();ctx.globalAlpha*=opacity;
    const center=obstacle.x+24,top=ground-60;
    const glow=ctx.createRadialGradient(center,ground-24,4,center,ground-27,45);
    glow.addColorStop(0,'rgba(255,104,23,.32)');glow.addColorStop(1,'rgba(255,55,12,0)');
    ctx.fillStyle=glow;ctx.fillRect(center-46,top-24,92,88);
    for(let i=0;i<6;i++){
      const phase=now/145+i*1.85+obstacle.x*.025;
      const sway=Math.sin(phase)*4;
      const height=24+(Math.sin(phase*1.27)+1)*12;
      const baseX=obstacle.x+4+i*8;
      const flame=ctx.createLinearGradient(0,ground-height,0,ground);
      flame.addColorStop(0,'rgba(255,239,116,.92)');flame.addColorStop(.42,'rgba(255,131,27,.88)');flame.addColorStop(1,'rgba(228,42,15,.64)');
      ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(baseX-4,ground);ctx.quadraticCurveTo(baseX-8,ground-height*.4,baseX+sway,ground-height);ctx.quadraticCurveTo(baseX+9+sway,ground-height*.56,baseX+4,ground);ctx.closePath();ctx.fill();
    }
    for(let i=0;i<4;i++){
      const rise=(now*.035+i*13+obstacle.x*.17)%42;
      const x=center+Math.sin(now/190+i*2.3+obstacle.x*.02)*20;
      ctx.globalAlpha=opacity*(1-rise/48);ctx.fillStyle=i%2?'#ffb43d':'#ffe58a';ctx.beginPath();ctx.arc(x,ground-8-rise,1+(i%2)*.5,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function drawWorld(now,height,dt=0){
    if(state.chapter==='chase'){
      const cz=CHASE_ZOOM;
      ctx.setTransform(renderScale*cz,0,0,renderScale*cz,0,(H-H*cz)*renderScale);
      ctx.clearRect(0,-140,getWorldViewW(),H+180);
    }else{
      ctx.setTransform(renderScale,0,0,renderScale,0,0);
      ctx.clearRect(0,0,W,H);
    }
    drawBackground(dt,now);
    ctx.save();
    if(state.camY!==0)ctx.translate(0,state.camY);
    if(state.obsAlpha>0.01){
      ctx.save();
      if(state.chapter==='chase'&&state.obsAlpha<1)ctx.globalAlpha*=state.obsAlpha;
      for(const o of state.obstacles){
        if((state.chapter==='mining'||state.chapter==='chase')&&pixelMining){pixelMining.drawObstacle(ctx,o);}
        else{sprite('palm',0,o.x,ground-60,48,60,1);if(state.phase===3)drawBurningObstacle(o,now,state.fireBlend);}
      }
      ctx.restore();
    }
    for(const coin of state.coins){if(coin.claimed)continue;const bob=Math.sin(now/650+coin.x*.006)*4;sprite('coin',0,coin.x-10,ground-31+bob,20,20,1);}
    if(state.chapter==='chase'&&window.drawChasingMiners){
      window.drawChasingMiners(ctx,state.chasers,now);
    }
    if(state.chapter==='chase'&&window.drawThrownProjectile){
      for(const proj of state.projectiles)window.drawThrownProjectile(ctx,proj);
    }
    const px=getActivePlayerX();
    if(state.mode==='dead'&&state.deathKind==='skull'){sprite('explosion',Math.floor((now-state.deadAt)/75),px-21,ground-72,58,58,1);}
    drawPlayer(now,height);
    ctx.restore();
  }
  function collide(height,now){
    const px=getActivePlayerX();
    const py=ground-60-height;const p={l:px+4,r:px+38,t:py+3,b:py+58};
    if(!state.obstaclesSuppressed){
      for(const o of state.obstacles){
        if(o.kind==='pit'){
          if(p.r>o.x+16&&p.l<o.x+40&&height<14)return true;
        }else if(o.kind==='log'){
          if(p.r>o.x+7&&p.l<o.x+45&&p.b>ground-34)return true;
        }else if(o.kind==='tools'){
          if(p.r>o.x+9&&p.l<o.x+39&&p.b>ground-40)return true;
        }else{
          if(p.r>o.x+7&&p.l<o.x+41&&p.b>ground-55)return true;
        }
      }
    }
    for(const proj of state.projectiles){
      if(Math.abs(proj.x-(px+21))<17&&p.b>proj.y-10&&p.t<proj.y+10)return true;
    }
    const reward=activePhaseConfig().reward;
    for(const c of state.coins){if(c.claimed)continue;const cy=ground-21;const cx=c.x;if(p.r>cx-10&&p.l<cx+10&&p.b>cy-10&&p.t<cy+10){c.claimed=true;playAudioEffect('coin');const firstCoin=state.money===0;state.money+=reward;moneyEl.textContent=String(state.money).padStart(4,'0');if(firstCoin&&state.chapter==='forest'&&state.phase===1&&!state.firstCoinDialogueShown)startFirstCoinDialogue(now);}}
    return false;
  }
  function endGame(now){state.mode='dead';state.dialogueSequence=null;stopActiveVoice();syncBackgroundAudio();playAudioEffect('death');dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueSpeaker.hidden=true;dialogueChoices.hidden=true;state.deathKind='skull';state.deadAt=now;flash.classList.remove('active');void flash.offsetWidth;flash.classList.add('active');setTimeout(()=>{
    if(state.mode!=='dead')return;state.mode='over';syncBackgroundAudio();overlay.classList.remove('hidden');overlay.querySelector('.title-mark').textContent=state.chapter==='forest'?'NABRAK SAWIT LOH YAH':'YAH KAMU MATI';overlay.querySelector('.intro-copy').textContent=`SKOR ${state.score} · DUIT ${state.money} — COBA LAGI!`;overlay.querySelector('#start-button').innerHTML='<span>↻</span> MAIN LAGI';overlay.querySelector('.hint').textContent='TEKAN TOMBOL UNTUK MENGULANG';
  },550);}
  function setEndingCard(text,backgroundOpacity,titleOpacity=1){
    endingLayer.style.backgroundColor=`rgba(0,0,0,${backgroundOpacity})`;
    if(endingTitle.textContent!==text)endingTitle.textContent=text;
    endingTitle.style.opacity=String(titleOpacity);
  }
  function beginEnding(){
    state.mode='ending';state.ending={stage:'call-fade',elapsed:0};state.dialogueSequence=null;
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;
    document.body.classList.add('cinematic-mode');overlay.classList.add('hidden');endingLayer.classList.add('active');endingLayer.setAttribute('aria-hidden','false');setEndingCard('',0,0);syncBackgroundAudio();
  }
  function beginGhostEnding(){
    state.mode='ending';state.ending={stage:'ghost-black',elapsed:0};state.dialogueSequence=null;
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;
    document.body.classList.add('cinematic-mode');overlay.classList.add('hidden');endingLayer.classList.add('active');endingLayer.setAttribute('aria-hidden','false');setEndingCard('',0,0);syncBackgroundAudio();
  }
  function setEndingStage(stage,now){state.ending.stage=stage;state.ending.elapsed=0;syncBackgroundAudio();}
  function updateEnding(now,dt){
    const ending=state.ending;if(!ending)return;ending.elapsed+=dt;
    const ease=t=>{const x=Math.max(0,Math.min(1,t));return x*x*(3-2*x);};
    switch(ending.stage){
      case 'call-fade':{
        const p=ease(ending.elapsed/1.2);setEndingCard('',p,0);if(p>=1)setEndingStage('call-title',now);break;
      }
      case 'call-title':
        setEndingCard('KAMU MEMANGGIL DAMKAR',1,ease(ending.elapsed/.45));if(ending.elapsed>=2.2)setEndingStage('scene-reveal',now);break;
      case 'scene-reveal':{
        const p=ease(ending.elapsed/1.4);setEndingCard('KAMU MEMANGGIL DAMKAR',1-p,1-p);if(p>=1){setEndingStage('scene-dialogue',now);startDialogueSequence([{speaker:'Damkar',text:'Terimakasih telah segera melaporkan kebakaran ini pak',holdAfter:1},{speaker:'Damkar',text:'Kami sangat tertolong karena bisa mengatasinya sebelum menjadi lebih parah',holdAfter:1},{speaker:'Karakter',text:'Iya pak terimakasih kembali',holdAfter:1}],now);}break;
      }
      case 'scene-dialogue':
        setEndingCard('',0,0);if(!state.dialogueSequence)setEndingStage('rescue-fade',now);break;
      case 'rescue-fade':{
        const p=ease(ending.elapsed/1.4);setEndingCard('',p,0);if(p>=1)setEndingStage('good-title',now);break;
      }
      case 'good-title':
        setEndingCard('Good ending, kamu memilih menyelamatkan Hutan yang terbakar',1,ease(ending.elapsed/.4));if(ending.elapsed>=3.4)setEndingStage('mystery-title',now);break;
      case 'mystery-title':
        setEndingCard('Tapi siapa yang membakarnya?',1,ease(ending.elapsed/.35));if(ending.elapsed>=2.5)setEndingStage('final-black',now);break;
      case 'final-black':
        setEndingCard('',1,0);if(ending.elapsed>=1.1){setEndingStage('palace-fade-in',now);playAudioEffect('cigarette');}break;
      case 'palace-fade-in':{
        const p=ease(ending.elapsed/1.3);setEndingCard('',1-p,0);if(p>=1)setEndingStage('palace-enter',now);break;
      }
      case 'palace-enter':
        setEndingCard('',0,0);if(ending.elapsed>=1.8){
          setEndingStage('palace-dialogue',now);
          startDialogueSequence([
            {speaker:'Kacung',text:'Lahan telah siap tuan, hutan itu telah habis terbakar. Kita tinggal membersihkannya dan memanfaatkan lahan tersebut',holdAfter:1.4},
            {speaker:'Bos',text:'Bagaimana dengan saksi mata?',holdAfter:1.2},
            {speaker:'Kacung',text:'Semua telah diurus, semuanya aman',holdAfter:1.2},
            {speaker:'Bos',text:'Bagus, kalau begitu segera kerahkan alat berat kesana',holdAfter:1.3}
          ],now);
        }break;
      case 'palace-dialogue':
        setEndingCard('',0,0);if(!state.dialogueSequence)setEndingStage('palace-exit',now);break;
      case 'palace-exit':
        setEndingCard('',0,0);if(ending.elapsed>=.6&&!ending.walkSoundStarted){ending.walkSoundStarted=true;syncBackgroundAudio();}if(ending.elapsed>=2.4)setEndingStage('palace-fade-out',now);break;
      case 'palace-fade-out':{
        const p=ease(ending.elapsed/1.3);setEndingCard('',p,0);
        if(p>=1){
          state.chapter='mining';state.miningStage=1;state.miningTransition=null;state.obstacles=[];state.coins=[];
          if(pixelMining)pixelMining.reset();
          setEndingStage('mining-reveal',now);
        }break;
      }
      case 'mining-reveal':{
        const p=ease(ending.elapsed/1.3);setEndingCard('',1-p,0);
        if(p>=1){
          setEndingStage('mining-dialogue',now);
          startDialogueSequence([
            {speaker:'Karakter',text:'Akhirnya aku diterima di pertambangan, yaaa walaupun hanya sebagai buruh angkut, mau bagaimana lagi kan? cari uang sekarang susah',holdAfter:1.6}
          ],now);
        }break;
      }
      case 'mining-dialogue':
        setEndingCard('',0,0);if(!state.dialogueSequence)startMiningGameplay(false);break;
      case 'protest-notice':
        setEndingCard('',0,0);if(!state.dialogueSequence)setEndingStage('protest-walk',now);break;
      case 'protest-walk':
        setEndingCard('',0,0);if((ending.elapsed>=0.5&&!protestCutscene?.isHeroMoving?.())||ending.elapsed>=3.2){
          setEndingStage('protest-ask',now);
          startDialogueSequence([
            {speaker:'Karakter Utama',text:'Permisi pak, ada apa ini?',holdAfter:1.1},
            {speaker:'Pekerja Tambang',text:'Oh, anak baru. Mereka ini warga sekitar, mereka protes karena kita mengeruk terlalu banyak',holdAfter:1.3},
            {speaker:'Pekerja Tambang',text:'Padahal kita sudah mendapat izin resmi dari pemerintah terkait daerah pertambangan ini',holdAfter:1.4}
          ],now);
        }break;
      case 'protest-ask':
        setEndingCard('',0,0);if(!state.dialogueSequence)setEndingStage('protest-pan-right',now);break;
      case 'protest-pan-right':
        setEndingCard('',0,0);if(ending.elapsed>=1.5){
          setEndingStage('protest-argument',now);
          startDialogueSequence([
            {speaker:'Warga 1',text:'Hentikan aktivitas pertambangan!!',holdAfter:1.1},
            {speaker:'Warga 2',text:'Ya ya, kalian sudah mengeruk terlalu banyak hingga merusak alam kami',holdAfter:1.2},
            {speaker:'Mandor Pekerja Tambang',text:'Tenang dulu bapak dan ibu sekalian, Kami di sini juga hanya menjalankan pekerjaan. Kalau memang ada keberatan, silakan sampaikan melalui jalur yang semestinya.',holdAfter:1.5},
            {speaker:'Pemimpin Warga',text:'Jalur yang semestinya? Sudah berapa kali kami menyampaikan keberatan kepada pihak perusahaan? Sudah berapa kali kami meminta kalian menghentikan pengerukan ini?',holdAfter:1.5},
            {speaker:'Mandor Pekerja Tambang',text:'Dan sudah berapa kali kami jelaskan bahwa kegiatan ini dilakukan berdasarkan izin yang telah diberikan?',holdAfter:1.3},
            {speaker:'Pemimpin Warga',text:'Kami tidak pernah mempermasalahkan izin yang kalian miliki. Yang kami permasalahkan adalah apa yang kalian lakukan di lapangan!',holdAfter:1.5},
            {speaker:'Pemimpin Warga',text:'Kami tidak meminta lebih. Kami hanya ingin kalian menghormati batas yang sudah disepakati. Hutan ini bukan sekadar tempat kalian mengambil keuntungan. Di sinilah sumber air kami, tempat kami mencari penghidupan, dan tempat anak-anak kami tumbuh.',holdAfter:1.7},
            {speaker:'Mandor Pekerja Tambang',text:'Sudah cukup! Kalian pikir menghentikan kegiatan ini semudah membalikkan telapak tangan? Ada banyak pekerja yang menggantungkan hidupnya pada perusahaan ini!',holdAfter:1.5},
            {speaker:'Warga 1',text:'Memangnya kami tidak menggantungkan hidup pada alam ini?!',holdAfter:1.2},
            {speaker:'Warga 2',text:'Kalau hutan ini rusak, siapa yang akan bertanggung jawab?',holdAfter:1.2},
            {speaker:'Mandor Pekerja Tambang',text:'Kami bekerja secara resmi! Jangan seolah-olah kami melakukan sesuatu yang ilegal!',holdAfter:1.3},
            {speaker:'Pemimpin Warga',text:'Kami tidak sedang menuduh tanpa alasan. Kami membawa bukti. Kalau kalian merasa tidak melanggar apa pun, seharusnya kalian tidak keberatan untuk menunjukkan dokumennya.',holdAfter:1.6},
            {speaker:'Karakter Utama',text:'Permisi, Pak. Kalau memang semuanya sudah sesuai izin, kenapa pihak perusahaan tidak menunjukkan batas wilayahnya secara terbuka kepada warga?',holdAfter:1.5},
            {speaker:'Mandor Pekerja Tambang',text:'Ini bukan urusanmu, anak baru. Kamu belum tahu apa-apa tentang masalah ini.',holdAfter:1.3},
            {speaker:'Karakter Utama',text:'Memang saya belum tahu semuanya, Pak. Tapi kalau warga sampai harus datang dan memprotes seperti ini, bukankah ada sesuatu yang perlu diperiksa?',holdAfter:1.5},
            {speaker:'Mandor Pekerja Tambang',text:'Kamu baru bekerja di sini beberapa hari dan sekarang sudah berani mengajari kami?',holdAfter:1.3},
            {speaker:'Karakter Utama',text:'Saya hanya merasa bahwa memiliki izin bukan berarti kita boleh mengabaikan dampak dari pekerjaan kita.',holdAfter:1.4},
            {speaker:'Mandor Pekerja Tambang',text:'Jaga ucapanmu! Kamu tidak tahu siapa yang berada di belakang perusahaan ini!',holdAfter:1.5},
            {speaker:'Karakter Utama',text:'Kalau memang tidak ada yang salah, kenapa harus takut diperiksa?',holdAfter:1.3},
            {speaker:'Mandor Pekerja Tambang',text:'Sudah! Kamu ikut saya. Kita selesaikan masalah ini di tempat lain!',holdAfter:1.4},
            {speaker:'Pemimpin Warga',text:'Jangan macam-macam! Dia tidak melakukan kesalahan apa pun!',holdAfter:1.2},
            {speaker:'Pekerja Tambang',text:'Kalian semua sudah terlalu jauh ikut campur!',holdAfter:1.2}
          ],now);
        }break;
      case 'protest-argument':
        setEndingCard('',0,0);if(!state.dialogueSequence){ending.shoutStarted=false;setEndingStage('protest-escape',now);}break;
      case 'protest-escape':
        setEndingCard('',0,0);
        if(ending.elapsed>=0.42&&!ending.chaseAudioStarted){
          ending.chaseAudioStarted=true;
          syncBackgroundAudio();
        }
        if(ending.elapsed>=0.85&&!ending.shoutStarted){
          ending.shoutStarted=true;
          startDialogueSequence([{speaker:'Pekerja Tambang',text:'Hei! Berhenti! Jangan biarkan dia pergi!',holdAfter:1.0}],now,{waitForInput:false});
        }
        if((protestCutscene?.hasHeroExited?.()||ending.elapsed>=5.0)&&!state.dialogueSequence)setEndingStage('chase-fade',now);
        break;
      case 'chase-fade':{
        const p=ease(ending.elapsed/1.0);setEndingCard('',p,0);if(p>=1)setEndingStage('chase-title-1',now);break;
      }
      case 'chase-title-1':
        setEndingCard('LARI SEKUAT TENAGA',1,ease(ending.elapsed/.35));if(ending.elapsed>=2.0)setEndingStage('chase-title-2',now);break;
      case 'chase-title-2':
        setEndingCard('PERGI DARI TEMPAT INI SECEPATNYA',1,ease(ending.elapsed/.35));if(ending.elapsed>=2.2)startChaseGameplay(false);break;
      case 'ghost-black':
        setEndingCard('',0,0);if(ending.elapsed>=1.3)setEndingStage('ghost-walk',now);break;
      case 'ghost-walk':{
        setEndingCard('',0,0);if(ending.elapsed>=4){
          setEndingStage('ghost-dialogue',now);
          startDialogueSequence([
            {speaker:'Karakter',text:'Siapa Kamu?',holdAfter:1},
            {speaker:'Hantu',text:'Kenapa kau tidak memadamkannya?',holdAfter:1},
            {speaker:'Karakter',text:'Aku butuh uang untuk terus hidup',holdAfter:1},
            {speaker:'Karakter',text:'Lagipula bukannya nanti juga akan ada orang yang memadamkannya?',holdAfter:1},
            {speaker:'Hantu',text:'Dasar manusia rakus',holdAfter:1},
            {speaker:'Hantu',text:'Yang kalian pikirkan teruslah perihal uang',holdAfter:1},
            {speaker:'Hantu',text:'Hingga kalian melupakan harta berharga yang sebenarnya',holdAfter:1},
            {speaker:'Karakter',text:'Memangnya apa yang lebih berharga daripada uang?',holdAfter:1},
            {speaker:'Hantu',text:'Alam tentu saja',holdAfter:1},
            {speaker:'Hantu',text:'Kau pikir kau bisa hidup jika kau terus memangkas kekayaan alam?',holdAfter:1},
            {speaker:'Karakter',text:'Lalu apa yang harus kulakukan?',holdAfter:1},
            {speaker:'Hantu',text:'Aku akan memberikanmu satu kesempatan lagi',holdAfter:1},
            {speaker:'Hantu',text:'Kembalilah dan padamkan api itu',holdAfter:1}
          ],now,{waitForEnter:true});
        }break;
      }
      case 'ghost-dialogue':
        setEndingCard('',0,0);if(!state.dialogueSequence){dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');setEndingStage('ghost-fade',now);}break;
      case 'ghost-fade':
        setEndingCard('',ease(ending.elapsed/.8),0);if(ending.elapsed>=1.1)setEndingStage('ghost-return-black',now);break;
      case 'ghost-return-black':
        setEndingCard('',1,0);if(ending.elapsed>=1.1)returnToTitle();break;
    }
  }
  function drawSceneFire(now,x,baseY,size){
    for(let i=0;i<3;i++){
      const phase=now/230+i*2.1+x*.01,height=size*(.65+(.5+.5*Math.sin(phase))*.65),sway=Math.sin(phase*1.2)*size*.12,base=x+i*size*.34;
      const flame=ctx.createLinearGradient(0,baseY-height,0,baseY);flame.addColorStop(0,'rgba(255,224,99,.88)');flame.addColorStop(.48,'rgba(255,111,28,.82)');flame.addColorStop(1,'rgba(229,49,18,.28)');
      ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(base-size*.14,baseY);ctx.quadraticCurveTo(base-size*.12,baseY-height*.45,base+sway,baseY-height);ctx.quadraticCurveTo(base+size*.18+sway,baseY-height*.42,base+size*.14,baseY);ctx.closePath();ctx.fill();
    }
  }
  function drawSceneFirefighter(x,baseY,height,faceLeft=false,alpha=1){
    const img=images.firefighter;if(!img)return;const width=height*img.naturalWidth/img.naturalHeight;ctx.save();ctx.globalAlpha=alpha;
    if(faceLeft){ctx.translate(x+width,0);ctx.scale(-1,1);ctx.drawImage(img,0,baseY-height,width,height);}else ctx.drawImage(img,x,baseY-height,width,height);
    ctx.restore();
  }
  function drawEndingScene(now){
    ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);
    if(pixelForest){
      pixelForest.drawFire(ctx,W,1,true);
      pixelForest.drawFireGround(ctx,W,1);
    }else{
      const bg=images.fire||images.forest;if(bg)ctx.drawImage(bg,0,0,W,H);
    }
    ctx.fillStyle='rgba(17,12,19,.22)';ctx.fillRect(0,0,W,H);
    const horizon=ground-22;
    for(let i=0;i<7;i++)drawSceneFire(now,i*W/6,horizon+(i%2)*5,23+(i%3)*7);
    const floor=ctx.createLinearGradient(0,horizon,0,H);floor.addColorStop(0,'rgba(44,24,30,.46)');floor.addColorStop(1,'rgba(22,12,18,.78)');ctx.fillStyle=floor;ctx.fillRect(0,horizon,W,H-horizon);
    ctx.setLineDash([5,4]);ctx.lineDashOffset=-now/100;ctx.strokeStyle='rgba(153,224,255,.78)';ctx.lineWidth=2;
    for(const stream of [{x:W*.34,fireX:W*.25},{x:W*.9,fireX:W*.84}]){ctx.beginPath();ctx.moveTo(stream.x,ground-56);ctx.quadraticCurveTo((stream.x+stream.fireX)/2,ground-118,stream.fireX,ground-83);ctx.stroke();}
    ctx.setLineDash([]);
    if(images.firetruck){
      const farWidth=W*.29,farHeight=farWidth*images.firetruck.naturalHeight/images.firetruck.naturalWidth;
      const nearWidth=W*.34,nearHeight=nearWidth*images.firetruck.naturalHeight/images.firetruck.naturalWidth;
      ctx.globalAlpha=.66;ctx.drawImage(images.firetruck,W*.06,ground-farHeight-26,farWidth,farHeight);ctx.globalAlpha=.96;ctx.drawImage(images.firetruck,W*.61,ground-nearHeight-6,nearWidth,nearHeight);ctx.globalAlpha=1;
      const beacon=(x,y,color)=>{ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=8;ctx.fillRect(x,y,5,3);ctx.shadowBlur=0;};
      const flashOn=Math.sin(now/115)>0;
      beacon(W*.06+farWidth*.2,ground-farHeight-23,flashOn?'#ff3c31':'#31b9ff');beacon(W*.61+nearWidth*.2,ground-nearHeight-3,flashOn?'#31b9ff':'#ff3c31');
    }
    drawSceneFirefighter(W*.34,ground-28,34,false,.78);
    drawSceneFirefighter(W*.9,ground-26,32,true,.74);
    const damkarX=W*.53,playerCut=images.idle2;
    drawSceneFirefighter(damkarX,ground,72,false,1);
    if(playerCut){const height=60,width=height*playerCut.naturalWidth/playerCut.naturalHeight,x=W*.72;ctx.save();ctx.translate(x+width,0);ctx.scale(-1,1);ctx.drawImage(playerCut,0,ground-height,width,height);ctx.restore();}
  }
  function drawGhostScene(now){
    const ending=state.ending;if(!ending)return;
    if(ending.stage==='ghost-black'){
      drawWorld(now,0,0);
      ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.fillStyle=`rgba(0,0,0,${Math.min(1,ending.elapsed/1.3)})`;ctx.fillRect(0,0,W,H);
      const firstFrame=images.walk0||images.idle2,height=60,width=height*firstFrame.naturalWidth/firstFrame.naturalHeight;
      ctx.drawImage(firstFrame,playerX+21-width/2,ground-height,width,height);return;
    }
    ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
    const walkProgress=ending.stage==='ghost-walk'?Math.min(1,ending.elapsed/4):1;
    const startX=playerX+21,targetX=W*.51,playerCenter=startX+(targetX-startX)*walkProgress;
    const walking=ending.stage==='ghost-walk'&&walkProgress<1;
    const walkFrame=Math.floor(now/190)%5,player=walking?(images[`walk${walkFrame}`]||images.idle2):images.idle2;
    const playerHeight=60,playerWidth=playerHeight*player.naturalWidth/player.naturalHeight;
    ctx.save();
    ctx.drawImage(player,playerCenter-playerWidth/2,ground-playerHeight,playerWidth,playerHeight);ctx.restore();
    if(ending.stage!=='ghost-black'&&images.ghost){
      const ghostHeight=96,ghostWidth=ghostHeight*images.ghost.naturalWidth/images.ghost.naturalHeight;
      const ghostAlpha=ending.stage==='ghost-walk'?Math.min(1,ending.elapsed/.8):1;
      ctx.save();ctx.globalAlpha=ghostAlpha;ctx.drawImage(images.ghost,W*.7-ghostWidth/2,ground-ghostHeight,ghostWidth,ghostHeight);ctx.restore();
    }
  }
  function drawPalaceCutsceneFrame(now){
    ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);
    if(palaceCutscene&&state.ending){
      const dlgIdx=state.dialogueSequence?state.dialogueSequence.index:-1;
      const isTyping=dialogueText.dataset.typing==='true';
      palaceCutscene.draw(ctx,W,now,state.ending.stage,state.ending.elapsed,dlgIdx,images,isTyping);
    }
  }
  function drawMiningIntroFrame(now){
    ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);
    if(pixelMining){
      pixelMining.drawBackground(ctx,W,1,1,1,true);
      pixelMining.drawGround(ctx,W,1,1,1);
    }
    const frame=Math.floor(now/320)%5;
    drawCharacter('idle',frame,0);
  }
  function drawProtestCutsceneFrame(now,dt){
    ctx.setTransform(renderScale,0,0,renderScale,0,0);ctx.clearRect(0,0,W,H);
    if(protestCutscene&&state.ending){
      const dlgIdx=state.dialogueSequence?state.dialogueSequence.index:-1;
      const isTyping=dialogueText.dataset.typing==='true';
      protestCutscene.draw(ctx,W,now,state.ending.stage,state.ending.elapsed,dlgIdx,dt,pixelMining,(anim,hx,jh,faceLeft,runTime=0)=>{
        const frame=anim==='run'?Math.floor(runTime/88)%5:anim==='walk'?Math.floor(runTime/145)%5:Math.floor(now/320)%5;
        drawCharacterAt(anim,frame,hx,jh,faceLeft,true);
      },isTyping);
    }
  }
  function updateChaseEntities(now,dt,speed){
    const vw=getWorldViewW();
    const px=getActivePlayerX();
    // Wide generous distance between chasing pack and centered protagonist (responsive to view width!)
    const gapBase=Math.min(265,Math.max(175,vw*0.27));
    for(let i=0;i<state.chasers.length;i++){
      const c=state.chasers[i];
      const surge=Math.sin(now*0.0048+c.seed*2.1)*8;
      c.x=px-(gapBase+c.slot*48)+surge;
      if(c.jumpAt!==null){
        const jt=(now-c.jumpAt)/620;
        if(jt>=1){c.jumpAt=null;c.jumpH=0;}else c.jumpH=Math.sin(Math.PI*jt)*76;
      }else{
        c.jumpH=0;
        if(!state.obstaclesSuppressed){
          for(const o of state.obstacles){
            if(o.x>c.x-10&&o.x<c.x+54){c.jumpAt=now;break;}
          }
        }
      }
      c.throwing=(state.throwingChaserIndex===i&&state.throwWindup>0);
    }
    // Schedule & execute shovel/pickaxe throws from chasing miners
    if(state.throwingChaserIndex>=0){
      state.throwWindup-=dt;
      if(state.throwWindup<=0){
        const thrower=state.chasers[state.throwingChaserIndex];
        const kind=Math.random()<0.5?'shovel':'pickaxe';
        state.projectiles.push({x:thrower.x+18,y:ground-26,vx:250,kind,angle:0});
        state.throwingChaserIndex=-1;
        state.throwCooldown=3.0+Math.random()*1.5;
      }
    }else if(state.projectiles.every(p=>p.x>px+56)){
      state.throwCooldown-=dt;
      if(state.throwCooldown<=0&&state.chasers.length>0){
        state.throwingChaserIndex=Math.random()<0.55?0:1;
        state.throwWindup=0.58;
      }
    }
    for(const proj of state.projectiles){
      proj.x+=proj.vx*dt;
      proj.angle+=16*dt;
    }
    state.projectiles=state.projectiles.filter(proj=>proj.x<vw+100);

    // Temporarily suppress ground obstacles (pit/log/tools) from throw warning (!) until thrown tool passes the player!
    const throwActive=state.throwingChaserIndex>=0||state.projectiles.some(proj=>proj.x<=px+56);
    if(throwActive){
      state.obstaclesSuppressed=true;
      state.obsAlpha=Math.max(0,state.obsAlpha-dt*5.5);
      if(state.obsAlpha<=0.02)state.obstacles=[];
    }else if(state.obstaclesSuppressed){
      // Thrown tool has passed the player — smoothly resume spawning ground obstacles ahead!
      state.obstaclesSuppressed=false;
      state.obsAlpha=1;
      const firstX=vw+90,secondX=firstX+randomGap()+52;
      const k1=nextMiningObstacleKind(),k2=nextMiningObstacleKind();
      state.obstacles.push({x:firstX,kind:k1},{x:secondX,kind:k2});
      state.coins.push({x:(firstX+obstacleWidth(state.obstacles[0])+secondX)/2,claimed:false});
    }
  }
  function returnToTitle(){
    state.mode='ready';state.chapter='forest';state.miningStage=1;state.miningTransition=null;state.protestTriggered=false;state.camY=0;state.camVelY=0;state.chasers=[];state.projectiles=[];state.obstaclesSuppressed=false;state.obsAlpha=1;state.ending=null;state.score=0;state.money=0;state.phase=1;state.phaseTransition=null;state.fireBlend=0;state.bgOffset=0;if(pixelForest)pixelForest.reset();if(pixelMining)pixelMining.reset();state.obstacles=[];state.coins=[];state.jumpAt=null;state.dialogueSequence=null;state.firstCoinDialogueShown=false;state.checkpointReached=false;state.lastFrame=0;state.runAnimationTime=0;
    scoreEl.textContent='0000';moneyEl.textContent='0000';phaseLabel.textContent=phaseSettings[1].name;
    if(missionTitle)missionTitle.textContent='Cari duit buat beli ipong kupih';
    if(targetLabel)targetLabel.innerHTML='TARGET <b>750</b>';
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;dialogueSpeaker.hidden=true;dialogueText.textContent='';
    announcement.className='announcement';announcement.textContent='';endingLayer.classList.remove('active');endingLayer.setAttribute('aria-hidden','true');endingLayer.style.backgroundColor='rgba(0,0,0,0)';endingTitle.textContent='';endingTitle.style.opacity='0';document.body.classList.remove('cinematic-mode');
    overlay.querySelector('.title-mark').innerHTML='<span>WNI</span> RUN';overlay.querySelector('.intro-copy').textContent='BERLARI DAN KUMPULKAN UANG SEBANYAK-BANYAKNYA';overlay.querySelector('#start-button').innerHTML='<span>▶</span> MULAI BERLARI';overlay.querySelector('.hint').textContent='TEKAN TOMBOL UNTUK MULAI';overlay.classList.remove('hidden');stopActiveVoice();syncBackgroundAudio();drawWorld(performance.now(),0,0);
  }
  function returnToMiningMenu(){
    state.mode='ready';state.chapter='mining';state.miningStage=1;state.miningTransition=null;state.lastMiningKind='';state.protestTriggered=false;
    state.camY=0;state.camVelY=0;state.chasers=[];state.projectiles=[];state.throwCooldown=2.8;state.throwingChaserIndex=-1;state.throwWindup=0;
    state.obstaclesSuppressed=false;state.obsAlpha=1;state.ending=null;state.score=0;state.money=0;state.phase=1;state.elapsed=0;state.world=0;state.bgOffset=0;
    state.obstacles=[];state.coins=[];state.jumpAt=null;state.lastFrame=0;state.lastScoreTick=0;state.dialogueSequence=null;state.runAnimationTime=0;state.slowdownElapsed=0;state.checkpointReached=false;
    if(pixelMining)pixelMining.reset();
    scoreEl.textContent='0000';moneyEl.textContent='0000';phaseLabel.textContent=miningSettings[1].name;
    if(missionTitle)missionTitle.textContent='Bertahanlah sebagai buruh di area pertambangan.';
    if(targetLabel)targetLabel.innerHTML='TAHAP <b>1/3</b> · +500';
    dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');dialogueChoices.hidden=true;dialogueSpeaker.hidden=true;dialogueText.textContent='';
    announcement.className='announcement';announcement.textContent='';endingLayer.classList.remove('active');endingLayer.setAttribute('aria-hidden','true');endingLayer.style.backgroundColor='rgba(0,0,0,0)';endingTitle.textContent='';endingTitle.style.opacity='0';document.body.classList.remove('cinematic-mode');
    overlay.querySelector('.title-mark').innerHTML='<span>WNI</span> RUN';overlay.querySelector('.intro-copy').textContent='BERLARI DAN KUMPULKAN UANG SEBANYAK-BANYAKNYA';overlay.querySelector('#start-button').innerHTML='<span>▶</span> MULAI BERLARI';overlay.querySelector('.hint').textContent='TEKAN TOMBOL UNTUK MULAI';overlay.classList.remove('hidden');stopActiveVoice();syncBackgroundAudio();drawWorld(performance.now(),0,0);
  }
  function chooseAtCheckpoint(choice){
    if(state.mode!=='choice')return;
    dialogueChoices.hidden=true;dialogueBox.classList.remove('visible');dialogueBox.setAttribute('aria-hidden','true');state.dialogueSequence=null;
    if(choice==='call')beginEnding();
    else{
      state.mode='running';state.lastFrame=performance.now();state.lastScoreTick=state.lastFrame;state.slowdownElapsed=0;
    }
  }
  function loop(now){
    if(!['running','slowing','dialogue','choice','dead','ending'].includes(state.mode))return;
    if(!state.lastFrame)state.lastFrame=now;const dt=Math.min((now-state.lastFrame)/1000,.05);state.lastFrame=now;
    if(state.mode==='ending'){
      updateEnding(now,dt);updateDialogue(now);
      if(state.mode==='ending'){
        if(['scene-reveal','scene-dialogue','rescue-fade'].includes(state.ending.stage))drawEndingScene(now);
        else if(['palace-fade-in','palace-enter','palace-dialogue','palace-exit','palace-fade-out'].includes(state.ending.stage))drawPalaceCutsceneFrame(now);
        else if(['mining-reveal','mining-dialogue'].includes(state.ending.stage))drawMiningIntroFrame(now);
        else if(['protest-notice','protest-walk','protest-ask','protest-pan-right','protest-argument','protest-escape','chase-fade','chase-title-1','chase-title-2'].includes(state.ending.stage))drawProtestCutsceneFrame(now,dt);
        else if(['ghost-black','ghost-walk','ghost-dialogue','ghost-fade'].includes(state.ending.stage))drawGhostScene(now);
        else drawWorld(now,0,0);
      }else if(state.mode==='ready')drawWorld(now,0,0);
      if(state.mode==='ending')requestAnimationFrame(loop);
      return;
    }
    if(state.mode==='running'){
      state.elapsed+=dt;
      const ticks=Math.floor((now-state.lastScoreTick)/100);
      if(ticks>0){
        if(state.chapter==='chase'){
          state.score+=ticks;state.lastScoreTick+=ticks*100;
          scoreEl.textContent=String(state.score).padStart(4,'0');
        }else if(state.chapter==='mining'){
          state.score+=ticks;state.lastScoreTick+=ticks*100;updatePhase();
          if(!state.protestTriggered&&state.score>=2000){
            state.protestTriggered=true;state.score=2000;state.mode='slowing';state.slowdownElapsed=0;
          }
          scoreEl.textContent=String(state.score).padStart(4,'0');
        }else{
          state.score=Math.min(750,state.score+ticks);state.lastScoreTick+=ticks*100;updatePhase();
          if(!state.checkpointReached&&state.score>=600&&state.score<750){state.checkpointReached=true;state.score=600;state.mode='slowing';state.slowdownElapsed=0;}
          scoreEl.textContent=String(state.score).padStart(4,'0');
          if(state.score>=750)beginGhostEnding();
        }
      }
    }
    let movementFactor=0;
    if(state.mode==='running'||state.mode==='slowing'){
      if(state.mode==='running')movementFactor=1;
      else{state.slowdownElapsed+=dt;const progress=Math.min(1,state.slowdownElapsed/2.2);movementFactor=1-progress*progress*(3-2*progress);}
      const speed=activePhaseConfig().speed*movementFactor;state.world+=speed*dt;
      for(const o of state.obstacles)o.x-=speed*dt;for(const c of state.coins)c.x-=speed*dt;
      state.obstacles=state.obstacles.filter(o=>o.x>-80);state.coins=state.coins.filter(c=>!c.claimed&&c.x>-20);
      if(state.mode==='running'&&!state.obstaclesSuppressed)while(state.obstacles.length<3){
        const last=state.obstacles[state.obstacles.length-1];
        const prevW=last?obstacleWidth(last):48;
        const nextX=(last?last.x+randomGap()+prevW:getWorldViewW()+100);
        const kind=(state.chapter==='mining'||state.chapter==='chase')?nextMiningObstacleKind():'palm';
        state.obstacles.push({x:nextX,kind});
        if(last){state.coins.push({x:(last.x+prevW+nextX)/2,claimed:false});}
      }
      if(state.chapter==='chase'&&state.mode==='running')updateChaseEntities(now,dt,speed);
      state.runAnimationTime+=dt*1000*movementFactor;
    }
    const height=jumpHeight(now);
    // Dynamic spring-lagged vertical follow camera centered on player during Chase phase!
    if(state.chapter==='chase'){
      const targetCamY=height*0.56;
      const accel=(targetCamY-state.camY)*42-state.camVelY*10.5;
      state.camVelY+=accel*dt;
      state.camY+=state.camVelY*dt;
    }else{
      state.camY=0;state.camVelY=0;
    }
    if(state.mode==='slowing'&&state.slowdownElapsed>=2.2&&state.jumpAt===null){
      if(state.chapter==='mining'){
        beginProtestCutscene();
      }else{
        state.obstacles=state.obstacles.filter(o=>o.x>playerX+90||o.x+48<playerX-40);
        state.mode='dialogue';
        startDialogueSequence([{text:'Tunggu duluu...',holdAfter:1},{text:'Udaranya semakin buruk disini',holdAfter:1},{text:'Haruskah aku berhenti dan memanggil damkar?',holdAfter:1}],now,{showChoicesOnComplete:true});
      }
    }
    if(state.mode==='running'&&collide(height,now))endGame(now);
    updateDialogue(now);
    drawWorld(now,height,dt*movementFactor);
    if(['running','slowing','dialogue','choice','dead','ending'].includes(state.mode))requestAnimationFrame(loop);
  }
  async function init(){
    updateAudioToggle();
    tryMenuAutoplay();
    try{await Promise.all(Object.entries(assetPaths).map(([key,path])=>loadImage(key,path)));}
    catch(error){console.error(error);overlay.querySelector('.intro-copy').textContent='Aset belum siap. Jalankan game melalui folder proyek.';}
    drawWorld(performance.now(),0);
  }
  document.querySelector('#start-button').addEventListener('click',e=>{e.stopPropagation();startOrJump();});
  audioToggle?.addEventListener('click',e=>{e.stopPropagation();setAudioEnabled(!audioEnabled);});
  dialogueChoices.querySelector('[data-choice="call"]').addEventListener('click',()=>chooseAtCheckpoint('call'));
  dialogueChoices.querySelector('[data-choice="continue"]').addEventListener('click',()=>chooseAtCheckpoint('continue'));
  const fullscreenButton=document.querySelector('#fullscreen-button');
  fullscreenButton.addEventListener('click',async()=>{
    try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch(error){console.warn('Mode layar penuh tidak tersedia.',error);}
  });
  document.addEventListener('fullscreenchange',()=>{fullscreenButton.setAttribute('aria-label',document.fullscreenElement?'Keluar dari layar penuh':'Aktifkan layar penuh');resizeGame();});
  window.addEventListener('resize',resizeGame);
  canvas.addEventListener('pointerdown',e=>{e.preventDefault();if(e.button!==0)return;if(state.dialogueSequence?.waitForInput){unlockAudio();advanceDialogueByInput();return;}if(state.mode==='running')startOrJump();});
  window.addEventListener('pointerdown',e=>{
    if(e.button!==0||!state.dialogueSequence?.waitForInput)return;
    if(e.target===canvas||e.target.closest('#audio-toggle,#fullscreen-button,#start-button,#dialogue-choices button'))return;
    unlockAudio();
    advanceDialogueByInput();
  });
  window.addEventListener('keydown',e=>{
    if(e.code!=='Enter'||e.repeat||!state.dialogueSequence?.waitForInput)return;
    e.preventDefault();
    unlockAudio();
    advanceDialogueByInput();
  });
  window.addEventListener('keydown',e=>{if(state.mode==='choice'&&(e.code==='Digit1'||e.code==='Numpad1')){e.preventDefault();chooseAtCheckpoint('call');return;}if(state.mode==='choice'&&(e.code==='Digit2'||e.code==='Numpad2')){e.preventDefault();chooseAtCheckpoint('continue');return;}if(e.code==='Space'){e.preventDefault();if(['ready','over','running'].includes(state.mode))startOrJump();}});
  resizeGame();init();
})();
