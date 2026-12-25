// Music for the moment. Nobody wrote it down: clocks, Titans, wind and drums
// (audio/score.mp3) are put together note by note while you play. moment.js
// says how things feel, and the tables below say how that sounds.
//
// One number drives it all: `heat`, from 0 to 1, is how close something great
// is and how much it threatens. As it rises the clock quickens, more clocks
// join, and the Titans speak lower, louder and closer together. There is no
// tune. Nathan chose this by ear, and drums and chants for space.
globalThis.music=(()=>{
 const key='nmc.music'
 // The parts. heat: what a place has of its own. deep: semitones up or down
 // for the ground under everything. clock: [who ticks, how loud]. wind, and
 // titan, are how loud those are. rest: seconds of nothing, because music that
 // never stops is soon a noise. kin: `clocks`, or `drums` for space.
 const parts={
  dawn:{heat:.1,deep:3,clock:['wall',.8],wind:1,titan:.6,rest:[35,75],soon:3},
  day:{heat:.06,deep:2,clock:['wall',.7],wind:.9,titan:.5,rest:[60,120]},
  dusk:{heat:.12,deep:0,clock:['wall',.85],wind:1,titan:.8,rest:[40,80],soon:4},
  night:{heat:.1,deep:-2,clock:['tower',.8],wind:.8,titan:.9,rest:[45,90]},
  town:{heat:.05,deep:3,clock:['watch',.8],wind:.5,titan:.35,rest:[70,130]},
  sky:{heat:.15,deep:2,clock:['watch',.9],wind:1.3,titan:.6,rest:[25,50],soon:4},
  rain:{heat:.14,deep:0,clock:['wall',.8],wind:.6,titan:.7,rest:[40,80],soon:5},
  snow:{heat:.05,deep:4,clock:['watch',.9],wind:1.2,titan:.45,rest:[50,90],soon:5},
  storm:{heat:.3,deep:-1,clock:['wall',1],wind:1,titan:1,rest:[15,30],soon:3},
  titan:{heat:.3,deep:0,clock:['wall',1],wind:1,titan:1.1,rest:[12,25],soon:2},
  deep:{heat:.12,deep:-3,clock:['tower',.9],wind:.7,titan:1,rest:[45,90]},
  water:{heat:.12,deep:-2,clock:['tower',.8],wind:.5,titan:.9,rest:[40,80]},
  after:{heat:.05,deep:-2,clock:['tower',.8],wind:.9,titan:.8,rest:[20,40],soon:1},
  space:{kin:'drums',heat:.1,deep:0,wind:.8,titan:.7,rest:[25,50],soon:3}
 }
 // Beats a minute at rest and at the very most: a sprinting heart. Faster
 // than that a clock is no longer a clock.
 const pace=[56,152]
 const clocks={wall:['tick','tock'],watch:['watch','watch'],tower:['clunk','tock']}
 // One answer to something big: [voice, pitch, seconds later, level]. The
 // same one is never played twice running.
 const hits={
  // It is on its way.
  omen:[[['stone',33,0,.8]],[['bell',43,0,.6],['stone',31,1.4,.6]],[['beast',33,0,.75]],[['tread',35,0,.5],['stone',35,.8,.7]]],
  // It struck.
  blow:[[['tread',33,0,1],['beast',35,1.1,.8]],[['tread',31,0,1],['stone',33,.7,.8],['bell',41,2.4,.5]],[['tread',34,0,1],['tread',30,1.7,.6],['beast',31,2.1,.7]]],
  // Something huge is here. It walks up, then it speaks.
  arrival:[[['tread',35,0,.45],['tread',34,1.9,.7],['tread',33,3.8,1],['beast',34,4.6,.8]],[['beast',36,0,.8],['tread',32,2.8,.9]],[['stone',35,0,.7],['tread',33,2.2,.9],['bell',43,3,.5]]],
  // The moment turns against you.
  turn:[[['tread',36,0,.8],['stone',36,.3,.6]],[['beast',38,0,.7]],[['tread',35,0,.7],['tread',35,.55,.8]],[['bell',42,0,.7],['tread',33,.1,.6]]],
  // You came through it.
  over:[[['bell',43,0,.6]],[['bell',47,0,.5],['bell',43,2.6,.45]],[['bell',40,0,.55],['stone',31,1.2,.25]]]
 }
 // Seconds before the same kind may sound again. What is rare stays large.
 const spare={omen:45,blow:10,arrival:60,turn:45,over:30}
 const loud={bed:.32,air:.15,titan:1.6,giant:1.6,tick:.19,tock:.19,watch:.15,clunk:.2,beast:1.15,stone:1,bell:.9,tread:1.15,big:1.1,mid:.5,hand:.36,wood:.17,chant:.42,choir:.2}
 const sat=v=>Math.max(0,Math.min(1,v)),ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t
 const pick=a=>a[Math.floor(Math.random()*a.length)],between=(a,b)=>a+(b-a)*Math.random()
 let volume=60
 try{const saved=localStorage.getItem(key);if(saved!=null&&saved!==''&&Number.isFinite(+saved))volume=Math.max(0,Math.min(100,+saved))}catch{}
 let device,bank,bus,base,time,deep,asked=false
 let mood='',wanted='',since=0,heat=0,lastAt=0
 // Whether it plays, until when, and the beat that comes next.
 let resting=true,until=0,wake=0,beat=0,count=0,from=0,to=0
 let bedAt=0,windAt=0,speakAt=0,spoke=0,next=0,fuse=0
 let rings=0,struck=0,feel,told={},said={}

 // Half the sample rate of the effects is enough for these notes, and takes
 // half the memory. Browsers that refuse it decode at the usual rate.
 async function load(ac){
  const info=globalThis.scoreBank
  if(!info||asked)return
  asked=true
  try{
   const res=await fetch('./audio/score.mp3?v='+info.version)
   if(!res.ok)return
   const bytes=await res.arrayBuffer()
   let small=ac
   try{small=new OfflineAudioContext(2,1,info.rate)}catch{}
   bank=await small.decodeAudioData(bytes)
  }catch{asked=null /* Play goes on without music. */}
 }
 function wire(ac,out){
  device=ac
  bus=ac.createGain();base=ac.createGain();time=ac.createGain();deep=ac.createGain()
  bus.gain.value=deep.gain.value=base.gain.value=time.gain.value=0
  base.connect(bus);time.connect(bus);bus.connect(out);deep.connect(out)
  wake=ac.currentTime+3;mood=wanted='';next=rings=struck=0;told={};fresh()
 }
 function fresh(){resting=true;heat=beat=count=bedAt=windAt=speakAt=from=to=0}
 // One note, from the nearest pitch that was made. Of several made alike, any
 // may sound, so that no two ticks are quite the same. No filters, no effects.
 function note(voice,pitch,at,level,layer){
  const takes=scoreBank.takes[voice],far=Math.min(...takes.map(t=>Math.abs(t[0]-pitch))),take=pick(takes.filter(t=>Math.abs(t[0]-pitch)===far))
  at=Math.max(at,device.currentTime)
  const src=device.createBufferSource(),gain=device.createGain(),rate=2**((pitch-take[0]+between(-.05,.05))/12)
  src.buffer=bank;src.playbackRate.value=rate;gain.gain.value=level*loud[voice]
  src.connect(gain);gain.connect(layer)
  src.start(at,take[1],take[2])
  src.onended=()=>gain.disconnect?.()
 }
 const nameOf=q=>q.after>.12?'after':q.place!=='open'&&parts[q.place]?q.place:parts[q.light]?q.light:'day'
 // Which part it is, and whether it plays or rests.
 function choose(now,q){
  const name=nameOf(q)
  if(name!==wanted){wanted=name;since=now}
  // Walking past a cave mouth is not a change of mood.
  if(name!==mood&&(!mood||now-since>=(parts[name].soon<3?0:5))){
   const m=parts[name],was=parts[mood]
   if(!mood)wake=Math.max(wake,now+(m.soon||4))
   else if(resting)wake=m.soon?now+m.soon:Math.min(wake,now+between(10,25))
   if(was&&was.kin!==m.kin){beat=now+1.2;count=0}
   mood=name
  }
  const near=heat>.24
  if(resting&&(now>=wake||near)){resting=false;until=now+between(45,80);beat=now+.1;count=0;bedAt=windAt=now+.05;speakAt=now+between(2,6);from=now+between(1,4);to=from+between(14,24)}
  // It never leaves while something is close.
  if(near)until=Math.max(until,now+12)
  if(!resting&&now>=until){resting=true;wake=now+between(...parts[mood].rest)}
 }
 // What lies under it: the dark, the wind, and the Titans.
 function under(now){
  const m=parts[mood]
  if(resting)return
  if(now>=bedAt){bedAt=now+9;note('bed',38+m.deep,now+.05,mix(.3,1,heat),base)}
  if(now>=windAt){windAt=now+7;note('air',60+m.deep,now+.05,m.wind*mix(.6,1.2,heat),base)}
  if(now>=speakAt){
   // Two of them, one that lows and one that grinds. Closer means sooner,
   // until one speaks over the other.
   speakAt=now+mix(21,5.2,ramp(0,.9,heat))*between(.8,1.2)
   if(now>rings-3)note(spoke++%2?'titan':'giant',36+m.deep/2+between(-1,1),now+.05,m.titan*mix(.5,1,heat),base)
  }
 }
 // Time itself, a beat at a time.
 function clockwork(m,at){
  const [who,level]=m.clock,n=count,pair=clocks[who]
  // Where it is calm the clock comes and goes. Something close keeps it.
  if(at>=to){from=at+between(8,18);to=from+between(12,22)}
  const here=heat>=.25||at>=from
  if(here&&at>rings-1.5){
   const accent=n%4===0?1:n%4===2?.85:.7
   if(heat>.4||n%16<14)note(pair[n%2],60+(who==='tower'?-2:0),at,level*accent*between(.85,1)*mix(.8,1.15,heat),time)
   // A second clock finds the gaps, then a third that never agrees.
   const half=ramp(.38,.7,heat),third=ramp(.55,.85,heat)
   if(half)note('watch',61,at+30/tempo(),half*.75*between(.75,1),time)
   if(third&&n%3===0)note('clunk',60,at,third*.9,time)
  }
  // The ground, when it is very near.
  const step=ramp(.55,.95,heat)
  if(step&&n%(heat>.85?4:8)===0)note('tread',33+between(-1,1),at,.25+.6*step,base)
 }
 // Twelve small steps to a bar. Far out there is one drum in the dark and
 // somebody humming. A world that comes closer wakes the others.
 function drums(m,at){
  const i=count%12,bar=Math.floor(count/12),mid=ramp(.22,.5,heat),full=ramp(.55,.85,heat),hit=(v,p,l)=>note(v,p,at+between(0,.008),l,time)
  if(i===0||i===8&&bar%2)hit('big',36,mix(.42,.95,heat)*(i?.6:1))
  if(mid){if(i===3||i===6||i===9)hit('big',i===6?36:38,mid*mix(.3,.7,heat));if(i%3)hit(i%6>3?'mid':'hand',i%6>3?36:60,mid*between(.55,1))}
  if(full&&i%3===0)hit('hand',63,full*between(.6,.9))
  if(i%3===0&&(heat>.25||bar%4!==3))hit('wood',60,mix(.6,1,heat)*(i%6?.75:1))
  if(i===0){
   if(bar%2||heat>.3)note('chant',[38,38,36,41][(bar>>1)%4],at,mix(.4,.95,heat),base)
   else note('choir',[50,48,53,50][(bar>>1)%4],at,1,base)
   if(full&&bar%2)note('chant',[50,53,48,50][(bar>>1)%4],at+.1,.7*full,base)
   if(full&&bar%4===1)note('tread',33,at,.8*full,base)
  }
 }
 const tempo=()=>mix(pace[0],pace[1],ramp(.12,1,heat))
 function play(now){
  if(beat<now-.02)beat=now+.05
  while(beat<now+.24&&!resting){
   const m=parts[mood]
   if(m.kin==='drums'){drums(m,beat);beat+=20/Math.min(tempo(),135)}
   else{clockwork(m,beat);beat+=60/tempo()}
   count++
  }
 }
 // Before a very large blast everything stops but a small watch. It ticks
 // lightly, a little quicker at the end, and is silent for the last three
 // seconds. `fuse` is the moment of the blast.
 function countdown(now){
  if(next<now-.02)next=now+.1
  while(next<now+.24){
   const last=fuse-next
   if(last<3.25)return
   note('watch',61,next,.7+.3*ramp(14,4,last),time)
   next+=last<7?.5:1
  }
 }
 // Something big: one deep answer, over whatever else is playing. It is told
 // by moment.js, or by anything that reports a `drama` of its own.
 function hit(f){
  const what=hits[f?.what]?f.what:'blow',power=sat(f?.power??.7)
  if(!volume||!bank||!device||device.state==='suspended'||power<.1)return false
  const now=device.currentTime
  // The breath before a blast stays empty.
  if(what!=='blow'&&(feel?.hush>.4||now<rings-3))return false
  if(now<(told[what]??-1e9)+spare[what])return false
  told[what]=now;rings=now+8;if(what==='blow')struck=now+9
  const all=hits[what],i=said[what]=said[what]==null?Math.floor(Math.random()*all.length):(said[what]+1+Math.floor(Math.random()*(all.length-1)))%all.length
  // Music fades with its slider. So does this.
  deep.gain.setTargetAtTime((volume/100)**1.5,now,.01)
  for(const [voice,pitch,late,level] of all[i])note(voice,pitch,now+.03+late,level*(.4+.6*power),deep)
  return true
 }
 globalThis.signals?.on('drama',hit)
 // Called about twelve times a second while sound is on.
 function step(ac,out){
  if(ac!==device)wire(ac,out)
  const now=ac.currentTime,q=feel=globalThis.moment?.read()
  if(!volume||!q){deep.gain.setTargetAtTime(0,now,.2);bus.gain.setTargetAtTime(0,now,.2);return}
  if(!bank){if(asked===false)load(ac);return}
  const dt=Math.max(0,Math.min(1,now-lastAt));lastAt=now
  const mute=q.hush>.4,counted=q.fuse!=null
  bus.gain.setTargetAtTime(mute?0:(volume/100)**1.5*(1-q.hush),now,mute?.15:.8)
  base.gain.setTargetAtTime(counted||resting?0:now<rings-2?.6:1,now,counted?.8:resting?3:1)
  time.gain.setTargetAtTime(resting&&!counted?0:1,now,.4)
  if(mute){
   // What announced the blast stops too. Its answer may ring out.
   if(now>=struck)deep.gain.setTargetAtTime(0,now,.35)
   // Not a note until it is over. Then begin again from nothing.
   next=0;mood='';fresh();wake=now+1
   return
  }
  if(counted){fuse=now+q.fuse;fresh();wake=now+2;countdown(now);return}
  choose(now,q)
  // It rises with what comes closer, and takes its time to settle.
  const aim=Math.max(parts[mood].heat,q.danger||0,q.pull||0)
  heat+=(aim-heat)*(1-Math.exp(-dt/(aim>heat?1.3:5)))
  under(now);play(now)
 }
 function setVolume(v){
  volume=Math.max(0,Math.min(100,Math.round(v)||0))
  try{localStorage.setItem(key,volume)}catch{}
 }
 const slider=typeof document!=='undefined'&&document.getElementById?.('musicVolume')
 if(slider){
  const label=document.getElementById('musicRead')
  const show=()=>{label.textContent=volume?volume+'%':'Off';slider.setAttribute('aria-valuetext',volume?volume+' percent':'Off')}
  slider.value=volume;show()
  slider.oninput=()=>{setVolume(+slider.value);show()}
 }
 return {step,hit,setVolume,parts,pace,hits,tempo,get volume(){return volume},get mood(){return mood},get heat(){return heat},get ready(){return !!bank}}
})()
