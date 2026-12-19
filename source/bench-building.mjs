// Replay the same active construction site with an optional baseline WASM file.
// Includes CPU geometry and welding for WebGL. Excludes GPU and browser time.
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
import {gunzipSync} from 'node:zlib'
new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
const net=gunzipSync(read('public/drainage.bin'))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
m.bake();m.seedVillage()
m.liveFlow(1)
const c=new Float32Array(m.memory.buffer,m.config(),256),batch=new Int32Array(m.memory.buffer,m.batches(),12)
const stems=new Float32Array(m.memory.buffer,m.stemData(),256*16)
c[128]=c[20]=1;c[131]=1;c[170]=c[174]=1;c[173]=.89;c[178]=.89
let t=0
for(const moving of [true,false]){
 const ms=[],hits=new Int32Array(6),passes=new Float64Array(12)
 let missing=0
 for(let j=-4;j<80;j++){
  const angle=.25*Math.sin(j*.02),u=Math.cos(angle),v=Math.sin(angle)
  c.set([0,-34,1.72,t+=1/60,0,0,1.235,u,-v,0,0,0,1,v,u,0,0])
  c[21]=0
  for(let i=0;i<144;i++){
   const x=(Math.floor(i/8)%6-3)*3,y=Math.floor(i/48)*4-30,z=.18+i%8*.36+(moving&&i===143?Math.sin(t)*.35:0)
   stems.set([x,y,z,x+3,y,z,.18,0x70432a,4],i*16)
  }
  let start=performance.now(),p=start
  const lap=n=>{const q=performance.now();if(j>=0)passes[n]+=q-p;p=q}
  m.stemSize(144,+moving)
  let n=m.prepareFrame(960,540,2,0)
  lap(10)
  for(let i=0;i<10;i++){
   const end=m.visualPass(i)
   if(i===8&&end===n)missing++
   n=end;lap(i)
  }
  m.finishFrame()
  for(let i=0;i<6;i++)if(batch[2*i]>=0){if(j>=0)hits[i]++;m.weld(batch[2*i],batch[2*i+1],0)}
  lap(11)
  if(j>=0)ms.push(p-start)
 }
 ms.sort((a,b)=>a-b)
 console.log(moving?'moving':'stable','avg', (ms.reduce((a,b)=>a+b)/80).toFixed(2),'p95',ms[76].toFixed(2),'refreshes',hits.join(','),'missing',missing,'passes',Array.from(passes,x=>(x/80).toFixed(2)).join(','))
}
