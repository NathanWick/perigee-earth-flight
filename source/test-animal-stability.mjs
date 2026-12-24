// A rebuild of the retained forest used to consume the live actor budget.
// Hold simulation time fixed and strafe through cold and retained frames.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pet=new Float32Array(m.memory.buffer,m.petBuffer(),16*301)
const v=new DataView(m.memory.buffer,m.itemBuffer())
const g=new Uint32Array(m.memory.buffer,m.geometry())
c[20]=c[128]=c[134]=c[170]=c[174]=c[144]=1
c[173]=.28;c[177]=.6;c[178]=.8
m.treeRange(2.5);m.renderRange(2.4);m.detailRange(1.5)
// Wild animals are rare. Fill the land with them, so there is plenty to check.
m.wildCount(-1,200)
function frame(x,y,n,zoom=false){
 c[254]=+zoom
 c.set([x,y,1.72,45,0,0,1.19/(zoom?6:1),1,0,0,0,0,1,0,1,0])
 c[130]=n;c[21]=m.walkHeight(x,y);c[241]=x-c[0]
 m.render(960,540,2,0)
 const wildlife=new Map()
 for(let j=0;j<m.itemCount();j++){
  const p=j*32,begin=v.getInt32(p+24,true),end=v.getInt32(p+28,true)
  if(begin===end)continue
  let red=0
  for(let k=begin;k<end;k++)red+=g[k*4+3]&252
  wildlife.set(v.getUint32(p,true),[end-begin,red/(end-begin)])
 }
 return {base:m.stillEnd(),pets:m.herdEnd()-m.stillEnd(),total:m.triangles()*3,live:m.trailCount(),wildlife}
}
const ages=new Map()
// Include the dense hillside across the 8,000 km precision boundary.
for(const [x,y,n] of [[0,0,1],[-3600,-3600,36],[8000512,-4300000,1]]){
 for(let j=0;j<n;j++)pet.set([0,0,j%2?1:7,x+(j%6-2)*.7,y+5+Math.floor(j/6)*.7,-.5,1,.3,0,0,-1,0,0,m.walkHeight(x,y+5),-1,0],16*j)
 const a=frame(x,y,n),b=frame(x+.005,y,n)
 assert(a.base>540000&&b.base<500000,'exercise scenery refresh and cache hit')
 assert(a.pets>0&&a.pets===b.pets,'companion geometry changed on refresh')
 assert.equal(a.live,b.live,'cold frame skipped wildlife updates')
 let checked=0
 for(const [id,[count,tone]] of a.wildlife){
  if(count<400)continue
  const item=b.wildlife.get(id)
  assert(item,'actor vanished '+id)
  const ptr=m.animalAssessment(id)
  if(ptr)ages.set(id,new Float32Array(m.memory.buffer,ptr,10)[5])
  assert(Math.abs(item[0]-count)<count*.08,'detail popped '+id)
  assert(Math.abs(item[1]-tone)<2,'colour popped '+id)
  checked++
 }
 assert(checked>0)
 assert(a.total*16<=m.geometryBytes())
 console.log(n,'companions and',checked,'wild meshes stable across',a.base,'scenery vertices')
}

const youth=[...ages.values()].filter(Boolean).length
assert(youth>ages.size*.1&&youth<ages.size*.6,'wildlife should mix juvenile and adult animals')
console.log('Juveniles in visible wildlife',youth,'of',ages.size)

for(let i=0;i<300;i++)pet.set([i+1,0,1,(i%19-9)*.93,4+Math.floor(i/19)*.65,-.5,1,.3,0,0,-1,0,0,m.walkHeight(0,5),-1,0],16*i)
// Late in the upload, but first in front of the player.
pet.set([876,0,1,0,2,1.57,1,.3,0,0,-4,0,0,m.walkHeight(0,2),-1,0],16*300)
for(const distance of [28,18,12,6,3,1.5]){
 const f=frame(0,2-distance,301)
 assert(f.wildlife.has(876),'approach lost foreground animal at '+distance)
 assert(f.live>0&&f.pets<810000,'herd starved local wildlife at '+distance)
}

m.wideWild(0)
function deer(y,yaw,zoom){
 pet.set([1,0,1,0,y,yaw,1,.3,0,0x25c5ff,-1,0,0,m.walkHeight(0,y),-1,0],0)
 const {pets}=frame(0,0,1,zoom)
 return {pets,tag:Array.from(pet.slice(11,14)),visible:pet[15]}
}
const far=deer(70,0,false),scoped=deer(70,0,true)
const a=deer(5,0,false),b=deer(5,.5,false)
// Close-ups also round the outline of large parts, so allow a small difference.
assert(scoped.pets>far.pets*2&&Math.abs(scoped.pets-a.pets)<a.pets*.25,'scope should restore close detail at 70 m')
assert(scoped.visible&&a.visible&&b.visible,'missing foreground collar')
const [x,y,z]=a.tag
assert(Math.abs(x*Math.cos(.5)-(y-5)*Math.sin(.5)-b.tag[0])<.004)
assert(Math.abs(x*Math.sin(.5)+(y-5)*Math.cos(.5)+5-b.tag[1])<.004)
assert(Math.abs(z-b.tag[2])<.004)
console.log('Scope detail and local neck attachment passed')
