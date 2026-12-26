// Buildings that come down: the towers of Juniper City, and everything that is
// put together from single members, in the village, the towns and on the farms
// (a "house" here, see source/heaps.h). What a blow does is the one rule in
// things.js, and how worn a building is, is forgotten on reload. A fall is one ordinary edit, [id, x, y, 0, 236], so it
// replays, undoes and exports like any other. The engine makes the heap.
//
// Solo worlds only. Nathan chose that: nobody flattens a shared town.
globalThis.collapse=(()=>{
 const code=236,limit=8
 let puffs=[],last=0,rammed=-9,told=-9
 const air=new Map() // houses off the ground, by number
 const city=()=>globalThis.civic?.city
 const allowed=()=>typeof forge!=='undefined'&&!forge.shared&&(s.body||0)===(globalThis.groundId||0)
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const random=(a,b)=>a+(b-a)*Math.random()
 // Centimetres of stone that hold it up. A house goes in five blows of the
 // pickaxe, the tallest tower in 26.
 const wall='stone',thick=b=>5*Math.round(clamp(4+b.levels*.55,5,26))
 // What stands on the streets is a kind like any other, see kinds.js. Its
 // height decides how long it takes to go over.
 const kindOf=t=>kinds.street[t.what],falls=t=>kindOf(t).breaks==='over'
 const ends={over:'knocked over',crush:'wrecked',collapse:'smashed',crumble:'smashed',flatten:'flattened'}
 function posts(q,x,y,range){
  const c=city(),list=[]
  if(!c?.mesh?.metroThings||!c.inside(x,y,range))return list
  for(const t of nearby(x,y,range)){
   const stem=kindOf(t).post
   if(!stem||t.state>=0)continue
   const [u,v]=foot(t),[r,force,work]=stem
   if(Math.hypot(u-x,v-y)>range)continue
   list.push({x:u,y:v,z:t.low-.3,h:t.high-t.low+.3,r,post:true,give:q===s&&allowed()?{force,work,fall:(a,b)=>topple(t,[a,b])}:null})
  }
  return list
 }
 const place=t=>'t'+t.x+','+t.y
 const cell=(x,y)=>{const c=city();return [Math.floor((x-c.west)/c.pitch[0]),Math.floor((y-c.south)/c.pitch[1])]}
 function nearby(x,y,r){
  const c=city(),[a,b]=cell(x-r,y-r),[i,j]=cell(x+r,y+r),list=[]
  for(let v=b;v<=j;v++)for(let u=a;u<=i;u++)for(const t of c.things(u,v))
   if(Math.abs(t.cx-x)<r+t.hx&&Math.abs(t.cy-y)<r+t.hy)list.push(t)
  return list
 }
 // The bench, lamp, car or bush that is meant.
 function touch(from,dir,reach){
  const c=city()
  if(!c?.mesh?.metroThings||!allowed()||!c.inside(from[0],from[1],reach)||from[2]-c.grade>reach+7)return
  const list=nearby(from[0]+dir[0]*reach/2,from[1]+dir[1]*reach/2,reach/2+1).map(t=>({
   thing:t,key:place(t),hull:aiming.box(t.cx,t.cy,t.hx,t.hy,t.low,t.high),foot:c.grade,limit:reach,open:true}))
  const best=list.length?aiming.pick('street',aiming.sight(from,dir),list):null
  return best?{thing:best.thing,d:best.aim.d,point:from.map((p,i)=>p+dir[i]*best.aim.d),dir}:undefined
 }
 // A building of single members, by its number. The number is good until the
 // towns are laid out again, so nothing keeps it.
 function house(id){
  const m=city()?.mesh,p=id&&m?.houseInfo?.(id)
  if(!p)return
  const [w,s,e,n,low,high,kind,lost,dx,dy,dz]=new Float32Array(m.memory.buffer,p,11)
  // Out of the city: a building of any height, or a thing of its streets.
  if(kind<0){
   const c=city(),lot=kind===-1?id-m.cityHouse(0):-1,row=kinds.street[-2-kind]
   return {house:id,lot,shift:[dx,dy,dz],low,x:(w+e)/2,y:(s+n)/2,w:e-w,d:n-s,z:low,height:high-low,lost:!!lost,
    kg:row?.heft,kind:lot<0?row:tower(lot)}
  }
  return {house:id,shift:[dx,dy,dz],low,x:(w+e)/2,y:(s+n)/2,w:e-w,d:n-s,z:Math.max(low,m.terrainLevel((w+e)/2,(s+n)/2)),height:high-low,kind:kinds.buildings[kind],lost:!!lost}
 }
 const tower=lot=>{const c=city(),b=c.describe(lot);return {name:c.title(c.where(lot,b.x,b.y,c.grade+.2)),material:wall,crash:'rumble'}}
 // A shed goes in a few blows, a tower like the lighthouse in some twenty.
 const thickOf=b=>b.kind.thick||5*Math.round(clamp(3+b.height*.55+b.w*b.d*.02,5,24))
 const title=hit=>hit.house?house(hit.house)?.kind.name||'Building':!hit.thing?'Building':hit.thing.state<0?kindOf(hit.thing).name:'Broken '+kindOf(hit.thing).name.toLowerCase()
 // Follow a ray to the first wall, floor or roof of a standing building.
 function aim(from,dir,reach){
  const thing=touch(from,dir,reach),wall=front(from,dir,thing?thing.d:reach)
  const hit=wall||thing||side(from,dir,reach)
  return hit&&Object.assign(hit,{name:title(hit),material:hit.thing?kindOf(hit.thing).material:hit.house?house(hit.house).kind.material:'stone'})
 }
 // A wall, floor or roof of a house. Where its boards can be cut one by one
 // (the village), the board in front is met first.
 function side(from,dir,reach){
  const m=city()?.mesh
  if(!m?.houseNear||!allowed()||!m.houseNear(from[0]+dir[0]*reach/2,from[1]+dir[1]*reach/2,reach/2+.2))return
  // A lamp or a fence before the wall.
  const p=m.fittingRay?.(...from,...dir,reach),[one,far]=p?new Float32Array(m.memory.buffer,p,2):[0,reach]
  reach=far
  for(let d=.1;d<=reach;d+=d<6?.1:.2){
   const x=from[0]+dir[0]*d,y=from[1]+dir[1]*d,z=from[2]+dir[2]*d,id=m.houseAt(x,y,z)
   if(id){const at=d+(m.stockCell(Math.floor(x),Math.floor(y),Math.floor(z))?.12:0);if(at<=reach)return {house:id,point:[x,y,z],d:at};break}
  }
  if(one)return {house:one,point:from.map((v,i)=>v+dir[i]*far),d:far}
 }
 function front(from,dir,reach){
  const c=city(),m=c?.mesh
  if(!m||!allowed()||!c.inside(from[0],from[1],reach))return
  const start=m.metroLotAt(from[0],from[1])
  let roof=0,lot=-1
  for(let d=.1;d<=reach;d+=d<6?.1:.2){
   const x=from[0]+dir[0]*d,y=from[1]+dir[1]*d,z=from[2]+dir[2]*d
   if(z<c.grade-.2)return
   const k=m.metroLotAt(x,y)
   if(k<0){lot=-1;continue}
   if(k!==lot){lot=k;roof=m.metroLevelHeight(k,c.describe(k).levels)}
   if(z>roof+8)continue
   // From the street the glass counts as wall. Indoors, reach a real surface.
   if(k!==start&&z<roof||m.ceiling(x,y,z)<z)return {lot:k,point:[x,y,z],d}
  }
 }
 const share=lot=>things.worn.get('lot'+lot)||0
 function strike(hit,by,quiet=false){
  const c=city()
  if(hit?.thing)return bump(hit,by,quiet)
  if(hit?.house)return batter(hit,by,quiet)
  if(!hit||!allowed()||c.mesh.metroLost(hit.lot))return false
  const before=share(hit.lot),{broke,share:now}=things.wear('lot'+hit.lot,by,wall,thick(c.describe(hit.lot)),'house')
  blow(hit.point,Math.min(1.6,.5+things.through(by,wall)*.003))
  if(broke)return bring(hit.lot)
  const step=n=>Math.floor(n*4)
  if(!quiet||step(now)>step(before)||s.time-told>2){
   told=s.time
   notify(c.title(c.where(hit.lot,...hit.point))+' · '+Math.max(1,Math.round((1-now)*100))+'% left standing')
  }
  return true
 }
 function batter(hit,by,quiet){
  const b=house(hit.house)
  if(!b||b.lost||!allowed())return false
  const key='house'+b.house,before=things.worn.get(key)||0,{broke,share:now}=things.wear(key,by,b.kind.material,thickOf(b),b.kind.id)
  blow(hit.point,Math.min(1.6,.5+things.through(by,b.kind.material)*.003),b.z)
  if(broke)return drop(b)
  const step=n=>Math.floor(n*4)
  if(!quiet||step(now)>step(before)||s.time-told>2){told=s.time;notify(b.kind.name+' · '+Math.max(1,Math.round((1-now)*100))+'% left standing')}
  return true
 }
 // A blow on one of its boards shakes the whole house.
 function jolt([x,y,z],dir,by){
  const id=city()?.mesh?.houseAt?.(x+dir[0]*.04,y+dir[1]*.04,z+dir[2]*.04)
  return !!id&&batter({house:id,point:[x,y,z]},by,true)&&!!house(id)?.lost
 }
 // What a fire finds here: houses and the things of the street, by what they
 // are made of. A spark on a large house takes its time.
 function fuel(x,y,half){
  const c=city(),m=c?.mesh,list=[]
  if(!m||!allowed())return list
  if(m.houseNear&&m.houseRoom()>0)for(let i=0;i=m.houseNear(x,y,half,i);){
   const b=house(i)
   if(b.lot!=null)continue // stone, or a lamp that nothing keeps burning
   if(b.kind.thick)continue // a world keeps room for 256 falls, a fence line would fill it
   list.push({key:'house'+i,house:i,name:b.kind.name,material:b.kind.material,home:true,time:28+3*Math.min(8,b.height),
    x:clamp(x,b.x-b.w/2,b.x+b.w/2),y:clamp(y,b.y-b.d/2,b.y+b.d/2),z:b.z,h:b.height})
  }
  if(m.metroThings&&m.metroRoom()>0&&c.inside(x,y,half))for(const t of nearby(x,y,half)){
   const k=kindOf(t)
   if(t.state<0&&Math.abs(t.cx-x)<=half&&Math.abs(t.cy-y)<=half)
    list.push({key:place(t),thing:t,name:k.name,material:k.material,time:kinds.materials[k.material].soft?6:14,x:t.cx,y:t.cy,z:t.low,h:t.high-t.low})
  }
  return list
 }
 // It has burnt. The world keeps the entry it keeps for any other end, and the
 // black ground under it says what the end was.
 function burn(o){
  if(o.house){const b=house(o.house);return !!b&&!b.lost&&allowed()&&drop(b,'has burnt down')}
  things.worn.delete(o.key)
  return forge.smash(o.thing.x,o.thing.y,4)
 }
 // The edit keeps a square metre that only this house stands on, where it was
 // built, also when it was carried off since.
 const firm=id=>!things.passes('damage',null,id)
 function drop(b,how){
  if(firm(b.kind.id))return false
  if(b.lot!=null)return b.lot<0?scrap(b):bring(b.lot)
  const m=city().mesh,spot=()=>{
   for(let r=0;r<=.5;r+=.1)for(let k=0;k<8;k++){
    const x=Math.floor(b.x-b.shift[0]+b.w*r*Math.cos(k*Math.PI/4)),y=Math.floor(b.y-b.shift[1]+b.d*r*Math.sin(k*Math.PI/4))
    if(m.houseUnder(x+.5,y+.5)===b.house)return [x,y]
   }
  },at=spot()
  const id=at&&forge.raze(...at,b.kind.name,how)
  if(!id)return false
  const [x,y]=alpine.local(s)
  b.far=Math.hypot(b.x-x,b.y-y)
  cloud(b);sound(b,b.kind.crash,.7);sound(b,'rumble',.9);shake_(b)
  return id
 }
 // A thing of the street that was carried off has no second place to lie. It is
 // cleared away for good, where it was.
 function scrap(b){
  const f=new Int32Array(city().mesh.memory.buffer,city().mesh.houseHome(b.house),2),[x,y]=alpine.local(s)
  if(!forge.smash(f[0],f[1],4))return false
  if(typeof trailSound==='function')trailSound(b.kind.crash,.95+.1*Math.random(),Math.hypot(b.x-x,b.y-y))
  for(let i=0;i<9;i++)puff(s.time+random(0,.12),b.x+random(-.5,.5)*b.w,b.y+random(-.5,.5)*b.d,b.low+random(.1,.5),random(-1,1),random(-1,1),random(.1,.7),.25,.9,random(1.2,2.6),.05,b.low)
  notify(b.kind.name+' smashed · Undo with the laser')
  return true
 }
 // Which way it goes: along the blow, unless a wall is in the way.
 const ways=[[1,0],[0,1],[-1,0],[0,-1]]
 function heading(t,dir){
  const m=city().mesh,tall=falls(t)?t.high-t.low:1
  const free=([a,b])=>{for(let d=.6;d<tall+.3;d+=.6)if(m.metroLotAt(t.cx+a*d,t.cy+b*d)>=0)return false;return true}
  const order=[0,1,2,3].filter(k=>!kindOf(t).sideways||(k&1?t.hy<t.hx:t.hx<t.hy)).sort((a,b)=>ways[b][0]*dir[0]+ways[b][1]*dir[1]-ways[a][0]*dir[0]-ways[a][1]*dir[1])
  return order.find(k=>free(ways[k]))??order[0]
 }
 // What the player has of it once it is gone is the game's business (makings.js).
 const spoils=(t,id,done)=>fieldcraft.collectThing([id,t.x,t.y,4,237],kindOf(t).id,done)
 function bump(hit,by,quiet){
  const t=hit.thing,key=place(t),{name,material,thick,clears}=kindOf(t)
  if(!allowed())return false
  blow(hit.point,.35)
  // What is left on the ground holds one good blow.
  const whole=t.state<0,{broke,more}=things.wear(key,by,material,whole?thick:Math.min(thick,40/kinds.materials[material].tough),kindOf(t).id)
  if(!broke){if(!quiet)notify(name+' · '+(more===Infinity?'Nothing harms it':more+(more===1?' more hit':' more hits')));return true}
  // A bush by a house gives what any other bush gives.
  if(clears){
   const id=forge.smash(t.x,t.y,4)
   if(!id)return false
   dust(t,.5)
   if(!quiet)spoils(t,id,'broken')
   return true
  }
  if(t.state>=0){
   const id=forge.smash(t.x,t.y,4)
   if(!id)return false
   dust(t,.7)
   if(!quiet)spoils(t,id,'cleared')
   return true
  }
  return topple(t,hit.dir)
 }
 function topple(t,dir,quiet=false){
  const c=city(),m=c.mesh,way=heading(t,dir),{name,crash,breaks,id}=kindOf(t)
  if(firm(id))return false
  if(!forge.smash(t.x,t.y,way))return false
  t.far=Math.hypot(t.cx-alpine.local(s)[0],t.cy-alpine.local(s)[1])
  if(typeof trailSound==='function')trailSound(crash,.95+.1*Math.random(),t.far)
  if(falls(t)&&c.live&&c.tips.length<8){
   // The bounds of a lamp include its arm. Its address is where it stands.
   const [cx,cy]=foot(t)
   m.metroHold(t.x,t.y,1)
   c.tips.push({x:t.x,y:t.y,cx,cy,dx:ways[way][0],dy:ways[way][1],start:s.time,time:.35+.33*Math.sqrt(t.high-t.low),angle:0,tall:t.high-t.low,far:t.far})
  }else dust(t,1)
  if(!quiet)notify(name+' '+ends[breaks]+' · Undo with the laser')
  return true
 }
 const foot=t=>{const w=city().mesh.metroFoot(t.x,t.y)/4,f=new Float32Array(city().mesh.memory.buffer);return [f[w],f[w+1]]}
 function dust(t,k){
  const n=kindOf(t).breaks==='crush'?9:5
  for(let i=0;i<n;i++)puff(s.time+random(0,.12),t.cx+random(-t.hx,t.hx),t.cy+random(-t.hy,t.hy),t.low+random(.1,.5),random(-1,1),random(-1,1),random(.1,.7),.25*k,.9*k,random(1.2,2.6),.05)
 }
 // Benches, stalls and bushes in the path of a vehicle go down before the body meets
 // them. Lamps and the like are posts the bodywork folds round; see posts.
 // Cars and planters stop the truck first; see ram.
 function plow(q,x,y,sin,cos,long,wide,u,v,speed,mass){
  if(q!==s||speed<5||!allowed()||!city()?.mesh?.metroThings||!city().inside(x,y,8))return 0
  let lost=0
  for(const t of nearby(x,y,long+1)){
   const {drag,clears}=kindOf(t)
   if(t.state>=0||!drag||t.low>city().grade+1)continue
   const [a,b]=foot(t),dx=a-x,dy=b-y,ahead=dx*sin+dy*cos,side=dx*cos-dy*sin
   if(Math.abs(side)>wide+.3||Math.abs(ahead)>long+.35||dx*u+dy*v<0)continue
   if(topple(t,[u,v],clears))lost+=drag/mass,globalThis.instruments?.hit([a,b,t.low+.6],7)
  }
  return Math.min(.4,lost)
 }
 function bring(lot){
  if(firm('house'))return false
  const c=city(),b=c.describe(lot)
  things.worn.delete('lot'+lot)
  return forge.raze(Math.floor(b.x),Math.floor(b.y),c.title(c.where(lot,b.x,b.y,c.grade+.2)))
 }
 // A suit dive onto a roof, by its speed.
 function slam(x,y,z,speed){
  const m=city()?.mesh,lot=m&&allowed()?m.metroLotAt(x,y):-1,home=m?.houseAt&&allowed()&&(m.houseAt(x,y,z-.06)||m.houseAt(x,y,z-.3))
  if(home){strike({house:home,point:[x,y,z]},things.hit('dive',speed>=320?34:speed>=220?18:10));return true}
  if(lot<0){
   if(!m?.metroThings||!allowed()||!city().inside(x,y,12)||z>city().grade+2)return false
   const r=speed>=320?11:speed>=220?8:5
   nearby(x,y,r).filter(t=>t.state<0).map(t=>[Math.hypot(t.cx-x,t.cy-y),t]).filter(q=>q[0]<r).sort((a,b)=>a[0]-b[0]).slice(0,14)
    .forEach(([,t],i)=>topple(t,[t.cx-x,t.cy-y],i>0))
   return false
  }
  if(typeof trailSound==='function')trailSound('shatter',.7)
  strike({lot,point:[x,y,z]},things.hit('dive',speed>=320?34:speed>=220?18:10))
  return true
 }
 // A vehicle has to mean it. Parking bumps and street corners do nothing.
 function ram(q,x,y,z,u,v,speed,mass){
  if(q!==s||speed<6||!allowed()||s.time-rammed<.6)return
  const m=city()?.mesh
  if(!m)return
  if(speed>=9&&m.houseAt)for(const d of [.1,.4,.9]){
   const id=m.houseAt(x+u*d,y+v*d,z)||m.houseAt(x+u*d,y+v*d,z+.6)
   if(!id)continue
   rammed=s.time;strike({house:id,point:[x,y,z]},things.hit('vehicle',(speed-6)/4*clamp(mass/2000,.4,2),'vehicle'));return
  }
  const hit=m.metroThings&&city().inside(x,y,8)&&nearby(x+u*.4,y+v*.4,.4).find(t=>t.state<0)
  if(hit){rammed=s.time;strike({thing:hit,point:[x,y,z],dir:[u,v]},things.hit('vehicle',(speed-3)/3*clamp(mass/2000,.4,2),'vehicle'));return}
  if(speed<13)return
  for(const d of [.3,.8,1.4]){
   const lot=m.metroLotAt(x+u*d,y+v*d)
   if(lot<0)continue
   rammed=s.time
   strike({lot,point:[x,y,z]},things.hit('vehicle',(speed-9)/5*clamp(mass/2000,.4,2),'vehicle'))
   return
  }
 }
 // ---------------------------------------------------------------- the fall
 // Called after each live edit that can take a building away.
 function notice(){
  const c=city()
  if(!c?.mesh)return
  const list=c.losses()
  if(!list.length)return
  const [x,y]=alpine.local(s)
  for(const b of list)b.far=Math.hypot(b.x-x,b.y-y)
  list.sort((a,b)=>a.far-b.far)
  for(const b of list.slice(0,Math.max(0,limit-c.falls.length))){
   if(b.far>2500)break
   const lean=.00012+.0016/Math.max(8,b.height),a=random(0,2*Math.PI)
   c.falls.push({...b,start:s.time,sink:0,lean:[0,0],tilt:[Math.sin(a)*lean,Math.cos(a)*lean],time:1.1+Math.sqrt(b.height*.36)})
   cloud(b)
   sound(b,'rumble',.8)
  }
 }
 function sound(b,kind,pitch){
  if(typeof trailSound==='function')trailSound(kind,pitch,b.far,{power:clamp(b.height/25,1,4),small:true,pan:0})
 }
 function puff(at,x,y,z,vx,vy,rise,size,grow,life,tone=0,foot=city().grade){
  puffs.push({at,x,y,z,vx,vy,rise,size,grow,life,tone,foot,seed:Math.random()*97})
 }
 function blow([x,y,z],k,foot){
  for(let i=0;i<3;i++)puff(s.time+i*.03,x+random(-.2,.2),y+random(-.2,.2),z,random(-.5,.5),random(-.5,.5),random(-.1,.5),.18*k,.75*k,random(.9,1.7),.1,foot)
 }
 // A trunk of height h comes down along a pose: dust and litter jump out on
 // both sides, most where the crown lands. Nothing rises from water.
 function thump(p,h,land,wet){
  const n=Math.round(clamp(h*1.3,5,26)),u=p[3]-p[0],v=p[4]-p[1],l=Math.hypot(u,v)||1,nx=-v/l,ny=u/l,k=clamp(h/14,.35,1.4)
  for(let i=0;i<n;i++){
   const f=Math.sqrt(random(.02,1)),side=i%2?1:-1,x=p[0]+u*f,y=p[1]+v*f
   if(wet([x,y]))continue
   const z=land([x,y]),out=random(.8,3)*k
   puff(s.time+.03*Math.random(),x+nx*side*.3,y+ny*side*.3,z+.15,nx*side*out+u/l*random(0,1),ny*side*out+v/l*random(0,1),random(.1,.6),random(.5,.8)*k,random(.6,1.3)*k,random(1.6,3.2),random(-.32,-.12),z)
  }
  if(puffs.length>320)puffs=puffs.slice(-320)
 }
 // Dust leaves the foot of the walls, then rolls out along the streets when
 // the floors land. A taller building pushes it farther.
 function cloud(b){
  const small=(globalThis.earthBoot?.state?.level||0)>1,n=small?22:58,t=1.1+Math.sqrt(b.height*.36),far=5+Math.sqrt(b.height)*3.6
  const edge=()=>{
   const along=Math.random()*(b.w+b.d)*2;let a=along
   if(a<b.w)return [a-b.w/2,-b.d/2,0,-1]
   a-=b.w;if(a<b.d)return [b.w/2,a-b.d/2,1,0]
   a-=b.d;if(a<b.w)return [a-b.w/2,b.d/2,0,1]
   return [-b.w/2,a-b.w-b.d/2,-1,0]
  }
  const size=clamp(Math.sqrt(b.w*b.d)*.2,2,8.5)
  for(let i=0;i<n;i++){
   const [u,v,nx,ny]=edge(),late=i>n*.35,speed=late?far*random(.35,1):far*random(.1,.35),turn=random(-.5,.5)
   puff(b.start??s.time+(late?t*random(.62,1.02):t*random(.05,.8)),b.x+u,b.y+v,b.z+size*random(.2,.6),
    (nx-ny*turn)*speed,(ny+nx*turn)*speed,late?random(.2,1.1):random(.5,1.6),size*random(.6,1),size*random(1.2,2.4)+far*.1,random(9,19),random(-.08,.08),b.z)
  }
  // A column hangs over the heap itself.
  for(let i=0;i<n*.4;i++)puff(s.time+t*random(.5,1.15),b.x+random(-.4,.4)*b.w,b.y+random(-.4,.4)*b.d,b.z+random(1,3)+heapHeight(b)*.5,
   random(-1,1),random(-1,1),random(.8,2.4)*Math.sqrt(b.height)*.3,size*random(.8,1.3),size*random(1.4,2.6),random(12,22),random(-.08,.08),b.z)
  if(puffs.length>320)puffs=puffs.slice(-320)
 }
 // -------------------------------------------------------------- carried off
 // A whole house in the beam (things.loose). It keeps its walls, doors and
 // furniture, see source/adrift.h, and stays upright. Put down it is a house
 // like before, dropped from high up or hurled it is a heap. What is larger
 // holds out longer, because it falls through more of its own height.
 const smash=13,pack={wood:55,stone:150}
 const inside=b=>{const [x,y]=alpine.local(s),z=(s.feet??b.z)+(s.jump||0);return Math.abs(x-b.x)<b.w/2+.4&&Math.abs(y-b.y)<b.d/2+.4&&z>b.low-2&&z<b.low+b.height+.5}
 function loose(line,far){
  const m=city()?.mesh
  if(!m?.houseLift||!allowed())return []
  const from=[line.x,line.y,line.z],dir=[line.u,line.v,line.w],hit=side(from,dir,far),list=[]
  const row=(b,at,key,raise_)=>{
   const kg=b.kg||b.kind.heft||b.w*b.d*b.height*(pack[b.kind.material]||90)
   list.push({key,name:b.kind.name,kg,ball:[...at,.2],limit:far,open:true,mid:[b.x,b.y,b.low+b.height/2,Math.hypot(b.w,b.d,b.height)/2],low:b.height/2,
    why:inside(b)?'Step outside first':'',hold:raise_})
  }
  let b=hit&&house(hit.house),at=hit?.point,near=hit?.d??far
  // A lamp or a bench that was carried off before.
  const small=!m.cityHouse?[]:city().loads.filter(q=>q.lot<0&&!q.flying).map(q=>house(q.id)).map(q=>({q,key:q.house,hull:aiming.box(q.x,q.y,q.w/2,q.d/2,q.low,q.low+q.height),foot:q.low,limit:near,open:true}))
  const best=small.length?aiming.pick('street',aiming.sight(from,dir),small):null
  if(best){b=best.q;near=best.aim.d;at=from.map((p,i)=>p+dir[i]*near)}
  if(b&&!b.lost)row(b,at,'house/'+b.house,()=>raise(b.house))
  if(!m.cityHouse)return list
  // A building on its own lot in the city.
  const wall=front(from,dir,near)
  if(wall){
   const c=city(),q=c.describe(wall.lot)
   row({...q,low:c.grade,kind:tower(wall.lot)},wall.point,'house/'+m.cityHouse(wall.lot),()=>inside({...q,low:c.grade})?null:m.houseLift(m.cityHouse(wall.lot))?raise(m.cityHouse(wall.lot)):full())
  }
  // What stands on the pavement. Parked cars belong to the vehicles.
  const t=touch(from,dir,wall?.d??near)
  if(t&&t.thing.state<0&&kindOf(t.thing).id!=='car'){
   const q=t.thing,k=kindOf(q)
   row({x:q.cx,y:q.cy,w:2*q.hx,d:2*q.hy,low:q.low,height:q.high-q.low,kind:k,kg:k.heft},t.point,'t'+q.x+','+q.y,()=>{const id=m.thingLift(q.x,q.y);return id?raise(id):full()})
  }
  return list
 }
 const full=()=>{notify('This world can’t keep any more moved things')}
 function raise(id){
  const m=city().mesh,b=house(id)
  if(!b||inside(b))return
  if(!air.has(id)&&!m.houseLift(id))return full()
  if(!air.has(id))air.set(id,{at:b.shift.slice(),vel:[0,0,0],held:s.time,off:[b.x-b.shift[0],b.y-b.shift[1],b.low-b.shift[2]+b.height/2]})
  const a=air.get(id)
  const wide=Math.hypot(b.w,b.d)>8
  return {kind:'house',alive:()=>air.get(id)===a,at:()=>a.at.map((n,i)=>n+a.off[i]),velocity:()=>[...a.vel],pull:()=>thrownGravity(a.vel[2]),
   // How high it must be for the way there, over the roofs in between.
   // Something small stops at a wall instead.
   above([x,y]){
    if(!wide)return -Infinity
    const u=x-a.off[0]-a.at[0],v=y-a.off[1]-a.at[1];let top=-Infinity
    for(const k of [.34,.67,1])top=Math.max(top,m.houseRest(id,a.at[0]+u*k,a.at[1]+v*k,a.at[2]+400))
    return top+a.off[2]+.12
   },
   push(d){a.vel=a.vel.map((n,i)=>n+d[i]);a.held=s.time;a.flung=Math.hypot(...d)>8}}
 }
 function afloat(dt){
  const m=city().mesh
  for(const [id,a] of air){
   const holding=!a.broken&&s.time-a.held<.3&&s.time>=a.held,n=Math.max(1,Math.ceil(dt*60)),h=dt/n
   if(!house(id)){air.delete(id);continue}
   let blow=0,down=false
   for(let i=0;i<n&&dt>0;i++){
    a.vel[2]=Math.max(-60,a.vel[2]-thrownGravity(a.vel[2])*h)
    const to=a.at.map((v,k)=>v+a.vel[k]*h)
    let rest=a.broken?a.rest:m.houseRest(id,...to)
    // A cliff, or the wall of something higher, stops it.
    if(rest>a.at[2]+2.5){blow=Math.max(blow,Math.hypot(a.vel[0],a.vel[1]));to[0]=a.at[0];to[1]=a.at[1];a.vel[0]*=-.2;a.vel[1]*=-.2;rest=m.houseRest(id,...to)}
    down=to[2]<=rest
    if(down){
     blow=Math.max(blow,-a.vel[2]);to[2]=rest
     const slow=Math.exp(-(holding?1:5)*h);a.vel=[a.vel[0]*slow,a.vel[1]*slow,Math.max(0,a.vel[2])]
    }
    a.at=to
   }
   m.houseMove(id,...a.at)
   if(holding)continue
   if(!a.broken&&blow>(a.flung?9:smash*Math.max(1,house(id).height/8)**.35)){
    // A wall may break it high up. The rubble comes down before it lies.
    a.broken=true;a.vel=[0,0,Math.min(0,a.vel[2])];a.rest=heapRest(id,a.at)
    if(a.at[2]>a.rest+.5)thud(house(id),blow)
   }
   if(a.broken){if(a.at[2]<=a.rest+.01){a.at[2]=a.rest;land(id,a);drop(house(id),'came down hard')}}
   else if(down&&Math.hypot(a.vel[0],a.vel[1])<.5)land(id,a,blow)
   else if(blow>2)thud(house(id),blow)
  }
 }
 // A heap lies on what is under most of it, not on the edge of one roof.
 function heapRest(id,at){
  const m=city().mesh,b=house(id),list=[]
  for(let i=0;i<5;i++)for(let j=0;j<5;j++)list.push(m.footing(b.x+(i-2)*b.w*.22,b.y+(j-2)*b.d*.22,1e4))
  return Math.min(at[2],list.sort((p,q)=>p-q)[12]-(b.low-b.shift[2]))
 }
 function thud(b,blow){
  const [x,y]=alpine.local(s);b.far=Math.hypot(b.x-x,b.y-y)
  if(blow>2){sound(b,'land',.55);shake_(b)}
  const small=b.kg&&b.kg<1000
  for(let i=0;i<(small?4:14);i++){
   const e=Math.random()<.5,u=e?random(-.5,.5):Math.random()<.5?-.5:.5,v=e?Math.random()<.5?-.5:.5:random(-.5,.5)
   puff(s.time+random(0,.1),b.x+u*b.w,b.y+v*b.d,b.z+.2,u*random(2,5)*(small?.3:1),v*random(2,5)*(small?.3:1),random(.2,.8),small?.2:.5,small?.6:2.2,random(1.6,3),.05,b.z)
  }
 }
 function land(id,a,blow=0){
  const m=city().mesh
  air.delete(id)
  // It stays there, also after a reload.
  if(!forge.put?.(id,a.at))m.houseSet(id)
  const b=house(id);if(!b)return
  if(blow)thud(b,blow)
  // What stood there lies flat, as under a Titan's foot, and grows back.
  if(b.low-m.terrainLevel(b.x,b.y)<3){
  const wide=Math.min(b.w,b.d)/2,long=Math.max(b.w,b.d)/2-wide
  for(let d=-long;d<=long;d+=Math.max(1,wide))m.pressDown?.(b.x+(b.w>b.d?d:0),b.y+(b.w>b.d?0:d),wide*1.2)
  }
  // Whoever stood under it is on its floor now, not in it.
  if(inside(b)&&s.feet!=null){const [x,y]=alpine.local(s),up=m.footing(x,y,s.feet+1.4);if(up>s.feet)s.feet=up}
 }
 const heapHeight=b=>Math.min(7.5,.6+b.height*.085)
 // Once per drawn frame, for every renderer.
 function frame(){
  const c=city(),t=s.time
  if(t<last-1)puffs=[]
  const dt=clamp(t-last,0,.1)
  last=t
  puffs=puffs.filter(p=>t<p.at+p.life)
  if(!c?.mesh)return
  if(air.size)afloat(dt)
  for(const q of c.falls){
   const k=clamp((t-q.start)/q.time,0,1),go=clamp((k-.12)/.88,0,1)
   // A shudder first. Then the floors give way and it gathers speed.
   q.sink=Math.max(.02,q.height*Math.pow(go,1.8))
   const shake=k<.2?Math.sin(t*61)*.0004*(1-q.height/160):0
   q.lean=[q.tilt[0]*go*go+shake/Math.max(1,q.height/12),q.tilt[1]*go*go]
   if(!q.landed&&k>.72){q.landed=true;sound(q,'rumble',.66);sound(q,'shatter',.6);shake_(q)}
   q.done=k>=1||!c.mesh.metroLost(q.lot)
   c.mesh.metroFall?.(q.lot,q.done?-1:q.sink)
  }
  for(let i=c.tips.length-1;i>=0;i--){
   const q=c.tips[i],k=clamp((t-q.start)/q.time,0,1.35)
   // Slow off its foot, then faster, and one short bounce.
   q.angle=Math.PI/2*(k<1?Math.pow(k,2.2):1-.045*Math.sin((k-1)/.35*Math.PI))
   if(k>=1&&!q.landed){
    q.landed=true;sound({...q,height:q.tall*2},'land',1.1)
    for(let n=0;n<5;n++){const d=q.tall*random(.3,1);puff(t,q.cx+q.dx*d+random(-.4,.4),q.cy+q.dy*d+random(-.4,.4),c.grade+.1,random(-.8,.8),random(-.8,.8),random(.1,.5),.2,.7,random(1,2),.05)}
   }
   if(k>=1.35||t<q.start-.5||!c.live){c.tips.splice(i,1);c.mesh.metroHold(q.x,q.y,0)}
  }
  for(let i=c.falls.length-1;i>=0;i--)if(c.falls[i].done)c.falls.splice(i,1)
 }
 function shake_(q){
  const force=clamp(1.2-q.far/(20+q.height*1.4),0,1)*clamp(q.height/40,.25,1)
  if(force>.05&&!globalThis.worldEvents?.soft)globalThis.instruments?.quake?.(force)
 }
 function clear(){things.mend();air.clear();city()?.mesh?.housesHome?.();puffs=[];const c=city();if(c?.mesh){for(const q of c.falls)c.mesh.metroFall?.(q.lot,-1);c.falls.length=0;for(const q of c.tips)c.mesh.metroHold?.(q.x,q.y,0);c.tips.length=0}}
 // ---------------------------------------------------------------- the dust
 function attach(gl,compile){
  const program=gl.createProgram()
  compile(gl.VERTEX_SHADER,`
   layout(location=0) in vec4 place;layout(location=1) in vec4 look;layout(location=2) in float foot; // radius; alpha, seed, tone, age; the ground it lies on
   uniform mat3 axes,back;uniform vec2 focal;uniform vec3 camera;uniform float eastRatio;
   out vec2 q;out vec3 world;flat out vec4 info;flat out float grade;out float dist;
   void main(){
    grade=foot;q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;info=look;
    vec3 d=place.xyz-camera;d.x*=eastRatio;
    vec3 v=transpose(axes)*d;v.xy+=q*place.w;
    world=camera+back*v;dist=length(v);
    gl_Position=vec4(v.xy*focal,.1-v.z,v.z);
   }`,program)
  compile(gl.FRAGMENT_SHADER,`
   in vec2 q;in vec3 world;flat in vec4 info;flat in float grade;in float dist;
   uniform mat3 back;uniform vec3 sun,ambient,haze;uniform vec4 air;uniform float night;
   out vec4 pixel;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   void main(){
    float r=length(q);if(r>=1.)discard;
    vec2 p=q*2.1+info.y;p.y-=info.w*.12;
    float cloud=.6*n(p)+.28*n(p*2.3+7.)+.12*n(p*5.1);
    float a=info.x*smoothstep(1.,.25,r+.62*(.5-cloud))*smoothstep(-.1,.7,world.z-grade);
    if(a<.004)discard;
    vec3 face=back*vec3(q+.9*(cloud-.5),-sqrt(max(0.,1.-r*r)));
    float lit=.62+.38*clamp(dot(face,sun)*.6+.45,0.,1.)*(1.-.6*night);
    vec3 col=vec3(.71,.665,.60)*(1.+info.z)*(.72+.5*cloud)*lit*ambient;
    col=mix(haze*ambient,col,exp(-dist*air.x));
    pixel=vec4(col*a,a);
   }`,program)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  const at={};for(const k of ['axes','back','focal','camera','eastRatio','sun','ambient','haze','air','night'])at[k]=gl.getUniformLocation(program,k)
  const array=gl.createVertexArray(),buffer=gl.createBuffer(),data=new Float32Array(320*9)
  gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
  for(const k of [0,1,2]){gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,k<2?4:1,gl.FLOAT,false,36,k*16);gl.vertexAttribDivisor(k,1)}
  gl.bindVertexArray(null)
  // Returns whether anything was drawn, so the caller can restore its state.
  return u=>{
   if(!u||!puffs.length)return false
   const [cx,cy,cz]=u.camera,b=u.axes,t=s.time,list=[]
   for(const p of puffs){
    const age=t-p.at
    if(age<=0)continue
    // Air stops the rush within a few seconds.
    const run=(1-Math.exp(-age*.75))/.75,lift=(1-Math.exp(-age*.3))/.3,k=age/p.life
    const x=p.x+p.vx*run,y=p.y+p.vy*run,z=p.z+p.rise*lift,r=p.size+p.grow*(1-Math.exp(-age*.55))
    const dx=(x-cx)*u.east,dy=y-cy,dz=z-cz,depth=b[6]*dx+b[7]*dy+b[8]*dz,d=Math.hypot(dx,dy,dz)
    if(depth<-r)continue
    // Thin out whatever the eye is inside of. It would only fill the screen.
    const a=.9*Math.min(1,age*3)*matter.gas.seen(6,p.size,r,1-k*k)*clamp((d/r-.45)/.8,0,1)
    if(a>.006)list.push([depth,x,y,z,r,a,p.seed,p.tone,age,p.foot])
   }
   if(!list.length)return false
   list.sort((p,q)=>q[0]-p[0])
   list.forEach((p,i)=>data.set(p.slice(1),i*9))
   gl.useProgram(program);gl.bindVertexArray(array);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,list.length*9)
   gl.uniformMatrix3fv(at.axes,false,u.axes);gl.uniformMatrix3fv(at.back,false,u.back||u.axes);gl.uniform2fv(at.focal,u.focal);gl.uniform3fv(at.camera,u.camera);gl.uniform1f(at.eastRatio,u.east)
   gl.uniform3fv(at.sun,u.sun);gl.uniform3fv(at.ambient,u.ambient);gl.uniform3fv(at.haze,u.haze);gl.uniform4fv(at.air,u.air)
   gl.uniform1f(at.night,u.night)
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false)
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,list.length)
   gl.depthMask(true);gl.disable(gl.BLEND)
   return true
  }
 }
 // Whether the last hit finished what it struck.
 const finished=hit=>hit.house?!!house(hit.house)?.lost:hit.thing?hit.thing.state>=0||!nearby(hit.thing.cx,hit.thing.cy,.1).some(t=>t.x===hit.thing.x&&t.y===hit.thing.y&&t.state<0):!!city().mesh.metroLost(hit.lot)
 return {code,loose,aim,title,house,jolt,finished,strike,fuel,burn,plow,posts,nearby,allowed,slam,ram,thump,notice,frame,clear,attach,share,get puffs(){return puffs}}
})()
