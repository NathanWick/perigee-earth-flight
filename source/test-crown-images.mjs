import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const atlas=new Uint8Array(m.memory.buffer,m.crownImages(),32*1024)
for(let i=0;i<32;i++){
 const slice=atlas.subarray(i*1024,i*1024+1024)
 assert(slice.filter(Boolean).length>300&&slice.filter(Boolean).length<920)
 assert(new Set(slice).size>40)
}
const c=new Float32Array(m.memory.buffer,m.config(),256)
const b=new Int32Array(m.memory.buffer,m.batches(),12)
m.terrainBands()
m.renderRange(2)
c[20]=c[128]=c[131]=c[144]=1
for(const h of [155,650]){
 for(const pitch of [Math.PI/2,.6,.12]){
  const f=Math.cos(pitch),s=Math.sin(pitch)
  c.set([3600,3600,h,c[3]+1/30,0,-1,1.235,1,0,0,0,s,f,0,f,-s,0])
  c[21]=m.terrainLevel(3600,3600)
  m.render(960,540,h>=210?4:2,0)
  if(pitch<1){assert.equal(b[8],-1);continue}
  const v=new Float32Array(m.memory.buffer,m.geometry()+b[8]*16,b[9]*4)
  const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
  const sectors=Array(16).fill(0)
  for(let k=0;k<v.length;k+=12){
   const tag=tags[k+3]>>>24
   if(tag<80||tag>=208||tag%4||tags[k+7]>>>24!==tag+1||tags[k+11]>>>24!==tag+2)continue
   if(Math.hypot(v[k],v[k+1])>400)sectors[Math.floor((Math.atan2(v[k+1],v[k])+Math.PI)*8/Math.PI)%16]++
  }
  console.log(h,sectors)
  assert(sectors.every(n=>n>10),'missing distant canopy sector')
 }
}
// In open country a distant crown stands on its trunk. One narrow face goes
// from inside the crown down to the ground, right after the crown's image.
{
 let crowns=0,stems=0
 for(let turn=0;turn<8;turn++){
  const a=Math.cos(turn*Math.PI/4),s=Math.sin(turn*Math.PI/4)
  c.set([9000,14000+turn*40,1.72,c[3]+1,0,-1,1.235,a,-s,0,0,0,1,s,a,0,0])
  c[21]=m.walkHeight(c[0],c[1]);c[22]=1.72
  m.render(960,540,2,0)
  if(b[8]<0)continue
  const v=new Float32Array(m.memory.buffer,m.geometry()+b[8]*16,b[9]*4)
  const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
  const image=k=>{const tag=tags[k+3]>>>24;return tag>=80&&tag<208}
  for(let k=0;k+36<=v.length;k+=12){
   if(!image(k)||!image(k+12))continue
   crowns++
   // Height is the second number of each corner.
   const low=Math.min(v[k+1],v[k+5],v[k+9]),t=k+24
   if(!image(t)&&Math.hypot(v[t]-v[k],v[t+2]-v[k+2])<12){
    const wide=Math.hypot(v[t+4]-v[t],v[t+6]-v[t+2])
    if(wide<2&&v[t+1]<low&&v[t+9]>low)stems++
   }
   k+=12
  }
 }
 console.log('open country crowns',crowns,'with trunks',stems)
 assert(crowns>20&&stems>.9*crowns,'distant crowns float without trunks')
}
