'use strict'
// Who calls, when and from where. Every call belongs to one animal and comes
// from the place where that animal is, so walking toward the sound finds it.
// Animals close by speak for themselves. Farther off, the leader of each
// territory in earshot does, looked up without waking anyone.
globalThis.wildCalls=(()=>{
 const engine=()=>typeof alpine!=='undefined'?alpine.hydro?.():null
 const profile=t=>typeof lifeProfiles==='undefined'?null:lifeProfiles[t]
 const CELL=41,FAR=1700,NEAR=95
 // Flee, Cover, Charge, Rival: frightened or angry. Stalk, Chase: silent.
 const alarmed=new Set([4,5,14,15]),silent=new Set([7,8])
 const mix32=n=>{n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}
 let grounds=new Map(),scan=null,sounding=[],waiting=[],last=new Map(),recent=[],nextLook=0,lastCall=0,where=''
 function reset(){grounds.clear();scan=null;waiting=[];last.clear();recent.length=0;lastCall=0}
 const read=(m,at)=>{
  const [type,id,x,y,n,key,u,v,action,rest,size,asleep]=new Float64Array(m.memory.buffer,at,12)
  return {type,id,home:[x,y],n,key,x:u,y:v,action,rest,size,asleep:!!asleep}
 }
 // Look at a few cells at a time, from the middle out. A full round of the
 // land within earshot takes some seconds and starts again after a walk.
 function survey(m,x,y,cells=60){
  if(!scan||Math.hypot(x-scan.x,y-scan.y)>160||scan.done&&scan.age++>900){
   scan={x,y,a:Math.floor(x/CELL),b:Math.floor(y/CELL),ring:0,i:0,done:false,age:0,kind:0}
  }
  if(scan.done)return
  const take=(at,spot)=>{
   if(!at)return
   const g=read(m,at),p=profile(g.type)
   g.spot=spot
   if(p?.voice||p?.foot)grounds.set(g.type+'/'+g.id,g)
  }
  for(let n=0;n<cells;n++){
   if(scan.kind<lifeProfiles.length){take(m.wildGround(scan.kind++),null);continue}
   const r=scan.ring,side=8*r||1,k=scan.i++
   let i=0,j=0
   if(r){const q=Math.floor(k/(2*r)),f=k%(2*r);[i,j]=q===0?[-r+f,-r]:q===1?[r,-r+f]:q===2?[r-f,r]:[-r,r-f]}
   take(m.wildHome(scan.a+i,scan.b+j),[scan.a+i,scan.b+j])
   if(scan.i>=side){scan.i=0;if(++scan.ring*CELL>FAR){scan.done=true;break}}
  }
  for(const [k,g] of grounds)if(Math.hypot(g.home[0]-x,g.home[1]-y)>FAR+500)grounds.delete(k)
 }
 // Keep the survey going, for whoever asks first in a frame: the calls or
 // the tracks. A new world starts over.
 let tended=-9
 function tend(m,x,y,place){
  if(place!==where){where=place;reset()}
  const now=performance.now()
  if(now-tended<8&&now>=tended)return
  tended=now;survey(m,x,y)
 }
 // Is this kind in voice at this hour? Light is the height of the sun.
 function awake(p,sun){
  const when=p.voice.when,day=Math.max(0,Math.min(1,(sun+.08)/.2)),dusk=Math.max(0,1-Math.abs(sun)/.3)
  return .14+.86*(when==='any'?1:when==='day'?day:when==='night'?Math.max(1-day,.75*dusk):Math.max(dusk,.12))
 }
 // An individual's own pitch: a big body is low, and no two are the same.
 function pitch(p,k,id){
  return p.voice.hz*Math.pow(Math.max(.25,Math.min(3,k/p.scale)),-.75)*(.9+.2*mix32(id>>>0))
 }
 // How loud a call is after so many metres, and what the air leaves of it.
 function carry(p,d){
  const reach=p.voice.reach,ref=6+reach/22,edge=Math.max(0,Math.min(1,(reach-d)/(.3*reach)))
  return {level:edge/(1+d/ref),hz:Math.max(620,15000/(1+d/85))}
 }
 // Where the listener's head is and which way it looks.
 const ear=()=>{
  const [x,y]=alpine.local(s),a=s.yaw-(s.third?s.walkOrbit||0:0)
  return {x,y,a}
 }
 function aim(call,e,now){
  const dx=call.x-e.x,dy=call.y-e.y,d=Math.hypot(dx,dy)||1
  const right=(dx*Math.cos(e.a)-dy*Math.sin(e.a))/d,ahead=(dx*Math.sin(e.a)+dy*Math.cos(e.a))/d
  call.right=right;call.ahead=ahead;call.d=d
  const {pan,air,gain}=call,to=(q,v)=>q?.setTargetAtTime(v,now,.05)
  if(pan.positionX){to(pan.positionX,right);to(pan.positionZ,-ahead)}
  else if(pan.pan)to(pan.pan,.85*right)
  const {level,hz}=carry(call.p,d)
  // A sound from behind is a little duller, as ears make it.
  to(air.frequency,hz*(ahead<0?1+.35*ahead:1));to(gain.gain,level*call.loud)
 }
 // Echo of the open: hills answer a distant call later and softer.
 let echo
 function space(ac,out){
  if(echo?.ac===ac)return echo.input
  const input=ac.createGain(),soft=ac.createBiquadFilter()
  soft.type='lowpass';soft.frequency.value=1500;input.connect(soft)
  for(const [t,g,side] of [[.17,.5,-.6],[.31,.4,.55],[.53,.3,-.3],[.86,.2,.4]]){
   const wait=ac.createDelay(1),v=ac.createGain(),pan=ac.createStereoPanner?.()
   wait.delayTime.value=t;v.gain.value=g;soft.connect(wait);wait.connect(v)
   if(pan){pan.pan.value=side;v.connect(pan);pan.connect(out)}else v.connect(out)
  }
  echo={ac,input};return input
 }
 // Sound one animal. `o` has type, x, y, z, k and id.
 function speak(ac,out,o,alarm=false,loud=1){
  const p=profile(o.type)
  if(!p?.voice)return null
  const e=ear(),now=ac.currentTime,air=ac.createBiquadFilter(),gain=ac.createGain()
  const pan=ac.createPanner?ac.createPanner():ac.createStereoPanner()
  if(pan.positionX){pan.panningModel='HRTF';pan.rolloffFactor=0;pan.positionY.value=0}
  air.type='lowpass';air.Q.value=.4
  const call={id:o.id,type:o.type,x:o.x,y:o.y,p,air,gain,pan,loud:loud*(alarm?1.15:1),alarm,voice:alarm?p.voice.alarm:p.voice.call}
  aim(call,e,now)
  if(call.d>p.voice.reach)return null
  // Start on the spot instead of sliding in from the front.
  const {level,hz}=carry(p,call.d)
  gain.gain.setValueAtTime(level*call.loud,now);air.frequency.setValueAtTime(hz,now)
  if(pan.positionX){pan.positionX.setValueAtTime(call.right,now);pan.positionZ.setValueAtTime(-call.ahead,now)}
  air.connect(gain);gain.connect(pan);pan.connect(out)
  if(call.d>70){const far=ac.createGain();far.gain.value=.55*Math.min(1,(call.d-70)/260);gain.connect(far);far.connect(space(ac,out))}
  const length=wildVoices.play(ac,call.voice,pitch(p,o.k||p.scale,o.id),air)
  if(!length)return null
  call.until=now+length+1;sounding.push(call);last.set(o.group??o.id,now);lastCall=now
  recent.push({type:o.type,id:o.id,x:o.x,y:o.y,d:call.d,voice:call.voice,at:now});if(recent.length>24)recent.shift()
  globalThis.signals?.report('call',()=>({species:species[o.type],metres:Math.round(call.d),x:o.x,y:o.y,alarm}))
  return call
 }
 // Everyone in earshot who could call now, with how likely it is.
 function voices(m,x,y,sun){
  const list=[],near=new Map()
  for(const o of typeof trail==='undefined'?[]:trail.nearby()){
   const p=profile(o.type),d=Math.hypot(o.x-x,o.y-y)
   if(!p?.voice||o.kind||o.ref?.down||d>Math.min(NEAR+10,p.voice.reach))continue
   const id=o.ref?.id||o.id,ptr=!o.ref&&m.wildCondition?.(id),action=ptr?new Float32Array(m.memory.buffer,ptr,5)[3]:-1
   const row=near.get(o.type)||{type:o.type,p,all:[],scared:[]}
   if(!silent.has(action))row.all.push({id,type:o.type,x:o.x,y:o.y,k:o.k??o.scale,group:'near/'+o.type,action})
   if(alarmed.has(action))row.scared.push(row.all.at(-1))
   near.set(o.type,row)
  }
  for(const row of near.values()){
   if(row.all.length)list.push({p:row.p,pick:r=>row.all[Math.floor(r*row.all.length)],group:'near/'+row.type,rate:row.p.voice.often*awake(row.p,sun)*Math.min(2.2,Math.sqrt(row.all.length))})
   if(row.scared.length)list.push({p:row.p,pick:r=>row.scared[Math.floor(r*row.scared.length)],group:'near/'+row.type,alarm:true,rate:420})
  }
  for(const [key,g] of grounds){
   const p=profile(g.type),d=Math.hypot(g.x-x,g.y-y)
   if(!p?.voice||d<NEAR||d>p.voice.reach||near.has(g.type)&&d<NEAR+60)continue
   list.push({p,far:g,group:key,rate:p.voice.often*awake(p,sun)*(g.asleep?.4:1),pick:()=>({id:g.key,type:g.type,x:g.x,y:g.y,k:g.size,group:key})})
  }
  return list
 }
 // Once a second, perhaps one of them calls. After a long silence somebody
 // is more likely to, and right after a call everybody else waits.
 function look(m,ac,out,x,y,sun,rnd=Math.random){
  const now=ac.currentTime,quiet=now-lastCall,list=voices(m,x,y,sun)
  if(!list.length)return
  let calm=0,hurried=0
  for(const q of list){
   const since=now-(last.get(q.group)??-99)
   q.now=since<(q.alarm?5:14)?0:q.alarm?q.rate:q.rate*Math.min(1,quiet/6)
   if(q.alarm)hurried+=q.now;else calm+=q.now
  }
  // Never more than about one call in twelve seconds, answers aside. As a silence grows,
  // those who do call get up to eight times as likely to break it.
  const eager=Math.min(8,1+Math.max(0,quiet-25)/8)
  const urgent=rnd()<hurried/3600
  if(sounding.length>5||!urgent&&rnd()>Math.min(.08,calm/3600*eager))return
  const pool=list.filter(q=>!!q.alarm===urgent&&q.now>0)
  let want=rnd()*(urgent?hurried:calm),pick=pool.at(-1)
  for(const q of pool){want-=q.now;if(want<=0){pick=q;break}}
  if(!pick)return
  let o=pick.pick(rnd())
  if(pick.far){
   // It may have moved, or died, since the survey.
   const {spot}=pick.far,at=spot?m.wildHome(...spot):m.wildGround(o.type),g=at&&read(m,at)
   if(!g||g.id!==pick.far.id){grounds.delete(pick.group);return}
   Object.assign(pick.far,g);o={...o,id:g.key,x:g.x,y:g.y}
  }
  const call=speak(ac,out,o,pick.alarm)
  // Wolves, lions and dogs answer: their own first, then others farther off.
  if(call&&!pick.alarm&&(call.voice==='howl'||call.voice==='roar'))answer(list,pick,o,now,rnd)
 }
 function answer(list,pick,o,now,rnd){
  const company=Math.min(3,(pick.far?.n||(list.find(q=>q.group===pick.group)?1+Math.floor(3*rnd()):1))-1)
  for(let i=0;i<company;i++)if(rnd()<.8)waiting.push({at:now+1.1+i*1.2+rnd()*1.6,o:{...o,id:(o.id+7919*(i+1))>>>0,x:o.x+(rnd()-.5)*14,y:o.y+(rnd()-.5)*14,k:(o.k||1)*(.88+.2*rnd())},loud:.75})
  for(const q of list)if(q!==pick&&q.p===pick.p&&rnd()<.6)waiting.push({at:now+5+5*rnd(),o:q.pick(rnd()),loud:1})
 }
 // Called with each sound update while the player stands in the open.
 function step(ac,out,{sun=0,place=''}={}){
  const m=engine(),now=ac.currentTime
  if(!m?.wildHome||!globalThis.wildVoices)return
  const e=ear()
  sounding=sounding.filter(c=>{if(now<c.until){aim(c,e,now);return true}c.pan.disconnect();return false})
  tend(m,e.x,e.y,place)
  for(let i=waiting.length-1;i>=0;i--)if(now>=waiting[i].at){const [q]=waiting.splice(i,1);if(now-q.at<3)speak(ac,out,q.o,false,q.loud)}
  if(now<nextLook&&nextLook-now<2)return
  nextLook=now+1
  look(m,ac,out,e.x,e.y,sun)
 }
 return {step,speak,tend,survey,voices,look,awake,carry,pitch,reset,get grounds(){return grounds},get recent(){return recent},get sounding(){return sounding}}
})()
