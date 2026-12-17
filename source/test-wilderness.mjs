// Head down continuous trails, without pets or a tracking target. Use the
// shipped coast maps, not the engine's development all-land fallback.
import {readFileSync as read} from 'node:fs'
import {execFileSync as exec} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.env.WASM||'public/earth3d.wasm'))).exports
const masks=exec('python3',['-c',`from PIL import Image
import sys
for n in ['earth-land','basin-land']:sys.stdout.buffer.write(Image.open('public/'+n+'.png').convert('RGB').getchannel('R').tobytes())`],{maxBuffer:5e6})
new Uint8Array(m.memory.buffer,m.coast(),masks.length).set(masks)
m.enableCoast();m.prepare();m.bake();m.seedVillage()
const wet=new Float32Array(m.memory.buffer,m.fieldPoint(),3)
for(const area of [1,2,4,7,8]){
 assert.equal(m.nearestWater(0,0,area),area)
 assert.equal(m.freshWater(wet[0],wet[1]),area)
}
assert(!m.freshWater(82,-3))
assert(!m.nearestWater(7200,0,9))
for(const type of [0,1,2,17])assert(m.wildRange(type,0,0))
console.log('Five watersheds and four wildlife habitats found using Earth coast masks')
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8;c[144]=2
const mobile=process.argv.includes('--software')
function sample(x,y,time,yaw=0){
 const dx=Math.sin(yaw),dy=Math.cos(yaw),z=m.elevation(x,y)
 const pitch=Math.atan2(z-m.elevation(x+dx*16,y+dy*16),16)+.06
 const a=Math.cos(pitch),b=Math.sin(pitch)
 c.set([x,y,1.72,time,0,0,1.235,dy,-dx,0,dx*b,dy*b,a,dx*a,dy*a,-b,0])
 c[21]=z;c[129]=5.25
 const start=performance.now()
 m.render(384,216,+!mobile,0)
 const ms=performance.now()-start
 const animals=new Map()
 let clear=false
 for(let j=0;j<m.itemCount();j++){
  const index=m.itemBuffer()+32*j
  const [id,t,,,,,lo,hi]=new Uint32Array(m.memory.buffer,index,8)
  if(t>=137||hi<=lo)continue
  const [u,v,k]=new Float32Array(m.memory.buffer,index+8,3)
  assert(Number.isFinite(u+v+k)&&!m.modified(Math.floor(u),Math.floor(v)))
  animals.set(id,[t,u,v,k])
  // In software mode check actual depth on a few projected animal triangles.
  if(mobile&&!clear&&k>.25){
   const verts=new Float32Array(m.memory.buffer,m.geometry()+16*lo,(hi-lo)*4)
   for(let p=0;p<verts.length;p+=12*Math.ceil(verts.length/72)){
    const px=.5+216/384*verts[p]/verts[p+2]/c[6],py=.5-verts[p+1]/verts[p+2]/c[6]
    if(px>.002&&px<.998&&py>.002&&py<.998&&m.animalAt(px,py,.003)===j){clear=true;break}
   }
  }
 }
 return {total:c[220],animals,clear,ms}
}
const trails=[
 ['Pinecrest north',0,230,0],['Pinecrest east',250,-80,Math.PI/2],
 ['Beyond reserves',10600,305,Math.PI/2],['Upland',-11300,7400,-Math.PI/2],
 ['Delta upland',3950,250,Math.PI/2],['Lagoon hinterland',7480,-325,Math.PI/2]
]
for(const [name,x,y,yaw] of trails){
 let empty=0,drawn=0,sight=0,sum=0,max=0,times=[],types=new Set()
 const n=32
 for(let i=0;i<n;i++){
  const r=sample(x+Math.sin(yaw)*i*41,y+Math.cos(yaw)*i*41,30+i*41/5.25,yaw)
  if(!r.total)empty++
  if(r.animals.size)drawn++
  if(r.clear)sight++
  for(const [type] of r.animals.values())types.add(type)
  sum+=r.total;max=Math.max(max,r.total);times.push(r.ms)
 }
 console.log(name,{n,empty,drawn,visible:mobile?sight:undefined,mean:Math.round(sum/n),max,species:types.size,ms:times.sort((a,b)=>a-b)[16].toFixed(1)})
 if(!process.argv.includes('--report'))assert(!empty&&drawn>=n*.8&&types.size>=5&&max<700&&(!mobile||sight>=n*.6))
}
