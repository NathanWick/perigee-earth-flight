// Sounds that go on for as long as something runs and move along with it: a
// propeller, a rocket, a ship's engine. A kind of a game asks for one with
// `hums` (docs/games.md, "Sounds that move along") and `loud`. Each is made
// here from a few tones and noise that never end, so nothing is downloaded.
// Only the loudest few sound. Farther off one is fainter, duller and to a
// side, and its pitch rises as it comes nearer, as the speed of sound says.
globalThis.hums=(()=>{
 const most=5,sound=343,limit=(n,a,b)=>Math.max(a,Math.min(b,n))
 // Tones as [type, hertz, level, how far it wavers, how often] and noise as
 // [filter, hertz, sharpness, level]. `reach` is where it is half as loud.
 const made={
  propeller:{reach:46,cut:900,tones:[['sawtooth',68,.075],['sawtooth',70.3,.07],['sawtooth',136,.045],['sawtooth',141,.04],['triangle',34,.1]],noise:[['bandpass',380,1,.05]]},
  rotor:{reach:40,cut:1100,tones:[['sawtooth',22,.12],['sawtooth',44.4,.07],['triangle',180,.02]],noise:[['bandpass',420,.8,.16]],beat:[11,.6]},
  jet:{reach:60,cut:5200,tones:[['sine',2150,.012],['sine',2890,.008]],noise:[['bandpass',700,.6,.22],['lowpass',220,.7,.25]]},
  rocket:{reach:80,cut:2600,tones:[['triangle',31,.09]],noise:[['lowpass',150,.8,.5],['bandpass',520,.5,.2]],beat:[17,.18]},
  motor:{reach:14,cut:1500,tones:[['sawtooth',46,.07],['sawtooth',92.5,.05],['square',23,.035]],noise:[['bandpass',900,1.2,.03]],beat:[23,.35]},
  // A few strings, far too calm for the hour: a slow waltz of our own. `tune` is
  // a note for each voice on every beat, in halftones from a, and - holds it.
  band:{reach:15,cut:2300,tones:[['sawtooth',440,.035],['sawtooth',330,.022],['triangle',110,.07]],noise:[],tune:{beat:.52,voices:[
   '10 - 14 17 - 15 14 - 12 10 - - 12 - 15 19 - 17 15 - 14 12 - - 14 - 17 22 - 21 19 - 17 15 - - 17 - 15 14 - 12 9 - 12 10 - -',
   '5 - 5 10 - 10 5 - 5 2 - - 3 - 3 10 - 10 9 - 9 5 - - 5 - 5 14 - 14 10 - 10 10 - - 9 - 9 5 - 5 3 - 3 2 - -',
   '-14 -7 -7 -14 -7 -7 -17 -10 -10 -17 -10 -10 -21 -14 -14 -21 -14 -14 -19 -12 -12 -19 -12 -12 -14 -7 -7 -10 -5 -5 -21 -14 -14 -21 -14 -14 -19 -12 -12 -14 -7 -7 -19 -12 -12 -14 -7 -7']}},
  steam:{reach:24,cut:700,tones:[['triangle',38,.14],['sine',76,.05]],noise:[['lowpass',170,.8,.16]],beat:[1.25,.55]}
 }
 const running=new Map()
 function start(ac,out,name){
  const q=made[name],gain=ac.createGain(),air=ac.createBiquadFilter(),body=ac.createGain(),side=ac.createStereoPanner?.(),parts=[],pitch=[],levels=[]
  gain.gain.value=0;air.type='lowpass';air.frequency.value=q.cut
  body.connect(air).connect(gain);side?gain.connect(side).connect(out):gain.connect(out)
  for(const [type,hz,level] of q.tones){
   const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=hz;g.gain.value=level;o.connect(g).connect(body);o.start();parts.push(o);pitch.push([o.frequency,hz]);levels.push([g.gain,level])
  }
  for(const [type,hz,sharp,level] of q.noise){
   const b=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();b.buffer=gameSounds.noise(ac);b.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=sharp;g.gain.value=level
   b.connect(f).connect(g).connect(body);b.start(0,Math.random()*1.5);parts.push(b);pitch.push([b.playbackRate,1])
  }
  if(q.beat){
   const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=q.beat[0];g.gain.value=.5*q.beat[1];body.gain.value=1-.5*q.beat[1];o.connect(g).connect(body.gain);o.start();parts.push(o);pitch.push([o.frequency,q.beat[0]])
  }
  return {gain,air,side,parts,pitch,levels,tune:q.tune&&{beat:q.tune.beat,from:now0(ac),voices:q.tune.voices.map(v=>v.split(' '))}}
 }
 const now0=ac=>ac.currentTime||0
 // The next beat of a tune: each voice goes to its note and swells anew.
 function play(r,pitch,now){
  const t=r.tune,n=Math.floor((now-t.from)/t.beat);if(n===t.n)return
  t.n=n
  t.voices.forEach((v,i)=>{
   const note=v[n%v.length];if(note==='-')return
   const [level,full]=r.levels[i];r.pitch[i][0].setTargetAtTime(220*2**(note/12)*pitch,now,.012)
   level.cancelScheduledValues?.(now);level.setTargetAtTime(full,now,.04);level.setTargetAtTime(full*.35,now+.2,.5)
  })
 }
 function stop(k,q,now){
  running.delete(k);q.gain.gain.cancelScheduledValues?.(now);q.gain.gain.setTargetAtTime(0,now,.15)
  for(const o of q.parts)try{o.stop(now+.9)}catch{}
  setTimeout(()=>q.gain.disconnect?.(),1100)
 }
 // How one is heard at the ear: `from` where it is, `v` its speed. Without air
 // only what the ear sits in is heard, through its floor.
 function heard(name,from,v,loud,ear,air=true,inside=false){
  const q=made[name],to=from.map((n,i)=>n-ear.p[i]),d=Math.hypot(...to),near=inside?.6*loud:air?loud/(1+(d/q.reach)**1.5):0
  const closing=d>1?-to.reduce((n,x,i)=>n+x*(v[i]-(ear.v?.[i]||0)),0)/d:0
  return {level:near,cut:inside?q.cut*.45:q.cut/(1+d/(9*q.reach)),pitch:inside?1:limit(sound/(sound-limit(closing,-250,250)),.6,1.8),pan:d>.5&&!inside?.85*Math.sin(Math.atan2(to[0],to[1])-ear.yaw):0}
 }
 // `list` holds {key,name,p,v,loud,inside} of all that run now.
 function step(list,ear,{ac,out,air=true}={}){
  const now=ac?.currentTime||0
  const loudest=!ac||!out?[]:list.map(o=>({o,q:heard(o.name,o.p,o.v,o.loud??1,ear,air,o.inside)})).filter(o=>o.q.level>.012).sort((a,b)=>b.q.level-a.q.level).slice(0,most)
  const keep=new Set(loudest.map(r=>r.o.key+r.o.name))
  for(const [k,q] of [...running])if(!keep.has(k))stop(k,q,now)
  for(const {o,q} of loudest){
   const k=o.key+o.name;if(!running.has(k))running.set(k,start(ac,out,o.name))
   const r=running.get(k);r.gain.gain.setTargetAtTime(q.level,now,.25);r.air.frequency.setTargetAtTime(q.cut,now,.2);r.side?.pan.setTargetAtTime(q.pan,now,.12)
   if(r.tune)play(r,q.pitch,now)
   else for(const [p,hz] of r.pitch)p.setTargetAtTime(hz*q.pitch,now,.15)
  }
 }
 return {step,heard,clear(){for(const [k,q] of [...running])stop(k,q,0)},get names(){return Object.keys(made)},get running(){return running.size}}
})()
