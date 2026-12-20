// Sample the grass/brush VBO, not just the harvest query. On the old
// row budget a plant 6 m away could be invisible from only one side.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const ranges=new Int32Array(m.memory.buffer,m.batches(),12)
function plant(x,y,layer){
 const v=new Float32Array(m.memory.buffer,m.brushNear(x,y),513)
 for(let i=1;i<=v[0]*8;i+=8){
  if(v[i+2]===layer&&!v[i+7]&&v[i+6]>.63)return v.slice(i+3,i+7)
 }
 assert.fail('Missing fixture brush at '+[x,y])
}
function count([a,b,ground,size],sign,d,quality,winter){
 const y=b-sign*d,z=m.walkHeight(a,y)
 c.set([a,y,1.72,c[3]+1,0,-1,1.235,sign,0,0,0,0,1,0,sign,0,0])
 c[128]=1;c[131]=+!winter;c[144]=quality;c[20]=1;c[21]=z
 c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
 m.render(960,540,2,0)
 const [start,n]=ranges.slice(10)
 assert(start>=0&&n>0)
 const data=new Float32Array(m.memory.buffer,m.geometry()+16*start,n*4)
 let hits=0
 for(let i=0;i<data.length;i+=4){
  if(Math.abs(data[i])<.7*size&&Math.abs(data[i+2]-d)<.7*size&&
     data[i+1]+1.72+z>ground+.27*size)hits++
 }
 return hits
}
for(const target of [plant(40,165,0),plant(-75,20,0),plant(100,-110,1)]){
 for(const winter of [true,false])for(const quality of [0,2])for(const sign of [-1,1]){
  for(const d of [12,9,6]){
   const hits=count(target,sign,d,quality,winter)
   assert(hits>35,'Invisible brush '+[...target,sign,d,quality,winter,hits])
  }
 }
}
console.log('Nearby brush persists from both directions, in snow, on grass and at lower detail')
