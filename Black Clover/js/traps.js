"use strict";

const Traps = (() => {
  const types = ["spikes", "bramble", "blade", "fire", "chest", "rock"];
  const cellW = 144, cellH = 112;
  const clamp = v => Math.max(0, Math.min(1, v));
  const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
  // Each row of a 20 × 18 silhouette corresponds to the visible painted frame.
  // Empty space, plinths, decorative chains and drifting debris do not cause contact.
  const masks = [
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,8264,73800,74824,75336,206408,262140,524286,524286,524286,524286,524286,524286,0,0],
    [0,0,0,8264,74824,75336,206408,206408,206540,210636,210636,227052,524286,524286,524286,524286,0,0],
    [0,0,8264,74824,75336,206408,206540,210636,227020,227052,227068,261884,227068,261884,524286,524286,0,0],
    [0,0,0,3712,3968,8148,4348,37490,65266,32760,65532,131068,212988,491518,229244,262140,262140,65128],
    [0,0,256,12800,15872,32592,25592,92620,130532,65520,124920,262140,212988,491518,229374,262140,262140,65128],
    [0,0,0,2176,8064,16296,8696,91372,130532,65520,126968,262136,212988,491502,229244,262140,262140,65128],
    [0,0,128,6400,7936,16296,8696,91364,64998,65520,124920,262140,212988,491518,229244,262140,262140,65128],
    [0,3840,6400,3840,3840,8064,131064,65520,65520,65532,524284,131056,65532,262140,65528,32736,3840,1536],
    [0,3840,6400,3840,3840,8064,131064,65520,65520,65532,524284,131056,65532,262140,65528,32736,3840,1536],
    [0,3840,6400,3840,3840,8064,131064,65520,65520,65532,524284,131056,65532,262140,65528,32736,3840,1536],
    [0,3840,6400,3840,3840,8064,131064,65520,65520,65532,524284,131056,65532,262140,65528,32736,3840,1536],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,1024,1536,3840,7936,16320,16256,8160,16320,8080,24480,131064,524286,524286,524286,524286,0,0],
    [0,1024,1536,9984,7936,7936,16320,16320,8080,16352,49088,8080,24480,32736,262140,524286,0,0],
    [0,0,233404,262140,262140,262140,262142,524286,524286,524286,524286,524286,524286,262140,262140,262140,524284,8064],
    [0,0,233404,262140,262140,262140,262142,524286,524286,524286,524286,524286,524286,262140,262140,262140,524284,8064],
    [0,0,233404,262140,262140,262140,262142,524286,524286,524286,524286,524286,524286,262140,262140,262140,524284,8064],
    [0,0,233404,262140,262140,262140,262142,524286,524286,524286,524286,524286,524286,262140,262140,262140,524284,8064],
    [0,1536,2304,3840,3840,8128,65520,131068,262140,262142,524286,524286,524286,524286,262140,131068,65520,8160],
    [0,1536,2304,3840,3840,8128,65520,131068,262140,262142,524286,524286,524286,524286,262140,131068,65520,8160],
    [0,1536,2304,3840,3840,8128,65520,131068,262140,262142,524286,524286,524286,524286,262140,131068,65520,8160],
    [0,32,248,504,508,508,510,510,8702,62462,130046,262126,524270,524270,524268,262124,116680,50048],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,73800,73800,74824,75336,210636,262140,524286,524286,524286,524286,524286,524286,0,0],
    [0,0,0,73800,74824,75336,75336,75336,206536,210636,210636,259804,524286,524286,524286,524286,0,0],
    [0,0,73800,74824,75336,75336,206536,210636,210636,227036,259836,261884,227036,262140,524286,524286,0,0],
    [0,0,0,2176,3968,8132,6396,37622,57074,32760,65532,131068,245756,491518,262014,262140,262140,261884],
    [0,0,0,8704,15872,32528,25584,27112,130532,65520,131064,131064,245756,212990,262014,262140,262140,262142],
    [0,0,0,6272,7936,16264,8696,74220,130532,65520,131064,262136,212988,491502,262140,262140,262140,261884],
    [0,0,0,4352,7936,16264,12792,74988,114150,65520,131064,262136,212988,491518,262014,262140,262140,261884],
    [0,1536,3328,3840,3840,3840,131032,65520,65520,65520,524284,131064,65520,65504,65520,3840,1536,0],
    [0,1536,3328,3840,3840,3840,131032,65520,65520,65520,524284,131064,65520,65504,65520,3840,1536,0],
    [0,1536,3328,3840,3840,3840,131032,65520,65520,65520,524284,131064,65520,65504,65520,3840,1536,0],
    [0,1536,3328,3840,3840,3840,131032,65520,65520,65520,524284,131064,65520,65504,65520,3840,1536,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,3584,3840,8000,49088,16320,16304,131040,32736,32752,262140,524286,524286,524286,524286,0,0],
    [0,1024,1536,3840,7936,8000,49088,16320,16304,81912,131040,32736,32760,65520,524284,524286,0,0],
    [0,0,253884,262136,262136,262136,262140,524286,524286,524286,524286,524286,262140,262140,262140,262140,524284,8064],
    [0,0,253884,262136,262136,262136,262140,524286,524286,524286,524286,524286,262140,262140,262140,262140,524284,8064],
    [0,0,253884,262136,262136,262136,262140,524286,524286,524286,524286,524286,262140,262140,262140,262140,524284,8064],
    [0,0,253884,262136,262136,262136,262140,524286,524286,524286,524286,524286,262140,262140,262140,262140,524284,8064],
    [0,1536,2304,3840,3840,8160,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,65528,8160],
    [0,1536,2304,3840,3840,8160,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,65528,8160],
    [0,1536,2304,3840,3840,8160,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,65528,8160],
    [0,0,248,504,508,508,510,510,16894,127998,130046,262126,262126,524270,524270,262124,116680,17280],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,73800,73800,74824,75336,75336,524286,524286,524286,524286,524286,524286,524286,0,0],
    [0,0,0,73800,74824,75336,75336,206408,206540,210636,210636,259836,524286,524286,524286,524286,0,0],
    [0,0,73800,74824,75336,206408,206540,210636,227020,227068,259836,261884,210636,262140,524286,524286,0,0],
    [0,0,0,3968,3968,7132,4348,53874,32762,32696,63484,131068,204796,229246,229244,262140,262140,64104],
    [0,0,8448,7680,16128,28528,25080,92620,130548,65520,124920,131068,212988,212862,229246,262140,262140,31336],
    [0,0,128,3968,8064,14264,8696,91332,65012,65392,124920,262136,212988,491372,229372,262140,262140,31336],
    [0,0,4224,3840,7936,14264,8696,107748,65524,65520,124920,262136,212988,229246,229372,262140,262140,31336],
    [0,1536,2816,3840,3584,1536,1536,200204,200462,495390,524286,524286,524286,524286,524284,249468,115768,16480],
    [0,1536,2816,3840,3584,1536,1536,200204,200462,495390,524286,524286,524286,524286,524284,249468,115768,16480],
    [0,1536,2816,3840,3584,1536,1536,200204,200462,495390,524286,524286,524286,524286,524284,249468,115768,16480],
    [0,1536,2816,3840,3584,1536,1536,200204,200462,495390,524286,524286,524286,524286,524284,249468,115768,16480],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,1536,3840,7712,8128,8064,8096,32736,16328,49104,262140,524286,524286,524286,524286,0,0],
    [0,0,1536,9984,3840,8096,8128,24448,16264,24544,32736,16328,49104,65520,524286,524286,0,0],
    [0,8,253816,262136,262136,262136,262140,524286,524284,524286,524286,524286,524284,262136,262136,262136,262140,3840],
    [0,8,253816,262136,262136,262136,262140,524286,524284,524286,524286,524286,524284,262136,262136,262136,262140,3840],
    [0,8,253816,262136,262136,262136,262140,524286,524284,524286,524286,524286,524284,262136,262136,262136,262140,3840],
    [0,8,253816,262136,262136,262136,262140,524286,524284,524286,524286,524286,524284,262136,262136,262136,262140,3840],
    [0,1536,2304,3840,3840,8128,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,131056,8128],
    [0,1536,2304,3840,3840,8128,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,131056,8128],
    [0,1536,2304,3840,3840,8128,65528,131068,262140,262142,524286,524286,524286,524286,524284,262140,131056,8128],
    [0,32,248,504,508,508,508,510,61950,130046,262142,262126,524270,524270,524268,262124,115656,16384]
  ];

  function shape(o, cameraX, clock, runnerX, speed, theme=0) {
    const phase = o.phase || 0;
    const x = o.x - cameraX;
    const approach = (x - runnerX) / Math.max(1,speed);
    const s = {x, base:o.floating || 0, w:o.w, h:o.h, frame:0, angle:0,
      anchorX:x, clock, theme, warning:0, active:true, row:types.indexOf(o.type)};
    if(o.type==="guardian") return guardian.shape(o,x,clock);
    if(o.type==="wisp") {
      s.x-=32*smooth((155-(x-runnerX))/108);
      s.base=10+5*Math.sin(clock*2.8+phase);
      s.w=34; s.h=34; s.wisp=true;
      return s;
    }
    if (s.row < 0) { s.active=false; return s; }
    switch (o.type) {
      case "spikes":
      case "bramble": {
        if(o.lesson==="jump") {
          s.frame=3;
          return s;
        }
        const vine = o.type === "bramble";
        const t = (clock+phase) % (vine ? 3.05 : 2.72);
        const level = smooth((t-.43)/.64) * (1-smooth((t-1.83)/.60));
        s.frame = level < .06 ? 0 : level < .36 ? 1 : level < .72 ? 2 : 3;
        const minimum = vine ? .31 : .19;
        s.h = o.h * (minimum + (1-minimum)*level);
        s.active = s.frame > 0;
        if (vine) s.x += 1.3*Math.sin(clock*9+phase)*level;
        break;
      }
      case "blade": {
        const swing = .43*Math.sin(clock*2.25+phase);
        s.x += 76*Math.sin(swing);
        s.base += 76*(1-Math.cos(swing));
        s.h = Math.min(68,o.h);
        s.w = s.h*[.63,.86,.91][theme];
        s.angle = -swing;
        break;
      }
      case "fire": {
        const t = (clock+phase)%2.65;
        const flame = t>=1.18 && t<2.07 ? Math.sin(Math.PI*(t-1.18)/.89) : 0;
        s.warning = t>=.55 && t<1.18 ? (t-.55)/.63 : 0;
        s.frame = flame>.46 ? 3 : flame>.025 ? 2 : s.warning>0 ? 1 : 0;
        s.h = 10+(o.h-10)*flame;
        s.active = s.frame>=2;
        break;
      }
      case "chest": {
        const gap = x-runnerX, launch=161;
        if(gap>launch && gap<launch+speed*.5) {
          s.warning=1-(gap-launch)/(speed*.5);
          s.x+=Math.sin(clock*48)*3*s.warning;
        }
        const lift=clamp((launch-gap)/196);
        s.base=64*Math.sin(Math.PI*lift);
        s.frame=lift>0 && lift<1 ? (lift<.20 || lift>.91 ? 2 : 3) : (s.warning>.35?1:0);
        s.h=o.h*(1+s.frame*.08);
        s.active=s.frame>=2;
        break;
      }
      case "rock": {
        // Reach the ground ahead of the runner, leaving enough time to clear the stone.
        const fall=clamp((.9-approach)/.56);
        s.warning=clamp((1.55-approach)/.65);
        s.frame=fall>=1?3:fall>0?2:s.warning>0?1:0;
        s.base=153*(1-fall*fall);
        if(s.frame===1) s.x+=1.4*Math.sin(clock*36)*s.warning;
        if(s.frame===3) { s.h=o.h*.65;s.w=o.w*1.26; }
        s.active=fall>0;
        break;
      }
    }
    return s;
  }

  function hits(s, runnerX, altitude, halfWidth=10, bodyHeight=43) {
    if(s.guardian) return guardian.hits(s,runnerX,altitude,halfWidth,bodyHeight);
    if(!s.active) return false;
    if(s.wisp) {
      const dx=Math.max(0,Math.abs(s.x-runnerX)-halfWidth);
      const center=s.base+s.h/2;
      const dy=Math.max(0,altitude-center,center-altitude-bodyHeight);
      return dx*dx+dy*dy<17*17;
    }
    const mid=s.base+s.h/2;
    const radius=s.angle?Math.hypot(s.w,s.h)/2:0;
    if(Math.abs(s.x-runnerX) > halfWidth+(radius||s.w/2) ||
       altitude > mid+(radius||s.h/2) || altitude+bodyHeight < mid-(radius||s.h/2)) return false;
    const mask=masks[(s.theme*types.length+s.row)*4+s.frame], co=Math.cos(s.angle), si=Math.sin(s.angle);
    const cw=s.w/20, ch=s.h/18;
    for(let j=0;j<18;j++) {
      const localY=(j+.5-9)*ch;
      let row=mask[j];
      while(row) {
        const bit=row & -row, i=31-Math.clz32(bit);
        row ^= bit;
        const localX=(i+.5-10)*cw;
        const x=s.x+localX*co-localY*si;
        const y=mid-localX*si-localY*co;
        if(Math.abs(x-runnerX) <= halfWidth+cw*.32 && y>=altitude-ch*.32 &&
           y<=altitude+bodyHeight+ch*.32) return true;
      }
    }
    return false;
  }

  function suspension(ctx,s,g,pivotY) {
    const x=s.anchorX;
    const foot=g;
    ctx.save();
    {
      // The load-bearing post shares the trap’s floor anchor.
      const post=x+39, beamY=pivotY-6;
      ctx.lineCap="round";
      function beam(ax,ay,bx,by,thick) {
        ctx.lineWidth=thick;ctx.strokeStyle="#433529";ctx.beginPath();
        ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
        ctx.lineWidth=thick*.55;ctx.strokeStyle=["#997351","#70849a","#b08f65"][s.theme];ctx.stroke();
        ctx.lineWidth=1;ctx.strokeStyle="#d9b27e";ctx.stroke();
      }
      beam(post,foot-4,post,beamY-5,9);beam(post,beamY+30,x+7,beamY,6);
      beam(x-9,beamY,post+5,beamY,9);
      ctx.fillStyle="#716b5d";ctx.fillRect(post-8,foot-4,16,4);
      ctx.strokeStyle="#d1b278";ctx.lineWidth=1.6;
      for(let k=-3;k<=3;k+=2){ctx.beginPath();ctx.moveTo(x+k,beamY-5);ctx.lineTo(x+k+2,beamY+5);ctx.stroke();}
    }
    ctx.fillStyle=s.theme===1?"#959eaf":"#bd9d65";
    ctx.strokeStyle="#342e30";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,pivotY,3.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.restore();
  }
  function chain(ctx,ax,ay,x,y,theme) {
    ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(x,y);
    ctx.strokeStyle="#302b30";ctx.lineWidth=3.4;ctx.stroke();
    ctx.strokeStyle=["#cba97e","#aebeda","#e7c17e"][theme];ctx.lineWidth=1.45;
    ctx.setLineDash([2.5,2]);ctx.stroke();ctx.setLineDash([]);
  }
  function draw(ctx,images,o,s,groundY) {
    if(s.guardian) {
      guardian.draw(ctx,s,groundY,o,images["guardian-monster"]);
      return;
    }
    if(o.type==="wisp") {
      ctx.save();
      ctx.translate(s.x,groundY-s.base-s.h/2);
      ctx.fillStyle="#382246";ctx.strokeStyle="#e89cdb";ctx.lineWidth=1.5;
      ctx.shadowColor="#ca68d9";ctx.shadowBlur=9;
      ctx.beginPath();ctx.moveTo(-16,1);
      ctx.quadraticCurveTo(-18,-12,-10,-16);ctx.lineTo(-6,-11);
      ctx.quadraticCurveTo(0,-17,9,-13);ctx.lineTo(16,-18);
      ctx.quadraticCurveTo(14,-9,16,0);ctx.quadraticCurveTo(17,11,4,16);
      ctx.quadraticCurveTo(-13,13,-16,1);ctx.fill();ctx.stroke();
      ctx.fillStyle="#ffe2e9";ctx.shadowBlur=3;
      ctx.beginPath();ctx.moveTo(-12,-4);ctx.lineTo(-2,0);ctx.lineTo(-9,2);
      ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(2,0);ctx.lineTo(11,-4);
      ctx.lineTo(7,2);ctx.closePath();ctx.fill();ctx.restore();
      return;
    }
    const atlas=images["traps-regions"];
    if(!atlas || s.row<0) return;
    const top=groundY-s.base-s.h;
    ctx.save();
    if(o.type==="blade") {
      const pivotY=groundY-o.floating-s.h/2-76;
      suspension(ctx,s,groundY,pivotY);
      const eyeY=-s.h*.45;
      chain(ctx,s.anchorX,pivotY,s.x-eyeY*Math.sin(s.angle),
        top+s.h/2+eyeY*Math.cos(s.angle),s.theme);
    }
    if(o.type==="rock") {
      const pivot=groundY-153-o.h-10;
      suspension(ctx,s,groundY,pivot);
      if(s.frame<2) chain(ctx,s.anchorX,pivot,s.x,top+4,s.theme);
      ctx.fillStyle="rgba(17,8,22,"+(.18+.37*s.warning)+")";
      ctx.beginPath();ctx.ellipse(s.anchorX,groundY-1,o.w*(.23+.32*s.warning),4,0,0,Math.PI*2);ctx.fill();
      if(s.frame===1) {
        ctx.fillStyle="#a398a3";
        for(let i=0;i<4;i++) {
          const p=(s.clock*(1.7+i*.11)+i*.37)%1;
          const x=s.x+(i-1.5)*7+p*(i%2 ? 5 : -5);
          ctx.fillRect(x,groundY-s.base+s.base*p*p,2.5,3);
        }
      }
    }
    ctx.translate(s.x,top+s.h/2);
    if(s.angle) ctx.rotate(s.angle);
    ctx.drawImage(atlas,s.frame*cellW,(s.theme*types.length+s.row)*cellH,cellW,cellH,-s.w/2,-s.h/2,s.w,s.h);
    ctx.restore();
  }
  return {shape,hits,draw};
})();
