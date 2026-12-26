// Sounds a game can name in a rule: `sound:'snap'` at the ear, or
// {voice:'snap',at:'stalker'} from where something is. Each is made here from
// tones and noise when it is needed, so there is nothing to download. The
// names are gameCheck.sounds, and every game may use all of them.
globalThis.gameSounds=(()=>{
 const between=(a,b)=>a+(b-a)*Math.random(),spread=(n,f)=>Array.from({length:n},(_,i)=>f(i))
 const noises=new WeakMap()
 function noise(ac){
  if(!noises.has(ac)){const b=ac.createBuffer(1,2*ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=2*Math.random()-1;noises.set(ac,b)}
  return noises.get(ac)
 }
 // One small kit for one sound: everything in it ends by itself.
 function kit(ac,out){
  const t0=ac.currentTime+.02
  const shape=(g,at,rise,length,level)=>{g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,level),at+rise);g.gain.exponentialRampToValueAtTime(.0001,at+length)}
  const pass=(type,hz,q)=>{const f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;return f}
  function run(src,at,length,rise,level,filter){
   const g=ac.createGain();shape(g,at,Math.min(rise,.8*length),length,level)
   filter?src.connect(filter).connect(g):src.connect(g);g.connect(out);src.start(at);src.stop(at+length+.02);src.onended=()=>g.disconnect?.()
  }
  return {
   // A tone from one pitch to another.
   tone(from,to,late,length,level,{type='sine',rise=.01,filter,shake}={}){
    const o=ac.createOscillator(),at=t0+late;o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+length)
    if(shake){const l=ac.createOscillator(),d=ac.createGain();l.frequency.value=shake[0];d.gain.value=shake[1];l.connect(d).connect(o.frequency);l.start(at);l.stop(at+length)}
    run(o,at,length,rise,level,filter&&pass(...filter))
   },
   // Air, leaves, twigs: a slice of noise through one filter.
   hiss(hz,q,late,length,level,{rise=.005,type='bandpass',to}={}){
    const b=ac.createBufferSource(),at=t0+late,f=pass(type,hz,q);b.buffer=noise(ac);b.loop=true;b.loopStart=between(0,1.5);b.playbackRate.value=between(.9,1.1)
    if(to)f.frequency.exponentialRampToValueAtTime(to,at+length)
    run(b,at,length,rise,level,f)
   }}
 }
 const made={
  snap(k){for(const [t,l] of [[0,1],[.035,.6],[.09,.35]]){k.hiss(between(1500,2300),2.5,t,.05,.5*l);k.tone(320,120,t,.05,.16*l)}},
  rustle(k){spread(9,i=>k.hiss(between(2400,4200),1.4,i*.075+between(0,.04),between(.08,.2),between(.05,.16),{rise:.03}))},
  creak(k){let t=0;spread(17,i=>{k.tone(between(150,170)+i*7,120+i*6,t,.06,.13,{type:'sawtooth',filter:['bandpass',620+22*i,7]});t+=.045+.05*Math.sin(Math.PI*i/17)})},
  whisper(k){spread(8,i=>{const t=i*.21+between(0,.05);k.hiss(between(1300,2600),4,t,between(.13,.24),.17,{rise:.05,to:between(1500,3400)});if(i%3===1)k.hiss(5600,2,t+.09,.12,.07,{rise:.03})})},
  breath(k){k.hiss(900,1.6,0,.95,.13,{rise:.55,to:1500});k.hiss(700,1.4,1.1,1.25,.17,{rise:.2,to:360});k.tone(74,62,1.15,1,.03,{type:'sawtooth',filter:['lowpass',240,1]})},
  knock(k){spread(3,i=>{k.tone(190,82,i*.34,.16,.42);k.hiss(480,3,i*.34,.05,.3)})},
  growl(k){for(const hz of [46,49.5,69])k.tone(hz*1.15,hz*.8,0,2.1,.13,{type:'sawtooth',rise:.5,filter:['lowpass',330,3],shake:[23,7]});k.hiss(260,1.5,.1,1.9,.08,{rise:.7})},
  sting(k){for(const hz of [622,659,932,988,1397])k.tone(hz,hz*1.012,0,1.5,.035,{type:'sawtooth',rise:.012,filter:['bandpass',1800,.6],shake:[7,6]});k.tone(74,33,0,1.4,.4)},
  shriek(k){for(const hz of [698,740,1047,1109,1568])k.tone(hz*.8,hz*1.5,0,1.7,.05,{type:'sawtooth',rise:.03,filter:['bandpass',2100,.7],shake:[31,40]});k.hiss(2600,.8,0,1.6,.18,{rise:.04,to:4300});k.tone(88,28,0,1.8,.5)},
  bell(k){for(const [n,l,d] of [[1,.16,4],[2.01,.1,3],[2.76,.07,2.2],[4.07,.04,1.4],[.5,.1,4.4]])k.tone(174*n,173*n,0,d,l,{rise:.004})},
  gate(k){let t=0;spread(24,i=>{k.tone(240+9*i,210+9*i,t,.09,.09,{type:'sawtooth',filter:['bandpass',1150+18*i,9]});t+=.055});k.tone(130,60,t+.05,.5,.4);k.hiss(1900,3,t+.05,.25,.16)},
  paper(k){spread(7,i=>k.hiss(between(3600,6500),1,i*.05+between(0,.03),between(.03,.09),between(.06,.15),{type:'highpass',rise:.008}))},
  shatter(k){k.hiss(4600,.9,0,.14,.28,{type:'highpass',rise:.004});spread(14,i=>{const t=.02+i*.06+between(0,.04),hz=between(2100,5200);k.tone(hz,hz*.97,t,between(.08,.22),.07*Math.exp(-t*1.6),{rise:.003});k.hiss(between(3400,6200),2,t,.04,.09*Math.exp(-t*1.5),{rise:.003})})},
  crash(k){k.tone(108,34,0,.7,.34,{rise:.01});k.hiss(1600,1.4,0,.18,.34,{rise:.005,to:520});k.hiss(320,.9,.08,1.3,.28,{rise:.04,to:95});spread(8,i=>{const t=.08+i*.11+between(0,.05);k.hiss(between(900,2100),2.2,t,.07,.18*Math.exp(-t),{rise:.004});k.tone(between(140,260),70,t,.1,.14*Math.exp(-t))})},
  propeller(k){for(const [hz,l] of [[68,.075],[70.2,.068],[136,.042],[140.8,.038]])k.tone(hz,hz*.97,0,6.2,l,{type:'sawtooth',rise:2.4,filter:['lowpass',250,.8]});k.hiss(360,1.1,0,6,.045,{rise:2.2,to:240})},
  siren(k){for(const [a,b,l] of [[240,490,.065],[243,496,.05]]){k.tone(a,b,0,2.5,l,{type:'triangle',rise:.8,filter:['lowpass',760,1]});k.tone(b,200,2.45,3.1,l*.85,{type:'triangle',rise:.15,filter:['lowpass',700,1]})}},
  tram(k){k.hiss(220,1.2,0,2.3,.09,{rise:.6,to:165});for(const t of [.3,.68]){k.tone(988,982,t,.7,.055,{rise:.004});k.tone(2480,2460,t,.32,.022,{rise:.003})}},
  cicada(k){spread(6,i=>{const t=i*.56+between(0,.06);k.hiss(between(3900,4800),3.6,t,.68,.075,{rise:.22,to:between(3700,4500)});k.hiss(between(5200,6100),4.5,t+.06,.55,.04,{rise:.18})})},
  simmer(k){k.hiss(2200,1.5,0,2.6,.045,{rise:.5,to:1800});spread(10,i=>{const t=.12+i*.23+between(0,.08),hz=between(240,480);k.tone(hz,hz*1.45,t,.055,.045,{rise:.012})})},
  clink(k){k.tone(1760,1748,0,.26,.065,{rise:.003});k.tone(3120,3100,0,.14,.03,{rise:.003});k.hiss(920,3,.06,.04,.07,{rise:.003})},
  tick(k){spread(4,i=>{const t=i*.85,hi=i%2===0;k.hiss(hi?1950:1520,3.2,t,.028,.12,{rise:.002});k.tone(hi?520:430,hi?220:180,t,.028,.055,{rise:.002})})},
  fire(k){k.hiss(250,.8,0,3.4,.12,{rise:.55,to:190});spread(14,i=>{const t=.08+i*.22+between(0,.12);k.hiss(between(2800,5400),2.6,t,between(.018,.045),between(.05,.13),{rise:.003})})},
  ring(k){k.tone(2460,2445,0,4.2,.032,{rise:.35});k.tone(2464,2449,.05,3.8,.018,{rise:.4})},
  steps(k){spread(6,i=>{const t=i*.48+between(0,.03),w=Math.sin(Math.PI*(i+.5)/6);k.tone(between(640,760),260,t,.045,.09*w,{rise:.003});k.hiss(between(1400,2100),2,t+.01,.055,.07*w,{rise:.005})})},
  snore(k){k.hiss(210,1.1,0,1.7,.3,{rise:1,to:420});spread(15,i=>k.tone(between(52,58),44,.15+i*.1,.1,.05+.13*Math.sin(Math.PI*i/14),{type:'sawtooth',filter:['lowpass',260,2]}));k.hiss(520,.8,2.1,1.7,.16,{rise:.5,to:170})},
  roar(k){for(const [hz,l] of [[58,.2],[61.5,.17],[87,.14],[131,.08]]){k.tone(hz*.8,hz*1.7,0,.5,l,{type:'sawtooth',rise:.2,filter:['lowpass',700,2],shake:[29,9]});k.tone(hz*1.7,hz*.6,.45,2.4,l,{type:'sawtooth',rise:.06,filter:['lowpass',560,2],shake:[24,11]})}k.hiss(480,.8,.1,2.6,.28,{rise:.35,to:180})}
 }
 // The faint ones, a little closer to the rest.
 const nearer={creak:2.4,whisper:2,breath:1.8,rustle:1.4,simmer:1.5,tick:1.5,clink:1.4,steps:1.5,cicada:1.3,fire:1.3}
 // `p` is where it comes from. Farther off it is fainter, duller and to a side.
 function play(name,p){
  if(!made[name]||typeof ac==='undefined'||!ac||typeof fxBus==='undefined'||!fxBus||!audio||paused)return false
  const gain=ac.createGain();let level=1,out=fxBus
  if(p){
   const eye=globalThis.vantage?.view,[x,y]=alpine.local(eye||s),yaw=eye?.yaw??s.yaw,d=Math.hypot(p[0]-x,p[1]-y);level=1/(1+d/16)
   if(level<.08)return false
   const air=ac.createBiquadFilter();air.type='lowpass';air.frequency.value=14000/(1+d/14);air.connect(out);out=air
   if(ac.createStereoPanner&&d>.5){const side=ac.createStereoPanner();side.pan.value=.85*Math.sin(Math.atan2(p[0]-x,p[1]-y)-yaw);side.connect(out);out=side}
  }
  gain.gain.value=level*(nearer[name]||1);gain.connect(out)
  made[name](kit(ac,gain));return true
 }
 return {play,noise,make:(name,ac,out)=>made[name](kit(ac,out)),get names(){return Object.keys(made)}}
})()

