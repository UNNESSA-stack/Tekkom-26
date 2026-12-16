// Pengaturan, input, dan logika utama
const cv=document.getElementById('c'),g=cv.getContext('2d'),W=900,H=300,GY=240;
const PX=1,DPR=1/PX;cv.width=W*DPR;cv.height=H*DPR;g.imageSmoothingEnabled=false;
const cx2=document.getElementById('tx'),h2=cx2&&cx2.getContext&&cx2.getContext('2d'),TD=Math.min(2.5,Math.max(2,window.devicePixelRatio||1));
if(h2){cx2.width=W*TD;cx2.height=H*TD;
 const fixF=f=>{const m=/(\d+(?:\.\d+)?)px/.exec(f),sz=m?+m[1]:12;return `${Math.max(7,Math.round(sz*.78))}px monospace`};
 const tx=fn=>function(t,x,y){h2.setTransform(TD,0,0,TD,0,0);h2.font=fixF(g.font);h2.textAlign=g.textAlign;h2.textBaseline=g.textBaseline;h2.fillStyle=g.fillStyle;h2.strokeStyle=g.strokeStyle;h2.lineWidth=g.lineWidth;h2.lineJoin='round';h2.globalAlpha=g.globalAlpha;h2[fn](t,x,y)};
 g.fillText=tx('fillText');g.strokeText=tx('strokeText')}
let OL=0;try{const _f=g.fill.bind(g);g.fill=function(...a){_f(...a);if(OL){const ss=g.strokeStyle,sw=g.lineWidth;g.strokeStyle='rgba(18,22,34,.9)';g.lineWidth=OL;g.lineJoin='round';g.stroke();g.strokeStyle=ss;g.lineWidth=sw}};
 const FG=rad=>{const o={cs:[],addColorStop(p,c){this.cs.push(c)}};Object.defineProperty(o,'__flat',{get(){if(rad)return'rgba(0,0,0,0)';return this.cs[Math.floor((this.cs.length-1)/2)]}});return o};
 const _pr=Object.getPrototypeOf(g),_fd=Object.getOwnPropertyDescriptor(_pr,'fillStyle');
 if(_fd&&_fd.set){Object.defineProperty(g,'fillStyle',{get(){return _fd.get.call(g)},set(v){_fd.set.call(g,v&&v.__flat!==undefined?v.__flat:v)},configurable:true});/* Native gradients retain smooth cartoon shading. */}}catch(e){}
const P={spring:{n:'Musim Semi 🌸',t:[110,190,240],b:[200,235,250],g:[120,190,90],h:[140,200,150],c:[60,150,70],l:[95,175,75]},
summer:{n:'Musim Panas ☀️',t:[60,160,255],b:[255,235,160],g:[225,200,120],h:[200,170,110],c:[50,130,60],l:[45,125,50]},
autumn:{n:'Musim Gugur 🍂',t:[150,170,200],b:[250,205,150],g:[170,110,60],h:[190,120,70],c:[110,120,40],l:[215,115,35]},
winter:{n:'Musim Dingin ❄️',t:[170,190,215],b:[235,240,250],g:[240,245,250],h:[200,210,225],c:[40,110,90],l:[225,235,240]}};
const SEA=['spring','summer','autumn','winter'];
const NT=[8,12,35],NB=[35,35,80];
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),rgb=a=>`rgb(${a[0]|0},${a[1]|0},${a[2]|0})`;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
let cur=JSON.parse(JSON.stringify(P.spring));
let jumpBufferUntil=0;
let st='ready',score=0,hi=0,speed=6,distance=0,dino,obs,parts,clouds,stars,gx=0,hx=0,nextGap=0,frame=0,flash=0,last=0,paused=false,night=0;
try{hi=+localStorage.getItem('dinohi')||0}catch(e){}
stars=Array.from({length:60},()=>({x:Math.random()*W,y:Math.random()*150,r:Math.random()*1.5+.4}));
clouds=Array.from({length:5},(_,i)=>({x:i*190+Math.random()*80,y:25+Math.random()*80,s:.5+Math.random()*.8}));
function reset(){lastJ=0;jumpBufferUntil=0;cannonShots=[];cannonCd=0;cannonFlash=0;paused=false;score=0;distance=0;speed=DF().s0;obs=[];noUnlock=false;parts=[];nextGap=400;fx=[];shake=0;form=0;flash=0;lastSe=0;flyT=0;flyCd=0;flyGrace=0;fireT=0;fireCd=0;items=[];coins=0;itemGap=300;pu={shield:0,magnet:0,fire:0};boss=null;nextBoss=600;bossT=0;puT=0;cdm={shield:0,magnet:0,slow:0,emp:0};slowT=0;unlockT=0;armor=3;dmgT=0;evoAnim=0;wave=null;nextWave=350;dino={x:60,y:GY,vy:0,duck:false,air:false,sq:0};st='run'}
function takeOff(){jumpBufferUntil=0;dino.vy=-13.2;dino.air=true;dino.sq=-.3;jumpFx();snd('jump')}
function jump(){initAudio();if(paused){paused=false;return}if(st!=='run'){reset();return}
 const now=performance.now();
 // A locked or cooling jetpack must never swallow a jump input.
 if(dino.air&&uk.jet&&lastJ>0&&now-lastJ<320&&(flyT>0||flyCd<=0)){lastJ=0;jumpBufferUntil=0;toggleFly();return}
 lastJ=now;if(!dino.air)takeOff();else if(dino.vy>0&&!flyT)jumpBufferUntil=now+140;
}
addEventListener('keydown',e=>{if(e.target instanceof HTMLButtonElement && (e.code==='Space'||e.code==='Enter'))return;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
if((e.code==='Space'||e.code==='ArrowUp')&&!e.repeat)jump();if(e.code==='ArrowDown'&&dino)dino.duck=true;if(e.code==='KeyP'&&st==='run')paused=!paused;if(e.code==='KeyC')cycleSkin();if(e.code==='KeyM')toggleMute();if(e.code==='KeyA')toggleAuto();if(e.code==='KeyF')breathe();if(e.code==='KeyK'&&!e.repeat)cannonSkill();if(e.code==='KeyS')shieldSkill();if(e.code==='KeyG')magnetSkill();if(e.code==='KeyT')slowSkill();if(e.code==='KeyB')empSkill();if(e.code==='KeyJ'&&st==='run')toggleFly();if(e.code==='KeyD')cycleDiff();if(e.code==='KeyR'&&(paused||st!=='run')){const was=rstC;resetSkills();tell(was?'Kemampuan direset. Mulai permainan baru untuk membukanya kembali.':'Tekan R lagi dalam 3 detik untuk mengonfirmasi reset.')}});
addEventListener('keyup',e=>{if(e.code==='ArrowDown'&&dino)dino.duck=false});
cv.addEventListener('pointerdown',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W,py=(e.clientY-r.top)/r.height*H;if(st==='run'&&py>H-56&&px>=565){const i=((px-565)/46)|0;if(i>=0&&i<7){initAudio();[toggleFly,breathe,shieldSkill,magnetSkill,slowSkill,empSkill,cannonSkill][i]();return}}jump()});
function spawn(){
 const s=score,r=Math.random(),x=W+40;let o;
 const types=['cs','cl'];if(s>80)types.push('cg');if(s>50)types.push('rock');if(s>120)types.push('log');if(s>200)types.push('zr','zr');if(s>40){const sn=['flower','fire','pumpkin','ice'][((s/450)|0)%4];types.push(sn,sn)}
 if(s>150&&r<.28){const k=['low','mid','high'][(Math.random()*3)|0];
  const y={low:GY-34,mid:GY-58,high:GY-100}[k];o={t:'bird',x,y,w:38,h:22,hit:k!=='high'}}
 else{const t=types[(Math.random()*types.length)|0];
  const d={cs:[18,38],cl:[28,56],cg:[64,40],rock:[36,24],log:[56,20],flower:[42,26],fire:[28,38],pumpkin:[38,30],ice:[46,44],zr:[44,12]}[t];o={t,x,y:GY-d[1],w:d[0],h:d[1],hit:true}}
 obs.push(o);nextGap=((speed*22+Math.random()*speed*22)+140)*DF().gap}
function weather(f){if(rainI>.05&&parts.length<220){for(let i=0;i<Math.round(3*rainI*f);i++)parts.push({k:'rain',x:Math.random()*W*1.3,y:-5,vx:-4,vy:14,r:1})}
 const s=SEA[((score/450)|0)%4];
 if(parts.length<130&&Math.random()<.5*f){
  if(s==='spring'){parts.push(Math.random()<.5?{k:'rain',x:Math.random()*W*1.2,y:-5,vx:-3,vy:11,r:1}:{k:'petal',x:Math.random()*W*1.2,y:-5,vx:-1.5,vy:1.2,r:3})}
  if(s==='autumn')parts.push({k:'leaf',x:Math.random()*W*1.2,y:-5,vx:-2,vy:1.5,r:4,a:Math.random()*6});
  if(s==='winter')parts.push({k:'snow',x:Math.random()*W*1.2,y:-5,vx:-1,vy:1.6+Math.random(),r:1.5+Math.random()*1.5});
  if(s==='summer'&&Math.random()<.15)parts.push({k:'glow',x:W+5,y:GY-Math.random()*60,vx:-1,vy:-.4,r:2})}
 for(const p of parts){p.x+=(p.vx-speed*.25)*f;p.y+=p.vy*f;if(p.k==='leaf'||p.k==='petal'||p.k==='snow')p.x+=Math.sin(p.y/20)*.6;if(p.a!==undefined)p.a+=.1}
 for(const p of parts)if(p.k==='rain'&&p.y>GY+6&&!p.sp){p.sp=1;if(Math.random()<.25)add({k:'ring',x:p.x,y:GY+6+Math.random()*40,l:0,m:14,R:7,col:'200,220,255',flat:1})}
 parts=parts.filter(p=>p.y<H&&p.x>-20&&p.k!=='glow'||p.k==='glow'&&p.y>GY-90&&p.x>-20)}
function update(f){
 frame+=f;score+=speed*.03*f*DF().sc;speed=Math.min(DF().s0+score*DF().sg,DF().sm);
 const tp=SEA[((score/450)|0)%4];
 for(const k of['t','b','g','h','c','l'])cur[k]=mix(cur[k],P[tp][k],.02*f);
 const raw=.5-.5*Math.cos(2*Math.PI*(score%900)/900);night=cl((raw-.35)/.3,0,1);
 if(flyGrace>0)flyGrace-=f;if(flyT>0){flyT-=f;const ty=GY-(dino.duck?60:120)+Math.sin(frame*.08)*8;dino.y+=(ty-dino.y)*.09*f;dino.vy=(ty-dino.y)*.1;dino.air=true;if(flyT<=0)endFly()}else{if(flyCd>0)flyCd-=f;dino.vy+=(dino.duck&&dino.air?1.8:.72)*f;dino.y+=dino.vy*f}
 if(dino.y>=GY){if(dino.air)landFx(dino.vy);dino.y=GY;dino.vy=0;dino.air=false;if(jumpBufferUntil>=performance.now()&&jumpBufferUntil>0)takeOff();else jumpBufferUntil=0}
 distance+=speed*f;gx=(gx+speed*f)%40;hx+=speed*.25*f;
 clouds.forEach(c=>{c.x-=(speed*.12*c.s)*f;if(c.x<-80){c.x=W+60;c.y=20+Math.random()*90}});
 nextGap-=speed*f;if(nextGap<=0)spawn();
 obs.forEach(o=>{o.x-=(speed+(o.ex||0))*f;if(o.ty!==undefined)o.y+=(o.ty-o.y)*.05*f;if(o.t==='zr')zrStep(o,f)});obs=obs.filter(o=>o.x>-80);
 const d=dino.duck&&!dino.air?{x:dino.x+6,y:dino.y-22,w:42,h:22}:{x:dino.x+12,y:dino.y-44,w:28,h:44};
 for(const o of obs){if(!o.hit||flyT>0||flyGrace>0)continue;const m=o.t==='bird'?4:3;
  if(d.x<o.x+o.w-m&&d.x+d.w>o.x+m&&d.y<o.y+o.h-m&&d.y+d.h>o.y+m){if(pu.shield>0){pu.shield=0;flyGrace=50;const sx=o.x+o.w/2,sy=o.y+o.h/2;o.x=-999;burst(sx,sy,24,'120,200,255');ring(dino.x+16,dino.y-30,'120,200,255',30,80);snd('boom');shake=Math.max(shake,6);continue}if(armor>1){armor--;hurtFx(o);continue}st='over';die();if(score>hi){hi=score;try{localStorage.setItem('dinohi',hi|0)}catch(e){}}break}}
 if(((score/100)|0)>flash){flash=(score/100)|0;flashT=30;snd('mile')}
 weather(f);fxStep(f);runFx(f);fireStep(f);itemStep(f);bossStep(f);cannonStep(f);skillStep(f);envStep(f);waveStep(f)}
let flashT=0;

// Langit, tanah, dan rintangan dasar
function sky(){
 const t=mix(cur.t,NT,night),b=mix(cur.b,NB,night),gr=g.createLinearGradient(0,0,0,GY);
 for(let i=0;i<7;i++){g.fillStyle=rgb(mix(t,b,i/6));g.fillRect(0,i*GY/7,W,GY/7+1)}g.fillStyle=rgb(b);g.fillRect(0,GY,W,H-GY);
 if(night>.2){g.fillStyle=`rgba(255,255,255,${(night-.2)*.9})`;stars.forEach(s=>{g.globalAlpha=.5+.5*Math.sin(frame*.05+s.x);g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill()});g.globalAlpha=1}
 const p=(score%900)/900;
 if(night<.95){const fr=(p+.15)/.6;if(fr>=0&&fr<=1){const x=W*fr,y=200-150*Math.sin(Math.PI*fr);
  const rg=g.createRadialGradient(x,y,5,x,y,60);rg.addColorStop(0,`rgba(255,240,170,${.6*(1-night)})`);rg.addColorStop(1,'rgba(255,240,170,0)');
  g.fillStyle=rg;g.fillRect(x-60,y-60,120,120);g.fillStyle=`rgba(255,226,120,${1-night})`;g.beginPath();g.arc(x,y,20,0,7);g.fill()}}
 if(night>.05){const fr=(p-.4)/.6;if(fr>=0&&fr<=1){const x=W*fr,y=200-150*Math.sin(Math.PI*fr);
  g.globalAlpha=night;g.fillStyle='#f4f1dc';g.beginPath();g.arc(x,y,17,0,7);g.fill();
  g.fillStyle=rgb(mix(cur.t,NT,1));g.beginPath();g.arc(x+8,y-4,15,0,7);g.fill();g.globalAlpha=1}}
 clouds.forEach(c=>{g.fillStyle=`rgba(255,255,255,${.75-night*.55})`;const r=18*c.s;
  [[0,0,1],[r,-r*.3,1.2],[r*2,0,1],[r*.9,r*.3,1.1]].forEach(a=>{g.beginPath();g.arc(c.x+a[0],c.y+a[1],r*a[2],0,7);g.fill()})});
 junk();return;const hc=mix(cur.h,[10,15,30],night*.7);g.fillStyle=rgb(hc);g.beginPath();g.moveTo(0,GY);
 for(let x=0;x<=W;x+=20)g.lineTo(x,GY-40-30*Math.sin((x+hx)*.008)-14*Math.sin((x+hx)*.021));g.lineTo(W,GY);g.fill();
 g.fillStyle=rgb(mix(cur.h,[10,15,30],night*.6));g.globalAlpha=.8;g.beginPath();g.moveTo(0,GY);
 for(let x=0;x<=W;x+=20)g.lineTo(x,GY-14-12*Math.sin((x+hx*1.8)*.014+2));g.lineTo(W,GY);g.fill();g.globalAlpha=1}
