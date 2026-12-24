// Music for the moment. It is not a recording: a few long notes of strings,
// cello, breath and drum (audio/score.mp3) are put together while you play.
// moment.js says how things feel, and the tables below say how that sounds.
//
// All calm moods share the notes of one scale, the same as the village bells,
// so any of them can follow any other. Danger is a second layer with notes
// from outside that scale. Numbers in chords are MIDI pitches. When something
// big happens, one deep sound in the manner of the Titans answers it.
globalThis.music=(()=>{
 const key='nmc.music'
 // every: seconds from one chord to the next. low: a held bass. song: how
 // often a cello or pipe answers. play and rest: seconds of music, then of
 // none, because music that never stops is soon not heard.
 // tick: a clock comes and goes under it. [seconds a beat, pitch, level, which]
 const moods={
  dawn:{every:8,tick:[1,62,.8,'watch'],low:.5,high:'pipe',song:.8,level:1,play:150,rest:[40,90],soon:3,
   chords:[[36,48,55,59,64],[36,50,57,62,66],[40,47,55,59,62],[31,50,55,59,66],[33,48,55,60,64],[38,50,57,62,64]]},
  day:{every:9.5,tick:[1,60,.65,'watch'],low:.25,high:'pipe',song:.55,level:.8,play:75,rest:[110,220],
   chords:[[31,50,59,62],[36,52,55,62],[38,50,57,66],[36,48,55,64]]},
  dusk:{every:8.5,tick:[1,58,.8,'wall'],low:.6,high:'cello',song:.75,level:.95,play:120,rest:[60,130],soon:4,
   chords:[[40,47,55,59,62],[36,48,55,59,64],[33,48,52,57,62],[35,47,54,57,62]]},
  night:{every:11,tick:[1.5,57,.8,'wall'],low:.6,high:'glass',song:.45,level:.8,play:90,rest:[90,180],
   chords:[[40,47,54,59],[33,48,52,59],[40,50,55,62],[36,48,54,59]]},
  storm:{every:8,tick:[.75,57,.8,'wall'],low:1,high:'cello',song:.5,level:.95,play:120,rest:[30,80],
   chords:[[40,47,52,55],[36,48,52,55],[33,45,52,60],[35,47,50,54]]},
  deep:{every:12.5,tick:[2,57,.9,'tower'],low:1,high:'glass',song:.5,level:.75,play:75,rest:[60,140],
   chords:[[40,47,52],[40,48,55],[38,45,54],[40,47,57]]},
  water:{every:11,tick:[1.5,55,.9,'tower'],low:.8,high:'pipe',song:.6,level:.8,play:110,rest:[40,100],
   chords:[[36,43,50,57,64],[40,47,54,59],[33,43,52,59]]},
  space:{every:11.5,tick:[2,64,.8,'watch'],low:.8,high:'glass',song:.65,level:.95,play:150,rest:[30,80],soon:3,
   chords:[[36,43,50,57,64],[38,45,52,59,66],[31,43,50,57,62],[40,47,54,59,66]]},
  after:{every:11,tick:[2,60,.9,'tower'],low:1,high:'cello',song:.6,level:.75,play:60,rest:[20,40],soon:1,
   chords:[[40,47,52],[40,47,55],[36,48,55],[40,47,54]]}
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
 // Notes a voice may sing over a chord, all from the scale.
 const range={cello:[50,64],pipe:[69,81],glass:[76,84]}
 const loud={strings:.3,cello:.42,pipe:.2,drone:.5,glass:.1,tremolo:.42,heart:.95,drum:1.1,stroke:.6,tick:.24,tock:.24,watch:.2,clunk:.24,beast:1.15,stone:1,bell:.9,tread:1.5}
 const sat=v=>Math.max(0,Math.min(1,v)),ramp=(a,b,v)=>{const t=sat((v-a)/(b-a));return t*t*(3-2*t)}
 const pick=a=>a[Math.floor(Math.random()*a.length)],between=(a,b)=>a+(b-a)*Math.random()
 let volume=60
 try{const saved=localStorage.getItem(key);if(saved!=null&&saved!==''&&Number.isFinite(+saved))volume=Math.max(0,Math.min(100,+saved))}catch{}
 let device,bank,bus,calm,dark,clock,asked=false
 let mood='',wanted='',since=0,turn=-1,chordAt=0,until=0,resting=false,tune=0
 let fear=0,peak=0,lastAt=0,shake=0,bass=0,shine=0,beat=0,count=0,silent=false
 let next=0,swing=0,runs=0,pattern=0,opens=0,shuts=0,winds=false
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
  chordAt=ac.currentTime+4;until=0;mood=wanted='';resting=false;fear=peak=runs=next=opens=shuts=rings=struck=0;told={};silent=false
 }
 // One note, from the nearest pitch that was made. No filters, no effects.
 function note(voice,pitch,at,level,layer){
  const takes=scoreBank.takes[voice]
  let best=takes[0]
  for(const t of takes)if(Math.abs(t[0]-pitch)<Math.abs(best[0]-pitch))best=t
  const src=device.createBufferSource(),gain=device.createGain(),rate=2**((pitch-best[0]+between(-.03,.03))/12)
  src.buffer=bank;src.playbackRate.value=rate;gain.gain.value=level*loud[voice]
  src.connect(gain);gain.connect(layer);src.start(at,best[1],best[2])
  src.onended=()=>gain.disconnect?.()
 }
 function chord(m,at,first){
  const notes=m.chords[turn=(turn+1)%m.chords.length],[low,...upper]=notes
  if(m.low&&(first||turn%2===0))note('drone',low,at,m.low*m.level,calm)
  // Players enter one after another, low to high.
  upper.forEach((p,i)=>note('strings',p,at+.35*i+between(0,.3),m.level*between(.75,1),calm))
  if(first||Math.random()>m.song)return
  // The song moves by the smallest step to a note of the chord, and now and
  // then lifts. It is never a tune that comes back.
  const [from,to]=range[m.high],choices=[]
  for(const p of notes)for(let q=p%12;q<128;q+=12)if(q>=from&&q<=to&&q!==tune)choices.push(q)
  if(!choices.length)return
  choices.sort((a,b)=>Math.abs(a-tune)-Math.abs(b-tune))
  tune=tune&&Math.random()<.75?choices[0]:pick(choices)
  note(m.high,tune,at+between(1.6,3),m.level,calm)
 }
 const nameOf=q=>q.after>.12?'after':q.place!=='open'&&moods[q.place]?q.place:moods[q.light]?q.light:'day'
 function quiet(now,q){
  const name=nameOf(q)
  if(name!==wanted){wanted=name;since=now}
  // Walking past a cave mouth is not a change of mood.
  if(name!==mood&&(!mood||now-since>=(moods[name].soon<2?0:7))){
   const m=moods[name]
   turn=-1
   if(!mood||m.soon||!resting){
    // Let the last chord ring out, then go on in the new mood.
    chordAt=resting||!mood||m.soon<2?now+(m.soon||4):Math.max(chordAt,now+.1)
    until=chordAt+m.play;resting=false
   }else chordAt=Math.min(chordAt,now+between(15,30))
   mood=name
  }
  // Tension takes the calm away. Nothing new starts underneath it.
  if(fear>.3){chordAt=Math.max(chordAt,now+1);return}
  if(now<chordAt-.2)return
  const m=moods[mood],at=Math.max(now+.03,chordAt),first=resting||turn<0
  if(resting||!until){resting=false;until=at+m.play}
  chord(m,at,first)
  chordAt=at+m.every;runs=chordAt+2
  if(chordAt>until){chordAt+=between(...m.rest);resting=true}
 }
 function tense(now){
  if(fear<.08)return
  // Two bows a semitone apart cannot agree. A third joins when it is bad.
  if(now>=shake){
   shake=now+4.1
   note('tremolo',52,now+.03,.35+.65*fear,dark)
   if(fear>.32)note('tremolo',53,now+.4,fear*.8,dark)
   if(fear>.6)note('tremolo',58,now+.8,fear*.7,dark)
  }
  if(now>=bass){bass=now+9;note('drone',40,now+.03,.5+.5*fear,dark)}
  if(fear>.25&&now>=shine){shine=now+between(9,16);note('glass',pick([77,82,83]),now+between(.2,2),.5+.5*fear,dark)}
  if(fear<.3){beat=0;return}
  // A pulse that quickens. Low bows run along with it in a real chase.
  const step=(1.16-.56*ramp(.3,1,fear))/4
  if(beat<now-.02){beat=now+.05;count=0}
  while(beat<now+.24){
   const bar=count>>4,i=count++%16,push=ramp(.3,.6,fear),run=ramp(.55,.8,fear)
   if(i%4===0)note('heart',36,beat,.45+.5*push,dark)
   if(i%4===1)note('heart',34,beat,.25+.25*push,dark)
    // Two bars with the clock, two without. A chase leaves it only one.
   if(i%2===0&&bar%4<(run>.5?1:2))strike(beat,60+2*push,.6+.3*push,clocks.wall)
   if(run){
    if(i%2===0)note('stroke',[40,40,41,40,40,43,41,40][i/2],beat,run*(i%4?.6:.9),dark)
    if(i===0||i===10&&run>.8)note('drum',36,beat,.7*run,dark)
   }
   beat+=step
  }
 }
 // Seconds pass under the music, now and then. As fear grows they come back
 // sooner and crowd together, until tense() ties them to the heartbeat.
 function strike(at,pitch,level,pair){note(pair[swing++%2],pitch,at,level*between(.85,1),clock)}
 function passage(now){
  opens=now+(shuts?fear>.08?between(4,9):between(28,65):mood==='after'?between(3,6):between(6,14))
  shuts=opens+between(9,20);next=opens;swing=0
  pattern=(pattern+1+Math.floor(Math.random()*(beats.length-1)))%beats.length
  // Some clocks run down.
  winds=fear<.05&&Math.random()<.3
 }
 function pass(now){
  if(fear>=.3){opens=0;shuts=1;return}
  if(now>runs&&fear<.08)return
  // Fear does not wait for the next passage.
  if(!opens||now>shuts||fear>.08&&opens>now+9)passage(now)
  if(now<opens-.2||now<rings)return
  const [every,pitch,level,which]=moods[mood||'day'].tick,gap=every+(Math.min(every,.62)-every)*ramp(.05,.3,fear)
  if(next<now-.02)next=now+.1
  while(next<now+.24){
   const part=sat((next-opens)/(shuts-opens)),loudness=beats[pattern][swing%beats[pattern].length]
   // Each passage comes nearer and goes away again.
   if(loudness)strike(next,pitch,level*loudness*(.35+.65*Math.sin(Math.PI*part)),clocks[which]);else swing++
   next+=gap*(winds?1+1.4*Math.max(0,part-.5):1)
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
  if(!volume||!q){deep.gain.setTargetAtTime(0,now,.2);bus.gain.setTargetAtTime(0,now,.2);chordAt=Math.max(chordAt,now+2);return}
  if(!bank){if(asked===false)load(ac);return}
  const dt=Math.max(0,Math.min(1,now-lastAt));lastAt=now
  // Fear comes at once and leaves slowly.
  fear+=(q.danger-fear)*(1-Math.exp(-dt/(q.danger>fear?.9:4.5)))
  peak=Math.max(fear,peak*Math.exp(-dt/40))
  const held=q.hush>.4
  bus.gain.setTargetAtTime(held?0:(volume/100)**1.5*(1-q.hush),now,held?.35:.8)
  // The calm steps back while something deep is still ringing.
  calm.gain.setTargetAtTime((1-ramp(.12,.42,fear))*(now<rings-2?.4:1),now,.9)
  dark.gain.setTargetAtTime(ramp(.05,.35,fear),now,.7)
  clock.gain.setTargetAtTime((now<runs||fear>.08)&&now>=rings?1:0,now,now<rings?.1:1.6)
  if(held){
   // What announced the blast stops too. Its answer may ring out.
   if(now>=struck)deep.gain.setTargetAtTime(0,now,.35)
   // Not a note until it is over. Then begin again from nothing.
   silent=true;fear=peak=0;shake=bass=beat=next=runs=opens=shuts=0;mood='';turn=-1;resting=false
   return
  }
  if(silent){silent=false;chordAt=now+1}
  tense(now);pass(now)
  if(peak>.38&&fear<.12){
   // It is over, and you got away. The calm returns with a full chord.
   peak=0;turn=-1;resting=false;chordAt=now+.3;until=now+moods[mood||'day'].play*.6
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
 return {step,hit,setVolume,moods,hits,get volume(){return volume},get mood(){return mood},get fear(){return fear},get ready(){return !!bank}}
})()
