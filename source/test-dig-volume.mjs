import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const src=readFileSync('public/forge.js','utf8')
const aim=Function('s','alpine','m',src.slice(src.indexOf(' function shovelRay('),src.indexOf(' // Explicit site preparation'))+
 'return shovelTarget("Dig",false)')
function pillar(){
 m.resetWorld()
 for(let x=-5;x<=4;x++)for(let y=-41;y<=-31;y++){
  if(x<=-2||x>=1||y<=-38||y>=-35)m.edit(x,y,-1200,34)
 }
}
for(let k=0;k<12;k++){
 pillar()
 const yaw=k*Math.PI/6,x=-.5-2.9*Math.sin(yaw),y=-36.5-2.9*Math.cos(yaw)
 const s={walk:true,feet:-12,yaw,tilt:0,jump:0}
 const rev=m.worldRevision()
 const t=aim(s,{local:()=>[x,y]},m)
 assert.equal(t.op,34,t.error)
 const op=[t.x,t.y,t.value,t.op]
 assert.equal(m.digVolume(...op),1,'only the remaining pillar is rock')
 const [a,b]=new Int32Array(m.memory.buffer,m.digSlices(),2)
 assert.deepEqual([a,b],[-1,-37])
 assert.equal(m.worldRevision(),rev)
 assert(m.edit(...op))
 assert.equal(m.digVolume(...op),0)
 assert(m.ceiling(-.5,-36.5,-12)>-9.36)
}
pillar()
// A thin ledge above knee height. There is no solid floor at the
// requested altitude. Only the ray through the ledge should hit.
m.edit(-1,-36,-1200,33)
m.edit(-1,-36,-1020,34)
const ray=z=>m.digRay(-.5,-39,z,0,1,0,4)
assert(!ray(-11.6)&&ray(-10.5)&&!ray(-10))
const roof=aim({walk:true,feet:-12,yaw:0,tilt:-1.46,jump:0},{local:()=>[-.5,-39]},m)
assert(roof.roof)
assert(m.edit(roof.x,roof.y,roof.value,roof.op))
assert(m.ceiling(-.5,-39,-12)>-9)
// The exact surface dab, including its rounded edge, must match the
// projection without applying any edits during repeated previews.
for(const op of [[0,-36,-35,32],[0,-36,0,23],[0,-36,0,24],[0,-36,0,25]]){
 m.resetWorld()
 const rev=m.worldRevision(),n=m.digSurface(...op)
 const plan=new Float32Array(m.memory.buffer,m.digSkin(),2*n*n).slice()
 assert(n>0&&m.worldRevision()===rev)
 assert(m.edit(...op))
 const r=(n-1)/2
 for(let k=0;k<n*n;k++)
  assert(Math.abs(m.terrainLevel(k%n-r,Math.floor(k/n)-r-36)-plan[2*k+1])<.001)
}
console.log('Twelve pillar angles, suspended rock, ceiling, no phantom cuts and exact brush volumes passed')
