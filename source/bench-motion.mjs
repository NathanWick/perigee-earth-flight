// Controlled CPU replay. Includes Wasm generation + mesh welding on the
// WebGL path, or the actual CPU raster. No DOM, compositor or GPU time.
import {readFileSync as read} from 'node:fs'
import {performance} from 'node:perf_hooks'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage();m.seedPark?.()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const spans=new Int32Array(m.memory.buffer,m.batches(),12)
const hull=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
c[20]=c[128]=1;c[248]=2;c.set([1,.4,.3,.86,1,.47,.4,.3,.86],170)
for(const hw of [2,0])for(const storm of [1,6]){
 const times=[]
 let triangles=0
 for(let i=0;i<190;i++){
  const t=i/60,a=.45*Math.sin(t*1.8),u=Math.cos(a),v=Math.sin(a),y=t*4
  c.set([0,y,1.72,t,storm===6?.84:0,storm===6?.4:-1,1.235,u,-v,0,0,0,1,v,u,0,1,14.8,5.45-y,-.42])
  c[21]=m.terrainLevel(0,y);c[129]=4;c[244]=5;c.set([storm,0,3,120,0],134)
  const start=performance.now()
  m.render(576,324,hw,hull.length/16)
  if(hw)for(let j=0;j<12;j+=2)if(spans[j]>=0&&spans[j+1])m.weld(spans[j],spans[j+1],0)
  if(i>=40){times.push(performance.now()-start);triangles+=m.triangles()}
 }
 times.sort((a,b)=>a-b)
 console.log(hw?'WebGL prep':'Software',storm===6?'Tornado':'Clear','mean',(times.reduce((a,b)=>a+b)/150).toFixed(2),'ms p95',times[142].toFixed(2),'ms tris',Math.round(triangles/150))
}
