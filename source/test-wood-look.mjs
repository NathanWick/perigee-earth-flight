// With wood in hand the mouse turns the player, all the way round.
import assert from 'node:assert/strict'
import {game,frame,stems} from './timber-fixture.mjs'
const {s,document,canvas,kit}=game,tau=2*Math.PI
let mouse=true,asked=0,refuse=false
globalThis.matchMedia=()=>({matches:mouse})
document.pointerLockElement=null
document.exitPointerLock=()=>{document.pointerLockElement=null}
canvas.requestPointerLock=()=>{asked++;if(refuse)return Promise.reject(Error('no'));document.pointerLockElement=canvas}
const locked=()=>document.pointerLockElement===canvas
const tap=key=>{game.tools.onclick({target:{closest:()=>({dataset:{key}})}});frame()}
const middle=()=>[(stems[0]+stems[3])/2,(stems[1]+stems[4])/2]
const heading=()=>Math.atan2(stems[3]-stems[0],stems[4]-stems[1])
const off=(a,b,turn)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))%turn
game.trials.materials=true
// Lift a log lying across the way, and turn both ways, past a full circle.
game.at(0,-34);s.feet=0;s.yaw=0;s.tilt=.6
assert(game.forge.campEdit(0,0,[4,0,240,18,0x70432a,0,-32000,180,0,0,0],234));frame()
assert(kit.padMove());frame();frame()
assert(kit.placing&&locked(),'picking up a log let go of the mouse')
const [x,y]=game.alpine.local(s),[a,b]=middle(),reach=Math.hypot(a-x,b-y),grip=heading()-s.yaw
for(const way of [1,-1])for(let i=0;i<60;i++){
 s.yaw+=way*tau/40;frame()
 assert(locked())
 const [u,v]=middle()
 assert(Math.abs(Math.hypot(u-x,v-y)-reach)<.02,'the log drifted to '+Math.hypot(u-x,v-y))
 assert(off(Math.atan2(u-x,v-y),s.yaw,tau)<.02,'the log left the view')
 assert(off(heading()-s.yaw,grip,tau)<.02,'the log did not turn with the player')
}
// Once freed for the buttons, the pointer stays free.
assert(kit.pointing,'the buttons cannot be reached')
document.exitPointerLock();const before=asked,[u,v]=middle()
for(let i=0;i<5;i++)frame()
assert(!locked()&&asked===before,'the pointer was taken back')
assert(Math.hypot(middle()[0]-u,middle()[1]-v)<.001,'the log jumped when the pointer was freed')
tap('KeyF');assert(!kit.placing)
// A new log and a copy ask for the mouse too. A copy keeps its direction.
s.yaw=Math.PI;s.tilt=.6;frame();tap('build')
assert(kit.placing&&locked(),'a new log left the mouse free')
tap('cancel');s.yaw=0;s.tilt=.6
document.exitPointerLock();frame()
// Touch screens never lose their pointer, and a refusal is asked once.
mouse=false;s.yaw=Math.PI;frame();const n=asked;tap('build');frame()
assert(kit.placing&&!locked()&&asked===n);tap('cancel')
mouse=refuse=true;tap('build');for(let i=0;i<5;i++)frame()
assert(kit.placing&&asked===n+1,'asked '+(asked-n)+' times')
console.log('Wood in hand turns with the mouse both ways, and the pointer can be freed')
