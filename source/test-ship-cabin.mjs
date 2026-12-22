import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const run=Function('assert',['physics','universe','cabin'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+`
let s=home(),firstPerson=false,keys={},drag,joyX,joyY,flightTap,pad={using:false}
function notify(){}
function releaseSteering(){}
const api=globalThis.shipCabin
const idle={side:0,forward:0,turn:0,pitch:0}
api.toggle()
assert(!api.active)
board(s)
api.key('KeyI',true)
assert(api.active&&firstPerson)
for(let i=0;i<30;i++)fly(s,.1,api.step({...idle,forward:1},.1))
assert(s.landed)
const p=api.camera(1.6)
assert.equal(p.cabin.eye[1],4.12)
api.key('KeyE')
assert(!api.active&&!firstPerson)
for(const body of [0,1]){
 s=home();board(s);s.body=body;s.landed=false
 setGeo(s,.3,.3,0,450)
 s.v=42;s.vel=mul(s.nose,42)
 api.toggle()
 let pos=s.lat
 for(let i=0;i<60;i++)fly(s,1/60,api.step({...idle,side:1,turn:1,pitch:.3},1/60))
 assert(s.lat>pos)
 assert(Math.abs(s.v-42)<.01&&Math.abs(s.h-450)<.01&&Math.abs(s.yaw)<.0001)
 const cam=api.camera(1.6)
 assert(cam.yaw>1&&cam.basis.flat().every(Number.isFinite))
 api.hover()
 pos=s.lat
 for(let i=0;i<60;i++)fly(s,1/60,api.step(idle,1/60))
 assert(s.burn>0&&s.nozzle>1&&s.lat===pos&&!s.v)
 api.coast()
 fly(s,.25,api.step(idle,.1))
 assert(s.h<450&&s.free)
 api.toggle()
}
s=home();board(s);s.landed=false;setGeo(s,.3,.3,0,425000)
s.coast=true;s.v=orbitalSpeed(s);s.vel=mul(s.nose,s.v)
api.toggle()
fly(s,.5,api.step(idle,.1))
assert(s.coast&&s.lat>.3&&Math.abs(s.h-425000)<.01)
s=home()
assert(!api.active)
`)
run(assert)
console.log('Cabin walking, velocity hold, hover and coasting passed')
