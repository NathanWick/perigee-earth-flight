// A gas spreads and thins, and never becomes more than it was. Here with the
// real plumes of fires, volcanoes and bombs, and in the time they always took.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const text=['climate','matter','layers','atmosphere'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+'\nreturn globalThis'
const sky={utc:Date.UTC(2025,6,1),speed:1}
const world=()=>Function('globalThis','skyTime','skyRules',text)({localStorage:{getItem(){},setItem(){}}},sky,{calm:true})
const {gas}=world().matter
// Doubling the width leaves a quarter of the thickness.
for(let f=0;f<=1;f+=.05){
 const w=gas.wider(f)
 assert(Math.abs(gas.depth(1,f)*w*w-gas.depth(1,0))<1e-9,'nothing is added and nothing lost')
}
assert(gas.veil(gas.depth(1,0))>.9&&gas.veil(gas.depth(1,1))<.021)
const plumes=[['smoke',30,.25],['smoke',150,2],['smoke',450,5],['ash',700,5],['fallout',1375,4]]
for(const [kind,r,power] of plumes){
 // Watched second by second and met after a jump, it is the same plume.
 const seen=[1,17,300].map(dt=>{
  const air=world().atmosphere,rows=[]
  air.emit(kind,2000,0,300,r,power)
  let t=0
  const c=()=>air.state().clouds[0]
  while(c()){
   sky.utc+=dt*1000;air.step(dt,null,m);t+=dt
   const o=c();if(o&&t%5100===0||o&&dt===1&&t%5===0)rows.push([t,o.r,air.veil(o)])
  }
  return {rows,t}
 })
 const {rows,t}=seen[0]
 const depth=veil=>-Math.log(1-Math.min(.9999,veil/.82))
 let most=3*r*r
 for(let i=0;i<rows.length;i++){
  const [,wide,veil]=rows[i],all=depth(veil)*wide*wide
  assert(all<=most*1.02,'smoke out of nothing');most=Math.min(most,all*1.05)
  if(i)assert(wide>=rows[i-1][1]&&veil<=rows[i-1][2])
 }
 const at=f=>rows[Math.min(rows.length-1,Math.round(f*rows.length))]
 // The pace: thick for the first tenth, mostly gone within a third, and at
 // the end only what nobody can see.
 assert(at(.1)[2]>.5&&at(.33)[2]<.3&&at(.6)[2]<.12&&at(.95)[2]<.03,kind+' '+at(.33)[2])
 assert(rows.at(-1)[1]<13*r)
 const lasts=kind==='smoke'?300+300*power:900+180*power
 assert(t<=lasts+1&&t>lasts*.9,'as long as before: '+t)
 assert(Math.abs(seen[1].t-t)<=17&&Math.abs(seen[2].t-t)<=300)
 console.log(kind,r+' m',t+' s',[.1,.25,.5,.75].map(f=>(at(f)[1]/1000).toFixed(2)+' km '+Math.round(100*at(f)[2])+'%').join(', '))
}
console.log('Every gas spreads, thins and ends')
