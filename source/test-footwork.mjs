// Exercise the live pose buffer and walk tick against the real collision field.
import assert from 'node:assert/strict'
import {game as g,wasm as m} from './timber-fixture.mjs'
const {s,pose,at,step}=g
const contacts=new Float32Array(m.memory.buffer,m.contactSites(20,64,0))
let rock
for(let k=1;k<=contacts[0]*8;k+=8)
 if(contacts[k]>=2&&contacts[k+6]>.22&&contacts[k+7]<.48){rock=contacts.slice(k,k+8);break}
assert(rock)
const [kind,i,j,x,y,z,h,r]=rock
for(const third of [false,true]){
 s.third=third
 const a=third?.125:.169
 // One boot is on the flank, the other outside the footprint. A rock has the
 // shape that is drawn, so look for its edge.
 for(const side of [-1,1]){
  let off=r*1.4
  while(off>0&&m.rockTread(x-side*off,y,z)<z+.02)off-=.01
  at(x-side*(off-.12+a),y)
  const v=pose(),near=side<0?29:32,far=side<0?32:29
  const [u,w]=g.local(),up=k=>m.rockTread(u+k*a,w,m.elevation(u+k*a,w))
  const want=up(side)-up(-side)
  assert(want>.02&&v[near]-v[far]>Math.min(want,.03)-.005&&v[near]-v[far]<h+.05,[want,...v])
  assert(Math.abs(Math.abs(v[near-2])-a)<.001)
 }
}
assert(!m.solidHit(x,y,m.terrainLevel(x,y),.25,0),'small rocks must allow NPC travel')
assert(m.rockTread(x,y,z)>=z+h-.01,'hoof support at the crest')
m.harvestBrush(i,j,kind-2)
assert.equal(m.rockTread(x,y,z),z)
assert(Math.abs(pose()[29]-pose()[32])<.02,'harvested rock still lifted a boot')
s.third=true
// Plant only the lead boot on a real horizontal timber.
assert(g.forge.campEdit(0,0,[4,0,300,18,0x70432a,0,-32000,180,0,0,0],234))
at(0,-32.355)
Object.assign(s,{stride:Math.PI/2,north:6,v:6,east:0})
const onLog=pose()
assert(onLog[32]-onLog[29]>.29,'toe must clear the log')
for(const flag of ['wings','falling','swim','climb','jump']){
 s[flag]=1;assert.equal(pose()[23],0,flag);s[flag]=0
}
// Travel downhill and back up the same slope. Only visual weight shifts.
at(0,-32.4)
Object.assign(s,{north:3,v:3,stride:0})
assert.equal(Math.abs(pose()[24]),0)
let found=false
for(let u=100;u<1200&&!found;u+=2){
 if(m.elevation(u,19)-m.elevation(u,21)<.65)continue
 at(u,20)
 Object.assign(s,{v:11,north:11,stride:0})
 if(pose()[24]<.02)continue
 found=true
 const v=pose()
 s.stride=Math.PI;assert(pose()[24]<-.01)
 s.north=-11;assert(Math.abs(pose()[24])<.0001)
 s.north=3;s.v=3;assert(Math.abs(pose()[24])<.0001)
 assert(v[24]<.07)
}
assert(found)
const start={...s,feet:undefined,jump:0,jv:0,east:0,north:0,v:0,stride:0}
function run(render){
 Object.assign(s,start)
 const path=[]
 for(let i=0;i<100;i++){
  step({forward:1,boost:true})
  if(render)pose()
  path.push([s.lat,s.lon,s.v,s.yaw,s.tilt,s.jv,s.stride])
 }
 return path
}
const normal=run(false)
assert.deepEqual(run(true),normal)
assert(normal.at(-1)[2]>10)
console.log('Independent boot clearance, contact removal, downhill sway and identical sprint traces')

// Orbit holds the suit still. The first stride follows the lens, then
// the suit pivots into it. Exercise both turns through a front view.
for(const sign of [-1,1]){
 at(0,-38)
 Object.assign(s,{third:true,walk:true,feet:0,jump:0,jv:0,v:0,east:0,north:0,falling:false,skid:0})
 for(let i=0;i<175;i++)step({look:sign})
 assert(Math.abs(Math.abs(s.yaw)-Math.PI)<.02)
 const front=pose()
 assert(Math.abs(front[11]+s.yaw)<1e-5,'the suit turned with the camera')
 for(let i=0;i<100;i++)step()
 assert.equal(pose()[11],front[11])
 const start=g.local(),yaw=s.yaw
 step({forward:1})
 assert(s.north<0&&Math.abs(s.east/s.north)<.02)
 assert(Math.abs(s.yaw-yaw)<1e-6&&Math.abs(pose()[11])>3)
 for(let i=0;i<15;i++)step({forward:1})
 assert(Math.abs(pose()[11])>1&&Math.abs(pose()[11])<2.6,'gradual pivot')
 for(let i=0;i<45;i++)step({forward:1})
 assert(Math.abs(s.yaw-yaw)<1e-5&&Math.abs(pose()[11])<1e-6)
 assert(g.local()[1]<start[1]-1)
}
s.third=false
const initialYaw=s.yaw;step({look:1})
assert(!s.walkOrbit&&s.yaw>initialYaw)
console.log('Stationary front and rear views, camera-relative stride and first-person look passed')
