// Dune runner. Integrated at the same fixed step as walking. Distances in
// metres, velocities in m/s, local heading clockwise from chart north.
const buggy=(()=>{
 const limit=(n,a,b)=>Math.max(a,Math.min(n,b))
 const damp=(a,b,rate,dt)=>a+(b-a)*(1-Math.exp(-dt*rate))
 const steerAngle=a=>Math.atan2(Math.sin(a),Math.cos(a))
 // Axles apart, wheels apart, tyre, travel of the springs down and up, height
 // of the centre of mass and the highest step a tyre climbs. A row in `specs`
 // may have its own.
 const wide={base:3.5,track:2.256,radius:.518,droop:.68,bump:.205,centre:.94,step:1.05}
 const chassis=b=>specs[b.kind]?.chassis||wide
 const weight=()=>contacts?contacts.gravity():9.81
 // Nathan wants vehicles to feel heavy: off the ground they drop this many
 // times faster than a stone, and on it the same extra weight presses them to
 // the road, so a crest or a ramp needs real speed. Water carries it
 // instead, and the Roadster's jets hold up part of it during a stunt.
 const heft=2.2,extra=b=>b.wet||b.ski||b.sub?0:((b.jetting?1.6:heft)-1)*weight()
 let grapple=false
 const preference='perigee.truckGrapple'
 try{grapple=localStorage.getItem(preference)==='1'}catch{}
 const switcher=typeof document!=='undefined'&&document.getElementById?.('truckGrapple')
 function display(){
  if(!switcher)return
  switcher.setAttribute('aria-pressed',String(grapple))
 }
 // The pull on vehicles and loose parts, against that of the world they are in.
 const worlds=[['Earth',1],['Mars',.378],['Moon',.165]],puller=typeof document!=='undefined'&&document.getElementById?.('vehicleGravity')
 if(puller&&typeof physicalBodies!=='undefined'){
  const contacts=physicalBodies,setPull=i=>{contacts.pull=worlds[i][1];puller.value=worlds[i][0]}
  const kept=worlds.findIndex(([name])=>name===globalThis.playerSettings?.get('vehicleGravity'))
  if(kept>0)setPull(kept)
  puller.onchange=()=>{
   const i=Math.max(0,worlds.findIndex(([name])=>name===puller.value))
   setPull(i);globalThis.playerSettings?.set('vehicleGravity',worlds[i][0])
  }
 }
 if(switcher){switcher.onclick=()=>setGrapple(!grapple);display()}
 function setGrapple(on){
  grapple=!!on
  try{localStorage.setItem(preference,grapple?'1':'0')}catch{}
  display()
  if(s.rover&&s.rover.kind==='buggy'&&s.rover.grapple!==grapple){
   const b=s.rover
   b.grapple=grapple
   const road=contact(s,b,alpine.hydro())
   b.lastFloor=road.avg
   if(grapple)suspension(b,road.avg,road.grade,road.bank,0,0,0)
   else initSprings(s,b,alpine.hydro())
  }
 }
 function floor(m,sample,x,y,z){
  let ground=(m.modified(Math.floor(x),Math.floor(y))||globalThis.highways?.routes.length&&m.highwayDeck(x,y)>z+.86)?m.footing(x,y,z+.86):sample(x,y)
  if(contacts)ground=contacts.bed(m,x,y,ground)
  return fieldcraft.timberFloor?.(x,y,ground,z+.68)??ground
 }
 // Wheels roll over natural stones. A stone taller than the ground clearance
 // also lifts the axle nearest to it, so it never comes up through the floor.
 function stoneTop(b,x,y,h){
  for(const o of b.near?.stones||[]){
   const r=o.r+.25,d=((x-o.x)**2+(y-o.y)**2)/(r*r)
   if(d<1)h=Math.max(h,o.z+o.h*(1-d))
  }
  return h
 }
 function stoneLift(b,x,y){
  let front=0,rear=0
  const spec=specs[b.kind],clear=spec.low-.07,u=Math.sin(b.heading),v=Math.cos(b.heading)
  for(const o of b.near?.stones||[]){
   if(o.h<=clear)continue
   const a=o.x-x,c=o.y-y,f=a*u+c*v,l=a*v-c*u,r=o.r+.25
   const d=Math.max(0,Math.abs(f)-spec.length)**2+Math.max(0,Math.abs(l)-spec.width)**2
   if(d>=r*r)continue
   const lift=o.h*(1-d/(r*r))-clear
   if(f>-.5)front=Math.max(front,lift)
   if(f<.5)rear=Math.max(rear,lift)
  }
  return [front,rear]
 }
 function contact(q,b,m){
  const {base,track}=chassis(b)
  const [x,y]=alpine.local(q),cos=Math.cos(b.heading),sin=Math.sin(b.heading)
  const sample=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.elevation
  const h=b.h,lift=stoneLift(b,x,y)
  for(let i=0;i<4;i++){
   const f=i<2?base/2:-base/2,r=i%2?track/2:-track/2
   const u=x+sin*f+cos*r,v=y+cos*f-sin*r
   h[i]=floor(m,sample,u,v,b.z)
   h[i]=stoneTop(b,u,v,h[i]+lift[i>>1])
  }
  const avg=(h[0]+h[1]+h[2]+h[3])*.25
  const grade=(h[0]+h[1]-h[2]-h[3])/(2*base)
  const bank=(h[1]+h[3]-h[0]-h[2])/(2*track)
  return {avg,grade,bank}
 }
 // Keep parked rigs in chart coordinates, outside the player's state.
 // Only unmanned rigs that still have momentum need physics ticks.
 const parked=[],temporary=[]
 const fleet=()=>globalThis.fieldSession||typeof room!=='undefined'&&room?temporary:parked
 // The cars of the city's streets follow, one kind for every body in motorcar.js.
 const street=globalThis.motorcar?.styles||[]
 const kinds=['buggy','roadster','tractor','front','ski','submarine','leveler']
 const names=['Cybertruck','Roadster','Tractor','Front tiller','Jet ski','Submarine','Ground leveler',...street.map(n=>n[0].toUpperCase()+n.slice(1))]
 kinds.push(...street)
 // A loaded bed follows a particular chassis through boarding, parking
 // and restore. A newly parked truck must not take another truck's cargo.
 function carrier(){
  const candidates=fleet().filter(q=>q.rover.kind==='buggy'&&!q.guest)
  if(s.rover?.kind==='buggy')candidates.unshift(s)
  return candidates.find(q=>q.rover.cargoAnchor)||candidates.reduce((best,q)=>{
   const d=surfaceDelta(s,q.lat,q.lon)[2]
   return !best||d<best.d?{d,q}:best
  },null)?.q
 }
 globalThis.truckBed={
  point(){
   const q=carrier()
   if(!q)return null
   const b=q.rover,[x,y]=alpine.local(q),yaw=b.heading,k=Math.hypot(1,b.pitch)
   const rear=(1.84+1.06*b.pitch)/k
   return {x:x-rear*Math.sin(yaw),y:y-rear*Math.cos(yaw),z:b.z+(1.06-1.84*b.pitch)/k,yaw,parked:q!==s&&q.v<.8}
  },
  get open(){return !!carrier()?.rover.bedOpen},
  toggle(value){
   const q=carrier()
   if(!q||q===s||q.v>=.8)return false
   const b=q.rover
   b.bedOpen=value??!b.bedOpen
   b.cargoAnchor=b.bedOpen||!!globalThis.cargo?.count?.('truck')
   return b.bedOpen
  }
 }
 const label=q=>names[kinds.indexOf(q.rover.kind)]
 function nearby(){
  if(!s.walk||(s.body||0)!==(globalThis.groundId||0)||s.rover||s.riding||s.wings||s.trip||s.climb||fieldcraft.placing||fieldcraft.seated||fieldcraft.joining)return
  const list=[]
  fleet().forEach((q,i)=>{
   if(q.v>3.5||Math.abs((s.feet??q.feet)-q.rover.z)>3.1)return
   const [,,range]=surfaceDelta(s,q.lat,q.lon)
   if(range<4.3)list.push({q,key:q.id??q.rover.kind+i,hull:hullOf(q),range,facing:range<2.55?-1:.45,open:true})
  })
  for(const q of kerbside(...alpine.local(s)))list.push({q,key:'street'+q.lot,hull:hullOf(q),range:surfaceDelta(s,q.lat,q.lon)[2],facing:-1,open:true})
  return list.length?aiming.pick('vehicle',aiming.line(),list)?.q:undefined
 }
 // The cars parked along the city's kerbs, in the form of this fleet. One stays
 // part of the street until somebody gets in.
 const lined=new Map()
 function kerbside(x,y,r=3.2){
  const c=globalThis.metro,m=c?.mesh
  if(!m?.metroCar||!street.length||!globalThis.collapse?.allowed?.()||fleet()!==parked)return []
  const out=[]
  if(!c.inside(x,y,8)||Math.abs((s.feet??0)-c.grade)>2)return []
  for(const t of collapse.nearby(x,y,r)){
   if(globalThis.kinds.street[t.what].id!=='car'||t.state>=0)continue
   const lot=t.x+','+t.y
   let q=lined.get(lot)
   if(!q){
    const p=m.metroCar(t.x,t.y);if(!p)continue
    const [u,v,z,h]=new Float32Array(m.memory.buffer,p,4),[tint,trim]=new Uint32Array(m.memory.buffer,p+16,2),style=new Int32Array(m.memory.buffer,p+24,1)[0]
    q={lot,place:t,lat:HOME_LAT+v/R,lon:HOME_LON+u/(R*Math.cos(HOME_LAT)),h:0,walk:true,body:0,tilt:0,yaw:-h,feet:z,east:0,north:0,jump:0,v:0,ship:s.ship||{lat:0,lon:0},coasting:false,
     rover:{...blank(street[style]),heading:-h,z,lastFloor:z,paint:tint&0xffffff,trim:trim&0xffffff}}
    if(lined.size>40)lined.clear()
    lined.set(lot,q)
   }
   out.push(q)
  }
  return out
 }
 const blank=kind=>({kind,armLift:1,plow:false,jetX:0,jetY:0,armed:true,vz:0,pitch:0,roll:0,steer:0,spin:0,yawRate:0,rollAngle:0,pitchAngle:0,spinRoll:0,spinPitch:0,pitchRate:0,rollRate:0,
  contacts:4,load:0,h:new Float64Array(4),wheels:new Float32Array(4)})
 // Take a parked car out of the street. The world remembers the empty place.
 function unpark(q){
  if(parked.length>=64){notify('Pack a parked vehicle first');return false}
  if(!forge.smash(q.place.x,q.place.y,4,true))return false
  lined.delete(q.lot);delete q.lot;delete q.place
  parked.push(q);initSprings(q,q.rover,alpine.hydro())
  return true
 }
 // What a beam can take of them (things.js): any that nobody sits in. One at
 // the kerb leaves the street when it is held, as when somebody gets in.
 function loose(line,far){
  if((s.body||0)!==(globalThis.groundId||0)||s.trip||!contacts)return []
  const list=[...fleet()]
  for(let d=5;d<=far;d+=6)for(const q of kerbside(line.x+line.u*d,line.y+line.v*d,5))if(!list.includes(q))list.push(q)
  return list.filter(q=>q!==s&&specs[q.rover.kind]&&!q.rover.sub).map(q=>{
   const hull=hullOf(q),[x,y]=alpine.local(q)
   return hull&&things.beside(line,far,x,y,q.rover.z+1,hull.reach)&&{key:q.id??q,name:label(q),kg:specs[q.rover.kind].mass,hull,foot:q.rover.z,hold(){
    if(q.place&&!unpark(q))return
    claim(q)
    const b=q.rover,wake=()=>{q.coasting=true;b.asleep=b.rested=false;b.still=0}
    wake()
    return {kind:'vehicle',meets:true,alive:()=>!q.guest&&fleet().includes(q),at:()=>[...alpine.local(q),b.z+.8],velocity:()=>[q.east,q.north,b.vz],
     pull:()=>weight()+(b.contacts?0:extra(b)),push(d){wake();q.east+=d[0];q.north+=d[1];b.vz+=d[2];q.v=Math.hypot(q.east,q.north,b.vz)}}
   }}
  }).filter(Boolean)
 }
 function board(q=nearby()){
  if(q?.place&&!unpark(q))return false
  const cars=fleet(),i=cars.indexOf(q)
  if(i<0)return false
  claim(q)
  cars.splice(i,1)
  const b=q.rover
  b.bedOpen=false
  if(b.cargoAnchor&&!globalThis.cargo?.count?.('truck'))b.cargoAnchor=false
  b.priorTilt=s.tilt;b.priorThird=s.third
  setGeo(s,q.lat,q.lon,b.heading,s.h)
  s.rover=b;s.third=true;s.tilt=.24;s.swim=s.falling=s.scoped=false
  s.feet=q.feet;s.jump=q.jump;s.east=q.east;s.north=q.north;s.v=q.v;s.jv=s.dive=0
  delete s.rideExit
  return true
 }
 function leave(pack=false){
  const q=s,b=q.rover,m=alpine.hydro()
  if(!b)return
  if(pack&&b.cargoAnchor&&globalThis.cargo?.count?.('truck'))return notify('Unload the truck first')
  if(pack&&(q.jump>.46||q.v>3.5))return notify('Stop before packing · Exit to bail out')
  if(!pack){
   b.plow=false;b.armLift=1
   const parkedRig={...q,rover:b,coasting:true}
   fleet().push(parkedRig)
   // Clear the door on either side when space allows. Never push the
   // player through a wall or teleport to the surface of a cave.
   const [x,y]=alpine.local(q)
   for(const side of [-1,1]){
    const w=side*(b.ski?1.26:2.15),dx=w*Math.cos(b.heading),dy=-w*Math.sin(b.heading)
    const [a,c]=alpine.deflect(q,dx,dy)
    if(Math.hypot(a-dx,c-dy)>.02||m.solidHit?.(x+a,y+c,b.z,.35,0)||m.footing(x+a,y+c,b.z+.85)>b.z+.8||m.ceiling(x+a,y+c,b.z)<b.z+1.9)continue
    chartMove(q,a,c);break
   }
  }
  delete q.rover
  q.tilt=b.priorTilt;q.third=b.priorThird;q.yaw=b.heading
  q.v=q.east=q.north=q.jump=q.jv=0
  const [x,y]=alpine.local(q)
  q.feet=m.footing(x,y,b.z+.8)
  q.swim=m.waterDepth(x,y)>.82&&b.z<=m.terrainLevel(x,y)+.6;q.dive=0
  if(q.swim){q.dive=-.33;q.feet=m.terrainLevel(x,y)-1.39} // Eyes above the surface.
  else if(b.z-q.feet>.6){q.jump=b.z-q.feet;q.jv=b.vz;q.falling=true}
  if(pack)notify(label({rover:b})+' packed · Vehicles')
 }
 function coast(dt){
  globalThis.pieces?.tick(dt)
  globalThis.games?.frame(dt)
  if(fallen.size)dropPosts(alpine.hydro(),dt)
  follow()
  for(const q of fleet()){
   if(q.guest)continue
   if(!q.coasting){
    if(!stirs(q))continue
    q.coasting=true;q.rover.asleep=q.rover.rested=false;q.rover.still=0
   }
   q.time=s.time;q.ship=s.ship||q.ship
   drive(q,dt,{})
   if(q.rover.toppled?q.rover.rested:q.rover.contacts&&q.v<.13&&Math.abs(q.rover.vz)<.3&&!(Math.hypot(...q.rover.way||[0])>.02)){
    q.coasting=false;q.v=q.east=q.north=q.rover.vz=0
   }
  }
 }
 // Wind and currents carry a vehicle like anybody else, by its weight and what
 // its tyres still hold. It gathers way slowly and slides to a stop again. A
 // sudden gust from the side can turn it over.
 // What the tyres still hold: all of it on dry ground, nothing once it floats.
 const treads=(b,spec,top)=>{
  const under=limit((top-b.z-(spec.keel??.4))/(spec.tall??1.15),0,1)
  return (b.grapple?3.5:1)*Math.max(.05,1-1.3*under*(swims(spec).lift*(1-(b.flood||0))+.16))
 }
 function carried(q,b,dt){
  const spec=specs[b.kind],[x,y]=alpine.local(q),size={tall:spec.tall?spec.tall+(spec.keel??.4):1.5,mass:spec.mass}
  const z=b.z-(b.ski?.4:0),afloat=!b.contacts||b.ski&&alpine.hydro().waterDepth(x,y)>.14
  const held=alpine.flow?.(x,y,z,{...size,grip:afloat?.05:treads(b,spec,b.z+(b.sink||0))}),go=held?.go||[0,0,0],most=Math.hypot(go[0],go[1])
  const way=b.way||=[0,0]
  if(most){
   const add=alpine.flow(x,y,z,{...size,u:way[0],v:way[1],dt}).go
   way[0]+=add[0];way[1]+=add[1]
   const now=Math.hypot(...way),keep=now>most?most/now:1
   way[0]*=keep;way[1]*=keep;b.vz+=go[2]*dt
   if(held.wet<.3){
    b.tip=(b.tip||0)*Math.exp(-2*dt)+add[0]*Math.cos(b.heading)-add[1]*Math.sin(b.heading)
    if(Math.abs(b.tip)>2.5){const tip=b.tip;b.tip=0;lean(q,b,tip*.5,1.1)}
   }
  }else{
   const now=Math.hypot(...way),keep=now>.02?Math.max(0,1-6*dt/now):0
   way[0]*=keep;way[1]*=keep
  }
  return way
 }
 // Whether something that flows would move a parked one. Then it wakes.
 function stirs(q){
  const b=q.rover
  if(!specs[b.kind]||b.sub)return false
  const [x,y]=alpine.local(q),go=alpine.flow?.(x,y,b.z,{tall:1.5,mass:specs[b.kind].mass,grip:treads(b,specs[b.kind],alpine.hydro().waterDepth(x,y)>.05?alpine.hydro().terrainLevel(x,y):b.z)})?.go
  return !!go&&Math.hypot(go[0],go[1])>.15
 }
 // In a room each vehicle has one owner, whose game moves it and shows it to
 // everyone. Whoever boards or knocks one becomes the owner. The room puts
 // two claims in order, and the first of them stands.
 const shareLimit=8,claims=new Map(),contested=1.5
 const mine=()=>fleet().filter(q=>!q.guest)
 const inRoom=()=>typeof room!=='undefined'&&!!room&&!globalThis.fieldSession
 const tag=q=>q.rover.id||=1+Math.floor(Math.random()*4294967295)
 function claim(q){
  if(!q.guest)return
  delete q.guest
  if(q.rover.wheels&&!q.rover.loads){
   const m=alpine.hydro()
   if(!q.rover.ski&&!q.rover.toppled&&!q.rover.grapple)initSprings(q,q.rover,m)
  }
  if(!inRoom())return
  claims.set(tag(q),{by:pilotId,at:liveWorld.now(),waiting:true})
  liveWorld.post([11,q.rover.id])
 }
 if(typeof liveWorld!=='undefined')liveWorld.on(11,(a,event)=>{
  if(!a){claims.clear();return}
  const id=a[1],old=claims.get(id)
  if(old&&!old.waiting&&old.by!==event.author&&event.time-old.at<contested)return
  claims.set(id,{by:event.author,at:event.time})
  if(event.mine||event.age>10)return
  // Someone else has it now. Their game moves it from here on.
  if(s.rover&&s.rover.id===id){leave();notify(callsign(event.author)+' got there first')}
  const cars=fleet(),i=cars.findIndex(q=>q.rover.id===id&&!q.guest)
  if(i>=0)cars[i].guest=event.author
 })
 // The vehicles this player leaves standing, as friends will see them.
 function standing(){
  if(!inRoom()||!s.walk||(s.body||0)!==(globalThis.groundId||0))return []
  return mine().filter(q=>!q.rover.sub).map(q=>({q,d:surfaceDelta(s,q.lat,q.lon)[2]})).sort((a,b)=>a.d-b.d).slice(0,shareLimit).map(({q})=>{
   const row=new Float32Array(27),b=q.rover
   pose(row,q);row.set([0,0,0,-1],1)
   const [x,y]=alpine.local(q),list=Array.from(row,v=>Math.round(v*1000)/1000)
   list[1]=Math.round(x*1000)/1000;list[2]=Math.round(y*1000)/1000;list[3]=Math.round(b.z*1000)/1000
   list[9]%=6.28
   return [tag(q),+!!b.toppled|(b.grapple?2:0)|(b.bedOpen?4:0),list]
  })
 }
 // Friends' standing vehicles join the fleet, so they can be walked around,
 // boarded and bumped like any other. Snapshots only move them.
 function follow(){
  const cars=fleet()
  if(!inRoom()){
   if(cars===temporary)for(let i=cars.length-1;i>=0;i--)if(cars[i].guest)cars.splice(i,1)
   return
  }
  const seen=new Set(),now=performance.now(),own=new Set(cars.filter(q=>!q.guest).map(q=>q.rover.id))
  if(s.rover?.id)own.add(s.rover.id)
  if((s.body||0)===(globalThis.groundId||0))for(const [peer,p] of peers){
   if(p.a[0]!==(s.body||0)||!p.a[23])continue
   const t=Math.min(1,(now-p.at)/300)
   for(const [id,flags,to] of p.a[23]){
    const held=claims.get(id)
    if(own.has(id)||seen.has(id)||held&&held.by!==peer&&liveWorld.now()-held.at<20)continue
    seen.add(id)
    let q=cars.find(q=>q.guest&&q.rover.id===id)
    if(!q){
     const kind=['buggy','roadster','tractor','front','ski','leveler'][to[22]]||'buggy',leveler=kind==='leveler'
     q={guest:peer,walk:true,body:s.body||0,lat:0,lon:0,h:0,tilt:0,yaw:0,feet:to[3],east:0,north:0,jump:0,v:0,ship:s.ship||{lat:0,lon:0},coasting:false,
      rover:{id,kind,roadster:kind==='roadster',ski:kind==='ski',front:kind==='front',leveler,tractor:leveler||kind==='tractor'||kind==='front',
       h:new Float64Array(4).fill(to[3]),wheels:new Float32Array(4),armLift:1,plow:false,jetX:0,jetY:0,armed:true,
       vz:0,yawRate:0,spinRoll:0,spinPitch:0,pitchRate:0,rollRate:0,contacts:4,lastFloor:to[3],load:0}}
     cars.push(q)
    }
    q.guest=peer
    const b=q.rover,from=(p.from[23]||[]).find(c=>c[0]===id)?.[2]||to
    const near=Math.hypot(from[1]-to[1],from[2]-to[2])<40,at=i=>near?from[i]+(to[i]-from[i])*t:to[i]
    const turn=i=>near?from[i]+steerAngle(to[i]-from[i])*t:to[i]
    q.lat=HOME_LAT+at(2)/R;q.lon=HOME_LON+at(1)/(R*Math.cos(HOME_LAT))
    b.z=q.feet=at(3);b.heading=q.yaw=turn(5);b.pitch=at(6);b.roll=at(7);b.steer=at(8);b.spin=turn(9)
    for(let i=0;i<4;i++)b.wheels[i]=to[10+i]
    b.toppled=!!(flags&1);b.grapple=!!(flags&2);b.bedOpen=!!(flags&4)
    if(!b.grapple&&!b.ski)b.arms=Float64Array.from(to.slice(18,22))
    if(b.tractor)b.armLift=to[23]
    if(b.roadster){b.jetX=to[23];b.jetY=to[24]}
    b.rollAngle=turn(25);b.pitchAngle=turn(26)
   }
  }
  for(let i=cars.length-1;i>=0;i--)if(cars[i].guest&&!seen.has(cars[i].rover.id))cars.splice(i,1)
 }
 function displayFleet(m,x,y){
  if(!m.parkedRigs)return
  if(typeof crumple!=='undefined')crumple.draw(m,0,s.rover)
  globalThis.pieces?.draw(m,x,y)
  const data=new Float32Array(m.memory.buffer,m.parkedRigs(),1+27*12),tails=new Float32Array(m.memory.buffer,m.parkedTails(),24)
  const visible=[]
  for(const q of fleet()){
   const [u,v]=alpine.local(q),d=(u-x)**2+(v-y)**2
   if(d<420**2)visible.push({u,v,d,q})
  }
  visible.sort((a,b)=>a.d-b.d)
  data[0]=Math.min(12,visible.length)
  for(let i=0;i<data[0];i++){
   const {u,v,q}=visible[i],row=data.subarray(1+27*i,28+27*i)
   row.fill(0);pose(row,q);row.set([u,v,q.rover.z,-1],1);tails.set([u-Math.fround(u),v-Math.fround(v)],2*i)
   if(typeof crumple!=='undefined')crumple.draw(m,i+1,q.rover)
  }
 }
 const fields=['heading','z','vz','pitch','roll','steer','spin','yawRate','rollAngle','pitchAngle','spinRoll','spinPitch','contacts','lastFloor','pitchRate','rollRate','load']
 const arrays=['h','wheels','arms','loads','stroke']
 function snapshot(){
  const cars=s.rover?[...parked,s]:parked
  return cars.map(q=>{
   const b=q.rover
   // A leveler is stored as a tractor with a flag, so builds from before it
   // existed can still open the world. A street car is stored as a truck with
   // one, and its paint and body where a truck has nothing to keep.
   const car=specs[b.kind]?.car,look=car&&{pitchAngle:b.paint%4096+4096*specs[b.kind].style,spinPitch:Math.floor(b.paint/4096),load:b.trim&65535}
   return [b.leveler?'tractor':car?'buggy':b.kind,q.lat,q.lon,q.feet,q.east,q.north,q.jump,(+!!b.grapple)|(b.cargoAnchor?2:0)|(b.bedOpen?4:0)|(b.lamps?8:0)|(b.god?16:0)|(b.leveler?32:0)|(car?64:0),
    ...fields.map(k=>car&&k in look?look[k]:b[k]||0),...arrays.flatMap(k=>Array.from(b[k]||[0,0,0,0]))]
  })
 }
 function validate(rows=[]){
  if(!Array.isArray(rows)||rows.length>64||rows.some(row=>!Array.isArray(row)||!kinds.includes(row[0])||
   row.length!==8+fields.length+4*arrays.length||Math.abs(row[1])>Math.PI/2||Math.abs(row[2])>Math.PI||
   !row.slice(1).every(n=>Number.isFinite(n)&&Math.abs(n)<1e7)))throw Error('Invalid vehicle record')
 }
 function restore(rows=[],driving=false){
  validate(rows);parked.length=temporary.length=0;globalThis.pieces?.clear()
  for(const [stored,lat,lon,feet,east,north,jump,mode,...data] of rows){
   const leveler=stored==='leveler'||stored==='tractor'&&!!(mode&32),car=stored==='buggy'&&!!(mode&64)&&street[Math.floor(data[fields.indexOf('pitchAngle')]/4096)],kind=leveler?'leveler':car||stored
   const b={kind,roadster:kind==='roadster',ski:kind==='ski',tractor:leveler||kind==='tractor'||kind==='front',front:kind==='front',leveler,
    grapple:!!(mode&1),cargoAnchor:!!(mode&2),bedOpen:!!(mode&4),armLift:1,plow:false,jetX:0,jetY:0,armed:true}
   fields.forEach((k,i)=>b[k]=data[i])
   arrays.forEach((k,i)=>b[k]=new Float64Array(data.slice(fields.length+4*i,fields.length+4*i+4)))
   if(car){
    b.paint=b.pitchAngle%4096+4096*b.spinPitch;b.trim=65536+b.load
    b.pitchAngle=b.spinPitch=b.load=0
   }
   // Only a stunt car used this angle before rollovers. Older trucks hold 0.
   if(!b.roadster&&!b.ski&&b.rollAngle&&specs[kind]?.points)b.toppled=true
   if(kind==='submarine'){
    if(driving&&s.walk&&!s.body&&lat===s.lat&&lon===s.lon){
     b.lamps=!!(mode&8);b.god=!!(mode&16)
     submarine.restore(b,{feet,east,north})
    }
    continue
   }
   parked.push({rover:b,walk:true,body:globalThis.groundId||0,lat,lon,h:0,yaw:b.heading,tilt:0,feet,east,north,jump,v:Math.hypot(east,north),
    ship:s.ship||{lat:0,lon:0},coasting:true})
  }
  // A seated driver is serialized last. Older records contain only
  // unoccupied vehicles and should never pull the player into one.
  if(driving&&!s.rover?.sub&&parked.length&&s.walk&&(s.body||0)===(globalThis.groundId||0)&&s.ship&&fleet()===parked){
   const q=parked.at(-1)
   if(q.lat===s.lat&&q.lon===s.lon)board(q)
  }
 }

 function toggle(kind){
  const q=s,m=alpine.hydro()
  if(kind==='submarine'||q.rover?.sub)return submarine.toggle()
  if(kind==='truck')kind='buggy'
  if(q.rover){
   if(!kind||q.rover.kind===kind)return leave(!!kind)
   leave()
  }
  const waiting=nearby()
  if(waiting&&(!kind||waiting.rover.kind===kind))return board(waiting)
  if(fleet()===parked?parked.length>=64:mine().length>=shareLimit)return notify('Pack a parked vehicle first')
  const ski=kind==='ski',front=kind==='front',leveler=kind==='leveler',tractor=front||leveler||kind==='tractor'
  if(!m||!q.walk||(q.body||0)!==(globalThis.groundId||0)||q.riding||q.trip||q.wings||q.swim&&!ski||q.jump>.2||q.climb||q.exitHop||
     fieldcraft.joining||fieldcraft.seated||fieldcraft.placing||globalThis.godMode?.active)
   return notify('Stand on open ground on Earth')
  const [x,y]=alpine.local(q),z=alpine.height(q)
  if(ski&&(m.waterDepth(x,y)<.38||m.ceiling(x,y,m.terrainLevel(x,y))<m.terrainLevel(x,y)+2.4))
   return notify('Wade or swim into open water first')
  if(!ski&&(m.waterDepth(x,y)>.42&&z<=m.terrainLevel(x,y)+.4||m.ceiling(x,y,z)<z+2.4||z<m.terrainLevel(x,y)-1))return notify('Find open, dry ground')
  const b={heading:q.yaw,z,vz:0,pitch:0,roll:0,steer:0,spin:0,yawRate:0,
   kind:kind||'buggy',ski,front,leveler,tractor,plow:false,armLift:1,roadster:kind==='roadster',grapple:!ski&&kind!=='roadster'&&!tractor&&grapple,
   jetX:0,jetY:0,rollAngle:0,pitchAngle:0,spinRoll:0,spinPitch:0,armed:true,
   h:new Float64Array(4),wheels:new Float32Array(4),contacts:4,priorTilt:q.tilt,priorThird:q.third}
  if(ski){
   delete q.rideExit
   q.rover=b;q.third=true;q.tilt=.24;q.scoped=q.falling=q.swim=false
   q.dive=q.east=q.north=q.v=q.jump=q.jv=0
   b.z=q.feet=m.terrainLevel(x,y)
   return notify(typeof pad!=='undefined'&&pad.using?pad.legend('RT throttle · LT reverse · A carve'):'W throttle · S reverse · Space carve')
  }
  const {avg,grade,bank}=contact(q,b,m)
  if(Math.abs(avg-z)>1.1||Math.abs(grade)>.9||Math.abs(bank)>.8)return notify('Find flatter ground for the truck')
  delete q.rideExit
  q.rover=b;q.third=true;q.tilt=.24;q.scoped=q.falling=false
  q.east=q.north=q.v=q.jump=q.jv=0
  b.pitch=grade;b.roll=bank;b.z=q.feet=avg
  if(b.grapple)suspension(b,avg,grade,bank,0,0,0)
  else initSprings(q,b,m)
  if(leveler){
   matchGround(true)
   return notify('Height set to the ground here · '+(typeof pad!=='undefined'&&pad.using?pad.legend('X'):'F')+' lowers the blade')
  }
  if(b.tractor)return notify('Plow up · '+(typeof pad!=='undefined'&&pad.using?'↓':'F')+' to lower · Drive to till')
  if(b.roadster)return notify(typeof pad!=='undefined'&&pad.using?'Left stick · Drive   Right stick · Jets':'WASD · Drive   Arrow keys · Jets')
  notify(typeof pad!=='undefined'&&pad.using?pad.legend('RT drive · LT brake · A drift · L3 boost'):'W drive · S brake · Space drift · Shift boost')
 }
 function suspension(b,avg,grade,bank,accel,corner,dt){
  const {base,track,radius}=chassis(b)
  // A damped chassis and independent, droop-limited arms. A convex
  // crest removes spring load without removing vertical momentum.
  const wasGrounded=b.contacts>0
  const gap=b.z-avg
  if(gap<.44&&gap>-.45){
   const g=weight(),spring=limit(-gap*170-b.vz*13,-g,44)
   b.vz+=spring*dt
  }else b.vz-=(weight()+extra(b))*dt
  b.z+=b.vz*dt
  if(b.z<avg-.14){
   b.vz=Math.max(b.vz,Math.min(27,(avg-b.lastFloor)/Math.max(dt,.001)))
   b.z=avg-.14
  }
  b.lastFloor=avg
  const grounded=b.z-avg<.52
  b.pitch=damp(b.pitch,grounded?limit(grade+accel*.003,-.95,.95):limit(b.vz/32,-.47,.53),grounded?13:2.5,dt)
  b.roll=damp(b.roll,grounded?limit(bank-corner*.0034,-.65,.65):0,grounded?14:2,dt)
  b.contacts=0
  for(let i=0;i<4;i++){
   const axle=(i<2?1:-1)*base*.5*b.pitch+(i%2?1:-1)*track*.5*b.roll
   const ground=b.h[i]-b.z
   if(ground>=axle-.56)b.contacts++
   b.wheels[i]=radius+Math.max(ground,axle-.56)
  }
  b.landed=!wasGrounded&&b.contacts>0
 }
 // Match the orthonormal frame in buggy.h. At full roll the right
 // mounting point is both higher AND closer to the vehicle centre.
 function frame(b){
  const cf=1/Math.hypot(1,b.pitch),sf=b.pitch*cf
  const cr=1/Math.hypot(1,b.roll*cf),sr=b.roll*cf*cr
  return {cf,sf,cr,sr,nz:cf*cr}
 }
 function initSprings(q,b,m){
  b.arms=new Float64Array(4);b.loads=new Float64Array(4);b.stroke=new Float64Array(4)
  b.pitchRate=b.rollRate=0
  survey(q,b,m,frame(b),0)
  springs(q,b,frame(b),0,0,0)
 }
 // Sample before applying any impulse. A hard step taller than the
 // tyres can climb must block the move, never jack up the whole body.
 function survey(q,b,m,{cf,sf,cr,sr},dt){
  const {base,track,step:climb}=chassis(b)
  const [x,y]=alpine.local(q),sin=Math.sin(b.heading),cos=Math.cos(b.heading)
  const sample=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.elevation
  const step=climb+2.65*dt*q.v,lift=stoneLift(b,x,y)
  let blocked=false
  for(let i=0;i<4;i++){
   const f=i<2?base/2:-base/2,r=i%2?track/2:-track/2
   const l=f*cf-r*sf*sr,w=r*cr,z=b.z+f*sf+r*cf*sr
   const u=x+sin*l+cos*w,v=y+cos*l-sin*w,bed=floor(m,sample,u,v,z)
   if(bed-z>step)blocked=true
   if(!i)b.kerb=0
   // A sudden step, beyond anything a smooth bank rises in one tick. A
   // rounded stone lifts a wheel without tripping the truck.
   if(dt)b.kerb=Math.max(b.kerb,bed-Math.max(b.h[i],b.bed?.[i]??-1e9)-.07-1.2*dt*q.v)
   ;(b.bed??=[])[i]=bed
   // A corner without its wheel drops onto the hub, and with a flat one onto the rim.
   b.h[i]=stoneTop(b,u,v,bed+lift[i>>1])-(b.wreck?.lost>>i&1?.34:b.wreck&&crumple.flat(b,i)?.13:0)
  }
  return !blocked
 }
 // Travel is measured from the static ride position along each strut.
 // Positive compression raises the hub. Wheels at full droop can never
 // pull the vehicle down. A falling chassis keeps its world velocity.
 function springs(q,b,{cf,sf,cr,sr,nz},accel,corner,dt){
  const {base:span,track,radius,droop,bump}=chassis(b)
  const sin=Math.sin(b.heading),cos=Math.cos(b.heading),g=weight(),press=extra(b)
  const grounded=b.contacts>0
  let support=0,pitch=0,roll=0,stop=0,mask=0,ends=0,ahead=0,across=0
  b.contacts=0
  for(let i=0;i<4;i++){
   const f=i<2?span/2:-span/2,r=i%2?track/2:-track/2
   const base=f*sf+r*cf*sr
   const travel=(b.h[i]-b.z-base)*nz
   const arm=limit(travel,-droop,bump)
   const rate=dt?(arm-b.stroke[i])/dt:0
   b.stroke[i]=arm
   if(travel< -droop){b.loads[i]=0;continue}
   b.contacts++;mask|=1<<i
   // Per-corner normal acceleration. Progressive compression with a soft
   // rebound zone lets a light wheel extend without adding artificial grip.
   const spring=g*nz+press+128*arm+900*Math.max(0,arm-.11)
   const load=b.loads[i]=limit(spring+rate*(rate>0?14:9),0,78)
   support+=load*.25
   pitch+=load*.25/f
   roll+=load*.25/r
   stop=Math.max(stop,travel-bump)
   if(travel>bump){ends++;ahead+=f;across+=r}
  }
  b.mask=mask;b.landed=!grounded&&!!mask
  // Estimate the road plane from the four samples, compensating for
  // foreshortening. Unsupported wheels cannot steer the normal into a pit.
  let p=b.pitch,r=b.roll
  const h=b.h
  // Landing on two wheels still meets the ground as it lies, not the angle of
  // the chassis, as long as the four samples form one even surface.
  // The face of a kerb is a blow to the wheel, not a ramp for the whole body.
  if(b.kerb>.05);
  else if(mask===15||b.aloft>0&&Math.abs(h[0]+h[3]-h[1]-h[2])<.4&&Math.abs(h[0]+h[1]-h[2]-h[3])<3.2*span*cf&&Math.abs(h[1]+h[3]-h[0]-h[2])<3.2*track){
   p=limit((h[0]+h[1]-h[2]-h[3])/(2*span*cf),-2.8,2.8)
   r=limit(((h[1]+h[3]-h[0]-h[2])/(2*track)+p*sf*sr)/cr,-2.8,2.8)
  }
  const up=1/Math.hypot(1,p,r),nx=-(sin*p+cos*r)*up,ny=-(cos*p-sin*r)*up
  const normal=q.east*nx+q.north*ny+b.vz*up
  // Redirect incoming momentum up the face of a ramp. At speed the
  // required impulse grows with the change of surface normal. Never
  // apply suction across a convex crest.
  let impulse=mask?(support-press)*dt:0
  if(stop&&normal<0){
   // The bump stops take what the springs could not.
   if(-normal>impulse&&dt)b.thud=Math.max(b.thud||0,-normal)
   // Struck at one end, the body swings about that end and slams the other.
   const spec=specs[b.kind];ahead/=ends;across/=ends
   const share=ends<4&&b.aloft>0?1/(1+ahead*ahead/spec.k[1]+across*across/(spec.k[0]+1)):1
   if(share<1&&dt){b.pitchRate-=normal*share*ahead/spec.k[1];b.rollRate-=normal*share*across/(spec.k[0]+1)}
   impulse=Math.max(impulse,-normal*share)
  }
  if(dt){
   q.east+=nx*impulse;q.north+=ny*impulse;b.vz+=up*impulse
   if(stop)b.z+=Math.min(.65,stop/nz)
   const groundedLoad=limit(support/(g+press),0,1)
   // Weight moves to the outer wheels in a turn and to the front in braking.
   b.pitchRate+=(pitch+limit(accel,-14,14)*.36*groundedLoad)*dt
   b.rollRate+=(roll-limit(corner,-14,14)*.62*groundedLoad)*dt
   b.pitchRate=limit(b.pitchRate,-3.8,3.8)*Math.exp(-dt*(mask?3:.12))
   b.rollRate=limit(b.rollRate,-3.4,3.4)*Math.exp(-dt*(mask?4:.12))
   const follow=stop?1-Math.exp(-38*dt):0
   b.pitch=limit(b.pitch+b.pitchRate*dt+(p-b.pitch)*follow,-2.8,2.8)
   b.roll=limit(b.roll+b.rollRate*dt+(r-b.roll)*follow,-2.8,2.8)
  }
  // Record tyre contact after the body has moved. Project the local
  // road tangent to the new pickup point, including bump-stop motion.
  const next=frame(b)
  const axis=next.nz*(1+b.pitch*p+b.roll*r)
  for(let i=0;i<4;i++){
   const f=i<2?span/2:-span/2,w=i%2?track/2:-track/2
   const dx=f*(next.cf-cf)-w*(next.sf*next.sr-sf*sr),dy=w*(next.cr-cr)
   const z=f*next.sf+w*next.cf*next.sr
   const gap=b.h[i]-b.z
   b.arms[i]=limit((gap+dx*p+dy*r-z)/Math.max(.5,axis),-droop,bump)
   b.wheels[i]=radius+Math.max(gap,z-droop/next.nz)
  }
  b.load=dt&&mask?damp(b.load,limit(support/(g+press),0,1.35),35,dt):mask?b.contacts*.25:0
  b.lastFloor=(b.h[0]+b.h[1]+b.h[2]+b.h[3])*.25
  q.feet=b.lastFloor;q.jump=Math.max(0,b.z-q.feet);q.jv=0
 }
 // Four vectored impulse jets. A pulse lifts the corresponding side.
 // The chassis keeps its angular momentum until counter-thrust or landing.
 function jets(q,b,dt,input,sin,cos){
  let x=input.look||0,y=-(input.vertical||0)
  const v=Math.hypot(x,y),power=limit((v-.15)/.85,0,1)
  x*=power/Math.max(.001,v);y*=power/Math.max(.001,v)
  const kick=power>.28&&b.armed
  if(kick)b.armed=false
  if(!power)b.armed=true
  const pulse=kick&&b.contacts&&!(b.cool>0)
  if(pulse)b.cool=.48
  else b.cool=Math.max(0,(b.cool||0)-dt)
  b.jetX=damp(b.jetX,x,28,dt);b.jetY=damp(b.jetY,y,28,dt)
  const thrust=pulse?3.1:dt*10
  q.east-=(x*cos+y*sin)*thrust;q.north-=(y*cos-x*sin)*thrust
  if(pulse){b.vz+=7.8*power;b.jetting=true}
  else if(b.contacts&&!(b.cool>.3))b.jetting=false
  if(!b.contacts||pulse){
   const torque=(kick?5.55:0)+dt*8
   b.spinRoll=limit(b.spinRoll+x*torque,-9,9)
   b.spinPitch=limit(b.spinPitch+y*torque*.85,-8,8)
  }
  // Wheel clearance determines the time available to right the chassis.
  // The camera follows the suspension, never the stunt rotation.
  const clearance=Math.max(0,b.z-Math.max(...b.h))
  const recovery=b.vz>1||pulse?0:b.contacts?1:limit(1-clearance/(.92+.20*Math.max(0,-b.vz)),0,1)
  const lose=Math.exp(-(1.25+recovery*24)*dt)
  b.spinRoll*=lose;b.spinPitch*=lose
  const upright=Math.exp(-recovery*(b.contacts?28:16)*dt)
  b.rollAngle=steerAngle(b.rollAngle+b.spinRoll*dt)*upright
  b.pitchAngle=steerAngle(b.pitchAngle+b.spinPitch*dt)*upright
 }
 // Grip is the friction of the tyres on dry ground, power is in watts, cruise
 // and top are m/s without and with boost, and ease is the gentle part of the
 // throttle. A landing harder than `land` breaks things. Stiff bodywork folds
 // less, and `fells` is how much better than a bumper it brings down a tree.
 // Solid shape and weight of each vehicle. The centre of mass sits .94 m up,
 // where the renderer also turns the body. Points touch down in a rollover.
 const centre=wide.centre
 const cyber=[[-2.7,1.38],[-1.04,1.94],[.27,2.3],[1.56,1.65],[2.71,1.4]]
 const wheelsAt=[1,-1].flatMap(f=>[-1,1].map(r=>[f*wide.base/2,r*1.28,-centre]))
 const sides=list=>list.flatMap(([f,r,u])=>[[f,-r,u-centre],[f,r,u-centre]])
 const specs={
  buggy:{length:2.8,width:1.36,low:.55,high:2.3,mass:3100,sealed:.266,profile:cyber,
   grip:1,power:630e3,cruise:46,top:58,ease:5.6,land:7,
   points:wheelsAt.concat(sides([[2.7,1,.75],[-2.7,1,.75],[2.7,1,1.4],[-2.7,1,1.56],[.27,.77,2.3],[1.56,.97,1.65]]))},
  roadster:{length:2.74,width:1.36,low:.45,high:1.86,mass:1770,sealed:.2,keel:.15,tall:.95,
   grip:1.18,power:760e3,cruise:64,top:94,ease:8,land:13},
  tractor:{length:2.52,width:1.4,low:.6,high:2.78,mass:7200,sealed:.355,
   grip:.95,power:190e3,cruise:14,top:14,ease:4,land:6,stiff:44,fells:8,
   points:wheelsAt.concat(sides([[2.4,.6,1.5],[2.4,.6,.75],[-2.4,1.1,1.7],[-1.6,.9,2.78],[.45,.9,2.78]]))},
  ski:{length:1.77,width:.73,low:-.1,high:1.2,mass:360,sealed:.303,stiff:30}
 }
 specs.front=specs.leveler=specs.tractor
 // Ordinary cars: about 70 watts a kilo, road tyres and short springs. The body
 // is one piece, so it bends and wears out but sheds only splinters.
 street.forEach((name,i)=>{
  const {half,wide:side,high,front,rear,tyre,sill,mass}=motorcar.bodies[i],heart=.36*high,base=front-rear,track=2*side-.24
  const corners=[[half,side*.8,sill],[-half,side*.8,sill],[half,side*.8,high*.56],[-half,side*.8,high*.66],[front*.2,side*.66,high],[rear*.6,side*.66,high]]
  specs[name]={car:true,style:i,length:half,width:side,low:sill,high,mass,sealed:.265,keel:.2,tall:high*.7,
   grip:.95,power:70*mass,cruise:39,top:50,ease:3.6,land:5.5,
   chassis:{base,track,radius:tyre,droop:.14,bump:.09,centre:heart,step:.45},
   points:[1,-1].flatMap(f=>[-1,1].map(r=>[f*base/2,r*side,-heart])).concat(corners.flatMap(([f,r,u])=>[[f,-r,u-heart],[f,r,u-heart]]))}
 })
 for(const spec of Object.values(specs)){
  const h=spec.high-spec.low
  // Radius of gyration squared for turning about forward, right and up.
  spec.k=[((2*spec.width)**2+h*h)/12,((2*spec.length)**2+h*h)/12,((2*spec.length)**2+(2*spec.width)**2)/12]
 }
 const contacts=typeof physicalBodies==='undefined'?null:physicalBodies
 // What follows from its weight and from how much of its box keeps water out
 // (`sealed`): how hard water lifts it when it is under, and how deep it lies.
 function swims(spec){
  if(!spec.lift){
   const room=buoyancy.box(2*spec.length,2*spec.width,spec.tall??1.15,spec.sealed)
   spec.lift=buoyancy.lift(spec.mass,room);spec.draft=buoyancy.line(room,spec.mass)
  }
  return spec
 }
 function hullOf(q,b=q.rover,low){
  let spec=specs[b.kind]
  if(!spec)return
  if(low!=null&&low<spec.low)spec={...spec,low}
  let [x,y]=alpine.local(q)
  if(!b.toppled){
   const c=b.wreck?.crush
   if(!c)return contacts.hull({...spec,x,y,z:b.z,yaw:b.heading,pitch:b.pitch,roll:b.roll})
   // Folded metal no longer fills the space it did.
   const f=(c[1]-c[0])/2,l=(c[2]-c[3])/2,u=Math.sin(b.heading),v=Math.cos(b.heading)
   return contacts.hull({...spec,length:spec.length-(c[0]+c[1])/2,width:spec.width-(c[2]+c[3])/2,
    profile:spec.profile?.map(([a,h])=>[a-f,h]),x:x+f*u+l*v,y:y+f*v-l*u,z:b.z+b.pitch*f+b.roll*l,yaw:b.heading,pitch:b.pitch,roll:b.roll})
  }
  // Lying on its side or roof. Project the turned box onto the ground.
  const {centre}=chassis(b)
  const p=Math.atan(b.pitch),a=b.rollAngle,h=(spec.high-spec.low)/2,mid=(spec.high+spec.low)/2-centre
  const [cp,sp,ca,sa]=[Math.cos(p),Math.sin(p),Math.cos(a),Math.sin(a)].map(Math.abs)
  const up=Math.cos(p)*Math.cos(a)
  const tall=h*cp*ca+spec.width*cp*sa+spec.length*sp
  // From the drawing origin to the middle of the box.
  const u=Math.sin(b.heading),v=Math.cos(b.heading)
  const f=-Math.sin(p)*(centre+mid*Math.cos(a)),r=-mid*Math.sin(a)
  const z=b.z+centre*Math.cos(p)+mid*up
  return contacts.hull({x:x+f*u+r*v,y:y+f*v-r*u,yaw:b.heading,z,low:-tall,high:tall,
   length:spec.length*cp+h*sp*ca+spec.width*sp*sa,width:spec.width*ca+h*sa})
 }
 // Whatever big moves about: cars that drive themselves, a giant's legs. What
 // has a rig answers below, and people and animals dodge in traffic.js.
 const strangers=(x,y,r)=>typeof things==='undefined'?[]:things.around(x,y,r,['item','animal','person']).filter(o=>!o.rig)
 const others=q=>{
  const list=fleet().filter(o=>o!==q)
  if(s.rover&&s!==q&&!s.rover.sub)list.unshift(s)
  return list
 }
 // Push the struck side. Tyres hold the ground, so a hard sideways shove
 // also leans the chassis. The impulse is momentum along the normal.
 function shove(q,nx,ny,j,x,y,z,grip=.6){
  const b=q.rover,spec=specs[b.kind]
  if(!spec||j/spec.mass<.02)return
  claim(q)
  const [u,v]=alpine.local(q),rx=x-u,ry=y-v,dv=j/spec.mass
  q.east+=nx*dv;q.north+=ny*dv
  if(q!==s||b.toppled)q.v=Math.hypot(q.east,q.north)
  b.yawRate=limit(b.yawRate+(ry*nx-rx*ny)*dv/spec.k[2],-2.6,2.6)
  b.still=0
  if(q!==s)q.coasting=true
  const side=(nx*Math.cos(b.heading)-ny*Math.sin(b.heading))*dv
  if(b.toppled)b.w=null
  else lean(q,b,side*grip,Math.max(.3,z-b.z))
 }
 // Sideways speed taken at this height, turned into rotation about the
 // tyres on the far side. A gentle knock stays within the suspension.
 function lean(q,b,speed,height){
  const {centre,track}=chassis(b),armHalf=track/2
  const spec=specs[b.kind]
  if(!spec.points||b.grapple||!contacts)return false
  // Tyres, springs and soft ground take part of the blow before it can lift
  // the far side, so a trip turns the body over once and not into a top.
  const rate=Math.min(3.5,.74*Math.abs(speed)*height/(spec.k[0]+centre**2+armHalf**2))
  if(rate<1.15){b.rollRate=limit((b.rollRate||0)-Math.sign(speed)*rate,-3.4,3.4);return false}
  b.rollRate=0
  topple(q,b,-Math.sign(speed)*rate)
  b.vz=Math.max(b.vz,Math.min(2.9,.85*rate*armHalf))
  return true
 }
 function topple(q,b,rate=0){
  if(b.toppled||b.grapple||!specs[b.kind].points||!contacts)return
  const {cf,sf,cr,sr}=frame(b),{centre}=chassis(b)
  // Keep the centre of mass where it is while changing the description of
  // the pose. The drawing origin then hangs below it, at right angles to
  // the pitched chassis.
  const off=-centre*sr,back=centre*(1-cr)*sf,u=Math.sin(b.heading),v=Math.cos(b.heading)
  chartMove(q,off*v+back*u,back*v-off*u)
  b.z+=centre*cf*(cr-1)
  b.rollAngle=Math.atan2(sr,cr);b.roll=0
  b.spinRoll=rate+(b.rollRate||0);b.spinPitch=b.pitchRate||0
  b.pitchRate=b.rollRate=0
  b.toppled=true;b.going=.3;b.still=0;b.w=null;b.plow=false;b.steer=0
  if(q===s){b.cabin=!q.third;q.third=true}
  if(b.kind==='buggy'&&carrier()===q)globalThis.cargo?.spill?.([q.east,q.north,1.2])
 }
 // Rows are forward, right and up, matching the frame in buggy.h.
 function toppledAxes(b){
  const c=1/Math.hypot(1,b.pitch),t=b.pitch*c,u=Math.sin(b.heading),v=Math.cos(b.heading)
  const f=[u*c,v*c,t],r=[v,-u,0],n=[-u*t,-v*t,c]
  const a=Math.cos(b.rollAngle),d=Math.sin(b.rollAngle)
  return [f,r.map((x,i)=>x*a+n[i]*d),n.map((x,i)=>x*a-r[i]*d)]
 }
 function tumble(q,b,dt,input){
  const m=alpine.hydro(),spec=specs[b.kind],steer=limit(input.side||0,-1,1),{centre}=chassis(b)
  const revision=m.worldRevision?.()
  if(b.rested&&!steer&&b.revision===revision&&b.w){q.v=q.east=q.north=b.vz=0;return}
  b.revision=revision;b.rested=false
  const axes=toppledAxes(b),[f,r,n]=axes,{dot}=contacts
  if(stirs(q)){
   const [a,c]=alpine.local(q),add=alpine.flow(a,c,b.z,{tall:1.5,mass:specs[b.kind].mass,u:q.east,v:q.north,dt}).go
   q.east+=add[0];q.north+=add[1];b.vz+=add[2]
  }
  // Turning rates survive a reload in the ordinary vehicle record.
  const w=b.w||[0,1,2].map(i=>-f[i]*b.spinRoll+r[i]*b.spinPitch-n[i]*b.yawRate)
  const [x,y]=alpine.local(q),sample=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.elevation
  const cp=1/Math.hypot(1,b.pitch),sp=b.pitch*cp
  const start=[-centre*sp*Math.sin(b.heading),-centre*sp*Math.cos(b.heading)]
  // Steering rocks the body about its length. Hold it to climb back over.
  const rolling=-dot(w,f)
  if(steer&&b.contacts&&-rolling*steer<2.5){
   const k=(n[2]<-.6?21:17)*steer*dt*weight()/9.81
   for(let i=0;i<3;i++)w[i]+=f[i]*k
  }
  let dx=q.east*dt,dy=q.north*dt
  const move=collide(q,b,dx,dy,dt)
  dx=move[0];dy=move[1]
  if(q.jump<2.4)[dx,dy]=alpine.deflect(q,dx,dy)
  q.east=dx/dt;q.north=dy/dt
  // Wide enough that a kerb counts as a bump and not as a hillside.
  const e=(floor(m,sample,x+1.6,y,b.z+.6)-floor(m,sample,x-1.6,y,b.z+.6))/3.2
  const h=(floor(m,sample,x,y+1.6,b.z+.6)-floor(m,sample,x,y-1.6,b.z+.6))/3.2
  const flat=Math.hypot(e,h)>2?1:1/Math.hypot(1,e,h)
  const normal=flat===1?[0,0,1]:[-e*flat,-h*flat,flat]
  const origin=[x+start[0],y+start[1],b.z+centre*cp]
  const body={p:[...origin],v:[q.east,q.north,b.vz],w,axes,k:spec.k}
  // While it is still tripping, the wheels on the near side stand against the
  // step. They are the hinge the body turns over, so don't lift it off them.
  const hinge=b.going>0;b.going=Math.max(0,(b.going||0)-dt)
  const {hits,wall}=contacts.rigid(body,dt,spec.points,(u,v,z)=>{const h=floor(m,sample,u,v,z-.2);return hinge?Math.min(h,z+.05):h},hinge?[0,0,1]:normal,hinge?.35:.62,weight()+(b.contacts?0:extra(b)))
  scrape(q,b,hits,normal,axes)
  if(hits.length){
   // Folding metal soaks up a fall. A wreck thuds and rolls on, it does not
   // bounce back up into the air.
   // Only a real hillside, measured over several metres, can carry it up.
   const pace=Math.hypot(q.east,q.north),u=q.east/(pace||1),v=q.north/(pace||1)
   const climb=limit((floor(m,sample,x+3*u,y+3*v,b.z+.6)-floor(m,sample,x-2*u,y-2*v,b.z+.6)-.6)/5,0,.6)
   body.v[2]=Math.min(body.v[2],Math.max(b.vz-weight()*dt,1.4+climb*pace))
  }
  const rate=Math.hypot(...w),most=hits.length?4.4:4.9
  if(rate>most)for(let i=0;i<3;i++)w[i]*=most/rate
  if(wall){
   // A cliff face stops the slide. It never lifts the body to its top.
   body.p[0]=origin[0];body.p[1]=origin[1];body.v[0]*=-.15;body.v[1]*=-.15
  }
  const under=wade(q,b,m,spec,body.v,dt)
  if(under)for(let i=0;i<3;i++)w[i]*=Math.exp(-1.6*under*dt)
  const [F,R,U]=body.axes,run=Math.hypot(F[0],F[1])
  if(run>.01)b.heading=Math.atan2(F[0],F[1])
  b.pitch=limit(F[2]/Math.max(run,1e-4),-200,200)
  const c=1/Math.hypot(1,b.pitch),t=b.pitch*c,u=Math.sin(b.heading),v=Math.cos(b.heading)
  b.rollAngle=Math.atan2(-R[0]*u*t-R[1]*v*t+R[2]*c,R[0]*v-R[1]*u)
  chartMove(q,body.p[0]+centre*t*u-x,body.p[1]+centre*t*v-y)
  b.z=body.p[2]-centre*c
  b.w=w;b.spinRoll=-dot(w,F);b.spinPitch=dot(w,R);b.yawRate=-dot(w,U)
  ;[q.east,q.north,b.vz]=body.v
  b.contacts=Math.min(4,hits.length);b.mask=0;b.load=0;b.slide=0;b.braking=false
  const [a,d]=alpine.local(q)
  q.feet=floor(m,sample,a,d,body.p[2]);q.jump=Math.max(0,b.z-q.feet);q.jv=0
  b.lastFloor=q.feet
  q.v=Math.hypot(q.east,q.north,b.vz)
  const spin=Math.hypot(...w)
  if(!hinge&&dot(U,normal)>.93&&Math.abs(R[2])<.7&&spin<1.5&&hits.filter(h=>h.i<4).length>=2){
   // Back on its wheels. Hand the pose to the suspension.
   const tan=Math.tan(b.rollAngle)
   chartMove(q,body.p[0]-U[0]*centre-a,body.p[1]-U[1]*centre-d)
   b.z=body.p[2]-U[2]*centre;b.roll=tan/c
   b.toppled=b.rested=false;b.w=null
   b.rollAngle=b.spinRoll=b.spinPitch=b.yawRate=0
   initSprings(q,b,m)
   if(q===s&&b.cabin)q.third=false
   return
  }
  b.still=q.v<.13&&spin<.13&&hits.length>2?(b.still||0)+dt:0
  if(b.still>.45){
   b.rested=true;q.v=q.east=q.north=b.vz=0;b.w.fill(0)
   b.spinRoll=b.spinPitch=b.yawRate=0
   if(q===s&&!b.told){
    b.told=true
    notify(typeof pad!=='undefined'&&pad.using?'Rolled over · Hold left stick sideways to right it':'Rolled over · Hold steering to one side to right it')
   }
  }
 }
 // The working bar of a tractor is wider than its body and lifts with the arm.
 function barOf(q,b,hull){
  if(!b.tractor||b.toppled)return
  const lift=.85*(b.armLift??1)
  if(b.leveler)return contacts.hull({x:hull.x+3.1*hull.sin,y:hull.y+3.1*hull.cos,yaw:b.heading,z:b.z+limit(b.pitch,-1,1)*3.1,
   length:.24,width:bladeHalf,low:.06+lift,high:1.02+lift,roll:b.roll})
  const f=b.front?3.14:-3.14
  return contacts.hull({x:hull.x+f*hull.sin,y:hull.y+f*hull.cos,yaw:b.heading,z:b.z+limit(b.pitch,-1,1)*f,
   length:.34,width:3.15,low:.12+lift,high:.75+lift,roll:b.roll})
 }
 // What stands around a vehicle. Reuse the search for a few steps. It is wide
 // enough for the distance covered before the next one.
 function neighbourhood(q,b,speed){
  const [x,y]=alpine.local(q),now=q.time??s.time??0,near=b.near
  if(near&&now>=near.at&&now-near.at<=.1&&Math.hypot(x-near.x,y-near.y)<=1.4)return near
  const kit=typeof fieldcraft==='undefined'?null:fieldcraft,m=alpine.hydro(),spec=specs[b.kind]
  const range=spec.length+(b.tractor?4.2:3)+Math.min(6,speed*.1)
  // A trunk just brought down is not in the way of whoever is on top of it.
  if(b.felled)for(const [key,[u,v]] of b.felled)if(Math.hypot(u-x,v-y)>26)b.felled.delete(key)
  const list=kit?.hullTimber?.(x,y,range,b.z)||[],columns=[],stones=[]
  for(const o of scenery(x,y,range,q)){
   const rock=o.type===2||o.type===3
   // Seedlings bend and pebbles disappear under a tyre.
   if(rock&&o.h<.06)continue
   if(!b.ski&&(rock?o.h<=.75:o.type===1&&o.h<=.5))stones.push(o)
   else columns.push(rock?{...o,rock}:o)
  }
  // A felled tree lying across the way is as solid as the one that stood.
  const fixed=spec.fells?[]:(kit?.fallenTrunks?.(x,y,range)||[]).filter(t=>!(b.felled?.has(t.key))).map(t=>({pose:t.pose,fixed:true}))
  if(m.solidMembers){
   const v=new Float32Array(m.memory.buffer,m.solidMembers(x,y,b.z,range))
   for(let i=0;i<v[0];i++)fixed.push({pose:Array.from(v.subarray(1+13*i,14+13*i)),fixed:true})
  }
  return b.near={x,y,at:now,list:list.concat(fixed),columns,stones}
 }
 // Ore, posts, poles and pylons: along the race track, under bridges and on
 // the city's streets. One with `give` goes over when hit hard
 // enough. Any other stands like concrete. A post along the track that was run
 // over lies there for the session.
 const fallen=new Map()
 // All of it that keeps its place, in one list.
 const scenery=(x,y,range,q)=>typeof things==='undefined'?[]:things.standing(x,y,range,q)
 function posts(m,x,y,range,q){
  const list=globalThis.collapse?.posts?.(q,x,y,range)||[]
  if(!m.solidNear)return list
  const v=new Float32Array(m.memory.buffer,m.solidNear(x,y,range))
  for(let i=0;i<v[0];i++){
   const [u,w,z,h,r,fast,id]=v.subarray(1+7*i,8+7*i)
   if(id===-2)list.push({x:u,y:w,z,h,r,ore:true})
   else list.push({x:u,y:w,z,h,r,post:true,give:fast?null:{force:7e4,work:9e3,fall:(a,b,speed)=>{
    m.leanPost(id,Math.atan2(b,a),.01);fallen.set(id,{dir:Math.atan2(b,a),lean:.01,rate:Math.min(5,.8+speed/3)});return 'post'+id}}})
  }
  return list
 }
 function dropPosts(m,dt){
  for(const [id,p] of fallen){
   p.rate+=weight()*.6*Math.sin(p.lean)*dt;p.lean=Math.min(1.54,p.lean+p.rate*dt)
   m.leanPost(id,p.dir,p.lean)
   if(p.lean>=1.54)fallen.delete(id)
  }
 }
 // Block walls, cave rock, cliffs and keep walls have no member to test. Follow
 // the leading edge of the hull instead. A wheel may still climb one block.
 function probe(q,b,hull,near,dx,dy,turn,hits){
  const m=alpine.hydro(),[x,y]=alpine.local(q),climb=b.toppled?.3:b.ski?.45:1.06
  const level=Math.max(Math.abs(x),Math.abs(y))>=524288&&m.walkHeight?m.walkHeight:m.terrainLevel
  const sample=b.ski||!contacts.bed?level:(u,v)=>contacts.bed(m,u,v,level(u,v))
  const deep=m.shaftAt?.(x,y)||b.z<sample(x,y)-1
  const roads=!!globalThis.highways?.routes.length,keep=typeof fortress==='undefined'?null:fortress.solid
  const n=[Math.ceil(hull.length/.45),Math.ceil(hull.width/.45)]
  const point=(f,l)=>[hull.x+f*hull.sin+l*hull.cos,hull.y+f*hull.cos-l*hull.sin]
  function filled(u,v,f,l){
   const i=Math.floor(u),j=Math.floor(v),hi=hull.top(f,l)-.06
   const line=b.toppled?hull.bottom(f,l):b.z+limit(b.pitch,-1.5,1.5)*f+limit(b.roll,-1,1)*l
   if(keep?.(u,v)&&line<sample(u,v)+25)return true
   const rough=deep||roads||m.modified(i,j)||m.frameAt?.(u,v)||m.shaftAt?.(u,v)
   let lo=line+climb
   if(lo>=hi)return false
   const solid=()=>{
    if(!rough)return sample(u,v)>lo
    if(m.footing(u,v,hi)>lo||m.ceiling(u,v,lo)<hi)return true
    return !!m.torchSolid&&(!!m.torchSolid(u,v,lo)||!!m.torchSolid(u,v,(lo+hi)/2))
   }
   if(!solid())return false
   // The next tread of a stair is not a wall. Measure from the step before.
   const r=Math.hypot(u-hull.x,v-hull.y)||1,k=.6/r,a=u-(u-hull.x)*k,c=v-(v-hull.y)*k
   const tread=rough?m.footing(a,c,line+climb):sample(a,c)
   if(tread<=line+.05)return true
   lo=tread+climb
   return lo<hi&&solid()
  }
  const len=Math.hypot(dx,dy)+Math.abs(turn)*hull.reach,steps=Math.max(1,Math.ceil(len/.2))
  for(let side=0;side<4;side++){
   const along=side<2,sign=side%2?1:-1,count=along?n[1]:n[0]
   for(let i=-count;i<=count;i++){
    // The long sides share their corners with the bumpers.
    if(!along&&Math.abs(i)===count)continue
    const f=along?sign*hull.length:hull.length*i/count,l=along?hull.width*i/count:sign*hull.width
    const [u,v]=point(f,l),mx=dx+turn*(v-y),my=dy-turn*(u-x)
    const out=along?sign*(mx*hull.sin+my*hull.cos):sign*(mx*hull.cos-my*hull.sin)
    if(out<=1e-6)continue
    let k=0,a=u,c=v
    if(filled(u,v,f,l)){
     // Already touching. Hold this edge unless the hull is deep inside.
     const w=Math.hypot(u-hull.x,v-hull.y)
     if(filled(u-(u-hull.x)*.35/w,v-(v-hull.y)*.35/w,f,l))continue
    }else{
     let j=1
     while(j<=steps&&!filled(u+mx*j/steps,v+my*j/steps,f,l))j++
     if(j>steps)continue
     k=(j-1)/steps
     let end=j/steps
     for(let t=0;t<5;t++){const h=(k+end)/2;if(filled(u+mx*h,v+my*h,f,l))end=h;else k=h}
     a=u+mx*end;c=v+my*end
    }
    // The face points away from the filled part of a small ring.
    let nx=0,ny=0
    for(let t=0;t<8;t++){
     const e=Math.sin(t*Math.PI/4),h=Math.cos(t*Math.PI/4)
     if(filled(a+.24*e,c+.24*h,f,l)){nx-=e;ny-=h}
    }
    let d=Math.hypot(nx,ny)
    if(d<.3){nx=-mx;ny=-my;d=Math.hypot(nx,ny)}
    nx/=d;ny/=d
    const into=-(mx*nx+my*ny)
    if(into>1e-7)hits.push({gap:k*into-.002,nx,ny,x:u,y:v,z:b.z+1,wall:true})
   }
  }
 }
 // The chassis as a parent for pieces that come loose.
 function frameOf(q,b,velocity=[q.east,q.north,b.vz]){
  const [x,y]=alpine.local(q)
  let axes
  if(b.toppled)axes=toppledAxes(b)
  else{
   const {cf,sf,cr,sr}=frame(b),u=Math.sin(b.heading),v=Math.cos(b.heading)
   const f=[u*cf,v*cf,sf],r=[v*cr-u*sf*sr,-u*cr-v*sf*sr,cf*sr]
   axes=[f,r,contacts.cross(r,f)]
  }
  // Points are measured from the drawing origin, below the centre of mass.
  return {position:[x,y,b.z],axes,velocity,spin:b.w||[0,0,-b.yawRate],id:b.kind}
 }
 const paints={buggy:0xbcc4c8,roadster:0xd5182f,tractor:0x3f9a35,front:0xe0701d,leveler:0xf0b21c,ski:0x37a7c4}
 const places={hood:[2.1,0,1.55],front:[2.75,0,.85],rear:[-2.72,0,1.1],left:[.45,-1.12,1.1],right:[.45,1.12,1.1],engine:[1.9,0,.95]}
 const shapesOf={hood:'hood',front:'bumper',rear:'tailgate',left:'door',right:'door',engine:'engine'}
 const lacks={tractor:['front','rear','left','right'],front:['front','rear','left','right'],leveler:['front','rear','left','right'],
  ski:['wheel0','wheel1','wheel2','wheel3','rear','left','right','engine','front']}
 // A part keeps most of the speed the vehicle had before the blow, so it flies
 // on the way the vehicle was going, each a little differently, and then
 // bounces, rolls and lies still like anything else.
 function shed(q,b,names,push,speed){
  if(!names.length||typeof pieces==='undefined')return
  // Parts let go one after another while the body slows. All of them left with
  // the speed from before the first touch, less what tearing the mount took.
  const met=b.crash&&(q.time??0)-b.crash.at<.4&&b.crash.motion||b.before||[q.east,q.north,b.vz]
  const parent=frameOf(q,b,met.map(n=>n*.62)),paint=b.paint??paints[b.kind]??0xb8c0c4,parts=[],away=()=>Math.random()-.5
  for(const name of names){
   if(lacks[b.kind]?.includes(name))continue
   const wheel=name.startsWith('wheel')?+name.slice(5):-1
   const at=wheel>=0?[wheel<2?1.75:-1.75,(wheel%2?1:-1)*1.2,.55]:places[name]
   const side=Math.sign(at[1])||Math.sign(away()),middle=at[1]?1:1.9,pace=Math.min(1,speed/20)
   parts.push({shape:wheel>=0?'wheel':shapesOf[name],at,paint,style:b.roadster?1:b.tractor?2:0,size:b.tractor&&wheel>=0?1.38:1,
    velocity:[away()*1.5,side*(1.2+1.6*pace)*middle+away()*1.4,(name==='hood'?2.6:1.1)*(.4+pace)],
    spin:[away()*3,wheel>=0?-Math.hypot(q.east,q.north)/.6*.6:away()*5-(name==='hood'?3:0),away()*3]})
  }
  const bits=Math.min(3,Math.round(speed/8))
  for(let i=0;i<bits;i++)parts.push({shape:'shard',at:[2.5*-(push[0]||away()),1.2*-(push[1]||away()*2),.9+.5*Math.random()],size:.6+.8*Math.random(),paint:i%2?0x1b232c:paint,
   velocity:[away()*3,away()*5,1+2.4*Math.random()],spin:[away()*12,away()*12,away()*12]})
  pieces.split(parent,parts)
 }
 // One sound and one jolt for each blow, however many steps it lasts.
 function clang(q,b,speed,x,y,z,wood){
  const now=q.time??s.time??0
  if(speed<2.6||now-(b.rang??-9)<.32&&speed<(b.loud||0)*1.3)return
  b.rang=now;b.loud=speed
  if(typeof trail!=='undefined')trail.noise?.([x,y,z],30+4*speed)
  const range=q===s?1:Math.hypot(...alpine.local(s).map((n,i)=>n-[x,y][i]))
  if(typeof trailSound==='function'){
   trailSound('land',.5+.2*Math.random(),range)
   if(speed>5)trailSound(wood?'crack':'stone',.6,range)
   if(speed>8)trailSound('shatter',.62+.1*Math.random(),range)
  }
  globalThis.instruments?.hit?.([x,y,z],wood?10:7)
  if(q===s)globalThis.instruments?.quake?.(Math.min(1,speed/26))
 }
 // Games hear what became of a vehicle.
 const report=(q,b,outcome)=>globalThis.signals?.report('vehicle',()=>({outcome,kind:b.kind,driver:q===s?'player':'other'}))
 function wrecked(q,b,was){
  if(!b.wreck?.dead||was)return
  report(q,b,'wrecked')
  if(q===s)notify('Wrecked · Pack it, then take out a new one')
 }
 const inBody=(b,nx,ny)=>[nx*Math.sin(b.heading)+ny*Math.cos(b.heading),nx*Math.cos(b.heading)-ny*Math.sin(b.heading)]
 function touch(q,b,hit,face){
  const spec=specs[b.kind],[x,y]=alpine.local(q),[f,l]=inBody(b,hit.x-x,hit.y-y)
  return [face<2?(face?-1:1)*spec.length:limit(f,-2.6,2.6),face<2?limit(l,-1.25,1.25):(face===2?-1:1)*spec.width,limit(hit.z-b.z,.5,1.3)]
 }
 // A blow that is over in an instant, from another vehicle.
 function bruise(q,b,spec,nx,ny,hit,speed){
  if(typeof crumple==='undefined'||b.toppled||speed<crumple.firm)return
  // The part of the blow that a vehicle gets (`effects`). None leaves no dent.
  speed=crumple.firm+(speed-crumple.firm)*things.passes('damage',null,'vehicle')
  if(speed===crumple.firm)return
  const push=inBody(b,nx,ny),face=crumple.faceOf(...push),dead=b.wreck?.dead
  crumple.fold(b,face,touch(q,b,hit,face),[...push,0],.9*(speed-crumple.firm)/crumple.stiff(spec),.95)
  b.before=[q.east,q.north,b.vz]
  shed(q,b,crumple.torn(b,face,face<2?touch(q,b,hit,face)[1]:touch(q,b,hit,face)[0]*-1,speed),push,speed)
  clang(q,b,speed,hit.x,hit.y,hit.z);wrecked(q,b,dead)
 }
 // Where a straight line first meets a vehicle, and which of its parts. A wheel
 // stands proud of the body. The engine is reached through the bodywork.
 const block3=(from,ray,low,high)=>{
  let a=-Infinity,z=Infinity
  for(let i=0;i<3;i++){
   if(Math.abs(ray[i])<1e-9){if(from[i]<low[i]||from[i]>high[i])return;continue}
   const p=(low[i]-from[i])/ray[i],q=(high[i]-from[i])/ray[i]
   a=Math.max(a,Math.min(p,q));z=Math.min(z,Math.max(p,q))
  }
  return a<=z&&a>0?a:undefined
 }
 function aimed(from,ray,reach){
  let best
  if(!contacts||typeof crumple==='undefined')return
  for(const q of others(null)){
   const b=q.rover,spec=specs[b.kind],[x,y]=alpine.local(q)
   if(b.sub||!spec||Math.hypot(x-from[0],y-from[1])>reach+4)continue
   const {axes,position}=frameOf(q,b),{dot}=contacts,{centre,base,track,radius}=chassis(b),c=b.toppled?centre/Math.hypot(1,b.pitch):0
   // A toppled one has turned about its centre of mass, above the origin.
   const mid=[-Math.sin(b.heading)*b.pitch*c,-Math.cos(b.heading)*b.pitch*c,c],off=from.map((n,i)=>n-position[i]-mid[i])
   const p=axes.map(a=>dot(off,a)),v=axes.map(a=>dot(ray,a)),big=b.tractor?1.38:1
   if(b.toppled)p[2]+=centre
   let d=block3(p,v,[-spec.length,-spec.width,spec.low],[spec.length,spec.width,spec.profile?1.5:spec.high]),part=0
   if(d!==undefined&&!b.ski&&!crumple.has(b,'engine')&&block3(p,v,[1.2,-.7,.45],[2.5,.7,1.3])!==undefined)part=1
   if(!b.ski)for(let i=0;i<4;i++){
    if(b.wreck?.lost>>i&1)continue
    const f=(i<2?.5:-.5)*base,l=(i%2?.53:-.53)*track,size=radius*big,w=block3(p,v,[f-size,l-.2,.1],[f+size,l+.2,2*size])
    if(w!==undefined&&w<(d??Infinity)+.25){d=w;part=2+i}
   }
   if(d!==undefined&&d<(best?.d??reach))best={d,part,rig:q,name:label(q)||'Vehicle',material:'steel',at:p.map((n,i)=>n+v[i]*d),ray:v}
  }
  return globalThis.routines?.aimed(from,ray,best?.d??reach)||best
 }
 const told=(name,hit,part,condition)=>name+' · '+hit.name+(hit.broke?part>1?' · Burst':' · Will not run':part===1?' · '+Math.round(100*condition[1])+'%':'')
 // A round arrives. It dents what it hits, and some parts matter to the rest.
 function pierce({rig:q,part,at,ray},by,mine){
  if(!q.rover){
   const hit=routines.pierce({rig:q,part},by)
   if(typeof trailSound==='function')trailSound(part>1?'stone':'shatter',part>1?1.4:.8,Math.hypot(...alpine.local(s).map((n,i)=>n-[q.x,q.y][i])))
   if(mine)notify(told(routines.label(q),hit,part,q.condition))
   return hit
  }
  const b=q.rover,dead=b.wreck?.dead,hit=crumple.pierce(b,part,by),[x,y]=alpine.local(q)
  if(part<2)crumple.dent(b,at,ray,.05,.3,.5)
  b.asleep=false;b.still=0;if(q!==s)q.coasting=true
  if(typeof trailSound==='function')trailSound(part>1?'stone':'shatter',part>1?1.4:.8,Math.hypot(...alpine.local(s).map((n,i)=>n-[x,y][i])))
  if(hit.ends)globalThis.atmosphere?.emit?.('smoke',x,y,b.z+1.2,30,.25)
  if(mine)notify(told(label(q)||'Vehicle',hit,part,b.wreck.condition))
  wrecked(q,b,dead)
  return hit
 }
 // The bending strength of green wood and its roots grows with the cube of
 // the trunk at hip height. Returns the force to start it over there, in N, and
 // the work until it is down, in J.
 function trunkHold(r,fells=1){
  const moment=2.9e6*(2*r)**3/fells
  return {force:moment/.75,work:.7*moment}
 }
 // Meet something that does not move. Bodywork folds while it slows the
 // vehicle, over a few hundredths of a second. A trunk within the strength
 // of the vehicle goes over and takes its share of the speed.
 function meet(q,b,spec,near,hit,speed,into,own,dt){
  // What stands fast throws the vehicle back a little: a bumper springs at a
  // crawl, and folded metal gives back a tenth of what it took.
  const back=()=>speed<.7?0:Math.max(.3*Math.min(speed,2.5),.11*(b.crash&&(q.time??0)-b.crash.at<.25?b.crash.speed:0))
  const stop=()=>({j:contacts.impulse(speed,own/spec.mass,0,0)*(1+back()/speed),free:0})
  if(typeof crumple==='undefined')return stop()
  const {nx,ny,column:o}=hit,push=inBody(b,nx,ny),face=crumple.faceOf(...push),mass=spec.mass/own
  const depth=crumple.crushOf(b,face),point=touch(q,b,hit,face),tree=o&&!o.type&&!o.rock&&!o.post&&typeof fieldcraft!=='undefined'&&fieldcraft.ramTree
  const dead=b.wreck?.dead,side=face<2?point[1]:-point[0]
  // A tree and a post are the same thing here: so much force to start it over,
  // so much work until it is down, and what happens when it goes.
  const give=tree?{...trunkHold(o.r,spec.fells),fall:(u,v,n)=>tree(o,u,v,true,n)}:o?.give
  if(speed>.8)clang(q,b,speed,hit.x,hit.y,hit.z,tree)
  if(give){
   const k=crumple.stiff(spec,true,face),{force,work}=give,need=force/mass
   const bite=Math.max(0,(need/k-crumple.firm)/k),fold=Math.max(0,bite-depth)
   const spent=2*(work/mass+k*(crumple.firm*fold+k*(bite*bite-Math.min(bite,depth)**2)/2))
   let down=bite<=.8&&speed*speed>spent
   if(!down&&b.gas&&force*.6<spec.grip*spec.mass*weight()){
    // Heavy machines lean on a trunk until the roots let go.
    if(b.lean?.o!==o)b.lean={o,work:0}
    b.lean.work+=.3*spec.power*Math.abs(b.gas)*dt+.5*mass*Math.max(0,speed-.3)**2*.5
    down=b.lean.work>work
   }
   const key=down&&give.fall(-nx,-ny,speed)
   if(key){
    if(tree)(b.felled??=new Map()).set(key,[o.x,o.y])
    hit.over=true
    const i=near.columns.indexOf(o);if(i>=0)near.columns.splice(i,1)
    near.at=-9;b.lean=null
    if(fold>.004)crumple.fold(b,face,point,[...push,0],fold,.5)
    shed(q,b,crumple.torn(b,face,side,speed),push,speed*.6);wrecked(q,b,dead)
    return {j:mass*(speed-Math.sqrt(Math.max(.04,speed*speed-spent))),free:9}
   }
   if(tree&&speed>2)tree(o,-nx,-ny,false,speed)
   if(down){
    // It should have gone over but may not. Fold no more than it would have.
    if(fold>.004){crumple.fold(b,face,point,[...push,0],fold,.5);shed(q,b,crumple.torn(b,face,side,speed*.5),push,speed*.5);wrecked(q,b,dead)}
    return stop()
   }
  }
  if(b.toppled&&speed>crumple.firm){
   // A tumbling body strikes with whichever side comes first, roof included.
   const v=toppledAxes(b).map(a=>a[0]*nx+a[1]*ny),bend=.9*(speed-crumple.firm)/crumple.stiff(spec)
   const at=[v[0],v[1]].map((n,i)=>-limit(n*2,-1,1)*(i?spec.width:spec.length)).concat(.95-limit(v[2]*2,-1,1)*.75)
   const roof=Math.abs(v[2])>Math.max(Math.abs(v[0]),Math.abs(v[1])),side=crumple.faceOf(v[0],v[1])
   if(roof)crumple.dent(b,at,v,Math.min(.6,bend),.8,1.2)
   else crumple.fold(b,side,at,v,bend,.8)
   shed(q,b,roof?[]:crumple.torn(b,side,side<2?at[1]:-at[0],speed),v,speed)
   if(speed>13)crumple.of(b).dead=true
   wrecked(q,b,dead)
  }
  if(b.toppled||speed<=crumple.firm)return stop()
  const slow=Math.min(speed,crumple.resist(spec,depth,!!o||hit.timber,face)*Math.min(dt,into/speed))
  const travel=into,wide=o||hit.timber?.42+.5*(o?.r||.2):1.5
  const free=crumple.fold(b,face,point,[...push,0],travel,wide)
  if(!b.crash||(q.time??0)-b.crash.at>.25)b.crash={at:0,speed,motion:b.before}
  b.crash.at=q.time??0
  shed(q,b,crumple.torn(b,face,side,b.crash.speed),push,b.crash.speed);wrecked(q,b,dead)
  return free<travel-1e-4?{...stop(),free}:{j:slow*mass,free}
 }
 // The nose has folded back to the front wheels, and they are against the wall.
 // What speed is left goes into the metal behind them at once.
 function crush(q,b,speed){
  if(typeof crumple==='undefined'||!b.crash||(q.time??0)-b.crash.at>.1||speed<crumple.firm)return
  const spec=specs[b.kind],along=q.east*Math.sin(b.heading)+q.north*Math.cos(b.heading),face=along<0?1:0,push=[face?1:-1,0],dead=b.wreck?.dead
  if(Math.abs(along)<.7*speed)return
  crumple.fold(b,face,[(face?-1:1)*spec.length,0,.9],[...push,0],(speed-crumple.firm)/crumple.stiff(spec),1.5)
  shed(q,b,crumple.torn(b,face,0,b.crash.speed),push,b.crash.speed);wrecked(q,b,dead)
 }
 // A vehicle in water. It wades, then floats while the cabin stays dry, fills
 // up and goes down. Returns how much of it is under.
 function wade(q,b,m,spec,v,dt){
  const [x,y]=alpine.local(q),w=contacts?.water?.(m,x,y),under=w?limit((w.top-b.z-(spec.keel??.4))/(spec.tall??1.15),0,1):0
  b.sink=under?w.top-b.z:0
  // One found on the bed, in a world opened again, is already full.
  b.flood??=b.sink>2.1?1:0
  // Out of the water it drains, and the motor starts again.
  if(!under){b.flood=Math.max(0,b.flood-dt/12);b.wet=0;b.drowned&&=b.flood>.3;return 0}
  if(!b.wet&&Math.hypot(...v)>2.5&&typeof trailSound==='function')
   trailSound('splash',.5+.2*Math.random(),q===s?1:Math.hypot(...alpine.local(s).map((n,i)=>n-[x,y][i])))
  b.wet=under
  const holes=b.wreck?1+(b.wreck.lost?1.5:0)+b.wreck.crush[0]:1
  if(under>.3)b.flood=Math.min(1,b.flood+dt*holes*under/14)
  // Grapple suspension seals the motor, so a sunk truck can crawl out.
  const drowned=b.flood>.3&&!b.grapple
  if(drowned&&!b.drowned&&q===s)notify('Flooded · Exit to swim out'+(b.kind==='buggy'?', or use Grapple suspension to crawl ashore':''))
  if(drowned&&!b.drowned)report(q,b,'flooded')
  b.drowned=drowned
  contacts.immerse(v,dt,under,swims(spec).lift*(1-b.flood)+.16,.22,undefined,contacts.stream(m,x,y))
  return under
 }
 // Speeds of a fall count as they would without the extra weight: a drop from
 // five metres does what one from five metres does. Stock trucks have come down
 // from six and driven home, so hubs break far above that.
 const felt=n=>n/Math.sqrt(heft),hub=13.5
 // A drop the springs cannot take. First the belly, then the wheels.
 function landing(q,b,speed,airborne){
  const spec=specs[b.kind],limitAt=spec.land*(airborne?1:1.7),[x,y]=alpine.local(q)
  if(airborne)clang(q,b,speed*.8,x,y,b.z+.2)
  speed=felt(speed)
  if(speed<limitAt||typeof crumple==='undefined')return
  const order=[0,1,2,3].sort((i,j)=>b.loads[j]-b.loads[i]),strong=hub+Math.max(0,limitAt-7),n=limit(Math.ceil((speed-strong)/1.5),0,4),dead=b.wreck?.dead
  const names=order.slice(0,n).map(i=>'wheel'+i).filter(k=>crumple.lose(b,k))
  crumple.dent(b,[1.6*Math.sign(-b.pitch),0,0],[0,0,1],Math.min(.3,(speed-limitAt)*.03),1.6,1.2)
  if(crumple.wheels(b)<3||speed>strong)crumple.of(b).dead=true
  // The blow also takes speed: hubs and belly dig in.
  const keep=Math.max(.35,1-.09*(speed-limitAt)-.12*names.length)
  shed(q,b,names,[0,0],speed)
  q.east*=keep;q.north*=keep;b.vz=Math.min(b.vz,.6)
  wrecked(q,b,dead)
 }
 // Edges and corners of a tumbling body fold where they strike.
 function scrape(q,b,hits,normal,axes){
  if(typeof crumple==='undefined')return
  const spec=specs[b.kind],dead=b.wreck?.dead,{centre}=chassis(b)
  for(const {i,into=0} of hits){
   if(into<2.4)continue
   const p=spec.points[i],push=axes.map(a=>contacts.dot(a,normal)),[x,y]=alpine.local(q)
   crumple.dent(b,[p[0],p[1],p[2]+centre],push,Math.min(.28,(into-2)/34),.75,1.2)
   clang(q,b,into*1.2,x,y,b.z+.3)
   const names=[],hard=felt(into)
   if(i<4&&hard>hub)names.push('wheel'+i)
   if(i>=4&&hard>9)names.push(p[1]<0?'left':'right')
   if(i>=4&&hard>9&&p[0]>1)names.push('hood')
   b.before=[q.east,q.north,b.vz]
   shed(q,b,names.filter(n=>crumple.lose(b,n)),push,into*1.5)
   if(b.wreck&&(crumple.wheels(b)<3||hard>12.5))b.wreck.dead=true
  }
  wrecked(q,b,dead)
 }
 // Sweep the whole body through everything solid. Limit only travel into a
 // contact, so a vehicle saved inside something can always drive out of it.
 // Loose timber takes its share of the momentum. A build stays solid.
 function collide(q,b,dx,dy,dt){
  if(!contacts||!specs[b.kind])return [dx,dy,0]
  const spec=specs[b.kind],timber=typeof fieldcraft==='undefined'?null:fieldcraft
  let turn=b.toppled?0:b.yawRate*dt
  const travel=Math.hypot(dx,dy)+Math.abs(turn)*spec.length
  if(travel<1e-6)return [dx,dy,turn]
  const [x,y]=alpine.local(q)
  if(!b.toppled&&dt>0){
   const go=Math.hypot(dx,dy)||1,lost=globalThis.collapse?.plow?.(q,x+dx,y+dy,Math.sin(b.heading),Math.cos(b.heading),spec.length,spec.width,dx/go,dy/go,go/dt,spec.mass)
   if(lost){q.east*=1-lost;q.north*=1-lost;dx*=1-lost;dy*=1-lost}
  }
  const near=neighbourhood(q,b,travel/dt),rivals=others(q)
  const hull=hullOf(q,b),low=b.toppled?hull:hullOf(q,b,.12),hits=[],quick=travel/dt>3
  const bar=barOf(q,b,hull)
  for(const t of near.list){
   if(!t.fixed&&timber.ridden?.(t)===q)continue
   const p=t.pose
   if(bar){
    const c=contacts.member(bar,p,timber.timberBounds,travel+.05)
    if(c&&c.gap<=travel)hits.push(t.fixed?c:{...c,timber:t})
   }
   // At a crawl the wheels climb a low log, a kerb or the end of a ramp.
   // With some speed behind it the bumper kicks a loose log out of the way.
   let c=contacts.member(low,p,timber.timberBounds,travel+.05)
   if(!c||c.gap>travel)continue
   const kick=quick&&!t.fixed&&timber.looseTimber?.(t)
   if(!kick&&low!==hull)c=contacts.member(hull,p,timber.timberBounds,travel+.05)
   if(!c||c.gap>travel)continue
   const line=b.z+limit(b.pitch,-1,1)*hull.local(c.x,c.y)[0]
   if(!b.toppled&&timber.driveOver?.(t,c.x,c.y,c.z,line,kick?.26:.7))continue
   hits.push(t.fixed?c:{...c,timber:t})
  }
  for(const o of b.toppled?near.columns.concat(near.stones):near.columns)for(const h of bar?[hull,bar]:[hull]){
   const c=contacts.touch(h,o,travel+.05)
   if(c&&c.gap<=travel)hits.push({...c,column:o})
  }
  // A wall is felt at many points of one bumper. Take the nearest first, and
  // of those the most central, so that it folds once and evenly.
  const first=hits.length
  probe(q,b,hull,near,dx,dy,turn,hits)
  if(hits.length>first+1){
   const off=h=>Math.abs((h.y-y)*h.nx-(h.x-x)*h.ny)
   hits.push(...hits.splice(first).sort((a,b)=>Math.round((a.gap-b.gap)*50)||off(a)-off(b)))
  }
  for(const o of rivals){
   if(o.rover.sub)continue
   const [u,v]=alpine.local(o)
   if(Math.hypot(u-x,v-y)>7+travel)continue
   const other=hullOf(o),c=other&&contacts.pair(hull,other)
   if(c&&c.gap<=travel)hits.push({...c,rig:o})
  }
  for(const o of strangers(x,y,7+travel)){
   if(o.rides&&o.rides===carts.get(b))continue
   const c=contacts.touch(hull,o,travel+.05)
   if(c&&c.gap<=travel)hits.push({...c,body:o})
  }
  for(let pass=0;pass<3;pass++)for(const hit of hits){
   const {nx,ny,gap}=hit,rx=hit.x-x,ry=hit.y-y,arm=ry*nx-rx*ny
   const into=-(dx*nx+dy*ny+turn*arm)-Math.max(0,gap)
   if(into<=1e-7)continue
   const own=1+arm*arm/spec.k[2]
   let speed=-(q.east*nx+q.north*ny+(b.toppled?0:b.yawRate)*arm),free=0
   if(hit.rig)speed+=hit.rig.east*nx+hit.rig.north*ny
   if(hit.body)speed+=hit.body.velocity[0]*nx+hit.body.velocity[1]*ny
   if(!pass&&speed>.05){
    let j=0
    if(hit.rig){
     const o=hit.rig,k=specs[o.rover.kind],[u,v]=alpine.local(o),a=(hit.y-v)*nx-(hit.x-u)*ny
     j=contacts.impulse(speed,own/spec.mass,(1+a*a/k.k[2])/k.mass,.06)
     // Both bodies fold. Each takes half of the closing speed.
     bruise(q,b,spec,nx,ny,hit,speed*.55);bruise(o,o.rover,k,-nx,-ny,hit,speed*.55)
     shove(o,-nx,-ny,j,hit.x,hit.y,hit.z)
    }else if(hit.body){
     j=contacts.impulse(speed,own/spec.mass,1.5/hit.body.mass,.06)
     bruise(q,b,spec,nx,ny,hit,speed*.55);hit.body.strike?.(-nx,-ny,j,hit.x,hit.y)
    }else{
     const pushed=hit.timber&&timber.strikeTimber?.(hit.timber,-nx,-ny,into,speed,spec.mass/own,hit.x,hit.y)
     if(pushed){free=pushed.moved;j=pushed.impulse}
     else{
      const met=meet(q,b,spec,near,hit,speed,into,own,dt)
      j=met.j;free=met.free
      // Nothing else of what just went over is in the way.
      if(hit.over)for(const h of hits)if(h!==hit&&!h.rig&&!h.timber&&Math.hypot(h.x-hit.x,h.y-hit.y)<.7)h.gap=99
     }
     if(!hit.column&&(!hit.timber||hit.timber.stock))globalThis.collapse?.ram(q,hit.x,hit.y,hit.z,-nx,-ny,speed,spec.mass)
    }
    shove(q,nx,ny,j,hit.x,hit.y,hit.z,hit.rig?.6:.45)
    if(speed>1)globalThis.things?.met(b,['vehicle',b.kind],hit.rig?{kind:'vehicle',type:hit.rig.rover.kind,id:hit.rig.id}:hit.body||hit.timber&&{kind:'timber'}||hit.column&&{kind:hit.column.kind||'tree',id:hit.column.id},
     ()=>({speed,push:j,kg:spec.mass,at:[hit.x,hit.y,hit.z],n:[-nx,-ny,0],by:q===s?'player':'other'}))
    const dv=j/spec.mass
    dx+=nx*dv*dt;dy+=ny*dv*dt
    if(!b.toppled)turn+=arm*dv/spec.k[2]*dt
    hit.gap=Math.max(0,gap)+free
    if(hit.wall&&free>0)for(const h of hits)if(h!==hit&&h.wall&&h.nx*nx+h.ny*ny>.9)h.gap=Math.max(0,h.gap)+free
   }
   const left=-(dx*nx+dy*ny+turn*arm)-Math.max(0,hit.gap)
   if(left<=0)continue
   dx+=nx*left/own;dy+=ny*left/own;turn+=arm*left/own/spec.k[2]
  }
  return [dx,dy,turn]
 }
 // Keep the chase camera out of trunks, boulders, timber and other vehicles.
 // A wall stops it. A slim trunk or post in between may pass through frame.
 let lens
 function sight(x,y,z,off,k){
  const length=Math.hypot(...off),kit=fieldcraft
  if(!contacts||length<.5)return k
  const now=performance.now()/1000,range=length+1.5
  if(!lens||now-lens.at>.25||Math.hypot(x-lens.x,y-lens.y)>1)lens={...lens,x,y,at:now,
   list:kit.hullTimber?.(x,y,range,z)||[],
   solid:scenery(x,y,range,s).filter(o=>o.h>.5)}
  const ray=off.map(n=>n/length),from=[x,y,z],posts=[]
  let d=k*length
  if(kit.timberRay)for(const {pose:p} of lens.list){
   const hit=kit.timberRay(p,from,ray,.2)
   if(!hit||hit.depth>=d)continue
   const post=Math.abs(p[5]-p[2])>.8*Math.hypot(p[3]-p[0],p[4]-p[1],p[5]-p[2])&&p[6]<.4
   if(post)posts.push(p)
   else d=Math.max(0,hit.depth-.05)
  }
  const big=lens.solid.concat(typeof things==='undefined'?[]:things.around(x,y,range,['item','animal','person']).filter(o=>o.rig!==s))
  const inside=d=>{
   const [u,v,w]=from.map((n,i)=>n+ray[i]*d)
   return big.some(o=>contacts.point(o,u,v,w,.27)?.gap<0)||posts.some(p=>Math.hypot(u-(p[0]+p[3])/2,v-(p[1]+p[4])/2)<p[6]+.3)
  }
  while(d>2&&inside(d))d-=.2
  return Math.min(k,d/length)
 }
 // What a driver, or anything that steers for one, can ask of this vehicle.
 function limits(q){
  const spec=specs[q.rover?.kind]
  if(!spec?.grip)return
  const {base}=chassis(q.rover)
  const grip=spec.grip*weight()*(typeof crumple==='undefined'?1:crumple.grip(q.rover)),sport=q.rover.roadster
  return {grip,accel:Math.min(spec.ease,grip),brake:.94*grip,top:spec.cruise,wrecked:!!(q.rover.wreck?.dead||q.rover.drowned),
   turnRadius:v=>Math.max(base/Math.tan(sport?.66/(1+v*.041):.53/(1+v*.047)),v*v/grip)}
 }
 // Timber and animals ask for vehicles in the same form as each other.
 function bodies(u,v,r=Infinity){
  if(!contacts||(s.body||0)!==(globalThis.groundId||0)||s.trip)return []
  const list=[]
  for(const q of others(null)){
   const [x,y]=alpine.local(q)
   if(Math.hypot(x-u,y-v)>=r)continue
   const hull=hullOf(q,q.rover,.12)
   if(!hull)continue
   list.push({rig:q,hull,x:hull.x,y:hull.y,z:q.rover.z,h:3,r:hull.reach,mass:specs[q.rover.kind].mass,moving:q.v>.05,
    velocity:[q.east,q.north],get carrier(){return cart(q)},
    strike:(nx,ny,j,x,y,z)=>shove(q,nx,ny,j,x,y,z,.45)})
  }
  return list.concat(globalThis.routines?.bodies(u,v,r)||[])
 }
 // Each one as something that carries (frames.js): where it is, how it stands,
 // and the height of its roof, bonnet or bed under a place on it. What comes to
 // lie there goes along. One that lies on its side or is gone lets go.
 const carts=new WeakMap();let known=[]
 function cart(q){
  const b=q.rover,spec=b&&!b.sub&&!b.toppled&&specs[b.kind],hull=spec&&hullOf(q,b);if(!hull)return null
  let c=carts.get(b);if(!c)carts.set(b,c={id:-10,kind:'vehicle',def:{name:'Vehicle'},rover:b})
  const unit=v=>{const l=Math.hypot(...v);return v.map(n=>n/l)},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],base=b.z
  const f=unit([hull.sin,hull.cos,b.pitch||0]),side=[hull.cos,-hull.sin,b.roll||0],k=dot(side,f),r=unit(side.map((n,i)=>n-k*f[i])),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
  c.gone=false;c.p=[hull.x,hull.y,base+(hull.bottom(0,0)-base-spec.low)];c.axes=[f,r,u];c.v=[q.east||0,q.north||0,0]
  c.top=(a,l)=>hull.top(a,l)-c.p[2]-(b.pitch||0)*a-(b.roll||0)*l
  c.body={box:{front:hull.length,back:-hull.length,left:-hull.width,right:hull.width,keel:spec.low,top:spec.high},L:hull.length,W:hull.width,yaw:Math.atan2(f[1],f[0]),pitch:Math.asin(f[2]),roll:Math.asin(r[2]),spin:-(b.yawRate||0)}
  return c
 }
 function carriers(){
  for(const c of known)c.gone=true
  return known=others(null).map(cart).filter(Boolean)
 }
 // Places to sit or to put a camera, on the body as it stands now. Metres
 // come from the shape itself, so a dent or a roll moves them too.
 function seats(o){
  const q=o.car||o.rig
  if(!o.car&&(!q?.rover||q!==s&&!others(null).includes(q)))return []
  const hull=o.car?routines.hull(q):hullOf(q)
  if(!hull)return []
  const {sin:u,cos:v}=hull,yaw=Math.atan2(u,v),c=!o.car&&cart(q)
  Object.assign(o,{x:hull.x,y:hull.y,z:o.car?q.z:q.rover.z,r:2.2})
  return [['Roof',-.08,.8],['Hood',.68,.42],['Back',-.82,.9]].map(([name,f,lens])=>{
   const a=f*hull.length
   return {name,lens,yaw,at:c?frames.world(c,[a,0,c.top(a,0)]):[hull.x+a*u,hull.y+a*v,hull.top(a,0)]}
  })
 }
 // Four ways to go over: tripping sideways on a step, a side slope past the
 // balance point, landing on one side and a knock from another body.
 function upset(q,b,slip,airborne,corner,dt){
  if(b.grapple||!contacts||!specs[b.kind].points)return false
  const {base,track,centre}=chassis(b),armHalf=track/2
  if(b.kerb>.05&&b.contacts&&Math.abs(slip)>4){
   const hold=Math.min(1,b.kerb/.3)
   if(lean(q,b,slip*hold,centre-.1))return true
  }
  if(!b.contacts){b.tipping=0;return false}
  const {cf,cr,sr}=frame(b),g=weight()
  // Coming down on the nose, the tail or one edge is a crash, not a landing.
  if(airborne){
   const h=b.h,along=(h[0]+h[1]-h[2]-h[3])/(2*base),across=(h[1]+h[3]-h[0]-h[2])/(2*track)
   const p=Math.atan(b.pitch)-Math.atan(limit(along,-1.2,1.2)),r=Math.atan(b.roll)-Math.atan(limit(across,-1.2,1.2))
   if(Math.abs(p)>.62||Math.abs(r)>.7){topple(q,b);return true}
  }
  // Weigh gravity against the turn, so a fast banked curve stays planted.
  const side=-g*sr*cf-corner*cr,down=g*cr*cf-corner*sr
  const over=Math.abs(sr)>.768&&Math.abs(side)*centre>down*armHalf&&side*sr<0
  b.tipping=over?(b.tipping||0)+dt:0
  if(!(over&&airborne)&&!(b.tipping>.12))return false
  topple(q,b,-Math.sign(side)*.3);return true
 }
 function overturned(q,b,dt,input){
  const [x,y]=alpine.local(q),z=b.z
  tumble(q,b,dt,input)
  if(typeof trail!=='undefined'&&trail.vehicleStep&&q.v>.08){
   const [u,v]=alpine.local(q)
   trail.vehicleStep(b,x,y,z,u-x,v-y,dt)
  }
  q.yaw+=(input.look||0)*dt*2.6
  q.tilt=limit(q.tilt+(input.vertical||0)*dt*1.4,-.45,1.12)
 }
 // Space strokes by actual hitch travel, after collision and rollback.
 // A stopped tractor, an airborne axle or a teleport must leave no trail.
 function hitch(q,b){
  const [x,y]=alpine.local(q)
  const arm=b.front||b.leveler?3.14:-3.14
  return [x+arm*Math.sin(b.heading),y+arm*Math.cos(b.heading)]
 }
 function plow(){
  const b=s.rover
  if(!b?.tractor)return
  b.plow=!b.plow;b.mark=hitch(s,b);b.started=false
  if(b.leveler){
   b.pass=b.plow?forge.strokeId():null;b.strokes=0;b.stopped=''
   return notify(b.plow?'Blade down · Drive forward to level':'Blade up')
  }
  b.grade=null
  notify(b.plow?'Plow down · Drive to till 6 m':'Plow up')
 }
 function cultivate(q,b,m,x,y){
  const [a,c]=alpine.local(q),[u,v]=hitch(q,b)
  const [i,j]=b.mark,travel=Math.hypot(u-i,v-j)
  const moved=Math.hypot(a-x,c-y)
  if(b.contacts<2||!(b.mask&(b.front?3:12))||moved>2||travel>4||Math.abs(m.terrainLevel(u,v)-b.z)>1.55){
   b.mark=[u,v];b.started=false;return
  }
  if(moved<.0001||travel<(b.started?.64:.035))return
  if(b.grade==null){
   if(m.waterDepth(i,j)>.025){b.mark=[u,v];return}
   b.grade=Math.round(m.terrainLevel(Math.round(i),Math.round(j))*100)
  }
  const steps=Math.ceil(travel/.8)
  // Sweep two overlapping standard soil strokes, with one shared grade.
  // Old journal entries keep their original footprint during replay.
  const dx=1.52*Math.cos(b.heading),dy=-1.52*Math.sin(b.heading)
  for(let n=b.started?1:0;n<=steps;n++){
   const px=i+(u-i)*n/steps,py=j+(v-j)*n/steps
   for(const side of [-1,1])forge.till(px+dx*side,py+dy*side,b.grade)
  }
  b.mark=[u,v];b.started=true
 }
 // The leveler works toward one height that the driver sets. Where the ground
 // is far from it, each stroke moves half a metre at most, so the vehicle
 // makes itself a ramp instead of a pit or a wall.
 const bladeHalf=2.6,strokeGap=1.6,rampStep=50
 const levelRange=[-200000,400000]
 const groundHere=q=>Math.round(alpine.hydro().terrainLevel(...alpine.local(q))*100)
 function heightOf(q){
  const b=q.rover
  return b.grade??=limit(groundHere(q),...levelRange)
 }
 function matchGround(quiet){
  const b=s.rover
  if(!b?.leveler)return
  b.grade=null;heightOf(s);b.stopped=''
  if(!quiet)notify('Height set to the ground here')
 }
 function nudgeHeight(cm){
  const b=s.rover
  if(!b?.leveler)return
  b.grade=limit(heightOf(s)+cm,...levelRange);b.stopped=''
 }
 let heldHeight=null
 function levelPad(btn,pressed,dt){
  if(pressed[2])plow()
  if(pressed[1])matchGround()
  for(const i of [12,13])if(pressed[i]){heldHeight={i,time:0,count:0};nudgeHeight(i===12?10:-10)}
  if(!heldHeight)return
  if(!btn[heldHeight.i]){heldHeight=null;return}
  heldHeight.time+=dt
  while(heldHeight.time>.4+.1*heldHeight.count){
   heldHeight.count++
   nudgeHeight((heldHeight.i===12?1:-1)*(heldHeight.count>12?50:10))
  }
 }
 // Go toward the set height from the ground at the blade, never past it.
 function strokeHeight(target,ground,own){
  return target<ground?Math.max(target,Math.min(ground,own)-rampStep):Math.min(target,Math.max(ground,own)+rampStep)
 }
 function level(q,b,m,x,y,gas,along,dt){
  const [a,c]=alpine.local(q),[u,v]=hitch(q,b)
  b.strain=damp(b.strain||0,0,1.5,dt)
  b.idle=(b.idle||0)+dt
  if(b.contacts<2||Math.hypot(a-x,c-y)>2){b.mark=[u,v];b.started=false;return}
  if(gas<=0||along<-.1)return
  const travel=Math.hypot(u-b.mark[0],v-b.mark[1])
  // Against a bank the wheels cannot move until the blade has cut it.
  const stuck=q.v<.3&&b.idle>.4
  if(travel<(b.started?strokeGap:.035)&&!stuck)return
  if(b.strokes>=200){b.pass=forge.strokeId();b.strokes=0}
  const goal=strokeHeight(heightOf(q),Math.round(m.terrainLevel(u,v)*100),Math.round(b.z*100))
  const done=forge.levelStroke(u,v,goal,b.pass+b.strokes.toString(16).padStart(4,'0'))
  b.mark=[u,v];b.started=true;b.idle=0
  if(done.change){b.strokes++;b.strain=Math.min(1.6,b.strain+done.change*.5)}
  if(done.error&&done.error!==b.stopped)notify(done.error)
  b.stopped=done.error
 }
 // Paint the lane ahead of the blade on the ground: orange is too high and
 // will be cut, blue is too low and will be filled, green is level.
 const lane={from:4.5,step:1.5,rows:8,across:1.3}
 const laneColors={cut:'#ff9b4a',fill:'#58b8ff',flat:'#7dffb0'}
 const levelWithin=3
 function laneSurvey(q){
  const m=alpine.hydro(),b=q.rover,[x,y]=alpine.local(q),target=heightOf(q)
  const sn=Math.sin(b.heading),cs=Math.cos(b.heading),rows=[]
  let cut=0,fill=0
  for(let i=0;i<=lane.rows;i++){
   const row=[],f=lane.from+i*lane.step
   for(let j=-2;j<=2;j++){
    const r=j*lane.across,u=x+f*sn+r*cs,v=y+f*cs-r*sn,z=m.terrainLevel(u,v),d=z*100-target
    row.push([u,v,z,d]);cut=Math.max(cut,d);fill=Math.max(fill,-d)
   }
   rows.push(row)
  }
  return {rows,cut:cut>levelWithin?cut/100:0,fill:fill>levelWithin?fill/100:0,target,here:groundHere(q)}
 }
 const laneText=({cut,fill})=>[cut&&'Cut '+cut.toFixed(2)+' m',fill&&'Fill '+fill.toFixed(2)+' m'].filter(Boolean).join(' · ')||'Level'
 function guide(p){
  const b=s.rover
  if(!b?.leveler||b.toppled||!globalThis.instruments||paused)return
  const seen=laneSurvey(s),show=instruments.project(p),alpha=b.plow?'5c':'30'
  ctx.save()
  for(let i=0;i<lane.rows;i++)for(let j=0;j<4;j++){
   const cell=[seen.rows[i][j],seen.rows[i][j+1],seen.rows[i+1][j+1],seen.rows[i+1][j]]
   const d=cell.reduce((sum,c)=>sum+c[3],0)/4
   const ink=Math.abs(d)<=levelWithin?laneColors.flat:d>0?laneColors.cut:laneColors.fill
   instruments.path(cell.map(c=>show([c[0],c[1],c[2]+.04])),ink+'70',.8,ink+alpha)
  }
  // The finished surface, with stakes from the ground at its corners.
  const z=seen.target/100,edge=[seen.rows[0][0],seen.rows[0][4],seen.rows[lane.rows][4],seen.rows[lane.rows][0]]
  const plane=edge.map(c=>show([c[0],c[1],z]))
  ctx.setLineDash([7*dpr,5*dpr])
  instruments.path([...plane,plane[0]],'#ffffffd0',1.6)
  ctx.setLineDash([])
  edge.forEach((c,i)=>instruments.path([show(c),plane[i]],'#ffffffa0',1.4))
  const middle=seen.rows[4][2],at=show([middle[0],middle[1],z+.6])
  ctx.textAlign='center'
  instruments.label(at,b.stopped||laneText(seen),b.stopped?'#ffb0a0':'#ffffff')
  ctx.restore()
 }
 const card=typeof document!=='undefined'&&document.getElementById?.('levelCard')
 if(card){
  const act={raise:()=>nudgeHeight(10),lower:()=>nudgeHeight(-10),match:()=>matchGround(),blade:plow}
  for(const button of card.querySelectorAll('button'))button.onclick=()=>{act[button.dataset.level]();levelCard()}
 }
 function levelCard(){
  if(!card)return
  const b=s.rover,off=!b?.leveler||b.toppled||paused||!!panel
  if(card.hidden!==off)card.hidden=off
  if(off)return
  const seen=laneSurvey(s),rise=seen.target-seen.here
  const write=(name,text)=>{const e=card.querySelector('[data-show="'+name+'"]');if(e.textContent!==text)e.textContent=text}
  write('state',b.plow?'Blade down':'Blade up')
  write('height',(seen.target/100).toFixed(2)+' m')
  write('rise',Math.abs(rise)<=levelWithin?'Level with you':(Math.abs(rise)/100).toFixed(2)+' m '+(rise>0?'above':'below')+' you')
  write('ahead',b.stopped||'Ahead: '+laneText(seen).toLowerCase())
  write('bladeText',b.plow?'Raise blade':'Lower blade')
  // Controller and keyboard players read the buttons in the control guide.
  const touch=typeof mobileDisplay!=='undefined'&&mobileDisplay&&!(typeof pad!=='undefined'&&pad.using)
  card.toggleAttribute('data-touch',touch)
  card.querySelector('div').hidden=!touch
 }
 function levelKey(code,repeat){
  if(!s.rover?.leveler)return false
  if(code==='BracketRight'||code==='BracketLeft')nudgeHeight(code==='BracketRight'?10:-10)
  else if(code==='KeyG'){if(!repeat)matchGround()}
  else return false
  return true
 }
 // A planing hull follows the live hydraulic surface. Project momentum
 // into the hull frame each step so tight turns retain lateral slip.
 function rideWater(q,b,m,dt,input){
  if(!(dt>0))return
  const [x,y]=alpine.local(q),gas=limit(input.forward||0,-1,1),turn=limit(input.side||0,-1,1)
  const wet=m.waterDepth(x,y)>.14,grounded=b.contacts>0
  // The jet steers the hull, so it needs throttle, and no hull carves harder
  // than about one g.
  const curve=grounded?(wet?Math.min((input.handbrake?2.3:1.47)*(gas?1:.6),11/Math.max(4,q.v)):1.4):0
  b.yawRate=damp(b.yawRate,curve*turn*(.45+.55*limit(q.v/5,0,1)),6,dt)
  const before=b.heading
  b.heading+=b.yawRate*dt
  const sn=Math.sin(b.heading),cs=Math.cos(b.heading)
  let v=q.east*sn+q.north*cs,w=q.east*cs-q.north*sn
  if(grounded&&wet){
   v+=dt*(gas*(gas<0?3.2:input.boost?9.4:6.6)-v*(.05+.0095*Math.abs(v)+(input.handbrake?.5:!gas?.22:0)))
   w*=Math.exp(-dt*(input.handbrake?2.1:5))
  }else if(grounded){
   // Dry hull friction dissipates the landing velocity. Throttle now
   // represents walking the craft, never powered driving on land.
   const glide=limit(1-dt*(input.handbrake?10:4.5)/Math.max(.001,Math.hypot(v,w)),0,1)
   v*=glide;w*=glide
   if(gas&&Math.abs(v)<1.8)v=damp(v,1.75*gas,15,dt)
  }
  const z=m.terrainLevel(x,y)
  // The jet pushes against the water, and the water itself may be moving.
  const way=carried(q,b,dt)
  let dx=dt*(v*sn+w*cs+way[0]),dy=dt*(v*cs-w*sn+way[1])
  if(contacts){
   const driven=b.heading
   let yaw
   q.east=dx/dt;q.north=dy/dt;b.heading=before
   ;[dx,dy,yaw]=collide(q,b,dx,dy,dt)
   b.heading=yaw===b.yawRate*dt?driven:before+yaw
  }
  let a=0,c=0,line=z
  for(const [u,r] of [[dx,dy],[dx,0],[0,dy]]){
   if(!u&&!r)continue
   const nx=x+u,nyy=y+r,floor=m.terrainLevel(nx,nyy)
   // A ledge has no wall on the downhill side. Block solid uphill
   // steps and low ceilings, including on the approach to a jump.
   if(floor>b.z+.37+Math.hypot(u,r)*.85||m.ceiling(nx,nyy,Math.max(b.z,floor))<Math.max(b.z,floor)+1.95)continue
   if(q.jump<2.4){
    const step=alpine.deflect(q,u,r)
    if(Math.hypot(step[0]-u,step[1]-r)>.001)continue
   }
   a=u;c=r;line=floor;break
  }
  if(Math.hypot(a-dx,c-dy)>1e-6)way[0]=way[1]=0
  q.east=a/dt-way[0];q.north=c/dt-way[1];q.v=Math.hypot(q.east,q.north)
  chartMove(q,a,c)
  const water=m.waterDepth(x+a,y+c)>.14,plane=water?limit(q.v/12,0,1):0
  const support=line+(water?.054*plane+.022*Math.sin((q.time||0)*4)+.03*plane*Math.sin(b.spin*.6)*Math.sin(b.spin*.23):.22)
  const grade=limit((line-z)/Math.max(.05,q.v*dt),-.55,.55)
  b.vz-=weight()*dt
  if(water){
   // The hull pushes water aside: the deeper it goes, the harder it is lifted.
   const sink=support-b.z,{draft}=swims(specs.ski)
   if(sink>-draft){
    const hit=-b.vz
    if(!grounded&&hit>2){
     if(typeof trailSound==='function')trailSound('splash',.55+.2*Math.random(),1)
     const keep=1-Math.min(.35,.035*hit)
     q.east*=keep;q.north*=keep
    }
    b.vz+=dt*(weight()*limit(1+sink/draft,0,5)-(4+6*limit(sink*3,0,1))*(b.vz-limit(grade*q.v,-4,8)))
   }
  }
  const roof=m.ceiling(x+a,y+c,Math.max(line,b.z))-1.95
  b.z=Math.min(roof,b.z+b.vz*dt)
  if(b.z>=roof)b.vz=Math.min(0,b.vz)
  const contact=b.z<=support+(water?.2:.003)
  b.landed=!grounded&&contact;b.contacts=contact?4:0;b.beached=contact&&!water
  if(contact){
   if(!water){
    b.z=support
    b.vz=grounded?limit(grade*q.v,-4,8):0
    // A remaining impact impulse is absorbed by the hull.
    if(b.landed){q.east*=.89;q.north*=.89}
   }
   q.v=Math.hypot(q.east,q.north)
  }
  q.feet=line;q.jump=contact?0:Math.max(0,b.z-support);q.jv=0
  b.pitch=damp(b.pitch,contact?grade+.08*plane:limit(b.vz/Math.max(9,q.v),-.55,.48),6,dt)
  b.roll=damp(b.roll,-.22*b.yawRate*plane,5,dt)
  b.spin=(b.spin+q.v*dt)%(2*Math.PI)
  q.yaw+=(input.look||0)*dt*2.6
  if(!input.look)q.yaw+=steerAngle(b.heading-q.yaw)*(1-Math.exp(-dt*6))
  q.tilt=limit(q.tilt+(input.vertical||0)*dt*1.4,-.45,1.12)
 }
 function drive(q,dt,input){
  const b=q.rover,m=alpine.hydro(),startZ=b.z
  if(b.sub)return submarine.step(q,dt,input)
  if(b.ski)return rideWater(q,b,m,dt,input)
  if(b.toppled)return overturned(q,b,dt,input)
  const gas=limit(input.forward||0,-1,1),steering=limit(input.side||0,-1,1)
  const hand=input.handbrake,boost=input.boost&&gas>0
  const sin=Math.sin(b.heading),cos=Math.cos(b.heading)
  const sport=b.roadster,{base,radius}=chassis(b)
  if(sport)jets(q,b,dt,input,sin,cos)
  const way=carried(q,b,dt)
  if(b.toppled)return overturned(q,b,dt,input)
  let along=q.east*sin+q.north*cos,lateral=q.east*cos-q.north*sin
  const rig=b.grapple?null:frame(b)
  const resting=rig&&!gas&&q.v<.12&&b.contacts>=3&&Math.abs(b.vz)<1&&
   (hand||Math.hypot(b.pitch,b.roll)<.65)
  if(rig){
   const forward=along*rig.cf+b.vz*rig.sf
   lateral=lateral*rig.cr+(b.vz*rig.cf-along*rig.sf)*rig.sr
   along=forward
  }
  const speed=Math.abs(along),load=rig?Math.min(1,b.load):b.contacts*.25
  const spec=specs[b.kind],g=weight(),hurt=b.wreck,rolling=hurt?crumple.grip(b):1
  // Everything a tyre does has to fit inside its grip: pulling, braking and
  // cornering share one budget, and it shrinks with the weight on the wheels.
  // Grapple suspension claws at the ground, so it still climbs mountainsides.
  const hold=spec.grip*g*rolling*(b.grapple?1.8:1)
  b.gas=gas;b.before=[q.east,q.north,b.vz]
  b.steer=damp(b.steer,steering*(sport?.66/(1+speed*.041):.53/(1+speed*.047)),sport?17:9,dt)
  const brake=gas*along<0
  b.braking=brake||hand
  // The motors pull with their full force only at low speed. Power sets the
  // rest. On a slope the throttle first carries the weight up the hill.
  const uphill=g*(rig?rig.sf:b.pitch)*Math.sign(gas)
  const reach=gas<0?8:boost?spec.top:spec.cruise
  let pull=gas?Math.min(boost?hold:spec.ease+Math.max(0,uphill),spec.power*(boost?1:.62)/(spec.mass*Math.max(3,speed)),hold):0
  pull*=limit((reach-speed)/3,0,1)*Math.abs(gas)
  if(hurt?.dead||b.drowned)pull=0
  const acceleration=(brake?gas*hold*.94:Math.sign(gas)*pull)-(rig?0:g*b.pitch)
  // Rolling resistance and motor braking, the tools in the soil, bare hubs,
  // then the air, which counts from motorway speed.
  const stop=(hand?hold*.72:gas?.15:hurt?.dead?2.6:1.35)+(1-rolling)*g*.55
  const drag=(b.tractor?b.plow?1.18+(b.strain||0):.05:0)*along+stop*limit(along*2,-1,1)
  const force=limit(acceleration-drag,-hold,hold)*load
  const dv=limit(along+force*dt-(sport?.0003:.0005)*speed*along*dt,-94,94)-along
  along+=dv
  // The handbrake unloads the rear axle. Preserve lateral velocity in
  // world space while the front tyres turn in, then progressively grip.
  const skid=hand?smooth(5,15,speed):0
  // No car can turn faster than its tyres can push it round.
  const maxTurn=Math.min(sport?2.12:1.54,1.04*hold/Math.max(1,speed))
  const turn=limit(Math.tan(b.steer)*along/base,-maxTurn,maxTurn)*(1+.51*skid)+(hurt?crumple.pull(b)*.11*limit(along/14,-1,1):0)
  b.yawRate=damp(b.yawRate,turn*load,load?(sport?15:7):.08,dt)
  const heading=b.heading
  b.heading+=b.yawRate*dt
  const grip=(sport?1.65:1)*(1-.91*skid)*(rig?b.load:load)
  if(rig){
   // Tyre impulses act in the sloped chassis plane. Keep the third
   // velocity component across takeoff, bank transitions and landing.
   // Past the limit the tyres slide, and a sliding tyre holds less.
   const most=hold*rig.nz*b.load*dt*Math.sqrt(Math.max(.1,1-(force/Math.max(.01,hold*load))**2*.8))*(Math.abs(lateral)>3.5?.78:1.06)
   const side=limit(damp(lateral,0,8.5*grip,dt)-lateral,-most,most)
   const forward=dv*rig.cf-side*rig.sf*rig.sr,right=side*rig.cr
   q.east+=forward*sin+right*cos;q.north+=forward*cos-right*sin
   b.vz+=dv*rig.sf+side*rig.cf*rig.sr-(g+(b.contacts?0:extra(b)))*dt
   lateral+=side
  }else{
   lateral+=limit(damp(lateral,0,8.5*grip,dt)-lateral,-hold*load*dt,hold*load*dt)-g*b.roll*dt*load
   if(load&&!gas&&(hand&&Math.abs(along)<.7&&Math.abs(lateral)<.65||q.v<.12&&Math.abs(b.pitch)<.55&&Math.abs(b.roll)<.55))along=lateral=0
   q.east=along*sin+lateral*cos;q.north=along*cos-lateral*sin
  }
  b.slide=Math.abs(lateral)
  b.spin=(b.spin+along*dt/radius)%(Math.PI*2)
  const swept=[q.east,q.north,b.vz],under=resting?0:wade(q,b,m,spec,swept,dt)
  if(under){
   [q.east,q.north,b.vz]=swept
   b.yawRate*=Math.exp(-1.5*under*dt)
   if(rig&&!b.contacts){
    // Afloat it levels out, and the heavy end leads the way down.
    b.pitch=damp(b.pitch,-.05-.3*b.flood,1.6,dt);b.roll=damp(b.roll,0,1.6,dt)
    b.pitchRate*=Math.exp(-4*dt);b.rollRate*=Math.exp(-4*dt)
   }
  }
  let dx=((resting?0:q.east)+way[0])*dt,dy=((resting?0:q.north)+way[1])*dt
  const want=[dx,dy]
  const [x,y]=alpine.local(q)
  if(contacts){
   const driven=b.heading
   let yaw
   // Timber resting on the roof wakes as the vehicle leaves with it.
   if(q.v>.05&&!(b.jolt>0)){b.jolt=12;fieldcraft.unseat?.(hullOf(q),q,cart(q))}
   b.jolt--
   b.heading=heading
   ;[dx,dy,yaw]=collide(q,b,dx,dy,dt)
   // A hard knock can take the wheels off the ground at once.
   if(b.toppled){b.heading=heading;return overturned(q,b,dt,input)}
   b.heading=yaw===b.yawRate*dt?driven:heading+yaw
  }
  if(q.jump<2.4)[dx,dy]=alpine.deflect(q,dx,dy)
  const ahead=contacts?contacts.bed(m,x+dx,y+dy,m.terrainLevel(x+dx,y+dy)):m.terrainLevel(x+dx,y+dy)
  // The belly slides over a block that the wheels have already passed.
  const belly=Math.max(ahead,b.z,contacts?contacts.bed(m,x+dx,y+dy,m.footing(x+dx,y+dy,b.z+1.05)):m.footing(x+dx,y+dy,b.z+1.05))
  if(ahead>b.z+1.02+(rig?Math.max(0,b.vz)*dt:0)||m.ceiling(x+dx,y+dy,belly)<belly+1.88-Math.min(.6,belly-b.z)){dx=dy=0}
  // What it met has stopped the drift as well. The rest is its own speed.
  if(Math.hypot(dx-want[0],dy-want[1])>.3*dt*Math.hypot(...way))way[0]=way[1]=0
  q.east=dx/dt-way[0];q.north=dy/dt-way[1];q.v=Math.hypot(q.east,q.north)
  chartMove(q,dx,dy)
  if(rig){
   b.z+=b.vz*dt
   if(!survey(q,b,m,rig,dt)){
    chartMove(q,-dx,-dy)
    b.heading-=b.yawRate*dt
    crush(q,b,Math.hypot(q.east,q.north))
    q.east=q.north=b.yawRate=0
    survey(q,b,m,rig,dt)
   }
   const airborne=!b.contacts,slip=lateral
   b.thud=0;b.aloft=airborne?.35:Math.max(0,(b.aloft||0)-dt)
   springs(q,b,rig,force,along*b.yawRate,dt)
   if(b.thud>5*heft**.6)landing(q,b,b.thud,b.aloft>0)
   if(upset(q,b,slip,airborne,along*b.yawRate,dt))return overturned(q,b,dt,input)
   if(resting)q.east=q.north=0
   q.v=resting?0:Math.hypot(q.east,q.north,b.vz)
  }else{
   const {avg,grade,bank}=contact(q,b,m)
   suspension(b,avg,grade,bank,force,along*b.yawRate,dt)
   q.feet=avg;q.jump=Math.max(0,b.z-avg);q.jv=0
  }
  if(b.tractor){
   b.armLift=damp(b.armLift,b.plow?0:1,9,dt)
   if(b.plow&&b.leveler)level(q,b,m,x,y,gas,along,dt)
   else if(b.plow)cultivate(q,b,m,x,y)
  }
  if(typeof trail!=='undefined'&&trail.vehicleStep){
   b.met=null
   const retained=trail.vehicleStep(b,x,y,startZ,q.east*dt,q.north*dt,dt)
   if(b.met)bruise(q,b,spec,-b.met.nx,-b.met.ny,b.met,b.met.speed)
   b.met=null
   if(retained<1){
    q.east*=retained;q.north*=retained
    q.v=Math.hypot(q.east,q.north,rig?b.vz:0)
   }
  }
  // Frame the direction of travel during a drift. Free-look never steers.
  if(!sport)q.yaw+=(input.look||0)*dt*2.6
  if((sport||!input.look&&!(b.gaze>0))&&(q.v>.35||!q.third)){
   const desired=b.heading+limit(Math.atan2(lateral,Math.max(5,speed))*.48,-.5,.5)
   q.yaw+=steerAngle(desired-q.yaw)*(1-Math.exp(-dt*(q.third?sport?8:5:18)))
  }
  if(!sport)q.tilt=limit(q.tilt+(input.vertical||0)*dt*1.4,-.45,1.12)
 }
 function pose(pilot,q){
  const b=q.rover
  if(b.sub)return submarine.pose(pilot,b)
  pilot[0]=2
  pilot.set([b.heading,b.pitch,b.roll,b.steer,b.spin,...b.wheels,q.v,+!!b.braking],5)
  pilot[17]=+!b.grapple
  if(!b.grapple&&!b.ski)pilot.set(b.arms,18)
  const car=specs[b.kind].car
  pilot[22]=car?6+specs[b.kind].style:b.ski?4:b.leveler?5:b.front?3:b.tractor?2:+!!b.roadster
  if(car)pilot.set([b.paint,b.trim],23)
  if(b.kind==='buggy'){
   const now=performance.now()/1000
   b.lid=damp(b.lid??+!!b.bedOpen,+!!b.bedOpen,7,Math.min(.15,now-(b.lidAt??now)));b.lidAt=now
   pilot[23]=b.lid
  }
  if(b.tractor)pilot[23]=b.armLift
  if(b.roadster)pilot.set([b.jetX,b.jetY],23)
  pilot[25]=b.roadster||b.toppled?b.rollAngle:0
  pilot[26]=b.roadster?b.pitchAngle:0
 }
 // Street cars that somebody has driven, for metro.js to draw with the others.
 // Their dents turn with them: 1 pushes to the right, 2 on, 3 to the left, 4 back.
 function cars(){
  if((s.body||0)!==(globalThis.groundId||0)||s.trip)return []
  const list=[]
  for(const q of s.rover?[...fleet(),s]:fleet()){
   const b=q.rover,spec=specs[b.kind]
   if(!spec?.car)continue
   const {axes:[f,r,u],position}=frameOf(q,b),{centre}=chassis(b),crush=b.wreck?.crush||[0,0,0,0]
   // A toppled one has turned about its centre of mass.
   if(b.toppled){const c=centre/Math.hypot(1,b.pitch);position[0]-=Math.sin(b.heading)*b.pitch*c;position[1]-=Math.cos(b.heading)*b.pitch*c;position[2]+=c}
   const up=spec.high/2-(b.toppled?centre:0),[x,y,z]=position.map((n,i)=>n+u[i]*up),worst=Math.max(...crush)
   const h=Math.hypot(f[0],f[1]),pitch=Math.atan2(f[2],h),yaw=h>1e-4?Math.atan2(f[0],f[1]):b.heading
   const roll=Math.atan2(r[2],u[2])
   list.push({own:true,x,y,z:z-spec.high/2,yaw,pitch,roll,high:spec.high,half:spec.length,wide:spec.width,style:spec.style,colour:b.paint,trim:b.trim,
    bent:worst>.12?[4,2,1,3][crush.indexOf(worst)]:0,runs:q===s&&!b.wreck?.dead,brakes:!!b.braking&&q===s,v:q.v})
  }
  return list
 }
 return {standing,loose,aimed,pierce,limits,trunkHold,specs,bodies,carriers,seats,sight,posts,hull:hullOf,toggle,drive,nearby,board,cars,coast,displayFleet,snapshot,validate,restore,label,pose,setGrapple,plow,guide,levelCard,levelPad,levelKey,matchGround,nudgeHeight}
})()
