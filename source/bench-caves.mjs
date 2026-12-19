// CPU world preparation only. Run from the project root with an optional WASM path.
// Rotate a fixed camera with level 2 tornado weather. Exclude three warm-up frames.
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
c[128]=c[20]=1;c[144]=0;c[134]=6;c[136]=30;c[137]=120;c[244]=2;c[170]=c[174]=1;c[173]=.89;c[178]=.89
let t=1
function scene(name,x,y,z){
 const hits=new Int32Array(6),verts=new Int32Array(6),all=[]
 console.log('site',name,x,y,z,m.ceiling(x,y,z),m.terrainLevel(x,y))
 for(let j=-3;j<72;j++){
  const a=j*.082,s=Math.sin(a),f=Math.cos(a),b=.7*Math.sin(j*.113),u=Math.cos(b),v=Math.sin(b)
  c.set([x,y,1.72,t+=1/30,.42,.3,1.19,f,-s,0,v*s,v*f,u,s*u,f*u,-v,0])
  c[21]=z;c[136]=x+145;c[137]=y+48
  const start=performance.now()
  m.prepareFrame(824,480,2,0)
  const took=performance.now()-start
  if(j>=0){
   all.push(took)
   for(let i=0;i<6;i++)if(batch[2*i]>=0){hits[i]++;verts[i]+=batch[2*i+1]/3}
  }
  for(let i=0;i<10;i++)m.visualPass(i)
  m.finishFrame?.()
 }
 all.sort((a,b)=>a-b)
 console.log(name,'ms avg,p95,max',...[all.reduce((s,a)=>s+a)/all.length,all[Math.floor(all.length*.95)],all.at(-1)].map(n=>n.toFixed(2)),'refreshes',hits.join(','),'tris',verts.map((v,i)=>v/(hits[i]||1)).join(','),'rock faces',m.rockUsage(1))
}
scene('great',18153588,-720151,16.71)
scene('gallery',-131073,107,37.19)
scene('portal',-131072,5,m.footing(-131072,5,75))
scene('village',0,-34,0)