function ground(){ground0();fore2()}
function junk(){OL=2;
 const dk=[10,15,30],L=(a,nf)=>rgb(mix(a,dk,night*nf)),hz=mix(cur.b,NB,night),mt=L([58,62,72],.8);
 const bld=(x,w,h,col,wn,sd)=>{if(x>W+90||x+w<-90)return;g.fillStyle=col;g.beginPath();g.moveTo(x,GY);g.lineTo(x,GY-h);const j=sd%3;
  if(j===0){g.lineTo(x+w*.4,GY-h);g.lineTo(x+w*.55,GY-h+14);g.lineTo(x+w*.7,GY-h+4);g.lineTo(x+w,GY-h+18)}else if(j===1){g.lineTo(x+w*.3,GY-h+10);g.lineTo(x+w*.5,GY-h-6);g.lineTo(x+w,GY-h+8)}else g.lineTo(x+w,GY-h);
  g.lineTo(x+w,GY);g.fill();g.fillStyle='rgba(0,0,0,.14)';g.fillRect(x+w*.62,GY-h+22,w*.38,h-22);g.fillStyle='rgba(0,0,0,.1)';for(let by=GY-h+24,r=0;by<GY;by+=8,r++){g.fillRect(x,by,w,2);for(let bx=x+(r%2)*6;bx<x+w;bx+=12)g.fillRect(bx,by,2,8)}
  if(wn){for(let r=0;r<(h-20)/13;r++)for(let c=0;c<(w-8)/11;c++){const id=r*7+c*13+sd*5,lit=id%9===0&&night>.25;g.fillStyle=lit?`rgba(255,${200+id%40},110,${night*(.55+.45*Math.sin(frame*.05+id))})`:'rgba(0,0,0,.2)';g.fillRect(x+5+c*11,GY-h+22+r*13,6,7)}
   if(sd%2===0){g.fillStyle='rgba(0,0,0,.4)';g.fillRect(x+w*.3,GY-h+30,w*.35,26)}}
  if(sd%4===1){g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.moveTo(x+w*.6,GY-h);g.lineTo(x+w*.62,GY-h-16);g.stroke()}};
 const lay=(k,TW,list,col,wn)=>{const ox=(hx*k)%TW;list.forEach(b=>{bld(b[0]-ox,b[1],b[2],col,wn,b[3]);bld(b[0]-ox+TW,b[1],b[2],col,wn,b[3])})};
 for(let i=0;i<2;i++){const x=W+60-((frame*(.9+i*.5)+i*400)%(W+160)),y=55+i*35+Math.sin(frame*.03+i)*6;
  if(night>.3){const gr=g.createLinearGradient(0,y,0,GY);gr.addColorStop(0,`rgba(255,240,180,${.22*night})`);gr.addColorStop(1,'rgba(255,240,180,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x-2,y+3);g.lineTo(x+2,y+3);g.lineTo(x+34,GY);g.lineTo(x-30,GY);g.fill()}
  g.fillStyle=L([40,44,54],.8);g.beginPath();g.ellipse(x,y,9,3.5,0,0,7);g.fill();g.fillRect(x-12,y-4,24,1.6);g.fillStyle='rgba(150,150,160,.35)';g.fillRect(x-14,y-5,28,1.4);g.fillStyle=((frame/15+i*7)|0)%2?'#ff3030':'#401010';g.beginPath();g.arc(x,y+2,1.6,0,7);g.fill()}
 lay(.04,1408,Array.from({length:16},(_,i)=>[i*88,46+(i*17)%30,110+(i*47)%100,i]),L(mix(cur.h,[95,105,125],.6),.7),true);
 {const ox=(hx*.05)%1400,cr=x=>{if(x<-160||x>W+160)return;g.strokeStyle=mt;g.lineWidth=2;g.beginPath();g.moveTo(x,GY);g.lineTo(x,GY-210);g.moveTo(x+8,GY);g.lineTo(x+8,GY-210);for(let i=0;i<14;i++){g.moveTo(x,GY-i*15);g.lineTo(x+8,GY-i*15-15)}g.moveTo(x-80,GY-210);g.lineTo(x+140,GY-210);g.moveTo(x-80,GY-210);g.lineTo(x+4,GY-232);g.lineTo(x+140,GY-210);g.moveTo(x+110,GY-210);g.lineTo(x+110+Math.sin(frame*.03)*8,GY-150);g.stroke();g.fillStyle=mt;g.fillRect(x-86,GY-216,18,12);g.fillStyle=((frame/25)|0)%2?'#ff3030':'#401010';g.beginPath();g.arc(x+4,GY-233,2.2,0,7);g.fill()};cr(300-ox);cr(300-ox+1400)}
 {const ox=(hx*.07)%1800,col=x=>{if(x<-170||x>W+170)return;g.save();g.translate(x,GY);g.rotate(-.08);g.fillStyle=L([72,78,90],.8);g.beginPath();g.moveTo(-70,0);g.lineTo(-76,-70);g.quadraticCurveTo(-70,-122,0,-126);g.quadraticCurveTo(70,-122,76,-70);g.lineTo(70,0);g.fill();
   g.fillStyle=L([30,33,42],.8);g.fillRect(-52,-92,40,22);g.fillRect(12,-92,40,22);const fl=.5+.5*Math.sin(frame*.07+x);g.fillStyle=`rgba(255,60,40,${(.3+.6*night)*(.4+.6*fl)})`;g.fillRect(18,-88,28,14);
   g.fillStyle=L([112,118,130],.8);for(let i=0;i<8;i++)g.fillRect(-56+i*14,-50,9,16);g.strokeStyle=L([25,28,36],.8);g.lineWidth=2;g.beginPath();g.moveTo(-30,-124);g.lineTo(-22,-100);g.lineTo(-34,-86);g.moveTo(48,-110);g.lineTo(40,-94);g.moveTo(60,-126);g.lineTo(70,-150);g.stroke();g.restore()};col(1000-ox);col(1000-ox+1800)}
 lay(.12,1400,Array.from({length:7},(_,i)=>[40+i*200,80+(i*23)%40,100+(i*37)%80,i+1]),L(mix(cur.h,[60,66,80],.7),.8),true);
 const fire=(x,y)=>{if(x<-50||x>W+50)return;const fl=Math.sin(frame*.3+x)*2,gl=g.createRadialGradient(x,y-10,2,x,y-10,34);gl.addColorStop(0,'rgba(255,150,40,.5)');gl.addColorStop(1,'rgba(255,100,20,0)');g.fillStyle=gl;g.fillRect(x-34,y-44,68,68);
  for(let i=0;i<6;i++){g.fillStyle=`rgba(50,46,48,${.3*(1-i/6)})`;g.beginPath();g.arc(x+Math.sin(frame*.02+i)*6+i*4,y-30-i*14,6+i*3,0,7);g.fill()}
  g.fillStyle='#ff7a20';g.beginPath();g.moveTo(x-6,y);g.quadraticCurveTo(x-8,y-12,x+fl,y-26);g.quadraticCurveTo(x+8,y-12,x+6,y);g.fill();g.fillStyle='#ffd060';g.beginPath();g.moveTo(x-3,y);g.quadraticCurveTo(x-4,y-8,x+fl*.6,y-15);g.quadraticCurveTo(x+4,y-8,x+3,y);g.fill()};
 {const ox=(hx*.1)%1000;[[220,GY-6],[700,GY-4]].forEach(a=>{fire(a[0]-ox,a[1]);fire(a[0]-ox+1000,a[1])})}
 const ms=g.createLinearGradient(0,GY-90,0,GY);ms.addColorStop(0,`rgba(${cs(mix(hz,[170,140,110],.35))},0)`);ms.addColorStop(1,`rgba(${cs(mix(hz,[170,140,110],.35))},.5)`);g.fillStyle=ms;g.fillRect(0,GY-90,W,90);
 {const ox=(hx*.25)%1000,pile=(x,w,h,sd)=>{if(x<-w||x>W+w)return;g.fillStyle=L([58,52,50],.8);g.beginPath();g.moveTo(x-w/2,GY);for(let i=0;i<=10;i++){const u=i/5-1;g.lineTo(x+u*w/2,GY-h*(1-u*u)*(.85+.15*Math.sin(i*2.3+sd)))}g.lineTo(x+w/2,GY);g.fill();
   for(let i=0;i<16;i++){const u=(((i*37+sd*11)%100)/50)-1,hh=h*(1-u*u),px=x+u*w/2,py=GY-hh*(.15+((i*13)%7)/9),t=i%5,a=(i*1.7+sd)%3-1.5;g.save();g.translate(px,py);g.rotate(a*.5);
    if(t===0){g.fillStyle=L([120,84,60],.8);g.fillRect(-9,-3,18,6)}else if(t===1){g.fillStyle=L([40,42,50],.8);g.beginPath();g.arc(0,0,7,0,7);g.fill();g.fillStyle=L([120,125,135],.8);g.beginPath();g.arc(0,0,2.5,0,7);g.fill()}
    else if(t===2){g.strokeStyle=L([100,106,118],.8);g.lineWidth=3;g.beginPath();g.moveTo(-10,0);g.lineTo(10,2);g.stroke()}
    else if(t===3){g.fillStyle=L([92,98,110],.8);g.fillRect(-7,-6,14,11);g.fillStyle=((frame/20+i)|0)%3?`rgba(255,50,40,${.3+.6*night})`:'#301010';g.fillRect(-4,-3,3,2);g.fillRect(1,-3,3,2)}
    else{g.strokeStyle=L([130,90,60],.8);g.lineWidth=2.5;g.beginPath();g.moveTo(-8,-2);g.lineTo(0,3);g.lineTo(8,-4);g.stroke()}g.restore()}};
  [[120,170,80,1],[470,210,100,2],[800,170,64,3]].forEach(a=>{pile(a[0]-ox,a[1],a[2],a[3]);pile(a[0]-ox+1000,a[1],a[2],a[3])});
  for(let q=0;q<2;q++){const sx=470-ox+q*1000;if(sx>-60&&sx<W+60)for(let i=0;i<8;i++){const t=i/8;g.fillStyle=`rgba(${night>.4?'55,48,50':'100,92,90'},${.32*(1-t)})`;g.beginPath();g.arc(sx+Math.sin(frame*.015+i*.6)*10+i*5,GY-104-i*17,8+i*4,0,7);g.fill()}}}
 {const ox=(hx*.3)%800,pole=x=>{if(x<-60||x>W+460)return;g.strokeStyle=mt;g.lineWidth=3;g.beginPath();g.moveTo(x,GY);g.lineTo(x,GY-112);g.moveTo(x-18,GY-102);g.lineTo(x+18,GY-102);g.moveTo(x-12,GY-90);g.lineTo(x+12,GY-90);g.stroke();g.lineWidth=1.2;g.beginPath();g.moveTo(x+18,GY-102);g.quadraticCurveTo(x+200,GY-70,x+382,GY-102);g.moveTo(x+12,GY-90);g.quadraticCurveTo(x+200,GY-62,x+388,GY-90);g.stroke();if(((frame+x)%260|0)<4){g.fillStyle='rgba(180,230,255,.9)';g.beginPath();g.arc(x+200,GY-66,3,0,7);g.fill()}};
  pole(130-ox);pole(530-ox);pole(930-ox)}
 OL=0;if(shake<.3)heat()}
function fore2(){OL=2;
 const dk=[10,15,30],L=(a,nf)=>rgb(mix(a,dk,night*nf)),TW=420,sc=distance,ox=sc%TW;
 const ac=mix([74,76,86],cur.g,.28);g.fillStyle=`rgba(${cs(mix(ac,dk,night*.6))},.85)`;g.fillRect(0,GY,W,H-GY);
 const gg=g.createLinearGradient(0,GY,0,H);gg.addColorStop(0,'rgba(0,0,0,0)');gg.addColorStop(1,'rgba(0,0,0,.32)');g.fillStyle=gg;g.fillRect(0,GY,W,H-GY);
 g.fillStyle=L([220,190,60],.6);for(let x=-(sc%90);x<W;x+=90)g.fillRect(x,GY+36,44,3);
 for(let k=0;k<=3;k++){const bx=k*TW-ox;
  g.strokeStyle=L([30,32,40],.5);g.lineWidth=1.2;g.beginPath();g.moveTo(bx+60,GY+6);g.lineTo(bx+72,GY+16);g.lineTo(bx+66,GY+26);g.lineTo(bx+84,GY+30);g.moveTo(bx+280,GY+22);g.lineTo(bx+296,GY+28);g.lineTo(bx+290,GY+44);g.stroke();
  g.fillStyle=L([112,92,78],.7);g.beginPath();for(let i=0;i<20;i++){const a=i*Math.PI/10,r=i%2?8:11;g.lineTo(bx+130+Math.cos(a)*r,GY+10+Math.sin(a)*r)}g.closePath();g.fill();g.fillStyle=L([40,40,48],.7);g.beginPath();g.arc(bx+130,GY+10,3.5,0,7);g.fill();
  g.fillStyle=L([150,156,168],.7);g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(bx+215+Math.cos(a)*4.5,GY+14+Math.sin(a)*4.5)}g.closePath();g.fill();
  g.strokeStyle=L([18,20,26],.5);g.lineWidth=2.2;g.beginPath();g.moveTo(bx+250,GY+10);g.quadraticCurveTo(bx+272,GY-6,bx+300,GY+16);g.stroke();if(((frame+k*30)%120|0)<3){g.fillStyle='rgba(255,240,150,.95)';g.beginPath();g.arc(bx+300,GY+16,2.4,0,7);g.fill()}
  const og=g.createLinearGradient(bx+316,0,bx+364,0);og.addColorStop(0,'rgba(120,80,200,.3)');og.addColorStop(.5,'rgba(60,200,160,.3)');og.addColorStop(1,'rgba(220,160,60,.3)');g.fillStyle='rgba(8,10,16,.6)';g.beginPath();g.ellipse(bx+340,GY+24,24,4,0,0,7);g.fill();g.fillStyle=og;g.fill();
  if(k%2){g.fillStyle=L([120,126,140],.7);g.fillRect(bx+26,GY+8,12,6);g.strokeStyle=L([120,126,140],.7);g.lineWidth=2;g.beginPath();g.moveTo(bx+38,GY+9);g.lineTo(bx+48,GY+6);g.moveTo(bx+38,GY+11);g.lineTo(bx+49,GY+11);g.moveTo(bx+38,GY+13);g.lineTo(bx+47,GY+16);g.stroke()}
  g.fillStyle=L([28,30,36],.7);g.beginPath();g.arc(bx+395,GY+17,10,Math.PI,0);g.fill();
  {const _o=OL;OL=0;g.fillStyle=L([44,48,58],.8);g.fillRect(bx+173,GY-70,4,72);g.fillRect(bx+163,GY-72,24,4);g.fillRect(bx+169,GY-6,12,8);g.fillStyle=night>.3?'#ffe08a':L([214,200,150],.8);g.fillRect(bx+161,GY-68,8,10);g.fillRect(bx+181,GY-68,8,10);
   if(night>.3){g.fillStyle=`rgba(255,224,138,${.16*night})`;g.beginPath();g.moveTo(bx+161,GY-58);g.lineTo(bx+141,GY);g.lineTo(bx+181,GY);g.fill();g.beginPath();g.moveTo(bx+189,GY-58);g.lineTo(bx+169,GY);g.lineTo(bx+209,GY);g.fill()}OL=_o}
  if(rainI>.05){for(let j=0;j<2;j++){const px=bx+90+j*210,py=GY+32+j*9,rw=34+j*12,rp=(frame*.25+j*9)%rw;g.fillStyle=`rgba(${cs(mix(cur.b,dk,night*.7))},${.55*rainI})`;g.beginPath();g.ellipse(px,py,rw,5,0,0,7);g.fill();
   [[255,200,110,night>.3],[255,70,50,1],[120,230,255,1]].forEach((c,i)=>{if(!c[3])return;g.fillStyle=`rgba(${c[0]},${c[1]},${c[2]},${.35*rainI})`;g.fillRect(px-rw*.55+i*rw*.5,py-3,3,6)});
   g.strokeStyle=`rgba(220,235,255,${.5*rainI})`;g.lineWidth=1;g.beginPath();g.ellipse(px,py,rp*.9+2,rp*.14+.5,0,0,7);g.stroke()}}}
 if(rainI>.1&&dino&&st!=='ready'){const cx=dino.x+16,ht=1-Math.min(1,(GY-dino.y)/130),sc2=cs(SK[skin].c),rg=g.createLinearGradient(0,GY+2,0,GY+34);rg.addColorStop(0,`rgba(${sc2},${.35*rainI*ht})`);rg.addColorStop(1,`rgba(${sc2},0)`);g.fillStyle=rg;g.fillRect(cx-12,GY+2,26,32);g.fillStyle=`rgba(255,255,255,${.12*rainI*ht})`;g.fillRect(cx-4,GY+2,9,24)}
}
function fore(){
 const dk=[10,15,30],L=(a,nf)=>rgb(mix(a,dk,night*nf)),hz=mix(cur.b,NB,night);
 for(let i=0;i<3;i++){const sp=.5+i*.25,x=W+60-((frame*sp+i*330)%(W+160)),y=50+i*28+Math.sin(frame*.02+i)*8,fl=Math.sin(frame*.15+i*2)*9;
  g.strokeStyle=L([60,50,60],.8);g.fillStyle=g.strokeStyle;g.lineWidth=2.6;g.lineCap='round';g.beginPath();g.moveTo(x-20,y+fl*.6+4);g.quadraticCurveTo(x-8,y-6+fl,x,y);g.quadraticCurveTo(x+8,y-6+fl,x+20,y+fl*.6+4);g.stroke();
  g.beginPath();g.ellipse(x,y+1,4,2.2,0,0,7);g.fill();g.beginPath();g.moveTo(x-3,y);g.lineTo(x-15,y+1);g.lineTo(x-3,y+2.5);g.fill();g.beginPath();g.moveTo(x+2,y);g.lineTo(x+12,y-3);g.lineTo(x+4,y+2);g.fill()}
 const mt=(k,base,amp,col,nf,sd)=>{const TW=1200,ox=(hx*k)%TW;g.fillStyle=L(col,nf);g.beginPath();g.moveTo(-20,GY);for(let x=-20;x<=W+20;x+=16){const a=(x+ox)/TW*6.283;g.lineTo(x,GY-base-amp*Math.abs(Math.sin(a*2+sd))-amp*.4*Math.sin(a*5+sd*2))}g.lineTo(W+20,GY);g.fill()};
 mt(.03,60,55,mix(cur.h,[150,165,190],.55),.6,0);
 const vol=cx=>{if(cx<-220||cx>W+220)return;
  const gr=g.createLinearGradient(0,GY-150,0,GY);gr.addColorStop(0,L([105,80,78],.8));gr.addColorStop(1,L(mix(cur.h,[120,110,110],.4),.7));
  g.fillStyle=gr;g.beginPath();g.moveTo(cx-190,GY);g.quadraticCurveTo(cx-70,GY-90,cx-36,GY-150);g.lineTo(cx+36,GY-150);g.quadraticCurveTo(cx+70,GY-90,cx+190,GY);g.fill();
  const gl=g.createRadialGradient(cx,GY-150,4,cx,GY-150,90);gl.addColorStop(0,`rgba(255,130,40,${.35+.5*night})`);gl.addColorStop(1,'rgba(255,100,30,0)');g.fillStyle=gl;g.fillRect(cx-100,GY-250,200,200);
  g.strokeStyle=`rgba(255,110,30,${.3+.6*night})`;g.lineWidth=2.5;g.beginPath();g.moveTo(cx-8,GY-148);g.quadraticCurveTo(cx-28,GY-110,cx-50,GY-72);g.moveTo(cx+10,GY-148);g.quadraticCurveTo(cx+26,GY-105,cx+58,GY-62);g.moveTo(cx,GY-148);g.quadraticCurveTo(cx+4,GY-120,cx-6,GY-90);g.stroke();
  g.fillStyle=`rgba(255,150,50,${.7+.3*Math.sin(frame*.2)})`;g.beginPath();g.ellipse(cx,GY-150,36,6,0,0,7);g.fill();
  for(let i=0;i<9;i++){const t=i/9;g.fillStyle=`rgba(${night>.4?'60,50,55':'110,100,100'},${.32*(1-t)})`;g.beginPath();g.arc(cx+Math.sin(frame*.012+i*.7)*14+i*7,GY-158-i*19,12+i*4.5,0,7);g.fill()}
  for(let i=0;i<7;i++){const t=((frame*.8+i*17)%90)/90;g.fillStyle=`rgba(255,${150+i*10},50,${1-t})`;g.beginPath();g.arc(cx+(i-3)*9*t+Math.sin(frame*.1+i)*4,GY-152-t*80,1.6,0,7);g.fill()}};
 {const o=700-(hx*.07)%1400;vol(o);vol(o+1400)}
 mt(.08,22,38,mix(cur.h,[90,100,110],.3),.7,2.1);
 const bra=(x,s)=>{if(x<-150||x>W+150)return;const y=GY-3,sw=Math.sin(frame*.02+x*.01)*4*s,st=Math.sin(frame*.06+x)*3*s;g.fillStyle=L(mix(cur.h,[70,80,90],.6),.75);
  g.beginPath();g.ellipse(x,y-40*s,40*s,20*s,0,0,7);g.fill();
  g.beginPath();g.moveTo(x-30*s,y-52*s);g.quadraticCurveTo(x-70*s,y-44*s,x-100*s,y-20*s);g.quadraticCurveTo(x-66*s,y-34*s,x-30*s,y-26*s);g.fill();
  g.beginPath();g.moveTo(x+28*s,y-52*s);g.quadraticCurveTo(x+52*s,y-80*s,x+58*s+sw,y-112*s);g.lineTo(x+68*s+sw,y-110*s);g.quadraticCurveTo(x+64*s,y-76*s,x+36*s,y-34*s);g.fill();
  g.beginPath();g.ellipse(x+65*s+sw,y-111*s,8*s,4.5*s,.2,0,7);g.fill();
  for(let j=0;j<4;j++)g.fillRect(x-30*s+j*18*s,y-34*s,8*s,34*s+(j%2?st:-st)*.5)};
 {const ox=(hx*.12)%1800;[[420,.9],[1250,.7]].forEach(a=>{bra(a[0]-ox,a[1]);bra(a[0]-ox+1800,a[1])})}
 const ms=g.createLinearGradient(0,GY-80,0,GY);ms.addColorStop(0,`rgba(${cs(hz)},0)`);ms.addColorStop(1,`rgba(${cs(hz)},.5)`);g.fillStyle=ms;g.fillRect(0,GY-80,W,80);
 const tree=(x,h,s)=>{if(x<-140||x>W+140)return;const by=GY+3,ty=by-h,lf=cur.l;
  const bk=g.createLinearGradient(x-12*s,0,x+12*s,0);bk.addColorStop(0,L([70,48,32],.7));bk.addColorStop(.5,L([112,80,55],.7));bk.addColorStop(1,L([62,42,28],.7));
  g.fillStyle=bk;g.beginPath();g.moveTo(x-13*s,by);g.quadraticCurveTo(x-5*s,by-h*.3,x-5*s,ty+10*s);g.lineTo(x+5*s,ty+10*s);g.quadraticCurveTo(x+6*s,by-h*.3,x+14*s,by);g.closePath();g.fill();
  g.strokeStyle=L([45,30,20],.7);g.lineWidth=1.2;g.beginPath();for(let i=-1;i<=1;i++){g.moveTo(x+i*3*s,by-4*s);g.lineTo(x+i*2*s,ty+16*s)}g.stroke();
  g.strokeStyle=L([85,60,40],.7);g.lineWidth=4*s;g.lineCap='round';g.beginPath();g.moveTo(x,ty+30*s);g.lineTo(x-22*s,ty+4*s);g.moveTo(x,ty+24*s);g.lineTo(x+24*s,ty+2*s);g.moveTo(x,ty+12*s);g.lineTo(x,ty-14*s);g.stroke();
  [[0,-18,27],[-27,-2,21],[27,0,22],[-13,-36,19],[14,-34,20],[0,8,19],[-34,16,15],[34,16,16]].forEach((c,i)=>{const sw2=Math.sin(frame*.02+x*.05+i)*1.6,cx=x+c[0]*s+sw2,cy=ty+c[1]*s,r=c[2]*s;
   g.fillStyle=L(mix(lf,[0,25,10],.45),.6);g.beginPath();g.ellipse(cx+2*s,cy+4*s,r,r*.9,0,0,7);g.fill();
   g.fillStyle=L(mix(lf,[0,25,10],.18),.6);g.beginPath();g.ellipse(cx,cy,r*.92,r*.84,0,0,7);g.fill();
   for(let j=0;j<12;j++){const a=j*.52+i,dd=r*(.55+.35*((j*7+i)%5)/5),lx=cx+Math.cos(a)*dd,ly=cy+Math.sin(a)*dd*.9;g.fillStyle=L(mix(lf,j%2?[255,255,210]:[0,25,10],j%2?.28:.3),.6);g.beginPath();g.ellipse(lx,ly,5.5*s,2.8*s,a+1,0,7);g.fill()}
   g.fillStyle=L(mix(lf,[255,255,200],.4),.55);g.globalAlpha=.55;g.beginPath();g.ellipse(cx-r*.28,cy-r*.35,r*.5,r*.32,-.4,0,7);g.fill();g.globalAlpha=1})};
 const treeOld=(x,h,s)=>{if(x<-120||x>W+120)return;const by=GY+2,tx=x+5*s,ty=by-h;
  g.strokeStyle=L([95,70,50],.7);g.lineWidth=7*s;g.lineCap='round';g.beginPath();g.moveTo(x,by);g.quadraticCurveTo(x+12*s,by-h*.5,tx,ty);g.stroke();
  g.strokeStyle=L(mix(cur.c,[40,70,30],.2),.7);g.lineWidth=4.5*s;
  for(let i=0;i<9;i++){const a=-3.3+i*.5+Math.sin(frame*.03+x+i)*.04,len=(46+(i%3)*10)*s;g.beginPath();g.moveTo(tx,ty);g.quadraticCurveTo(tx+Math.cos(a)*len*.6,ty+Math.sin(a)*len*.8-10*s,tx+Math.cos(a)*len,ty+Math.sin(a)*len*.5+len*.35);g.stroke()}};
 {const ox=(hx*.3)%1000;[[130,110,1],[430,150,1.2],[760,95,.85]].forEach(a=>{tree(a[0]-ox,a[1],a[2]);tree(a[0]-ox+1000,a[1],a[2])})}}
function fore(){
 const dk=[10,15,30],L=(a,nf)=>rgb(mix(a,dk,night*nf)),TW=360,ox=distance%TW;
 const gg=g.createLinearGradient(0,GY,0,H);gg.addColorStop(0,'rgba(0,0,0,0)');gg.addColorStop(1,'rgba(0,0,0,.3)');g.fillStyle=gg;g.fillRect(0,GY,W,H-GY);
 const fern=(x,y,s)=>{g.strokeStyle=L(cur.c,.6);g.lineWidth=2.2*s;g.lineCap='round';for(let i=0;i<6;i++){const a=-1.57+(i-2.5)*.38+Math.sin(frame*.04+x)*.04,len=(18+(i%2)*6)*s;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*len*.5,y+Math.sin(a)*len*.9-4*s,x+Math.cos(a)*len,y+Math.sin(a)*len);g.stroke()}};
 for(let k=0;k<=3;k++){const bx=k*TW-ox;
  [[40,1],[150,.8],[250,1.1]].forEach(a=>{});
  g.fillStyle=L([115,108,100],.7);g.beginPath();g.ellipse(bx+90,GY+12,7,3.5,0,0,7);g.ellipse(bx+205,GY+24,10,4,0,0,7);g.ellipse(bx+330,GY+16,5,2.5,0,0,7);g.fill();
  if(k%2===0){g.strokeStyle=L([225,215,190],.6);g.lineWidth=2.5;g.beginPath();g.moveTo(bx+280,GY+16);g.lineTo(bx+335,GY+16);for(let i=0;i<4;i++){g.moveTo(bx+288+i*13+9,GY+16);g.arc(bx+288+i*13,GY+16,9,0,Math.PI,true)}g.stroke()}}}
function ground0(){
 const gc=mix(cur.g,[12,16,28],night*.65);g.fillStyle=rgb(gc);g.fillRect(0,GY,W,H-GY);
 g.fillStyle=rgb(mix(gc,[0,0,0],.25));g.fillRect(0,GY,W,3);
 g.fillStyle=rgb(mix(gc,[0,0,0],.15));
 for(let x=-gx;x<W;x+=40){g.fillRect(x,GY+14,14,2);g.fillRect(x+22,GY+30,8,2);g.fillRect(x+10,GY+46,10,2)}}
function tint(c){return rgb(mix(c,[5,10,20],night*.55))}
function cactus(x,y,w,h){const c=tint(cur.c);g.fillStyle=c;
 const tw=Math.max(8,w*.4),tx=x+(w-tw)/2;g.beginPath();g.roundRect(tx,y,tw,h,4);g.fill();
 if(h>40){g.fillRect(x,y+h*.35,tw*.6,5);g.fillRect(x,y+h*.2,5,h*.2);g.fillRect(x+w-tw*.6,y+h*.5,tw*.6+1,5);g.fillRect(x+w-5,y+h*.32,5,h*.2)}
 else{g.fillRect(x+1,y+h*.4,tw*.6,4);g.fillRect(x+1,y+h*.2,4,h*.25)}
 if(SEA[((score/450)|0)%4]==='winter'){g.fillStyle='#fff';g.beginPath();g.roundRect(tx-1,y-3,tw+2,6,3);g.fill()}}
function drawObs(o){
 if(o.t==='cs')cactus(o.x,o.y,o.w,o.h);
 else if(o.t==='cl')cactus(o.x,o.y,o.w,o.h);
 else if(o.t==='cg'){cactus(o.x,o.y+4,20,36);cactus(o.x+22,o.y,22,40);cactus(o.x+46,o.y+8,18,32)}
 else if(o.t==='rock'){g.fillStyle=tint([120,120,125]);g.beginPath();g.moveTo(o.x,GY);g.lineTo(o.x+6,GY-16);g.lineTo(o.x+16,GY-24);g.lineTo(o.x+28,GY-14);g.lineTo(o.x+36,GY);g.fill();
  g.fillStyle=tint([160,160,165]);g.beginPath();g.moveTo(o.x+6,GY-16);g.lineTo(o.x+16,GY-24);g.lineTo(o.x+18,GY-10);g.fill()}
 else if(o.t==='zr'){const rs=o.rs||0;g.save();g.translate(o.x+32,GY);g.rotate(-(1-rs)*1.5);const rc=tint([112,76,52]),dc=tint([60,44,36]),mc=tint([100,106,118]),sw=Math.sin(frame*.15)*4*rs;
  g.fillStyle=dc;g.fillRect(-8,-14,6,14);g.fillRect(2,-14,6,14);g.fillStyle=rc;g.fillRect(-11,-42,22,28);g.fillStyle=mc;g.fillRect(-7,-38,14,8);g.fillStyle=dc;g.fillRect(-4,-26,8,2);g.fillRect(-4,-22,8,2);
  g.strokeStyle='#c33';g.lineWidth=1.2;g.beginPath();g.moveTo(4,-30);g.quadraticCurveTo(10,-24,6,-18);g.stroke();
  g.strokeStyle=rc;g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(-10,-38);g.lineTo(-22,-30+sw);g.lineTo(-30,-34+sw);g.stroke();g.lineWidth=2.5;g.beginPath();g.moveTo(-30,-34+sw);g.lineTo(-37,-39+sw);g.moveTo(-30,-34+sw);g.lineTo(-38,-33+sw);g.stroke();
  g.fillStyle=rc;g.fillRect(-8,-58,16,15);g.fillStyle=dc;g.fillRect(-8,-50,16,2);g.strokeStyle=dc;g.lineWidth=1.5;g.beginPath();g.moveTo(4,-58);g.lineTo(9,-66);g.lineTo(6,-70);g.stroke();
  const fl=((frame/(rs>.9?30:12)+o.x*.1)|0)%3?1:.25,ea=(.35+.65*rs)*fl,eg=g.createRadialGradient(-4,-52,1,-4,-52,14);eg.addColorStop(0,`rgba(255,50,40,${.4*ea})`);eg.addColorStop(1,'rgba(255,50,40,0)');g.fillStyle=eg;g.fillRect(-18,-66,28,28);g.fillStyle=o.fast?`rgba(255,200,40,${ea})`:`rgba(255,50,40,${ea})`;g.fillRect(-7,-54,7,3);g.restore()}
 else if(o.t==='fb'){const x=o.x+11,y=o.y+11,gl=g.createRadialGradient(x,y,2,x,y,24);gl.addColorStop(0,'rgba(255,240,150,.9)');gl.addColorStop(.4,'rgba(255,120,30,.6)');gl.addColorStop(1,'rgba(255,60,10,0)');g.fillStyle=gl;g.fillRect(x-24,y-24,48,48);g.fillStyle='rgba(255,120,30,.7)';g.beginPath();g.moveTo(x+4,y-8);g.quadraticCurveTo(x+30,y-6,x+46,y);g.quadraticCurveTo(x+30,y+6,x+4,y+8);g.fill();g.fillStyle='#ffe27a';g.beginPath();g.arc(x,y,8+Math.sin(frame*.5)*1.5,0,7);g.fill()}
 else if(o.t==='flower'){const x=o.x;g.fillStyle=tint([50,130,60]);g.beginPath();g.ellipse(x+21,GY-10,21,12,0,0,7);g.fill();g.fillStyle=tint([30,90,40]);for(let i=0;i<6;i++){const q=x+5+i*6.5;g.beginPath();g.moveTo(q-3,GY-12);g.lineTo(q,GY-26+(i%2)*5);g.lineTo(q+3,GY-12);g.fill()}
  [[10,14],[24,18],[34,12]].forEach(a=>{g.fillStyle=tint([255,120,170]);g.beginPath();g.arc(x+a[0],GY-a[1],4.5,0,7);g.fill();g.fillStyle=tint([255,220,90]);g.beginPath();g.arc(x+a[0],GY-a[1],1.6,0,7);g.fill()})}
 else if(o.t==='fire'){const x=o.x+14,fl=Math.sin(frame*.4+o.x)*3,gl=g.createRadialGradient(x,GY-18,2,x,GY-18,34);gl.addColorStop(0,'rgba(255,150,40,.3)');gl.addColorStop(1,'rgba(255,150,40,0)');g.fillStyle=gl;g.fillRect(x-36,GY-54,72,60);
  g.fillStyle=tint([90,55,30]);g.fillRect(o.x+1,GY-5,26,5);
  g.fillStyle=tint([240,100,20]);g.beginPath();g.moveTo(x,GY-4);g.bezierCurveTo(x-16,GY-12,x-8,GY-26,x+fl,GY-40);g.bezierCurveTo(x+8,GY-26,x+16,GY-12,x,GY-4);g.fill();
  g.fillStyle=tint([255,210,70]);g.beginPath();g.moveTo(x,GY-4);g.bezierCurveTo(x-8,GY-10,x-4,GY-20,x+fl*.6,GY-28);g.bezierCurveTo(x+4,GY-20,x+8,GY-10,x,GY-4);g.fill()}
 else if(o.t==='pumpkin'){const x=o.x+19;g.fillStyle=tint([230,120,25]);g.beginPath();g.ellipse(x,GY-14,19,14,0,0,7);g.fill();g.strokeStyle=tint([170,80,15]);g.lineWidth=2;g.beginPath();g.ellipse(x,GY-14,9,14,0,0,7);g.stroke();g.beginPath();g.ellipse(x,GY-14,15,14,0,-1.2,1.2);g.stroke();
  g.fillStyle=tint([60,100,40]);g.fillRect(x-2,GY-32,5,7);if(night>.35){g.fillStyle='#ffd34d';g.beginPath();g.moveTo(x-10,GY-18);g.lineTo(x-5,GY-22);g.lineTo(x-3,GY-16);g.moveTo(x+10,GY-18);g.lineTo(x+5,GY-22);g.lineTo(x+3,GY-16);g.fill();g.fillRect(x-7,GY-9,14,3)}}
 else if(o.t==='ice'){const x=o.x;g.fillStyle=tint([170,225,250]);[[0,8,26,18],[10,20,44,12],[26,38,30,8]].forEach(a=>{g.beginPath();g.moveTo(x+a[0],GY);g.lineTo(x+a[1],GY-a[2]);g.lineTo(x+a[0]+a[3]+8,GY);g.fill()});
  g.fillStyle=tint([240,252,255]);g.globalAlpha=.7;g.beginPath();g.moveTo(x+20,GY-44);g.lineTo(x+20,GY);g.lineTo(x+12,GY);g.fill();g.globalAlpha=1}
 else if(o.t==='log'){g.fillStyle=tint([110,70,40]);g.beginPath();g.roundRect(o.x,GY-20,o.w,20,8);g.fill();
  g.fillStyle=tint([180,130,80]);g.beginPath();g.ellipse(o.x+o.w-5,GY-10,5,9,0,0,7);g.fill();
  g.strokeStyle=tint([70,45,25]);g.lineWidth=2;g.beginPath();g.moveTo(o.x+8,GY-14);g.lineTo(o.x+34,GY-14);g.stroke()}
 else if(o.t==='bird'){const f=Math.sin(frame*.35)>0,x=o.x,y=o.y+10;
  g.fillStyle=tint([90,60,120]);g.beginPath();g.ellipse(x+19,y,14,7,0,0,7);g.fill();
  g.beginPath();g.moveTo(x+4,y);g.lineTo(x-6,y-3);g.lineTo(x+4,y+4);g.fill();
  g.fillStyle=tint([240,180,50]);g.beginPath();g.moveTo(x+32,y-2);g.lineTo(x+42,y+1);g.lineTo(x+32,y+3);g.fill();
  g.fillStyle=tint([70,45,100]);g.beginPath();g.moveTo(x+14,y-3);g.lineTo(x+24,y-3);g.lineTo(x+20,y+(f?-20:14));g.fill();
  g.fillStyle='#fff';g.fillRect(x+27,y-4,3,3)}}

