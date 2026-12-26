import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','traffic','marksman','characters','jobs','elbow-room','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('return {flush:save,attach,frame,draw,key:keyDown','return {flush:save,fall,groundDrag,actors:()=>actors,bodies,party,pack,respond,think:(o,item,x,y,dt,i)=>notice(o,x,y,dt)?react(o,x,y,dt,i):null,alertActor,hurt,state,aim,water,atWater,sites:()=>sites,readAnimals,attach,frame,draw,key:keyDown')
const reserveData=read('public/reserves.js','utf8').split('function reservePoint')[0]
const results=Function('m','c','$','document','localStorage','assert','const trials={people:true};'+reserveData+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,stowed=0,log=''
const fieldcraft={lit:false,reward(n){stowed+=n},swish(){}}
function notify(v){log=v}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
trail.attach(m,c);trail.select(4)
function frame(x,y,dt=.3){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,s.time,0,0,p.fov,...p.basis.flat()])
 c[20]=1;c[21]=m.terrainLevel(x,y);c[128]=1
 trail.frame(p,x,y)
 m.render(480,272,1,0)
 assert(m.triangles()<366666)
}
s.yaw=0;frame(0,0)
let person=trail.actors().find(o=>o.kind>=4)
assert(person)
s.yaw=Math.atan2(person.x,person.y)
s.tilt=Math.atan2(.6,Math.hypot(person.x,person.y))
for(let j=0;j<12;j++)frame(0,0,.05)
console.log('Threat',person.mode)
assert(person.mode)
const before=[person.x,person.y]
trail.hurt(person,true,0)
assert(person.rank===4)
for(let j=0;j<18;j++)frame(0,0,.05)
assert(Math.hypot(person.x-before[0],person.y-before[1])>.4)
// The settlement now has a timber barrier between the old firing line
// and the first deer. Test that shot too, then move the trial to open ground.
s.tilt=.13;s.yaw=0;frame(0,-34)
assert(m.solidAt(-1,-30,0))
trail.beginParty()
trail.listMember({type:0,id:10,scale:1,x:-1.11,y:-28,visualZ:0},-1)
const blocked=trail.party[0]
c.set(unit([blocked.x,blocked.y+34,blocked.z-c[21]-1.72]),13)
assert.equal(trail.shoot(),false,'Shot went through a village timber')
frame(0,-48)
const source={x:0,y:-48,z:c[21]+1.72}
const prep=(dt=1/60)=>{
 trail.beginParty()
 function push(o,owner){o.visualZ=m.footing(o.x,o.y,2);trail.listMember(o,owner)}
 trail.populate(source.x,source.y,dt,push,(r,i,x,y,q,dt)=>{
  const moved=animalMotion.move(r,q.time,x,y,dt,null,()=>true)
  animalMotion.animate(r,dt,moved,false)
 })
}
trials.risk=trials.falls=true
trail.option('herd',true);prep()
assert.equal(trail.party.length,8)
let pack=trail.pack.slice(),first=trail.party[1]
const other={type:1,id:2,scale:1,x:5,y:source.y,visualZ:0}
trail.listMember(other,-1)
function fire(o){
 c.set(unit([o.x-source.x,o.y-source.y,o.z-source.z]),13)
 trail.reportShot(source.x,source.y,source.z,false)
 return trail.shoot()
}
assert(fire(first))
assert(!other.fright)
assert(first.ref.down)
assert.equal(pack.filter(p=>!p.down&&p.mode==='flee').length,7)
assert.match(trail.chaseText(),/100 pts/)
assert.equal(trail.bodies.length,1)
const old=pack.map(p=>p.y)
for(let j=0;j<55;j++){s.time+=1/60;prep()}
assert(pack.every((p,i)=>p.down||p.y>old[i]+1.5))
// Aim through an open lane at a second runner.
assert(trail.party.some(fire))
assert.match(trail.chaseText(),/200 pts/)
for(let j=0;j<360;j++){s.time+=1/60;prep()}
for(const b of trail.bodies){assert(b.roll>1.49&&b.roll<=1.54&&b.z>=b.base);assert(b.asleep)}
assert.equal(trail.bodies.length,2)
console.log('Two scored Longshot hits and seven immediate runners, unrelated elk unaffected, bodies settled')
trials.risk=false;trail.option('risk',false)
assert(pack.every(p=>!p.down&&!p.fright))
assert.equal(trail.bodies.length,0)
assert.match(trail.chaseText(),/0 pts/)
trials.sound=true;trials.fear=true
const group=[{type:1,x:42,y:source.y+6},{type:4,x:43,y:source.y+6},{type:1,x:1,y:180}]
for(const p of group)trail.listMember(Object.assign(p,{visualZ:m.terrainLevel(p.x,p.y),scale:1}),-1)
trail.reportShot(source.x,source.y,source.z,false)
assert(group[0].fright&&group[1].fright&&!group[2].fright)
trail.respond(source,trail.party[0])

