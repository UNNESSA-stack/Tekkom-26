"use strict";

// Timings use the simulation clock, so pausing freezes the pose, attack and vulnerable window together.
const guardian = (() => {
  const windup=.68, sweep=.26, closesAt=2.32;
  function engage(enemy, gap, speed, clock) {
    if(enemy.started!==undefined || gap>2.05*speed || gap<0) return;
    enemy.started=clock;
    enemy.reach=Math.max(100,gap-windup*speed+24);
  }
  function phase(enemy,clock) {
    if(enemy.started===undefined) return "guard";
    const t=clock-enemy.started;
    if(t<windup) return "warn";
    if(t<windup+sweep) return "strike";
    if(t<closesAt) return "open";
    return "spent";
  }
  function shape(enemy,x,clock) {
    const state=phase(enemy,clock);
    const t=clock-(enemy.started??clock);
    const reach=enemy.reach??0;
    const wave=state==="strike"?reach*Math.min(1,(t-windup)/sweep):0;
    return {guardian:true,clock,state,x,base:0,w:60,h:78,reach,wave,t,active:state==="strike"};
  }
  function hits(s,runnerX,altitude,halfWidth,bodyHeight) {
    return s.active && altitude<22 && altitude+bodyHeight>0 &&
      Math.abs(s.x-s.wave-runnerX)<halfWidth+17;
  }
  const deathDuration=.58;
  function draw(ctx,s,floor,enemy,atlas) {
    const cell=224, clock=s.clock;
    const dead=enemy.gone, warning=s.state==="warn", striking=s.state==="strike";
    let row=0, frame=Math.floor(clock*6)%4;
    if(dead) {
      row=2;
      frame=1+Math.min(2,Math.floor((clock-enemy.fellAt)*3/deathDuration));
    } else if(clock-enemy.hitAt<.17) {
      row=2;frame=0;
    } else if(warning || striking || (s.state==="open" && s.t<windup+sweep+.22)) {
      row=1;
      frame=warning ? Math.min(1,Math.floor(2*s.t/windup)) : striking ? 2 : 3;
    }
    ctx.save();ctx.translate(s.x,floor);
    ctx.fillStyle="#21132264";ctx.beginPath();ctx.ellipse(0,0,29,4,0,0,2*Math.PI);ctx.fill();
    if(!dead && (warning || striking)) {
      ctx.fillStyle="#ef62874f";ctx.fillRect(-s.reach,-4,s.reach,5);
      ctx.strokeStyle="#ffd5ca";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(-s.reach,-8);ctx.lineTo(-s.reach,-1);ctx.lineTo(-8,-1);ctx.stroke();
      if(striking) {
        // Reuse the glowing base of the burst pose for the traveling ground wave.
        ctx.drawImage(atlas,2*cell+28,cell+173,168,40,-s.wave-21,-22,42,22);
      }
    }
    ctx.save();
    if(dead) ctx.globalAlpha=Math.min(1,Math.max(0,(enemy.fellAt+deathDuration-clock)/.14));
    ctx.scale(-1,1);
    const foot=row===2 ? [328,320,321,317][frame] : row===1 && frame===2 ? 345 : 337;
    const size=104;
    ctx.drawImage(atlas,frame*cell,row*cell,cell,cell,-size/2,-foot*size/362,size,size);
    ctx.restore();
    if(s.state==="open" && !dead) {
      ctx.fillStyle="#93ffdc";ctx.shadowColor="#68ffd3";ctx.shadowBlur=7;
      ctx.beginPath();ctx.moveTo(-3,-55);ctx.lineTo(1,-50);ctx.lineTo(-3,-45);ctx.lineTo(-7,-50);
      ctx.closePath();ctx.fill();ctx.shadowBlur=0;
      ctx.fillStyle="#251c2b";ctx.fillRect(-15,-96,32,6);
      ctx.fillStyle="#a4ffde";
      for(let i=0;i<enemy.hp;i++) ctx.fillRect(-13+i*15,-94,12,2);
    }
    ctx.restore();
  }
  return {engage,phase,shape,hits,draw,deathDuration};
})();
