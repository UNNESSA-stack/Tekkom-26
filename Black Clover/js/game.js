"use strict";

const $ = id => document.getElementById(id);
const arena = $("arena");
const canvas = $("canvas");
const ctx = canvas.getContext("2d");
const guide = $("guideDialog");
const journey = $("mapDialog");
const names = ["Desa Semanggi", "Hutan Rembulan", "Reruntuhan Senja"];
const thresholds = [0, 250, 600];
const images = {};
const random = (min, max) => min + Math.random() * (max - min);
const format = value => String(value).padStart(5, "0");
function readValue(key, fallback) {
  try { return localStorage.getItem("ambang-" + key) ?? fallback; }
  catch { return fallback; }
}
function saveValue(key, value) {
  try { localStorage.setItem("ambang-" + key, value); } catch {}
}

let mode = "loading", width = 1100, height = 420, scale = 1;
let distance = 0, bonus = 0, score = 0, hearts = 3, region = 0;
const pace = .65;
const startingSpeed = 222*pace;
let oldRegion = 0, fade = 1, speed = startingSpeed, nextObstacle = 0;
const hurtDuration = .24;
let altitude = 0, velocity = 0, jumps = 0, shield = 0, hurt = 0;
let hazards = [], crystals = [], sparks = [];
const obstacleTypes = ["spikes", "bramble", "blade", "fire", "chest", "rock", "wisp", "guardian"];
function canAttack(target) {
  return target.type==="guardian" || target.type==="wisp" || target.type==="chest" || target.type==="bramble";
}
const collapseInterval = 1000;
let depth = 0, nextCollapseScore = collapseInterval;
let balconies = [], supportHeight = 0, nextBalcony = 0;
const maxHearts = 3;
const supplyInterval = 1450;
let supply = null, nextSupplyScore = supplyInterval, supplyPending = false, tunnelPattern = 0;
let supplySearchAt = 0;
let slashBonus = null;
let bag = [], lastType = "";
let terrain = "surface", collapseTime = 0;
let opening=[];
let learned=Math.max(0,Math.min(3,Number(readValue("opening-lessons",0))||0));
const coach=$("encounterHint");
const touchInput=matchMedia("(pointer: coarse)");
let jumpBuffer = 0, landing = 0;
const step = 1 / 120;
let accumulator = 0, previousDistance = 0, previousAltitude = 0;
let drawDistance = 0, drawAltitude = 0;
const lerp = (a, b, t) => a + (b - a) * t;

let anim = 0, last = 0, announcementTime = 0;
let newRecord=false;
let best = Math.max(0, Number(readValue("best", 0)) || 0);
let sound = readValue("audio", "on") === "on";
const fighters={
  asta:{name:"Asta",price:0},yuno:{name:"Yuno",price:500},
  yami:{name:"Yami",price:1000},lucius:{name:"Lucius",price:2500}
};
const blankProfile=()=>({points:0,owned:["asta"],selected:"asta"});
let profile=blankProfile(), runHero="asta";
const shop=$("shopDialog");
function refreshRoster() {
  const balance=profile.points.toLocaleString("id-ID");
  $("balance").textContent=balance;
  $("arenaBalance").textContent=balance;
  $("shopBalance").textContent=balance;
  const name=fighters[profile.selected].name;
  $("lobbyName").textContent=name;
  const preview=$("lobbySprite");
  const spritePath=`assets/karakter/${profile.selected}/idle.webp`;
  if(preview.getAttribute("src")!==spritePath) preview.src=spritePath;
  $("astaSelect").disabled=profile.selected==="asta";
  $("astaSelect").textContent=profile.selected==="asta"?"Asta · Selected":"Select Asta";
  for(const id of ["yuno","yami","lucius"]) {
    const owned=profile.owned.includes(id), active=profile.selected===id;
    const btn=$(id+"Action");
    btn.disabled=active || (!owned && profile.points<fighters[id].price);
    btn.textContent=active?"Selected":owned?"Select":"Buy";
    btn.setAttribute("aria-label",btn.textContent+" "+fighters[id].name);
    btn.title=!owned && btn.disabled?"Perlu "+(fighters[id].price-profile.points).toLocaleString("id-ID")+" poin lagi.":"";
    $(id+"State").textContent=owned?"Unlocked":"Locked";
    $(id+"Card").classList.toggle("equipped",active);
  }
}

