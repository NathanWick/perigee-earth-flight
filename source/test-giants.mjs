import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['physics','universe','mirror','helios','session','things','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,hobble,pose,point,distance,populate,wildCell,tread,near:()=>near,rocks,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','const handlers={};'+code+`
const ambientLoad={level:0}
let alpine,flightDeck,firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},hurt=0,keys,drag,joyX,joyY
const keygen=()=>'',trail={rifle:true,blast(v){hurt+=v}},notify=()=>{},W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
const [lo,la]=[s.lon,s.lat]
const skyTime={available:true,frame(q){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
liveWorld.attach(m)
giants.attach(m,c)
let x=0,y=0
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
function frame(t,hw=1){
 s.time=t;const p=view(s)
 c.set([x,y,1.72,t,0,0,s.scoped?.205:1.235,...p.basis.flat(),0])
 c[21]=m.terrainLevel(x,y)
 giants.frame(p,x,y)
 m.render(W,H,hw,0)
}
function aim(i,t,offset=0,hw=1){
 frame(t,hw)
 const o=giants.actors.get(i),[e,n,h]=o.eye
 s.yaw=Math.atan2(e-x,n-y)
 s.tilt=-Math.atan2(h+offset-c[21]-1.72,Math.hypot(e-x,n-y))
 frame(t,hw)
 return m.scopePick()
}
frame(1);assert.equal(giants.near().length,0)
giants.actor(1,[-1550,2400,1.12,-.44,0,0]);giants.actor(2,[1480,2230,1.06,-2.85,1,0])
frame(1)
giants.zoom(true,'pad');giants.zoom(true,'pad')
assert(s.scoped,'holding LT must never toggle off')
giants.zoom(true,'mouse');giants.zoom(false,'pad')
assert(s.scoped,'separate inputs can overlap')
giants.zoom(false,'mouse')
assert(!s.scoped,'release the last input to lower the scope')
giants.key('KeyC');assert(s.scoped)
giants.releaseAim();assert(!s.scoped)
giants.zoom()
for(const hw of [0,1])for(const id of [1,2]){
 const hit=aim(id,2,0,hw)
 assert.equal(giants.near()[hit-1]?.id,id,'pick '+hit+' for '+id)
}
assert(aim(1,3,-280)<0)
giants.fire()
assert.equal(giants.actors.get(1).hp,4)
const rock=giants.rocks[0],site=rock.end.slice()
frame(6);assert(c[253]>0)
x=70;frame(rock.impact+.13);assert.equal(hurt,0);assert.deepEqual(rock.end,site);x=0
for(let i=0;i<4;i++){
 // Faster orbits change the angle of the armor and the jump window.
 // Reacquire a clear shot rather than firing through an occluding plate.
 let t=Math.max(s.time+2,15+6*i)
 while(t<150&&aim(1,t)<=0)t+=.5
 assert(aim(1,t)>0,'jewel occluded '+i)
 giants.fire();giants.fire()
 assert.equal(giants.actors.get(1).hp,3-i)
 if(!i){frame(giants.rocks.at(-1).impact+.08);assert(hurt>0)}
}
const down=s.time;frame(down+8);assert(giants.near().some(o=>o.id===1),'a guardian takes many seconds to come down')
frame(down+14)
assert(!giants.near().some(o=>o.id===1))
frame(down+250);assert(giants.near().some(o=>o.id===1&&o.hp===4))
console.log('CPU and GPU mesh picking, armor, cooldown, 4 crown hits, fixed aim, evasion, damage, death and regeneration passed')
// Bellwether is a Titan like the others, but it never strikes back. The one
// that lives in Tamarack Hollow is the same actor, small enough to walk among
// trees, and it stands on the ground instead of in it.
giants.actors.clear()
{
 const start=s.time+400,before=hurt,shots=giants.rocks.length
 x=y=0;giants.actor(3,[0,2300,1,-Math.PI/2,3,start])
 let t=start+12;while(t<start+90&&aim(3,t)<=0)t+=.5
 assert(aim(3,t)>0,'its jewel can be shot');giants.fire()
 assert.equal(giants.actors.get(3).hp,3);for(let i=1;i<9;i++)frame(t+i*2)
 assert.equal(hurt,before);assert(giants.rocks.length<=shots,'it throws nothing back')
 giants.actors.clear()
 const ring=Array.from({length:40},(_,i)=>[90*Math.cos(i*Math.PI/20),90*Math.sin(i*Math.PI/20)])
 giants.lodge(77,[0,0,.03,0,3,-1,ring])
 for(let i=0;i<30;i++){
  frame(t+40+i);const o=giants.lodger(77)
  assert(Math.abs(Math.hypot(o.x,o.y)-90)<4,'it keeps to its ring')
  assert(Math.abs(o.z-m.terrainLevel(o.x,o.y))<4,'its feet are on the ground')
 }
 assert.equal(giants.hosts().length,0,'too far away to climb on')
 giants.lodge(77,null)
 console.log('Bellwether passed at both sizes')
}
giants.actor(1,[-1550,2400,1.12,-.44,0,0]);giants.actor(2,[1480,2230,1.06,-2.85,1,0])
let population=0
for(let id=50000000;id<50010000;id++)population+=Number(giants.wildCell(id))
assert(population>100&&population<220)
console.log('Wild territories per 10000 cells',population)
const before=s.pos.slice()
helios.open()
const deck=helios.camera(),station=solarMirror.station
assert(Math.abs(deck.h+R-solarMirror.orbit)<1e-6)
assert(Math.abs(MU/solarMirror.orbit**2-solarMirror.orbit*(TAU/86164.09)**2)<1e-10)
helios.select(2)
for(let j=0;j<=180;j++){
 performance.t=j*100
 const p=helios.camera()
 assert(p.basis.flat().every(Number.isFinite)&&p.h>0)
 const target=toBasis(p.basis,toBasis(enu(unit(p.eye)),add(station,p.eye,-1)))
 assert(target[2]>0&&Math.abs(target[1]/target[2])<p.fov*.5)
 if(j===180)assert(length3(add(station,p.eye,-1))<45)
}
helios.close();assert.deepEqual(s.pos,before)
console.log('Geostationary acceleration balance and 181 reflected-ray camera samples down to Pinecrest passed')
for(const id of [0,1,2,3,4,5,6,7,8,9]){
 const q=initial();q.body=id
 q.vel=[0,0,0]
 const [r,gm]=well(id)
 fly(q,1,{})
 assert(Math.abs(q.v-gm/(r+START)**2)<.0001)
 assert(q.h<START)
}
for(const h of [200,5000,100000,1000000]){
 const q=initial();q.vel=[0,0,0];q.h=h;q.pos=mul(unit(q.pos),R+h)
 fly(q,1,{});assert(q.h<h&&q.v>6)
 q.hold=true;fly(q,2,{});const z=q.h;fly(q,1,{});assert.equal(z,q.h)
}
for(const id of [0,1,2,3,4]){
 const q=home();q.body=id;q.jv=jumpSpeed
 let high=0
 for(let j=0;j<1000;j++){fly(q,DT,{});high=Math.max(high,q.jump);if(!q.jump)break}
 assert(Math.abs(high-4.4**2/(2*1.18*localGravity(id)))<.001)
 assert.equal(q.jump,0)
}
console.log('Unpowered descent, planetary jump arcs, body-specific acceleration and powered hold passed')
alpine={local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R],height:q=>q.feet??m.terrainLevel(...alpine.local(q))}
const hits=[],trophies=[]
trail.select=i=>assert.equal(i,1)
trail.claim=n=>trophies.push(n)
s=home();s.time=310;giants.actors.clear();giants.summon(0);frame(311)
assert.equal(giants.near().length,1)
assert(giants.interact('Digit6'));assert(s.climb)
const climbPitch=s.tilt
fly(s,27,{boost:true,forward:1})
assert.equal(s.tilt,climbPitch)
assert(s.climb.j===24&&s.feet>850)
for(let i=0;i<3;i++){assert(giants.slash());fly(s,.6,{})}
assert(giants.interact('KeyE'));assert(!s.climb);assert.deepEqual(trophies,['Cairn'])
console.log('Summon, 6, run along moving spine, 3 sword strikes, take crown passed')
s=home();s.time=350;giants.actors.clear();x=y=0;giants.summon(2);frame(351)
const beacon=giants.near()[0]
assert.equal(beacon.name,'Beacon')
for(const hw of [0,1])assert(aim(beacon.id,352,0,hw)>0)
assert(aim(beacon.id,352,-375)<0)
console.log('Beacon summoned, crown targetable, armor immune')
for(let k=0;k<3;k++){
 s=home();s.time=360+k*20;giants.actors.clear();x=y=0;giants.summon(k);frame(361+k*20)
 assert(giants.interact('Digit7'));assert(s.climb.hand)
 const ground=s.feet
 fly(s,1,{});frame(s.time);assert(Math.abs(s.feet-ground)<12)
 fly(s,9.5,{});frame(s.time)
 const top=s.feet,hand=new Float32Array(m.memory.buffer,m.handData(),4)
 assert(top-ground>650&&hand[3]===1)
 const at=alpine.local(s),o=giants.near()[0]
 assert(Math.abs(o.z+hand[2]*o.k+.16-top)<.5)
 fly(s,6,{look:.4});frame(s.time)
 const now=alpine.local(s)
 assert(Math.hypot(now[0]-at[0],now[1]-at[1])>50)
 const from=s.climb.a,side=s.climb.b
 fly(s,.61,{forward:1,side:.65,vertical:.45});assert(Math.hypot(s.climb.a-from,s.climb.b-side)>4)
 const tilt=s.tilt
 fly(s,.05,{});assert.equal(tilt,s.tilt)
 giants.interact('Space');fly(s,.16,{})
 giants.interact('Space');fly(s,.16,{})
 giants.interact('Space');giants.interact('Space')
 assert.equal(s.climb.air.count,3)
 let maxH=0
 for(let tick=0;tick<1600&&s.climb?.air;tick++){
  const p=s.climb.air
  maxH=Math.max(p.z,maxH)
  const dx=o.spine[96]-p.a,dy=o.spine[97]-p.b
  s.yaw=Math.atan2(dx,dy)-o.yaw
  fly(s,1/60,{forward:Math.min(1,Math.hypot(dx,dy)/16)})
 }
 console.log('Jump test',k,s.climb?.j,maxH)
 assert(s.climb&&!s.climb.hand&&s.climb.j>23.6)
 assert(giants.interact('KeyE'));assert(!s.climb&&s.jump>400)
}
console.log('All three hand pickups, ascent, moving viewpoint and release passed')
s=home();board(s);s.landed=false;setGeo(s,s.lat,s.lon,s.yaw,540);s.time=440
flightDeck={hit(q,d,type){hits.push(type)}}
giants.actors.clear();giants.summon(1);frame(441)
const foe=giants.near()[0]
liveWorld.post([0,foe.id,4,...alpine.local(s),alpine.height(s)+s.h+1.81,.1])
assert.equal(foe.hp,3)
frame(445);frame(giants.rocks.at(-1).impact+.05)
assert.deepEqual(hits,['LIGHTNING','BOULDER'])
console.log('Both retaliation types reached the stationary ship damage handler')
giants.actors.clear()
for(let k=0;k<3;k++){
 const o=giants.actor(84+k,[0,0,1,0,k,500])
 giants.pose(o,500)
 const start=o.eye[2]
 // Rests come round once per traverse, 240 clock units at 2.1 a second.
 const at=u=>500+(240-17-8+u)/2.1
 giants.pose(o,at(18))
 assert(o.inspect>.95&&o.row[10]<-110&&o.row[11]>90)
 assert(o.rig.legs.every(l=>l.lift<.001))
 assert(Math.hypot(o.x,o.y)>1800,'Returned to the same circular track')
 const end=[o.x,o.y]
 giants.pose(o,at(20));assert(Math.hypot(o.x-end[0],o.y-end[1])<.002)
 giants.pose(o,at(35));assert.equal(o.inspect,0)
 giants.pose(o,at(240));assert(Math.hypot(o.x-end[0],o.y-end[1])>1500)
 giants.actors.clear()
}
const beacon2=giants.actor(99,[0,0,1,0,2,580])
for(const altitude of [2500,3601,6500,8700,10100]){
 s.time=580.1
 c.set([0,0,altitude,s.time,0,-1,1.2,1,0,0,0,1,0,0,0,-1,0])
 c[20]=1;c[21]=0
 giants.frame({...view(s),h:altitude},0,0)
 assert(c[252]>0)
 m.prepareFrame(640,360,altitude<3600?1:3,0)
 m.visualPass(3)
 assert(m.titanLimit()-m.titanFirst()>300)
}
// Pick a real seeded territory outside the starting area and view the
// same moving root from three distances. No survey until admitted.
// A ruined leg slows it down without a jump, and it heals later.
{
 giants.actors.clear()
 const o=giants.actor(120,[0,0,1,0,0,1000]);giants.pose(o,1040)
 const walk=(from,to)=>{let far=0,old=null;for(let t=from;t<=to;t+=.1){giants.pose(o,t);if(old)far=Math.max(far,Math.hypot(o.x-old[0],o.y-old[1],(o.eye[2]-old[2])/2));old=[o.x,o.y,o.eye[2]]}return far}
 const far=()=>giants.distance(o,1200)-giants.distance(o,1060)
 const healthy=far(),before=walk(1040,1060)
 for(let i=0;i<8;i++)things.harm('titan',o.condition,4,1,1)
 assert.equal(o.condition[4],0);o.last=1060;giants.hobble(o,1060)
 assert(o.pace>.5&&o.pace<.65);assert(far()<.75*healthy,far()+' '+healthy)
 assert(walk(1060.01,1200)<Math.max(before*1.6,16),'no jump while it limps')
 const at=[o.x,o.y];giants.pose(o,1299.9);const a=[o.x,o.y];giants.pose(o,1300.1)
 assert.equal(o.condition[4],1);assert.equal(o.pace,1);assert(Math.hypot(o.x-a[0],o.y-a[1])<16,'no jump when it heals')
}
giants.actors.clear()
let candidate=51005000
while(!giants.wildCell(candidate))candidate++
const wild=giants.actor(candidate),at=giants.point(wild,giants.distance(wild,615))
giants.populate(at.x+12100,at.y,615)
assert(!wild.rig)
ambientLoad.level=2
giants.populate(at.x+8500,at.y,615)
assert(!wild.rig)
giants.populate(at.x+6100,at.y,615)
assert(wild.rig&&giants.near().includes(wild))
giants.populate(at.x+8500,at.y,615.1)
assert(giants.near().includes(wild),'active wild giant cannot disappear under pressure')
const manual=giants.actor(102,[at.x,at.y,1,0,1,615])
giants.populate(at.x+8500,at.y,615.2)
assert(giants.near().includes(manual),'summoned giant bypasses pressure')
console.log('Multi-leg routes, planted inspection pauses and flight geometry at 2.5 to 10.1 km passed')
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,{t:0,now(){return this.t}})

