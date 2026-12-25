// Music for the moment. It is not a recording: single notes of low strings,
// horn, choir and drum (audio/score.mp3) are put together while you play.
// moment.js says how things feel, and the tables below say how that sounds.
//
// There is one theme for the whole game, and it is a heartbeat over a deep
// bass. `drive`, from 0 to 1, is how hard it goes. A quiet morning is the same
// music as a fight, with the same heart far behind it, so any place can grow
// into any other without a seam and nothing ever starts over.
globalThis.music=(()=>{
 const key='nmc.music'
 // E natural minor, whose notes are those of the village bells. What the bass
 // stands on, bar by bar, and the call that the horns make over it in a chase:
 // [beat, degree of the scale, beats held].
 const scale=[0,2,3,5,7,8,10],under=[1,7,6,3,4,1,5,1]
 const call=[[[0,1,2],[2,5,2]],[[0,4,1],[1,3,1],[2,2,2]],[[0,3,2],[2,6,2]],[[0,5,4]],
  [[0,1,2],[2,5,2]],[[0,6,1],[1,5,1],[2,3,2]],[[0,4,1],[1,3,1],[2,2,2]],[[0,1,4]]]
 // The parts. drive: how hard the heart goes while nothing threatens. pad: who
 // breathes above the bass, and how loud. grumble: how loud the Titan is under
 // it. forms: what each eight bars bring besides the heart. `bass` is only the
 // bass, `air` only the held notes, `both` is both, and in `sung` a cello hums
 // the beginning of the call. tick: a clock comes and goes. [beats a tick,
 // pitch, level, which]. rest: seconds of nothing, because music that never
 // stops is soon a noise.
 const moods={
  dawn:{drive:.17,pad:['strings',.8],grumble:.35,forms:['air','both','sung','both'],tick:[1,62,.7,'watch'],verses:3,rest:[40,80],soon:3},
  day:{drive:.14,pad:['strings',.7],grumble:.3,forms:['air','bass','both','air','sung'],tick:[1,62,.55,'watch'],verses:2,rest:[70,130]},
  dusk:{drive:.22,pad:['strings',.85],grumble:.45,forms:['both','sung','air'],tick:[1,58,.7,'wall'],verses:3,rest:[50,90],soon:4},
  night:{drive:.18,pad:['choir',.75],grumble:.55,forms:['air','both','air','bass'],tick:[1,57,.75,'wall'],verses:2,rest:[60,110]},
  town:{drive:.16,pad:['strings',.6],grumble:.2,forms:['bass','both','air'],tick:[1,64,.7,'watch'],verses:2,rest:[80,140]},
  sky:{drive:.46,pad:['strings',1],grumble:.4,forms:['both','sung'],verses:4,rest:[30,60],soon:4},
  rain:{drive:.26,pad:['strings',.75],grumble:.4,forms:['both','bass','sung'],tick:[1,60,.6,'wall'],verses:3,rest:[40,80],soon:5},
  snow:{drive:.13,pad:['choir',.7],shine:.5,grumble:.25,forms:['air','both','air'],tick:[1,66,.6,'watch'],verses:3,rest:[50,100],soon:5},
  storm:{drive:.58,pad:['strings',.9],grumble:.9,forms:['both','bass','sung'],tick:[1,57,.75,'wall'],verses:5,rest:[25,50],soon:3},
  titan:{drive:.62,pad:['choir',1],grumble:1.15,forms:['both','sung','both'],tick:[2,57,.9,'tower'],verses:5,rest:[20,40],soon:2},
  deep:{drive:.24,pad:['choir',.7],grumble:.85,forms:['bass','air','both'],tick:[2,57,.85,'tower'],verses:3,rest:[50,100]},
  water:{drive:.19,pad:['choir',.8],grumble:.5,forms:['air','both','air'],tick:[2,55,.8,'tower'],verses:3,rest:[40,90]},
  space:{drive:.28,pad:['choir',.95],shine:.5,grumble:.6,forms:['both','sung','air'],tick:[1,64,.7,'watch'],verses:4,rest:[30,60],soon:3},
  after:{drive:.12,pad:['choir',.7],grumble:.6,forms:['air','both'],tick:[2,60,.8,'tower'],verses:2,rest:[20,40],soon:1}
 }
 const clocks={wall:['tick','tock'],watch:['watch','watch'],tower:['clunk','tock']}
 // Ways a clock can be heard, a level for each beat. It is there for one
 // short passage, then gone for a while, and comes back another way.
 const beats=[[1,.8],[1,.7,0,0],[1,0,0,0],[1,.7,1,.7,1,0,0,0],[1,.5,.5],[1,0,.6,.9,0,0]]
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
 const loud={strings:.27,cello:.5,horn:.44,choir:.28,grumble:.8,glass:.08,tremolo:.42,heart:.95,drum:1.1,stroke:.6,tick:.24,tock:.24,watch:.2,clunk:.24,beast:1.15,stone:1,bell:.9,tread:1.5}
 const sat=v=>Math.max(0,Math.min(1,v)),ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const pick=a=>a[Math.floor(Math.random()*a.length)],between=(a,b)=>a+(b-a)*Math.random()
 let volume=60
 try{const saved=localStorage.getItem(key);if(saved!=null&&saved!==''&&Number.isFinite(+saved))volume=Math.max(0,Math.min(100,+saved))}catch{}
 let device,bank,bus,core,calm,dark,clock,asked=false
 let mood='',wanted='',since=0
 // Where the music is: the step of sixteen to a bar that comes next, when,
 // and how many eights are left before it rests.
 let count=0,beat=0,verse=0,left=0,form='air',resting=true,wake=0,held=[],entering=false
 let drive=0,ease=0,fear=0,peak=0,lastAt=0,shake=0,bass=0,shine=0,silent=false
 let next=0,swing=0,pattern=0,ticking=null,away=0,fuse=0
 let deep,rings=0,struck=0,feel,told={},said={}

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
  bus=ac.createGain();core=ac.createGain();calm=ac.createGain();dark=ac.createGain();clock=ac.createGain();deep=ac.createGain()
  bus.gain.value=core.gain.value=deep.gain.value=clock.gain.value=calm.gain.value=dark.gain.value=0
  core.connect(bus);calm.connect(bus);dark.connect(bus);clock.connect(bus);bus.connect(out);deep.connect(out)
  wake=ac.currentTime+4;mood=wanted='';fear=peak=next=rings=struck=0;told={};silent=false;fresh()
 }
 // Back to the first bar, with nothing sounding.
 function fresh(){count=beat=verse=left=drive=ease=0;resting=true;held=[];ticking=null}
 // One note, from the nearest pitch that was made, let go after `len` seconds
 // if that is given. No filters, no effects.
 function note(voice,pitch,at,level,layer,len){
  const takes=scoreBank.takes[voice]
  at=Math.max(at,device.currentTime)
  let best=takes[0]
  for(const t of takes)if(Math.abs(t[0]-pitch)<Math.abs(best[0]-pitch))best=t
  const src=device.createBufferSource(),gain=device.createGain(),rate=2**((pitch-best[0]+between(-.03,.03))/12)
  src.buffer=bank;src.playbackRate.value=rate;gain.gain.value=level*loud[voice]
  src.connect(gain);gain.connect(layer)
  src.start(at,best[1],len?Math.min(best[2],(len+1.7)*rate):best[2])
  if(len)gain.gain.setTargetAtTime(0,at+len,.4)
  src.onended=()=>gain.disconnect?.()
  return {pitch,gain,end:at+best[2]/rate}
 }
 // The pitch of a degree of the scale, 1 being the low E of the bass.
 const degree=(d,octaves=0)=>40+12*(octaves+Math.floor((d-1)/7))+scale[(d-1)%7]
 // Held chords move like singers do: whoever can stay on a note stays.
 function hold([voice,level],bar,at,len){
  const tones=[0,2,4].map(i=>degree(under[bar]+i)%12),next=[]
  for(const near of voice==='choir'?[49,54,60]:[44,51,57]){
   const old=held.find(h=>h.near===near)
   let best=near
   for(let p=near-5,far=99;p<=near+5;p++)if(tones.includes(p%12)&&!next.some(h=>h.pitch===p)){const d=Math.abs(p-(old?.pitch??near));if(d<far){far=d;best=p}}
   if(old&&old.pitch===best&&old.voice===voice&&old.end>at+len+1.5){next.push(old);continue}
   old?.gain.gain.setTargetAtTime(0,at+.8,.9)
   next.push({...note(voice,best,at+between(0,.12),level*between(.8,1),calm),near,voice})
  }
  held=next
 }
 const release=at=>{for(const h of held)h.gain.gain.setTargetAtTime(0,at,1.2);held=[]}
 // The clock keeps the beat of the heart. It is there for a few bars, then
 // gone for a while, and comes back another way.
 function strike(at,pitch,level,pair){note(pair[swing++%2],pitch,at,level*between(.85,1),clock)}
 function tock(at,[,pitch,level,which]){
  if(!ticking){
   if(at<away)return
   ticking={from:at,to:at+between(9,18)};swing=0
   pattern=(pattern+1+Math.floor(Math.random()*(beats.length-1)))%beats.length
  }
  const part=(at-ticking.from)/(ticking.to-ticking.from),loudness=beats[pattern][swing%beats[pattern].length]
  if(part>=1){ticking=null;away=at+between(30,70);return}
  // Each passage comes nearer and goes away again.
  if(loudness&&at>rings)strike(at,pitch,level*loudness*(.35+.65*Math.sin(Math.PI*part)),clocks[which]);else swing++
 }
 const nameOf=q=>q.after>.12?'after':q.place!=='open'&&moods[q.place]?q.place:moods[q.light]?q.light:'day'
 // Which part it is, and whether it plays or rests.
 function choose(now,q){
  const name=nameOf(q)
  if(name!==wanted){wanted=name;since=now}
  // Walking past a cave mouth is not a change of mood.
  if(name!==mood&&(!mood||now-since>=(moods[name].soon<2?0:6))){
   const m=moods[name]
   // Music that plays only changes its clothes, from the next bar on. Music
   // that rests comes back, at once where the place is worth it.
   if(!mood)wake=now+(m.soon||4)
   else if(resting)wake=m.soon?now+m.soon:Math.min(wake,now+between(10,25))
   if(!resting)left=Math.max(left,2)
   mood=name;entering=true
  }
  if(resting&&(now>=wake||fear>.08)){resting=false;left=moods[mood].verses;verse=count=0;beat=now+.06;form=moods[mood].forms[0]}
 }
 // The theme itself, one sixteenth at a time.
 function play(now){
  const m=moods[mood]
  if(beat<now-.02)beat=now+.05
  while(beat<now+.24&&!resting){
   const i=count%16,bar=(count>>4)%8,at=beat,soft=ramp(.08,.3,drive),push=ramp(.3,.6,drive),run=ramp(.5,.75,drive)
   const step=(1.16+.32*(1-soft)-.56*ramp(.3,1,drive))/4,len=16*step,root=degree(under[bar]),low=root>47?root-12:root,fight=fear>.3
   if(i===0){
    if(bar===0&&count){
     verse++;left--
     if(left<1&&fear<.08){resting=true;count=0;release(at);wake=at+between(...m.rest);return}
     left=Math.max(1,left);form=m.forms[verse%m.forms.length]
    }
    if(form!=='bass'&&!fight)hold(m.pad,bar,at,len);else if(held.length)release(at)
    // A long low bow carries the bass where the short ones are still soft.
    if(run<.6&&(form!=='air'||bar%2===0))note('cello',low,at,(.5+.35*soft)*(1-run),core,.8*len)
    if(!fight&&(bar===0||entering||m.grumble>.7&&bar===4))note('grumble',low===40?40:36,at,m.grumble,core)
    if(m.shine&&bar%4===1&&!fight)note('glass',pick([76,79,83]),at+between(0,len/2),m.shine,calm)
    entering=false
   }
   // The heart. It is always there, however far away.
   if(i%4===0)note('heart',36,at,.34+.11*soft+.5*push,core)
   if(i%4===1)note('heart',34,at,.19+.06*soft+.25*push,core)
   // The bass walks where it is quiet and runs where it is not.
   if(run<1&&form!=='air'&&(i===0||i===6||i===10))note('stroke',i===10?low+(low>42?-5:7):low,at,(1-run)*(.3+.35*soft)*(i?.7:1),core)
   if(run&&i%2===0)note('stroke',i===10?low+(low>42?-5:7):low,at,run*(i%4?.6:.9),core)
   if(run>.4&&(i===0||i===10&&run>.8))note('drum',36,at,.7*run,core)
   else if(i===0&&bar%4===0&&soft>.8)note('drum',34,at,.3*soft,core)
   if(run>.3&&i===0&&bar%4===0)note('beast',33,at,.5*run,core)
   if(run>.6&&verse%2===0)for(const [t,d,beats] of call[bar])if(i===4*t)note('horn',degree(d,1),at,.9*run,core,beats*4*step*.9)
   if(form==='sung'&&run<.6&&bar%4<2)for(const [t,d,beats] of call[bar%4])if(i===4*t)note('cello',degree(d,0),at,.6+.2*soft,core,beats*4*step*.95)
   // A chase shares the bars with the clock. Elsewhere it comes and goes.
   if(fight){if(i%2===0&&bar%4<(run>.5?1:2)&&at>rings)strike(at,60+2*push,.6+.3*push,clocks.wall)}
   else if(m.tick&&i%(4*m.tick[0])===0)tock(at,m.tick)
   count++;beat+=step
  }
 }
 // What only danger brings: bows that cannot agree, and the Titan's voice.
 function tense(now){
  if(fear<.08)return
  if(now>=shake){
   shake=now+4.1
   note('tremolo',52,now+.03,.35+.65*fear,dark)
   if(fear>.32)note('tremolo',53,now+.4,fear*.6,dark)
   if(fear>.6)note('tremolo',59,now+.8,fear*.6,dark)
  }
  if(now>=bass){bass=now+9;note('grumble',40,now+.03,.6+.5*fear,dark)}
  if(fear>.25&&now>=shine){shine=now+between(9,16);note('glass',pick([76,79,83]),now+between(.2,2),.5+.5*fear,dark)}
 }
 // Before a very large blast everything stops but a small watch. It ticks
 // lightly, a little quicker at the end, and is silent for the last three
 // seconds. `fuse` is the moment of the blast.
 function countdown(now){
  if(next<now-.02)next=now+.1
  while(next<now+.24){
   const last=fuse-next
   if(last<3.25)return
   strike(next,62,.55+.2*ramp(14,4,last),clocks.watch)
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
  // Fear comes at once and leaves slowly.
  fear+=(q.danger-fear)*(1-Math.exp(-dt/(q.danger>fear?.9:4.5)))
  peak=Math.max(fear,peak*Math.exp(-dt/40))
  const mute=q.hush>.4,counted=q.fuse!=null
  bus.gain.setTargetAtTime(mute?0:(volume/100)**1.5*(1-q.hush),now,mute?.15:.8)
  // The held notes step back while something deep is still ringing.
  core.gain.setTargetAtTime(counted?0:now<rings-2?.7:1,now,.8)
  calm.gain.setTargetAtTime(counted?0:(1-ramp(.12,.42,fear))*(now<rings-2?.4:1),now,.9)
  dark.gain.setTargetAtTime(counted?0:ramp(.05,.35,fear),now,.7)
  clock.gain.setTargetAtTime(counted||now>=rings&&!resting?1:0,now,counted?.3:now<rings?.1:1.2)
  if(mute){
   // What announced the blast stops too. Its answer may ring out.
   if(now>=struck)deep.gain.setTargetAtTime(0,now,.35)
   // Not a note until it is over. Then begin again from nothing.
   silent=true;fear=peak=0;shake=bass=next=0;mood='';fresh()
   return
  }
  if(silent)silent=false
  if(counted){
   if(held.length)release(now)
   fuse=now+q.fuse;wake=now+2;fresh()
   countdown(now)
   return
  }
  tense(now)
  choose(now,q)
  // After a fight the heart takes its time to settle, and then goes on.
  if(peak>.38&&fear<.12){peak=0;left=Math.max(left,2)}
  ease+=((resting?0:moods[mood].drive)-ease)*(1-Math.exp(-dt/3))
  drive=Math.max(ease,fear)
  play(now)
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
 return {step,hit,setVolume,moods,call,hits,get volume(){return volume},get mood(){return mood},get fear(){return fear},get drive(){return drive},get ready(){return !!bank}}
})()
