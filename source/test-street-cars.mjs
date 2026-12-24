// The cars at the kerb are real ones: get in, drive off, leave it elsewhere.
// The street keeps the empty place, and the world the car, through a reload.
import assert from 'node:assert/strict'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,forge,buggy,collapse,at,run}=lib,city=lib.civic.city
globalThis.metro=city
const {bodies,styles,pack}=motorcar
// The table in the page is the one in the engine.
bodies.forEach((b,i)=>{
 const q=new Float32Array(m.memory.buffer,m.motorSpec(i),7),own=[b.half,b.wide,b.high,b.front,b.rear,b.tyre,b.sill]
 own.forEach((n,k)=>assert(Math.abs(n-q[k])<1e-5,styles[i]+' differs in '+k))
})
assert.equal(pack(0,0),0)

// One car of every kind that is parked in the first streets.
const found=new Map()
for(let i=0;i<14&&found.size<8;i++)for(let j=0;j<14;j++)for(const t of city.things(i,j)){
 if(kinds.street[t.what].id!=='car'||t.state>=0)continue
 const p=m.metroCar(t.x,t.y);assert(p,'a car without a body')
 const [x,y,z,h]=new Float32Array(m.memory.buffer,p,4),[tint,trim]=new Uint32Array(m.memory.buffer,p+16,2),style=new Int32Array(m.memory.buffer,p+24,1)[0]
 if(!found.has(style))found.set(style,{t,x,y,z,h,tint,trim,style})
}
assert.equal(found.size,8,'parked: '+[...found.keys()])
const dt=1/120,step=(n,input={})=>{for(let k=0;k<n;k++){s.time+=dt;if(s.rover)buggy.drive(s,dt,input);buggy.coast(dt)}}
s.time=1
let fleet=0
for(const c of [...found.values()].sort((a,b)=>a.style-b.style)){
 const spec=buggy.specs[styles[c.style]],name=styles[c.style]
 // Beside the door, on foot.
 const side=[Math.cos(c.h),Math.sin(c.h)],reach=spec.width+.6
 let q
 for(const k of [-1,1]){
  at(c.x+k*side[0]*reach,c.y+k*side[1]*reach,Math.atan2(-k*side[0],-k*side[1]),c.z);s.tilt=-.3
  q=buggy.nearby();if(q?.rover.kind===name)break
 }
 assert.equal(q?.rover.kind,name,'nothing to get into: '+name)
 const edits=forge.history().length
 assert(!buggy.cars().length||fleet,'a parked car is drawn twice')
 assert(buggy.board(q));fleet++
 assert.equal(forge.history().length,edits+1);assert.equal(forge.history().at(-1).op[3],4);assert(forge.history().at(-1).op[0].startsWith('ca50ffca'),'marked as driven off')
 assert.equal(m.metroCar(c.t.x,c.t.y),0,'it still stands at the kerb')
 assert(!collapse.nearby(c.x,c.y,.5).some(t=>t.state<0&&t.x===c.t.x&&t.y===c.t.y))
 const shown=buggy.cars().at(-1)
 assert(Math.hypot(shown.x-c.x,shown.y-c.y)<.05&&Math.abs(shown.z-c.z)<.12,'it jumped '+[shown.x-c.x,shown.y-c.y,shown.z-c.z])
 assert(Math.abs(Math.sin(shown.yaw+c.h))<.01,'it turned')
 assert.equal(shown.colour,c.tint&0xffffff);assert.equal(shown.trim,c.trim&0xffffff);assert.equal(shown.trim>>>16,1)
 // It stands still, then pulls away.
 step(120);assert(s.v<.05&&Math.abs(s.rover.z-c.z)<.12&&!s.rover.toppled,name+' does not rest: '+[s.v,s.rover.z-c.z])
 const from=lib.local(),drive=(n,input)=>{let top=0,off=0;for(let k=0;k<n;k++){step(1,input);top=Math.max(top,s.v);off=Math.max(off,Math.abs(s.rover.z-Math.min(...s.rover.h)))}return [top,off]}
 const [top,off]=drive(240,{forward:1}),z0=lib.local()
 assert(top>2&&!s.rover.toppled,name+' does not drive: '+top)
 assert(off<.3,name+' floats '+off)
 drive(360,{forward:-1,handbrake:1});step(200,{handbrake:1})
 assert(s.v<.3,name+' does not stop '+s.v)
 const paint=s.rover.paint,trim=s.rover.trim,rows=structuredClone(buggy.snapshot())
 // Undo must not put a second one back at the kerb.
 forge.undo('remove');assert.equal(m.metroCar(c.t.x,c.t.y),0,'undo made two of it')
 // A reload: the same place, body and paint, and the driver at the wheel.
 forge.resetExperiment()
 assert.equal(m.metroCar(c.t.x,c.t.y),0,'the reload put it back at the kerb')
 delete s.rover;buggy.restore(JSON.parse(JSON.stringify(rows)),true)
 assert.equal(s.rover?.kind,name);assert.equal(s.rover.paint,paint);assert.equal(s.rover.trim,trim);assert(!s.rover.toppled&&s.rover.pitchAngle===0)
 assert.deepEqual(buggy.snapshot(),rows)
 // To a build from before this one it is a truck.
 assert.equal(rows.at(-1)[0],'buggy');assert.equal(rows.at(-1).length,45)
 buggy.toggle();assert(!s.rover);step(60)
 assert(buggy.cars().some(q=>q.style===c.style&&q.colour===paint),'it is not drawn where it was left')
}
assert.equal(buggy.cars().length,8);assert.equal(buggy.bodies(...lib.local(),1e5).filter(o=>o.rig).length>=8,true)
