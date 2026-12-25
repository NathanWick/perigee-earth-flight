// House IDs are row-major, south to north. The same layout is seeded in
// sanctuary.h. Negative entries have no permanent resident. Manual placement stays available.
const park=(()=>{
 const types=[
   22, 69, 97, 73, 98, -1, -1,
  128, 59, 66, 18, 72,111, -1,
  126, 60, 71, 74, 94, -1,107,
  129, 57, -1, 17, 70,112, -1,
  127, -1, 63,124, 67, -1, -1,
   10, 76, 61, -1, 96,108, -1,
  132, -1, 68,125, -1,122,  3,
   -1,123, -1, 42, 65, -1,  0
 ]
 // Preserve the original 56 house addresses. Match a resident species
 // first. The remaining species have a dedicated biome in a guest house.
 const guestHomes=[
  [5,'Reef aquarium',12,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,46,48,49,50,51,52,53,54,55,56,58,140,141,142,143],
  [6,'River aquarium',24,43,44,45,47],
  [13,'Desert terrarium',62],
  [19,'Woodland terrarium',64],
  [23,'Rainforest frogs',75,78],
  [27,'Axolotl pool',77],
  [29,'Butterfly garden',11,23,79,80,81,82,83,84,85,86],
  [33,'Forest insectarium',87,88,89,90,91,92,93,95,99],
  [34,'Canopy aviary',21,130],
  [38,'Rocky coast',131,133,134],
  [41,'Alpine meadow',8,20,26,114,118,139],
  [43,'Savanna',2,13,14,15],
  [46,'Woodland glade',1,4,5,6,9,25,113,115,137],
  [49,'Wild cat ridge',16,109,110],
  [51,'Paws & pasture',7,100,101,102,103,104,105,106,116,117,119,120,121,138],
  [54,'Dune burrows',19,135,136]
 ]
 const homes=new Map(),habitats=[]
 for(const [i,label,...members] of guestHomes){
  habitats[i]=label
  for(const type of members)homes.set(type,i)
 }
 const terrarium=t=>t>=59&&t<=72||t>=94&&t<=98
 types.forEach((t,i)=>{
  if(t<0)return
  homes.set(t,i)
  const label=terrarium(t)?'terrarium':t===73||t===18?'marsh':t===57?'lagoon':
   t===42?'pond':t===74||t===76?'garden':t===17||t===124||t===125?'wetlands':
   t===10||t===22||t>=126&&t<=129?'aviary':'habitat'
  habitats[i]=species[t]+' '+label
 })
 const homeFor=type=>homes.get(type)
 // One shared display palette for the directory and the rendered gardens.
 // Deck members and persistent timber addresses are never regenerated.
 const surfaces=types.map(()=>0)
 for(const [k,ids] of [
  [1,[2,9,11,13,32,43,54]], // sun-warmed sand
  [2,[3,10,17,21,23,24,31,36,45,53]], // marsh
  [3,[1,4,8,15,16,18,19,25,30,37,39,40,44]], // forest floor
  [4,[6,27,52]], // freshwater
  [5,[5,22,38]], // marine
  [6,[20,28,41,50]], // alpine / polar
  [7,[29,33]] // pollinators
 ])for(const i of ids)surfaces[i]=k
 let stalls,mesh
 function attach(m){
  mesh=m
  if(m.zooStalls)stalls=new Uint16Array(m.memory.buffer,m.zooStalls(),types.length)
  if(m.zooGardens)new Uint8Array(m.memory.buffer,m.zooGardens(),types.length).set(surfaces)
 }
 const number=i=>String(i+1).padStart(2,'0')
 const center=i=>[220.5+20*(i%7),-69.5+20*Math.floor(i/7)]
 const destroyed=i=>!!mesh?.habitatDestroyed?.(i)
 const vacant=i=>Number.isInteger(i)&&types[i]===-1&&!destroyed(i)
 const birds=t=>lifeProfiles[t].fly==='free'&&lifeProfiles[t].build!=='insect'
 function near(x,y){
  if(x<210.5||x>=350.5||y< -79.5||y>=80.5)return -1
  return Math.floor((x-210.5)/20)+7*Math.floor((y+79.5)/20)
 }
 // One display animal per unclaimed exhibit. Owned animals replace
 // the display and each has a separate gate in the matching garden.
 const residents=types.map((type,house)=>type<0?null:{
  id:0,type,house,scale:type===97||type===98?.95:Math.max(.55,Math.min(1.6,wildlife[type-27]?.[2]??1)),
  name:species[type],color:0,resident:true
 })
 const exhibit=i=>!destroyed(i)&&!companions.vacated(i)&&!companions.reserved(i)&&!herd.reserved(i)?residents[i]:null
 const address=r=>r.house??r.journey?.house
 const capacity=i=>companions.span(i)+herd.span(i)
 const slot=r=>(r.penSlot||0)+(r.group?companions.span(address(r)):0)
 const code=r=>number(address(r))+(capacity(address(r))>1?'–'+number(slot(r)):'')
 const title=r=>r.group?species[r.type]+' #'+(r.index+1):r.name
 function pen(r){
  const i=address(r),[x,y]=center(i),id=slot(r)
  const n=Math.max(1,capacity(i),id+1,r.penCount||0)
  const cols=Math.ceil(Math.sqrt(n)),rows=Math.ceil(n/cols)
  const w=9.2/cols,d=9.2/rows
  return {x:x-4.6+(id%cols+.5)*w,y:y-4.6+(Math.floor(id/cols)+.5)*d,w,d}
 }
 function displaySize(r){
  const room=pen(r),{w,d}=room
  const size=Math.min(r.group?.86:1.6,r.scale,.22*Math.min(w,d))
  if(!r.journey)return size
  return mix(size,r.scale,smooth(0,5,Math.hypot(r.x-room.x,r.y-room.y)-d*.46))
 }
 function pose(r,time){
  const {x,y,w,d}=pen(r),t=r.type
  const tiny=t===97||t===98||t===94||t===96,wing=birds(t)
  const seed=(r.house*19+slot(r)*11)%17
  const slow=time*(wing?.51:tiny?.27:.24)+seed
  const phi=slow+.92*Math.sin(slow),v=1+.92*Math.cos(slow)
  // Keep the walking loop inside the rails and clear of the sleeping nook.
  const radius=w*(tiny?.19:.205),depth=d*(tiny?.066:.112)
  r.x=x+radius*Math.sin(phi)
  r.y=y-d*(tiny?.24:.112)+depth*Math.cos(phi)
  r.a=Math.atan2(-depth*Math.sin(phi),radius*Math.cos(phi))
  r.phase=phi*(wing?3:6)%(200*Math.PI);r.motion=Math.min(1,v*.63)
  r.graze=Math.max(0,.7-v);r.glance=Math.cos(slow*2.23)*.21
  return r
 }
 // Walk home in the same metre grid as the visitor. The public entrances
 // are the seven split stairs on the south edge of the upper bridge grid.
 function depart(r,house,floor){
  const [u,v]=center(house),points=[]
  const lane=.72*(2*(r.seed??((r.id*16807)%997)/997)-1)
  const col=Math.max(0,Math.min(6,Math.round((r.x-220.5)/20)))
  const row=Math.max(0,Math.min(7,Math.round((r.y+69.5)/20)))
  const [a,b]=center(col+7*row)
  const stairs=Math.abs(r.x-a)<1.5&&r.y>=-91.5&&r.y< -77.5
  const upper=floor>=14.3&&Math.abs(r.x-a)<=10&&Math.abs(r.y-b)<=10
  const lower=Math.abs(floor-10)<.7&&Math.abs(r.x-a)<=10&&Math.abs(r.y-b)<=10
  const door=a+lane
  if(upper){
   if(floor>17)points.push([a,b-4]) // leave the pitched canopy on the open side
   // Line up with the nearer bridge before turning onto the cross path.
   points.push([a,b])
  }else{
   if(lower){
    // The lower gallery ends beneath the stairs. Walk out of the south
    // opening, drop to the grass, then go around to the first step.
    const side=a+(lane<0?-3.4:3.4)
    points.push([a,b],[door,-69.5],[door,-79],[side,-80],[side,-93.5],[door,-93.5])
   }else if(!stairs||floor<5&&r.y> -90){
    // Approach outside the pillars, then turn north onto a tread.
    if(r.y> -93.5&&(r.x<210||r.x>351))points.push([r.x<210?207:354,-94.5+lane])
    points.push([door,-93.5+lane])
   }
   points.push([door,-69.5+lane])
  }
  const cross=upper?b:-69.5
  if(a!==u)points.push([u+lane,cross+lane])
  if(cross!==v)points.push([u+lane,v+lane])
  r.journey={house,points,speed:0}
  r.floor=floor;r.visualZ??=floor
  r.a??=0;r.phase??=0;r.motion??=0
  r.mode='home';r.graze=r.glance=0
  delete r.house;delete r.fright;delete r.gateExit;delete r.leaveGate
 }
 function checkpoint(r){
  const j=r.journey
  return [j.house,r.x,r.y,r.floor,r.a,r.phase,j.points,j.drop??null,...(j.atGate?[true,j.atDoor||false]:[])]
 }
 function resume(r,row){
  if(!Array.isArray(row))return false
  const [house,x,y,z,a,phase,points,drop,atGate,atDoor]=row
  if(!(homeFor(r.type)===house||!r.group&&vacant(house))||
     ![x,y,z,a,phase].every(Number.isFinite)||Math.abs(x)>5e7||Math.abs(y)>2e7||
     !Array.isArray(points)||points.length>10||!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<400)))return false
  Object.assign(r,{x,y,a,phase,floor:z,visualZ:z,mode:'home',journey:{house,points,speed:0,atGate:atGate===true,atDoor:atDoor===true}})
  if(Number.isFinite(drop)&&drop<=z&&drop>z-12)Object.assign(r.journey,{drop,fall:0})
  return true
 }
 // Only search when blocked. All walkers share a number of steps per frame, so a
 // herd meeting one trunk cannot cause 500 searches at once.
 let detours=0,eyeX=0,eyeY=0
 // Far from the player nobody sees them, so they go straight on and cost little.
 // One that is inside something when the player comes near walks out of it.
 const unseen=r=>watching!==r&&Math.max(Math.abs(r.x-eyeX),Math.abs(r.y-eyeY))>130
 function beginWalk(){detours=30;fitOut();[eyeX,eyeY]=alpine.local(s)}
 // How many pens each garden holds. The engine draws them and makes them solid.
 function fitOut(){
  if(stalls)for(let i=0;i<types.length;i++)stalls[i]=companions.reserved(i)||herd.reserved(i)?capacity(i):0
 }
 // Search from the exact blocked position, the most promising spot first.
 // Testing cell centres alone misses narrow posts and can repeatedly choose the
 // same blocked edge. A long search goes on in the next frame, so a crowd at a
 // fence never costs one frame everything. Returns the path once it is done.
 function detour(r,goal,probe,blocked,cell){
  const j=r.journey,[x,y]=goal
  let q=j.search
  if(!q||q.x!==x||q.y!==y||q.cell!==cell||q.fromX!==r.x||q.fromY!==r.y){
   const range=Math.hypot(x-r.x,y-r.y),origin={x:r.x,y:r.y,z:r.floor,i:0,k:0,far:0,cost:range,from:null}
   q=j.search={x,y,cell,fromX:r.x,fromY:r.y,blocked,open:[origin],seen:new Set([0]),best:origin,range,limit:Math.max(cell*.75,range-2.1),spent:0}
  }
  while(q.open.length&&q.spent<320&&q.range>q.limit){
   if(detours<=0)return null
   detours--;q.spent++
   let n=0
   for(let i=1;i<q.open.length;i++)if(q.open[i].cost<q.open[n].cost)n=i
   const p=q.open[n];q.open[n]=q.open.at(-1);q.open.pop()
   for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const i=p.i+u,k=p.k+v,key=i*4096+k
    if(q.seen.has(key)||!p.from&&q.blocked&&Math.hypot(q.blocked[0]-p.x-u*cell,q.blocked[1]-p.y-v*cell)<cell*.62)continue
    let z=p.z
    for(let t=.12,a=p.x,b=p.y;t<cell+.01;t+=.12){
     const c=p.x+u*t,d=p.y+v*t
     z=probe(c,d,z,a,b)
     if(z==null)break
     a=c;b=d
    }
    if(z==null)continue
    const a=p.x+cell*u,b=p.y+cell*v,d=Math.hypot(x-a,y-b),far=p.far+cell
    const next={i,k,x:a,y:b,z,far,cost:d+.6*far,from:p}
    q.open.push(next);q.seen.add(key)
    if(d<q.range){q.range=d;q.best=next}
   }
  }
  delete j.search
  const path=[]
  for(let p=q.best;p.from;p=p.from)path.push([p.x,p.y])
  return path
 }
 function walk(r,mesh,time,delta){
  const j=r.journey,far=unseen(r)
  let moved=0
  const pace=(2.35+1.1*Math.min(1,r.scale))*(.9+.2*(r.seed??r.temper??.5))
  const radius=Math.max(.1,Math.min(.35,.29*displaySize(r)))
  // A low animal must not climb onto a handrail while turning.
  const height=Math.max(1,Math.min(1.65,r.scale*1.15))
  const roomy=(x,y,z)=>{
   // Three rings, or a thin rail slips in between.
   for(let i=0;i<12;i++){
    const d=(i&1?-1:1)*radius*(i>7?.3:i>3?.6:1)
    const h=mesh.footing(x+(i&2?0:d),y+(i&2?d:0),z+height+.2)
    if(Math.abs(h-z)>.62)return false
   }
   return true
  }
  const loose=()=>far||j.free>0
  // Somebody may have set a stone down around it. Then it walks out of it.
  const inside=(mesh.rockTread?.(r.x,r.y,r.floor)??r.floor)>r.floor+.54
  // Round stones, planks, rails and all that is solid, like everybody else.
  // A low stone is a step up. `free` is for one that found no way at all.
  const floorAt=(x,y,floor=r.floor,u=r.x,v=r.y)=>{
   let z=mesh.footing(x,y,floor+.81)
   if(!inside&&!loose())z=Math.max(z,mesh.rockTread?.(x,y,z)??z)
   const landing=floor>17&&z>=14.9||Math.abs(floor-10)<.3&&y< -77.5&&y> -79.5&&z>1
   if(z-floor>.82||floor-z>1.25&&!landing||mesh.ceiling(x,y,z+.01)<z+height)return
   const deck=x>210&&x<351&&y> -92&&y<81&&z>=9.9
   // Keep the flanks off railings and walls too, and the feet off the edge.
   if(!loose()&&(deck||mesh.frameAt?.(x,y))&&!roomy(x,y,z)&&roomy(u,v,floor))return
   if(loose()?!deck&&mesh.treeNear?.(x,y,radius):mesh.solidStep?.(u,v,x,y,z,radius))return
   return z
  }
  for(let left=delta;left>.00001;){
   const dt=Math.min(.075,left)
   left-=dt
   if(j.pause>0){j.pause-=dt;continue}
   if(j.drop!=null){
    j.speed=0;j.fall+=dt*9.81
    r.visualZ=r.floor=Math.max(j.drop,r.floor-dt*j.fall)
    if(r.floor<=j.drop)delete j.drop
    continue
   }
   let dest=j.points[0],target
   if(!dest&&!j.atDoor){
    // Pass the front gate, walk to the actual shelter entrance, then
    // settle into the garden loop. Both points scale with the timber pen.
    const gate=pen(r),k=Math.min(1,.23*Math.min(gate.w,gate.d))
    dest=[gate.x,gate.y+(j.atGate?.46*gate.d-1.87*k:-.46*gate.d)]
   }
   if(!dest){
    // Intercept the actual stroll in the animal's reserved patch. Switching
    // to exhibit motion at the entrance would skip the last few metres.
    target=pose({...r,house:j.house},time)
    dest=[target.x,target.y]
   }
   const [x,y]=j.via?.at(-1)||dest
   const dx=x-r.x,dy=y-r.y,d=Math.hypot(dx,dy)
   if(d<(j.via?.length ? .014 : j.points.length ? .22 : .055)){
    if(j.via?.length){j.via.pop();continue}
    if(!target){
     if(j.points.length)j.points.shift()
     else if(!j.atGate)j.atGate=true
     else{j.atDoor=true;j.speed=0;j.pause=.65}
     continue
    }
    if(Math.abs(r.floor-15)>.81)break
    r.house=j.house;delete r.journey
    pose(r,time);r.visualZ=r.floor=15
    return true
   }
   const angle=Math.atan2(dy,dx)-r.a
   const change=Math.atan2(Math.sin(angle),Math.cos(angle))
   r.a+=Math.max(-5.6*dt,Math.min(5.6*dt,change))
   j.speed=Math.min(pace,j.speed+5.7*dt)
   const step=Math.min(d,j.speed*dt*Math.max(0,1-Math.abs(change)*.56))
   if(step<.00001)continue
   const u=r.x+dx*step/d,v=r.y+dy*step/d
   const z=floorAt(u,v)
   if(z==null){
    // A turning point on the way can lie inside somebody's sleeping nook.
    // A pen in the corner can have the garden's tree in it.
    if(Math.hypot(dest[0]-r.x,dest[1]-r.y)<(j.points.length?3:1.5)&&mesh.solidHit?.(...dest,r.floor,radius,0)){
     if(j.points.length)j.points.shift()
     else j.free=2.5
     j.via=null;continue
    }
    if(detours>0&&!(j.wait>0)){
     // Look for a wide way first, then between the pens.
     const way=detour(r,dest,floorAt,j.via?.at(-1),j.close?.24:.72)
     if(!way)break
     j.via=way
     j.close=!j.via.length&&!j.close
     j.wait=j.via.length ? .3 : j.close ? .1 : 1
    }else j.wait=Math.max(0,(j.wait||0)-dt)
    // Walled in on every side, or the way home is built over. It must still
    // arrive, so after a while it squeezes through for a few steps.
    j.held=(j.held||0)+left+dt
    if(j.held>12){j.free=2.5;j.held=0;j.via=null;j.wait=0}
    break
   }
   j.wait=0
   r.x=u;r.y=v;moved+=step
   if(j.held)j.held=Math.max(0,j.held-step*.5)
   if(j.free>0)j.free-=step
   if(r.floor-z>1.25){j.drop=z;j.fall=0;continue}
   r.floor=z
   r.visualZ=z+Math.max(-.38,Math.min(.38,r.visualZ-z))*Math.exp(-dt*14)
  }
  animalMotion.animate(r,delta,moved)
  return false
 }
 function populate(x,y,time,push,range=67){
  if(Math.abs(x-280)>range+83||Math.abs(y)>range+98)return
  fitOut()
  for(let i=0;i<types.length;i++){
   const r=exhibit(i)
   if(!r)continue
   const [u,v]=center(r.house)
   if((x-u)**2+(y-v)**2>range**2)continue
   push(pose(r,time),-3)
  }
 }
 // Use spare local-light slots at night. A negative intensity marks
 // a fixed lamp so the camp renderer does not build a log fire here.
 function lights(x,y,c){
  if(c[174]>=1||c[192]>=4)return
  const i=near(x,y)
  if(i<0||destroyed(i))return
  const [u,v]=center(i)
  const h=c[21]+c[2],distance=Math.hypot(x-u,y-v+1.45)
  const weight=Math.min(1,Math.max(0,(10-distance)/3.2),Math.max(0,(28-h)/6))*(1-c[174])
  if(weight>0){
   const upper=h>=14.5
   c.set([u,v-1.45,upper?17.91:12.8,-1.46*weight],193+4*c[192]++)
  }
 }
 function name(i){
  if(i<0)return ''
  const title=habitats[i]
  return 'Zoo '+number(i)+' · '+title
 }
 function clock(q){
  return typeof joined!=='undefined'&&joined&&typeof roomSky!=='undefined'?roomSky.now()/1000:q.time
 }
 function travel(i=3,chosen){
  if(!arguments.length&&destroyed(i))i=types.findIndex((_,j)=>!destroyed(j))
  if(i<0||destroyed(i))return notify('This habitat was destroyed')
  if(s.homing||s.trip){notify('Finish the current flight first');return}
  const [x,y]=center(i),q=home()
  setGeo(q,HOME_LAT+(y-6.45)/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  q.feet=15
  const pet=chosen||companions.tenant(i)
  const r=pet||herd.members(i).find(r=>r.house!=null)||exhibit(i)
  if(r){
   // Frame the animal once at arrival. The player keeps full look control.
   const target=pose({...r},clock(s)),a=target.x-x,b=target.y-y+6.45
   q.yaw=Math.atan2(a,b)
   q.tilt=Math.atan2(birds(r.type)?.16:[97,98,94,96].includes(r.type)?1.39:1.03,Math.hypot(a,b))
  }else q.tilt=.18
  keepShip(q,s)
  Object.assign(q,{time:s.time,climate:s.climate,cover:s.cover,rain:s.rain,charge:s.charge,visited:true})
  pendingFlight=null;openPanel('');s=q;firstPerson=true;joyX=joyY=0
  forge.settle(q);displays()
  notify(name(i)+' · '+(mobileDisplay?'Double tap Jump to fly':pad.using?pad.legend('Double tap A to fly'):'0 to fly · U → Towns & zoos'))
 }
 let choosing=null,filter='all',watching=null,gate=null,sequence=[]
 function directory(pet){
  choosing=pet||null;filter=pet?'free':'all'
  stopWatching()
  openPanel('zooMap')
 }
 function members(i){
  if(destroyed(i))return []
  const resident=exhibit(i)
  return resident?[resident]:companions.members(i).concat(herd.members(i))
 }
 function localGate(x,y){
  const i=near(x,y),b=$('zooGate')
  gate=null
  const local=globalThis.civic&&!panel&&!paused&&s.walk&&!s.rover&&!s.riding&&!s.body&&!s.trip&&s.jump<12
  const display=local&&civic.nearby(x,y),stall=local&&civic.trading(x,y),entrance=local&&civic.entrance(x,y)
  const action=local&&civic.action?.(s,x,y)
  if(b.dataset)b.dataset.civic=action||display||stall||entrance?'1':'0'
  if(action||display||stall||entrance){
   const text=(action?action.label:stall?'Juniper market · Trade':entrance?'Wildhaven · Find an animal':display.code+' · '+species[display.type]+'  /  Zoo guide')+(pad.using?pad.legend(' · Y'):mobileDisplay?'  ›':' · E')
   b.hidden=false
   if(b.textContent!==text)b.textContent=text
   return
  }
  if(!panel&&i>=0&&!destroyed(i)&&s.walk&&!s.body&&!s.trip&&Math.abs(s.feet+s.jump-15)<3.5){
   let closest=9
   for(const r of members(i)){
    const room=pen(r),d=Math.hypot(x-room.x,y-room.y)
    if(d<closest){closest=d;gate=r}
   }
  }
  const walk=!panel&&s.walk&&!s.body&&!s.trip&&s.time<offerUntil&&companions.returning
  b.hidden=!gate&&!walk
  const text=(gate?'Home '+code(gate)+'  ·  '+title(gate):'Watch the walk home')+(typeof pad!=='undefined'&&pad.using?pad.legend(' · Y'):'  ›')
  if(!b.hidden&&b.textContent!==text)b.textContent=text
 }
 let offerUntil=0
 function offerWalk(){offerUntil=s.time+10}
 function stopWatching(){
  watching=null;sequence=[]
  $('zooWatch').hidden=true
  $('drawer').classList.remove('watchZoo')
 }
 function watch(r){
  if(!r||address(r)==null||destroyed(address(r))||s.trip||s.homing||s.body!==0)return
  choosing=null
  watching=r
  // Cycle through this set even as individual walkers arrive.
  sequence=types.flatMap((_,i)=>members(i)).filter(other=>
   r.resident?other.resident:r.journey?other.journey:!other.resident)
  openPanel('zooMap')
  $('zooDone').focus?.({preventScroll:true})
 }
 function showWatch(){
  const r=watching
  const i=address(r)
  $('drawer').classList.add('watchZoo')
  $('zooWatch').hidden=false
  $('drawerTag').textContent='PINECREST  /  HOME '+code(r)
  $('drawerTitle').textContent=title(r)
  $('zooWhere').textContent=habitats[i]
  $('zooRelease').hidden=!!r.journey
  $('zooRelease').textContent=s.walk&&near(...alpine.local(s))===i?'Release & follow':'Visit & release'
  $('zooVisit').textContent=r.journey?'Wait at home':'Visit'
  $('zooNext').disabled=sequence.length<2
  $('zooStatus').textContent=r.journey?'Walking home':'At home'
 }
 // A live observation camera, independent of the explorer's position,
 // the navigation target and the animals following the player.
 function camera(){
  const r=watching
  if(!r||panel!=='zooMap')return
  if(address(r)==null||destroyed(address(r))){directory();return}
  if(r.house!=null)pose(r,clock(s))
  if($('zooRelease').hidden!==!!r.journey)showWatch()
  const floor=r.journey?r.visualZ:15,scale=displaySize(r)
  const room=pen(r),span=Math.min(1,Math.min(room.w,room.d)/4)
  const distance=r.journey?Math.hypot(r.x-room.x,r.y-room.y):0
  const text=r.journey?'Walking home · '+Math.ceil(distance)+' m':'At home'
  if($('zooStatus').textContent!==text)$('zooStatus').textContent=text
  const k=mix(span,1,smooth(0,6,distance))
  let back=3.85*k+.36,side=.85*k,lift=2.42*k+.38
  const target=birds(r.type)?1.35:Math.min(1,.53*scale)
  // Shorten the boom under gallery roofs and when crossing a doorway.
  for(let j=1;j<=16;j++){
   const f=j/16,u=r.x-side*f,v=r.y-back*f,z=floor+target+lift*f
   if(mesh.footing(u,v,z+.13)>z-.09||mesh.ceiling(u,v,z-.09)<z+.13||floor<10&&mesh.treeNear?.(u,v,.09)){
    const limit=Math.max(.31,f-.08)
    back*=limit;side*=limit;lift*=limit
    break
   }
  }
  const p=earthStudio.surveyCamera(HOME_LAT+(r.y-back)/R,HOME_LON+(r.x-side)/(R*Math.cos(HOME_LAT)),
   lift+target,Math.atan2(side,back),Math.atan2(lift,Math.hypot(side,back)),false)
  p.anchor=floor;p.mirror=p.pinFlight=p.zooCam=true;p.tune=[0,0,0,0]
  return p
 }
 function release(){
  const r=watching
  if(!r||r.house==null||s.homing||s.trip)return
  const i=r.house
  if(!members(i).includes(r)){directory();return}
  // Move the visitor to the gate. The animal never jumps to a remote player.
  const here=s.walk&&near(...alpine.local(s))===i&&Math.abs(s.feet+s.jump-15)<2
  if(!here)travel(i,r)
  else openPanel('')
  pose(r,clock(s))
  if(companions.releaseAt(r))notify(title(r)+' is following you')
 }
 // The same residents and gardens as the list, for the dial.
 function listing(moving=choosing){
  const rows=[]
  for(let i=0;i<types.length;i++){
   if(destroyed(i)){
    if(!moving)for(const r of companions.members(i))rows.push({i,r,name:title(r),note:'Habitat destroyed · Recall',mine:true,go:()=>companions.reclaim(r)})
    continue
   }
   const open=vacant(i)&&!companions.reserved(i)&&!herd.reserved(i)
   if(moving){
    if(open)rows.push({i,name:habitats[i],note:number(i)+' · Move in',open,go:()=>{
     if(!companions.place(moving,i))return openPanel('zooMap')
     choosing=null;filter='mine';watch(moving)
    }})
    continue
   }
   const list=members(i)
   if(!list.length)rows.push({i,name:habitats[i],note:number(i)+' · Visit',open,go:()=>travel(i)})
   for(const r of list)rows.push({i,r,open,name:title(r),note:code(r)+' · '+habitats[i]+' · '+(r.journey?'Walking home':'Watch'),mine:!r.resident,walking:!!r.journey,go:()=>watch(r)})
  }
  return {rows,choosing,filter}
 }
 const directoryRows=new Map()
 function updateDirectory(){
  for(const [r,info] of directoryRows)if(!r.journey){
   if(filter==='walking')info.card.remove()
   else info.label.textContent=habitats[r.house]
   directoryRows.delete(r)
  }
 }
 function render(){
  directoryRows.clear()
  if(watching)return showWatch()
  const [x,y]=alpine.local(s),here=near(x,y)
  const empty=i=>vacant(i)&&!companions.reserved(i)&&!herd.reserved(i)
  const remaining=types.filter((_,i)=>empty(i)).length
  $('drawerTitle').textContent=choosing?'Choose a home':'Pinecrest Zoo'
  $('drawerTag').textContent='56 HABITATS  ·  '+remaining+' OPEN'
  $('zooIntro').textContent=choosing?'Choose a garden for '+choosing.name+'. They’ll walk there.':'Watch an animal walk home. Visit & release takes you to its gate so only that animal follows you.'
  $('zooFilters').hidden=!!choosing
  $('zooBack').textContent=choosing?'Back to companions':'Back to fast travel'
  for(const b of $('zooFilters').children)b.setAttribute('aria-pressed',b.value===filter)
  const cards=[]
  const order=types.map((_,i)=>i)
  if(!choosing&&here>=0)order.unshift(...order.splice(here,1))
  for(const i of order){
   if(destroyed(i)){
    if(!choosing&&filter!=='free')for(const r of companions.members(i)){
     const b=lineElement('button',title(r)+' · Habitat destroyed · Recall')
     b.className='tenant'
     b.onclick=()=>companions.reclaim(r)
     cards.push(b)
    }
    continue
   }
   if(filter==='free'&&!empty(i))continue
   const list=members(i)
   if(!list.length)list.push(null)
   for(const r of list){
    if(filter==='mine'&&(!r||r.resident)||filter==='walking'&&!r?.journey)continue
    const b=document.createElement('button')
    b.className=r?r.resident?'exhibit':'tenant':'free'
    const label=lineElement('span',r?title(r):habitats[i])
    if(r){
     const status=lineElement('small',(r.journey?'Walking · ':'')+habitats[i])
     label.append(status)
     if(r.journey)directoryRows.set(r,{card:b,label:status})
    }
    b.append(lineElement('b',r?code(r):number(i)),label)
    b.append(lineElement('small',choosing?'Move in':r?'Watch':i===here?'Here':'Visit'))
    b.onclick=()=>{
     if(choosing){
      if(!companions.place(choosing,i)){render();return}
      const pet=choosing
      choosing=null;filter='mine';watch(pet);return
     }
     if(r)watch(r)
     else travel(i)
    }
    cards.push(b)
   }
  }
  if(!cards.length)cards.push(lineElement('p',filter==='mine'?'Open Companions to move a pet into the zoo.':filter==='walking'?'Nobody is walking home right now.':'All guest gardens are in use.'))
  $('zooHouses').replaceChildren(...cards)
 }
 function bind(){
  $('goZoo').onclick=()=>travel()
  $('mapZoo').onclick=$('petZoo').onclick=()=>directory()
  $('zooGate').onclick=()=>{
   if(gate)return watch(gate)
   if(globalThis.civic?.use?.(s,...alpine.local(s)))return
   if(globalThis.civic?.trading(...alpine.local(s))){menu(true);$('menu').close();return fieldcraft.market('Juniper')}
   if(globalThis.civic&&(civic.entrance(...alpine.local(s))||civic.nearby(...alpine.local(s))))return civic.directory()
   choosing=null;filter='walking'
   openPanel('zooMap')
  }
  $('zooVisit').onclick=()=>travel(address(watching),watching.journey?null:watching)
  $('zooRelease').onclick=release
  $('zooDone').onclick=()=>{stopWatching();filter='all';openPanel('zooMap')}
  $('zooNext').onclick=()=>{
   watching=sequence[(sequence.indexOf(watching)+1)%sequence.length]
   showWatch()
  }
  $('zooBack').onclick=()=>openPanel(choosing?'bonds':'reserves')
  $('zooManage').onclick=()=>openPanel('bonds')
  for(const b of $('zooFilters').children)b.onclick=()=>{filter=b.value;render()}
 }
 return {listing,pen,displaySize,code,depart,checkpoint,resume,walk,beginWalk,types,homeFor,habitats,attach,lights,clock,near,center,number,vacant,destroyed,name,travel,populate,pose,render,directory,bind,watch,stopWatching,camera,localGate,offerWalk,updateDirectory,get watching(){return watching}}
})()
park.bind()