// Efek, suara, koin, bos, skill, dan gelombang zombie
let fx=[],shake=0,form=0,skin=0,evoT=0,skinT=0,flashW=0,rt=0;
const SK=[{n:'Hijau Rimba',a:[70,170,95],d:[35,110,60],b:[215,235,170],c:[240,170,40]},{n:'Biru Samudra',a:[60,130,210],d:[30,70,140],b:[200,230,250],c:[255,120,80]},{n:'Merah Api',a:[210,70,55],d:[130,35,35],b:[255,215,160],c:[255,200,50]},{n:'Emas Legenda',a:[230,180,50],d:[150,105,20],b:[255,240,170],c:[120,220,255]},{n:'Ungu Mistik',a:[140,80,200],d:[80,40,130],b:[230,200,250],c:[100,255,200]},{n:'Es Kutub',a:[150,210,240],d:[70,130,190],b:[245,250,255],c:[120,200,255]},{n:'Hitam Bayangan',a:[55,55,70],d:[20,20,30],b:[110,100,140],c:[200,60,255]},{n:'Pink Permen',a:[245,130,180],d:[190,70,120],b:[255,225,240],c:[255,240,120]},{n:'Pelangi',rb:1,a:[240,120,200],d:[130,60,150],b:[255,230,250],c:[120,255,220]}];
const cs=a=>a.map(v=>v|0).join(),R=Math.random;
function add(o){if(fx.length<320)fx.push(o)}
function dust(x,y,n,vx,up){for(let i=0;i<n;i++)add({k:'dust',x:x+R()*10-5,y,vx:vx*(.4+R())+(R()-.5)*2,vy:-R()*up,r:2+R()*3,l:0,m:25+R()*18})}
function burst(x,y,n,col){for(let i=0;i<n;i++){const a=R()*6.28,s=1+R()*5;add({k:'spark',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,r:2+R()*2.5,l:0,m:30+R()*25,col})}}
function ring(x,y,col,m,Rr,flat){add({k:'ring',x,y,l:0,m,R:Rr,col,flat})}
function cycleSkin(){initAudio();snd('skin');skin=(skin+1)%SK.length;skinT=80;if(dino){const x=dino.x+16,y=dino.y-30;burst(x,y,26,cs(SK[skin].c));ring(x,y,cs(SK[skin].a),30,60)}}
function jumpFx(){dust(dino.x+10,GY,10,-speed*.35,2.2);ring(dino.x+16,GY+2,'255,255,255',24,40,1)}
function landFx(vy){const s=cl(vy/14,.3,1.2);snd('land',s);dust(dino.x+16,GY,Math.round(7*s)+3,-3*s,1.8);dust(dino.x+22,GY,Math.round(7*s)+3,3*s,1.8);ring(dino.x+16,GY+2,'255,255,255',26,50*s,1);shake=Math.max(shake,3.5*s);dino.sq=.3*s;for(let i=0;i<Math.round(8*s)+4;i++)add({k:'spark',x:dino.x+16+(R()-.5)*50,y:GY,vx:(R()-.5)*3,vy:-1-R()*3*s,r:2.5+R()*2,l:0,m:22+R()*14,col:'255,'+(110+R()*100|0)+',30'});ring(dino.x+16,GY+2,'255,140,40',24,60*s,1)}
function die(){saveScore();snd('die');const S=SK[skin],x=dino.x+16,y=dino.y-30;
 for(let i=0;i<28;i++){const a=R()*6.28,s=2+R()*7;add({k:'shard',x,y,vx:Math.cos(a)*s-2,vy:Math.sin(a)*s-4,r:2+R()*3,rs:R()*2-1,l:0,m:70+R()*30,col:R()<.3?cs(S.d):cs(S.a)})}
 burst(x,y,26,cs(S.c));for(let i=0;i<9;i++)add({k:'smoke',x:x+R()*24-12,y:y+R()*24-12,vx:(R()-.5)*2,vy:-R()*1.6,r:6+R()*8,l:0,m:55});
 ring(x,y,'255,255,255',30,90);ring(x,y,cs(S.c),46,130);shake=14;flashW=.55}
let AC=null,muted=false,mt=0,lastSe=0,seasonT=0,mi=0;
function hsl(h){const f=n=>{const k=(n+h/30)%12;return 255*(.5-.5*Math.max(-1,Math.min(k-3,9-k,1)))};return[f(0),f(8),f(4)]}
function skinNow(){const S=SK[skin];if(!S.rb)return S;const h=frame*3%360;return{n:S.n,a:hsl(h),d:hsl(h).map(v=>v*.55),b:hsl((h+60)%360).map(v=>v*.4+150),c:hsl((h+180)%360)}}
function initAudio(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(AC&&AC.state==='suspended')AC.resume()}
function tone(fq,d,type,v,sl,dl){if(!AC||muted)return;const t=AC.currentTime+(dl||0),o=AC.createOscillator(),gn=AC.createGain();o.type=type||'square';o.frequency.setValueAtTime(fq,t);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,sl),t+d);gn.gain.setValueAtTime(v||.1,t);gn.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+d+.02)}
function noise(d,v,fq){if(!AC||muted)return;const n=Math.floor(AC.sampleRate*d),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),gn=AC.createGain();s.buffer=b;fl.type='lowpass';fl.frequency.value=fq;gn.gain.value=v;s.connect(fl);fl.connect(gn);gn.connect(AC.destination);s.start()}
function snd(k,s){initAudio();if(!AC||muted)return;
 if(k==='jump')tone(300,.18,'square',.07,700);
 else if(k==='land'){noise(.12,.12*s,600);tone(120,.1,'sine',.14*s,60)}
 else if(k==='fire'){noise(.5,.18,2500);tone(180,.4,'sawtooth',.06,90)}
 else if(k==='boom'){noise(.25,.22,900);tone(160,.2,'square',.07,50)}
 else if(k==='step')noise(.03,.02,1800);
 else if(k==='die'){noise(.6,.3,1200);tone(400,.5,'sawtooth',.14,60);tone(200,.7,'square',.09,40,.1)}
 else if(k==='evo'){[440,554,659,880,1108].forEach((q,i)=>tone(q,.18,'triangle',.14,0,i*.08))}
 else if(k==='skin'){tone(700,.1,'sine',.12,1400);tone(1000,.15,'sine',.1,1800,.08)}
 else if(k==='mile'){tone(880,.08,'square',.06);tone(1320,.12,'square',.06,0,.09)}}
function music(){if(!AC||muted)return;const sc=night>.5?[196,233,262,311,349]:[262,294,330,392,440];tone(sc[mi%5]/2,.22,'triangle',.05);if(mi%2)tone(sc[(mi*3)%5]*2,.12,'square',.02);mi++}
let items=[],coins=0,itemGap=300,pu={shield:0,magnet:0,fire:0},boss=null,nextBoss=600,bossT=0,puT=0,puN='';
function spawnItem(){itemGap=500+R()*700;const x=W+30;
 if(R()<.18){const t=['shield','magnet','fire','repair'][(R()*4)|0];items.push({k:'pu',t,x,y:GY-60-R()*40,r:14});return}
 const n=4+((R()*3)|0),base=[GY-18,GY-75,GY-120][(R()*3)|0];
 for(let i=0;i<n;i++)items.push({k:'coin',x:x+i*30,y:base-(base<GY-30?Math.sin(i/(n-1)*Math.PI)*22:0),r:9,ph:i})}
function itemStep(f){
 itemGap-=speed*f;if(itemGap<=0)spawnItem();
 const dk=dino.duck&&!dino.air,bx=dino.x+12,bh=dk?22:46,by=dino.y-bh,bw=34,cx=dino.x+22,cy=dino.y-28;
 for(const it of items){it.x-=speed*f;if(it.vx){it.x+=it.vx*f;it.vx*=.96}if(it.fl&&it.y<GY-20)it.y+=2*f;
  if(it.k==='coin'&&pu.magnet>0){const dx=cx-it.x,dy=cy-it.y,dd=Math.hypot(dx,dy)||1;if(dd<230){it.x+=dx/dd*9*f;it.y+=dy/dd*9*f}}
  if(it.x>bx-it.r&&it.x<bx+bw+it.r&&it.y>by-it.r&&it.y<by+bh+it.r){it.got=1;
   if(it.k==='coin'){coins++;score+=2;burst(it.x,it.y,6,'255,215,60');sfx('coin')}
   else if(it.t==='repair'){armor=Math.min(3,armor+1);puN='🔧 Armor +1';puT=80;burst(it.x,it.y,18,'120,255,160');snd('skin')}else{pu[it.t]=it.t==='shield'?1:480;puN={shield:'🛡️ Perisai aktif!',magnet:'🧲 Magnet koin!',fire:'🔥 Api tanpa jeda!'}[it.t];puT=80;burst(it.x,it.y,18,'255,255,255');snd('skin')}}}
 items=items.filter(i=>!i.got&&i.x>-40);
 if(pu.magnet>0)pu.magnet-=f;if(pu.fire>0){pu.fire-=f;fireCd=0}}
function bossStep(f){
 if(!boss){if(score>=nextBoss&&!wave){boss={x:W+140,y:215,hp:DF().bh,max:DF().bh,t:0,sh:90,state:'in',an:0,hurt:0,sk:[2,6,1][(R()*3)|0],dt:0};bossT=110;snd('fire')}return}
 const b=boss;b.t+=f;if(b.an>0)b.an-=f;if(b.hurt>0)b.hurt-=f;
 if(b.state==='in'){b.x+=(430-b.x)*.04*f;b.y=215+Math.sin(b.t*.05)*20;if(b.x<445)b.state='fight'}
 else if(b.state==='fight'){b.x=430+Math.sin(b.t*.02)*110;b.y=215+Math.sin(b.t*.045)*28;
  b.sh-=f;if(b.sh<=0){b.sh=Math.max(55,105-(b.max-b.hp)*2);b.an=20;obs.push({t:'fb',x:b.x-95,y:b.y-70,w:22,h:22,hit:true,ex:-speed*.45,ty:[GY-26,GY-52,GY-98][(R()*3)|0]});snd('fire')}
  if(b.t>1500)b.state='leave';if(b.hp<=0){b.state='dying';b.dt=70;snd('die')}}
 else if(b.state==='leave'){b.x+=7*f;b.y-=1.2*f;if(b.x>W+220){boss=null;nextBoss=score+700}}
 else if(b.state==='dying'){b.dt-=f;shake=Math.max(shake,5);if(R()<.7){const ex=b.x+(R()-.5)*120,ey=b.y-60+(R()-.5)*90;burst(ex,ey,10,'255,'+(100+R()*120|0)+',40');add({k:'smoke',x:ex,y:ey,vx:0,vy:-1,r:8+R()*8,l:0,m:40})}
  if(b.dt<=0){const ex=b.x,ey=b.y-60;burst(ex,ey,60,'255,200,80');ring(ex,ey,'255,255,255',40,160);flashW=.6;score+=100;
   for(let i=0;i<18;i++)items.push({k:'coin',x:ex+(R()-.5)*80,y:ey+(R()-.5)*60,r:9,ph:i,fl:1,vx:-3-R()*4});items.push({k:'pu',t:'shield',x:ex,y:ey,r:14,fl:1,vx:-4});boss=null;nextBoss=score+900;armor=Math.min(3,armor+1);snd('evo')}}}
function drawItems(){for(const it of items){
 if(it.k==='coin'){const w=Math.abs(Math.cos(frame*.1+it.ph))*9+1.5,gl=g.createRadialGradient(it.x,it.y,2,it.x,it.y,16);gl.addColorStop(0,'rgba(255,215,60,.45)');gl.addColorStop(1,'rgba(255,215,60,0)');g.fillStyle=gl;g.fillRect(it.x-16,it.y-16,32,32);
  g.fillStyle='#f2b81c';g.beginPath();g.ellipse(it.x,it.y,w,9,0,0,7);g.fill();g.strokeStyle='#a87008';g.lineWidth=1.5;g.stroke();g.fillStyle='#ffe680';g.beginPath();g.ellipse(it.x,it.y,w*.5,5,0,0,7);g.fill()}
 else{const c={shield:'80,170,255',magnet:'255,90,90',fire:'255,150,40',repair:'90,230,130'}[it.t],pl=1+Math.sin(frame*.15)*.1;g.fillStyle=`rgba(${c},.25)`;g.beginPath();g.arc(it.x,it.y,17*pl,0,7);g.fill();g.strokeStyle=`rgba(${c},.9)`;g.lineWidth=2;g.stroke();
  g.font='16px serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';g.fillText({shield:'🛡️',magnet:'🧲',fire:'🔥',repair:'🔧'}[it.t],it.x,it.y+1);g.textBaseline='alphabetic'}}}
function drawBoss(){if(!boss)return;const b=boss,sv=[dino,skin,form,fireT,st];
 dino={x:b.x-16,y:b.y,vy:Math.cos(b.t*.04)*3,sq:0,air:true,duck:false};skin=b.sk;form=2;fireT=b.an>0?1:0;st='run';
 g.save();g.translate(b.x,b.y);g.scale(-1.5,1.5);g.translate(-b.x,-b.y);
 if(b.state==='dying'&&((frame/3)|0)%2)g.globalAlpha=.5;
 drawDragon();if(b.hurt>0){g.globalCompositeOperation='lighter';g.globalAlpha=.45;drawDragon()}
 g.restore();dino=sv[0];skin=sv[1];form=sv[2];fireT=sv[3];st=sv[4]}
const DFS=[{n:'Mudah',s0:5,sg:.0035,sm:14,gap:1.3,sc:.8,bh:24},{n:'Normal',s0:6,sg:.0045,sm:17,gap:1,sc:1,bh:30},{n:'Sulit',s0:7,sg:.006,sm:20,gap:.8,sc:1.3,bh:40}];
let diff=1,lb=[],lastRank=-1,rstC=false,noUnlock=false;
try{const v=localStorage.getItem('dinodiff');if(v!==null)diff=cl(+v,0,2)}catch(e){}
try{lb=JSON.parse(localStorage.getItem('dinolb')||'[]')||[]}catch(e){}
function DF(){return DFS[diff]}
function setDiffLabel(){const b=document.getElementById('db');if(b)b.textContent='Tingkat: '+DF().n}
function cycleDiff(){if(st==='run'){tell('Ubah tingkat sebelum memulai permainan baru.');return;}diff=(diff+1)%3;try{localStorage.setItem('dinodiff',diff)}catch(e){}setDiffLabel();snd('skin')}
function togglePause(){if(st==='run')paused=!paused}
function saveScore(){const e={s:score|0,d:diff,t:Date.now()};lb.push(e);lb.sort((a,b)=>b.s-a.s);lb=lb.slice(0,5);lastRank=lb.indexOf(e);try{localStorage.setItem('dinolb',JSON.stringify(lb))}catch(x){}}
function resetSkills(){if(st==='run'&&!paused)return;if(!rstC){rstC=true;setTimeout(()=>{rstC=false},3000);return}uk={};noUnlock=true;try{localStorage.removeItem('dinouk')}catch(e){}rstC=false;puN='Skill direset';puT=70}
function drawMenuExtra(){g.textAlign='center';g.fillStyle='#fff';g.font='13px system-ui,sans-serif';
 if(st!=='run')g.fillText('Tingkat: '+DF().n+'  (tekan D / tombol Tingkat)',W/2,180);
 if(paused){g.fillText('R: reset skill terbuka'+(rstC?'  ⚠ tekan R lagi untuk konfirmasi':''),W/2,185);g.fillText('M: suara · C: ganti warna · P: lanjut',W/2,205)}
 else{g.font='bold 13px system-ui,sans-serif';g.fillStyle='#ffd45a';g.fillText('🏆 PAPAN SKOR',W/2,200);g.font='12px ui-monospace,Menlo,monospace';
  lb.forEach((e,i)=>{g.fillStyle=i===lastRank&&st==='over'?'#7be8ff':'#fff';g.fillText(`${i+1}. ${String(e.s).padStart(5,'0')} · ${DFS[e.d].n}`,W/2,216+i*14)});
  if(!lb.length){g.fillStyle='#ccc';g.fillText('Belum ada skor',W/2,216)}}}
setTimeout(setDiffLabel,0);
let uk={};try{uk=JSON.parse(localStorage.getItem('dinouk')||'{}')||{}}catch(e){}
const SKL=[{id:'jet',n:'Jetpack',ic:'🚀',u:100,k:'J'},{id:'laser',n:'Laser Mata',ic:'⚡',u:250,k:'F'},{id:'shield',n:'Perisai Energi',ic:'🛡️',u:450,k:'S'},{id:'magnet',n:'Magnet Koin',ic:'🧲',u:700,k:'G'},{id:'slow',n:'Waktu Lambat',ic:'⏳',u:1000,k:'T'},{id:'emp',n:'Bom EMP',ic:'💥',u:1400,k:'B'},{id:'cannon',n:'Meriam',ic:'●',u:0,k:'K'}];
let wave=null,nextWave=350;
function waveStep(f){
 if(!wave){if(score>=nextWave&&!boss&&st==='run'){wave={n:5+Math.min(5,(score/700)|0),t:0,warn:130,ls:-1};if(rainI<.5&&((score/450)|0)%4!==3){rainOn=true;rainT=1400}snd('fire')}return}
 nextGap=Math.max(nextGap,300);
 if(wave.warn>0){wave.warn-=f;const s=(wave.warn/18)|0;if(s!==wave.ls){wave.ls=s;sfx('warning')}return}
 if(wave.n>0){wave.t-=speed*f;if(wave.t<=0){wave.n--;wave.t=((speed*30+R()*speed*25)+200)*DF().gap;obs.push({t:'zr',x:W+40,y:GY-12,w:44,h:12,hit:true,fast:R()<.25})}}
 else if(!obs.some(o=>o.t==='zr'&&o.x>-40)){score+=60;for(let i=0;i<10;i++)items.push({k:'coin',x:W+30+i*28,y:GY-18-Math.sin(i/9*Math.PI)*40,r:9,ph:i});items.push({k:'pu',t:'repair',x:W+330,y:GY-70,r:14});puN='☠️ Gelombang selesai! +60';puT=100;wave=null;nextWave=score+800;nextGap=300;snd('evo')}}
let rainOn=false,rainT=500,rainI=0;
function envStep(f){const se=((score/450)|0)%4;rainT-=f;if(rainT<=0){rainOn=!rainOn&&se!==3;rainT=rainOn?800+R()*700:1500+R()*1500}
 if(se===3)rainOn=false;rainI+=((rainOn?1:0)-rainI)*.012*f;if(rainI>.7&&R()<.0012*f){flashW=.55;snd('boom')}}
function heat(){const se=((score/450)|0)%4,amp=(se===1?1.7:.8)*(1-night*.35)*(1-rainI*.6);if(amp<.2)return;for(let y=GY-66;y<GY-2;y+=4){const dx=Math.round(Math.sin(frame*.09+y*.22)*amp*.6)*2*(1-(GY-y)/90>.5?1:0);g.drawImage(cv,0,y*DPR,W*DPR,4*DPR,dx,y,W,4)}}
function zrStep(o,f){if(o.rs===undefined)o.rs=0;if(o.x<560&&o.rs<1){if(o.rs===0){burst(o.x+30,GY-10,10,o.fast?'255,220,60':'255,120,60');dust(o.x+30,GY,8,0,2.5);snd('land',.6)}o.rs=Math.min(1,o.rs+.035*f);const h=12+44*o.rs;o.y=GY-h;o.h=h;if(o.rs>=1){o.ex=o.fast?3.6:2.2;shake=Math.max(shake,2)}}}
let armor=3,dmgT=0,evoAnim=0;
function hurtFx(o){const x=o.x+o.w/2,y=o.y+o.h/2;o.x=-999;burst(x,y,22,'255,180,60');burst(dino.x+16,dino.y-34,16,'255,255,200');ring(dino.x+16,dino.y-34,'255,70,50',26,80);for(let i=0;i<4;i++)add({k:'shard',x:dino.x+16,y:dino.y-34,vx:(R()-.5)*8,vy:-2-R()*5,r:2+R()*2.5,rs:R()*2-1,l:0,m:60,col:cs(SK[skin].d)});snd('boom');shake=Math.max(shake,9);dmgT=40;flyGrace=60}
let cdm={shield:0,magnet:0,slow:0,emp:0},slowT=0,unlockT=0,unlockN='';
function locked(id){if(uk[id])return false;const s=SKL.find(q=>q.id===id);puN='🔒 '+s.n+' terbuka di skor '+s.u;puT=70;return true}
function shieldSkill(){if(st!=='run'||paused||pu.shield>0||cdm.shield>0||locked('shield'))return;pu.shield=1;cdm.shield=900;snd('skin');ring(dino.x+16,dino.y-30,'120,200,255',26,70)}
function magnetSkill(){if(st!=='run'||paused||pu.magnet>0||cdm.magnet>0||locked('magnet'))return;pu.magnet=480;cdm.magnet=900;snd('skin');ring(dino.x+16,dino.y-30,'255,90,90',26,80)}
function slowSkill(){if(st!=='run'||paused||slowT>0||cdm.slow>0||locked('slow'))return;slowT=300;cdm.slow=1200;snd('evo');flashW=.25}
function empSkill(){if(st!=='run'||paused||cdm.emp>0||locked('emp'))return;cdm.emp=1500;snd('boom');flashW=.5;shake=9;ring(dino.x+16,dino.y-30,'120,230,255',30,300);
 for(const o of obs){if(o.x>W+20||o.x<-40||o.burn)continue;o.burn=1;burst(o.x+o.w/2,o.y+o.h/2,14,'120,230,255');o.x=-999;score+=5}
 if(boss&&boss.state==='fight')boss.hp-=6}