// One read/write transaction covers both the debit and the unlock, including across tabs.
const profileDB=new Promise(resolve=>{
  try {
    if(!window.indexedDB) {resolve(null);return;}
    const request=window.indexedDB.open("ambang-player",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("profile");
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>resolve(null);
  } catch {resolve(null);}
});
function loadFallback(){
  try {return JSON.parse(readValue("shop", "null")) || profile;}catch{return profile;}
}
async function editProfile(change) {
  const db=await profileDB;
  if(!db) {
    const state=loadFallback();
    if(change) {change(state);saveValue("shop",JSON.stringify(state));}
    profile=state;return;
  }
  await new Promise((resolve,reject)=>{
    const tx=db.transaction("profile",change?"readwrite":"readonly");
    const store=tx.objectStore("profile"),read=store.get("player");
    let state;
    read.onsuccess=()=>{
      state=read.result || loadFallback();
      if(change) {change(state);store.put(state,"player");}
    };
    tx.oncomplete=()=>{profile=state;resolve();};
    tx.onabort=()=>reject(tx.error);
    tx.onerror=()=>reject(tx.error);
  });
}
const profileReady=editProfile().then(refreshRoster);
function credit(points) {
  if(points<=0) return;
  editProfile(p=>{p.points+=points;}).then(()=>{
    $("balance").textContent=$("arenaBalance").textContent=profile.points.toLocaleString("id-ID");
    if(shop.open) refreshRoster();
  }).catch(()=>{$("walletNote").textContent="Saldo gagal disimpan. Periksa ruang penyimpanan browser.";});
}
async function openShop() {
  await editProfile();
  if(mode!=="ready" || shop.open) return;
  refreshRoster();$("shopNote").textContent="";shop.showModal();
}
async function choose(id,buy) {
  let message="";
  await editProfile(p=>{
    const f=fighters[id], owned=p.owned.includes(id);
    if(buy) {
      if(owned || p.points<f.price) return;
      p.points-=f.price;p.owned.push(id);
      message=f.name+" terbuka. Tekan Select untuk memakainya.";
    } else if(owned) {
      p.selected=id;message=f.name+" dipilih untuk putaran berikutnya.";
    }
  });
  refreshRoster();$("shopNote").textContent=message;
}
for(const id of ["yuno","yami","lucius"]) {
  $(id+"Action").onclick=()=>choose(id,!profile.owned.includes(id));
}
$("astaSelect").onclick=()=>choose("asta",false);
$("shopBtn").onclick=openShop;
$("closeShop").onclick=()=>shop.close();
$("toLobby").onclick=()=>{
  distance=previousDistance=drawDistance=0;altitude=previousAltitude=drawAltitude=0;
  hazards=[];crystals=[];sparks=[];balconies=[];supply=slashBonus=null;
  spells.clear();combat.reset();terrain="surface";depth=region=oldRegion=0;fade=1;score=bonus=0;hearts=maxHearts;
  refreshHUD();chart();changeMode("ready");$("start").focus();
};

const playerX = () => Math.min(233, width * .23);
const ground = () => height * .858;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  scale = Math.min(rect.height / 388, rect.width / 570);
  width = rect.width / scale;
  height = rect.height / scale;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(scale*dpr, 0, 0, scale*dpr, 0, 0);
}
new ResizeObserver(resize).observe(canvas);
function soundIcon() {
  $("sound").querySelector("use").setAttribute("href", sound ? "#audio" : "#mute");
  const label = sound ? "Matikan suara" : "Aktifkan suara";
  $("sound").setAttribute("aria-label", label);
  $("sound").title = label;
  $("sound").setAttribute("aria-pressed", String(sound));
}
function refreshHUD(restoredIndex = -1) {
  $("score").textContent = format(score);
  $("best").textContent = format(best);
  const row = document.querySelector(".hearts");
  row.setAttribute("aria-label", hearts + " nyawa");
  row.innerHTML = Array.from({length:maxHearts}, (_,i) => '<svg aria-hidden="true" class="' + (i >= hearts ? "empty" : i===restoredIndex ? "healed" : "") + '"><use href="#heart"/></svg>').join("");
}
function chart() {
  $("count").innerHTML = "0" + (region+1) + " <small>/ 03</small>";
  document.querySelectorAll(".region").forEach((card, i) => {
    card.classList.toggle("current", i === region);
    card.querySelector("use").setAttribute("href", i <= region ? "#flag" : "#lock");
    if (i === region) card.setAttribute("aria-current", "step");
    else card.removeAttribute("aria-current");
  });
}
function announce(message, duration = 2) {
  $("announcement").textContent = message;
  announcementTime = duration;
}
function changeMode(next) {
  const showResult=next==="over" && mode!=="over";
  const defeated=mode==="play" && (next==="dying" || next==="over");
  mode = next;
  if(next!=="play") coach.hidden=true;
  if(defeated) {
    best=Math.max(best,Number(readValue("best",0))||0);
    newRecord=score>best;
    if(newRecord) {best=score;saveValue("best",best);}
    $("best").textContent=format(best);
    soundtrack.effect("defeat");
  }
  $("runResult").hidden=next!=="over";
  arena.classList.toggle("results",next==="over");
  arena.classList.toggle("record-win",next==="over" && newRecord);
  if(showResult) {
    $("resultScore").textContent=score.toLocaleString("id-ID");
    $("resultBest").textContent=best.toLocaleString("id-ID");
    if(newRecord) soundtrack.effect("record");
  }
  soundtrack.sync();
  $("overlay").classList.toggle("is-over", mode === "over");
  arena.classList.toggle("lobby",mode==="ready" || mode==="loading");
  for(const id of ["shopBtn","howBtn","mapBtn"]) $(id).hidden=mode!=="ready";
  $("toLobby").hidden=mode!=="over" && mode!=="paused";
  const active = mode === "play";
  const inArena = active || mode === "dying";
  arena.classList.toggle("playing", inArena);
  $("overlay").hidden = inArena;
  $("pause").hidden = !active;
  $("touch").hidden = !active;
  if (inArena) return;
  $("start").disabled = mode === "loading";
  const content = {
    loading: ["WILAYAH I", "Desa <em>Semanggi</em>", "Lompati jebakan dan kumpulkan kristal.", "Memuat arena…"],
    ready: ["LOBBY", "Black <em>Clover</em>", "Kumpulkan poin untuk membuka ksatria sihir favoritmu.", "Play"],
    paused: ["JEDA", "Tarik <em>napas.</em>", "Perjalananmu menunggu di " + (depth>0?"lorong lapis "+depth:names[region]) + ".", "Lanjut berlari"],
    over: ["", newRecord?"Rekor <em>baru!</em>":"Petualangan <em>usai</em>",
      best>score?"Kurang "+(best-score).toLocaleString("id-ID")+" poin untuk menyamai rekor.":
        score>0 && !newRecord?"Kamu menyamai rekor terbaik.":"", "Main lagi"]
  }[mode];
  $("eyebrow").textContent = content[0];
  $("headline").innerHTML = content[1];
  $("message").textContent = content[2];
  $("start").querySelector("span").textContent = content[3];
}
function begin() {
  if(shop.open) return;
  soundtrack.unlock();
  if (mode === "paused") { changeMode("play"); return; }
  if (!["ready","over"].includes(mode)) return;
  newRecord=false;
  runHero=profile.selected;
  for(const [slot,id,melee] of [["S","dashBtn","Tusuk"],["D","slamBtn","Hantam"]]) {
    const type=spells.typeFor(runHero,slot);
    $(id).textContent=type?spells.label(type):melee;
  }
  distance=0; bonus=0; score=0; hearts=maxHearts; region=0; fade=1; oldRegion=0;
  altitude=0; velocity=0; jumps=0; spells.clear(); combat.reset(); shield=hurt=0;
  hazards=[]; crystals=[]; sparks=[]; nextObstacle=playerX()+random(315,415);
  terrain="surface"; collapseTime=0; bag=[]; lastType="";
  depth=0; nextCollapseScore=collapseInterval; supportHeight=0; balconies=[];
  opening=[];
  if(learned<3) buildOpening();
  nextBalcony=nextObstacle+random(460,720);
  supply=null; nextSupplyScore=supplyInterval; supplyPending=false; supplySearchAt=0; slashBonus=null;
  tunnelPattern=Math.floor(random(0,2));
  jumpBuffer=0; landing=0; speed=startingSpeed;
  previousAltitude=previousDistance=drawDistance=drawAltitude=accumulator=0;
  announce(""); refreshHUD(); chart(); changeMode("play");
}
function pause() {
  if (mode === "play") { changeMode("paused"); $("start").focus({preventScroll:true}); }
  else if (mode === "paused") begin();
}
function jump() {
  if (mode !== "play" || terrain === "drop" || combat.kind==="slam") return;
  if (jumps >= 2) { jumpBuffer=.11; return; }
  jumpBuffer=0;
  velocity = jumps === 0 ? 494 : 432; jumps++;
  soundtrack.effect("jump");
}
function attack(slot) {
  if(mode !== "play" || terrain === "drop") return;
  const spell=spells.typeFor(runHero,slot);
  if(spell) {
    if(!combat.start(slot==="S"?"bolt":"wave")) return;
    spells.cast(spell,distance+playerX()+19,altitude+29);
    soundtrack.effect(spell);
    return;
  }
  const kind={A:"slash",S:"dash",D:"slam"}[slot];
  const airborne = jumps > 0 || altitude > supportHeight + 1;
  if(!combat.start(kind)) return;
  if(kind === "slam" && !airborne) { velocity=405; jumps=1; }
  soundtrack.effect(kind);
}
function hitTarget(target,x,y,color,power) {
  if(target.type==="guardian") {
    if(guardian.phase(target,anim)!=="open") {
      burst(x,ground()-y,"#c7c2de");soundtrack.tone(550,285,.10,"triangle");
      return;
    }
    target.hp-=power;target.hitAt=anim;
    if(target.hp>0) {
      burst(x,ground()-y,"#93ffdc");soundtrack.effect("hit");return;
    }
    target.fellAt=anim;
    bonus+=15;
    slashBonus={x:target.x,y:ground()-86,age:0,value:15};
  }
  target.gone=true;
  burst(x,ground()-y,color);
  soundtrack.effect("hit");
}
function buildOpening() {
  const origin=playerX();
  const spikes={type:"spikes",lesson:"jump",x:origin+490,w:42,h:32,phase:0};
  const wisp={type:"wisp",lesson:"slash",x:origin+1080,w:34,h:34,phase:0};
  const keeper={type:"guardian",lesson:"counter",x:origin+2210,w:60,h:78,hp:2};
  opening=[spikes,wisp,keeper];
  hazards.push(...opening);
  // Sample the first jump's flight path so a single jump can collect the entire arc.
  for(let i=0;i<7;i++) {
    const t=i*.14, x=spikes.x-62+t*startingSpeed;
    crystals.push({x,y:22+494*t-550*t*t,phase:x*.037});
  }
  nextObstacle=origin+2890;
}

