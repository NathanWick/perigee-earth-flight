// The water surface can be handed to the graphics card. Then the engine lists
// the wet squares and keeps one picture of them, and draws no water itself.
// The usual version stays the default and must not notice.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),SIDE=196
let time=0
m.worldStreams(1);m.resetWorld();m.liveFlow(1)
function frame(at,chip,held=true){
 const [x,y,h]=at
 c.set([x,y,h,held?time:time+=1/60,0,-1,1.19,1,0,0,0,.5,.866,0,.866,-.5,0]);c[20]=c[128]=c[131]=1;c[21]=m.elevation(x,y);c[22]=h
 c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 m.waterChip(+chip);m.riverView(x,y,2100)
 const n=m.prepareFrame(1280,720,2,0);let last=n
 for(let i=0;i<10;i++)last=m.visualPass(i)
 m.finishFrame()
 return last
}
const view=new Float32Array(m.memory.buffer,m.waterChipView(),90)
function sheet(){
 const rings=[...Array(view[1])].map((_,k)=>view.slice(12+26*k,38+26*k)),last=rings.at(-1)
 return {rings,quads:new Uint32Array(m.memory.buffer,m.waterChipCells(0),last[5]+last[6]).slice(),banks:new Uint32Array(m.memory.buffer,m.waterChipCells(1),last[7]+last[8]).slice()}
}
const picture=()=>new Float32Array(m.memory.buffer,m.waterChipPicture(),3*SIDE*SIDE*8)
const texel=(k,ring,i,j)=>{const at=8*((k*SIDE+(j+ring[4])%SIDE)*SIDE+(i+ring[3])%SIDE);return picture().subarray(at,at+8)}
function check(at){
 frame(at,false);const usual=frame(at,false),corners=m.waveVertices()
 assert.equal(view[0],0,'nothing is handed over in the usual version')
 const light=frame(at,true),{rings,quads,banks}=sheet()
 assert.equal(view[0],1);assert(corners>0&&quads.length+banks.length>0)
 assert.equal(usual-light,corners,'the engine draws all but the water')
 rings.forEach((ring,k)=>{
  for(let n=ring[5];n<ring[5]+ring[6];n++){
   const i=quads[n]&255,j=quads[n]>>8
   for(const [u,v] of [[i-1,j-1],[i,j-1],[i,j],[i-1,j]])assert(texel(k,ring,u,v)[2]<4,'a whole square has water at every corner')
  }
  for(let n=ring[7];n<ring[7]+ring[8];n++){
   const i=banks[n]&255,j=banks[n]>>8&255,wet=banks[n]>>16
   assert(wet>0&&wet<15)
   ;[[i-1,j-1],[i,j-1],[i,j],[i-1,j]].forEach(([u,v],q)=>{
    const t=texel(k,ring,u,v);assert(Number.isFinite(t[0]))
    if(!(wet>>q&1)&&t[2]>=4)assert(t[6]&4,'the ground of a dry corner is known')
   })
  }
 })
 frame(at,true);const calm=sheet()
 assert.deepEqual(calm.quads,quads);assert.deepEqual(calm.banks,banks)
 for(const ring of calm.rings)assert(ring[10]<ring[9],'still water sends no picture')
 assert.equal(frame(at,false),usual);assert.equal(m.waveVertices(),corners,'and back again')
 return banks.length
}
check([-3598,-24,3]);check([-1100000,-60,3])
for(let i=-24;i<=24;i+=8)for(let k=0;k<16;k++)m.edit(-3600+i,0,0,22)
for(let i=0;i<240;i++)m.flowStep(.25)
for(let k=0;k<26;k++)m.edit(-3600,0,0,25)
for(let i=0;i<8;i++)m.flowStep(.25)
for(let i=0;i<8;i++)frame([-3598,-38,38],false,false)
assert(check([-3598,-38,38])>20,'a broken dam has clipped shores')
// Walking on keeps the picture of what is already known.
let y=-38;frame([-3598,y,38],true,false)
for(let i=0;i<30;i++)frame([-3598,y+=.4,38],true,false)
const walked=sheet();frame([-3598,y,38],false);frame([-3598,y,38],true)
assert.deepEqual(sheet().quads.length,walked.quads.length,'the same squares as after a fresh start')
const page=read('public/water-chip.js','utf8')
const trial=stored=>{
 const box={localStorage:{getItem:()=>stored,setItem(k,v){stored=v}}}
 Function('globalThis','localStorage','document',page)(box,box.localStorage,undefined);return box.waterChip
}
assert.equal(trial(null).on,false);assert.equal(trial('chip').on,false,'waits for the card')
const shell=read('source/shell.html','utf8'),order=['rain-trial','water-chip','alpine'].map(n=>shell.indexOf('./'+n+'.js'))
assert(order[0]>0&&order.every((v,i)=>!i||v>order[i-1]))
console.log('Water on the graphics card: same squares, usual version by default')
