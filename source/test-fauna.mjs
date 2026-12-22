import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1);m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256),slots=new Float32Array(m.memory.buffer,m.petBuffer(),4096*16)
const info=Function(read('public/wild.js','utf8')+';return {species,wildlife}')()
assert.equal(info.species.length,144)
const frame=(x,y,yaw,pitch,climate=1,feet=m.elevation(x,y),shot='')=>{
 const a=Math.sin(yaw),b=Math.cos(yaw),u=Math.sin(pitch),v=Math.cos(pitch)
 c.set([x,y,1.72,13,climate===3||climate===6||climate===7?1:0,climate>2?.48:0,1.235,b,-a,0,a*u,b*u,v,a*v,b*v,-u,0])
 c[20]=1;c[21]=feet;c[131]=1;c.set([climate,117,x+32,y+90,0],134)
 const photos=shot&&process.argv.includes('--photos')
 m.render(768,432,+!photos,0)
 if(photos){
  const data=new Uint8Array(m.memory.buffer,m.framebuffer(),768*432*4)
  execFileSync('convert',['-size','768x432','-depth','8','rgba:-','-alpha','off',shot==='lagoon'?'public/reserve9.webp':'/tmp/'+shot+'.jpg'],{input:data})
 }
}
frame(7200,0,0,.12,1,undefined,'lagoon')
const types=Array.from({length:m.itemCount()},(_,i)=>new Uint32Array(m.memory.buffer,m.itemBuffer()+32*i,2)[1])
assert(types.includes(31)&&types.includes(27))
console.log('Lagoon species in view',new Set(types).size)
frame(0,0,0,-.163,6,0,'tornado')
assert(c[141]>0)
frame(0,0,0,-.163,5,0,'dust')
frame(.5,35,0,-.05,3,1,'house')
assert(m.covered(.5,35,2.72))
assert(c[142]>0)
assert(!m.covered(.5,35,22))
m.edit(0,5,5,2);assert(m.covered(.5,5.5,1.7))
m.edit(0,5,5,0);assert(!m.covered(.5,5.5,1.7))
console.log('Storm passes, manor roof, built roof and reopening passed')
c[130]=110
for(let i=0;i<110;i++)slots.set([i+1,0,i+27,(i%11-5)*2,11+Math.floor(i/11)*2,0,info.wildlife[i][2],.43,1,0xff0033,-1],i*16)
frame(0,0,0,0)
assert.equal(slots.filter((v,i)=>i<110*16&&i%16===15&&v===1).length,110)
console.log('110 new animal rigs in one scene',m.triangles())