function showEncounterHint() {
  const target=opening[learned];
  if(mode!=="play" || !target || terrain!=="surface") {coach.hidden=true;return;}
  const x=target.x-drawDistance, gap=x-playerX();
  if(target.gone || gap < -40) {
    coach.hidden=true;
    learned++;saveValue("opening-lessons",learned);
    return;
  }
  if(gap>speed*2.3 || x>width-12) {coach.hidden=true;return;}
  const touch=touchInput.matches;
  let text, y;
  if(target.lesson==="jump") {
    text=touch?"Lompat di kristal pertama":"W · Lompat di kristal pertama";y=ground()-156;
  } else if(target.lesson==="slash") {
    text=touch?"Tebas saat roh mendekat":"A · Tebas saat roh mendekat";y=ground()-73;
  } else {
    const phase=guardian.phase(target,anim);
    if(phase==="open") {
      const action=$("slamBtn").textContent;
      const ranged=Boolean(spells.typeFor(runHero,"D"));
      if(ranged && altitude+29>94) text="Bidik inti saat turun";
      else if(!ranged && gap>105) text="Dekati inti yang terbuka";
      else text=touch?"Inti terbuka · "+action:"Inti terbuka · D";
    } else if(phase==="spent") {
      coach.hidden=true;return;
    } else if(phase==="guard") text="Perhatikan aura merahnya";
    else text=touch?"Lompati gelombang gelap":"W · Lompati gelombang gelap";
    y=ground()-111;
  }
  if(coach.textContent!==text) coach.textContent=text;
  coach.hidden=false;
  coach.style.setProperty("--hint-x",(100*x/width)+"%");
  coach.style.top=(100*y/height)+"%";
}
function burst(x,y,color) {
  for(let i=0;i<8;i++) sparks.push({x,y,vx:random(-75,75),vy:random(-100,5),life:random(.2,.48),color});
}
// Deal every hazard once before reshuffling. Two bags never meet on the same type.
function dealHazard() {
  if (!bag.length) {
    bag = [...obstacleTypes];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.at(-1) === lastType) [bag[0], bag[bag.length-1]] = [bag.at(-1), bag[0]];
  }
  lastType = bag.pop();
  return lastType;
}
function addBalcony(start) {
  const span = random(365,460), deck = random(134,143);
  start=clearStart(start,4,span+4);
  balconies.push({start,end:start+span,deck});
  for(let i=0;i<7;i++) plantCrystal(start+18+(span-36)*i/6,deck);
  plantCrystal(start+span*.67);plantCrystal(start+span*.80);
  nextBalcony=start+span+random(900,1320);
  return start+span+90;
}
function platformAt(x) {
  return balconies.find(p=>x>=p.start-4 && x<p.end+4);
}
function spawn() {
  if(balconies.length && balconies[0].end<distance-120) balconies.shift();
  while (nextObstacle < distance + width + 200) {
    let end = nextObstacle;
    if (terrain==="surface" && region===0 && nextObstacle>=nextBalcony) {
      end=addBalcony(nextObstacle);
    } else if (terrain === "below" && tunnelPattern !== 2) {
      end = addTunnelPattern(nextObstacle, tunnelPattern);
    } else {
      const type = dealHazard();
      const w = random(44, 69);
      const h = type === "blade" ? 64 : type === "rock" ? 60 :
        type === "fire" ? random(63,76) : type === "spikes" ? random(43,53) : random(35,44);
      const floating = type === "blade" ? random(65,79) : 0;
      nextObstacle=clearStart(nextObstacle,75,75);
      if(type==="guardian") {
        hazards.push({x:nextObstacle,w:60,h:78,hp:2,type});
      } else hazards.push({x:nextObstacle,w,h,type,floating,phase:random(0,Math.PI*2)});
      const count = Math.random()<.65 ? 3 : 2;
      for(let i=0;i<count;i++) {
        if(!plantCrystal(nextObstacle-130+i*24)) plantCrystal(nextObstacle+76+i*24);
      }
      end = nextObstacle+w;

    }
    if (terrain === "below") tunnelPattern = (tunnelPattern + 1) % 4;
    const challenge = Math.min(1,score/1600);
    nextObstacle = end + (speed/pace)*random(1.13-.22*challenge,1.94-.46*challenge);
  }
}
function addTunnelPattern(x, pattern) {
  x=clearStart(x,75,75);
  if(pattern===3) {
    hazards.push({type:"rock",x,w:65,h:65,floating:0,phase:0});
    return x+65;
  }
  if (pattern === 0) {
    const second=clearStart(x+random(116,153),75,75);
    for(const at of [x,second]) {
      hazards.push({type:"blade",x:at,w:54,h:66,floating:76,phase:random(0,Math.PI*2)});
      plantCrystal(at-34);plantCrystal(at);
    }
    return second+60;
  }
  hazards.push({type:"spikes",x,w:random(53,73),h:39,floating:0,phase:0});
  for(const offset of [-108,-82,-56,68,94]) plantCrystal(x+offset);
  return x+110;
}
function updateSupply(px) {
  if(supply) {
    if(Math.abs(supply.x-px)<26 && altitude<30) {
      hearts=Math.min(maxHearts,hearts+1);
      refreshHUD(hearts-1);burst(supply.x,ground()-40,"#ffb7c2");soundtrack.tone(510,840,.24);
      supply=null;
    } else if(supply.x<px-38) supply=null;
    return;
  }
  if(!supplyPending || distance<supplySearchAt) return;
  // Hold this single earned opportunity until the first reachable gap.
  const start=px+speed*.8;
  const end=Math.min(distance+width+105,nextObstacle-140);
  for(let x=start;x<=end;x+=16) {
    if(clearStart(x,18,18)!==x || hazards.some(o=>!o.gone && Math.abs(o.x-x)<115)) continue;
    supply={x}; supplyPending=false;
    return;
  }
  supplySearchAt=distance+speed*.18;
}
function obstacleShape(o,cameraX) {
  return Traps.shape(o,cameraX,anim,playerX(),speed,sceneTheme(depth ? -depth : region));
}
function worldShape(obj) {
  const shape=obstacleShape(obj,distance);
  shape.x+=distance;
  return shape;
}
function imminentContact(o) {
  // Test the same animated silhouette used for damage in the next 110 milliseconds.
  for(let i=0;i<=4;i++) {
    const dt=i*.0275;
    const nextShape=Traps.shape(o,distance+speed*dt,anim+dt,playerX(),speed,sceneTheme(depth ? -depth : region));
    const feet=Math.max(supportHeight,altitude+velocity*dt-550*dt*dt);
    if(Traps.hits(nextShape,playerX(),feet)) return true;
  }
  return false;
}
function beginCollapse() {
  if(terrain==="drop") return;
  spells.clear();
  terrain="drop"; collapseTime=0;
  hazards=[]; crystals=[]; sparks=[]; balconies=[]; supportHeight=0;
  supply=null; slashBonus=null;
  nextCollapseScore+=collapseInterval;
  combat.reset();
  soundtrack.effect("collapse");
}
function update(dt) {
  previousDistance = distance;
  previousAltitude = altitude;
  const difficulty = Math.min(1,score/2000);
  const targetSpeed = startingSpeed + pace*(152*difficulty + 17*region);
  speed += (targetSpeed-speed)*(1-Math.exp(-3*dt));
  distance += speed*dt + combat.tick(dt);
  if(combat.diving) velocity=Math.min(velocity,-670);
  landing = Math.max(0,landing-dt);
  jumpBuffer = Math.max(0,jumpBuffer-dt);
  if (terrain === "drop") collapseTime+=dt;
  velocity -= 1100*dt;
  altitude += velocity*dt;
  if (terrain === "drop") {
    if (altitude <= -ground()) {
      depth++; terrain="below"; altitude=previousAltitude=0; velocity=0; jumps=0;
      supportHeight=0; combat.land(); chart();
      landing=.16; shield=Math.max(shield,.85);
      nextObstacle=distance+playerX()+speed*1.65;
      burst(distance+playerX(),ground()-2,"#a7b8bf");
      soundtrack.tone(100,47,.13,"triangle");
    }
  } else {
    const deck=platformAt(distance+playerX())?.deck;
    // A balcony is a one-way platform. Ascending and street-level runners pass beneath it.
    const floor=deck!==undefined && previousAltitude>=deck-.01 && velocity<=0 ? deck : 0;
    if(altitude<=floor && velocity<=0) {
      if(jumps>0 || previousAltitude>floor+.1) {
        landing=.14; if(combat.land()) soundtrack.effect("impact");
      }
      supportHeight=floor; altitude=floor; velocity=0; jumps=0;
      if(jumpBuffer>0) jump();
    } else {
      if(supportHeight>0 && jumps===0) jumps=1;
      supportHeight=0;
    }
  }
  shield=Math.max(0,shield-dt);
  hurt=Math.max(0,hurt-dt);
  if (terrain === "surface" || terrain === "below") spawn();
  const px = distance + playerX();
  for(const obj of hazards) {
    if(obj.type==="guardian") guardian.engage(obj,obj.x-px,speed,anim);
  }
  spells.update(dt,hazards,worldShape,hitTarget);
  for (const obj of hazards) {
    if (obj.gone) continue;
    const shape = obstacleShape(obj,distance);
    const dx = shape.x-playerX();
    const base = shape.base;
    if (canAttack(obj) && obj.lastSwing!==combat.swing && combat.hits(dx,altitude,base,shape.h,shape.w)) {
      obj.lastSwing=combat.swing;
      if (!obj.touched && combat.precise && dx>=0 && (obj.type==="bramble" || obj.type==="chest") && imminentContact(obj)) {
        bonus+=5; slashBonus={x:obj.x,y:ground()-base-shape.h-12,age:0};
        burst(obj.x,ground()-base-shape.h,"#ffdf8d");soundtrack.effect("crystal");
      }
      const heavy=combat.kind==="slam" || combat.kind==="impact";
      hitTarget(obj,distance+shape.x,base+shape.h/2,"#ed8c96",heavy?2:1);
      if(obj.gone) continue;
    }
    if (shield===0 && Traps.hits(shape,playerX(),altitude)) {
      obj.touched=true;hearts--;shield=1.65;hurt=hurtDuration;refreshHUD();
      if (hearts===0) {
        refreshHUD();announce("");spells.clear();sparks=[];combat.die();shield=hurt=0;changeMode("dying");return;
      }
      soundtrack.effect("hurt");
    }
  }
  if (terrain === "surface" || terrain === "below") updateSupply(px);
  if (slashBonus && (slashBonus.age+=dt)>.58) slashBonus=null;
  for (const gem of crystals) {
    const gemY=crystalHeight(gem);
    if (!gem.gone && Math.abs(gem.x-px)<26 && gemY>altitude-5 && gemY<altitude+66) {
      gem.gone=true;bonus+=10;burst(gem.x,ground()-gemY,"#efd0ff");soundtrack.effect("crystal");
    }
  }
  hazards=hazards.filter(o=>o.x>distance-130 && (!o.gone || (o.type==="guardian" && anim-o.fellAt<guardian.deathDuration)));
  crystals=crystals.filter(o=>o.x>distance-40 && !o.gone);
  for (const s of sparks) {s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=250*dt;s.life-=dt;}
  sparks=sparks.filter(s=>s.life>0);
  const value = Math.floor(distance/16)+bonus;
  if(value!==score) { credit(value-score);score=value; $("score").textContent=format(score); }
  if(score>=nextSupplyScore) {
    nextSupplyScore=(Math.floor(score/supplyInterval)+1)*supplyInterval;
    supplyPending=hearts<maxHearts; supplySearchAt=distance;
  }
  const nextRegion = score>=thresholds[2]?2:score>=thresholds[1]?1:0;
  if(nextRegion!==region) {
    oldRegion=region;region=nextRegion;fade=0;chart();soundtrack.tone(380,760,.38);
  }
  if (terrain!=="drop" && score>=nextCollapseScore) beginCollapse();
  fade=Math.min(1,fade+dt);
  if(announcementTime>0 && (announcementTime-=dt)<=0) $("announcement").textContent="";
}
const lowerScenes = ["underpass","depth-ember","depth-obsidian"];
function sceneKey(index) {
  return index >= 0 ? "world-"+index : lowerScenes[(-index-1) % lowerScenes.length];
}
function sceneTheme(index) {
  return Math.abs(index) % 3;
}
const period=1320;
// Normalized gate spans in each panorama, evaluated on the visible repeated tiles.
const gateZones={
  "world-0":[[.50,.60]], "world-1":[[0,.24]], "world-2":[[0,.24]],
  "underpass":[[0,.15],[.265,.57],[.68,.835],[.95,1]],
  "depth-ember":[[.04,.36],[.39,.49]],
  "depth-obsidian":[[0,.06],[.17,.23],[.29,.49],[.66,.85],[.92,1]]
};
function backgroundWidth(im) {
  // Use a whole CSS pixel for the tile period so a CSS repeat and a wrapped transform agree.
  return Math.ceil(scale*Math.max(width,height*im.width/im.height))/scale;
}
const parallaxRate=.25;
function backdropLeft(tileWidth,cameraDistance) {
  return -(((tileWidth-width)*.5+cameraDistance*parallaxRate)%tileWidth);
}
function clearStart(x,left,right) {
  const key=sceneKey(depth ? -depth : region);
  const im=images[key];
  if(!im || x-left>=distance+width) return x;
  const w=backgroundWidth(im);
  let pos=x;
  for(let tile=backdropLeft(w,distance);tile<width;tile+=w) {
    for(const [start,end] of gateZones[key]) {
      const lo=distance+Math.max(0,tile+start*w);
      const hi=distance+Math.min(width,tile+end*w);
      if(lo<hi && pos+right>lo && pos-left<hi) pos=hi+left+.01;
    }
  }
  return pos;
}
const crystalTip=12;
function plantCrystal(x,deck=0) {
  if(clearStart(x,8,8)!==x) return false;
  crystals.push({x,y:deck+crystalTip,phase:(x*.037)%(Math.PI*2)});
  return true;
}
const backdrop=$("backdrop");
let backgroundKey="", lastTilePixels=0, lastOffset=NaN;
function setBackdrop(key) {
  const w=backgroundWidth(images[key]);
  const tilePixels=Math.round(w*scale);
  if(backgroundKey!==key) {
    backdrop.style.backgroundImage='url("'+images[key].src+'")';
    backgroundKey=key;
  }
  if(lastTilePixels!==tilePixels) {
    backdrop.style.width="calc(100% + "+tilePixels+"px)";
    backdrop.style.backgroundSize=tilePixels+"px 100%";
    lastTilePixels=tilePixels;
  }
  const offset=backdropLeft(w,drawDistance)*scale;
  if(lastOffset!==offset) {
    backdrop.style.transform="translate3d("+offset+"px,0,0)";
    lastOffset=offset;
  }
}
function drawLane(im) {
  const sy=Math.round(im.height*.84);
  const edge=height*sy/im.height;
  for(let left=-(drawDistance%period);left<width;left+=period) {
    ctx.drawImage(im,0,sy,im.width,im.height-sy,left,edge,period+.3,height-edge);
  }
}
function panorama(index) {
  // Transitions move the complete scene together; ordinary running paints only the lane.
  const im=images[sceneKey(index)];
  const w=backgroundWidth(im);
  for(let x=backdropLeft(w,drawDistance);x<width;x+=w) {
    ctx.drawImage(im,x,0,w+.25,height);
  }
  drawLane(im);
}
function sprite(name,x,bottom,w,h) {
  const im=images[name];
  if(im) ctx.drawImage(im,x-w/2,bottom-h,w,h);
}
// Cache the glow once. Every visible crystal reuses this small canvas.
let gemArt;
function crystalHeight(c) {
  return c.y+(reducedMotion?0:3+3*Math.sin(anim*2.4+c.phase));
}
function gem(x,y,phase) {
  if (!gemArt) {
    gemArt=document.createElement("canvas"); gemArt.width=96;gemArt.height=96;
    const c=gemArt.getContext("2d");
    c.scale(2,2);c.translate(24,24);c.shadowColor="#df7cff";c.shadowBlur=14;
    const facet=(points,color)=>{
      c.beginPath();c.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
      c.closePath();c.fillStyle=color;c.fill();
    };
    facet([[0,-11],[7,-1],[0,12],[-7,-1]],"#b877df");c.shadowBlur=0;
    facet([[0,-11],[-7,-1],[0,2]],"#fcdbff");facet([[0,-11],[7,-1],[0,2]],"#d8a3f8");
    facet([[0,2],[7,-1],[0,12]],"#8251ad");
  }
  const turn=reducedMotion?1:.77+.23*Math.cos(anim*3+phase);
  const glint=reducedMotion?0:Math.max(0,Math.cos(anim*2.1+phase))**10;
  ctx.drawImage(gemArt,x-24*turn,y-24,48*turn,48);
  if(glint>.03) {
    ctx.save(); ctx.globalAlpha=glint*.85;
    ctx.fillStyle="#fff5ff";
    ctx.fillRect(x+2*turn,y-8,1,6);ctx.fillRect(x+2*turn-2,y-6,5,1);
    ctx.restore();
  }
}
// A heart-shaped potion sits at running height, distinct from the purple crystals.
function drawSupply(x,y) {
  ctx.save();ctx.translate(x,y);ctx.lineWidth=1.5;
  ctx.shadowColor="#ff759c";ctx.shadowBlur=7;
  ctx.fillStyle="#ad6240";ctx.fillRect(-4,-16,8,5);
  ctx.fillStyle="#59253b";ctx.strokeStyle="#ffe0d7";
  ctx.beginPath();ctx.moveTo(-4,-11);ctx.lineTo(4,-11);ctx.lineTo(4,-7);
  ctx.bezierCurveTo(16,-12,18,2,9,9);ctx.lineTo(0,15);ctx.lineTo(-9,9);
  ctx.bezierCurveTo(-18,2,-16,-12,-4,-7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.fillStyle="#ff5e86";ctx.beginPath();ctx.moveTo(-11,0);
  ctx.quadraticCurveTo(-5,-3,0,0);ctx.quadraticCurveTo(7,2,12,-1);
  ctx.quadraticCurveTo(12,6,0,12);ctx.quadraticCurveTo(-10,7,-11,0);ctx.fill();
  ctx.strokeStyle="#fff1df";ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-8,-4);ctx.lineTo(-5,-5);ctx.stroke();
  ctx.restore();
}
function drawBalconies(g) {
  const art=images["stone-terrace"];
  if(!art) return;
  for(const platform of balconies) {
    const x=platform.start-drawDistance;
    const span=platform.end-platform.start;
    if(x>width || x+span<0) continue;
    const top=g-platform.deck;
    // Keep the stone lip aligned with the landing plane and the street clear below.
    const height=Math.min(span*art.height/art.width,platform.deck-76);
    ctx.drawImage(art,x,top,span,height);
  }
}
function paintTerrain() {
  const g=ground(), from=depth>0 ? -depth : region;
  if (terrain!=="drop") {
    const key=sceneKey(from);
    setBackdrop(key);
    if(fade<1 && depth===0) {
      panorama(oldRegion);
      ctx.globalAlpha=fade;
      panorama(from);
      ctx.globalAlpha=1;
    } else {
      drawLane(images[key]);
    }
    drawBalconies(g);
    return 0;
  }
  const fraction=Math.max(0,Math.min(1,-drawAltitude/g));
  const camera=g*(fraction-.063*Math.sin(Math.PI*fraction));
  // Surface and lower tunnel share one vertical world coordinate system.
  ctx.save();ctx.translate(0,g-camera);panorama(-(depth+1));ctx.restore();
  ctx.save();ctx.translate(0,-camera);
  ctx.save();ctx.beginPath();ctx.rect(0,0,width,g);ctx.clip();panorama(from);ctx.restore();
  const im=images[sceneKey(from)];
  const slab=76, imageWidth=period;
  const start=Math.floor(drawDistance/slab);
  for(let i=start;i<(drawDistance+width)/slab+1;i++) {
    const x=i*slab-drawDistance;
    const lag=(i%4)*.032;
    const t=Math.max(0,collapseTime-lag);
    const y=g+750*t*t;
    if(y-camera>height+50) continue;
    const sx=((i*slab)%imageWidth)*im.width/imageWidth;
    const sourceWidth=slab*im.width/imageWidth;
    const first=Math.min(im.width-sx,sourceWidth);
    const part=slab*first/sourceWidth;
    const sy=im.height*g/height;
    ctx.save();ctx.translate(x+slab/2,y);ctx.rotate((i%2?1:-1)*t*(.5+i%3*.25));
    ctx.drawImage(im,sx,sy,first,im.height-sy,-slab/2,0,part+.25,height-g);
    if(first<sourceWidth) {
      ctx.drawImage(im,0,sy,sourceWidth-first,im.height-sy,part-slab/2,0,slab-part+.25,height-g);
    }
    ctx.restore();
  }
  ctx.restore();
  return camera;
}
// Each supplied character atlas packs four columns of poses in 288 × 224 cells.
const heroAttacks = {
  yuno: {slash:8,dash:9,slam:10},
  yami: {slash:8,dash:9,slam:10},
  lucius: {slash:9,dash:8,slam:10}
};