function skillStep(f){for(const k in cdm)if(cdm[k]>0)cdm[k]-=f;
 for(const s of SKL)if(s.id!=='cannon'&&!uk[s.id]&&score>=s.u&&!noUnlock){uk[s.id]=1;try{localStorage.setItem('dinouk',JSON.stringify(uk))}catch(e){}unlockT=170;unlockN=s.ic+' SKILL TERBUKA: '+s.n+'!';snd('evo');burst(dino.x+16,dino.y-30,30,cs(SK[skin].c));ring(dino.x+16,dino.y-30,cs(SK[skin].c),40,100)}}
let fireT=0,fireCd=0;
function breathe(){if(st!=='run'||paused||fireT>0||fireCd>0)return;if(locked('laser'))return;initAudio();fireT=45;snd('fire')}
function fireStep(f){if(fireCd>0)fireCd-=f;if(fireT<=0)return;fireT-=f;
 const sc=.9+form*.08,mx=dino.x+16+62*sc,my=dino.y-(dino.duck&&!dino.air?26:50)*sc;
 for(let i=0;i<3;i++)add({k:'flame',x:mx,y:my+(R()-.5)*6,vx:7+R()*6,vy:(R()-.5)*1.4,r:4+R()*5,l:0,m:16+R()*10,col:R()<.5?'80,220,255':'200,255,255'});
 for(const o of obs){if(o.burn)continue;if(o.x<mx+210&&o.x+o.w>mx&&o.y<my+28&&o.y+o.h>my-28){o.burn=1;const cx=o.x+o.w/2,cy=o.y+o.h/2;o.x=-999;burst(cx,cy,24,'255,160,40');for(let i=0;i<4;i++)add({k:'smoke',x:cx+(R()-.5)*16,y:cy+(R()-.5)*16,vx:(R()-.5)*2,vy:-R()*1.5,r:6+R()*6,l:0,m:40});ring(cx,cy,'255,200,80',24,50);score+=8;snd('boom');shake=Math.max(shake,3)}}
 if(boss&&(boss.state==='fight'||boss.state==='in')){const b=boss;if(b.x-70<mx+210&&b.x+70>mx&&b.y-110<my+35&&b.y-10>my-35){b.hp-=.25*f;b.hurt=6;if(R()<.3)add({k:'spark',x:b.x-60,y:b.y-60+(R()-.5)*60,vx:-1-R()*2,vy:(R()-.5)*3,r:2.5,l:0,m:20,col:'255,200,90'})}}
 if(fireT<=0){fireT=0;fireCd=170}}
let flyT=0,flyCd=0,flyGrace=0,lastJ=0;
function toggleFly(){if(st!=='run'||paused)return;if(locked('jet'))return;if(flyT>0){endFly();return}if(flyCd>0){shake=Math.max(shake,1.5);return}flyT=420;dino.air=true;dino.sq=-.2;snd('evo');ring(dino.x+16,dino.y-25,'255,200,80',30,70);burst(dino.x+16,dino.y-20,22,cs(SK[skin].c))}
function endFly(){flyT=0;flyCd=480;flyGrace=60;dino.vy=0;ring(dino.x+16,dino.y-25,'255,255,255',24,50)}
let autoSkin=false;function toggleAuto(){autoSkin=!autoSkin;const b=document.getElementById('ab');if(b)b.textContent='Auto-skin: '+(autoSkin?'nyala':'mati')}
function toggleMute(){muted=!muted;const b=document.getElementById('mb');if(b)b.textContent=muted?'Suara: mati (M)':'Suara: aktif (M)'}
function fxStep(f){
 for(const q of fx){q.l+=f;q.x+=(q.vx||0)*f;q.y+=(q.vy||0)*f;
  if(q.k==='dust'){q.vx*=.95;q.vy+=.05*f;if(st==='run')q.x-=speed*.5*f}
  else if(q.k==='spark'){q.vy+=.18*f;q.vx*=.98}
  else if(q.k==='flame'){q.vy-=.03*f;q.vx*=.985}
  else if(q.k==='shard'){q.vy+=.4*f;if(q.y>GY){q.y=GY;q.vy*=-.45;q.vx*=.7}}
  else if(q.k==='smoke'){q.r+=.25*f;q.vx*=.97}}
 fx=fx.filter(q=>q.l<q.m);shake*=Math.pow(.88,f);flashW*=Math.pow(.9,f);if(skinT>0)skinT-=f;if(evoT>0)evoT-=f;
 if(dino&&dino.sq)dino.sq*=Math.pow(.84,f)}
function runFx(f){
 const x=dino.x+16,S=SK[skin];rt+=f;mt+=f;if(mt>=Math.max(6,20-speed*.8)){mt=0;music()}const si=((score/450)|0)%4;if(si!==lastSe){lastSe=si;seasonT=100;snd('mile');if(autoSkin){skin=(skin+1)%SK.length;skinT=80;burst(x,dino.y-30,26,cs(SK[skin].c))}}
 if(!dino.air&&rt>=Math.max(5,14-speed*.6)){rt=0;dust(dino.x+6,GY,dino.duck?3:2,-speed*.25,1.5);snd('step')}
 if(speed>9&&R()<(speed-9)*.04*f)add({k:'line',x:W+10,y:30+R()*(GY-50),len:40+R()*70,vx:-speed*2.4,l:0,m:30});
 if(dino.air&&R()<.8)add({k:'spark',x:x-6,y:dino.y-22+R()*10,vx:-speed*.2,vy:R()-.5,r:2.5,l:0,m:22,col:cs(S.c)});
 if(skin===5&&R()<.3)add({k:'spark',x:x+R()*50-25,y:dino.y-R()*55,vx:-1,vy:.5,r:2,l:0,m:35,col:'200,240,255'});
 if(skin===6&&R()<.4)add({k:'smoke',x:x-22,y:dino.y-14-R()*20,vx:-speed*.2,vy:-.3,r:4+R()*4,l:0,m:35});
 if(skin===7&&R()<.3)add({k:'spark',x:x+R()*40-20,y:dino.y-30-R()*30,vx:0,vy:-.8,r:3,l:0,m:35,col:'255,150,200'});
 if(skin===8&&R()<.7)add({k:'spark',x:x-10-R()*10,y:dino.y-15-R()*35,vx:-speed*.25,vy:R()-.5,r:3,l:0,m:30,col:cs(hsl(frame*6%360))});
 if(armor<=2&&R()<.05*f)add({k:'spark',x:x+R()*30-8,y:dino.y-30-R()*14,vx:(R()-.5)*3,vy:-1-R()*2,r:2,l:0,m:18,col:'255,230,120'});
 if(armor<=1&&R()<.3*f)add({k:'smoke',x:x-18,y:dino.y-40,vx:-speed*.15,vy:-.8,r:4+R()*3,l:0,m:40});
 if(evoAnim>0&&R()<.8)add({k:'spark',x:x+(R()-.5)*50,y:dino.y-R()*10,vx:0,vy:-2-R()*3,r:2.5,l:0,m:30,col:cs(S.c)});
 if(flyT>0&&R()<.5)dust(dino.x+16,GY,1,-speed*.3,1);
 if(R()<.12*f)add({k:'spark',x:x+34,y:dino.y-(dino.duck?26:48),vx:2+R(),vy:-.3,r:2,l:0,m:20,col:'255,170,60'});
 if(skin===3&&R()<.25)add({k:'spark',x:x+R()*50-25,y:dino.y-R()*55,vx:0,vy:-.4,r:2,l:0,m:30,col:'255,240,150'});
 if(skin===2&&R()<.35)add({k:'spark',x:x-24,y:dino.y-20-R()*10,vx:-speed*.3,vy:-1-R(),r:3,l:0,m:25,col:'255,'+(120+R()*100|0)+',40'});
 const nf=Math.min(2,(score/400)|0);if(nf>form){snd('evo');form=nf;evoAnim=80;flyGrace=Math.max(flyGrace,100);if(armor<3)armor++;if(autoSkin){skin=(skin+1)%SK.length;skinT=80}evoT=110;burst(x,dino.y-30,36,cs(S.c));ring(x,dino.y-30,cs(S.c),44,90);shake=Math.max(shake,6);flashW=.3}}
function drawFx(){
 for(const q of fx){const t=q.l/q.m,a=1-t;
  if(q.k==='dust'){g.fillStyle=`rgba(${cs(mix(cur.g,[255,255,255],.35))},${.55*a})`;g.beginPath();g.arc(q.x,q.y,q.r*(1+t),0,7);g.fill()}
  else if(q.k==='flame'){g.globalCompositeOperation='lighter';g.fillStyle=`rgba(${q.col},${a*.55})`;g.beginPath();g.arc(q.x,q.y,q.r*(.6+t*1.2),0,7);g.fill();g.globalCompositeOperation='source-over'}
  else if(q.k==='spark'){g.fillStyle=`rgba(${q.col},${a})`;g.beginPath();g.arc(q.x,q.y,q.r*a+.3,0,7);g.fill()}
  else if(q.k==='ring'){const r=q.R*t+3;g.strokeStyle=`rgba(${q.col},${a*.8})`;g.lineWidth=3*a+.5;g.beginPath();g.ellipse(q.x,q.y,r,r*(q.flat?.22:1),0,0,7);g.stroke()}
  else if(q.k==='shard'){g.save();g.translate(q.x,q.y);g.rotate(q.l*.3*q.rs);g.fillStyle=`rgba(${q.col},${Math.min(1,a*1.6)})`;g.fillRect(-q.r,-q.r/2,q.r*2,q.r);g.restore()}
  else if(q.k==='smoke'){g.fillStyle=`rgba(70,70,75,${.4*a})`;g.beginPath();g.arc(q.x,q.y,q.r,0,7);g.fill()}
  else if(q.k==='line'){g.strokeStyle=`rgba(255,255,255,${.35*a*(1-night*.4)})`;g.lineWidth=1.5;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(q.x+q.len,q.y);g.stroke()}}
 if(false){const bw=120,bx=16,by=H-16,rd=flyT<=0&&flyCd<=0,pr=flyT>0?flyT/420:rd?1:1-flyCd/480;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(bx,by,bw,7);g.fillStyle=flyT>0?(flyT<90&&((frame/5)|0)%2?'#ff5050':'#ffb030'):rd?'#50d080':'#6a8caf';g.fillRect(bx,by,bw*pr,7);g.fillStyle='#fff';g.textAlign='left';g.font='11px system-ui,sans-serif';g.fillText(flyT>0?'TERBANG 🐉':rd?'Klik 2x = terbang':'Mengisi...',bx,by-4)}
 if(false){const bx=150,by=H-16,pr=fireT>0?1-fireT/45:fireCd>0?1-fireCd/170:1,rd=fireT<=0&&fireCd<=0;g.fillStyle='rgba(0,0,0,.35)';g.fillRect(bx,by,80,7);g.fillStyle=fireT>0?'#ffd040':rd?'#ff7a30':'#a0603a';g.fillRect(bx,by,80*pr,7);g.fillStyle='#fff';g.textAlign='left';g.font='11px system-ui,sans-serif';g.fillText(fireT>0?'MENYEMBUR 🔥':rd?'Api (F)':'Mengisi...',bx,by-4)}
 if(wave){g.fillStyle=`rgba(255,20,20,${.05+.04*Math.sin(frame*.12)})`;g.fillRect(0,0,W,H);g.textAlign='center';
  if(wave.warn>0){g.font='bold 26px system-ui,sans-serif';g.fillStyle=`rgb(255,${((frame/6)|0)%2?60:200},60)`;g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=4;g.strokeText('☠️ GELOMBANG ZOMBIE ROBOT! ☠️',W/2,110);g.fillText('☠️ GELOMBANG ZOMBIE ROBOT! ☠️',W/2,110)}
  else{g.font='bold 13px system-ui,sans-serif';g.fillStyle='#ff8a8a';g.fillText('☠️ Zombie tersisa: '+(wave.n+obs.filter(o=>o.t==='zr'&&o.x>-40).length),W/2,56)}}
 if(rainI>.02){g.fillStyle=`rgba(20,30,50,${.2*rainI})`;g.fillRect(0,0,W,H)}
 if(pu.shield>0&&st!=='over'){g.strokeStyle=`rgba(120,200,255,${.55+.25*Math.sin(frame*.2)})`;g.lineWidth=3;g.fillStyle='rgba(120,200,255,.12)';g.beginPath();g.arc(dino.x+16,dino.y-30,46,0,7);g.fill();g.stroke()}
 g.textAlign='left';g.font='bold 14px system-ui,sans-serif';g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.strokeText('🪙 '+coins,16,70);g.fillText('🪙 '+coins,16,70);
 {let ix=16;[['shield','🛡️'],['magnet','🧲'],['fire','🔥']].forEach(a=>{if(pu[a[0]]>0){g.fillText(a[1],ix,92);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(ix,96,26*(a[0]==='shield'?1:pu[a[0]]/480),3);g.fillStyle='#fff';ix+=34}})}
 if(boss&&boss.state!=='dying'){const bw=260,bx=W/2-bw/2;g.fillStyle='rgba(0,0,0,.45)';g.fillRect(bx,10,bw,10);g.fillStyle='#d03030';g.fillRect(bx,10,bw*Math.max(0,boss.hp/boss.max),10);g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(bx,10,bw,10);g.fillStyle='#fff';g.textAlign='center';g.font='bold 11px system-ui,sans-serif';g.fillText('BOS ROBOT',W/2,32)}
 if(bossT>0){bossT--;g.textAlign='center';g.font='bold 26px system-ui,sans-serif';g.fillStyle=`rgba(255,${((frame/6)|0)%2?60:200},60,${Math.min(1,bossT/30)})`;g.fillText('⚠ BOS ROBOT MENDEKAT ⚠',W/2,140)}
 if(puT>0){puT--;g.textAlign='center';g.font='bold 18px system-ui,sans-serif';g.fillStyle=`rgba(255,255,255,${Math.min(1,puT/25)})`;g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.strokeText(puN,W/2,170);g.fillText(puN,W/2,170)}
 if(st==='run'||st==='over'){g.textAlign='left';g.font='bold 10px system-ui,sans-serif';g.fillStyle='#fff';g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.strokeText('ARMOR',16,114);g.fillText('ARMOR',16,114);
  for(let i=0;i<3;i++){const cx=24+i*20,cy=128;g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3+Math.PI/6;g.lineTo(cx+Math.cos(a)*7,cy+Math.sin(a)*7)}g.closePath();g.fillStyle=i<armor?(armor===1&&((frame/8)|0)%2?'#ff4040':'rgb('+cs(SK[skin].c)+')'):'rgba(0,0,0,.45)';g.fill();g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=1.2;g.stroke()}}
 if(dmgT>0){g.fillStyle=`rgba(255,40,40,${.25*dmgT/40})`;g.fillRect(0,0,W,H);dmgT--}
 if(evoAnim>0){const ep=evoAnim/80,cx=dino.x+16,cy=dino.y-36,ec=cs(SK[skin].c),pl=g.createLinearGradient(cx-45,0,cx+45,0);pl.addColorStop(0,'rgba(255,255,255,0)');pl.addColorStop(.5,`rgba(${ec},${.45*Math.sin(ep*Math.PI)})`);pl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=pl;g.fillRect(cx-45,0,90,GY+4);
  for(let i=0;i<3;i++){const ph=frame*.15+i*2.1,ry=cy+Math.sin(ph)*34;g.strokeStyle=`rgba(255,255,255,${.7*ep})`;g.lineWidth=2;g.beginPath();g.ellipse(cx,ry,34-(1-ep)*8,8,0,0,7);g.stroke()}
  if(evoAnim>45){g.fillStyle=`rgba(255,255,255,${(evoAnim-45)/35*.35})`;g.fillRect(0,0,W,H)}
  for(let i=0;i<4;i++){const gy=cy-30+((frame*7+i*53)%70);g.fillStyle=`rgba(${ec},.4)`;g.fillRect(cx-40+R()*8,gy,80,2)}}
 if(slowT>0){g.fillStyle='rgba(70,130,255,.13)';g.fillRect(0,0,W,H)}
 if(st==='run'){SKL.forEach((s,i)=>{const x=565+i*46,y=H-50,un=s.id==='cannon'||uk[s.id];
  const act=[flyT>0,fireT>0,pu.shield>0,pu.magnet>0,slowT>0,false,cannonFlash>0][i],cd=[flyCd/480,fireCd/170,cdm.shield/900,cdm.magnet/900,cdm.slow/1200,cdm.emp/1500,cannonCd/120][i];
  g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.roundRect(x,y,42,42,8);g.fill();
  if(un){g.fillStyle=act?'rgba(90,220,255,.35)':'rgba(255,255,255,.08)';g.fill();if(cd>0&&!act){g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x,y+42*(1-Math.min(1,cd)),42,42*Math.min(1,cd))}}
  g.strokeStyle=act?'#5be0ff':un?'rgba(255,255,255,.4)':'rgba(255,255,255,.15)';g.lineWidth=1.5;g.stroke();
  g.textAlign='center';g.textBaseline='middle';g.font='20px serif';g.globalAlpha=un?1:.3;g.fillStyle='#fff';g.fillText(s.ic,x+21,y+19);g.globalAlpha=1;g.textBaseline='alphabetic';
  g.font='bold 9px system-ui,sans-serif';g.fillStyle=un?'#cfefff':'#9a9a9a';g.fillText(un?s.k:'🔒 '+s.u,x+21,y+37)})}
 if(unlockT>0){unlockT--;g.textAlign='center';g.font='bold 22px system-ui,sans-serif';g.fillStyle=`rgba(120,235,255,${Math.min(1,unlockT/30)})`;g.strokeStyle='rgba(0,0,0,.6)';g.lineWidth=4;g.strokeText(unlockN,W/2,128);g.fillText(unlockN,W/2,128)}
 if(flashW>.02){g.fillStyle=`rgba(255,255,255,${flashW})`;g.fillRect(0,0,W,H)}
 g.textAlign='center';g.font='bold 18px system-ui,sans-serif';
 if(skinT>0){g.fillStyle=`rgba(255,255,255,${Math.min(1,skinT/30)})`;g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.strokeText('Robot: '+SK[skin].n,W/2,40);g.fillText('Robot: '+SK[skin].n,W/2,40)}
 if(seasonT>0){seasonT--;g.fillStyle=`rgba(255,255,255,${Math.min(1,seasonT/30)})`;g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;const sn=P[SEA[((score/450)|0)%4]].n;g.strokeText(sn,W/2,100);g.fillText(sn,W/2,100)}
 if(evoT>0){g.fillStyle=`rgba(255,230,120,${Math.min(1,evoT/30)})`;g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.strokeText('✨ EVOLUSI! Bentuk '+(form+1)+' ✨',W/2,70);g.fillText('✨ EVOLUSI! Bentuk '+(form+1)+' ✨',W/2,70)}}

