// Music for the moment. It is not a recording: single notes of strings, flute,
// horn, harp, choir and drum (audio/score.mp3) are put together while you play.
// moment.js says how things feel, and the tables below say how that sounds.
//
// There is one theme for the whole game: a clock, the low voice of a Titan,
// and a tune that rises a fifth and walks back down. Every place, hour,
// weather and fight plays its own part of it. A new place keeps the bar the
// old one was in, so the music changes its clothes and never starts over.
globalThis.music=(()=>{
 const key='nmc.music'
 // The theme: eight bars of four beats. Each bar lists [beat, degree of the
 // scale, beats held], and `answer` is what may be sung in its place.
 const tune={
  theme:[[[0,1,2],[2,5,2]],[[0,4,1],[1,3,1],[2,2,2]],[[0,3,2],[2,6,2]],[[0,5,4]],
   [[0,1,2],[2,5,2]],[[0,6,1],[1,5,1],[2,3,2]],[[0,4,1],[1,3,1],[2,2,2]],[[0,1,4]]],
  answer:[[[0,3,4]],[[0,2,2],[2,4,2]],[[0,8,3],[3,7,1]],[[0,5,4]],
   [[0,6,3],[3,5,1]],[[0,3,4]],[[0,4,2],[2,2,2]],[[0,1,4]]]
 }
 // What stands under each bar. Both share the notes of the village bells, so
 // light and dark parts can follow each other anywhere.
 const modes={
  major:{home:67,scale:[0,2,4,5,7,9,11],under:[1,5,6,3,4,6,2,1]},
  minor:{home:64,scale:[0,2,3,5,7,8,10],under:[1,7,6,3,4,1,5,1]}
 }
 // Harp figures, in steps of the chord from its lowest note: [beat, step].
 const figures={
  flow:[[0,0],[.5,1],[1,2],[1.5,3],[2,4],[2.5,3],[3,2],[3.5,1]],
  slow:[[0,0],[1,2],[2,4],[3,3]],
  drops:[[.5,5],[1.5,4],[2,6],[3.5,3]],
  stars:[[0,6],[1.5,5],[3,7]],
  run:[[0,0],[.5,2],[1,3],[1.5,4],[2,5],[2.5,4],[3,3],[3.5,2]],
  steps:[[0,0],[1,2],[1.5,3],[2,1],[3,2]]
 }
 // The parts. beat: seconds. lead: who sings, in turn, as [voice, octaves].
 // forms: what each eight bars bring. `air` has no tune at all. pad: who holds
 // the chords. low: a held bass. grumble: how loud the Titan breathes under
 // it. tick: a clock comes and goes. [beats a tick, pitch, level, which].
 // rest: seconds of nothing, because music that never stops is soon a noise.
 const moods={
  dawn:{mode:'major',beat:1.05,lead:[['flute',0],['cello',-1]],forms:['theme','air','answer','theme','air'],harp:'flow',pluck:.75,pad:'strings',low:.4,tick:[1,64,.7,'watch'],level:1,verses:4,rest:[40,80],soon:3},
  day:{mode:'major',beat:1.12,lead:[['cello',-1],['flute',0]],forms:['theme','air','answer','air'],harp:'slow',pluck:.8,pad:'strings',tick:[1,62,.55,'watch'],level:.85,verses:3,rest:[80,150]},
  dusk:{mode:'major',beat:1.15,lead:[['horn',-1],['cello',-1]],forms:['theme','answer','air','theme'],harp:'slow',pluck:.7,pad:'strings',low:.6,grumble:.3,tick:[1,58,.7,'wall'],level:.95,verses:4,rest:[50,100],soon:4},
  night:{mode:'minor',beat:1.35,lead:[['flute',0],['cello',-1]],forms:['air','theme','air','answer'],harp:'stars',pluck:.5,pad:'choir',low:.5,grumble:.45,tick:[1,57,.75,'wall'],level:.8,verses:3,rest:[70,140]},
  town:{mode:'major',beat:.9,lead:[['flute',0],['horn',-1]],forms:['theme','air','answer','air'],harp:'steps',pluck:.9,pad:'strings',tick:[1,64,.7,'watch'],level:.8,verses:3,rest:[90,160]},
  sky:{mode:'major',beat:.72,lead:[['horn',-1],['flute',0]],forms:['theme','answer','air'],harp:'run',pluck:.85,pad:'strings',low:.7,level:1,verses:5,rest:[30,70],soon:4},
  rain:{mode:'minor',beat:1.1,lead:[['cello',-1],['flute',0]],forms:['theme','air','answer','air'],harp:'drops',pluck:.75,pad:'strings',low:.35,grumble:.25,tick:[1,60,.6,'wall'],level:.85,verses:4,rest:[40,90],soon:5},
  snow:{mode:'major',beat:1.3,lead:[['flute',0]],forms:['air','theme','air','answer'],harp:'stars',pluck:.8,pad:'choir',shine:.6,tick:[1,66,.6,'watch'],level:.8,verses:4,rest:[50,100],soon:5},
  storm:{mode:'minor',beat:.86,lead:[['horn',-1],['cello',-1]],forms:['theme','air','answer'],bows:.55,pad:'strings',low:1,grumble:.9,drum:.6,tick:[1,57,.75,'wall'],level:1,verses:5,rest:[25,60],soon:3},
  titan:{mode:'minor',beat:1.2,lead:[['horn',-1],['horn',-2]],forms:['theme','air','answer','theme'],pad:'choir',low:1,grumble:1.15,drum:.8,tick:[2,57,.9,'tower'],level:1,verses:5,rest:[25,50],soon:2},
  deep:{mode:'minor',beat:1.6,lead:[['cello',-1]],forms:['air','theme','air'],harp:'stars',pluck:.35,pad:'choir',low:.9,grumble:.8,tick:[2,57,.85,'tower'],level:.75,verses:3,rest:[50,110]},
  water:{mode:'minor',beat:1.4,lead:[['flute',0]],forms:['theme','air','answer','air'],harp:'flow',pluck:.5,pad:'choir',low:.7,grumble:.4,tick:[2,55,.8,'tower'],level:.8,verses:4,rest:[40,90]},
  space:{mode:'major',beat:1.45,lead:[['horn',-1],['flute',0]],forms:['theme','air','answer','air'],harp:'stars',pluck:.5,pad:'choir',low:.8,shine:.5,tick:[1,64,.7,'watch'],level:.95,verses:4,rest:[30,70],soon:3},
  after:{mode:'minor',beat:1.7,lead:[['cello',-1]],forms:['air','theme'],pad:'choir',low:.9,grumble:.5,tick:[2,60,.8,'tower'],level:.75,verses:2,rest:[20,40],soon:1}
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
 const loud={strings:.34,cello:.52,flute:.27,horn:.44,harp:.46,choir:.32,grumble:.8,drone:.45,glass:.1,tremolo:.42,heart:.95,drum:1.1,stroke:.6,tick:.24,tock:.24,watch:.2,clunk:.24,beast:1.15,stone:1,bell:.9,tread:1.5}
 const sat=v=>Math.max(0,Math.min(1,v)),ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const pick=a=>a[Math.floor(Math.random()*a.length)],between=(a,b)=>a+(b-a)*Math.random()
 let volume=60
 try{const saved=localStorage.getItem(key);if(saved!=null&&saved!==''&&Number.isFinite(+saved))volume=Math.max(0,Math.min(100,+saved))}catch{}
 let device,bank,bus,calm,dark,clock,asked=false
 let mood='',wanted='',since=0
 // Where the music is: the bar and the eight bars it belongs to, and how
 // many of those are left before it rests.
 let bar=0,barAt=0,verse=0,left=0,form='air',singer=0,resting=false,held=[],home=false,entering=false
 let fear=0,peak=0,lastAt=0,shake=0,bass=0,shine=0,beat=0,count=0,silent=false
 let next=0,swing=0,pattern=0,ticking=null,away=0,fuse=0,runs=0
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
  bus=ac.createGain();calm=ac.createGain();dark=ac.createGain();clock=ac.createGain();deep=ac.createGain()
  bus.gain.value=deep.gain.value=clock.gain.value=calm.gain.value=dark.gain.value=0
  calm.connect(bus);dark.connect(bus);clock.connect(bus);bus.connect(out);deep.connect(out)
  barAt=ac.currentTime+4;mood=wanted='';fear=peak=next=rings=struck=runs=0;told={};silent=false;fresh()
 }
 // Begin the theme again from its first bar.
 function fresh(){bar=verse=left=0;resting=false;held=[];ticking=null;home=false}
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
 // The pitch of a degree of the scale, 1 being home, 8 the home above it.
 const degree=(mode,d,octaves=0)=>{const i=d-1,n=7;return mode.home+12*(octaves+Math.floor(i/n))+mode.scale[(i%n+n)%n]}
 const chordOf=(mode,b,octaves)=>[0,2,4].map(i=>degree(mode,mode.under[b]+i,octaves))
 // Held chords move like singers do: whoever can stay on a note stays.
 function hold(m,mode,at,len){
  const tones=chordOf(mode,bar%8,-1).map(p=>p%12),level=m.level*(m.pad==='choir'?.9:.8),next=[]
  for(const near of m.pad==='choir'?[54,59,64]:[52,57,62]){
   const old=held.find(h=>h.near===near)
   let best=near
   for(let p=near-6,far=99;p<=near+6;p++)if(tones.includes(p%12)&&!next.some(h=>h.pitch===p)){const d=Math.abs(p-(old?.pitch??near));if(d<far){far=d;best=p}}
   if(old&&old.pitch===best&&old.voice===m.pad&&old.end>at+len+1.5){next.push(old);continue}
   old?.gain.gain.setTargetAtTime(0,at+.5,.8)
   next.push({...note(m.pad,best,at+between(0,.12),level*between(.8,1),calm),near,voice:m.pad})
  }
  held=next
 }
 const release=at=>{for(const h of held)h.gain.gain.setTargetAtTime(0,at,1.2);held=[]}
 // One bar of the theme, in the dress of this mood.
 function play(m,at){
  const mode=modes[m.mode],b=bar%8,beat=m.beat,len=4*beat,soft=()=>between(-.02,.03)
  // Bowed and sung notes need a moment to speak, so they begin early.
  if(m.pad)hold(m,mode,Math.max(device.currentTime+.02,at-.5),len)
  if(m.low&&b%4===0)note('drone',mode.home===67?31:40,at,m.low*m.level,calm)
  if(m.grumble&&(b===0||entering||m.grumble>.7&&b===4))note('grumble',mode.home===67?31:b?35:40,at+between(0,.3),m.grumble*m.level,calm)
  const root=degree(mode,mode.under[b],-2),chord=[...chordOf(mode,b,-2),...chordOf(mode,b,-1),...chordOf(mode,b,0)].map(p=>root<48?p:p-12)
  if(m.harp)for(const [t,step] of figures[m.harp]){
   // A hand leaves some strings out, and none of them sounds like the last.
   if(t&&Math.random()<.12)continue
   note('harp',chord[step],at+t*beat+soft(),m.pluck*m.level*(t?between(.55,.8):.95),calm,1.6+1.2*beat)
  }
  if(m.bows)for(let i=0;i<8;i++)note('stroke',root>47?root-12:root,at+i*beat/2,m.bows*(i%4?.55:1)*between(.85,1),calm)
  if(m.drum&&b%2===0){note('drum',33,at,m.drum*between(.8,1),calm);if(b%4===2)note('drum',36,at+3*beat,.5*m.drum,calm)}
  if(m.shine&&b%4===1)note('glass',degree(mode,pick([3,5]),1),at+between(0,beat),m.shine,calm)
  if(home||form!=='air'){
   const [voice,octaves]=home?['horn',-1]:m.lead[singer%m.lead.length]
   for(const [t,d,beats] of tune[home?'theme':form][b])note(voice,degree(mode,d,octaves),at+t*beat-(voice==='cello'?.1:.05)+soft(),m.level*(t?between(.8,.92):1),calm,beats*beat*.96)
  }
  tock(m,at,b)
  entering=false
 }
 // The clock keeps the beat of the music. It is there for a few bars, then
 // gone for a while, and comes back another way.
 function strike(at,pitch,level,pair){note(pair[swing++%2],pitch,at,level*between(.85,1),clock)}
 function tock(m,at,b){
  if(!m.tick)return
  const [every,pitch,level,which]=m.tick,gap=every*m.beat
  if(!ticking){
   if(at<away)return
   ticking={from:at,to:at+between(9,18)};swing=0
   pattern=(pattern+1+Math.floor(Math.random()*(beats.length-1)))%beats.length
  }
  for(let t=0;t<4*m.beat-.01;t+=gap){
   const when=at+t,part=(when-ticking.from)/(ticking.to-ticking.from),loudness=beats[pattern][swing%beats[pattern].length]
   if(part>=1){ticking=null;away=at+between(30,70);return}
   // Each passage comes nearer and goes away again.
   if(loudness&&when>rings)strike(when,pitch,level*loudness*(.35+.65*Math.sin(Math.PI*part)),clocks[which]);else swing++
  }
 }
 const nameOf=q=>q.after>.12?'after':q.place!=='open'&&moods[q.place]?q.place:moods[q.light]?q.light:'day'
 function quiet(now,q){
  const name=nameOf(q)
  if(name!==wanted){wanted=name;since=now}
  // Walking past a cave mouth is not a change of mood.
  if(name!==mood&&(!mood||now-since>=(moods[name].soon<2?0:6))){
   const m=moods[name]
   // Music that plays goes on in the new dress from its next bar. Music that
   // rests begins with the theme, at once where the place is worth it.
   if(!mood||m.soon<2){fresh();barAt=now+(m.soon||4)}
   else if(resting&&m.soon)barAt=now+m.soon
   else if(resting)barAt=Math.min(barAt,now+between(10,25))
   if(!resting&&left)left=Math.max(left,2)
   singer=0;mood=name;entering=true
  }
  // Tension takes the calm away. Nothing new starts underneath it.
  if(fear>.3){if(held.length)release(now);barAt=Math.max(barAt,now+1);return}
  if(now<barAt-.6)return
  const m=moods[mood],at=Math.max(now+.03,barAt)
  if(bar%8===0||resting){
   if(!left){left=m.verses;verse=0;bar=0}
   if(!home){form=m.forms[verse%m.forms.length];if(form!=='air')singer=verse?singer+1:singer}
  }
  resting=false
  play(home?{...m,mode:'major',grumble:0,bows:0,pad:'strings'}:m,at)
  bar++;barAt=at+4*m.beat;runs=barAt+1
  if(bar%8===0){
   verse++;left=home?0:left-1;home=false
   if(!left){resting=true;bar=0;release(barAt+1);barAt+=between(...m.rest)}
  }
 }
 // A fight plays the theme too, dark and driven: bows that cannot agree, then
 // a pulse with the clock, then drums, and at its worst the horns call it out.
 function tense(now){
  if(fear<.08){beat=0;return}
  if(now>=shake){
   shake=now+4.1
   note('tremolo',52,now+.03,.35+.65*fear,dark)
   if(fear>.32)note('tremolo',53,now+.4,fear*.6,dark)
   if(fear>.6)note('tremolo',59,now+.8,fear*.6,dark)
  }
  if(now>=bass){bass=now+9;note('grumble',40,now+.03,.6+.5*fear,dark)}
  if(fear>.25&&now>=shine){shine=now+between(9,16);note('glass',pick([76,79,83]),now+between(.2,2),.5+.5*fear,dark)}
  const step=(1.16-.56*ramp(.3,1,fear))/4,mode=modes.minor
  if(beat<now-.02){beat=now+.05;count=0}
  while(beat<now+.24){
   const n=count>>4,i=count++%16,b=n%8,push=ramp(.3,.6,fear),run=ramp(.5,.75,fear),root=degree(mode,mode.under[b],-2),low=root>47?root-12:root
   if(fear<.3){
    // Only seconds, a little too fast.
    if(i%4===0&&n%4<2)strike(beat,60,.5,clocks.wall)
   }else{
    if(i%4===0)note('heart',36,beat,.45+.5*push,dark)
    if(i%4===1)note('heart',34,beat,.25+.25*push,dark)
    // Two bars with the clock, two without. A chase leaves it only one.
    if(i%2===0&&n%4<(run>.5?1:2))strike(beat,60+2*push,.6+.3*push,clocks.wall)
   }
   if(run){
    if(i%2===0)note('stroke',i===10?low+(low>42?-5:7):low,beat,run*(i%4?.6:.9),dark)
    if(run>.4&&(i===0||i===10&&run>.8))note('drum',36,beat,.7*run,dark)
    if(i===0&&n%4===0)note('beast',33,beat,.5*run,dark)
    if(run>.6&&n%16<8)for(const [t,d,beats] of tune.theme[b])if(i===4*t)note('horn',degree(mode,d,-1),beat,.9*run,dark,beats*4*step*.9)
   }
   beat+=step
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
  if(!volume||!q){deep.gain.setTargetAtTime(0,now,.2);bus.gain.setTargetAtTime(0,now,.2);barAt=Math.max(barAt,now+2);return}
  if(!bank){if(asked===false)load(ac);return}
  const dt=Math.max(0,Math.min(1,now-lastAt));lastAt=now
  // Fear comes at once and leaves slowly.
  fear+=(q.danger-fear)*(1-Math.exp(-dt/(q.danger>fear?.9:4.5)))
  peak=Math.max(fear,peak*Math.exp(-dt/40))
  const mute=q.hush>.4,counted=q.fuse!=null
  bus.gain.setTargetAtTime(mute?0:(volume/100)**1.5*(1-q.hush),now,mute?.15:.8)
  // The calm steps back while something deep is still ringing.
  calm.gain.setTargetAtTime(counted?0:(1-ramp(.12,.42,fear))*(now<rings-2?.4:1),now,.9)
  dark.gain.setTargetAtTime(counted?0:ramp(.05,.35,fear),now,.7)
  clock.gain.setTargetAtTime(counted||now>=rings&&(now<runs||fear>.08)?1:0,now,counted?.3:now<rings?.1:1.2)
  if(mute){
   // What announced the blast stops too. Its answer may ring out.
   if(now>=struck)deep.gain.setTargetAtTime(0,now,.35)
   // Not a note until it is over. Then begin again from nothing.
   silent=true;fear=peak=0;shake=bass=beat=next=runs=0;mood='';fresh()
   return
  }
  if(silent){silent=false;barAt=now+1}
  if(counted){
   if(held.length)release(now)
   fuse=now+q.fuse;barAt=Math.max(barAt,now+2);bar=0;ticking=null;beat=0
   countdown(now)
   return
  }
  tense(now)
  if(peak>.38&&fear<.12){
   // It is over, and you got away. The tune comes home in the open, and in
   // the major, whatever the hour.
   home=peak>.5;peak=0;resting=false;left=1;bar=6;barAt=now+.6
   if(!home)fresh()
  }
  quiet(now,q)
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
 return {step,hit,setVolume,moods,modes,tune,hits,get volume(){return volume},get mood(){return mood},get fear(){return fear},get ready(){return !!bank}}
})()
