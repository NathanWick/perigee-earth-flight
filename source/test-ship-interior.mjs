// The furnished cabin: a closed room with real windows, a walk that never
// enters the furniture, a camera that stays inside, and the ship's own speed
// through the cabin and back to the helm.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const js=n=>readFileSync('public/'+n+'.js','utf8')
const room=Function(js('ship-interior')+';return shipInterior')()
const {solid,glass,skin}=room.model()
for(const a of [solid,glass,skin])assert(a.length%9===0&&a.every(Number.isFinite))
assert(solid.length/45<36000,'mesh budget')
// The middle of every pane is open, and the walls between are not.
for(const [eye,dir,open] of [[[0,3.2,1.6],[0,1,.1],1],[[0,3.2,1.6],[1,2,-.25],1],[[4,-.2,1.6],[1,0,0],1],[[-4,-.2,1.6],[-1,0,0],1],[[3,2.4,1.6],[1,0,-.1],1],[[4,-2,1.6],[1,0,0],1],[[.2,1.2,1.6],[0,.4,1.9],1],[[.4,2.4,1.6],[0,0,-1],1],
 [[0,-3,1.6],[0,-1,0],0],[[4,-4,1.6],[1,0,0],0],[[-4,-4,1.6],[-1,0,0],0],[[0,-4,1.6],[0,0,1],0],[[4,-1,1.6],[0,0,1],0],[[0,.8,1.6],[0,0,-1],0],[[2.4,3,1.6],[0,1,-.3],0]])assert.equal(room.sees(eye,dir),!!open,eye+' '+dir)
const run=Function('assert','shipInterior',['physics','universe','cabin'].map(js).join('\n')+`
globalThis.shipInterior={...shipInterior,ready:()=>true}
let s=home(),firstPerson=false,keys={},drag,joyX,joyY,flightTap,pad={using:false}
function notify(){}
function releaseSteering(){}
const api=globalThis.shipCabin,idle={side:0,forward:0,turn:0,pitch:0}
function aloft(h,v){s=home();board(s);s.landed=false;setGeo(s,.3,.3,.4,h);s.v=v;s.vel=mul(s.nose,v)}
const sail=(t,c)=>{for(let i=0;i<t*60;i++)fly(s,1/60,c?c():{})}
const still=()=>api.step(idle,1/60)
// Third person carries over from the chase camera and back out.
aloft(450,42);api.toggle();assert(api.third)
let p=api.camera(1.6),{eye}=p.cabin
assert(shipInterior.open(...eye,.05)&&eye[1]<api.stage.y-1.5,'camera is behind the walker')
api.key('KeyV');assert(api.active&&!api.third);api.key('KeyY');assert(!api.active&&firstPerson)
// Walk into everything from everywhere, watching from behind.
aloft(450,42);firstPerson=false;api.toggle()
let seed=5,far=[9,-9,9,-9];const rand=()=>(seed=seed*16807%2147483647)/2147483647
for(let i=0;i<400;i++){
 const c={side:rand()*2-1,forward:rand()*2-.6,turn:rand()*2-1,pitch:(rand()-.5)*.6,boost:rand()<.3}
 for(let j=0;j<25;j++)api.step(c,1/40)
 const {x,y}=api.stage;assert(shipInterior.clear(x,y,.2),x+','+y)
 far=[Math.min(far[0],x),Math.max(far[1],x),Math.min(far[2],y),Math.max(far[3],y)]
 s.time+=.6;const {eye}=api.camera(1.6).cabin
 assert(shipInterior.open(...eye,.02),'camera '+eye)
}
assert(far[0]<-4.5&&far[1]>4.5&&far[2]<-4.5&&far[3]>4.3,'the whole room can be walked: '+far)
// A gentle speed survives going in. A fast ship eases down to a pace that is
// pleasant to watch. The helm gets back the speed the walk began with.
for(const body of [0,1])for(const [h,v] of [[450,42],[30000,100],[30000,900],[150000,3000],[400000,6000],[6000000,90000]]){
 aloft(h,v);s.body=body;sail(.5);const before=s.v,slow=scenicPace(s)
 api.toggle();sail(before>slow?12:4,()=>api.step({...idle,side:1,turn:1},1/60))
 const inside=Math.min(before,scenicPace(s));assert(Math.abs(s.v-inside)<inside*.03,'inside '+h+': '+s.v+' of '+inside)
 assert(s.v/s.h<.1&&(h<1000||s.v/s.h<.0045),'the ground passes slowly')
 assert.equal(api.status,before>slow?'SLOW GLIDE':'VELOCITY HOLD')
 api.toggle();sail(9);assert(Math.abs(s.v-before)<before*.02,'at the helm '+h+': '+s.v)
 assert(s.steady&&s.h>h*.8)
 // Thrust gives back ordinary flight.
 sail(.3,()=>({forward:1}));assert(!s.steady&&!s.regain);sail(1);assert(s.free)
}
// A dive nobody is steering levels out above the ground.
aloft(3000,10);s.vel=mul(unit(s.pos),-400);s.v=400;s.hold=true;api.toggle();sail(60,still)
assert(s.h>1&&s.h<200&&!s.landed&&s.v<30,'levelled at '+s.h+', '+s.v)
// High up the ship always creeps forward. Low down a hover stays put.
for(const body of [0,1])for(const [h,moves] of [[20000,0],[400000,1],[6000000,1]])for(const inside of [0,1]){
 aloft(h,0);s.body=body;s.hold=true;if(inside)api.toggle()
 sail(12,inside?still:null);const top=s.v,lat=s.lat
 if(moves){assert(top>.95*highDrift(s)&&dot(s.vel,s.nose)>.999*top&&Math.abs(s.h-h)<1);sail(1,inside?still:null);assert(s.lat>lat)}
 else assert.equal(top,0)
 if(inside){assert.equal(api.status,moves?'DRIFTING':'HOVER');api.toggle();sail(1);assert.equal(!!s.v,!!moves)}
}
assert(highDrift({h:400000})<orbitalSpeed({body:0,h:400000}))
`)
run(assert,room)
console.log('Windows, walking, following camera, kept speed and high drift passed: '+Math.round(solid.length/45)+' triangles')
