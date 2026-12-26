// Sideways the leading boot steps out and the other closes up to it. Legs never
// pass through each other, also when the direction changes in mid step, and the
// faster somebody goes the more the hips turn into the run.
import assert from 'node:assert/strict'
import {game as g,wasm as m} from './timber-fixture.mjs'
const {s,at}=g,step=input=>{s.time+=1/120;g.step(input)}
const read=()=>(g.pose(),new Float32Array(m.memory.buffer,m.playerPose(),80))
const dot=(a,b)=>a.reduce((t,v,i)=>t+v*b[i],0),less=(a,b)=>a.map((v,i)=>v-b[i])
// Closest distance between two lines from a to b and from c to d.
function gap(a,b,c,d){
 let best=9
 for(let i=0;i<=8;i++){
  const p=a.map((v,j)=>v+(b[j]-v)*i/8),u=less(d,c),t=Math.max(0,Math.min(1,dot(less(p,c),u)/dot(u,u)))
  best=Math.min(best,Math.hypot(...less(p,c.map((v,j)=>v+u[j]*t))))
 }
 return best
}
// Boots measured across the hips, right minus left, and how close the lines
// from hip to boot come to each other below the thighs.
function legs(){
 const v=read(),c=Math.cos(v[76]),n=Math.sin(v[76]),hips=v[26]-.82
 const lines=[27,30].map((j,i)=>{const k=i?.125:-.125,hip=[k*c,-.08-k*n,hips],boot=[...v.slice(j,j+3)];return [hip.map((h,q)=>h+(boot[q]-h)*.45),boot]})
 return {apart:(v[30]-v[27])*c-(v[31]-v[28])*n,gap:gap(...lines[0],...lines[1]),hips:v[76],lift:Math.max(v[29],v[32])-Math.min(v[29],v[32])}
}
const fresh=third=>{at(0,-120);Object.assign(s,{third,walk:true,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0,hips:0,walkOrbit:0,yaw:.4})}
for(const third of [false,true])for(const [name,input,turn] of [
 ['creep',{side:.3},[0,.1]],['sidestep',{side:1},[0,.1]],['left',{side:-1},[0,.1]],
 ['ahead and right',{side:1,forward:1},[.55,.9]],['back and right',{side:1,forward:-1},[.55,.9]],
 ['run right',{side:1,boost:true},[.95,1.3]],['run back and left',{side:-1,forward:-1,boost:true},[.7,.9]]]){
 fresh(third);for(let i=0;i<80;i++)step(input)
 let near=9,wide=-9,close=9,turned=0,lift=0,frames=0
 for(let i=0;i<150;i++){step(input);if(s.scramble||s.jump)continue;const q=legs();frames++;near=Math.min(near,q.apart);wide=Math.max(wide,q.apart);close=Math.min(close,q.gap);turned=Math.abs(q.hips);lift+=q.lift}
 lift/=frames
 assert(frames>70)
 console.log(third?'third':'first',name,s.v.toFixed(1)+' m/s, boots',near.toFixed(2),'to',wide.toFixed(2),'m apart, legs',close.toFixed(2),'m, hips',turned.toFixed(2),'mean lift',lift.toFixed(2))
 // A runner's boots may land in one line, one ahead of the other.
 assert((input.boost||near>.15)&&close>.15,name+': the legs cross')
 assert(turned>=turn[0]&&turned<=turn[1],name+': hips at '+turned)
 if(/^(sidestep|left)$/.test(name))assert(wide-near>.25&&wide<.85&&lift<.09,'the boots open and close, low over the ground')
}
// Left and right again at every moment of a step.
for(const third of [false,true])for(const boost of [false,true]){
 let near=9,close=9,jump=0
 for(let hold=9;hold<60;hold+=10){
  fresh(third);let last
  for(let i=0;i<150;i++){
   step({side:Math.floor(i/hold)%2?-1:1,boost})
   if(s.scramble||s.jump){last=null;continue}
   const q=legs(),v=[...read().slice(27,33)]
   near=Math.min(near,q.apart);close=Math.min(close,q.gap)
   if(last)jump=Math.max(jump,...v.map((a,j)=>Math.abs(a-last[j])));last=v
  }
 }
 console.log(third?'third':'first',boost?'run':'walk','to and fro: boots',near.toFixed(2),'m, legs',close.toFixed(2),'m, fastest',(jump*120).toFixed(1),'m/s')
 assert(close>.09,'legs cross when the way changes')
}
console.log('Sidestep: legs never cross')