// Gambar karakter, partikel, HUD, dan game loop
function drawDino(){
 const d=dino,S=skinNow(),A=tint(S.a),D=tint(S.d),B=tint(S.b),C=tint(S.c),Cg=rgb(S.c),Hl=tint(mix(S.a,[255,255,255],.5)),St=tint([140,148,162]),Sl=tint([205,212,222]),Dk=tint([26,29,38]);
 const dead=st==='over',duck=d.duck&&!d.air&&!dead,run=!d.air&&st==='run'&&!dead,air=d.air&&!dead,p=frame*(.25+speed*.012),sq=d.sq||0,pulse=.5+.5*Math.sin(frame*.1);
 const sh=1-Math.min(.6,(GY-d.y)/160);{const _o=OL;OL=0;g.fillStyle='rgba(10,14,24,.3)';g.beginPath();g.ellipse(d.x+16,GY+4,26*sh,4.5*sh,0,0,7);g.fill();OL=_o}{const sg=g.createRadialGradient(d.x+16,GY+3,2,d.x+16,GY+3,30*sh);sg.addColorStop(0,'rgba(0,0,0,.4)');sg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sg;g.save();g.translate(0,GY+3);g.scale(1,.2);g.translate(0,-GY-3);g.fillRect(d.x-20,GY-100,72,200);g.restore()}
 g.save();g.lineJoin='round';g.translate(d.x+16,d.y);
 const xf=()=>{if(dead){g.translate(-14,0);g.rotate(-.5);g.translate(14,0)}else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.02,-.25,.3));g.translate(0,24)}const sc=(.92+form*.07)*(1+(evoAnim>0?.2*Math.sin(evoAnim/80*Math.PI):0));g.scale(sc*(1+sq*.6)*(duck?1.18:1),sc*(1-sq)*(duck?.6:1))};xf();
 if(form>=2||skin===3){const rg=g.createRadialGradient(8,-38,4,8,-38,58);rg.addColorStop(0,`rgba(${cs(S.c)},${.3+.1*pulse})`);rg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=rg;g.fillRect(-55,-100,130,120)}
 const pg=(pts,fill,sk)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=fill;g.fill();if(sk!==0){g.strokeStyle=Dk;g.lineWidth=1.5;g.stroke()}};
 const bar=(x1,y1,x2,y2,w,col)=>{g.lineCap='round';g.strokeStyle=Dk;g.lineWidth=w+3;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=w*.28;g.beginPath();g.moveTo(x1-.9,y1-.9);g.lineTo(x2-.9,y2-.9);g.stroke()};
 const joint=(x,y,r)=>{g.fillStyle=St;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle=Dk;g.lineWidth=1.3;g.stroke();g.fillStyle=Dk;g.beginPath();g.arc(x,y,r*.35,0,7);g.fill()};
 if(flyT>0||(air&&uk.jet)){const L=flyT>0?24+Math.sin(frame*.9)*6:11+Math.sin(frame*.9)*3;g.globalCompositeOperation='lighter';[-19,-12].forEach(x=>{const gr=g.createLinearGradient(0,-20,0,-20+L);gr.addColorStop(0,'rgba(200,245,255,.95)');gr.addColorStop(.5,'rgba(60,160,255,.65)');gr.addColorStop(1,'rgba(40,80,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x-3.5,-20);g.lineTo(x+3.5,-20);g.lineTo(x,-20+L);g.fill()});g.globalCompositeOperation='source-over'}
 const leg=(off,col)=>{const ph=p+off,hx=off?4:-3,hy=-20;let ta,sa;
  if(d.air||dead){ta=d.air?.5-(off?0:.3):.1;sa=ta-.7}else if(run){ta=Math.sin(ph)*.7;sa=ta-.3-.8*Math.max(0,Math.cos(ph))}else{ta=0;sa=0}
  const kx=hx+Math.sin(ta)*10,ky=hy+Math.cos(ta)*10,ox=kx+Math.sin(sa)*10,oy=ky+Math.cos(sa)*10;
  bar(hx,hy,kx,ky,10,col);pg([[kx+1,ky-4],[kx+10,ky],[kx+1,ky+4]],Sl);bar(kx,ky,ox,oy,8,col);joint(kx,ky,4.2);
  pg([[ox-5,oy-6],[ox+8,oy-6],[ox+15,oy-1],[ox+15,oy+1.5],[ox-5,oy+1.5]],D);g.fillStyle=C;g.fillRect(ox+4,oy-4,5,1.6);
  for(let i=0;i<3;i++)pg([[ox+14,oy-2.5+i*1.4],[ox+22,oy-.5+i*1.4],[ox+14,oy+.8+i*1.4]],Sl,0)};
 const arm=(off,col)=>{const sx=20,sy=-42;let a=run?Math.sin(p+off)*.9:air?.7:.1;if(fireT>0)a=1.5;
  const ex=sx+Math.sin(a)*11,ey=sy+Math.cos(a)*11,b=a+(fireT>0?0:.6),hx=ex+Math.sin(b)*10,hy=ey+Math.cos(b)*10;
  bar(sx,sy,ex,ey,8,col);bar(ex,ey,hx,hy,8.5,col);joint(ex,ey,3.6);pg([[ex-3,ey-2],[ex-8,ey-7],[ex+1,ey-5]],Sl,0);
  for(let i=-1;i<=1;i++)pg([[hx-1.5,hy-1.5],[hx+Math.sin(b+i*.38)*9,hy+Math.cos(b+i*.38)*9],[hx+1.5,hy+1.5]],Sl,0);
  if(fireT>0){g.fillStyle=Cg;g.beginPath();g.arc(hx,hy,3,0,7);g.fill()}};
 leg(Math.PI,Dk);g.translate(0,run?Math.sin(p*2)*1.2:0);arm(Math.PI,Dk);
 pg([[-16,-52],[-5,-55],[-2,-43],[-12,-37],[-19,-43]],D);pg([[-14,-53],[-9,-64-form*2],[-6,-54]],Sl,0);
 g.fillStyle=Dk;g.beginPath();g.roundRect(-24,-48,12,26,3);g.fill();g.fillStyle=St;g.fillRect(-22,-44,8,2);g.fillRect(-22,-39,8,2);g.fillRect(-22,-34,8,2);pg([[-25,-30],[-33,-33],[-25,-36]],Sl,0);g.fillStyle=Dk;g.fillRect(-22,-24,6,5);g.fillRect(-15,-24,6,5);
 const tg=g.createLinearGradient(-14,-50,26,-18);tg.addColorStop(0,Hl);tg.addColorStop(.25,A);tg.addColorStop(1,D);
 pg([[-14,-50],[26,-50],[28,-42],[22,-30],[14,-18],[-6,-18],[-12,-30],[-16,-42]],tg);
 g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.2;g.beginPath();g.moveTo(-14,-49);g.lineTo(25,-49);g.stroke();
 const cp=g.createLinearGradient(0,-47,0,-22);cp.addColorStop(0,Sl);cp.addColorStop(1,St);pg([[-6,-47],[20,-47],[17,-30],[10,-22],[2,-22],[-3,-30]],cp);
 {const cx=7,cy=-38,cg=g.createRadialGradient(cx,cy,1,cx,cy,14);cg.addColorStop(0,`rgba(${cs(S.c)},${.75+.25*pulse})`);cg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=cg;g.fillRect(cx-14,cy-14,28,28);
  pg([[cx-5,cy],[cx-2.5,cy-4.5],[cx+2.5,cy-4.5],[cx+5,cy],[cx+2.5,cy+4.5],[cx-2.5,cy+4.5]],Cg);g.fillStyle='#fff';g.beginPath();g.arc(cx-1,cy-1,1.5,0,7);g.fill()}
 g.strokeStyle=Dk;g.lineWidth=1.5;g.beginPath();g.moveTo(-3,-29);for(let i=0;i<8;i++)g.lineTo(-3+(i+1)*2.4,i%2?-29:-25);g.stroke();
 pg([[-8,-20],[16,-20],[13,-14],[-5,-14]],Dk);g.fillStyle=C;g.fillRect(-2,-18,10,1.5);
 pg([[14,-53],[31,-55],[37,-44],[26,-35],[14,-40]],A);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.1;g.beginPath();g.moveTo(15,-52);g.lineTo(30,-54);g.stroke();
 pg([[19,-53],[25,-66-form*3],[30,-54]],Sl);pg([[33,-50],[44,-54-form*2],[37,-43]],Sl);if(form>=2)pg([[24,-45],[34,-39],[28,-34]],C);
 g.fillStyle=St;g.fillRect(9,-54,9,6);
 const hg=g.createLinearGradient(4,-78,38,-48);hg.addColorStop(0,Hl);hg.addColorStop(.3,A);hg.addColorStop(1,D);
 g.fillStyle=Sl;g.beginPath();g.moveTo(10,-73);g.quadraticCurveTo(0,-78,-7,-92-form*2);g.quadraticCurveTo(10,-84,17,-73);g.closePath();g.fill();g.strokeStyle=Dk;g.lineWidth=1.3;g.stroke();
 g.beginPath();g.moveTo(20,-76);g.quadraticCurveTo(14,-86,10,-95-form*2);g.quadraticCurveTo(24,-86,26,-76);g.closePath();g.fill();g.stroke();
 pg([[4,-66],[9,-75],[26,-77],[37,-67],[39,-56],[33,-48],[14,-48],[6,-55]],hg);
 g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1.2;g.beginPath();g.moveTo(5,-66);g.lineTo(10,-74);g.lineTo(26,-76);g.stroke();
 pg([[22,-77],[30,-89-form*3],[34,-76]],C);
 pg([[10,-69],[38,-62],[38,-59],[11,-64.5]],Dk);
 if(dead){g.strokeStyle=`rgba(255,60,60,${((frame/4)|0)%2?1:.3})`;g.lineWidth=2;g.beginPath();g.moveTo(17,-62);g.lineTo(26,-54);g.moveTo(26,-62);g.lineTo(17,-54);g.stroke()}
 else if(!(armor<=1&&((frame/3)|0)%9===0)){const er=16+night*10,vg=g.createRadialGradient(25,-58,1,25,-58,er);vg.addColorStop(0,`rgba(${cs(S.c)},${.6+night*.4})`);vg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=vg;g.fillRect(25-er,-58-er,er*2,er*2);
  pg([[13,-64],[36,-58],[35,-54.5],[14,-60]],Cg,0);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1;g.beginPath();g.moveTo(15,-62);g.lineTo(34,-57);g.stroke()}
 g.strokeStyle=Dk;g.lineWidth=1.2;g.beginPath();g.moveTo(8,-57);g.lineTo(14,-52);g.moveTo(8,-53);g.lineTo(12,-50);g.moveTo(24,-72);g.lineTo(20,-66);g.lineTo(23,-64);g.stroke();
 pg([[14,-53.5],[37,-55.5],[35,-46.5],[16,-46.5]],Dk,0);for(let i=0;i<5;i++){const x=17+i*4.2;pg([[x,-53.5],[x+2,-49-(i%2)],[x+4,-53.5]],Sl,0);pg([[x+1,-46.5],[x+3,-50.5],[x+5,-46.5]],Sl,0)}
 g.fillStyle=St;[[8,-70],[33,-70],[7,-52]].forEach(q=>{g.beginPath();g.arc(q[0],q[1],1.2,0,7);g.fill()});
 {const dm=3-armor;
  if(dm>=1){g.strokeStyle=Dk;g.lineWidth=1.3;g.beginPath();g.moveTo(-8,-47);g.lineTo(-4,-41);g.lineTo(-7,-36);g.lineTo(-3,-30);g.moveTo(24,-34);g.lineTo(19,-30);g.lineTo(21,-25);g.moveTo(30,-70);g.lineTo(27,-65);g.lineTo(30,-62);g.stroke();g.fillStyle='rgba(0,0,0,.28)';g.beginPath();g.ellipse(-2,-26,7,4,.4,0,7);g.fill();g.beginPath();g.ellipse(24,-62,4,3,0,0,7);g.fill()}
  if(dm>=2){g.strokeStyle=Dk;g.lineWidth=1.7;g.beginPath();g.moveTo(14,-47);g.lineTo(9,-41);g.lineTo(13,-37);g.lineTo(8,-31);g.moveTo(34,-66);g.lineTo(29,-60);g.lineTo(32,-55);g.stroke();g.fillStyle='rgba(0,0,0,.5)';g.beginPath();g.ellipse(18,-44,6,5,.3,0,7);g.fill();pg([[30,-50],[36,-47],[33,-42]],Dk,0);
   g.strokeStyle='#d33';g.lineWidth=1;g.beginPath();g.moveTo(32,-44);g.quadraticCurveTo(36,-38,33,-32);g.stroke();g.strokeStyle='rgba(255,230,120,.9)';g.beginPath();g.moveTo(10,-30);g.lineTo(13,-33);g.lineTo(11,-35);g.lineTo(15,-39);g.stroke()}}
 if(fireT>0){const L=215,fl=Math.sin(frame*1.2)*1.5;g.globalCompositeOperation='lighter';const bg=g.createLinearGradient(32,0,32+L,0);bg.addColorStop(0,'rgba(150,240,255,.95)');bg.addColorStop(.8,'rgba(60,180,255,.5)');bg.addColorStop(1,'rgba(40,100,255,0)');g.fillStyle=bg;g.fillRect(32,-64,L,13+fl);g.fillStyle='rgba(255,255,255,.95)';g.fillRect(32,-59.5,L*.9,3);g.globalCompositeOperation='source-over'}
 arm(0,A);g.restore();
 g.save();g.lineJoin='round';g.translate(d.x+16,d.y);xf();leg(0,A);g.restore()}
function drawRobotV1(){
 const d=dino,S=skinNow(),A=tint(S.a),D=tint(S.d),B=tint(S.b),C=tint(S.c),Cg=rgb(S.c),St=tint([128,136,150]),Dk=tint([38,42,52]);
 const dead=st==='over',duck=d.duck&&!d.air&&!dead,run=!d.air&&st==='run'&&!dead,air=d.air&&!dead,p=frame*(.25+speed*.012),sq=d.sq||0,pulse=.5+.5*Math.sin(frame*.1);
 const sh=1-Math.min(.6,(GY-d.y)/160);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(d.x+16,GY+3,26*sh,4*sh,0,0,7);g.fill();
 g.save();g.translate(d.x+16,d.y);
 if(dead){g.translate(-14,0);g.rotate(-.5);g.translate(14,0)}else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.02,-.25,.3));g.translate(0,24)}
 const sc=.92+form*.07;g.scale(sc*(1+sq*.6)*(duck?1.18:1),sc*(1-sq)*(duck?.6:1));
 if(form>=2||skin===3){const rg=g.createRadialGradient(8,-34,4,8,-34,52);rg.addColorStop(0,`rgba(${cs(S.c)},${.3+.1*pulse})`);rg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=rg;g.fillRect(-50,-90,120,110)}
 const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r)};
 if(flyT>0||(air&&uk.jet)){const L=flyT>0?20+Math.sin(frame*.9)*5:9+Math.sin(frame*.9)*3;g.globalCompositeOperation='lighter';[-17,-11].forEach(x=>{const gr=g.createLinearGradient(0,-20,0,-20+L);gr.addColorStop(0,'rgba(180,240,255,.95)');gr.addColorStop(.5,'rgba(60,160,255,.6)');gr.addColorStop(1,'rgba(40,80,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x-3,-20);g.lineTo(x+3,-20);g.lineTo(x,-20+L);g.fill()});g.globalCompositeOperation='source-over'}
 const leg=(off,col)=>{const ph=p+off,hx=off?4:-3,hy=-18;let ta,sa;
  if(d.air||dead){ta=d.air?.5-(off?0:.3):.1;sa=ta-.7}else if(run){ta=Math.sin(ph)*.7;sa=ta-.3-.8*Math.max(0,Math.cos(ph))}else{ta=0;sa=0}
  const kx=hx+Math.sin(ta)*10,ky=hy+Math.cos(ta)*10,ox=kx+Math.sin(sa)*10,oy=ky+Math.cos(sa)*10;
  g.lineCap='round';g.strokeStyle=col;g.lineWidth=7;g.beginPath();g.moveTo(hx,hy);g.lineTo(kx,ky);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(kx,ky);g.lineTo(ox,oy);g.stroke();
  g.fillStyle=St;g.beginPath();g.arc(kx,ky,3.4,0,7);g.fill();g.fillStyle=Dk;g.beginPath();g.arc(kx,ky,1.4,0,7);g.fill();
  g.fillStyle=col;rr(ox-3,oy-3,15,6,2);g.fill();g.fillStyle=C;g.fillRect(ox+9,oy-1,3,2)};
 const arm=(off,col)=>{const sx=16,sy=-38;let a=run?Math.sin(p+off)*.9:air?.7:.1;if(fireT>0)a=1.5;
  const ex=sx+Math.sin(a)*10,ey=sy+Math.cos(a)*10,b=a+(fireT>0?0:.6),hx=ex+Math.sin(b)*9,hy=ey+Math.cos(b)*9;
  g.lineCap='round';g.strokeStyle=col;g.lineWidth=6;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();g.lineWidth=5;g.beginPath();g.moveTo(ex,ey);g.lineTo(hx,hy);g.stroke();
  g.fillStyle=St;g.beginPath();g.arc(ex,ey,3,0,7);g.fill();g.fillStyle=Dk;g.beginPath();g.arc(hx,hy,3.6,0,7);g.fill();if(fireT>0){g.fillStyle=Cg;g.beginPath();g.arc(hx+2,hy,2.4,0,7);g.fill()}};
 leg(Math.PI,Dk);g.translate(0,run?Math.sin(p*2)*1.2:0);arm(Math.PI,Dk);
 g.fillStyle=Dk;rr(-21,-46,11,24,3);g.fill();g.fillStyle=St;g.fillRect(-19,-42,7,2);g.fillRect(-19,-37,7,2);rr(-20,-24,5,4,1);g.fill();rr(-14,-24,5,4,1);g.fill();
 const tg=g.createLinearGradient(0,-48,0,-16);tg.addColorStop(0,A);tg.addColorStop(1,D);
 g.fillStyle=tg;rr(-12,-47,34,29,8);g.fill();g.strokeStyle=Dk;g.lineWidth=1.4;g.stroke();
 g.fillStyle=B;g.globalAlpha=.85;rr(-3,-43,21,18,5);g.fill();g.globalAlpha=1;g.lineWidth=1;g.stroke();
 const cg=g.createRadialGradient(7.5,-34,1,7.5,-34,12);cg.addColorStop(0,`rgba(${cs(S.c)},${.7+.3*pulse})`);cg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=cg;g.fillRect(-6,-46,28,24);
 g.fillStyle=Cg;g.beginPath();g.arc(7.5,-34,4.2,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(6.5,-35,1.4,0,7);g.fill();g.strokeStyle=Dk;g.lineWidth=1.2;g.beginPath();g.arc(7.5,-34,5.6,0,7);g.stroke();
 g.fillStyle=Dk;[[-9,-44],[19,-44],[-9,-21],[19,-21]].forEach(q=>{g.beginPath();g.arc(q[0],q[1],1.2,0,7);g.fill()});rr(-8,-20,26,6,2);g.fill();
 g.fillStyle=A;g.beginPath();g.arc(17,-41,7,0,7);g.fill();g.strokeStyle=Dk;g.lineWidth=1.2;g.stroke();
 if(form>=1){g.fillStyle=C;g.beginPath();g.moveTo(13,-46);g.lineTo(17,-55-form*2);g.lineTo(21,-46);g.fill()}
 if(form>=2){g.fillStyle=A;g.beginPath();g.arc(-9,-41,6,0,7);g.fill();g.stroke()}
 g.fillStyle=St;rr(9,-52,9,6,2);g.fill();
 const hg=g.createLinearGradient(0,-70,0,-48);hg.addColorStop(0,A);hg.addColorStop(1,D);g.fillStyle=hg;rr(3,-70,31,21,7);g.fill();g.strokeStyle=Dk;g.lineWidth=1.4;g.stroke();
 g.fillStyle=Dk;rr(12,-64,22,9,3);g.fill();
 if(dead){g.strokeStyle=`rgba(255,60,60,${((frame/4)|0)%2?1:.3})`;g.lineWidth=1.8;g.beginPath();g.moveTo(15,-63);g.lineTo(22,-56);g.moveTo(22,-63);g.lineTo(15,-56);g.stroke()}
 else{const vg=g.createRadialGradient(22,-59.5,1,22,-59.5,16+night*8);vg.addColorStop(0,`rgba(${cs(S.c)},${.5+night*.4})`);vg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=vg;g.fillRect(2,-80,44,40);g.fillStyle=Cg;rr(14,-62,17,5,2);g.fill();g.fillStyle='#fff';g.fillRect(14+((frame*.7)%14),-62,3,5)}
 g.fillStyle=Dk;rr(15,-51,14,3,1);g.fill();g.fillStyle=St;g.beginPath();g.arc(4,-59,4.2,0,7);g.fill();g.strokeStyle=Dk;g.lineWidth=1;g.stroke();
 g.strokeStyle=St;g.lineWidth=1.8;g.beginPath();g.moveTo(10,-70);g.quadraticCurveTo(6,-76,10,-81);g.stroke();g.fillStyle=((frame/20)|0)%2?'#ff4040':'#661111';g.beginPath();g.arc(10,-81,2.2,0,7);g.fill();
 if(form>=1){g.fillStyle=C;g.beginPath();g.moveTo(16,-70);g.lineTo(24,-76-form*3);g.lineTo(31,-70);g.fill()}
 if(fireT>0){const L=215,fl=Math.sin(frame*1.2)*1.5;g.globalCompositeOperation='lighter';const bg=g.createLinearGradient(30,0,30+L,0);bg.addColorStop(0,'rgba(150,240,255,.9)');bg.addColorStop(.8,'rgba(60,180,255,.5)');bg.addColorStop(1,'rgba(40,100,255,0)');g.fillStyle=bg;g.fillRect(30,-66,L,13+fl);g.fillStyle='rgba(255,255,255,.9)';g.fillRect(30,-61,L*.9,3);g.globalCompositeOperation='source-over'}
 arm(0,A);g.restore();
 g.save();g.translate(d.x+16,d.y);if(dead){g.translate(-14,0);g.rotate(-.5);g.translate(14,0)}else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.02,-.25,.3));g.translate(0,24)}g.scale(sc*(1+sq*.6)*(duck?1.18:1),sc*(1-sq)*(duck?.6:1));leg(0,A);g.restore()}
function drawDragon(){
 const d=dino,S=skinNow(),A=tint(S.a),D=tint(S.d),B=tint(S.b),C=tint(S.c),M=tint(mix(S.d,S.c,.25)),Bn=tint([232,222,196]),Bd=tint([150,135,110]);
 const dead=st==='over',duck=d.duck&&!d.air&&!dead,run=!d.air&&st==='run'&&!dead,air=d.air&&!dead,p=frame*(.25+speed*.012),sq=d.sq||0,sw=Math.sin(frame*.15)*3,fo=1+form*.07;
 const sh=1-Math.min(.6,(GY-d.y)/160);g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(d.x+16,GY+3,30*sh,4.5*sh,0,0,7);g.fill();
 g.save();g.translate(d.x+16,d.y);
 if(dead){g.translate(-20,0);g.rotate(-.5);g.translate(20,0)}
 else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.025,-.3,.35));g.translate(0,24)}
 const sc=.9+form*.08;g.scale(sc*(1+sq*.6),sc*(1-sq));
 if(form>=2||skin===3){const rg=g.createRadialGradient(10,-30,4,10,-30,60);rg.addColorStop(0,`rgba(${cs(S.c)},${.35+.1*Math.sin(frame*.1)})`);rg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=rg;g.fillRect(-55,-95,140,115)}
 const wing=far=>{const sx=6,sy=-42,k=Math.sin(frame*.4+(far?.5:0));
  const a1=air?-1.7+k*.5:dead?-2.7:-2.6+Math.sin(frame*.3+(far?.6:0))*.07,l1=(air?24:13)*fo,E=[sx+Math.cos(a1)*l1,sy+Math.sin(a1)*l1];
  const a2=a1-.3,l2=(air?28:14)*fo,Wr=[E[0]+Math.cos(a2)*l2,E[1]+Math.sin(a2)*l2];
  const fan=air?[.1,.55,1,1.45]:[.05,.2,.35,.5],fl=[38,42,36,28],ts=fan.map((fa,i)=>{const an=a2-fa,ln=fl[i]*fo*(air?1:.4);return[Wr[0]+Math.cos(an)*ln,Wr[1]+Math.sin(an)*ln]});
  g.fillStyle=far?D:M;g.beginPath();g.moveTo(sx,sy);g.lineTo(E[0],E[1]);g.lineTo(Wr[0],Wr[1]);g.lineTo(ts[0][0],ts[0][1]);
  for(let i=1;i<4;i++){const a=ts[i-1],b=ts[i];g.quadraticCurveTo((a[0]+b[0])/2*.8+Wr[0]*.2,(a[1]+b[1])/2*.8+Wr[1]*.2,b[0],b[1])}
  g.quadraticCurveTo((ts[3][0]+sx)/2*.85+sx*.1,(ts[3][1]+sy+14)/2*.8+sy*.1,sx-5,sy+14);g.closePath();g.fill();
  g.strokeStyle=far?D:A;g.lineCap='round';g.lineWidth=3.6;g.beginPath();g.moveTo(sx,sy);g.lineTo(E[0],E[1]);g.lineTo(Wr[0],Wr[1]);g.stroke();
  g.lineWidth=1.8;g.beginPath();ts.forEach(q=>{g.moveTo(Wr[0],Wr[1]);g.lineTo(q[0],q[1])});g.stroke();
  g.fillStyle=Bn;g.beginPath();g.moveTo(Wr[0]-1,Wr[1]-1);g.lineTo(Wr[0]+7,Wr[1]-8);g.lineTo(Wr[0]+3,Wr[1]+2);g.fill()};
 const leg=(off,col)=>{const ph=p+off,hx=off?5:-1,hy=-20;let ta,sa;
  if(d.air||dead){ta=d.air?.55-(off?0:.25):.1;sa=ta-.9}else if(run){ta=Math.sin(ph)*.75;sa=ta-.35-.85*Math.max(0,Math.cos(ph))}else{ta=0;sa=0}
  const kx=hx+Math.sin(ta)*11,ky=hy+Math.cos(ta)*11,ox=kx+Math.sin(sa)*11,oy=ky+Math.cos(sa)*11;
  g.lineCap='round';g.strokeStyle=col;g.lineWidth=12;g.beginPath();g.moveTo(hx,hy);g.lineTo(kx,ky);g.stroke();g.lineWidth=6.5;g.beginPath();g.moveTo(kx,ky);g.lineTo(ox,oy);g.stroke();
  g.fillStyle=col;g.beginPath();g.ellipse(hx+1,hy-1,9,10,0,0,7);g.fill();g.beginPath();g.ellipse(ox+3,oy-1,7.5,3.4,0,0,7);g.fill();
  g.fillStyle=Bn;for(let i=0;i<3;i++){g.beginPath();g.moveTo(ox+8,oy-3.5+i*2.4);g.lineTo(ox+14,oy-1+i*2.4);g.lineTo(ox+8,oy+i*2.4);g.fill()}};
 leg(Math.PI,D);
 g.save();if(duck){g.translate(0,-24);g.rotate(.95);g.translate(0,24)}
 wing(true);
 const tg=g.createLinearGradient(0,-66,0,-12);tg.addColorStop(0,A);tg.addColorStop(1,D);
 g.fillStyle=Bd;[[-4,-46],[3,-51],[10,-55],[17,-59],[23,-64]].forEach((q,i)=>{const z=4+form*1.5+i*.3;g.beginPath();g.moveTo(q[0]-z,q[1]+z*.8);g.lineTo(q[0]-z*.5,q[1]-z*2);g.lineTo(q[0]+z*.8,q[1]+z*.3);g.fill()});
 const tx=-56,ty=-18+sw*1.8;g.fillStyle=tg;g.beginPath();g.moveTo(-4,-44);g.bezierCurveTo(-22,-42,-34,-28+sw,tx,ty);g.bezierCurveTo(-36,-12+sw,-18,-10,-2,-14);g.fill();
 g.fillStyle=Bn;g.beginPath();g.moveTo(tx+3,ty+1);g.lineTo(tx-4,ty-9);g.lineTo(tx-12,ty+1);g.lineTo(tx-4,ty+10);g.closePath();g.fill();g.fillStyle=Bd;for(let i=1;i<4;i++){g.beginPath();g.moveTo(-14-i*10,-37+i*3+sw*i*.2);g.lineTo(-17-i*10,-45+i*4+sw*i*.2);g.lineTo(-8-i*10,-36+i*3+sw*i*.2);g.fill()}
 g.beginPath();g.moveTo(-8,-20);g.bezierCurveTo(-12,-40,-2,-48,8,-50);g.bezierCurveTo(14,-52,18,-58,24,-64);g.lineTo(30,-62);g.lineTo(40,-50);g.bezierCurveTo(40,-40,34,-30,28,-24);g.bezierCurveTo(22,-16,12,-13,4,-13);g.closePath();
 g.fillStyle=tg;g.fill();g.save();g.clip();
 g.fillStyle=B;g.beginPath();g.ellipse(30,-32,10,22,-.35,0,7);g.fill();g.beginPath();g.ellipse(16,-20,14,8,0,0,7);g.fill();
 g.strokeStyle=D;g.lineWidth=1.2;g.globalAlpha=.4;g.beginPath();for(let i=0;i<8;i++){g.moveTo(14+i*1.5,-14-i*5.2);g.lineTo(42,-18-i*5.2)}g.stroke();g.lineWidth=1;g.globalAlpha=.25;g.beginPath();for(let r=0;r<4;r++)for(let c=0;c<7;c++){const x=-6+c*6+(r%2)*3,y=-44+r*6;g.moveTo(x+3,y);g.arc(x,y,3,0,Math.PI)}g.stroke();g.globalAlpha=1;
 g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.ellipse(10,-44,13,4,-.4,0,7);g.fill();g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(8,-22,16,6,0,0,7);g.fill();g.restore();
 g.strokeStyle=D;g.lineWidth=1.3;g.stroke();
 const op=air||dead||fireT>0?7:2,hg=g.createLinearGradient(0,-76,30,-58);hg.addColorStop(0,Bn);hg.addColorStop(1,Bd);
 g.fillStyle=hg;g.beginPath();g.moveTo(31,-63);g.quadraticCurveTo(20,-78-form*3,-2,-74-form*3);g.quadraticCurveTo(16,-68,27,-58);g.fill();g.beginPath();g.moveTo(32,-58);g.quadraticCurveTo(22,-66,10,-64);g.quadraticCurveTo(20,-60,28,-54);g.fill();
 g.fillStyle=Bd;g.beginPath();g.moveTo(30,-52);g.lineTo(20,-49);g.lineTo(30,-46);g.fill();
 g.fillStyle=D;g.beginPath();g.moveTo(34,-49);g.lineTo(60,-48+op);g.quadraticCurveTo(62,-45+op,57,-43+op);g.lineTo(46,-40+op*.6);g.lineTo(36,-41);g.closePath();g.fill();
 g.fillStyle=Bd;g.beginPath();g.moveTo(42,-40+op*.5);g.lineTo(38,-33);g.lineTo(47,-39+op*.5);g.moveTo(34,-41);g.lineTo(30,-35);g.lineTo(40,-40);g.fill();
 g.fillStyle='#f4f0e0';[46,52,57].forEach(x=>{const yy=-49+(x-34)/26*(1+op);g.beginPath();g.moveTo(x-1.6,yy);g.lineTo(x,yy-4.5);g.lineTo(x+1.6,yy);g.fill()});
 const hg2=g.createLinearGradient(0,-68,0,-46);hg2.addColorStop(0,A);hg2.addColorStop(1,D);
 g.fillStyle=hg2;g.beginPath();g.moveTo(26,-60);g.bezierCurveTo(30,-67,40,-67,47,-63);g.bezierCurveTo(54,-60,60,-57,64,-53);g.bezierCurveTo(64,-50,60,-48.5,56,-49);g.lineTo(36,-49.5);g.bezierCurveTo(29,-50,25,-54,26,-60);g.fill();g.strokeStyle=D;g.lineWidth=1.2;g.stroke();
 g.fillStyle='#f4f0e0';[45,52,58].forEach(x=>{g.beginPath();g.moveTo(x-1.8,-49);g.lineTo(x,-44);g.lineTo(x+1.8,-49);g.fill()});
 g.strokeStyle=D;g.lineWidth=1.3;g.beginPath();g.moveTo(34,-53);g.lineTo(41,-49.5);g.moveTo(36,-55);g.lineTo(42,-52);g.stroke();
 g.fillStyle=D;g.beginPath();g.ellipse(61,-54.5,1.7,1,.5,0,7);g.fill();
 if(dead){g.strokeStyle='#111';g.lineWidth=2;g.beginPath();g.moveTo(37,-58);g.lineTo(43,-52);g.moveTo(43,-58);g.lineTo(37,-52);g.stroke()}
 else{const ER=11+night*10,eg=g.createRadialGradient(40,-55,1,40,-55,ER);eg.addColorStop(0,`rgba(${cs(S.c)},${.6+night*.4})`);eg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=eg;g.fillRect(40-ER,-55-ER,ER*2,ER*2);
  g.fillStyle=rgb(S.c);g.beginPath();g.ellipse(40,-55,3.7,2.4,.35,0,7);g.fill();g.fillStyle='#000';g.beginPath();g.ellipse(40.5,-55,.9,2.2,.35,0,7);g.fill();g.fillStyle='#fff';g.fillRect(38.6,-56.4,1,1)}
 g.fillStyle=D;g.beginPath();g.moveTo(32,-66);g.lineTo(52,-58);g.lineTo(49,-55.6);g.lineTo(33,-61.5);g.closePath();g.fill();
 if(air||fireT>0){const fl=Math.sin(frame*.8)*4,mx=62,my=-50+op*.4,fg=g.createLinearGradient(mx,0,mx+38,0);fg.addColorStop(0,'rgba(255,240,150,.95)');fg.addColorStop(.5,'rgba(255,130,30,.8)');fg.addColorStop(1,'rgba(255,60,10,0)');
  g.fillStyle=fg;g.beginPath();g.moveTo(mx,my-2);g.quadraticCurveTo(mx+16,my-12+fl*.5,mx+38+fl,my-4+fl*.3);g.quadraticCurveTo(mx+20,my+2,mx+38+fl,my+8-fl*.3);g.quadraticCurveTo(mx+16,my+10,mx,my+2);g.fill()}
 if(!duck){g.strokeStyle=D;g.lineWidth=4.5;g.lineCap='round';const ay=Math.sin(p)*2;g.beginPath();g.moveTo(22,-33);g.lineTo(28,-28+ay);g.lineTo(33,-27+ay);g.stroke();g.fillStyle=Bn;for(let i=0;i<3;i++){g.beginPath();g.moveTo(33,-29+ay+i*2);g.lineTo(38,-26+ay+i*2);g.lineTo(33,-26+ay+i*2);g.fill()}}
 wing(false);
 g.restore();leg(0,A);g.restore()}
