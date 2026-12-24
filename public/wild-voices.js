'use strict'
// The voices of animals. A call is a few notes. A note is what a throat does:
// a pitch that moves, breath behind it, a mouth that colours it. Every kind
// shares these voices and differs by pitch and size (lives.js, "voice"), and
// every individual by its own. A recording named call-<voice> in the sound
// bank replaces the made one.
globalThis.wildVoices=(()=>{
 // Strength of the overtones, and the pitch each voice was written at.
 const partials={
  pure:[1,.1,.035,.01],soft:[1,.42,.2,.09,.045,.02],
  throat:Array.from({length:26},(_,i)=>1/(i+1)**.85),
  brass:Array.from({length:22},(_,i)=>(i<4?.55+.15*i:1/(i-1.5)**.7)),
  reed:Array.from({length:24},(_,i)=>(i%2?.5:1)/(i+1)**.55)
 }
 const waves=new WeakMap(),noises=new WeakMap()
 function wave(ac,name){
  let all=waves.get(ac);if(!all)waves.set(ac,all={})
  if(!all[name]){
   const im=new Float32Array([0,...partials[name]])
   all[name]=ac.createPeriodicWave(new Float32Array(im.length),im)
  }
  return all[name]
 }
 function breath(ac){
  let b=noises.get(ac)
  if(!b){
   b=ac.createBuffer(1,Math.round(2.3*ac.sampleRate),ac.sampleRate)
   const a=b.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=2*Math.random()-1
   noises.set(ac,b)
  }
  return b
 }
 // Read a list of [part of the note, value] at one part, smoothly.
 function along(list,u){
  if(typeof list==='number')return list
  let i=1
  while(i<list.length-1&&list[i][0]<u)i++
  const [a,v]=list[i-1],[b,w]=list[i],f=Math.max(0,Math.min(1,(u-a)/Math.max(1e-6,b-a)))
  return v+(w-v)*f*f*(3-2*f)
 }
 // tone: overtones. f: pitch over the note. a: loudness over the note.
 // air: share of breath. mouth: [Hz, sharpness, share]. rough: [Hz, depth].
 // sway: [Hz, share of the pitch]. beat: [Hz, depth], a slow tremble.
 function note(ac,out,t,q,k,rnd){
  const len=q.len,n=Math.max(8,Math.ceil(len*(q.beat||q.sway?110:60))),pitch=new Float32Array(n),loud=new Float32Array(n)
  let drift=0
  const phase=6.28*rnd()
  for(let i=0;i<n;i++){
   const u=i/(n-1),at=u*len
   drift+=.25*((rnd()-.5)*(q.waver??.012)*2-drift*.3)
   const sway=q.sway?q.sway[1]*Math.sin(phase+6.283*q.sway[0]*at)*Math.min(1,3*u):0
   pitch[i]=Math.max(18,along(q.f,u)*(1+drift+sway))
   const beat=q.beat?1-q.beat[1]*(.5+.5*Math.sin(phase+6.283*q.beat[0]*at)):1
   const edge=Math.min(1,at/(q.rise??.02),(len-at)/(q.fall??.05))
   loud[i]=Math.max(0,along(q.a??1,u)*beat*Math.max(0,edge))
  }
  loud[0]=loud[n-1]=0
  const level=ac.createGain();level.gain.value=0
  level.gain.setValueCurveAtTime(loud,t,len)
  // The mouth: a few resonances side by side, and some of the throat itself.
  const throat=ac.createGain();throat.gain.value=1
  if(q.mouth){
   const plain=ac.createGain();plain.gain.value=q.plain??.25
   throat.connect(plain);plain.connect(level)
   for(const [hz,sharp,share,to] of q.mouth){
    const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=sharp
    f.frequency.setValueAtTime(Math.min(16000,hz*k),t)
    if(to)f.frequency.linearRampToValueAtTime(Math.min(16000,to*k),t+len*.6)
    const g=ac.createGain();g.gain.value=share
    throat.connect(f);f.connect(g);g.connect(level)
   }
  }else throat.connect(level)
  let source=throat
  if(q.rough){
   const am=ac.createGain(),lfo=ac.createOscillator(),depth=ac.createGain()
   am.gain.value=1-q.rough[1]/2;depth.gain.value=q.rough[1]/2
   lfo.type='triangle';lfo.frequency.value=q.rough[0]*(.93+.14*rnd())
   lfo.connect(depth);depth.connect(am.gain);am.connect(throat);source=am
   lfo.start(t);lfo.stop(t+len+.02)
  }
  if((q.air??0)<1){
   const o=ac.createOscillator(),g=ac.createGain()
   o.setPeriodicWave(wave(ac,q.tone||'soft'));o.frequency.value=pitch[0]
   o.frequency.setValueCurveAtTime(pitch,t,len)
   g.gain.value=1-(q.air??0);o.connect(g);g.connect(source)
   o.start(t);o.stop(t+len+.02)
  }
  if(q.air){
   const b=ac.createBufferSource(),g=ac.createGain()
   b.buffer=breath(ac);b.loop=true;g.gain.value=q.air*(q.mouth?2.2:.6)
   b.connect(g);g.connect(source);b.start(t,2*rnd());b.stop(t+len+.02)
  }
  level.connect(out)
 }
 // Each voice: the pitch it was written at, its trim, and its notes.
 // `h` is this animal's own pitch and r(a,b) picks between two values.
 const book={
  howl:[430,0.237,(h,r)=>{
   const len=r(3.1,5.4),top=h*r(.94,1.12),dip=r(.93,.99)
   return [{len,tone:'soft',f:[[0,h*.56],[.13,top*.97],[.3,top],[.55,top*dip],[.76,top*.96],[1,h*r(.5,.66)]],
    a:[[0,.2],[.14,.8],[.45,1],[.8,.75],[1,.1]],rise:.16,fall:.5,sway:[r(4.2,5.4),.007],waver:.008,air:.035,mouth:[[480,1.3,.9,760],[1150,2,.3]],plain:.5}]
  }],
  bark:[420,0.923,(h,r)=>Array.from({length:Math.round(r(1,3.4))},(_,i)=>({at:i*r(.36,.62),len:r(.13,.2),tone:'throat',f:[[0,h*.8],[.25,h*1.22],[1,h*.62]],
   a:[[0,1],[.4,.8],[1,0]],rise:.008,fall:.07,rough:[r(62,85),.55],air:.26,mouth:[[620,1.8,1],[1350,2.4,.7],[2500,3,.28]]}))],
  yelp:[620,0.462,(h,r)=>Array.from({length:Math.round(r(1,3))},(_,i)=>({at:i*r(.75,1),len:r(.34,.6),tone:'throat',f:[[0,h*.9],[.3,h*1.5],[.7,h*1.34],[1,h*.8]],
   a:[[0,.6],[.3,1],[.8,.7],[1,0]],rise:.03,fall:.13,rough:[r(75,105),.5],waver:.04,air:.22,mouth:[[1050,1.7,1],[2300,2.4,.8],[3700,3,.3]]}))],
  roar:[118,0.776,(h,r)=>{
   const big=r(1.6,2.5),out=[{len:big,tone:'throat',f:[[0,h*.72],[.3,h*1.35],[.6,h*1.2],[1,h*.6]],a:[[0,.35],[.3,1],[.65,.85],[1,0]],rise:.18,fall:.6,
    rough:[r(23,29),.6],waver:.05,air:.34,mouth:[[260,1.4,1,430],[720,1.8,.75],[1350,2.2,.32]]}]
   for(let i=0,t=big+.12;i<Math.round(r(2,6));i++,t+=r(.62,.8))out.push({at:t,len:.46,tone:'throat',f:[[0,h*1.05],[.3,h],[1,h*.62]],a:[[0,.75-.09*i],[1,0]],rise:.04,fall:.28,rough:[27,.6],air:.36,mouth:[[290,1.5,1],[700,2,.45]]})
   return out
  }],
  growl:[85,0.994,(h,r)=>{const len=r(.9,2.1);return [{len,tone:'throat',f:[[0,h*.9],[.4,h*1.16],[1,h*.84]],a:[[0,.4],[.35,1],[.75,.8],[1,0]],rise:.12,fall:.3,rough:[r(24,34),.8],waver:.06,air:.3,mouth:[[310,1.5,1],[840,2,.55],[1700,2.6,.2]]}]}],
  bellow:[125,0.95,(h,r)=>{const len=r(1.3,2.5);return [{len,tone:'throat',f:[[0,h*.86],[.35,h*1.12],[.7,h*1.18],[1,h*.8]],a:[[0,.35],[.3,.85],[.7,1],[1,0]],rise:.12,fall:.32,waver:.012,air:.05,
   mouth:[[280,2.2,1,520],[820,2.6,.35,1120],[2350,4,.12]],plain:.14}]}],
  bleat:[300,0.919,(h,r)=>Array.from({length:Math.round(r(1,2.5))},(_,i)=>({at:i*r(1.1,1.5),len:r(.55,.95),tone:'throat',f:[[0,h*.95],[.2,h*1.1],[1,h*.9]],a:[[0,.6],[.2,1],[.8,.75],[1,0]],rise:.05,fall:.16,
   beat:[r(8.5,11.5),.62],sway:[r(8.5,11.5),.022],air:.08,mouth:[[780,2.2,1],[1650,3,.62],[2850,4,.26]],plain:.12}))],
  whinny:[760,0.702,(h,r)=>{const len=r(1.5,2.2);return [{len,tone:'reed',f:[[0,h*.8],[.13,h*1.4],[.5,h*.95],[1,h*.42]],a:[[0,.5],[.15,1],[.6,.75],[1,.1]],rise:.05,fall:.22,
   beat:[r(10,12.5),.55],sway:[r(10,12.5),.065],waver:.02,air:.13,mouth:[[900,1.5,1,620],[1900,2.2,.6],[3100,3,.25]]},
   {at:len+.05,len:.5,air:.9,tone:'throat',f:h*.12,a:[[0,.5],[1,0]],fall:.3,rough:[26,.75],mouth:[[420,1.4,.7],[1300,2,.3]]}]}],
  grunt:[90,1.187,(h,r)=>Array.from({length:Math.round(r(2,5))},(_,i)=>({at:i*r(.36,.6),len:r(.15,.27),tone:'throat',f:[[0,h],[.4,h*1.12],[1,h*.8]],a:[[0,.9],[.5,1],[1,0]],rise:.025,fall:.1,
   rough:[r(30,42),.7],waver:.05,air:.34,mouth:[[380,1.8,1],[980,2.4,.45],[2100,3,.13]]}))],
  trumpet:[420,0.444,(h,r)=>{const len=r(1.1,2);return [{len,tone:'brass',f:[[0,h*.7],[.16,h*1.12],[.55,h*1.3],[.8,h*1.22],[1,h*.75]],a:[[0,.4],[.15,1],[.75,.95],[1,0]],rise:.05,fall:.25,
   rough:[r(68,88),.32],waver:.03,air:.17,mouth:[[850,1.1,1],[1900,1.6,.7],[3300,2.4,.3]]}]}],
  bugle:[1500,0.158,(h,r)=>{const len=r(2.3,3.6),out=[{len,tone:'pure',f:[[0,h*.27],[.14,h*.5],[.32,h*.98],[.5,h*1.06],[.8,h*1.03],[1,h*.42]],a:[[0,.35],[.25,.8],[.5,1],[.85,.8],[1,0]],rise:.1,fall:.2,waver:.012,air:.06}]
   for(let i=0;i<Math.round(r(0,4));i++)out.push({at:len+.18+i*.34,len:.2,tone:'throat',f:[[0,h*.13],[1,h*.09]],a:[[0,.45],[1,0]],rough:[34,.6],air:.3,mouth:[[500,1.6,1],[1200,2,.4]]})
   return out}],
  hoot:[330,0.354,(h,r)=>{let t=0;return [[.22,1],[.13,.55],[.2,.8],[.46,1],[.36,.75]].slice(0,Math.round(r(2.6,5.4))).map(([len,a],i)=>{const q={at:t,len:len+.06,tone:'pure',f:[[0,h*.94],[.3,h*1.03],[1,h*.92]],a:[[0,a*.7],[.4,a],[1,0]],rise:.05,fall:.1,waver:.006,air:.05};t+=len+[.19,.13,.32,.3,.3][i];return q})}],
  shriek:[2400,0.359,(h,r)=>[{len:r(.8,1.7),tone:'reed',f:[[0,h*.8],[.4,h*1.1],[1,h*.92]],a:[[0,.4],[.4,1],[.85,.8],[1,0]],rise:.1,fall:.16,rough:[r(80,130),.75],waver:.05,air:.66,mouth:[[2400,1.5,1],[4300,2,.55]]}]],
  whistle:[2700,0.164,(h,r)=>Array.from({length:Math.round(r(2,7))},(_,i)=>({at:i*r(.2,.27)+(i?.18:0),len:i?.17:.36,tone:'pure',f:[[0,h*(i?1.12:.86)],[.3,h*(1.08-.02*i)],[1,h*(.8-.012*i)]],a:[[0,.5],[.3,1-.07*i],[1,0]],rise:.018,fall:.07,waver:.014,air:.06}))],
  song:[3200,0.177,(h,r)=>{let t=0;const out=[];for(let i=0,n=Math.round(r(3,7));i<n;i++){const f=h*r(.7,1.3),len=r(.07,.2);out.push({at:t,len,tone:'pure',f:[[0,f],[.5,f*r(.8,1.35)],[1,f*r(.75,1.1)]],a:[[0,.6],[.4,1],[1,0]],rise:.012,fall:.04});t+=len+r(.03,.14)}return out}],
  chatter:[2600,0.436,(h,r)=>{let t=0;return Array.from({length:Math.round(r(5,12))},()=>{const f=h*r(.72,1.28),len=r(.035,.11),q={at:t,len,tone:'soft',f:[[0,f*1.15],[.4,f],[1,f*r(.65,1.1)]],a:[[0,1],[1,0]],rise:.006,fall:.03,air:.12,rough:[r(90,160),.35]};t+=len+r(.025,.11);return q})}],
  squawk:[1000,0.638,(h,r)=>Array.from({length:Math.round(r(1,3.2))},(_,i)=>({at:i*r(.55,.8),len:r(.3,.55),tone:'reed',f:[[0,h*.72],[.3,h*1.2],[.65,h*1.08],[1,h*.66]],a:[[0,.6],[.25,1],[.75,.85],[1,0]],rise:.02,fall:.09,rough:[r(88,125),.6],waver:.03,air:.2,mouth:[[1500,1.5,1],[2900,2.2,.7]]}))],
  quack:[310,1.2,(h,r)=>Array.from({length:Math.round(r(3,8))},(_,i)=>({at:i*r(.2,.25),len:r(.12,.17),tone:'reed',f:[[0,h*1.06],[.4,h],[1,h*.84]],a:[[0,1-.1*i],[.6,.9-.1*i],[1,0]],rise:.012,fall:.05,air:.1,rough:[70,.25],mouth:[[1150,3,1],[2350,3.4,.75],[3400,4,.3]],plain:.08}))],
  honk:[420,0.633,(h,r)=>Array.from({length:Math.round(r(1,3.4))},(_,i)=>({at:i*r(.42,.6),len:r(.22,.36),tone:'brass',f:[[0,h*.8],[.3,h*1.14],[1,h*.9]],a:[[0,.7],[.3,1],[1,0]],rise:.022,fall:.1,rough:[r(55,80),.4],air:.1,mouth:[[900,1.8,1],[1900,2.4,.6]]}))],
  croak:[105,1.352,(h,r)=>Array.from({length:Math.round(r(1,4))},(_,i)=>({at:i*r(.62,.85),len:r(.34,.58),tone:'throat',f:[[0,h*.92],[.4,h*1.08],[1,h*1.02]],a:[[0,.5],[.5,1],[1,0]],rise:.05,fall:.15,rough:[r(19,27),.7],mouth:[[260,2.4,1],[h>400?1900:640,3,.8],[1500,4,.2]],plain:.15}))],
  chirr:[4600,0.296,(h,r)=>Array.from({length:Math.round(r(3,8))},(_,i)=>({at:i*r(.3,.36),len:r(.17,.24),tone:'pure',f:h,a:[[0,.8],[.5,1],[1,0]],rise:.03,fall:.05,beat:[r(38,48),.95],waver:.003}))],
  buzz:[190,0.545,(h,r)=>[{len:r(.9,2.6),tone:'throat',f:[[0,h*.93],[.4,h*1.1],[1,h*.97]],a:[[0,.2],[.5,1],[1,0]],rise:.2,fall:.5,sway:[r(3,6),.03],waver:.03,mouth:[[700,1.2,1],[1900,1.6,.5]]}]],
  hiss:[1800,0.109,(h,r)=>[{len:r(.7,1.6),tone:'soft',air:1,f:h,a:[[0,.7],[.25,1],[1,0]],rise:.05,fall:.4,mouth:[[2600,.8,1],[5600,1,.8]]}]],
  rattle:[5200,0.212,(h,r)=>[{len:r(1,2.4),tone:'soft',air:1,f:h,a:[[0,.6],[.3,1],[1,.2]],rise:.05,fall:.2,rough:[r(48,60),.95],mouth:[[5200,1.3,1],[8600,1.6,.6]]}]],
  meow:[560,0.588,(h,r)=>[{len:r(.5,.95),tone:'throat',f:[[0,h*.86],[.35,h*1.26],[1,h*.8]],a:[[0,.4],[.3,1],[1,0]],rise:.05,fall:.18,waver:.015,air:.06,mouth:[[700,2,.8,1250],[2100,3,.6,1500],[3600,4,.2]],plain:.14}]]
 }
 // How long a call lasts and what it is made of, without sounding it.
 function score(call,hz,rnd=Math.random){
  const [,,notes]=book[call],r=(a,b)=>a+(b-a)*rnd()
  const list=notes(hz,r),length=Math.max(...list.map(q=>(q.at||0)+q.len))
  return {list,length}
 }
 function play(ac,call,hz,out,{rnd=Math.random,at=ac.currentTime+.02}={}){
  if(!book[call])return 0
  const [written,trim]=book[call]
  // Recordings are made at the written pitch. Don't stretch them far.
  const rate=Math.max(.6,Math.min(1.7,(hz/written)**.7))
  if(globalThis.fieldAudio?.play(ac,'call-'+call,rate,1,out))return 4/rate
  const {list,length}=score(call,hz,rnd),g=ac.createGain()
  g.gain.value=trim;g.connect(out)
  // A bigger body has a longer throat, so its mouth rings lower too.
  const k=(hz/written)**.55
  for(const q of list)note(ac,g,at+(q.at||0),q,k,rnd)
  return length
 }
 return {play,score,calls:Object.keys(book)}
})()
