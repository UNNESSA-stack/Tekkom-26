"use strict";

// The arena music plays from the bundled MP3. Web Audio supplies the effects and offline instrumental.
const soundtrack = (() => {
  let ctx, master, effects, noise, rubble, song, rendering=false;
  let loop=null, loopGain=null, startedAt=0, offset=0;

  const track=document.getElementById("runMusic");
  track.volume=.30;
  let watch=null, generation=0, useInstrumental=false;
  let resumePending=false, nextContextAttempt=0;
  let lastPosition=0, lastProgress=0, retryAt=0, retryDelay=1000;

  function coverStream(enabled) {
    if(useInstrumental===enabled) return;
    useInstrumental=enabled;
    if(enabled) renderSong();
    syncMixer();
  }

  function retryLater() {
    if(watch===null || retryAt) return;
    retryAt=performance.now()+retryDelay;
    retryDelay=Math.min(30000,retryDelay*2);
    coverStream(true);
  }

  function playStream(reload=false) {
    const attempt=++generation;
    retryAt=0;
    lastProgress=performance.now();
    if(reload || track.error) track.load();
    if(track.ended) track.currentTime=0;
    lastPosition=track.currentTime;
    track.play().catch(()=>{
      if(attempt===generation) retryLater();
    });
  }

  function resumeContext() {
    if(!ctx || ctx.state==="running" || ctx.state==="closed" || resumePending) return;
    resumePending=true;
    nextContextAttempt=performance.now()+2500;
    ctx.resume().then(sync).catch(()=>{}).finally(()=>{resumePending=false;});
  }

  function checkStream() {
    const now=performance.now();
    if(now>=nextContextAttempt) resumeContext();
    const position=track.currentTime;
    if(!track.paused && !track.seeking && position!==lastPosition) {
      // A backwards jump also counts as progress when the song loops.
      lastPosition=position;
      lastProgress=now;
      retryAt=0;
      retryDelay=1000;
      coverStream(false);
      return;
    }
    if(retryAt) {
      if(now>=retryAt) playStream(true);
      return;
    }
    if(track.paused || track.ended) {
      coverStream(true);
      playStream();
      return;
    }
    // A buffering media element can report "playing" without raising an error.
    const silence=now-lastProgress;
    if(silence>=1800) coverStream(true);
    if(silence>=8000) retryLater();
  }

  function syncTrack() {
    if(mode==="play" && sound) {
      if(watch===null) {
        watch=setInterval(checkStream,400);
        playStream();
      }
      return;
    }
    if(watch!==null) {
      clearInterval(watch);
      watch=null;
      generation++;
      retryAt=0;
      retryDelay=1000;
      track.pause();
    }
    if(mode!=="play" && mode!=="paused") {
      useInstrumental=false;
      if(track.readyState && track.currentTime) track.currentTime=0;
    }
  }
  track.addEventListener("error",retryLater);

  function whiteNoise(context) {
    const buffer=context.createBuffer(1,context.sampleRate,context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    return buffer;
  }

  function brownNoise(context) {
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*1.5),context.sampleRate);
    const data=buffer.getChannelData(0);
    const decay=Math.exp(-2*Math.PI*18/context.sampleRate);
    let value=0, peak=0;
    for(let i=0;i<data.length;i++) {
      value=decay*value+(Math.random()*2-1);
      data[i]=value;
      peak=Math.max(peak,Math.abs(value));
    }
    const scale=.9/Math.max(1,peak);
    for(let i=0;i<data.length;i++) data[i]*=scale;
    return buffer;
  }

  function envelope(source,bus,t,duration,volume,attack,filter) {
    const amp=bus.context.createGain();
    amp.gain.setValueAtTime(.0001,t);
    amp.gain.exponentialRampToValueAtTime(volume,t+attack);
    amp.gain.exponentialRampToValueAtTime(.0001,t+duration);
    if(filter) {source.connect(filter);filter.connect(amp);} else source.connect(amp);
    amp.connect(bus);
    source.onended=()=>{source.disconnect();if(filter) filter.disconnect();amp.disconnect();};
    source.start(t);source.stop(t+duration+.002);
  }

  function note(bus,t,type,from,to,duration,volume,attack=.004) {
    const osc=bus.context.createOscillator();
    osc.type=type;osc.frequency.setValueAtTime(from,t);
    if(to!==from) osc.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(osc,bus,t,duration,volume,attack);
  }

  function rush(bus,buffer,t,from,to,duration,volume,q=.95,filterType="bandpass") {
    const c=bus.context, src=c.createBufferSource(), band=c.createBiquadFilter();
    src.buffer=buffer;src.loop=true;
    band.type=filterType;band.Q.value=q;
    band.frequency.setValueAtTime(from,t);
    band.frequency.exponentialRampToValueAtTime(to,t+duration);
    envelope(src,bus,t,duration,volume,.009,band);
  }

  function effect(name) {
    if(!sound || !ctx || ctx.state==="closed") return;
    const t=ctx.currentTime+.002, bus=effects;
    const pitch=.965+Math.random()*.07;
    switch(name) {
      case "menuClick":
        note(bus,t,"triangle",910*pitch,540*pitch,.052,.095);
        note(bus,t+.012,"sine",1430*pitch,1050*pitch,.055,.044);
        break;
      case "record":
        for(const [i,hz] of [523.25,659.25,783.99,1046.50].entries()) {
          const length=i===3?.48:.18;
          note(bus,t+i*.086,"triangle",hz,hz,length,.125,.009);
          note(bus,t+i*.086+.012,"sine",hz*2,hz*2,length*.85,.052,.012);
        }
        break;
      case "jump":
        rush(bus,noise,t,380,4300,.18,.34);
        note(bus,t,"sine",190*pitch,790*pitch,.13,.10,.012);break;
      case "slash":
        rush(bus,noise,t,7100*pitch,1100,.12,.48,.72);
        note(bus,t+.015,"triangle",2460*pitch,660*pitch,.075,.13);
        break;
      case "dash":
        rush(bus,noise,t,880*pitch,6600*pitch,.11,.46,1.8);
        note(bus,t+.04,"triangle",1740*pitch,490,.13,.12);
        break;
      case "slam":
        rush(bus,noise,t,320*pitch,2600,.21,.38,.7);
        note(bus,t,"sawtooth",120*pitch,65,.20,.09);
        rush(bus,noise,t+.14,3600*pitch,380,.17,.35);
        break;
      case "gale":
        rush(bus,noise,t,940*pitch,6300,.13,.49,2.7);
        note(bus,t,"sine",920*pitch,2140,.10,.11);
        break;
      case "vortex":
        for(const delay of [0,.085,.17]) {
          rush(bus,noise,t+delay,370*pitch,2950*pitch,.20,.37,1.6);
        }
        note(bus,t,"triangle",160*pitch,420,.34,.12);
        break;
      case "ray":
        note(bus,t,"sine",1780*pitch,3080*pitch,.09,.18);
        note(bus,t+.027,"triangle",2700*pitch,1030,.16,.115);
        rush(bus,noise,t,4500,1200,.095,.22,2.8);
        break;
      case "dial":
        for(const [i,hz] of [349,523,831].entries()) {
          note(bus,t+i*.045,"sine",hz*pitch,hz*pitch*1.04,.38,.13,.012);
        }
        rush(bus,noise,t+.10,690*pitch,4700,.20,.30,2.1);
        break;
      case "hit":
        rush(bus,noise,t,4500*pitch,280,.115,.48,.65);
        note(bus,t,"triangle",650*pitch,105,.09,.19);
        note(bus,t,"sine",153*pitch,47,.18,.33);
        break;
      case "impact":
        rush(bus,noise,t,2600*pitch,130,.22,.55,.65);
        for(const [delay,level] of [[0,.48],[.115,.16],[.235,.07]]) {
          note(bus,t+delay,"sine",118*pitch,42,.32,level);
        } break;
      case "hurt":
        rush(bus,noise,t,2000,240,.20,.45);
        note(bus,t,"sawtooth",185*pitch,51,.23,.17);break;
      case "collapse": {
        rubble ??= brownNoise(ctx);
        rush(bus,rubble,t,940*pitch,115,1.12,.67,.7,"lowpass");
        note(bus,t,"sine",86*pitch,35,.86,.28,.025);
        note(bus,t+.085,"triangle",127*pitch,54,.57,.13,.028);
        // Stagger the stone fractures as the slab gives way.
        for(const [i,offset] of [0,.057,.15,.28,.43,.62].entries()) {
          const crack=t+offset*(.94+Math.random()*.12);
          const weight=.37*.77**i;
          rush(bus,noise,crack,(3400+Math.random()*1400)*pitch,420,.09+i*.008,weight,.78);
          rush(bus,rubble,crack+.014,490,100,.23,weight,.65,"lowpass");
        }
        break;
      }
      case "defeat":
        rush(bus,noise,t,4100*pitch,220,.24,.5,.72);
        note(bus,t,"sine",164*pitch,39,.52,.42);
        for(const [offset,hz,duration,level] of [
          [.08,466,.32,.16], [.27,370,.36,.15], [.49,294,.40,.14], [.73,175,.66,.12]
        ]) {
          note(bus,t+offset,"triangle",hz*pitch,hz*pitch*.78,duration,level,.012);
          note(bus,t+offset+.023,"sine",hz*pitch*2.01,hz*pitch*1.48,duration*.85,level*.35);
        }
        rush(bus,noise,t+.78,3200*pitch,170,.59,.13,1.4);
        break;
      case "crystal":
        for(const [delay,hz,level] of [[0,1046.5,.17],[.047,1568,.13],[.095,2093,.07]]) {
          note(bus,t+delay,"sine",hz*pitch,hz*pitch,.32,level);
        } break;
    }
  }

  // Eight bars in E minor. The last B major chord leads back into the opening phrase.
  async function renderSong() {
    const Offline=window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if(!Offline || rendering || song) return;
    rendering=true;
    try {
      const rate=32000, beat=60/160, bar=4*beat;
      const studio=new Offline(1,Math.round(rate*bar*8),rate);
      const bus=studio.destination, drums=whiteNoise(studio);
      const chords=[[52,55,59],[48,52,55],[43,47,50],[50,54,57],
        [52,55,59],[48,52,55],[45,48,52],[47,51,54]];
      const melody=[
        [71,76,79,78,76,71], [72,76,79,83,81,79],
        [79,74,71,74,78,79], [78,81,78,74,73,74],
        [76,79,83,86,83,81], [79,76,72,76,79,83],
        [81,76,72,74,76,78], [78,75,71,75,78,83]
      ];
      const hz=midi=>440*Math.pow(2,(midi-69)/12);
      for(let i=0;i<8;i++) {
        const chord=chords[i], start=i*bar;
        for(let k=0;k<8;k++) {
          const t=start+k*beat/2;
          const arp=hz(chord[[0,1,2,1,0,2,1,2][k]]+12);
          note(bus,t,"triangle",arp,arp,beat*.43,.085,.009);
          rush(bus,drums,t,7400,4600,.055,k%2?.09:.13,.7);
          if(k%2===0) {
            const bass=hz(chord[0]-12+(k===6?7:0));
            note(bus,t,"triangle",bass,bass,beat*.85,.29,.008);
            if(k%4===0) note(bus,t,"sine",142,41,.135,.50);
            else rush(bus,drums,t,3300,780,.13,.36,.65);
          }
        }
        const steps=[0,2,3,4,6,7];
        for(let j=0;j<steps.length;j++) {
          const t=start+steps[j]*beat/2, f=hz(melody[i][j]);
          const length=((steps[j+1]??8)-steps[j])*beat*.47;
          note(bus,t,"triangle",f,f,length,.25,.013);
          note(bus,t+.006,"sine",f*2.003,f*2,length*.82,.065,.018);
        }
      }
      song=await studio.startRendering();
      sync();
    } catch { /* Effects remain available on devices without offline rendering. */ }
    finally { rendering=false; }
  }

  function sync() {
    syncTrack();
    syncMixer();
  }

  function syncMixer() {
    if(!ctx) return;
    const t=ctx.currentTime;
    master.gain.setTargetAtTime(sound ? .75 : 0,t,.007);
    const playing=useInstrumental && sound && mode==="play" && ctx.state==="running";
    if(!playing && loop) {
      offset=(t-startedAt)%song.duration;
      loopGain.gain.cancelScheduledValues(t);
      loopGain.gain.setTargetAtTime(0,t,.006);
      loop.stop(t+.035);loop=null;loopGain=null;
    }
    if(mode!=="play" && mode!=="paused") offset=0;
    if(playing && song && !loop) {
      const src=ctx.createBufferSource(), gain=ctx.createGain();
      src.buffer=song;src.loop=true;src.connect(gain);gain.connect(master);
      gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.41,t+.03);
      src.onended=()=>{src.disconnect();gain.disconnect();};
      startedAt=t-offset;src.start(t,offset);loop=src;loopGain=gain;
    }
  }

  function unlock() {
    if(!sound) return;
    try {
      if(!ctx) {
        const Audio=window.AudioContext || window.webkitAudioContext;
        if(!Audio) return;
        ctx=new Audio();
        master=ctx.createGain();effects=ctx.createGain();effects.connect(master);
        const limiter=ctx.createDynamicsCompressor();
        limiter.threshold.value=-10;limiter.ratio.value=5;
        master.connect(limiter);limiter.connect(ctx.destination);
        noise=whiteNoise(ctx);ctx.onstatechange=sync;
        if(useInstrumental) renderSong();
      }
      if(ctx.state!=="running") ctx.resume().then(sync).catch(()=>{});
    } catch {}
  }

  function tone(from,to,duration,type="sine") {
    if(sound && ctx?.state==="running") note(effects,ctx.currentTime,type,from,to,duration,.09);
  }
  return {unlock,sync,effect,tone};
})();
