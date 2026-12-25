// What a creature drawn from a record costs beside built-in ones: forty of
// each in the same places, walking, over the same frames.
//   node source/bench-casts.mjs [--wasm file]
import {readFileSync as read} from 'node:fs'
import {names} from './fauna-roster.mjs'
import '../public/cast-body.js'
const at=process.argv.indexOf('--wasm'),wasm=at<0?'public/earth3d.wasm':process.argv[at+1],things=JSON.parse(read('public/casts/dinosaurs.json')).things.filter(t=>t.body)
const m=new WebAssembly.Instance(new WebAssembly.Module(read(wasm))).exports,f=(p,n)=>new Float32Array(m.memory.buffer,p,n)
if(m.castRecipe)things.forEach((t,i)=>f(m.castRecipe(i),castBody.size).set(castBody.encode(t.body)))
m.prepare();m.bake();const c=f(m.config(),256),p=f(m.petBuffer(),16*48),sun=[.40,-.55,.73],n=40
c.set([0,-5,1.7,.65,0,0,1.6,1,0,0,0,0,1,0,1,0,0]);c[20]=c[128]=c[131]=c[132]=c[134]=1;c[144]=1;c[130]=n;c[145]=0
c.set([1,...sun,1,.45,...sun],170)
function run(type,k,frames){
 let corners=0;const t0=performance.now()
 for(let i=0;i<frames;i++){
  c[3]=2+i/60
  for(let j=0;j<n;j++){const d=6+j,a=(j*.618%1-.5)*1.1;p.set([j+1,0,type,d*Math.sin(a),d*Math.cos(a)-5,j,k,j+i*.06,.6,0,-3,0,0,0,-1,0],16*j)}
  m.render(320,240,0,0);corners+=m.herdEnd()
 }
 return [(performance.now()-t0)/frames,corners/frames]
}
const rows=[...['elk','grey-wolf','elephant','bison','komodo-dragon'].map(q=>[q,names.findIndex(o=>o.toLowerCase().replace(/[^a-z]+/g,'-')===q),1]),...m.castRecipe?things.map((t,i)=>[t.name,castBody.first+i,1]):[]].filter(r=>r[1]>=0)
c[130]=0;const [idle]=(run(1024,1,20),run(1024,1,120));c[130]=n
for(const [,t,k] of rows)run(t,k,20)
const best=new Map();for(let r=0;r<5;r++)for(const [name,t,k] of rows){const q=run(t,k,60),b=best.get(name);if(!b||q[0]<b[0])best.set(name,q)}
for(const [name,[ms,corners]] of best)console.log(name.padEnd(22),((ms-idle)/n*1000).toFixed(0).padStart(5)+' µs each',Math.round(corners/n).toString().padStart(6)+' corners each')
