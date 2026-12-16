"use strict";

// Asta's moves share a simulation clock. The renderer only reads the current pose.
const combat = (() => {
  let kind = "", age = 0, recovery = 0, swing = 0;
  const dashStart = .075, dashEnd = .345;
  const deathDuration = 1.66;
  const cooldowns={slash:.36,dash:.76,slam:.94,bolt:.40,wave:.88};
  const clamp = (value, low, high) => Math.max(low,Math.min(value,high));

  function reset() {
    kind=""; age=0; recovery=0;
  }
  function start(move) {
    if (kind || recovery>0 || !Object.hasOwn(cooldowns,move)) return false;
    kind=move; age=0; swing++;
    recovery=cooldowns[move];
    return true;
  }
  function tick(dt) {
    recovery=Math.max(0,recovery-dt);
    if (!kind) return 0;
    const before=age;
    age+=dt;
    let travel=0;
    if (kind==="dash") {
      // Integrating the dash curve gives the same distance at every refresh rate.
      const offset = t => {
        const u=clamp((t-dashStart)/(dashEnd-dashStart),0,1);
        return 88*(1-(1-u)*(1-u));
      };
      travel=offset(age)-offset(before);
    }
    if ((kind==="bolt" && age>=.22) || (kind==="wave" && age>=.42)) kind="";
    if ((kind==="slash" && age>=.27) || (kind==="dash" && age>=.45) || (kind==="impact" && age>=.24)) kind="";
    return travel;
  }
  function land() {
    if (kind!=="slam") return false;
    kind="impact";age=0;return true;
  }
  function die() {
    kind="death";age=0;recovery=0;
  }
  function hits(dx,altitude,base,height,width) {
    const near=dx-width/2, far=dx+width/2;
    const top=base+height;
    if(kind==="slash") return age<.16 && far>=0 && near<76 && altitude<top+12 && altitude+58>base;
    if(kind==="dash") return age>=dashStart && age<=dashEnd && far>=0 && near<=99 && altitude<top+5 && altitude+46>base;
    if(kind==="slam") return age>=.16 && far>=-26 && near<=53 && top>=altitude-9 && base<=altitude+50;
    if(kind==="impact") return age<.15 && far>=-72 && near<=104 && base<=altitude+35 && top>=altitude-5;
    return false;
  }
  const frames = {"brace":[0,0,94,66,60,63],
    "dash1":[96,0,122,97,66,84],
    "dash2":[220,0,104,98,69,87],
    "dash3":[326,0,148,101,105,90],
    "dash4":[476,0,224,102,90,91],
    "dash5":[702,0,105,106,59,92],
    "rise":[809,0,91,126,60,111],
    "raise":[0,128,109,133,69,118],
    "arc":[111,128,153,144,74,136],
    "smash":[266,128,182,158,77,150],
    "hit1":[450,128,99,98,53,91],
    "hit2":[551,128,108,98,46,91],
    "hit3":[661,128,97,97,45,90],
    "kneel":[760,128,112,76,56,70],
    "prone":[0,288,136,70,71,62],
    "fade":[138,288,144,70,71,63],
    "smoke1":[284,288,158,92,83,84],
    "smoke2":[444,288,157,94,73,87],
    "smoke3":[603,288,144,95,77,90],
    "smoke4":[749,288,160,95,81,90],
    "impact":[0,385,151,78,77,73],
    "impact2":[153,385,190,83,92,77]};
  function drawFrame(ctx,atlas,name,x,y,scale=.87) {
    const [sx,sy,w,h,anchor,feet]=frames[name];
    ctx.drawImage(atlas,sx,sy,w,h,x-anchor*scale,y-feet*scale,w*scale,h*scale);
  }
  function drawHurt(ctx,images,x,y,age) {
    const atlas=images["asta-combat"];
    const pose=age<.085?"hit1":age<.17?"hit2":"hit3";
    drawFrame(ctx,atlas,pose,x,y,.74);
  }
  function draw(ctx,images,x,y) {
    if (!kind) return false;
    if (kind==="slash") {
      const image=images.strike;
      if(!image) return false;
      const h=68,w=h*image.width/image.height;
      ctx.drawImage(image,x-w*.5,y-h,w,h);
      return true;
    }
    const atlas=images["asta-combat"];
    if (!atlas) return false;
    let pose;
    if (kind==="death") {
      if (age>=deathDuration) return true;
      const deathFrames=["hit1","hit2","hit3","kneel","prone","fade","smoke1","smoke2","smoke3","smoke4"];
      const times=[.10,.22,.34,.47,.62,.77,.96,1.14,1.33,deathDuration];
      pose=deathFrames[times.findIndex(t=>age<t)];
      ctx.save();
      ctx.globalAlpha*=clamp((deathDuration-age)/.31,0,1);
      drawFrame(ctx,atlas,pose,x,y);
      ctx.restore();
      return true;
    }
    if (kind==="dash") {
      if(age<.04) pose="brace";
      else if(age<dashStart) pose="dash1";
      else if(age<.115) pose="dash2";
      else if(age<.16) pose="dash3";
      else if(age<dashEnd) pose="dash4";
      else pose="dash5";
    }
    if (kind==="slam") pose=age<.082?"rise":age<.17?"raise":"arc";
    if (kind==="impact") {
      drawFrame(ctx,atlas,age<.09?"impact":"impact2",x+22,y+2,age<.09?.64:.85);
      pose=age<.17?"smash":"brace";
    }
    drawFrame(ctx,atlas,pose,x,y);
    return true;
  }
  return {
    reset, start, tick, land, die, hits, draw, drawHurt,
    get kind(){return kind;},
    get elapsed(){return age;},
    get swing(){return swing;},
    get busy(){return Boolean(kind);},
    get diving(){return kind==="slam" && age>=.165;},
    get precise(){return kind==="slash" && age<=.06;},
    get deathRemaining(){return deathDuration-age;},
    get deathDone(){return kind==="death" && age>=deathDuration;}
  };
})();
