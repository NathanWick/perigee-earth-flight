// What the listener's surroundings do to the weather. A roof alone does not
// make a room: rain beside an open canopy is as clear as in the open, with
// the drops on the roof added. Walls are what dull it.
globalThis.weatherAudio=(()=>{
 const rays=32,golden=2.399963,lift=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)}
 const heard=new Float32Array(rays).fill(1)
 let next=0,last=-1,place=null
 // How much sky reaches the ear along one level line, from 0 to 1. Houses
 // have panes 6 cm thick, so the steps are short. ceiling() answers both
 // questions: a lid at ear height is a wall, no lid is the open. Solid ground
 // has no lid either, but its surface is overhead.
 function across(m,x,y,ear,room,angle){
  const u=Math.sin(angle),v=Math.cos(angle)
  for(let d=.15;d<15;d+=d<7?.055:.11){
   const top=m.ceiling(x+u*d,y+v*d,ear)
   if(top<=ear+.02)return 0
   if(top>ear+18)return m.elevation(x+u*d,y+v*d)>ear+.05?0:1/(1+(d/(9+2*room))**2)
  }
  return 0
 }
 // Rock floors slope, so follow them as a walker would.
 function along(m,x,y,feet,angle){
  const u=Math.sin(angle),v=Math.cos(angle)
  let z=feet
  for(let d=.3;d<42;d+=.35){
   const a=x+u*d,b=y+v*d,floor=m.footing(a,b,z+.7)
   // Inside rock, the only floor is the land far above.
   if(floor<z-3||floor>z+1.1)return 0
   z=floor
   const top=m.ceiling(a,b,z+.05)
   if(top>=9999)return m.elevation(a,b)>z+.7?0:1/(1+(d/9)**2)
   if(top<z+1)return 0
  }
  return 0
 }
 // open: 1 under the sky, 0 in a closed room. roof: metres from the ear to
 // the top of what the rain lands on. leaves: how much crown is overhead.
 function room(m,x,y,feet,ear,buried){
  const moved=!place||Math.hypot(x-place[0],y-place[1],ear-place[2])>8
  const top=m.ceiling(x,y,buried?feet:ear),covered=buried||top<ear+18
  // A few lines per update, each at a new angle, so posts and door frames
  // average out. A jump to another place starts afresh.
  for(let i=moved?rays:buried?2:5;i--;){
   next++
   const angle=next*golden
   heard[next%rays]=!covered?1:buried?along(m,x,y,feet,angle):across(m,x,y,ear,Math.max(0,top-ear),angle)
  }
  place=[x,y,ear]
  let open=0
  for(const v of heard)open+=v/rays
  const leaves=buried||covered?0:m.treeNear?.(x,y,1.6)?1:m.treeNear?.(x,y,2.8)?.55:0
  return {open,covered,roof:covered&&!buried?Math.max(.3,m.elevation(x,y)-ear):Infinity,leaves}
 }
 // Metal over the driver's head. The closed cabins keep the rain out only
 // for whoever listens from inside.
 function cabin(car,inside){
  if(!car||car.ski)return null
  if(car.tractor)return {open:.85,metal:inside?.6:.25}
  return inside?{open:.06,metal:car.sub?.5:.8}:{open:1,metal:.12}
 }
 // Snow makes no patter. Hail knocks instead of hissing.
 function fall(m,y,z,kind,body){
  if(kind===7)return 'hail'
  if(kind===8||body||!m?.climateSample)return 'rain'
  return new Float32Array(m.memory.buffer,m.climateSample(y,z,.65),1)[0]<=0?'snow':'rain'
 }
 // Level and brightness of everything outdoors, for a given openness.
 function mix(open,buried){
  // A door or two leaves a room dull. Open on most sides is already clear.
  const k=lift(0,.6,open)
  return {level:buried?lift(.004,.5,open):.27+.55*k+.18*open,hz:(buried?420:980)*(16000/(buried?420:980))**k}
 }
 // Storm winds, by distance. The funnel is [x, y, grade, breadth], the dust front
 // [metres ahead, grade], negative once it has passed.
 function gale(x,y,funnel,dust,cyclone){
  if(cyclone){
   // It howls all round, loudest at the wall, and falls quiet in the eye.
   const d=Math.hypot(x-cyclone[0],y-cyclone[1]),share=cyclone[3]*(d<260?lift(50,260,d):Math.sqrt(260/d)*lift(1900,1000,d)),power=.6+.08*cyclone[2]
   return {roar:.8*power*share,hiss:power*share*share,wind:Math.min(1,1.3*share)}
  }
  if(funnel){
   const d=Math.hypot(x-funnel[0],y-funnel[1])/(funnel[3]||1),power=.55+.09*funnel[2]
   return {roar:power/(1+(d/130)**1.4),hiss:power/(1+(d/60)**2),wind:lift(900,60,d)}
  }
  if(dust){
   const power=.45+.11*dust[1],near=lift(420,0,dust[0])*lift(-600,-220,dust[0])
   return {roar:.55*power*near,hiss:power*lift(45,-30,dust[0])*lift(-420,-160,dust[0]),wind:near}
  }
  return null
 }
 // Drops on a surface: many short, dry taps. Each has a little body and a
 // burst of filtered noise. Nothing rings, or rain sounds like puddles.
 // [seconds, taps a second, body Hz low and high, body share, body decay,
 //  noise decay, noise smoothing, spread of loudness]
 const surfaces={
  roof:[4.3,260,160,470,.6,.010,.006,.42,2.2],
  metal:[3.7,280,260,720,.55,.007,.004,.55,2.4],
  leaves:[4.9,170,300,620,.18,.006,.005,.62,3],
  // Rain on the land all round, out to where the drops are drawn.
  far:[6.1,950,130,360,.22,.016,.013,.3,1.5],
  hail:[3.9,95,420,1250,.42,.006,.0022,.95,2.6]
 }
 function patter(ac,name){
  const [seconds,rate,low,high,body,slow,quick,bright,spread]=surfaces[name]
  const sr=22050,size=Math.round(seconds*sr),buffer=ac.createBuffer(1,size,sr),a=buffer.getChannelData(0)
  for(let n=Math.round(seconds*rate);n--;){
   const at=Math.floor(Math.random()*size),loud=.08+.92*Math.random()**spread,span=Math.round(5*Math.max(slow,quick)*sr)
   const w=2*Math.PI*(low+(high-low)*Math.random())/sr,side=Math.random()<.5?-1:1
   let grain=0
   for(let i=0;i<span;i++){
    const t=i/sr,rise=Math.min(1,i/9)
    grain+=bright*(Math.random()*2-1-grain)
    a[(at+i)%size]+=loud*rise*(side*body*Math.sin(w*i)*Math.exp(-t/slow)+(1-body)*grain*Math.exp(-t/quick))
   }
  }
  let sum=0
  for(const v of a)sum+=v*v
  const gain=.1/Math.sqrt(sum/size||1)
  for(let i=0;i<size;i++)a[i]*=gain
  return buffer
 }
 // Recordings are duller than the written taps, so they stand a little higher.
 const lifted={roof:2,metal:1.8,leaves:1.5,hail:1.2,far:1.3}
 const recorded=(ac,name)=>globalThis.fieldAudio?.loop?.(ac,name==='far'?'rain':'loop-'+name,lifted[name])||null
 function beds(ac,bus){
  const voices={},tone=ac.createBiquadFilter()
  tone.type='lowpass';tone.frequency.value=6000;tone.connect(bus)
  let made=false
  return {
   level(name,value,now){
    // The recording takes over once it has arrived.
    const old=voices[name],tape=old&&!old.tape&&!made&&value>=.002?recorded(ac,name):null
    if(!old||tape){
     // Written when first needed, at most one in a frame.
     if(value<.002||made)return
     made=true
     if(old){old.level.setTargetAtTime(0,now,.3);for(const v of old.sources)v.stop(now+2)}
     const src=ac.createBufferSource(),gain=ac.createGain(),sources=[src],real=tape||recorded(ac,name)
     src.buffer=real||patter(ac,name);src.loop=true;gain.gain.value=0
     if(name==='far'){
      // Each ear hears another part of it, so it lies wide, not in the head.
      const wide=ac.createChannelMerger(2),other=ac.createBufferSource()
      other.buffer=src.buffer;other.loop=true
      src.connect(wide,0,0);other.connect(wide,0,1);wide.connect(gain);other.start(0,2.7);sources.push(other)
     }else src.connect(gain)
     gain.connect(tone);src.start();voices[name]={level:gain.gain,sources,tape:!!real}
    }
    voices[name].level.setTargetAtTime(value,now,.16)
   },
   hz(value,now){made=false;tone.frequency.setTargetAtTime(value,now,.12)}
  }
 }
 return {room,cabin,fall,mix,gale,beds,surfaces:Object.keys(surfaces),patter}
})()