function drawDinoV1(){
 const d=dino,S=skinNow(),A=tint(S.a),D=tint(S.d),B=tint(S.b),C=tint(S.c),M=tint(mix(S.d,S.c,.3));
 const dead=st==='over',duck=d.duck&&!d.air&&!dead,run=!d.air&&st==='run'&&!dead,p=frame*(.25+speed*.012),sq=d.sq||0,sw=Math.sin(frame*.15)*3;
 const sh=1-Math.min(.6,(GY-d.y)/160);g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(d.x+16,GY+3,28*sh,4*sh,0,0,7);g.fill();
 g.save();g.translate(d.x+16,d.y);
 if(dead){g.translate(-20,0);g.rotate(-.5);g.translate(20,0)}
 else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.025,-.3,.35));g.translate(0,24)}
 const sc=.9+form*.08;g.scale(sc*(1+sq*.6),sc*(1-sq));
 if(form>=2||skin===3){const rg=g.createRadialGradient(10,-30,4,10,-30,55);rg.addColorStop(0,`rgba(${cs(S.c)},${.35+.1*Math.sin(frame*.1)})`);rg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=rg;g.fillRect(-50,-90,130,110)}
 const wing=far=>{const sx=8,sy=-44;let a,len;
  if(dead){a=-2.9;len=24}else if(d.air){a=-1.9+Math.sin(frame*.4+(far?.5:0))*.75;len=46+form*4}else if(duck){a=-2.7;len=20}else{a=-2.45+Math.sin(frame*.3+(far?.6:0))*.12;len=26+form*4}
  const pt=(an,l)=>[sx+Math.cos(an)*l,sy+Math.sin(an)*l],t=pt(a,len),f=[pt(a+.55,len*.9),pt(a+1.1,len*.78),pt(a+1.6,len*.6)];
  g.fillStyle=far?D:M;g.beginPath();g.moveTo(sx,sy);g.lineTo(t[0],t[1]);let pr=t;f.forEach(q=>{g.quadraticCurveTo((pr[0]+q[0])/2*.85+sx*.15,(pr[1]+q[1])/2*.85+sy*.15,q[0],q[1]);pr=q});g.closePath();g.fill();
  g.strokeStyle=far?D:A;g.lineWidth=2;g.lineCap='round';g.beginPath();[t,...f].forEach(q=>{g.moveTo(sx,sy);g.lineTo(q[0],q[1])});g.stroke()};
 const leg=(off,col)=>{const ph=p+off,hx=off?5:-1,hy=-20;let ta,sa;
  if(d.air||dead){ta=d.air?.55-(off?0:.25):.1;sa=ta-.9}else if(run){ta=Math.sin(ph)*.75;sa=ta-.35-.85*Math.max(0,Math.cos(ph))}else{ta=0;sa=0}
  const kx=hx+Math.sin(ta)*11,ky=hy+Math.cos(ta)*11,ox=kx+Math.sin(sa)*11,oy=ky+Math.cos(sa)*11;
  g.lineCap='round';g.strokeStyle=col;g.lineWidth=10;g.beginPath();g.moveTo(hx,hy);g.lineTo(kx,ky);g.stroke();g.lineWidth=6;g.beginPath();g.moveTo(kx,ky);g.lineTo(ox,oy);g.stroke();
  g.fillStyle=col;g.beginPath();g.ellipse(ox+3,oy-1,7,3.2,0,0,7);g.fill();g.fillStyle='#e8e0cc';for(let i=0;i<3;i++){g.beginPath();g.moveTo(ox+8,oy-3+i*2);g.lineTo(ox+12,oy-1+i*2);g.lineTo(ox+8,oy+i*2);g.fill()}};
 leg(Math.PI,D);
 g.save();if(duck){g.translate(0,-24);g.rotate(.95);g.translate(0,24)}
 wing(true);
 const tg=g.createLinearGradient(0,-60,0,-12);tg.addColorStop(0,A);tg.addColorStop(1,D);
 const tx=-48,ty=-22+sw*1.6;g.fillStyle=tg;g.beginPath();g.moveTo(-4,-42);g.bezierCurveTo(-20,-40,-32,-28+sw,tx,ty);g.bezierCurveTo(-34,-14+sw,-18,-12,-2,-16);g.fill();
 g.fillStyle=C;g.beginPath();g.moveTo(tx+2,ty-1);g.lineTo(tx-11,ty-10);g.lineTo(tx-12,ty+6);g.fill();
 g.fillStyle=C;[[-8,-38],[-1,-46],[7,-51],[14,-56],[20,-60]].forEach((q,i)=>{const z=3.5+form*1.6+(i===4?0:.5);g.beginPath();g.moveTo(q[0]-z,q[1]+z*.6);g.lineTo(q[0]-z*.4,q[1]-z*1.8);g.lineTo(q[0]+z,q[1]+z*.2);g.fill()});
 g.beginPath();g.moveTo(-8,-20);g.bezierCurveTo(-10,-42,4,-50,16,-50);g.bezierCurveTo(18,-56,22,-62,30,-62);g.bezierCurveTo(40,-62,46,-58,50,-52);g.lineTo(50,-47);g.bezierCurveTo(46,-43,40,-43,34,-44);g.bezierCurveTo(30,-40,28,-34,24,-26);g.bezierCurveTo(20,-17,12,-13,4,-13);g.closePath();
 g.fillStyle=tg;g.fill();g.save();g.clip();
 g.fillStyle=B;g.beginPath();g.ellipse(18,-24,13,12,-.3,0,7);g.fill();g.strokeStyle=D;g.globalAlpha=.4;g.lineWidth=1.3;g.beginPath();for(let i=0;i<5;i++){g.moveTo(8,-14-i*4.5);g.lineTo(30,-18-i*4.5)}g.stroke();g.globalAlpha=1;
 g.fillStyle=D;g.globalAlpha=.25;for(let i=0;i<5;i++){g.beginPath();g.arc(-2+i*6,-40+i*1,3,0,7);g.fill();g.beginPath();g.arc(1+i*6,-33+i*1,3,0,7);g.fill()}g.globalAlpha=1;
 g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(6,-43,12,4,-.3,0,7);g.fill();g.restore();
 g.strokeStyle=D;g.lineWidth=1.2;g.stroke();
 const hz=tint([235,225,200]),hs=1+form*.25;g.fillStyle=hz;g.beginPath();g.moveTo(27,-60);g.quadraticCurveTo(18,-70*hs+4,6,-66*hs);g.quadraticCurveTo(16,-62,22,-55);g.fill();g.beginPath();g.moveTo(33,-61);g.quadraticCurveTo(28,-72*hs,18,-74*hs);g.quadraticCurveTo(26,-66,30,-58);g.fill();
 g.fillStyle=D;g.beginPath();g.moveTo(34,-60);g.lineTo(46,-58);g.lineTo(40,-55);g.fill();
 if(dead){g.strokeStyle='#222';g.lineWidth=1.8;g.beginPath();g.moveTo(35.5,-56.5);g.lineTo(41,-51.5);g.moveTo(41,-56.5);g.lineTo(35.5,-51.5);g.stroke()}
 else{g.fillStyle=C;g.beginPath();g.ellipse(38.5,-54,3.8,3.3,0,0,7);g.fill();g.fillStyle='#111';g.fillRect(38.1,-57,1.5,6);g.fillStyle='#fff';g.fillRect(36.5,-55.5,1,1)}
 g.fillStyle=D;g.beginPath();g.arc(47,-52,1.1,0,7);g.fill();
 const op=(d.air||dead)?3:0;g.strokeStyle='#1a1a1a';g.lineWidth=1.3;g.beginPath();g.moveTo(49.5,-47);g.lineTo(36,-46+op);g.stroke();
 g.fillStyle='#fff';g.beginPath();g.moveTo(44,-47);g.lineTo(45,-44.5+op*.6);g.lineTo(46.5,-47);g.moveTo(40,-46.5);g.lineTo(41,-44+op*.6);g.lineTo(42.5,-46.5);g.fill();
 if(d.air&&!dead){const fl=Math.sin(frame*.8)*3;g.fillStyle='rgba(255,120,30,.85)';g.beginPath();g.moveTo(50,-48);g.quadraticCurveTo(58,-54,68+fl,-46);g.quadraticCurveTo(58,-40,50,-45);g.fill();g.fillStyle='rgba(255,230,120,.9)';g.beginPath();g.moveTo(50,-47.5);g.quadraticCurveTo(56,-50,62+fl*.6,-46.5);g.quadraticCurveTo(56,-43,50,-45.5);g.fill()}
 if(!duck){g.strokeStyle=D;g.lineWidth=3.5;g.lineCap='round';g.beginPath();g.moveTo(21,-34);g.lineTo(27,-30+Math.sin(p)*2);g.stroke()}
 wing(false);
 g.restore();leg(0,A);g.restore()}
function drawDinoRex(){
 const d=dino,S=skinNow(),A=tint(S.a),D=tint(S.d),B=tint(S.b),C=tint(S.c);
 const dead=st==='over',duck=d.duck&&!d.air&&!dead,run=!d.air&&st==='run'&&!dead,p=frame*(.25+speed*.012),sq=d.sq||0,sw=Math.sin(frame*.15)*3;
 const sh=1-Math.min(.6,(GY-d.y)/160);g.fillStyle='rgba(0,0,0,.22)';g.beginPath();g.ellipse(d.x+16,GY+3,28*sh,4*sh,0,0,7);g.fill();
 g.save();g.translate(d.x+16,d.y);
 if(dead){g.translate(-20,0);g.rotate(-.5);g.translate(20,0)}
 else if(d.air){g.translate(0,-24);g.rotate(cl(d.vy*.025,-.3,.35));g.translate(0,24)}
 const sc=.9+form*.08;g.scale(sc*(1+sq*.6),sc*(1-sq));
 if(form>=2||skin===3){const rg=g.createRadialGradient(10,-30,4,10,-30,50);rg.addColorStop(0,`rgba(${cs(S.c)},${.35+.1*Math.sin(frame*.1)})`);rg.addColorStop(1,`rgba(${cs(S.c)},0)`);g.fillStyle=rg;g.fillRect(-50,-90,120,110)}
 const leg=(off,col)=>{const ph=p+off,hx=off?5:-1,hy=-20;let ta,sa;
  if(d.air||dead){ta=d.air?.55-(off?0:.25):.1;sa=ta-.9}else if(run){ta=Math.sin(ph)*.75;sa=ta-.35-.85*Math.max(0,Math.cos(ph))}else{ta=0;sa=0}
  const kx=hx+Math.sin(ta)*11,ky=hy+Math.cos(ta)*11,ox=kx+Math.sin(sa)*11,oy=ky+Math.cos(sa)*11;
  g.lineCap='round';g.strokeStyle=col;g.lineWidth=10;g.beginPath();g.moveTo(hx,hy);g.lineTo(kx,ky);g.stroke();
  g.lineWidth=6;g.beginPath();g.moveTo(kx,ky);g.lineTo(ox,oy);g.stroke();
  g.fillStyle=col;g.beginPath();g.ellipse(ox+3,oy-1,7,3.2,0,0,7);g.fill();g.fillStyle='#eee';for(let i=0;i<3;i++){g.beginPath();g.moveTo(ox+8+i*0,oy-3+i*2);g.lineTo(ox+11,oy-1+i*2);g.lineTo(ox+8,oy+i*2);g.fill()}};
 leg(Math.PI,D);
 g.save();if(duck){g.translate(0,-24);g.rotate(.95);g.translate(0,24)}
 const tg=g.createLinearGradient(0,-60,0,-12);tg.addColorStop(0,A);tg.addColorStop(1,D);
 g.fillStyle=tg;g.beginPath();g.moveTo(-4,-42);g.bezierCurveTo(-20,-40,-32,-28+sw,-48,-22+sw*1.6);g.bezierCurveTo(-34,-14+sw,-18,-12,-2,-16);g.fill();
 if(form>=1){g.fillStyle=C;const n=form>=2?7:4;for(let i=0;i<n;i++){const t=i/(n-1),x=-6+t*22,y=-40-8*t;g.beginPath();g.moveTo(x-3.5,y+3);g.lineTo(x,y-7-(form>=2?5:0));g.lineTo(x+3.5,y+3);g.fill()}}
 g.beginPath();g.moveTo(-8,-20);g.bezierCurveTo(-10,-42,4,-50,16,-50);g.bezierCurveTo(18,-56,22,-61,30,-61);g.bezierCurveTo(40,-61,46,-57,49,-51);g.lineTo(49,-47);g.bezierCurveTo(46,-43,40,-43,34,-44);g.bezierCurveTo(30,-40,28,-34,24,-26);g.bezierCurveTo(20,-17,12,-13,4,-13);g.closePath();
 g.fillStyle=tg;g.fill();g.save();g.clip();
 g.fillStyle=B;g.beginPath();g.ellipse(18,-24,13,10,-.3,0,7);g.fill();
 g.fillStyle=D;g.globalAlpha=.3;for(let i=0;i<4;i++)g.fillRect(-4+i*6,-47+i*3,3,11);g.globalAlpha=1;
 g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.ellipse(6,-43,12,4,-.3,0,7);g.fill();g.restore();
 g.strokeStyle=D;g.lineWidth=1.2;g.stroke();
 if(form>=2){g.fillStyle=C;g.beginPath();g.moveTo(29,-60);g.lineTo(34,-71);g.lineTo(36,-59);g.fill()}
 if(dead){g.strokeStyle='#222';g.lineWidth=1.8;g.beginPath();g.moveTo(35.5,-56.5);g.lineTo(41,-51.5);g.moveTo(41,-56.5);g.lineTo(35.5,-51.5);g.stroke()}
 else{g.fillStyle='#fff';g.beginPath();g.ellipse(38,-54,3.8,3.3,0,0,7);g.fill();g.fillStyle=C;g.beginPath();g.arc(38.8,-54,2.2,0,7);g.fill();g.fillStyle='#111';g.beginPath();g.arc(39.3,-54,1.1,0,7);g.fill();g.fillStyle='#fff';g.fillRect(39.6,-55.3,1,1)}
 g.strokeStyle=D;g.lineWidth=2;g.beginPath();g.moveTo(33,-58.5);g.lineTo(42,-57);g.stroke();
 g.fillStyle=D;g.beginPath();g.arc(46.5,-52,1.1,0,7);g.fill();
 const op=(d.air||dead)?3:0;g.strokeStyle='#1a1a1a';g.lineWidth=1.3;g.beginPath();g.moveTo(48.5,-47);g.lineTo(36,-46+op);g.stroke();
 g.fillStyle='#fff';g.beginPath();g.moveTo(44,-47);g.lineTo(45,-44.5+op*.6);g.lineTo(46.5,-47);g.moveTo(40,-46.5);g.lineTo(41,-44+op*.6);g.lineTo(42.5,-46.5);g.fill();
 if(!duck){g.strokeStyle=D;g.lineWidth=3.5;g.lineCap='round';g.beginPath();g.moveTo(21,-34);g.lineTo(27,-30+Math.sin(p)*2);g.stroke();g.fillStyle='#eee';g.fillRect(27,-31+Math.sin(p)*2,3,2)}
 g.restore();leg(0,A);g.restore()}
function drawDinoOld(){
 const d=dino,x=d.x,y=d.y,c=tint([70,190,110]),dk=tint([40,140,80]),run=!d.air&&st==='run',leg=run?Math.floor(frame/4)%2:0;
 g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(x+24,GY+3,22-(d.air?(GY-y)*.1:0),4,0,0,7);g.fill();
 const duck=d.duck&&!d.air;g.fillStyle=c;
 if(!duck){
  g.beginPath();g.moveTo(x+4,y-26);g.lineTo(x-14,y-14);g.lineTo(x+6,y-20);g.fill();
  g.beginPath();g.roundRect(x+2,y-38,32,26,8);g.fill();
  g.beginPath();g.roundRect(x+20,y-54,26,20,7);g.fill();
  g.fillStyle=tint([235,245,235]);g.fillRect(x+10,y-24,20,10);
  g.fillStyle=dk;g.fillRect(x+30,y-34,8,4);g.fillRect(x+30,y-45,0,0);
  g.fillStyle='#fff';g.fillRect(x+34,y-49,7,7);g.fillStyle='#111';g.fillRect(x+37,y-47,4,4);
  g.fillStyle=dk;g.fillRect(x+42,y-40,4,2);
  g.fillStyle=c;g.fillRect(x+14,y-12-0,8,12-(leg?0:4));g.fillRect(x+26,y-12,8,12-(leg?4:0));
  g.fillStyle=dk;g.fillRect(x+14,y-3-(leg?0:4),11,3);g.fillRect(x+26,y-3-(leg?4:0),11,3)
 }else{
  g.beginPath();g.moveTo(x+2,y-14);g.lineTo(x-14,y-8);g.lineTo(x+4,y-8);g.fill();
  g.beginPath();g.roundRect(x,y-24,40,16,7);g.fill();
  g.beginPath();g.roundRect(x+30,y-28,24,16,6);g.fill();
  g.fillStyle='#fff';g.fillRect(x+40,y-25,6,6);g.fillStyle='#111';g.fillRect(x+43,y-23,3,3);
  g.fillStyle=c;g.fillRect(x+10,y-8,7,8-(leg?0:3));g.fillRect(x+24,y-8,7,8-(leg?3:0))}
 if(st==='over'){g.fillStyle='#fff';g.fillRect(x+34,y-49,7,7);g.strokeStyle='#d22';g.lineWidth=2;g.beginPath();g.moveTo(x+35,y-48);g.lineTo(x+40,y-43);g.moveTo(x+40,y-48);g.lineTo(x+35,y-43);g.stroke()}}
function drawParts(){for(const p of parts){
 if(p.k==='rain'){g.strokeStyle='rgba(160,200,255,.7)';g.lineWidth=1.2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+p.vx*.8,p.y+p.vy*.8);g.stroke()}
 else if(p.k==='petal'){g.fillStyle='#ffb7d0';g.beginPath();g.ellipse(p.x,p.y,p.r,p.r*.6,p.y*.05,0,7);g.fill()}
 else if(p.k==='leaf'){g.fillStyle=['#d9731f','#b3411a','#e0a020'][(p.x|0)%3];g.save();g.translate(p.x,p.y);g.rotate(p.a);g.beginPath();g.ellipse(0,0,p.r,p.r*.5,0,0,7);g.fill();g.restore()}
 else if(p.k==='snow'){g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}
 else{g.fillStyle='rgba(255,230,150,.35)';g.beginPath();g.arc(p.x,p.y,p.r+Math.sin(frame*.2)*1.5,0,7);g.fill()}}
 const s=SEA[((score/450)|0)%4];
 if(s==='summer'){g.fillStyle=`rgba(255,200,80,${.07*(1-night)})`;g.fillRect(0,0,W,H)}
 if(s==='spring'&&parts.some(p=>p.k==='rain')){g.fillStyle='rgba(60,80,120,.08)';g.fillRect(0,0,W,H)}
 if(night>0){g.fillStyle=`rgba(5,10,40,${night*.18})`;g.fillRect(0,0,W,H)}}
function hud(){
 g.font='bold 20px ui-monospace,Menlo,monospace';g.textAlign='right';
 const dark=night>.5||SEA[((score/450)|0)%4]==='summer'&&false;
 g.fillStyle=night>.45?'#f2f2f2':'#2a2a2a';
 const sc=String(score|0).padStart(5,'0');
 if(flashT>0&&((flashT/4)|0)%2){g.globalAlpha=.2}
 g.fillText(sc,W-16,30);g.globalAlpha=1;g.font='14px ui-monospace,Menlo,monospace';g.globalAlpha=.7;g.fillText('HI '+String(hi|0).padStart(5,'0'),W-16,50);g.globalAlpha=1;
 g.textAlign='left';g.font='600 14px system-ui,sans-serif';
 const sea=P[SEA[((score/450)|0)%4]].n,tm=night<.25?'Siang':night<.7?'Senja':'Malam';
 g.fillText(sea+' · '+tm+(night>.5?' 🌙':' ☀️'),16,28);
 g.fillText('Kecepatan: '+(speed/6*100|0)+'%',16,48);
 if(flashT>0)flashT--;
 if(st!=='run'||paused){g.textAlign='center';g.fillStyle='rgba(0,0,0,.45)';g.fillRect(0,0,W,H);g.fillStyle='#fff';
  g.font='bold 34px system-ui,sans-serif';g.fillText(paused?'JEDA':st==='over'?'GAME OVER':'ROBOT RUN: 4 SEASONS',W/2,120);
  g.font='16px system-ui,sans-serif';g.fillText(st==='over'?`Skor ${score|0} · Spasi / tap untuk main lagi`:paused?'Tap / P untuk lanjut':'Spasi / tap untuk mulai',W/2,155);drawMenuExtra()}}
