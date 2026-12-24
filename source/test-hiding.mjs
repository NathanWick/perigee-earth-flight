// Nothing may be called hidden while a sight line to it is open. Compare the
// engine's answer with lines marched over the ground that is really drawn.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.batches();m.terrainBands()
c[20]=c[128]=c[131]=c[144]=1
const look=(x,y,up,yaw=0,pitch=0,mode=2,z=null)=>{
 const a=Math.cos(yaw),b=Math.sin(yaw),s=Math.sin(pitch),f=Math.cos(pitch)
 c.set([x,y,up,c[3]+1/30,0,-1,1.19,a,-b,0,s*b,s*a,f,f*b,f*a,-s,0])
 c[21]=z??m.terrainLevel(x,y)
 m.render(960,540,mode,0)
 return c[21]+up
}
const open=(x,y,z,tx,ty,tz)=>{
 const d=Math.hypot(tx-x,ty-y)
 for(let k=12;k<d;k+=Math.max(.5,k*.004))if(m.drawHeight(x+(tx-x)*k/d,y+(ty-y)*k/d)>z+(tz-z)*k/d)return false
 return true
}
let dice=7;const roll=()=>(dice=dice*16807%2147483647)/2147483647
let total=0,out=0,could=0
const spots=[[0,40,1.72],[-3598,-38,1.72],[-29504,2496,1.72],[-6000,-2000,1.72],[4000,3000,1.72],[1200,-900,1.72],[12000,5000,1.72],[4000,3000,60],[1200,-900,300],[18461888,-591776,1.72],[-9000,7000,1.72]]
for(const [x,y,up] of spots)for(const yaw of [0,2.1,4.2]){
 const z=look(x,y,up,yaw,up>90?.4:0,up>90?4:2)
 let hid=0,seen=0
 for(let i=0;i<260;i++){
  // Inside the lens, where the finer rings are complete too.
  const turn=yaw+(roll()-.5)*1.5,d=45*Math.exp(roll()*4.2),r=[1,5,14,60][i&3]
  const tx=x+Math.sin(turn)*d,ty=y+Math.cos(turn)*d,top=m.drawHeight(tx,ty)+[2,12,25,40][i&3]
  total++
  if(m.hidden(tx,ty,top,r)){
   hid++
   // The whole body is out of sight, up to its rim.
   for(let k=0;k<5;k++){
    const a=k*1.2566,u=tx+(k?r*Math.sin(a):0),v=ty+(k?r*Math.cos(a):0)
    assert(!open(x,y,z,u,v,top),`hidden, but in plain sight: ${[x,y,up,yaw]} to ${[u,v,top].map(n=>n.toFixed(1))}, ${d.toFixed()} m`)
   }
  }else if(!open(x,y,z,tx,ty,top+.5)&&d>r*2+80)seen++
 }
 out+=hid;could+=seen
}
// A short walk moves the eye between two drawings of the ground.
let walked=0
look(4000,3000,1.72)
for(let i=1;i<=60;i++){
 const x=4000+i*.05,z=look(x,3000,1.72+.3*Math.sin(i))
 for(let k=0;k<40;k++){
  const turn=(roll()-.5)*1.5,d=45*Math.exp(roll()*4.2),tx=x+Math.sin(turn)*d,ty=3000+Math.cos(turn)*d,top=m.drawHeight(tx,ty)+8
  if(m.hidden(tx,ty,top,2)){walked++;assert(!open(x,3000,z,tx,ty,top),'a step brought something into view, but it stayed hidden')}
 }
}
assert(walked>300)
// A tunnel under a crest is a way to look through it, so its tiles stop hiding.
{
 // Find a ridge that hides the ground behind it.
 let found
 for(let k=0;k<400&&!found;k++){
  const x=-6000+k%20*300,y=-6000+Math.floor(k/20)*300,z=look(x,y,1.72)
  for(let d=90;d<200&&!found;d+=10)if(m.drawHeight(x,y+d)>z+12&&m.hidden(x,y+d+260,z-3,1)&&m.drawHeight(x,y+d+260)<z)found=[x,y,d,z]
 }
 assert(found,'no ridge to test')
 const [x,y,d,z]=found
 look(x,y,1.72);const before=m.hidden(x,y+d+260,z-3,1)
 assert.equal(m.hideLand(0),0);look(x,y,1.72);assert.equal(m.hidden(x,y+d+260,z-3,1),0,'the switch does nothing')
 m.hideLand(1);look(x,y,1.72);assert.equal(m.hidden(x,y+d+260,z-3,1),before);assert(before)
 for(let k=26;k<=d+262;k+=2)assert(m.edit(Math.floor(x),Math.floor(y+k),Math.round((z-2)*100),34),'the tunnel was not dug')
 look(x,y,1.72)
 assert(!m.hidden(x,y+d+260,z-3,1),'a tunnel through the ridge still counts as solid')
 assert(m.hidden(x+140,y+d+260,m.drawHeight(x+140,y+d+260)-30,1),'the rest of the ridge stopped hiding')
}
// Inside a cave the outdoors is shut out behind the rock, and nothing in the
// cave itself is.
{
 const x=-131072,y=60,z=look(x,y,1.72,0,0,2,41.2);for(let i=0;i<4;i++)look(x,y,1.72,0,0,2,41.2)
 assert(m.hideCount(3),'the cave was not noticed')
 assert(m.interiorPass(),'deep in the cave the outdoors still draws')
 for(const [dx,dy] of [[400,0],[-400,50],[0,900],[300,-300]])assert(m.hidden(x+dx,y+dy,300,10),'the land outside shows through the rock')
 // At the mouth, looking out, the land in front is open.
 for(let i=0;i<4;i++)look(x,5,1.72,Math.PI,0,2,43.4)
 assert(!m.hidden(x,-150,m.drawHeight(x,-150)+40,8),'the way out of the cave is shut')
 assert.equal(m.walled(),0)
}
console.log(`${out} of ${total} things hidden, all truly out of sight; ${could} more had a covered centre`)
assert(out>total*.25,'almost nothing is skipped')
