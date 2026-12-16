"use strict";

// Speeds and distances are in world units. Launch altitude stays fixed even if the runner jumps.
const spells = (() => {
  const types = {
    gale:    {label:"Panah angin",  speed:880, range:620, radius:6,  color:"#8fffc6"},
    vortex:  {label:"Pusaran",      speed:510, range:730, radius:19, color:"#60e9ae"},
    ray:     {label:"Jarum waktu",  speed:990, range:710, radius:5,  color:"#ffdfa0"},
    dial:    {label:"Segel jiwa",   speed:440, range:670, radius:21, color:"#ffbf55"}
  };
  const slots = {yuno:{S:"gale",D:"vortex"},lucius:{S:"ray",D:"dial"}};
  const shots = [];

  function cast(type,x,y) {
    const spec=types[type];
    shots.push({type,x,y,previousX:x,remaining:spec.range,age:0});
  }

  function update(dt,hazards,shapeAtWorldX,onHit) {
    for(let i=shots.length-1;i>=0;i--) {
      const shot=shots[i], spec=types[shot.type];
      const travel=Math.min(shot.remaining,spec.speed*dt);
      shot.previousX=shot.x;
      shot.x+=travel;
      shot.remaining-=travel;
      shot.age+=dt;
      let target=null, earliest=Infinity;
      for(const obj of hazards) {
        if(obj.gone || !canAttack(obj)) continue;
        const shape=shapeAtWorldX(obj);
        if(shot.y+spec.radius<shape.base || shot.y-spec.radius>shape.base+shape.h) continue;
        const entry=shape.x-shape.w/2-spec.radius;
        const exit=shape.x+shape.w/2+spec.radius;
        if(exit<shot.previousX || entry>shot.x || entry>=earliest) continue;
        earliest=entry;
        target=obj;
      }
      if(target) onHit(target,Math.max(shot.previousX,earliest),shot.y,spec.color,shot.type==="dial" || shot.type==="vortex"?2:1);
      if(target || shot.remaining<=0) shots.splice(i,1);
    }
  }

  function draw(ctx,ground,camera,alpha) {
    for(const shot of shots) {
      const spec=types[shot.type];
      const x=shot.previousX+(shot.x-shot.previousX)*alpha-camera;
      const t=shot.age;
      ctx.save();
      ctx.translate(x,ground-shot.y);
      ctx.strokeStyle=spec.color;
      ctx.fillStyle=spec.color;
      ctx.lineCap="round";
      ctx.shadowColor=spec.color;
      ctx.shadowBlur=8;
      if(shot.type==="gale") {
        ctx.beginPath();ctx.moveTo(-37,-4);ctx.quadraticCurveTo(-11,3,10,0);
        ctx.quadraticCurveTo(-7,8,-37,-4);ctx.fill();
        ctx.beginPath();ctx.moveTo(-30,5);ctx.quadraticCurveTo(-12,9,1,3);ctx.stroke();
      } else if(shot.type==="vortex") {
        ctx.rotate(t*6);
        for(let i=0;i<3;i++) {
          ctx.rotate(2*Math.PI/3);
          ctx.beginPath();ctx.moveTo(-4,-2);
          ctx.bezierCurveTo(14,-20,26,-9,18,7);
          ctx.quadraticCurveTo(17,-10,-4,-2);ctx.fill();
        }
      } else if(shot.type==="ray") {
        ctx.beginPath();ctx.moveTo(-44,0);ctx.lineTo(-5,-3);
        ctx.lineTo(11,0);ctx.lineTo(-5,3);ctx.closePath();ctx.fill();
        ctx.lineWidth=1.6;
        ctx.beginPath();ctx.ellipse(-7,0,3,7,0,0,2*Math.PI);ctx.stroke();
      } else {
        ctx.rotate(t*2.6);
        ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(0,0,19,0,2*Math.PI);ctx.stroke();
        ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(0,0,15,0,2*Math.PI);ctx.stroke();
        for(let i=0;i<12;i++) {
          ctx.rotate(Math.PI/6);
          ctx.fillRect(-1,-18,2,i%3===0?5:2);
        }
        ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(0,0);ctx.lineTo(8,3);ctx.stroke();
      }
      ctx.fillStyle="#fff9df";
      ctx.beginPath();ctx.arc(0,0,2.2,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
  }
  return {typeFor:(hero,slot)=>slots[hero]?.[slot], label:type=>types[type].label,
    cast,update,draw,clear(){shots.length=0;}};
})();