function loop(t){g.setTransform(DPR,0,0,DPR,0,0);if(h2){h2.setTransform(1,0,0,1,0,0);h2.clearRect(0,0,cx2.width,cx2.height)}
 const f=cl((t-last)/16.67,0,3);last=t;
 if(st==='run'&&!paused){if(slowT>0)slowT-=f;if(evoAnim>0)evoAnim-=f;update(f*(slowT>0?.55:1)*(evoAnim>45?.3:1))}else if(st==='over')fxStep(f);else if(st==='ready'){frame+=f;gx=(gx+2*f)%40;hx+=.5*f;clouds.forEach(c=>{c.x-=.1*f;if(c.x<-80)c.x=W+60})}
 g.save();if(shake>.3)g.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);ruinedSky();ruinedGround();OL=2;(obs||[]).forEach(cartoonObstacle);if(!dino)dino={x:60,y:GY,vy:0,duck:false,air:false};cartoonItems();OL=2;cartoonBoss();cartoonRobot();OL=0;drawCannon();drawFx();drawParts();g.restore();hud();
 requestAnimationFrame(loop)}

// Grafis kota, robot, dan rintangan
/*
 * Original, asset-free city backdrop for Robot Run's 900 x 300 logical canvas.
 * Load as a classic script and call cartoonSky() / cartoonGround() in place
 * of sky() / ground(). The game supplies g, W, H, GY, distance and night.
 * The existing game-loop transform (including its pixel-resolution scaling and
 * camera shake) is deliberately left intact.
 */
const cartoonCityBackdrop = (() => {
  const clamp01 = n => Math.max(0, Math.min(1, n));
  const mod = (n, m) => ((n % m) + m) % m;
  const colour = (day, dark, amount) => {
    const t = clamp01(amount);
    return `rgb(${day.map((v, i) => Math.round(v + (dark[i] - v) * t)).join(',')})`;
  };
  const pick = (a, i) => a[mod(i, a.length)];

  // A stable integer hash makes neighbouring blocks different without random
  // numbers, frame-to-frame jitter, or a seam when a strip wraps around.
  const hash = n => {
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return (n ^ (n >>> 16)) >>> 0;
  };

  function shape(fill, stroke, width, draw) {
    g.beginPath();
    draw();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function line(colour, width, draw) {
    shape(null, colour, width, draw);
  }
  function rect(x, y, w, h, fill, stroke, width) {
    shape(fill, stroke, width || 2, () => g.rect(x, y, w, h));
  }
  function circle(x, y, r, fill, stroke, width) {
    shape(fill, stroke, width || 2, () => g.arc(x, y, r, 0, Math.PI * 2));
  }
  function cloud(x, y, s, n) {
    const fill = colour([255, 251, 232], [132, 156, 185], n * .8);
    const edge = colour([143, 195, 206], [78, 100, 139], n);
    shape(fill, edge, 2.5, () => {
      g.moveTo(x - 35*s, y + 9*s);
      g.bezierCurveTo(x - 48*s, y + 8*s, x - 46*s, y - 9*s, x - 31*s, y - 10*s);
      g.bezierCurveTo(x - 28*s, y - 26*s, x - 8*s, y - 28*s, x + 1*s, y - 15*s);
      g.bezierCurveTo(x + 14*s, y - 27*s, x + 33*s, y - 17*s, x + 31*s, y - 6*s);
      g.bezierCurveTo(x + 47*s, y - 7*s, x + 48*s, y + 10*s, x + 32*s, y + 10*s);
      g.closePath();
    });
    line(colour([222, 236, 225], [107, 132, 166], n), 2, () => {
      g.moveTo(x - 24*s, y + 3*s); g.lineTo(x + 25*s, y + 3*s);
    });
  }

  function distantBuilding(x, i, n) {
    const seed = hash(i + 827), w = 70;
    const h = 54 + (seed % 5) * 13;
    const y = GY - h - 19;
    const walls = [[177, 210, 209], [180, 202, 219], [205, 205, 216], [197, 218, 204]];
    const wall = colour(pick(walls, seed >>> 4), [75, 99, 135], n * .88);
    const edge = colour([130, 178, 185], [66, 83, 119], n);
    rect(x + 3, y, w - 7, GY - y, wall, edge, 2);
    rect(x, y - 5, w - 1, 7, colour([215, 225, 210], [99, 119, 149], n), edge, 2);
    if (seed & 1) rect(x + 23, y - 13, 25, 8, wall, edge, 2);
    const window = colour([224, 238, 222], [153, 174, 185], n * .8);
    for (let row = 0; row < Math.floor((h - 8) / 18); row++) {
      for (let col = 0; col < 3; col++) {
        g.fillStyle = window; g.fillRect(x + 12 + col * 19, y + 12 + row * 18, 9, 10);
      }
    }
  }

  function building(x, i, n) {
    const seed = hash(i + 19031), w = 102, bottom = GY - 10;
    const height = 75 + (seed % 5) * 12;
    const y = bottom - height;
    // Pastel facades stay lighter and less saturated than gameplay hazards.
    const walls = [[246, 188, 166], [244, 213, 154], [167, 216, 207],
                   [206, 190, 220], [245, 198, 179], [183, 216, 224]];
    const ink = colour([113, 139, 146], [66, 78, 111], n * .85);
    const wall = colour(pick(walls, seed >>> 5), [109, 125, 157], n * .78);
    const trim = colour([255, 239, 205], [151, 163, 179], n * .8);
    const pane = colour([194, 226, 224], [105, 143, 171], n * .8);
    const roof = colour([220, 146, 132], [103, 103, 139], n * .8);

    rect(x + 5, y, w - 10, bottom - y, wall, ink, 3);
    // Offset roof ledge and little chimney add a chunky hand-drawn silhouette.
    if (seed & 2) rect(x + 70, y - 14, 13, 14, trim, ink, 2.5);
    shape(roof, ink, 3, () => {
      g.moveTo(x, y + 2); g.lineTo(x + 8, y - 8);
      g.lineTo(x + w - 8, y - 8); g.lineTo(x + w, y + 2); g.closePath();
    });
    line(trim, 2, () => { g.moveTo(x + 10, y - 3); g.lineTo(x + w - 12, y - 3); });

    const rows = Math.max(1, Math.floor((height - 36) / 25));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 3; c++) {
        const wx = x + 16 + c * 26, wy = y + 11 + r * 25;
        rect(wx, wy, 16, 16, trim, ink, 2);
        rect(wx + 3, wy + 3, 10, 10, pane, null);
        line(colour([239, 247, 230], [163, 182, 194], n), 1.5, () => {
          g.moveTo(wx + 5, wy + 5); g.lineTo(wx + 9, wy + 5);
        });
      }
    }
    // A simple shopfront, set back from the platform and without text.
    const awningY = bottom - 25;
    rect(x + 12, awningY + 3, w - 24, 22, pane, ink, 2);
    rect(x + 8, awningY, w - 16, 7, trim, ink, 2);
    const stripe = colour([235, 153, 139], [133, 119, 149], n * .8);
    for (let j = 0; j < 4; j++) {
      g.fillStyle = stripe; g.fillRect(x + 13 + j * 20, awningY + 1, 9, 5);
    }
    line(ink, 2, () => { g.moveTo(x + 51, awningY + 8); g.lineTo(x + 51, bottom); });
  }

  function sky() {
    const n = clamp01(night), travel = distance;
    g.save();
    try {
      g.lineJoin = 'round'; g.lineCap = 'round';
      // Flat bands work with the game's intentionally overridden gradient API.
      const top = [105, 205, 235], horizon = [220, 243, 221];
      const nightTop = [40, 70, 119], nightHorizon = [121, 150, 177];
      for (let j = 0; j < 12; j++) {
        const t = j / 11;
        const day = top.map((v, k) => v + (horizon[k] - v) * t);
        const dark = nightTop.map((v, k) => v + (nightHorizon[k] - v) * t);
        g.fillStyle = colour(day, dark, n);
        g.fillRect(0, j * GY / 12, W, GY / 12 + 1);
      }
      // Sun/moon and clouds are anchored to world distance, never score.
      const celestialX = 730 - mod(travel * .025, 1100);
      const sunY = 48;
      circle(celestialX, sunY, 24, colour([255, 225, 121], [223, 231, 218], n),
        colour([235, 185, 104], [157, 176, 190], n), 3);
      circle(celestialX - 7, sunY - 7, 5, colour([255, 239, 176], [238, 242, 227], n), null);
      if (n > 0) {
        g.globalAlpha = n * .75;
        for (let i = 0; i < 22; i++) {
          const s = hash(i + 392);
          const x = mod((s % 1000) - travel * .012, W + 30) - 15;
          const y = 12 + ((s >>> 10) % 105);
          g.fillStyle = '#fff5cf'; g.fillRect(x, y, 2, 2);
        }
        g.globalAlpha = 1;
      }
      for (let i = -1; i <= Math.ceil(W / 250) + 1; i++) {
        const x = i * 250 - mod(travel * .08, 250);
        cloud(x + 90, 56 + mod(i, 3) * 16, .65 + mod(i, 2) * .16, n);
      }
      // Independent tiled world-coordinate strips give seamless parallax in
      // either direction and preserve each building's identity at tile edges.
      const farStep = 70, farPos = travel * .18;
      const farFirst = Math.floor(farPos / farStep) - 1;
      const farLast = Math.floor((farPos + W) / farStep) + 1;
      for (let i = farFirst; i <= farLast; i++) distantBuilding(i * farStep - farPos, i, n);
      const nearStep = 100, nearPos = travel * .36;
      const nearFirst = Math.floor(nearPos / nearStep) - 1;
      const nearLast = Math.floor((nearPos + W) / nearStep) + 1;
      for (let i = nearFirst; i <= nearLast; i++) building(i * nearStep - nearPos, i, n);

      // A quiet pale sidewalk behind the action keeps obstacles readable.
      g.fillStyle = colour([218, 226, 200], [130, 151, 166], n * .8);
      g.fillRect(0, GY - 11, W, 11);
      line(colour([166, 185, 169], [94, 115, 137], n), 2, () => {
        g.moveTo(0, GY - 10); g.lineTo(W, GY - 10);
      });
    } finally { g.restore(); }
  }

  function ground() {
    const n = clamp01(night), travel = distance;
    g.save();
    try {
      g.lineJoin = 'round'; g.lineCap = 'round';
      // The top edge is exactly the game's collision baseline, GY = 240.
      g.fillStyle = colour([87, 114, 133], [54, 68, 94], n * .8);
      g.fillRect(0, GY, W, H - GY);
      g.fillStyle = colour([119, 144, 152], [74, 91, 113], n * .8);
      g.fillRect(0, GY, W, 8);
      g.fillStyle = colour([53, 76, 91], [39, 49, 69], n * .8);
      g.fillRect(0, GY, W, 3);
      g.fillStyle = colour([174, 190, 177], [103, 124, 139], n * .8);
      g.fillRect(0, GY + 4, W, 2);
      // Subtle curb joints and road markings move at the gameplay speed.
      const curbOffset = mod(travel, 80);
      g.fillStyle = colour([83, 109, 121], [58, 73, 94], n * .8);
      for (let x = -curbOffset; x < W; x += 80) g.fillRect(x, GY + 3, 2, 5);
      const dashOffset = mod(travel, 120);
      g.fillStyle = colour([234, 221, 170], [150, 158, 159], n * .8);
      for (let x = -dashOffset - 60; x < W; x += 120) {
        g.fillRect(x, GY + 35, 56, 4);
        g.fillStyle = colour([103, 126, 138], [69, 83, 103], n * .8);
        g.fillRect(x + 10, GY + 48, 22, 2);
        g.fillStyle = colour([234, 221, 170], [150, 158, 159], n * .8);
      }
      g.fillStyle = colour([72, 96, 112], [48, 61, 82], n * .8);
      g.fillRect(0, H - 4, W, 4);
    } finally { g.restore(); }
  }
  return { sky, ground };
})();

function cartoonSky() { cartoonCityBackdrop.sky(); }
function cartoonGround() { cartoonCityBackdrop.ground(); }

// Original hand-drawn arcade artwork; all positions follow the existing game state.
function cartoonShape(x,y,w,h,r,fill,stroke='#24344e',line=3){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(line){g.lineWidth=line;g.strokeStyle=stroke;g.stroke()}}
function cartoonOval(x,y,rx,ry,fill,stroke='#24344e',line=3){g.beginPath();g.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(line){g.lineWidth=line;g.strokeStyle=stroke;g.stroke()}}
function cartoonPath(points,fill,stroke='#24344e',line=3){g.beginPath();points.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();if(line){g.lineWidth=line;g.strokeStyle=stroke;g.stroke()}}
function cartoonRobot(){
 const oldOL=OL;OL=0;g.save();g.lineJoin='round';g.lineCap='round';
 const d=dino,S=skinNow(),x=d.x+17,y=d.y,duck=d.duck&&!d.air,dead=st==='over';
 const running=st==='run'&&!paused&&!d.air&&!dead,step=running?Math.sin(frame*.24):0,bob=running?Math.sin(frame*.48)*1.1:0;
 const ink='#1b3041',deep='#142837',metal='#b9d0d4',bright='#e8ffff';
 const main=rgb(S.a), dark=rgb(S.d), light=rgb(mix(S.a,[255,255,255],.50)), accent=rgb(S.c);
 const grad=(x1,y1,x2,y2,a,b)=>{const gr=g.createLinearGradient(x1,y1,x2,y2);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr};
 const line=(pts,color,width)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.strokeStyle=color;g.lineWidth=width;g.stroke()};
 const round=(x,y,w,h,r,fill,l=2.5)=>cartoonShape(x,y,w,h,r,fill,ink,l);
 const oval=(x,y,rx,ry,fill,l=2)=>cartoonOval(x,y,rx,ry,fill,ink,l);
 const poly=(p,fill,l=2.5)=>cartoonPath(p,fill,ink,l);
 // Shadow remains at the collision plane, independent of jump height.
 cartoonOval(x,GY+3,23*Math.max(.5,1-(GY-y)/250),4,'rgba(24,43,54,.20)','transparent',0);
 g.translate(x,y+bob);if(dead)g.rotate(-.38);else if(duck)g.scale(1.14,.65);else if(d.air)g.rotate(Math.max(-.12,Math.min(.12,d.vy*.012)));
 // Rear jet unit, no moving parts alter the collision box.
 round(-22,-37,13,22,5,grad(-22,-37,-11,-15,'#91aeb5','#476b79'),2.5);
 round(-23,-35,4,14,2,deep,1.4);round(-22,-20,12,7,3,'#668b95',2);
 if(flyT>0&&!dead){const flick=2+Math.sin(frame*.7)*2;poly([[-22,-15],[-11,-15],[-14,5+flick],[-17,-2],[-20,5+flick]],'#69def3',2);poly([[-19,-14],[-14,-14],[-16,-2]],'#f5ffff',0)}
 // Striding legs are articulated below a compact armor silhouette.
 const leg=(dx,offset,far)=>{g.save();g.translate(dx,offset);round(-5,-18,11,12,4,far?dark:main,2);round(-7,-9,16,8,4,grad(-7,-9,5,-1,far?dark:light,far?'#345363':main),2.5);line([[-4,-6],[4,-6]],bright,1);g.restore()};
 leg(-6,step*3.5,true);
 // Main torso: beveled chest armor, collar and energy core.
 poly([[-16,-40],[-8,-44],[10,-44],[18,-38],[15,-19],[9,-13],[-10,-13],[-16,-20]],grad(-12,-44,14,-14,light,dark));
 poly([[-12,-38],[-6,-42],[9,-42],[14,-38],[11,-25],[6,-20],[-7,-20],[-12,-25]],grad(-10,-40,12,-22,'#e5f4e9',main),1.8);
 round(-8,-38,17,12,4,'#294d57',1.8);oval(.5,-32,5.3,5.3,accent,1.8);oval(.5,-32,2.8,2.8,'#f4fff9',0);line([[-9,-16],[10,-16]],'#0e2835',1.5);
 // Back arm and segmented shoulder.
 g.save();g.translate(-17,-35+step*1.5);g.rotate(-.16+step*.18);round(-6,-4,10,17,4,grad(-6,-4,4,13,metal,'#5a7c83'),2);round(-7,7,11,9,4,main,2);g.restore();
 // Helmet: curved shell with tapered cheek and a long glass visor.
 poly([[-19,-60],[-16,-69],[-9,-73],[10,-73],[20,-68],[23,-59],[21,-49],[16,-44],[-12,-44],[-19,-49]],grad(-15,-72,19,-44,light,main));
 poly([[-15,-66],[-9,-70],[9,-70],[16,-67],[12,-64],[-11,-64]],'rgba(242,255,251,.6)',0);
 poly([[-9,-61],[-5,-65],[14,-65],[20,-61],[20,-54],[15,-49],[-5,-49],[-9,-53]],grad(-7,-65,18,-49,'#315d68','#102d3b'),1.8);
 // Two light bars read clearly even on small screens.
 round(0,-59,5,4,1.5,dead?'#ff8e8e':'#a4fff1',0);round(10,-59,5,4,1.5,dead?'#ff8e8e':'#a4fff1',0);
 line([[-4,-63],[8,-63]],'rgba(220,255,255,.65)',1.3);line([[-5,-46],[11,-46]],dark,1.5);
 // Helmet fins and trim become more elaborate at each evolution stage.
 poly([[-20,-59],[-23,-62],[-21,-53],[-18,-51]],dark,2);round(-20,-58,5,6,2,accent,1.5);
 if(form>=1){poly([[2,-73],[5,-79],[10,-73]],accent,2);line([[-12,-68],[-7,-70]],'#fff',1.2)}
 if(form>=2){poly([[-12,-71],[-16,-78],[-6,-73]],metal,2);round(14,-70,6,4,2,accent,1)}
 if(armor<3){line([[-14,-34],[-10,-31],[-12,-27]],'#22424e',1.4);if(armor<2)line([[14,-68],[11,-65],[14,-63]],'#22424e',1.4)}
 // Near arm and boot swing opposite the far leg.
 g.save();g.translate(14,-35-step*1.5);g.rotate(.18-step*.22);oval(0,0,6,5,light,2);round(-3,2,10,14,4,grad(-2,2,6,15,main,dark),2);round(-4,11,11,7,3,'#a5c4c4',2);line([[-1,13],[3,13]],bright,1);g.restore();
 leg(8,-step*3.5,false);
 // The existing laser hit test starts near this visor; only artwork is changed.
 if(fireT>0){round(19,-59,170,6,3,'#63e8fb',2);cartoonShape(20,-57,155,2,1,'#f4ffff','transparent',0)}
 g.restore();OL=oldOL;
}
function cartoonObstacle(o){
 const oldOL=OL;OL=0;g.save();g.lineJoin='round';g.lineCap='round';const x=o.x,y=o.y,w=o.w,h=o.h;
 if(o.t==='bird'){
  const flap=Math.sin(frame*.3)*6;cartoonOval(x+18,y+12,16,9,'#835c9b');cartoonOval(x+17,y+9+flap*.45,9,5,'#b495c6');cartoonPath([[x+30,y+9],[x+40,y+13],[x+30,y+16]],'#ffc955');cartoonOval(x+26,y+8,4,4,'#fff');cartoonOval(x+27,y+8,1.5,1.5,'#263147','transparent',0);
 }else if(o.t==='fb'){
  cartoonPath([[x+8,y+2],[x+30,y+6],[x+38,y+11],[x+30,y+15],[x+8,y+20]],'#f58c49','#923f36',2);cartoonOval(x+10,y+11,10,10,'#ffd25c','#a74f32');cartoonOval(x+8,y+9,5,5,'#fff1a8','transparent',0);
 }else if(o.t==='zr'){
  const k=Math.max(.1,Math.min(1,(h-12)/44)),headY=GY-15-30*k;cartoonShape(x+5,GY-15-21*k,32,14+21*k,5,'#8f678d');cartoonShape(x+8,headY-12*k,27,12+14*k,6,'#ba8ead');cartoonShape(x+11,headY-7*k,20,7,3,'#35435b');cartoonOval(x+17,headY-3*k,2.5,2.5,'#ffdd58','transparent',0);cartoonOval(x+26,headY-3*k,2.5,2.5,'#ffdd58','transparent',0);
 }else if(o.t==='cs'||o.t==='cl'||o.t==='cg'){
  const count=o.t==='cg'?3:1;for(let i=0;i<count;i++){const cw=count===1?w:20,cx=x+i*22,ch=count===1?h:h-(i%2)*6;cartoonShape(cx+cw*.27,GY-ch,cw*.48,ch,6,'#59bf82');cartoonShape(cx+1,GY-ch*.72,cw*.38,ch*.35,5,'#59bf82');if(cw>20)cartoonShape(cx+cw*.61,GY-ch*.62,cw*.36,ch*.3,5,'#59bf82');g.strokeStyle='#a5efb2';g.lineWidth=2;g.beginPath();g.moveTo(cx+cw*.48,GY-ch+8);g.lineTo(cx+cw*.48,GY-8);g.stroke()}
 }else if(o.t==='rock'){
  cartoonPath([[x,GY-2],[x+5,y+9],[x+15,y+1],[x+w-5,y+7],[x+w,GY-2]],'#a7a6b7');cartoonPath([[x+6,y+10],[x+15,y+4],[x+19,y+11]],'#dfdce4','transparent',0);
 }else if(o.t==='log'){
  cartoonShape(x,y,w,h,9,'#ba8151');cartoonOval(x+w-8,y+h/2,6,h*.4,'#e6ba79');g.strokeStyle='#8b563e';g.lineWidth=2;g.beginPath();g.moveTo(x+5,y+7);g.lineTo(x+w-18,y+7);g.stroke();
 }else if(o.t==='ice'){
  cartoonPath([[x,GY-2],[x+9,GY-26],[x+18,y],[x+28,GY-20],[x+36,GY-31],[x+w,GY-2]],'#8dd8f1');cartoonPath([[x+18,y+4],[x+18,GY-6],[x+11,GY-6]],'#e6fbff','transparent',0);
 }else if(o.t==='fire'){
  cartoonShape(x+1,GY-7,w-2,7,3,'#986a50');cartoonPath([[x+4,GY-6],[x+1,GY-20],[x+11,y+1],[x+16,GY-24],[x+20,y+9],[x+w-2,GY-13],[x+w-5,GY-6]],'#ff8e48');cartoonPath([[x+9,GY-6],[x+8,GY-17],[x+15,GY-27],[x+20,GY-6]],'#ffdf75','transparent',0);
 }else if(o.t==='pumpkin'){
  cartoonOval(x+w/2,GY-15,w/2-1,14,'#ffac4b');cartoonShape(x+w/2-3,GY-33,6,8,2,'#55aa71');cartoonOval(x+w*.35,GY-17,2,2,'#263147','transparent',0);cartoonOval(x+w*.65,GY-17,2,2,'#263147','transparent',0);
 }else if(o.t==='flower'){
  cartoonOval(x+w/2,GY-8,w/2-1,9,'#64c483');for(let i=0;i<3;i++){let xx=x+8+i*12;cartoonOval(xx,GY-17-(i%2)*4,5,5,'#ff97b5','#a15071',1.5);cartoonOval(xx,GY-17-(i%2)*4,2,2,'#ffe066','transparent',0)}
 }else{cartoonShape(x,y,w,h,7,'#d47675')}
 g.restore();OL=oldOL;
}
function cartoonItems(){
 const oldOL=OL;OL=0;g.save();for(const it of items){
 if(it.k==='coin'){const w=Math.max(3,Math.abs(Math.cos(frame*.1+it.ph))*9);cartoonOval(it.x,it.y,w,10,'#ffc94d','#9b5d24',2.5);cartoonOval(it.x,it.y,Math.max(1,w*.55),6,'#fff19a','#e8a036',1.5);if(w>4){g.strokeStyle='#df9d30';g.lineWidth=2;g.beginPath();g.moveTo(it.x,it.y-3);g.lineTo(it.x,it.y+3);g.stroke()}}
 else{const col={shield:'#68c7ff',magnet:'#ff7791',fire:'#ffad56',repair:'#78df9c'}[it.t]||'#fff';cartoonOval(it.x,it.y,14,14,col,'#31445b',2.5);cartoonOval(it.x-4,it.y-4,3,3,'rgba(255,255,255,.65)','transparent',0);g.strokeStyle='#fff';g.lineWidth=3;g.lineCap='round';g.beginPath();if(it.t==='repair'){g.moveTo(it.x-6,it.y);g.lineTo(it.x+6,it.y);g.moveTo(it.x,it.y-6);g.lineTo(it.x,it.y+6)}else if(it.t==='shield'){g.moveTo(it.x-6,it.y-5);g.lineTo(it.x+6,it.y-5);g.lineTo(it.x+5,it.y+3);g.lineTo(it.x,it.y+7);g.lineTo(it.x-5,it.y+3);g.closePath()}else if(it.t==='magnet'){g.moveTo(it.x-5,it.y-5);g.lineTo(it.x-5,it.y+2);g.quadraticCurveTo(it.x,it.y+8,it.x+5,it.y+2);g.lineTo(it.x+5,it.y-5)}else{g.moveTo(it.x,it.y-7);g.lineTo(it.x-4,it.y+1);g.lineTo(it.x,it.y+5);g.lineTo(it.x+4,it.y+1);g.closePath()}g.stroke()}
 }g.restore();OL=oldOL;
}
function cartoonBoss(){if(!boss)return;const b=boss,original=[dino,skin,form,st,fireT];g.save();g.translate(b.x,b.y);g.scale(-1.65,1.65);g.translate(-b.x,-b.y);dino={x:b.x-17,y:b.y,vy:0,duck:false,air:true};skin=b.sk;form=2;st='run';fireT=0;cartoonRobot();g.restore();[dino,skin,form,st,fireT]=original}