assert(group[0].fright.severity===3&&group[1].fright.severity===2&&!group[2].fright)
console.log('Hearing a missed shot, witnessing an injury, direct hit and remote negative control passed')
frame(0,0)
const live=trail.readAnimals()
assert(live.length)
trail.reportShot(0,0,1.72,false)
for(let k=0;k<10;k++)frame(0,0,.05)
assert(c[226]>0,'No wildlife fled '+c.slice(222,235))
console.log('Wild reactions',c[226])
for(const type of [10,1]){
 const z=m.terrainLevel(0,6)
 trail.fall({x:0,y:6,z:z+12,k:1,a:0,type},{x:-4,y:6})
 const body=trail.bodies.at(-1)
 for(let i=0;i<420;i++){s.time+=1/60;trail.populate(0,6,1/60,()=>{},()=>{})}
 assert(body.asleep&&body.roll>1.49&&Math.abs(body.z-body.base)<.03)
}
let slope
for(let x=800;x<1800&&!slope;x+=3)for(let y=70;y<1090;y+=6){
 const z=m.terrainLevel(x,y),dx=m.terrainLevel(x+1,y)-z,dy=m.terrainLevel(x,y+1)-z
 if(Math.hypot(dx,dy)>.54&&Math.hypot(dx,dy)<.85){slope={x,y,z,dx,dy};break}
}
assert(slope)
{
 const {x,y,z,dx,dy}=slope
 trail.fall({x,y,z:z+.64,k:1,a:0,type:1},{x:x-dx,y:y-dy})
 const b=trail.bodies.at(-1)
 b.vx=b.vy=b.vz=0
 for(let i=0;i<270;i++){s.time+=1/60;trail.populate(x,y,1/60,()=>{},()=>{})}
 assert.equal(b.grip[0],.79)
 assert(b.asleep&&Math.hypot(b.x-x,b.y-y)<.005,'grass should hold a resting animal on this bank')
 for(const rate of [30,120]){
  const rock=m.terrainLevel(800,358)
  const bird=trail.fall({x:800,y:358,z:rock+.64,k:1,a:0,type:10},{x:799,y:358})
  bird.vx=bird.vy=bird.vz=0
  for(let j=0;j<rate*3;j++){s.time+=1/rate;trail.populate(800,358,1/rate,()=>{},()=>{})}
  assert(bird.z<rock-.18,'steep rock still permits a gravity-driven slide')
 }
 for(const [material,moves] of [[6,false],[8,true]]){
  const sample={x:0,y:0,base:0,vx:.3,vy:0,vz:0}
  trail.attach(Object.create(m,{surfaceMaterial:{value:()=>material}}),c)
  for(let j=0;j<90;j++)trail.groundDrag(sample,-.41,0,1/90)
  trail.attach(m,c)
  assert.equal(sample.vx>.01,moves,'same slope on dirt and snow')
 }
 console.log('Grass supports a resting body, dirt stops a skid, steep stone and snow allow sliding')
}

{
 trail.beginParty()
 const r={id:7474,type:0,x:0,y:-32,visualZ:0,scale:1,a:0,visitor:true}
 trail.listMember(r,-4)
 trail.vehicleStep({heading:0,pitch:0,roll:0,z:0,contacts:4},0,-35,0,0,.4,.016)
 const casualty=trail.bodies.find(b=>b.id===7474)
 assert(r.down&&casualty.vz>0&&casualty.patient.critical)
 const y=casualty.y,z=casualty.z
 s.time+=.12;trail.populate(0,-35,.12,()=>{},()=>{})
 assert(casualty.y>y&&casualty.z>z)
 console.log('Swept contact launches the same member into the physics system')
}
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert)
