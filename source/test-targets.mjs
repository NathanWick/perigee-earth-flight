// Compare vertex buffers at identical simulation time. Selection may change
// paint but must leave material codes, hit depth and body geometry alone.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const slots=new Float32Array(m.memory.buffer,m.petBuffer(),32)
const wood=new Float32Array(m.memory.buffer,m.stemData(),32)
const npc=new Float32Array(m.memory.buffer,m.trailObjects(),16)
const tilt=.14,u=Math.cos(tilt),v=Math.sin(tilt)
const outline=(id,pass,spawned=false)=>{
 c.set([0,-36,1.72,4,0,-1,1.3,1,0,0,0,v,u,0,u,-v,0])
 c[20]=1;c[21]=m.elevation(0,-36);c[128]=1;c[170]=1;c[174]=1
 c[130]=pass===0?2:0
 c[247]=pass===2?2:0
 for(let i=0;i<2;i++){
  slots.set([71+i,0,1,i*2,-32,0,1,0,0,0xff8844,spawned?-4:-1,0,0,c[21],-1,0],16*i)
  wood.set([i*2,-32,c[21],i*2,-32,c[21]+2,.18,0x794425,4],16*i)
  npc.set([4,i*2,-32,c[21],0,0,0,0],i*8)
 }
 m.stemSize(pass===8?2:0,0)
 m.targetAnimal(pass===0&&id>=0?71+id:0)
 m.targetWood(pass===8?id:-1)
 m.targetRanger(pass===2?id:-1)
 const a=m.prepareFrame(900,600,2,0),end=m.visualPass(pass)
 const ranges=new Int32Array(m.memory.buffer,m.targetRanges(0),28)
 assert.equal(ranges[0]>0,id>=0,'only a selected object should be outlined')
 for(let i=1;i<=ranges[0];i+=3){
  assert(ranges[i+1]>=a&&ranges[i+2]>0&&ranges[i+1]+ranges[i+2]<=end,'outline escapes the draw pass')
 }
 assert(end>a)
 const colors=new Uint32Array(m.memory.buffer,m.geometry()+16*a,4*(end-a)).slice()
 if(pass===0){
  const index=m.rideAt(.015)
  assert.equal(index,spawned?0:-2,'near animal on the reticle')
  assert.equal(m.animalAt(.5,.5,.015),spawned?0:-1,'owned pets must stay out of adoption')
 }
 return colors
}
for(const [pass,spawned] of [[0,false],[0,true],[2,false],[8,false]]){
 outline(-1,pass,spawned)
 const a=outline(-1,pass,spawned),b=outline(0,pass,spawned),d=outline(1,pass,spawned)
 assert.equal(a.length,b.length)
 assert.equal(a.length,d.length)
 let first=0,second=0
 for(let j=0;j<a.length;j++){
  if(a[j]===b[j]&&a[j]===d[j])continue
  assert.equal(j%4,3,'a vertex moved')
  for(const shift of [0,8,16])for(const buf of [b,d])
   assert(Math.abs((a[j]>>shift&255)-(buf[j]>>shift&255))<=20,'target tint should be subtle')
  assert(!((a[j]^b[j])&0xff030303)&&!((a[j]^d[j])&0xff030303),'material bits changed')
  assert(a[j]===b[j]||a[j]===d[j],'target tint spilled onto its neighbour')
  first+=a[j]!==b[j];second+=a[j]!==d[j]
 }
 assert(first>30&&second>30)
 assert.deepEqual(outline(-1,pass,spawned),a,'turning highlights off must restore the original')
 console.log('Tinted vertices',pass,spawned,first,second)
}