/*
 * Original Canvas2D art for Robot Run (900 x 300, ground at GY = 240).
 * Load as a classic script alongside the game, then replace the loop's
 * cartoonSky(); cartoonGround(); calls with ruinedSky(); ruinedGround();
 * The game supplies g, W, H, GY, distance, night and frame. No transforms
 * are reset here: the game's DPR and camera shake remain in effect.
 */
const ruinedCityBackdrop = (() => {
  const clamp = v => Math.max(0, Math.min(1, v));
  const mod = (v, m) => ((v % m) + m) % m;
  const hash = n => {
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
    return (n ^ (n >>> 16)) >>> 0;
  };
  const blend = (a, b, t) => {
    t = clamp(t);
    return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;
  };
  const tint = (day, dark, n) => blend(day, dark, n);
  function polygon(points, fill, stroke, width = 2) {
    g.beginPath();
    points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath();
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function stroke(points, color, width = 2) {
    g.beginPath();
    points.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.strokeStyle = color; g.lineWidth = width; g.stroke();
  }
  function disk(x, y, r, color) {
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = color; g.fill();
  }
  function tiles(step, travel, draw, margin = 2) {
    const first = Math.floor(travel / step) - margin;
    const last = Math.floor((travel + W) / step) + margin;
    for (let i = first; i <= last; i++) draw(i * step - travel, i);
  }

  // Stable world-indexed buildings: the same ruin stays the same as it scrolls.
  function dimensions(i, far) {
    const s = hash(i + (far ? 3217 : 8941));
    const w = far ? 57 + (s % 20) : 75 + (s % 24);
    const h = far ? 57 + ((s >>> 5) % 65) : 91 + ((s >>> 5) % 77);
    return { s, w, h, lean: ((s >>> 12) % 19) - 9 };
  }
  function smoke(x, roof, seed, n) {
    // Translucent drifting puffs are subtle enough not to obscure the action.
    g.save();
    g.globalAlpha = .23 + n * .07;
    const color = tint([88, 79, 91], [43, 46, 70], n);
    for (let j = 0; j < 4; j++) {
      const phase = mod(frame * .16 + j * 12 + (seed % 12), 48);
      const dx = Math.sin(phase * .09 + seed % 7) * (2 + phase * .12);
      disk(x + dx, roof - 5 - phase, 3.5 + phase * .11, color);
    }
    g.restore();
  }
  function flame(x, y, seed, n) {
    const flicker = Math.sin(frame * .13 + seed) * 1.4;
    polygon([[x-4,y],[x-3,y-5],[x-1,y-3],[x+1,y-10+flicker],
      [x+4,y-4],[x+3,y]], tint([206,105,68],[160,75,67],n));
    polygon([[x-2,y],[x,y-5-flicker*.3],[x+2,y]],
      tint([247,180,103],[214,137,82],n));
  }
  function ruin(x, i, n, far) {
    const { s, w, h, lean } = dimensions(i, far);
    const bottom = GY - (far ? 18 : 7), top = bottom - h;
    const walls = far
      ? [[152,139,150],[165,145,144],[141,145,151],[171,148,148]]
      : [[133,115,129],[152,121,121],[119,126,132],[153,133,123],[129,123,145]];
    const wall = tint(walls[(s >>> 16) % walls.length], far ? [75,76,99] : [57,63,82], n * .8);
    const edge = tint(far ? [119,108,124] : [76,70,83], [43,48,67], n * .8);
    const shadow = tint(far ? [112,106,121] : [76,75,88], [40,46,65], n * .85);
    const trim = tint(far ? [181,155,151] : [184,151,137], [102,100,117], n * .85);
    // A slanted tower with a missing, irregular top and a broken corner.
    const lx = x + 5, rx = x + w, lt = lx + lean, rt = rx + lean;
    const roof = [[lx,bottom],[lt,top+17],[lt+8,top+12],[lt+13,top+20],
      [lt+22,top+18],[lt+25,top+5],[lt+35,top+9],[lt+40,top+2],
      [rt-19,top+4],[rt-15,top+16],[rt-8,top+12],[rt,top+23],[rx,bottom]];
    polygon(roof, wall, edge, far ? 1.5 : 2.5);
    // Clip broken windows and details to the actual jagged silhouette.
    g.save();
    g.beginPath(); roof.forEach((p,j) => j ? g.lineTo(p[0],p[1]) : g.moveTo(p[0],p[1]));
    g.closePath(); g.clip();
    polygon([[rt-13,top],[rt+5,top],[rx+5,bottom],[rx-13,bottom]], shadow);
    const rows = Math.floor((h-30)/20), cols = far ? 3 : 4;
    const gap = (w - 20) / cols;
    for (let r = 0; r < rows; r++) {
      const yy = top + 28 + r * 20;
      const shift = lean * (1 - (yy - top) / h);
      for (let c = 0; c < cols; c++) {
        const k = hash(i * 91 + r * 13 + c * 311 + (far ? 77 : 0));
        const wx = lx + 8 + c * gap + shift, ww = Math.min(far ? 8 : 11, gap - 4);
        if (k % 9 === 0) continue;
        // Dark openings, some missing a corner or retaining a sliver of glass.
        polygon([[wx,yy],[wx+ww,yy],[wx+ww,yy+10],
          [wx+ww*.65,yy+8],[wx+ww*.43,yy+11],[wx,yy+10]], shadow);
        if (!far && k % 4 === 0) {
          polygon([[wx+1,yy+1],[wx+ww-1,yy+1],[wx+ww-1,yy+4],
            [wx+ww*.6,yy+3],[wx+ww*.4,yy+6],[wx+1,yy+4]], trim);
        }
      }
    }
    if (!far) {
      // Exposed floor slabs and long zigzag masonry fractures.
      stroke([[lt+4,top+25],[rt-8,top+25]], trim, 2);
      const cx = lx + w * .67;
      stroke([[cx+lean,top+34],[cx-5+lean*.7,top+49],[cx+lean*.6,top+55],
        [cx-7+lean*.45,top+69],[cx-3+lean*.3,top+76]], edge, 1.6);
      stroke([[cx-5+lean*.7,top+49],[cx-13+lean*.7,top+46]], edge, 1.3);
      // Scars and a broken opening at street level.
      polygon([[lx+11,bottom-17],[lx+26,bottom-22],[lx+38,bottom-14],
        [lx+39,bottom],[lx+11,bottom]], shadow);
      stroke([[lx+48,bottom-22],[lx+57,bottom-24],[lx+63,bottom-21]], trim, 2);
    }
    g.restore();
    // Bent reinforcement above broken rooftops.
    if (!far && s % 3 !== 0) {
      stroke([[lt+25,top+7],[lt+24,top-4],[lt+30,top-9]], edge, 1.7);
      stroke([[rt-18,top+7],[rt-20,top-5],[rt-15,top-8]], edge, 1.5);
    }
    if (!far && s % 5 === 1) flame(lt+30, top+5, s, n);
  }

  function sky() {
    const n = clamp(night), travel = distance;
    g.save();
    try {
      g.lineJoin = 'round'; g.lineCap = 'round';
      // Bands retain the art even if a host overrides the gradient API.
      const top = [125,105,135], horizon = [225,160,130];
      const darkTop = [39,46,70], darkHorizon = [111,87,103];
      for (let j = 0; j < 24; j++) {
        const t = j / 23;
        g.fillStyle = blend(blendArray(top, horizon, t), blendArray(darkTop, darkHorizon, t), n);
        g.fillRect(0, j * GY / 24, W, GY / 24 + 1);
      }
      // A hazy sun and horizontal soot streaks move more slowly than towers.
      tiles(1250, travel * .025, x => {
        disk(x + 725, 69, 33, tint([205,143,129],[91,77,99],n));
        disk(x + 725, 69, 24, tint([240,186,145],[160,127,126],n));
      }, 1);
      tiles(245, travel * .07, (x, i) => {
        const s = hash(i + 114);
        const y = 30 + s % 51;
        g.fillStyle = tint([154,125,138],[72,70,92],n);
        g.globalAlpha = .34;
        g.fillRect(x+12,y,90+(s%45),4);
        g.fillRect(x+32,y+7,115,3);
        g.globalAlpha = 1;
      });
      tiles(69, travel * .17, (x, i) => ruin(x, i, n, true));
      // Each plume shares its building's world position and parallax rate.
      tiles(97, travel * .36, (x, i) => {
        const d = dimensions(i, false);
        if (d.s % 5 === 1 || d.s % 7 === 0) {
          smoke(x + 32 + d.lean, GY - 7 - d.h + 8, d.s, n);
        }
      });
      tiles(97, travel * .36, (x, i) => ruin(x, i, n, false));
      // Low heaps sit behind the collision baseline, never on top of hazards.
      g.fillStyle = tint([137,120,121],[68,71,86],n);
      g.fillRect(0,GY-8,W,8);
      tiles(112, travel * .65, (x, i) => {
        const s = hash(i + 7123);
        polygon([[x-8,GY-4],[x+5,GY-12],[x+16,GY-8],[x+24,GY-17],
          [x+34,GY-10],[x+42,GY-12],[x+53,GY-4]],
          tint([111,101,108],[57,61,76],n), tint([92,87,99],[45,51,67],n), 1.5);
        polygon([[x+61,GY-4],[x+69,GY-9],[x+79,GY-7],[x+87,GY-13],
          [x+98,GY-4]], tint([161,133,126],[82,79,91],n));
        if (s % 3 === 0) stroke([[x+26,GY-16],[x+30,GY-23],[x+36,GY-25]],
          tint([93,79,88],[51,53,68],n), 1.5);
      });
    } finally { g.restore(); }
  }
  function blendArray(a, b, t) { return a.map((v, i) => v + (b[i] - v) * t); }

  function ground() {
    const n = clamp(night), travel = distance;
    g.save();
    try {
      g.lineJoin = 'round'; g.lineCap = 'round';
      // Flat top is precisely the game collision line, regardless of damage.
      g.fillStyle = tint([78,83,94],[46,51,68],n); g.fillRect(0,GY,W,H-GY);
      g.fillStyle = tint([102,98,103],[60,62,76],n); g.fillRect(0,GY,W,8);
      g.fillStyle = tint([58,64,77],[35,41,56],n); g.fillRect(0,GY,W,3);
      g.fillStyle = tint([149,132,126],[81,78,88],n); g.fillRect(0,GY+4,W,2);
      tiles(128, travel, (x, i) => {
        const s = hash(i + 469);
        // Short faded road markings, interrupted by the cracked asphalt.
        g.fillStyle = tint([163,145,122],[83,80,82],n);
        g.fillRect(x+23,GY+36,38,3);
        g.fillRect(x+67,GY+36,12,3);
        const ink = tint([53,60,72],[31,37,52],n);
        const y = GY + 11 + s % 10;
        stroke([[x+5,y],[x+18,y+4],[x+23,y+1],[x+31,y+9],
          [x+40,y+11],[x+47,y+18]],ink,1.5);
        stroke([[x+31,y+9],[x+28,y+16],[x+34,y+20]],ink,1.2);
        polygon([[x+88,GY+14],[x+98,GY+12],[x+105,GY+16],[x+101,GY+19],
          [x+90,GY+19]], tint([62,68,79],[37,43,57],n));
        g.fillStyle = tint([130,118,111],[70,68,74],n);
        g.fillRect(x+91,GY+13,6,1);
        g.fillRect(x+110,GY+48,9,2);
      });
      g.fillStyle = tint([58,65,77],[35,41,55],n); g.fillRect(0,H-4,W,4);
    } finally { g.restore(); }
  }
  return { sky, ground };
})();

function ruinedSky() { ruinedCityBackdrop.sky(); }
function ruinedGround() { ruinedCityBackdrop.ground(); }

// Meriam, tombol kontrol, dan memulai game
// Cannon: available immediately, independently of saved skill unlocks.
let cannonShots=[],cannonCd=0,cannonFlash=0;
function cannonSkill(){
 if(st!=='run'||paused||cannonCd>0)return;
 initAudio();const crouching=dino.duck&&!dino.air;
 cannonShots.push({x:dino.x+50,y:dino.y-(crouching?24:42),r:8});
 cannonCd=120;cannonFlash=10;shake=Math.max(shake,2);
 burst(dino.x+49,dino.y-(crouching?24:42),8,'255,191,88');
 sfx('cannon');
}
function cannonStep(f){
 if(cannonCd>0)cannonCd=Math.max(0,cannonCd-f);
 if(cannonFlash>0)cannonFlash=Math.max(0,cannonFlash-f);
 for(const shot of cannonShots){
  const previousX=shot.x;
  const target=boss&&(boss.state==='in'||boss.state==='fight')&&boss.hp>0?boss:null;
  if(target){const targetY=target.y-64;shot.y+=cl(targetY-shot.y,-13*f,13*f)}
  shot.x+=18*f;
  // A swept horizontal test avoids tunnelling during longer frames.
  if(target&&previousX-shot.r<target.x+48&&shot.x+shot.r>target.x-48&&shot.y+shot.r>target.y-125&&shot.y-shot.r<target.y-3){
   target.hp=Math.max(0,target.hp-10);target.hurt=9;shot.hit=true;
   burst(shot.x,shot.y,18,'255,177,75');ring(shot.x,shot.y,'255,220,130',18,38);snd('boom');shake=Math.max(shake,4);
  }
  // When a boss is present, shots prioritize it rather than being consumed by incidental hazards.
  if(!shot.hit&&!target)for(const o of obs){
   if(!o.hit||o.burn||o.x<-50)continue;
   if(previousX-shot.r<o.x+o.w&&shot.x+shot.r>o.x&&shot.y+shot.r>o.y&&shot.y-shot.r<o.y+o.h){
    o.burn=1;o.x=-999;shot.hit=true;score+=5;burst(shot.x,shot.y,14,'255,177,75');snd('boom');break;
   }
  }
 }
 cannonShots=cannonShots.filter(p=>!p.hit&&p.x<W+70&&p.y>-30&&p.y<H+30);
}
function drawCannon(){
 if(!dino)return;
 const oldOL=OL;OL=0;g.save();g.lineJoin='round';
 // Mounted on the player's arm; aiming guidance applies to projectiles, not collision boxes.
 const y=dino.y-(dino.duck&&!dino.air?24:42),x=dino.x+29;
 if(st!=='over'){
  cartoonShape(x,y-6,20,12,4,'#597c8d','#1b3041',2.5);
  cartoonShape(x+12,y-5,11,10,3,'#314e60','#1b3041',2);
  cartoonShape(x+16,y-3,4,6,1,'#ffcb69','#1b3041',1);
  if(cannonFlash>0){cartoonPath([[x+23,y-5],[x+35,y-10],[x+31,y-2],[x+38,y+2],[x+23,y+5]],'#ffe39a','#ef9b4d',1.5)}
 }
 for(const shot of cannonShots){
  cartoonPath([[shot.x-20,shot.y],[shot.x-6,shot.y-6],[shot.x-6,shot.y+6]],'#ffbd58','#bf6736',1.5);
  cartoonOval(shot.x,shot.y,8,8,'#ffb84a','#813e31',2);
  cartoonOval(shot.x+1,shot.y-1,4,4,'#fff2b3','transparent',0);
 }
 g.restore();OL=oldOL;
}

// Controls outside the canvas provide reliable keyboard and touch targets.
const message=document.getElementById('message');
const tell=t=>{message.textContent=t};
// Activate controls on press rather than release; retain keyboard and assistive clicks.
function fastPress(button,action){
 let pointerStamp=-10000;
 button.addEventListener('pointerdown',e=>{if(button.disabled||e.button!==0)return;pointerStamp=performance.now();action()});
 button.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&!e.repeat&&!button.disabled){e.preventDefault();pointerStamp=-10000;action()}});
 button.addEventListener('click',e=>{if(e.detail===0&&performance.now()-pointerStamp>700&&!button.disabled)action()});
}
fastPress(document.getElementById('jumpBtn'),()=>{jump();syncControls()});
const duckBtn=document.getElementById('duckBtn');
const duckOn=e=>{e.preventDefault();if(dino&&st==='run'&&!paused){dino.duck=true;duckBtn.setPointerCapture(e.pointerId)}};
const duckOff=()=>{if(dino)dino.duck=false};
duckBtn.addEventListener('pointerdown',duckOn);duckBtn.addEventListener('pointerup',duckOff);duckBtn.addEventListener('pointercancel',duckOff);duckBtn.addEventListener('lostpointercapture',duckOff);duckBtn.addEventListener('keydown',e=>{if((e.code==='Space'||e.code==='Enter')&&dino&&st==='run'&&!paused){e.preventDefault();dino.duck=true}});duckBtn.addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='Enter')duckOff()});duckBtn.addEventListener('blur',duckOff);
fastPress(document.getElementById('pauseBtn'),()=>{togglePause();syncControls()});
document.getElementById('skinBtn').addEventListener('click',cycleSkin);
document.getElementById('mb').addEventListener('click',toggleMute);
document.getElementById('ab').addEventListener('click',toggleAuto);
document.getElementById('db').addEventListener('click',()=>{if(st==='run'){tell('Ubah tingkat sebelum memulai permainan baru.');return}cycleDiff();syncControls()});
document.getElementById('resetBtn').addEventListener('click',()=>{if(st==='run'&&!paused){tell('Jeda permainan sebelum mereset kemampuan.');return}const was=rstC;resetSkills();tell(was?'Kemampuan direset. Mulai permainan baru untuk membukanya kembali.':'Tekan Reset kemampuan sekali lagi dalam 3 detik untuk mengonfirmasi.');syncControls()});
const skillActions={jet:toggleFly,laser:breathe,shield:shieldSkill,magnet:magnetSkill,slow:slowSkill,emp:empSkill,cannon:cannonSkill};
document.querySelectorAll('[data-skill]').forEach(b=>fastPress(b,()=>{initAudio();skillActions[b.dataset.skill]();syncControls()}));
function syncControls(){
 const state=document.getElementById('stateLabel'),j=document.getElementById('jumpBtn'),p=document.getElementById('pauseBtn');
 document.getElementById('scoreStat').textContent=String(score|0);document.getElementById('hiStat').textContent=String(Math.max(hi,score)|0);document.getElementById('armorStat').textContent=(st==='over'?0:armor)+' / 3';
 const bs=document.getElementById('bossStatus');bs.hidden=!boss||st==='over';if(!bs.hidden){const hp=Math.max(0,Math.min(100,Math.ceil(100*boss.hp/boss.max)));document.getElementById('bossHealth').value=hp;document.getElementById('bossHealthText').textContent=hp+'%'}
 state.textContent=paused?'Permainan dijeda':st==='run'?'Sedang bermain':st==='over'?'Permainan selesai · skor '+(score|0):'Siap dimainkan';
 j.textContent=paused?'Lanjutkan':st==='run'?'Lompat':st==='over'?'Main lagi':'Mulai permainan';p.textContent=paused?'Lanjutkan':'Jeda';p.disabled=st!=='run';duckBtn.disabled=st!=='run'||paused;
 document.querySelectorAll('[data-skill]').forEach(b=>{const id=b.dataset.skill,s=SKL.find(x=>x.id===id),unlocked=id==='cannon'||!!uk[id];let cd=id==='jet'?flyCd:id==='laser'?fireCd:id==='cannon'?cannonCd:cdm[id];let active=id==='jet'?flyT:id==='laser'?fireT:id==='shield'?pu.shield:id==='magnet'?pu.magnet:id==='slow'?slowT:0;let status=!unlocked?'Skor '+s.u:st!=='run'?'Siap':paused?'Dijeda':active?(id==='jet'?'Aktif · tekan lagi':'Aktif'):cd>0?'Tunggu '+Math.ceil(cd/60)+' dtk':'Siap · '+s.k;b.disabled=!unlocked||st!=='run'||paused||((cd>0||active>0)&&!(id==='jet'&&flyT>0));b.querySelector('small').textContent=status;b.setAttribute('aria-label',s.n+' — '+status)});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&st==='run'&&!paused){paused=true;duckOff();syncControls()}});
window.addEventListener('blur',duckOff);setInterval(syncControls,50);syncControls();

// Mulai game loop setelah semua file dimuat
obs=[];parts=[];requestAnimationFrame(loop);

// ===== ASET GAMBAR DAN SUARA =====
const muatGambar=n=>{const i=new Image();i.src='assets/gambar/'+n+'.png';return i};
const siap=i=>i&&i.complete&&i.naturalWidth>0;
const GBR={};
['robot1','robot2','robot3','robot4','robot5','robot6','robot7','robot8','robot9','cs','cl','cg','rock','log','flower','fire','pumpkin','ice','zr','fb','bird1','bird2','item_coin','item_shield','item_magnet','item_fire','item_repair','bullet'].forEach(n=>GBR[n]=muatGambar(n));

const SUARA={};
['jump','land','fire','boom','step','die','evo','skin','mile','coin','cannon','warning','musik'].forEach(n=>{SUARA[n]=new Audio('assets/suara/'+n+'.wav');SUARA[n].preload='auto'});
SUARA.musik.loop=true;SUARA.musik.volume=.6;
function sfx(n,vol){if(muted)return;const a=SUARA[n].cloneNode();a.volume=cl(vol===undefined?1:vol,0,1);a.play().catch(()=>{})}
snd=(k,s)=>sfx(k,s);
music=()=>{};
setInterval(()=>{const m=SUARA.musik,main=st==='run'&&!paused&&!muted;if(main&&m.paused)m.play().catch(()=>{});else if(!main&&!m.paused)m.pause()},150);

// Jika file gambar tidak ditemukan, game memakai gambar dari kode sebagai cadangan
const robotKode=cartoonRobot,rintanganKode=cartoonObstacle,itemKode=cartoonItems;
cartoonRobot=function(){
 const im=GBR['robot'+(skin+1)];if(!siap(im))return robotKode();
 const d=dino,x=d.x+17,duck=d.duck&&!d.air,dead=st==='over',run=st==='run'&&!paused&&!d.air&&!dead;
 g.save();g.imageSmoothingEnabled=true;
 cartoonOval(x,GY+3,23*Math.max(.5,1-(GY-d.y)/250),4,'rgba(24,43,54,.2)','transparent',0);
 g.translate(x,d.y);if(dead)g.rotate(-.38);else if(duck)g.scale(1.14,.65);else if(d.air)g.rotate(cl(d.vy*.012,-.12,.12));
 if(flyT>0&&!dead){const k=Math.sin(frame*.7)*3;cartoonPath([[-22,-15],[-11,-15],[-16,7+k]],'#69def3','#1b3041',2)}
 const i=run?Math.floor(frame*.24/(Math.PI*2)*8)%8:0;
 g.drawImage(im,i*128,form*180,128,180,-32,-84,64,90);
 if(armor<3){g.strokeStyle='#14232e';g.lineWidth=1.5;g.beginPath();g.moveTo(-14,-34);g.lineTo(-10,-31);g.lineTo(-12,-27);if(armor<2){g.moveTo(14,-68);g.lineTo(11,-65);g.lineTo(14,-63)}g.stroke()}
 if(fireT>0){cartoonShape(19,-59,170,6,3,'#63e8fb','#1b3041',2);cartoonShape(20,-57,155,2,1,'#f4ffff','transparent',0)}
 g.restore()};
cartoonObstacle=function(o){
 const n=o.t==='bird'?(Math.sin(frame*.3)>0?'bird1':'bird2'):o.t,im=GBR[n];if(!siap(im))return rintanganKode(o);
 const w=im.naturalWidth/2,h=im.naturalHeight/2;g.save();g.imageSmoothingEnabled=true;
 if(o.t==='zr'){const th=h*(o.h+20)/76;g.drawImage(im,o.x-14,GY+4-th,w,th)}else g.drawImage(im,o.x-14,o.y-16,w,h);
 g.restore()};
cartoonItems=function(){
 if(!siap(GBR.item_coin))return itemKode();
 g.save();g.imageSmoothingEnabled=true;
 for(const it of items){const im=GBR['item_'+(it.k==='coin'?'coin':it.t)];if(!siap(im))continue;
  const w=it.k==='coin'?36*Math.max(3,Math.abs(Math.cos(frame*.1+it.ph))*9)/9:36;g.drawImage(im,it.x-w/2,it.y-18,w,36)}
 g.restore()};
const meriamKode=drawCannon;
drawCannon=function(){
 if(!siap(GBR.bullet))return meriamKode();
 const s=cannonShots;cannonShots=[];meriamKode();cannonShots=s;
 g.save();g.imageSmoothingEnabled=true;for(const p of s)g.drawImage(GBR.bullet,p.x-24,p.y-12,36,24);g.restore()};
