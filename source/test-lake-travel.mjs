import {m} from './earth-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
{
 const lib=['physics','universe','chart','reserves'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 let seed=937
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const {find,local,distance}=Function('m','random','const document={addEventListener(){}},handlers={},$=()=>document;'+lib+
   ';return {distance:earthChart.distance,find:earthScout(m,random),local:q=>[(q.lon-HOME_LON)*R*Math.cos(HOME_LAT),(q.lat-HOME_LAT)*R]}')(m,rand)
 for(const kind of ['mapped','river','reserve']){
  const recent=[]
  for(let i=0;i<500&&recent.length<5;i++){
   const q=find('lake',recent,kind)
   if(!q)continue
   const [x,y]=local(q)
   assert(q.ship&&!q.third&&m.waterDepth(x,y)<=.001)
   assert(Array.from({length:60},(_,j)=>j+1).some(d=>m.waterDepth(x+d*Math.sin(q.yaw),y+d*Math.cos(q.yaw))>.001))
   recent.push(q)
  }
  assert.equal(recent.length,5,kind)
  console.log(kind,'five dry lake views')
 }
}
