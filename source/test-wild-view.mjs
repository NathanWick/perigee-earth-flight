// Check the actual submitted bodies in the live fauna pass, independently
// of the much smaller trail, targeting and multiplayer lists.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

const c=new Float32Array(m.memory.buffer,m.config(),256)
const pets=new Float32Array(m.memory.buffer,m.petBuffer(),16*12)
const tails=new Float32Array(m.memory.buffer,m.petOffsets(),24)
// Wild animals are rare. Fill the land with them, so there is plenty to check.
m.wildCount(-1,200)
m.terrainBands()
m.renderRange(2)
m.treeRange(2.5)
c[20]=c[131]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
function frame(h,{x=0,y=0,pitch=Math.PI/2,time=60,map=true,n=0,software=false}={}){
 const co=Math.cos(pitch),si=Math.sin(pitch)
 c.set([x,y,h,time,0,-1,1.235,1,0,0,0,si,co,0,co,-si,0])
 c[21]=m.walkHeight(x,y);c[22]=h;c[128]=+!map;c[130]=n
 m.distanceHaze(map?2:1,0)
 const start=m.prepareFrame(960,540,software?0:map||h>=210?4:2,0)
 const mid=m.visualPass(0)
 const end=m.visualPass(1)
 assert(end-start<1e6&&end*16<=m.geometryBytes())
 function bodies(first,last){
  const points=new Float32Array(m.memory.buffer,m.geometry()+first*16,(last-first)*4)
  const positions=[]
  positions.winged=new Map()
  // Match repeated ridge and belly vertices, skipping clipped triangles
  // at the frustum edge and unrelated wildlife (e.g. current ripples).
  for(let p=0;p+144<=points.length;p+=12){
   if(points[p+8]!==points[p+20]||points[p+8]!==points[p+32]||
      points[p+9]!==points[p+21]||points[p+9]!==points[p+33]||
      points[p+56]!==points[p+68]||points[p+57]!==points[p+69]||
      points[p]!==points[p+48]||points[p+1]!==points[p+49]){
    // Far birds keep their wings: gather those triangles by place.
    const a=points[p+8]+x,b=y+si*points[p+9]+co*points[p+10]
    positions.winged.set([Math.round(a/2),Math.round(b/2)].join(),[a,b])
    continue
   }
   const u=points[p+8],v=(points[p+9]+points[p+57])*.5,z=(points[p+10]+points[p+58])*.5
   const size=Math.hypot(points[p+9]-points[p+57],points[p+10]-points[p+58])
   positions.push([u+x,y+si*v+co*z,c[21]+h+co*v-si*z,size])
   p+=132
  }
  return positions
 }
 const data=new DataView(m.memory.buffer,m.trailTargets(),m.trailCount()*20)
 const targets=Array.from({length:m.trailCount()},(_,i)=>[data.getFloat32(i*20+8,true),data.getFloat32(i*20+12,true),data.getUint32(i*20,true),data.getInt32(i*20+4,true)])
 const wild=bodies(mid,end)
 if(software){
  const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),960*540)
  const before=pixels.slice(),areas=new Set()
  m.rasterPass(mid,end)
  let hits=0
  for(let i=0;i<pixels.length;i++)if((before[i]&0xffffff)!==(pixels[i]&0xffffff)){
   hits++;areas.add(Math.floor(i/960/60)*16+Math.floor((i%960)/60))
  }
  assert(hits>200&&areas.size>20,'several groups must survive terrain depth testing')
  console.log('Survey',h,'m',hits,'changed pixels in',areas.size,'screen regions')
 }
 m.finishFrame()
 return {targets,wild,companions:bodies(start,mid),vertices:mid-start,total:end-mid}
}
const near=([x,y],list)=>list.some(([u,v])=>Math.hypot(u-x,v-y)<.01)
const sample=frame(115)
// Flying kinds have a body of their own, test-birds.mjs looks at those.
const flyer=t=>t===10||t===21||t===22||t>=126&&t<=131
const local=sample.targets.filter(([x,y,,t])=>Math.hypot(x,y)<44&&!flyer(t))
assert(local.length>10)
for(const map of [true,false]){
 for(const h of [90,99,101,115,133,185,209.9,210.1,245,310,232,189,114,93]){
  const {wild,total}=frame(h,{map})
  assert(local.every(q=>near(q,wild)),'lost a local animal at '+h)
  assert(total<60000,'distant agents should use small meshes')
  const far=([x,y])=>Math.hypot(x,y)>160
  if(h===245)assert(wild.filter(far).length+[...wild.winged.values()].filter(far).length>24)
 }
}
const first=local[0]
m.eraseAnimal(first[2])
assert(!near(first,frame(230,{y:-175,pitch:.92}).wild))
m.clearErased()
for(const y of [0,-91,-110,-122,-124,-145,-180,-215,-185,-120,-90,0]){
 const {wild}=frame(160,{y,pitch:Math.atan2(160,-y)})
 assert(local.every(q=>near(q,wild)),'lost a real pose while moving the survey eye '+y)
}
// Twelve individuals in three groups, including a large world offset.
for(let i=0;i<12;i++){
 const x=(Math.floor(i/4)-1)*112,y=(i%4)*4
 pets.set([i+3,0,i%2?1:15,x,y,.37,1.2,.42,.5,0,-4,0,0,m.walkHeight(x,y),-1,0],i*16)
 tails[i*2]=.015
}
const herd=h=>frame(h,{n:12}).companions
for(const h of [115,160,210,330,450,330,115])assert.equal(herd(h).length,12)
const before=herd(250)
pets[3]+=1.25;pets[4]+=.5;pets[5]+=1
const after=herd(250)
assert(near([before[0][0]+1.25,before[0][1]+.5],after))
assert(near([pets[3]+tails[0],pets[4]],after))
let last=12,steps=0
for(let h=540;h<=680;h+=5){
 const next=herd(h).length
 assert(next<=last)
 if(next<last)steps++
 last=next
}
assert(last===0&&steps>=3,'synchronized outer cutoff')
const one=(h,x=0)=>frame(h,{n:1,x}).vertices
pets[3]=0;pets[4]=0;pets[13]=0
assert(one(9)>500&&one(45)>36)
for(let h=48;h<86;h+=1)assert(one(h)>0,'missing rig handoff')
assert.equal(one(110),36)
for(const x of [80,91,110,150,155,184,200,240,270,290])assert.equal(one(320,x),36)
assert.equal(one(320,370),0)
assert.equal(one(320,210),36)
const a=frame(240,{y:-3600,software:true})
const b=frame(240,{y:-3600,time:61,software:true})
assert(a.wild.filter(p=>!near(p,b.wild)).length>25,'wild routes froze at range')
assert.equal(frame(680).total,0)
console.log('Detailed rigs, moving herds, disappearance journal, zoom, climb, descent and oblique survey passed')
