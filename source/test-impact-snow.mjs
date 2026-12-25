// Actual atmosphere deposits, replay and both native render paths. Only
// temperature is controlled, so a cold day alone cannot heal an impact.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const [x,y]=[200,140],r=30
const c=new Float32Array(m.memory.buffer,m.config(),256)
const blue=p=>p>>>16&255
const ground=()=>blue(m.studioPixel(x,y)),map=()=>blue(m.mapRegional(x,y))
const token='c1'.repeat(16)
const god=readFileSync('public/god.js','utf8')
const atlas=Function('alpine','forge',god.slice(god.indexOf(' let nextHealing='),god.indexOf(' // Draw only transient'))+';return surface')(
 {hydro:()=>m},{history:()=>[{op:stamp}]})
const stamp=[token,x,y,r,44]
const files=new Map()
let temperature=-8
const state={worldClimate:{at:()=>({temperature})},localStorage:{
 getItem:key=>files.get(key),setItem:(key,value)=>files.set(key,value)
}}
const load=()=>Function('globalThis','skyRules',readFileSync('public/matter.js','utf8')+'\n'+readFileSync('public/layers.js','utf8')+'\n'+readFileSync('public/atmosphere.js','utf8')+';return globalThis.atmosphere')(state,{calm:true})
let air=load()
function snow(){
 let u=x,v=y
 for(let j=0;j<8;j++){
  const [a,b]=air.wind(u,v)
  u=x-264*a;v=y-264*b
 }
 air.emit('tornado',u,v,0,860,5)
 air.step(264,null,m)
}
function strike(live){
 assert(m.edit(x,y,r,44))
 air.impactSnow(m,token,x,y,r,live)
}
function mesh(){
 c.set([x,y,20,12,0,-1,1.2,1,0,0,0,1,0,0,0,-1,0])
 c[20]=c[128]=1;c[21]=m.terrainLevel(x,y)
 m.prepareFrame(480,320,2,0)
 const [offset,n]=new Int32Array(m.memory.buffer,m.batches()+8,2)
 assert(offset>=0&&n>0,'retained land did not refresh')
 const vertices=new Float32Array(m.memory.buffer,m.geometry()+offset*16,n*4)
 const ink=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length)
 let sum=0,count=0
 for(let i=0;i<vertices.length;i+=4)if(Math.abs(vertices[i])<3&&Math.abs(vertices[i+1])<3){
  sum+=blue(ink[i+3]);count++
 }
 assert(count)
 return sum/count
}
snow()
const before=m.snowDepth(x,y)
assert(before>.035)
const clean=mesh(),outside=m.studioPixel(x+45,y)
strike(true)
assert.equal(m.snowDepth(x,y),before)
const black=mesh()
const scar=atlas()[0]
assert(blue(scar.pixels[32*64+32])<70)
assert.equal(atlas()[0],scar)
assert(black<clean*.4&&ground()<70&&map()<70,[black,clean,ground(),map()])
assert(m.impactSoot(x+32,y)>.5)
assert.equal(m.studioPixel(x+45,y),outside)
assert.notEqual(m.materialAt(x,y,m.terrainLevel(x,y)),8)
air.step(3600,null,m)
assert(ground()<70,'elapsed time covered soot without snow')
snow()
assert(m.snowDepth(x,y)>before+.035)
assert(ground()>180&&map()>180&&mesh()>black+100)
assert.equal(m.materialAt(x,y,m.terrainLevel(x,y)),8,'new deposit must cover the deep bed')
const buried=atlas()[0]
assert.notEqual(scar,buried)
assert(blue(buried.pixels[32*64+32])>180)
air.save()
air=load()
m.resetWorld()
strike(false)
assert(ground()>180,'replay lost fresh snow')
temperature=20
air.step(86400,null,m)
assert.equal(m.snowDepth(x,y),0)
assert(ground()<70&&map()<70,'thaw must expose the scar')
m.resetWorld()
assert.equal(m.impactSoot(x,y),0)
assert(m.edit(260,180,20,44))
assert(blue(m.studioPixel(260,180))<70)
console.log('Impact soot · snowpack, retained triangles, apron, real deposition, replay, melt, reset and dry control passed')
