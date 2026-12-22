import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/earth3d.wasm'))).exports
m.prepare();m.bake()
function reset(){m.liveFlow(0);m.clearFlood();m.resetWorld();m.liveFlow(1)}
function close(a,b,t=.002){assert(Math.abs(a-b)<t,[a,b,t])}
const advance=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
for(const [x,y,v] of [[400,138,80],[400,138,140],[400,195,140]]){
 reset()
 assert(m.edit(x,y,500,31))
 assert(m.pourWater(x,y,v))
 advance(105)
 const z=5
 // Excavate a roofed tunnel and leave one solid block under the lake.
 for(let u=0;u<=15;u++)for(let h=z-7;h<=z-5;h++)assert(m.edit(x+u,y,h,0))
 for(let h=z-4;h<=z-2;h++)assert(m.edit(x,y,h,0))
 advance(1)
 const gauge=()=>m.caveWater(x+4.5,y+.5,z-6)
 assert(gauge()<-1e6)
 const head=m.floodAt(x-1,y)
 assert(head>.4)
 m.watchOutlet(x-1,y,1)
 assert(m.edit(x,y,z-1,0))
 m.flowStep(1/30)
 // Meter one of the four sectors of the one-metre mouth.
 const measured=m.outletVolume()*4*30
 console.log({x,y,head,measured})
 close(measured,.62*Math.sqrt(19.62*head),.025)
 assert(m.terrainLevel(x,y)<z)
 advance(10)
 assert(gauge()>z-7)
 assert(m.floodAt(x-1,y)<head)
 close(m.floodVolume(),v,.01)
 assert.equal(m.floodOut(),0)
 assert.equal(m.floodLimited(),0)
}
reset()
const sites=Function(readFileSync('public/sandbox.js','utf8')+';return fieldExperiments')()(m)
const yard=sites.find(e=>e.id==='pressure')
yard.setup()
const data=new Float32Array(m.memory.buffer,m.stationData(),128)
const [mode,x,y,z,n]=data
assert.equal(mode,3)
close(m.ceiling(x,y+2,z),z+2.37)
close(m.footing(x+1.9,y-5,z+2),z+1.25)
for(let i=0;i<n;i++){
 const k=8+8*data[5]
 yard.run()
 close(data[k+2],Math.sqrt(19.62*data[k]))
 close(data[k+7],.62*Math.PI*data[k+3]**2/4*data[k+2],.00001)
 yard.cycle()
}
yard.tick(.25)
const before=data.slice()
yard.resetOne()
for(let i=0;i<n;i++){
 const k=8+8*i
 if(i===data[5]){assert.equal(data[k],data[k+5]);assert.equal(data[k+1],0);continue}
 assert.deepEqual(data.slice(k,k+8),before.slice(k,k+8))
}
yard.run()
for(let t=0;t<2000;t++){
 yard.tick(.25)
 for(let i=0;i<n;i++){
  const k=8+8*i
  close(data[k]*4+data[k+1]*14.4,data[k+5]*4,.00001)
  assert(data[k]>=0&&data[k+1]<1.4)
 }
}
for(let i=0;i<n;i++)assert.equal(data[8+8*i],0)
console.log('Five reservoirs drained into their own collectors')
