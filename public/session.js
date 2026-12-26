// One timestamped event stream for interactions, separate from durable
// construction. The server orders simultaneous strikes before simulation.
const liveWorld=(()=>{
 let pending=[],cursor=0,busy=false,inflight=[],m,poses,remote,kit,cars,crewFaces,stances,bodies
 // A name keeps its face from visit to visit. When two people in the room
 // would match, the later arrival takes the next free one.
 function faceOf(peer,name){
  if(peers.faces?.get(name)!=null)return peers.faces.get(name)
  const faces=peers.faces??=new Map(),here=new Set([...peers.keys()].map(callsign))
  for(const n of faces.keys())if(!here.has(n))faces.delete(n)
  let h=2166136261
  for(const c of name)h=Math.imul(h^c.codePointAt(0),16777619)
  h=(h^h>>>15)>>>0
  const taken=new Set(faces.values())
  let face=h%12
  while(taken.has(face)&&taken.size<12)face=(face+1)%12
  faces.set(name,face)
  return face
 }
 const handlers=new Map()
 // A paused game or a hidden tab keeps syncing, but its animals stand
 // still. Such a pilot must not decide where everyone's animals are.
 const quiet=1500
 let ticked=null,tickedAt=-Infinity,settleUntil=0,together=false
 function beat(){
  const at=performance.now()
  if(joined&&!together)settleUntil=at+900
  together=joined
  if(s.time===ticked)return
  // Back from a pause: follow the crew's animals before leading them.
  if(at-tickedAt>quiet)settleUntil=at+900
  ticked=s.time;tickedAt=at
 }
 const leading=()=>{const at=performance.now();return at-tickedAt<=quiet&&at>=settleUntil}
 // The room's clock, told by the pictures. Read straight off, it would run on
 // while a picture is being worked out and jump with every answer from the
 // room. So it goes on with the game's own clock and is drawn to the room's.
 let clock=null
 function steady(){
  const real=roomSky.now()/1000,dt=clock?s.time-clock.at:0
  if(!clock||clock.room!==room||!(dt>=0)||Math.abs(real-clock.t-dt)>.25)return (clock={room,at:s.time,t:real}).t
  if(dt>0){clock.t+=dt+(real-clock.t-dt)*Math.min(.03,.5*dt);clock.at=s.time}
  return clock.t
 }
 // Everything alive follows this clock, which runs faster when time does.
 let latest=-Infinity
 const shared=t=>globalThis.livingClock?.shared(t)??t
 function now(){
  if(!room){clock=null;latest=-Infinity;return globalThis.livingClock?.now()??s.time}
  const t=shared(steady())
  // News of a change of speed is a moment late. Wait for it, never go back.
  return latest=t<latest&&latest-t<5?latest:t
 }
 function reset(){
  pending=[];inflight=[];cursor=0;busy=false
  if(m){m.clearDefeats();m.sharedCount(0)}
  for(const f of handlers.values())f(null)
 }
 function post(payload){
  const id=keygen()
  if(room)pending.push([id,payload])
  else dispatch(id,pilotId,now(),payload)
  return id
 }
 function dispatch(id,author,time,a){
  handlers.get(a[0])?.(a,{id,author,time,mine:author===pilotId,age:Math.max(0,now()-time)})
 }
 function attach(module){
  m=module
  poses=new Float64Array(m.memory.buffer,m.poseData(),2048*9)
  remote=new Float64Array(m.memory.buffer,m.sharedPoses(),256*9)
  kit=new Float32Array(m.memory.buffer,m.crewKit(),55)
  if(m.crewFaces)crewFaces=new Float32Array(m.memory.buffer,m.crewFaces(),11)
  if(m.crewStances)stances=new Float32Array(m.memory.buffer,m.crewStances(),55)
  if(m.crewBodies)bodies=new Float32Array(m.memory.buffer,m.crewBodies(),11*120)
  if(m.crewCars)cars=new Float32Array(m.memory.buffer,m.crewCars(),11*27)
 }
 function refuse(id){pending=pending.filter(([key])=>key!==id);inflight=[]}
 function packet(most=12){
  inflight=pending.slice(0,most)
  const near=[]
  if(m&&s.body===0&&s.walk&&leading()){
   const [x,y]=alpine.local(s),n=m.poseCount()
   for(let i=0;i<n*9;i+=9){
    const d=(poses[i+2]-x)**2+(poses[i+3]-y)**2
    if(d<150*150)near.push([d,i])
   }
  }
  near.sort((a,b)=>a[0]-b[0])
  const list=near.slice(0,64).map(([,i])=>[poses[i]+65536*poses[i+1],...Array.from(poses.subarray(i+2,i+9),v=>Math.round(v*1000)/1000)])
  const pack={kit:trail.kit(),poses:list,eventCursor:cursor,events:inflight}
  if(s.rover){
   const pose=new Float32Array(27)
   buggy.pose(pose,s)
   pose[4]=1 // observers always see the exterior
   pack.rover=Array.from(pose)
  }
  const cars=typeof buggy==='undefined'?[]:buggy.standing(),held=stance()
  if(cars.length)pack.cars=cars
  if(held)pack.stance=held
  // Preserve the complete set of pet packets first on unusually big saves.
  return pack
 }
 // How a friend's body is held. The engine has the same six (source/earth.cpp).
 const round=v=>Math.round(v*1000)/1000
 function stance(q=s){
  if(!q.walk||q.rover||q.trip||(q.body||0)!==(globalThis.groundId||0))return
  const rig=q.riding
  if(rig&&!species[rig.animal?.type])return
  if(rig)return [...[3,rig.width||0,rig.eye||0,rig.animal.type,rig.scale].map(round),rig.animal.group?0:(rig.animal.id||0)>>>0]
  if(q.swim)return [2,0,0,0,0,0]
  // Sitting on something other than an animal: the same body, nothing drawn under it.
  if(q.climb?.mount){
   const seat=globalThis.mounts?.rig
   return seat&&q.climb.eye<1.7?[3,seat.width,round(q.climb.eye),0,0,0]:undefined
  }
  if(q.wings){
   const speed=q.v||0,fly=q.gliding?0:smooth(9,23,Math.max(speed,-q.jv,q.jv-25))*smooth(.45,3,q.jump)
   const turn=speed>.1?Math.atan2(q.east,q.north)-q.yaw:0
   return [4,fly,fly*Math.atan2(Math.sin(turn),Math.cos(turn)),fly*Math.atan2(Math.max(.001,speed),(q.gliding?Math.max(0,q.jv):q.jv)+speed*.23),0,0].map(round)
  }
  const seat=typeof fieldcraft!=='undefined'&&fieldcraft.seatPose
  if(seat)return [5,seat.fold,seat.drop,seat.lean,seat.glance,0].map(round)
  if(q.crouch>.02)return [1,round(q.crouch/crouchDrop),0,0,0,0]
 }
 function receive(data){
  if(!data.events)return
  pending.splice(0,inflight.length)
  if(!m)return
  for(const [id,pilot,stamp,a] of data.events)dispatch(id,pilot,shared(stamp*.001),a)
  cursor=data.eventCursor;busy=data.events.length===128
 }
 function guest(peer,k,name=''){
  if(crewFaces)crewFaces[k]=faceOf(peer,name)
  if(cars){
   const way=crewMotion.pose(peer),pose=peer.motion?.rows.length?way.car:peer.a[22],offset=27*k
   cars[offset]=0
   if(pose?.length===27)cars.set(pose,offset)
  }
  if(stances){
   const now=peer.a[24],old=peer.from?.[24],t=sat((performance.now()-peer.at)/(peer.span||300))
   for(let i=0;i<5;i++)stances[5*k+i]=!now?0:i&&old?.[0]===now[0]?mix(old[i],now[i],t):now[i]
  }
  if(bodies){const way=crewMotion.pose(peer).body;if(way)bodies.set(way,120*k);else bodies[120*k+4]=0}
  if(kit)kit.set(peer.a[19]?.slice(0,5)||[0,0,0,0,0],5*k)
  if(typeof characters!=='undefined')characters.wear(k+1,peer.a[28]||characters.signed(Math.round((peer.a[19]?.[0]||0)%1*16384)))
 }
 // Deterministic authority per animal. The lowest nearby pilot ID supplies
 // its transform. Blend successive snapshots across the network interval.
 function animals(){
  if(!m)return
  beat()
  const at=performance.now(),settling=at<settleUntil
  let count=0
  if(joined){
   const done=new Set()
   for(const id of [...peers.keys()].sort()){
    if(id>=pilotId&&!settling||count===256)break
    const peer=peers.get(id),list=peer.a[20]
    if(!list?.length||at-peer.ticked>2*quiet)continue
    const t=sat((at-peer.at)/(peer.span||320))
    const prior=new Map((peer.from[20]||[]).map(o=>[o[0],o]))
    for(const row of list){
     const n=row[0]
     if(done.has(n)||count===256)continue
     done.add(n)
     const a=prior.get(n)||row
     const off=count++*9
     remote[off]=n&65535;remote[off+1]=n>>>16
     for(let j=1;j<=7;j++){
      const diff=row[j]-a[j]
      remote[off+j+1]=j===3||j===4?a[j]+t*Math.atan2(Math.sin(diff),Math.cos(diff)):a[j]+t*diff
     }
    }
   }
  }
  m.sharedCount(count)
 }
 return {get cursor(){return cursor},post,now,reset,receive,attach,packet,refuse,stance,animals,guest,on:(id,f)=>handlers.set(id,f),queued:()=>busy||pending.length>0}
})()
