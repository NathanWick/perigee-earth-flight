// The sound of a very large explosion. Close by it is one hard crack, the
// pressure front itself, and then a roar that rolls between the hills for a
// quarter of a minute. Four takes are written once, while the bomb or the
// rock is still falling, and shared by every blast after that.
globalThis.blastAudio=(()=>{
 const takes={},playing=[]
 let work=null,lastRoar=-1e9,deaf=0,deafAt=-1e9,seed=1
 const random=()=>(seed=(seed*16807)%2147483647)/2147483647
 const noise=()=>2*random()-1
 // Level the loudest sample, and round the top so small speakers still
 // carry the upper partials of a very low wave.
 function finish(buffer,channels,drive){
  let peak=0
  for(const a of channels)for(const v of a)peak=Math.max(peak,Math.abs(v))
  const k=drive/(peak||1),top=1/Math.tanh(drive)
  channels.forEach((a,c)=>{
   for(let i=0;i<a.length;i++)a[i]=Math.tanh(a[i]*k)*top
   buffer.getChannelData(c).set(a)
  })
  return buffer
 }
 const blank=(ac,seconds,rate)=>{
  const size=Math.round(seconds*rate)
  return [ac.createBuffer(2,size,rate),[new Float32Array(size),new Float32Array(size)]]
 }
 const recipes={
  // Pressure jumps in under a millisecond, falls below normal, recovers.
  // The ground returns a second front, and torn air crackles behind both.
  crack(ac){
   const rate=ac.sampleRate,[buffer,ch]=blank(ac,1.7,rate)
   const fronts=[[0,1,.15],[.043,.55,.12],[.19,.2,.1],[.41,.13,.09]]
   const snaps=Array.from({length:26},()=>[.02+.62*random()**1.7,.42*random()**2,random()])
   for(let c=0;c<2;c++){
    let low=0,slow=0
    for(const [at,level,span] of fronts){
     const from=Math.round((at+(at?.004*c:0))*rate)
     for(let i=from;i<ch[c].length&&i<from+rate*span*5;i++){
      const u=(i-from)/rate/span
      ch[c][i]+=level*(1-u)*Math.exp(-1.35*u)*Math.min(1,(i-from+1)/14)
     }
    }
    for(let i=0;i<ch[c].length;i++){
     const t=i/rate,w=noise();low+=.34*(w-low);slow+=.05*(w-slow)
     ch[c][i]+=.85*w*Math.exp(-t/.018)+.8*low*Math.exp(-t/.09)+1.5*slow*Math.exp(-t/.34)
    }
    for(const [at,level,side] of snaps){
     const from=Math.round(at*rate),gain=level*(c?side:1-side)*Math.exp(-at*2.2)
     for(let i=0;i<rate*.02;i++)ch[c][from+i]+=gain*noise()*Math.exp(-i/rate/.004)
    }
   }
   return finish(buffer,ch,1.7)
  },
  // Three bands of noise under one long fade. Every ridge that answers is
  // a swell of its own, later ones duller, each from its own side.
  roar(ac){
   const rate=24000,length=17,[buffer,ch]=blank(ac,length,rate),step=96
   const hills=Array.from({length:17},(_,i)=>{
    const at=.35+11*((i+random()*.8)/17)**1.25
    return {at,rise:.04+.03*at,fall:.24+.085*at,level:(.35+1.1*random()**1.6)*Math.exp(-at/4.4),side:random()}
   })
   for(let c=0;c<2;c++){
    let a=0,b=0,d=0,e=0,f=0,bass=0,body=0,edge=0,wander=0
    for(let i=0;i<ch[c].length;i++){
     if(i%step===0){
      const t=i/rate,out=Math.min(1,(length-t)/3.5)
      wander+=.05*(noise()-wander)
      let swell=0,dull=0
      for(const h of hills){
       const u=t-h.at
       if(u<=0)continue
       const v=h.level*(1-Math.exp(-u/h.rise))*Math.exp(-u/h.fall)*2*(c?h.side:1-h.side)
       swell+=v;dull+=v*Math.exp(-h.at/3)
      }
      const open=1-Math.exp(-t/.07),main=1.2*Math.exp(-t/.75)+.22*Math.exp(-t/4)
      bass=out*open*(1+1.6*wander)*(1.1*main+.75*swell)
      body=out*open*(1+2.4*wander)*(.9*main*Math.exp(-t/6)+.95*swell)
      edge=out*open*(.62*Math.exp(-t/.8)+.5*dull)
     }
     const w=noise()
     a+=.0125*(w-a);b+=.0125*(a-b)       // below 50 Hz, two poles
     d+=.062*(w-d);e+=.012*(d-e)         // 45 to 250 Hz
     f+=.27*(w-f)                        // up to 1.2 kHz
     ch[c][i]=8*b*bass+3.4*(d-e)*body+.8*(f-d)*edge
    }
   }
   return finish(buffer,ch,1.5)
  },
  // Stones and clods land in a long shower, the big ones early and few.
  debris(ac){
   const rate=24000,[buffer,ch]=blank(ac,10,rate)
   for(let n=0;n<620;n++){
    const at=9.4*(random()*.55+random()*.45)**1.5,size=random()**4,side=random()
    const from=Math.round(at*rate),long=rate*(.012+.1*size)
    const turn=2*Math.PI*(2300*(1-size)**2+130+260*random())/rate,damp=Math.exp(-3.4/long)
    const gain=(.07+size)*Math.min(1,at/.6)*Math.exp(-at/5),k=2*damp*Math.cos(turn)
    let p=0,q=0
    for(let i=0;i<long*2&&from+i<ch[0].length;i++){
     const v=k*p-damp*damp*q+(i<long*.4?noise():0)*(1-damp);q=p;p=v
     ch[0][from+i]+=gain*(1-side)*v;ch[1][from+i]+=gain*side*v
    }
   }
   return finish(buffer,ch,1.6)
  },
  // A raised column of water comes back down as heavy rain.
  spray(ac){
   const rate=24000,[buffer,ch]=blank(ac,12,rate)
   for(let c=0;c<2;c++){
    let a=0,b=0,g=0,level=0
    for(let i=0;i<ch[c].length;i++){
     if(i%96===0){
      const t=i/rate
      g+=.07*(noise()-g)
      level=(1+2*g)*(1-Math.exp(-t/1.1))*(t<4.5?1:Math.exp(-(t-4.5)/2.1))*Math.min(1,(12-t)/2)
     }
     const w=noise();a+=.42*(w-a);b+=.05*(w-b)
     ch[c][i]=level*(a-.7*b+2.1*b*Math.max(0,.5+g*3))
    }
   }
   return finish(buffer,ch,1.2)
  }
 }
 const make=(ac,name)=>takes[name]??=recipes[name](ac)
 // One take per turn of the event loop, so no frame carries them all.
 function warm(ac){
  if(!ac||work)return work
  return work=(async()=>{for(const name in recipes){await new Promise(r=>setTimeout(r,30));make(ac,name)}})()
 }
 function start(ac,name,{rate=1,level,late=0,bus}){
  const source=ac.createBufferSource(),gain=ac.createGain()
  source.buffer=make(ac,name);source.playbackRate.value=rate;gain.gain.value=level
  source.connect(gain);gain.connect(bus);source.start(ac.currentTime+late)
  playing.push(gain);source.onended=()=>{gain.disconnect?.();playing.splice(playing.indexOf(gain),1)}
 }
 // kind is the word trailSound uses. Range is in metres. The caller owns
 // the air filter and the stereo side.
 function play(ac,kind,{power,range,small,level},bus){
  const now=ac.currentTime,nuclear=kind==='nuclear',wet=kind==='seaImpact',near=1/(1+range/900)
  // A larger blast is a longer, lower one.
  const rate=(nuclear?1.1:1.34)*(small?1.3:1)*.93**power*(.97+.06*Math.random())
  const again=now-lastRoar<1.6
  start(ac,'crack',{rate:Math.min(1.5,rate*1.05),level:level*(1.1+1.5*near)*(wet?.6:1),bus})
  start(ac,'roar',{rate,level:level*(1.35-.45*near)*(again?.35:1)*(small?.6:1),bus})
  if(!again){
   if(wet)start(ac,'spray',{rate:1.1-.05*power,level:level*(.2+.5*near),late:.5,bus})
   else if(range<2600)start(ac,'debris',{rate:.95+.1*Math.random(),level:level*1.1*near*near*(nuclear?.7:1),late:.9+range/900,bus})
  }
  lastRoar=now
  // Ears recover over several seconds from a front this strong.
  const shut=(nuclear?1:.8)*(small?.3:1)*Math.min(1,(.4+.12*power)/(1+(range/(nuclear?1500:420))**2))
  if(shut>deafness(now)){deaf=shut;deafAt=now}
 }
 const deafness=now=>{const v=deaf*Math.exp(-Math.max(0,now-deafAt)/2.6);return v<.03?0:v}
 // The ground carries the shock several times faster than the air does.
 function tremor(ac,strength,seconds,bus){
  start(ac,'roar',{rate:.5,level:.32*strength,late:0,bus:muffled(ac,bus,seconds)})
 }
 function muffled(ac,bus,seconds){
  const f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime
  f.type='lowpass';f.frequency.value=95
  g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(1,t+.35)
  g.gain.setValueAtTime(1,t+Math.max(.4,seconds));g.gain.linearRampToValueAtTime(.00001,t+seconds+1.4)
  f.connect(g);g.connect(bus);return f
 }
 // Leaving or cancelling the event takes its echoes along.
 function fade(ac){
  if(ac)for(const g of playing)g.gain.setTargetAtTime(0,ac.currentTime,.25)
 }
 return {warm,play,tremor,fade,deafness,get ready(){return Object.keys(takes).length===4}}
})()
