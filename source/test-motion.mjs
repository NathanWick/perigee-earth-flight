import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const scripts=['physics','universe','inertia'].map(f=>read('public/'+f+'.js','utf8')).join('\n')
Function('assert',`
let area=7,water=20,s,handler
const alpine={height:()=>0,region:()=>area,shore:()=>water,local:()=>[0,0]}
const liveWorld={now:()=>s.time,on(k,f){handler=f},post(data){handler(data,{time:s.time,age:0})}}
function notify(){}
`+scripts+`
s=home()
let events=0
for(let i=0;i<100;i++){
 const t=i*440+180
 water=20;area=7
 if(naturalStorm(s,t)===5)events++
 area=0;assert.notEqual(naturalStorm(s,t),5)
 area=1;water=0;assert.notEqual(naturalStorm(s,t),5)
}
assert(events>0&&events<=25)
for(let i=1;i<=5;i++){
 motionFx.trigger(s,i);s.time+=.75;motionFx.update(s,.04)
 assert.equal(motionFx.level,i);assert(motionFx.ground>0)
 motionFx.trigger(s,0);motionFx.update(s,.04);assert.equal(motionFx.level,0)
}
s=home();board(s);s.landed=false
for(const h of [180000,75000,46000,21000,14000,4700,650]){
 setGeo(s,s.lat,s.lon,s.yaw,h);s.v=1350;s.vel=mul(unit(s.pos),-s.v)
 for(let i=0;i<45;i++){
  motionFx.update(s,1/60)
  const p=motionFx.camera(s,mountView(s,false,1.6))
  for(const mat of [p.basis,p.sky,p.mountPose.body]){
   for(let j=0;j<3;j++){
    assert(Math.abs(dot(mat[j],mat[j])-1)<.0001)
    assert(Math.abs(dot(mat[j],mat[(j+1)%3]))<.0001)
   }
  }
 }
 if(h===180000)assert.equal(motionFx.air,0)
 if(h<30000)assert(motionFx.air>.3)
}
console.log('Dry haboobs over 100 cycles',events,'quake levels 1–5, orthonormal camera and hull through descent passed')
`)(assert)
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
c.set([0,0,1.72,8,.5,.3,1.235,1,0,0,0,0,1,0,1,0,0])
c[20]=c[128]=1;c[21]=m.terrainLevel(0,0)
c.set([1,.4,.3,.86,1,.47,.4,.3,.86],170)
c[244]=4;c.set([6,0,3,120,0],134)
m.quake(.73,1.3)
const img=new Uint8Array(m.memory.buffer,m.framebuffer(),384*216*4)
for(const hand of [1,2,3,4,5,6]){
 c[248]=hand;c[182]=+(hand===1);c[180]=+(hand===4);c[181]=c[249]=.31
 m.render(384,216,0,0)
 const regular=Buffer.from(img)
 let a=m.prepareFrame(384,216,0,0)
 for(let i=0;i<10;i++){
  const b=m.visualPass(i)
  if([4,5,9].includes(i))assert(b>a,'empty pass '+i)
  m.rasterPass(a,b);a=b
 }
 m.finishFrame()
 assert(regular.equals(img),'profiler changed framebuffer for hand '+hand)
}
console.log('All six held item frames match with and without split software profiling during a tornado and quake')
// Project the real hand vertices, including the blade faces. Follow a
// sample at the cutting edge and the middle of the sword's striking span.
c[180]=0;c[134]=1;c[129]=0;c[3]=0;m.quake(0,0)
for(const hand of [1,2]){
 c[248]=hand;c[182]=+(hand===1)
 const hit=hand===1?.218/.502:.164/.49
 function pose(t){
  c[181]=c[249]=t
  const a=m.prepareFrame(640,360,1,0),b=m.visualPass(9)
  const v=new Float32Array(m.memory.buffer,m.geometry()+16*a,4*(b-a))
  const pts=[]
  for(let i=0;i<v.length;i+=4){
   const x=v[i],y=v[i+1],z=v[i+2]
   if(z>.2)pts.push({x:x/z,y:y/z,z})
  }
  m.finishFrame()
  return pts
 }
 const rest=pose(0),wind=pose(hit*.49),contact=pose(hit),after=pose(hit+.17),settled=pose(1)
 const top=pts=>pts.reduce((p,q)=>q.y>p.y?q:p)
 const center=pts=>pts.reduce((p,q)=>Math.hypot(q.x,q.y)<Math.hypot(p.x,p.y)?q:p)
 assert(top(rest).x>.33,'blade veers left at rest')
 assert(top(rest).y<.6175,'idle tip clipped')
 assert(top(wind).y>top(rest).y,'wind up')
 assert(top(after).y<0,'follow-through must pass below reticle')
 assert.deepEqual(top(rest),top(settled))
 const p=center(contact)
 console.log('Reticle-nearest vertex at contact',hand,p)
 assert(Math.abs(p.x)<.14&&Math.abs(p.y)<.16)
}
// A burst of inputs during a missed callback triggers at most one wake.
// Check the live code in isolation with a virtual browser clock.
const flight=read('public/flight.js','utf8')
Function('assert',`
const window={addEventListener(){}},document={hidden:false}
let now=0,next=0,late,started=true,paused=false,panel='',lastTime=0,events=[]
const performance={now:()=>now}
function setTimeout(fn,delay){late=fn;next=now+delay;return 1}
function clearTimeout(){late=null}
function samplePlay(){}
function requestAnimationFrame(){}
function tick(t,early=false){assert(t>lastTime);lastTime=t;events.push([t,early])}
`+flight.slice(flight.indexOf('let wakeTimer='),flight.indexOf('function tick(t,early'))+`
const key={type:'keydown'}
now=10;wakeForControl(key);loop(16)
assert(!late)
now=19;wakeForControl(key);wakeForControl(key)
now=next;late();late=null
now=100;wakeForControl(key);assert(!late)
loop(50);loop(115)
now=200;wakeForControl(key);paused=true;late()
assert.deepEqual(events,[[16,false],[51,true],[115,false]])
console.log('Stalled control wake, normal RAF, event coalescing and pause passed')
`)(assert)
