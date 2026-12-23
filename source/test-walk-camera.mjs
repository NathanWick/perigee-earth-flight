// Replay the gameplay tick, including the post-physics step and final view,
// against the same height field used for the surface renderer.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const js=name=>read('public/'+name+'.js','utf8')
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake();wasm.seedVillage()
const values=new Float32Array(wasm.memory.buffer,wasm.config(),256)
function part(file,a,b){
 const text=js(file),start=text.indexOf(a),end=text.indexOf(b,start)
 assert(start>=0&&end>start)
 return text.slice(start,end)
}
const game=Function('wasm','values',[
 js('physics'),js('universe'),part('reserves','const reserves=', 'function visitReserve'),
 js('alpine').replace('let m,config,nHull','let m=wasm,config=values,nHull'),
 'const fieldcraft={},liveWorld={on(){}}',js('inertia'),
 part('expedition','function walkInput()', 'function wings()'),
 part('flight','function navInput()', 'function flightKey('),
 part('flight','function flightView()', 'function drawMobile('),
 part('flight','function tick(t,early=', 'let currentSound'),
 `const pad={poll(){},display(){},mixInput(){}},forge={enabled:false,active:()=>false}
 let s,keys,joyX=0,joyY=0,now=0,lastTime=0,lastHUD=0,paused=false,flightTap=null,footTap=null,gpuRender=true,camera
 function draw(){camera=flightView()}
 function reportFrame(){} function displays(){} function notify(){} function updateAudio(){}
 skyRules.calm=true
 return {start(i,x,y){s=reservePoint(i);displace(s,x,y);return s},
 frame(k,dt,stick=0){keys=k;joyY=stick;tick(now+=dt);return camera},
 at:alpine.local}`
].join('\n'))(wasm,values)
let worst=0
const run=(name,i,y,keys,seconds,hz=60,stick=0)=>{
 const s=game.start(i,0,y)
 const first=game.frame({},1000/hz),start=game.at(s)
 let lo=0,hi=0
 for(let j=0;j<(seconds+1)*hz;j++){
  const held=j<seconds*hz
  const p=game.frame(held?keys:{},1000/hz,held?stick:0)
  const deg=(p.pitch-first.pitch)*180/Math.PI
  lo=Math.min(lo,deg);hi=Math.max(hi,deg)
  worst=Math.max(worst,Math.abs(deg))
  assert.equal(p.fov,first.fov)
  assert.equal(p.roll,first.roll)
  assert.equal(p.yaw,first.yaw)
  assert(Math.abs(p.basis[2][2]+Math.sin(p.pitch))<1e-9)
 }
 const [x,z]=game.at(s)
 assert(Math.hypot(x-start[0],z-start[1])>.4,name+' did not move')
 console.log(name,'pitch change in degrees',lo.toFixed(2),hi.toFixed(2))
 return s
}
// The direct route from the green now hits scenery before the mountain.
// Start on the open final grade to exercise the summit trigger.
assert(run('Summit approach',0,1505,{KeyW:true,ShiftLeft:true},9).summit)
run('Hillside walk',0,1040,{KeyW:true},2,144)
run('Canyon edge',1,0,{KeyW:true},2,30)
run('Downhill stick',0,1040,{},2,90,1)
run('Reverse and strafe',0,1110,{KeyS:true,KeyA:true},1,120)
assert(worst<1e-8,'locomotion rotated the camera')

const s=game.start(0,0,0),forward={KeyW:true}
const gait=Array.from({length:72},()=>game.frame(forward,1000/60).h-1.72)
assert(Math.max(...gait)>.01&&Math.min(...gait)<-.01)
assert(gait.every(d=>Math.abs(d)<.015))
s.third=true
for(let i=0;i<12;i++)assert.equal(game.frame(forward,1000/60).h,1.72)
s.third=false
const before=s.tilt
for(let i=0;i<12;i++)game.frame({...forward,ArrowDown:true},1000/60)
const aim=s.tilt
assert(aim>before+.3)
assert.equal(game.frame(forward,1000/60).pitch,aim)
s.tilt-=.27 // Mouse look between simulation steps
s.lens=.67
const zoomed=game.frame(forward,1)
assert.equal(zoomed.pitch,s.tilt)
assert.equal(zoomed.fov,1.235*s.lens)
s.scoped=true;s.jv=5.6
let high=0
for(let i=0;i<120;i++){
 const p=game.frame(i<50?forward:{},1000/60)
 assert.equal(p.pitch,s.tilt)
 assert.equal(p.fov,zoomed.fov/6)
 high=Math.max(high,p.h)
}
assert(high>3&&s.jump===0)
console.log('Subtle vertical-only gait on flat ground, manual aim, lens, scope, jump and landing passed')

// The input and view clamps must agree. A smaller view clamp leaves the
// pilot looking above their feet even as actions aim straight down.
s.scoped=false
for(let i=0;i<90;i++)game.frame({ArrowDown:true},1000/60)
const down=game.frame({},1000/60)
assert.equal(down.pitch,s.tilt)
assert(down.basis[2][2]<-.999)
assert.equal(down.fov,zoomed.fov)
console.log('Full downward look preserves the aim ray and chosen lens')
