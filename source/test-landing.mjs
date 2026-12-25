import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256),g=new Float32Array(m.memory.buffer,m.gearData(),12)
const model=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),model.length).set(model)
function render(x,y,alt,mode,renderer){
 c.set([x,y-17,alt+1.8,4,0,-1,1.1,1,0,0,0,0,1,0,1,0,mode,0,17,0,1,m.terrainLevel(x,y),alt])
 c[128]=c[131]=c[144]=1
 c.set([0,.01,17,1,0,0,0,0,1,0,1,0],100)
 g.fill(NaN)
 m.render(480,300,renderer,model.length/16)
}
for(const h of [112,59,27,8]){
 render(0,0,h,2,1)
 assert(g[3]===g[11])
 if(h>90)assert(g[3]===0&&g[7]===0)
 else if(h>10)assert(g[3]>g[7]&&g[3]<1&&g[7]>0)
 else assert(g[3]===1&&g[7]===1)
}
for(const [mode,gpu] of [[1,0],[1,1],[1,2],[2,1],[2,0]]){
 for(const [x,y] of [[0,0],[-978,649],[110,820]]){
  render(x,y,0,mode,gpu)
  for(let k=0;k<12;k+=4){
   assert.equal(g[k+3],1)
   assert(Math.abs(g[k+2]-m.drawHeight(g[k],g[k+1]))<.008)
  }
  if(x===-978)assert(Math.abs(g[2]-g[10])>.2)
 }
}
console.log('Staggered extension and three independent contacts verified on flat and sloping mesh in parked, streamed and chase views')
const src=n=>read('public/'+n+'.js','utf8'),flight=src('flight')
Function('assert',src('matter')+'\n'+src('physics')+'\n'+src('universe')+'\n'+flight.slice(flight.indexOf('let dustCloud'),flight.indexOf('function draw(){'))+`
 const s=home();board(s);s.landed=false;s.h=3
 let water=0,dots=0
 const W=1280,H=720,alpine={hydro:()=>({waterDepth:()=>water,terrainLevel:()=>0}),local:()=>[0,0],height:()=>0}
 const ctx={save(){},restore(){},drawImage(...p){assert(p.slice(1).every(Number.isFinite));dots++},fillRect(){dots++}}
 dustCloud={}
 const draw=()=>{dots=0;landingDust(mountView(s,false,W/H));return dots}
 assert(draw()>0)
 water=1;assert.equal(draw(),0);water=0
 touchDown(s);assert(draw()>0)
 s.time+=1.6;assert(draw()>0);s.time+=.9;assert.equal(draw(),0)
 console.log('Projected dust visible on approach, suppressed over water, settled after contact')
`)(assert)
