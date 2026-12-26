// Authored clips share mute, underwater filtering, room reflection and the
// limiter with procedural effects. A missing clip must never delay a hit.
globalThis.fieldAudio=(()=>{
 const clips=new Map(),started=new Map(),lastTake=new Map()
 let bank=null,origin=0,wake=[]
 // All recordings share one file: one request, one decode. The lone pulse
 // at its head measures any delay this browser's MP3 decoder adds.
 async function loadBank(ac){
  const info=globalThis.foleyBank
  if(!info)return
  try{
   const res=await fetch('./audio/foley.mp3?v='+info.version)
   if(!res.ok)return
   // A lower rate holds all these sounds and takes a third less memory.
   // Browsers that refuse it decode at the usual rate.
   let small=ac
   try{small=new OfflineAudioContext(1,1,32000)}catch{}
   const buffer=await small.decodeAudioData(await res.arrayBuffer()),head=buffer.getChannelData(0)
   const limit=Math.min(head.length,Math.round(.2*buffer.sampleRate))
   let peak=0
   for(let i=0;i<limit;i++)if(Math.abs(head[i])>peak){peak=Math.abs(head[i]);origin=i/buffer.sampleRate}
   if(peak<.2)return
   bank=buffer
   for(const ready of wake)ready()
   wake=[]
  }catch{ /* Synthesis keeps playing. */ }
 }
 // A steady recording as a buffer of its own, at its place in the mix.
 function loop(ac,name,lift=1){
  const take=bank&&foleyBank.takes[name]?.[0]
  if(!take)return null
  const rate=bank.sampleRate,size=Math.round(take[1]*rate),from=Math.round((origin+take[0])*rate)
  const copy=ac.createBuffer(1,size,rate),a=copy.getChannelData(0)
  a.set(bank.getChannelData(0).subarray(from,from+size))
  for(let i=0;i<size;i++)a[i]*=take[2]*lift
  return copy
 }
 // Steady recordings loop at zero gain until the mixer raises them.
 function beds(ac,buses){
  const levels={},rates={},out={ready:false,level(name,value,now,time){
   if(!levels[name])return false
   levels[name].setTargetAtTime(value,now,time)
   return true
  },rate(name,value,now,time){rates[name]?.setTargetAtTime(value,now,time)}}
  const ready=()=>{
   for(const [name,bus] of Object.entries(buses)){
    const copy=loop(ac,name)
    if(!copy)continue
    const src=ac.createBufferSource(),level=ac.createGain()
    src.buffer=copy;src.loop=true;level.gain.value=0
    src.connect(level);level.connect(bus);src.start()
    levels[name]=level.gain;rates[name]=src.playbackRate
   }
   out.ready=true
  }
  if(bank)ready();else wake.push(ready)
  return out
 }
 function playTake(ac,name,pitch,volume,bus,late){
  const takes=bank&&foleyBank.takes[name]
  if(!takes)return false
  // Repeats within 45 ms merge into one hit instead of adding up.
  const now=ac.currentTime
  if(now-(started.get(name)??-1)<.045)return true
  started.set(name,now)
  let pick=Math.floor(Math.random()*takes.length)
  if(takes.length>1&&pick===lastTake.get(name))pick=(pick+1)%takes.length
  lastTake.set(name,pick)
  const [start,length,level]=takes[pick],src=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=level*volume*(.88+.2*Math.random())
  src.buffer=bank;src.playbackRate.value=pitch
  src.connect(gain);gain.connect(bus);src.start(now+late,origin+start,length)
  return true
 }
 async function load(ac){
  await loadBank(ac)
  for(const [name,version] of Object.entries(globalThis.fieldClips||{})){
   try{
    const res=await fetch('./audio/'+name+'.mp3?v='+version)
    if(!res.ok)continue
    const buffer=await ac.decodeAudioData(await res.arrayBuffer())
    let peak=0
    for(let i=0;i<buffer.numberOfChannels;i++){
     const samples=buffer.getChannelData(i)
     for(let j=0;j<samples.length;j++)peak=Math.max(peak,Math.abs(samples[j]))
    }
    if(peak>.001)clips.set(name,{buffer,peak})
   }catch{ /* Keep synthesis for offline or unsupported formats. */ }
  }
 }
 function play(ac,name,pitch,volume,bus,late=0){
  const clip=clips.get(name)
  if(!clip)return playTake(ac,name,pitch,volume,bus,late)
  const target=({rifle:.43,timber:.35,land:.25,chop:.24,crack:.26,drip:.045,spark:.06,bolt:.11,latch:.1})[name]||.15
  const src=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=volume*Math.min(1.4,target/clip.peak)
  src.buffer=clip.buffer;src.playbackRate.value=pitch
  src.connect(gain);gain.connect(bus);src.start(ac.currentTime+late)
  return true
 }
 // Two acoustic paths stay inside the common limiter. The pilot hears
 // vibration through the hull even when there is no air outside. The
 // underwater receiver follows the actual animal relative to the camera.
 function scene(ac,engine,inside){
  const volume=()=>{const node=ac.createGain();node.gain.value=0;return node}
  const hum=volume(),sea=volume()
  const pan=ac.createStereoPanner?.()
  const resonance=ac.createBiquadFilter()
  resonance.type='highpass';resonance.frequency.value=72
  engine.connect(resonance);resonance.connect(hum);hum.connect(inside)
  if(pan){sea.connect(pan);pan.connect(inside)}else sea.connect(inside)
  let nextCall=0,previous='',nextCue=0,wave
  // Blue whales use very low fundamentals. Retain the descending
  // harmonic stack so a small speaker can reproduce the upper partials.
  // A pulsed first phrase precedes a prolonged tonal downsweep.
  function sing(t){
   const stretch=.94+.12*Math.random()
   if(!wave&&ac.createPeriodicWave){
    const overtones=new Float32Array([0,.48,.65,1,.44,.53,.29,.16,.082,.065,.02])
    wave=ac.createPeriodicWave(new Float32Array(overtones.length),overtones)
   }
   function phrase(at,duration,start,end,pulsed){
    const tone=ac.createOscillator(),v=volume(),g=v.gain,f=tone.frequency
    if(wave)tone.setPeriodicWave(wave)
    const ratio=stretch*(wave?1:4)
    f.setValueAtTime(start*ratio,at)
    f.exponentialRampToValueAtTime(start*ratio*(pulsed?1.06:.98),at+duration*.38)
    f.exponentialRampToValueAtTime(end*ratio,at+duration)
    g.setValueAtTime(.00001,at)
    if(pulsed){
     for(let i=1;i<20;i++){
      const u=i/20
      const envelope=.12*Math.sin(Math.PI*u)**.75
      g.linearRampToValueAtTime(envelope,at+duration*u)
      g.linearRampToValueAtTime(envelope*.46,at+duration*(u+.026))
     }
    }else{
     g.linearRampToValueAtTime(.18,at+.7)
     g.linearRampToValueAtTime(.13,at+duration*.7)
    }
    g.exponentialRampToValueAtTime(.00001,at+duration)
    tone.connect(v);v.connect(sea);tone.start(at);tone.stop(at+duration+.02)
   }
   phrase(t,2.85,21.5,18.5,true)
   phrase(t+3.46,5.3,19.8,15.2,false)
  }
  // Subtle paired relay tones mark a flight control change. No pilot
  // input or velocity is turned into a continuous alarm.
  function acknowledge(now,automatic){
   for(let i=0;i<2;i++){
    const v=volume(),tone=ac.createOscillator(),t=now+.105*i
    tone.frequency.value=(i===+automatic?624:468)
    v.gain.setValueAtTime(.00001,t)
    v.gain.linearRampToValueAtTime(i?.012:.017,t+.009)
    v.gain.exponentialRampToValueAtTime(.00001,t+.25)
    tone.connect(v);v.connect(inside);tone.start(t);tone.stop(t+.26)
   }
  }
  function step(q,now,sealed,submarine,inWater,location){
   const mode=q.walk||q.landed?'':q.trip?'transfer':q.coast||q.auto||q.homing?'guidance':'pilot'
   if(previous&&mode&&mode!==previous&&now>=nextCue){
    acknowledge(now,mode!=='pilot');nextCue=now+.75
   }
   previous=mode
   hum.gain.setTargetAtTime((submarine?.017:q.walk?.011:.028)*sealed,now,.24)
   const whale=inWater&&globalThis.marineLife?.nearbyWhale
   const d=whale?.d,heard=d>=0&&d<1800
   const level=heard?(submarine?.8:1)*Math.min(1,(1800-d)/420)/Math.sqrt(1+(d/390)**2):0
   sea.gain.setTargetAtTime(level,now,heard?.32:.08)
   if(!heard)return
   if(pan){
    const [x,y]=location(q),angle=q.yaw-(q.third?q.walkOrbit||0:0)
    const side=(whale.x-x)*Math.cos(angle)-(whale.y-y)*Math.sin(angle)
    pan.pan.setTargetAtTime(.72*Math.max(-1,Math.min(1,side/Math.max(5,d))),now,.23)
   }
   if(now>=nextCall){sing(now+.06);nextCall=now+14+Math.random()*7}
  }
  return {step}
 }
 return {load,play,scene,beds,loop}
})()