function drawHero(x,y,airborne,runCycle) {
  const {kind, elapsed:age}=combat;
  const attacks=heroAttacks[runHero];
  let frame=1+Math.floor(runCycle*4)%4;
  let shift=0;
  if(airborne) frame=velocity>130?5:velocity < -130?7:6;
  else if(landing>.09) frame=7;
  if(kind==="bolt" || kind==="wave") {
    frame=kind==="bolt"?attacks.dash:attacks.slam;
    if(kind==="wave" && age>.26) frame=12;
  } else if(kind==="slash") {
    frame=attacks.slash;
    shift=6*Math.sin(Math.PI*age/.27);
  } else if(kind==="dash") {
    frame=age<.075?1:age<.345?attacks.dash:4;
    shift=5*Math.sin(Math.PI*age/.45);
  } else if(kind==="slam" || kind==="impact") {
    frame=kind==="slam" && age<.12?12:attacks.slam;
  }
  if(hurt>0) frame=11;
  if(kind==="death") {
    frame=age<.19?11:age<.42?13:age<.68?14:15;
    shift=-Math.min(11,age*45);
    ctx.globalAlpha*=Math.max(0,Math.min(1,combat.deathRemaining/.31));
  }
  const atlas=images[runHero];
  ctx.drawImage(atlas,(frame%4)*288,Math.floor(frame/4)*224,288,224,x+shift-52,y-81,104,81);
}