// Fear as one number from 0 to 1. The ears get a heartbeat that quickens and
// then static, the picture closes in from its edges and breaks up. A game sets
// it with `nerves`, and it eases off by itself when the game no longer does.
globalThis.nerves=(()=>{
 const ramp=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
 let want=0,level=0,then=0,beat=0,hum=null,grain=null
 function sound(){
  if(typeof ac==='undefined'||!ac||typeof fxBus==='undefined'||!fxBus||!audio)return
  const now=ac.currentTime
  if(!hum&&want>.02){
   const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=gameSounds.noise(ac);b.loop=true;f.type='highpass';f.frequency.value=1100;g.gain.value=0
   b.connect(f).connect(g).connect(fxBus);b.start();hum={b,g,ac}
  }
  hum?.g.gain.setTargetAtTime(.075*ramp(.4,1,want),now,.12)
  if(want<.08)return
  // Two thuds and a rest, from a calm 62 to 150 a minute.
  if(beat<now)beat=now+.05
  while(beat<now+.3){
   for(const [late,l] of [[0,1],[.17,.7]]){
    const o=ac.createOscillator(),g=ac.createGain(),at=beat+late*(1-.35*want);o.frequency.setValueAtTime(78,at);o.frequency.exponentialRampToValueAtTime(38,at+.14)
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(l*(.16+.34*want),at+.015);g.gain.exponentialRampToValueAtTime(.0001,at+.2);o.connect(g).connect(fxBus);o.start(at);o.stop(at+.22)
   }
   beat+=60/(62+88*want)
  }
 }
 function set(n){want=Math.max(0,Math.min(1,n||0));sound()}
 function clear(){want=level=0;if(hum){try{hum.b.stop();hum.g.disconnect()}catch{}hum=null}}
 function tiles(){
  return grain=[0,1,2,3].map(()=>{
   const c=document.createElement('canvas');c.width=c.height=128;const pen=c.getContext('2d'),q=pen.createImageData(128,128)
   for(let i=0;i<q.data.length;i+=4){const v=Math.random()*235;q.data[i]=q.data[i+1]=q.data[i+2]=v;q.data[i+3]=Math.random()*255}
   pen.putImageData(q,0,0);return c
  })
 }
 function draw(ctx,W,H,dpr){
  const now=performance.now(),dt=Math.min(.1,(now-then)/1000);then=now
  level+=(want-level)*(1-Math.exp(-dt*(want>level?9:2.2)))
  if(level<.01)return
  ctx.save();ctx.globalAlpha=1
  const big=Math.hypot(W,H)/2,edge=ctx.createRadialGradient(W/2,H/2,big*(.62-.36*level),W/2,H/2,big)
  edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(1,'rgba(0,0,0,'+(.35+.6*level)+')');ctx.fillStyle=edge;ctx.fillRect(0,0,W,H)
  const broken=ramp(.3,1,level)
  if(broken>0&&ctx.createPattern){
   const tile=(grain||tiles())[Math.floor(now/50)%4],k=2*dpr;ctx.globalAlpha=.62*broken
   ctx.save();ctx.scale(k,k);ctx.fillStyle=ctx.createPattern(tile,'repeat');ctx.fillRect(0,0,W/k+1,H/k+1);ctx.restore()
   // Lines that slip, more of them the worse it gets. Never the whole picture
   // at once, and never a bright flash.
   const step=Math.floor(now/90),n=Math.floor(7*ramp(.5,1,level))
   for(let i=0;i<n;i++){const r=Math.abs(Math.sin(step*12.9+i*78.2)*43758.5)%1,h=(2+22*(r*7%1))*dpr;ctx.globalAlpha=.3*broken;ctx.fillStyle=i%2?'#0a0c0d':'#aab4b2';ctx.fillRect(0,r*H,W,h)}
  }
  ctx.restore()
 }
 return {set,clear,draw,get level(){return level},get want(){return want}}
})()
