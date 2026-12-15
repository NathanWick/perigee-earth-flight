import assert from 'node:assert/strict'
import {readFileSync as read,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const lib=['physics','universe','alpine','reserves'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {reserves,local,reservePoint,view,fly,board,range}=Function('wasm','config0',lib.split("$('travelButton').onclick")[0].replace('let m,config,nHull','let m=wasm,config=config0,nHull')+
 ';return {reserves,local:alpine.local,reservePoint,view,fly,board,range:surfaceDelta}') (m,c)
const photos=process.argv.includes('--photos')
let combined=0
for(let i=0;i<reserves.length;i++){
 const q=reservePoint(i),p=view(q),[x,y]=local(q)
 assert.equal(m.region(x,y),i)
 assert(m.shoreDistance(x,y)>0,'water at '+i)
 assert(range(q,q.ship.lat,q.ship.lon)[2]<17)
 const slope=Math.atan((m.elevation(x+12*Math.sin(q.yaw),y+12*Math.cos(q.yaw))-m.elevation(x,y))/12)
 let bits=0,seen=new Uint32Array(5)
 for(const time of [0,13,49,1817]){
  c.set([x,y,p.h,time,0,0,p.fov,...p.basis.flat(),0])
  c[20]=1;c[21]=m.elevation(x,y)
  bits|=m.render(768,432,1,0)
  new Uint32Array(m.memory.buffer,m.discoveries(),5).forEach((v,j)=>seen[j]|=v)
  assert(m.triangles()>200&&m.triangles()<333333)
  if(time===13){
   console.log(reserves[i][0],x.toFixed(0),y.toFixed(0),'slope',slope.toFixed(2),'z',c[21].toFixed(2),m.triangles(),'triangles')
   if(photos){
    m.render(768,432,0,0)
    const frame=new Uint8Array(m.memory.buffer,m.framebuffer(),768*432*4)
    execFileSync('convert',['-size','768x432','-depth','8','rgba:-','-alpha','off','-resize','480x270','-quality','88','public/reserve'+i+'.webp'],{input:frame})
   }
  }
 }
 console.log('Survey',reserves[i][6].map(n=>(n<27?bits:seen[n>>5])&(1<<(n%32))?n:'-').join(','))
 combined|=bits
 fly(q,1,{forward:1});assert(q.v>0&&Number.isFinite(q.lat))
 board(q);assert(!q.walk&&q.landed)
}
assert(combined&(1<<13));assert(combined&(1<<17));assert(combined&(1<<23))
assert(m.terrainLevel(-3490,0)-m.terrainLevel(-3600,0)>70)
assert(m.terrainLevel(42,3600)-m.terrainLevel(0,3600)>36)
assert(m.terrainLevel(-3560,3600)-m.terrainLevel(-3600,3600)>26)
console.log('Ten destinations, walking, boarding, survey, canyon and ravines passed')