const slashColors={asta:"#ff828f",yami:"#d086ff",yuno:"#93ffd1",lucius:"#ffe39c"};
function drawSlash(x,y) {
  const progress=combat.elapsed/.16;
  if(combat.kind!=="slash" || progress>=1) return;
  ctx.save();
  ctx.translate(x+16,y-31);
  ctx.scale(1,.63);
  ctx.globalAlpha=.84*(1-progress);
  ctx.strokeStyle=slashColors[runHero];
  ctx.shadowColor=ctx.strokeStyle;
  ctx.shadowBlur=6;
  ctx.lineWidth=3.5;
  const angle=-1.1+progress*1.6;
  ctx.beginPath();ctx.arc(0,0,52,angle-.65,angle+.48);ctx.stroke();
  ctx.restore();
}

function draw(alpha=1) {
  const idle=mode==="ready" || mode==="loading";
  drawDistance=lerp(previousDistance,distance,alpha);
  drawAltitude=lerp(previousAltitude,altitude,alpha);
  ctx.clearRect(0,0,width,height);
  const camera=paintTerrain(), g=ground()-camera;
  for(const o of hazards) {
    if((o.gone && o.type!=="guardian") || o.x-drawDistance < -110 || o.x-drawDistance>width+110) continue;
    Traps.draw(ctx,images,o,obstacleShape(o,drawDistance),g);
  }
  showEncounterHint();
  spells.draw(ctx,g,drawDistance,alpha);
  for(const c of crystals) {
    if(c.x-drawDistance > -18 && c.x-drawDistance<width+15) gem(c.x-drawDistance,g-crystalHeight(c),c.phase);
  }
  if(supply) drawSupply(supply.x-drawDistance,g-15);
  if(slashBonus) {
    ctx.save();ctx.textAlign="center";ctx.font="bold 15px system-ui";ctx.fillStyle="#ffda87";
    ctx.shadowColor="#26151a";ctx.shadowBlur=3;ctx.globalAlpha=Math.min(1,(.58-slashBonus.age)*5);
    ctx.fillText("+"+(slashBonus.value??5),slashBonus.x-drawDistance,g-ground()+slashBonus.y-slashBonus.age*35);ctx.restore();
  }
  const x=playerX(), walking=mode!=="ready" && mode!=="loading";
  ctx.save();
  if(!idle && terrain!=="drop" && !combat.deathDone){
    ctx.fillStyle="rgba(20,12,21,.45)";ctx.beginPath();ctx.ellipse(x,g-supportHeight+1,Math.max(9,30-(drawAltitude-supportHeight)*.12),4,0,0,2*Math.PI);ctx.fill();
  }
  if(shield>0 && hurt<=0 && !reducedMotion) ctx.globalAlpha=.68+.32*Math.cos(shield*21);
  const airborne=jumps>0 || drawAltitude>supportHeight+1 || terrain==="drop";
  const runCycle=drawDistance/90;
  const stride=runCycle*Math.PI*2;
  const pose=!walking?"idle":airborne?"jump":"run-"+(Math.floor(runCycle*6)%6);
  const im=images[pose];
  if(!idle && runHero!=="asta") {
    drawHero(x,g-drawAltitude,airborne,runCycle);
  } else if(!idle && hurt>0) {
    combat.drawHurt(ctx,images,x,g-drawAltitude,hurtDuration-hurt);
  } else if(!idle && !combat.draw(ctx,images,x,g-drawAltitude) && im) {
    ctx.shadowBlur=1.6;ctx.shadowColor="#efcba8";
    const running=walking && !airborne;
    const bob=reducedMotion?0:running?-1.9*Math.abs(Math.sin(stride)):idle?.6*Math.sin(anim*2):0;
    const squash=reducedMotion?0:Math.sin(Math.PI*Math.min(1,landing/.16))*.065;
    const h=idle?80:68, w=h*im.width/im.height;
    ctx.translate(x,g-drawAltitude+bob);
    if(!reducedMotion)ctx.rotate(airborne?Math.max(-.10,Math.min(.10,-velocity/4300)):running?.018*Math.cos(stride):0);
    ctx.scale(1+squash,1-squash);
    const cx=idle?w*.19:pose.startsWith("run")||pose==="jump"?-w*.22:0;
    sprite(pose,cx,0,w,h);
  }
  ctx.restore();
  if(!idle) drawSlash(x,g-drawAltitude);
  for(const s of sparks){ctx.fillStyle=s.color;ctx.globalAlpha=Math.min(1,s.life*4);ctx.fillRect(s.x-drawDistance,s.y,3,3);}
  ctx.globalAlpha=1;
}
function loop(time) {
  const dt=last?Math.min((time-last)/1000,.08):0;
  last=time;
  if(mode==="play") {
    accumulator+=dt;
    while(accumulator>=step && mode==="play") {
      anim+=step;update(step);accumulator-=step;
    }
  } else if(mode==="dying") {
    previousDistance=distance;
    previousAltitude=altitude;
    combat.tick(dt);
    velocity-=1100*dt;
    const deck=platformAt(distance+playerX())?.deck ?? 0;
    const floor=altitude>=deck ? deck : 0;
    altitude=Math.max(floor,altitude+velocity*dt);
    if(altitude<=floor) { velocity=0; supportHeight=floor; }
    if(combat.deathDone) changeMode("over");
  } else if(mode==="ready" && !reducedMotion) anim+=dt;
  draw(mode!=="play"?1:Math.min(1,accumulator/step));
  requestAnimationFrame(loop);
}
$("start").onclick=begin;
$("pause").onclick=pause;
$("sound").onclick=e=>{
  sound=!sound;
  saveValue("audio",sound?"on":"off");soundIcon();
  soundtrack.unlock();soundtrack.sync();soundtrack.tone(470,610,.12);
  if(e.detail>0) $("sound").blur();
};
$("expandBtn").onclick=async()=>{
  try {if(document.fullscreenElement) await document.exitFullscreen();else await arena.requestFullscreen();}
  catch {announce("Layar penuh tidak tersedia di peramban ini.");}
};
document.addEventListener("fullscreenchange",()=>{
  const label=document.fullscreenElement?"Keluar layar penuh":"Layar penuh";
  $("expandBtn").setAttribute("aria-label",label);$("expandBtn").title=label;
});
if(!document.fullscreenEnabled) $("expandBtn").hidden=true;
$("mapBtn").onclick=()=>journey.showModal();
$("closeMap").onclick=()=>journey.close();
$("howBtn").onclick=$("guide").onclick=()=>{if(mode==="play") pause();guide.showModal();};
$("closeGuide").onclick=$("guideDone").onclick=()=>guide.close();
const musicDetails=$("musicDetails");
function syncGuidePlayer() {
  const host=$("musicPlayer");
  if(!guide.open || !musicDetails.open || !sound) {
    host.firstElementChild?.pause();
    host.replaceChildren();
    return;
  }
  if(host.firstChild) return;
  const player=document.createElement("audio");
  player.controls=true;
  player.preload="none";
  player.setAttribute("aria-label","Dengarkan Black Catcher");
  player.src=$("runMusic").src;
  host.append(player);
}
musicDetails.addEventListener("toggle",syncGuidePlayer);
guide.addEventListener("close",()=>{musicDetails.open=false;syncGuidePlayer();});
guide.addEventListener("click",e=>{if(e.target===guide && (e.offsetX<0||e.offsetY<0||e.offsetX>guide.clientWidth||e.offsetY>guide.clientHeight))guide.close();});
for(const [id,action] of [["jumpBtn",jump],["strikeBtn",()=>attack("A")],["dashBtn",()=>attack("S")],["slamBtn",()=>attack("D")]]) {
  $(id).addEventListener("pointerdown",e=>{e.preventDefault();action();});
  $(id).addEventListener("click",e=>{if(e.detail===0) action();});
}
for(const event of ["keydown","pointerdown","pointerup","click"]) {
  window.addEventListener(event,soundtrack.unlock,{capture:true,passive:true});
}
const gameplayKeys={KeyW:jump,KeyA:()=>attack("A"),KeyS:()=>attack("S"),KeyD:()=>attack("D")};
document.addEventListener("click",event=>{
  const button=event.target.closest?.("button");
  if(button && !button.disabled && button.id!=="sound" && button.closest(".start-row, .nav, dialog, .right-hud")) {
    soundtrack.effect("menuClick");
  }
},true);
window.addEventListener("keydown",e=>{
  if(mode!=="play" || shop.open || guide.open || journey.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const action=gameplayKeys[e.code];
  if(!action) return;
  e.preventDefault();
  if(!e.repeat) action();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden && mode==="play") pause();});
window.addEventListener("focus",()=>{if(mode==="ready") editProfile().then(refreshRoster);});
window.addEventListener("blur",()=>{if(mode==="play" && !guide.open) pause();});
if(location.protocol==="file:") $("download").hidden=true;
changeMode("loading");refreshHUD();soundIcon();resize();
Promise.all([profileReady, loadArenaImages(images)]).then(()=>{changeMode("ready");requestAnimationFrame(loop);}).catch(()=>{
  $("message").textContent="Aset belum termuat. Pastikan folder assets berada di samping index.html.";
  $("start").disabled=false;$("start").querySelector("span").textContent="Muat ulang";$("start").onclick=()=>location.reload();
});
