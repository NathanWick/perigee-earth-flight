// Authored clips share mute, underwater filtering, room reflection and the
// limiter with procedural effects. A missing clip must never delay a hit.
globalThis.fieldAudio=(()=>{
 const clips=new Map()
 async function load(ac){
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
 function play(ac,name,pitch,volume,bus){
  const clip=clips.get(name)
  if(!clip)return false
  const target=({rifle:.43,timber:.35,land:.25,chop:.24,crack:.26,drip:.045,spark:.06,bolt:.11,latch:.1})[name]||.15
  const src=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=volume*Math.min(1.4,target/clip.peak)
  src.buffer=clip.buffer;src.playbackRate.value=pitch
  src.connect(gain);gain.connect(bus);src.start()
  return true
 }
 return {load,play}
})()
