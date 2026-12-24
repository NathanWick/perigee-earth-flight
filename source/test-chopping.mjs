// Aim the crosshair at the visible trunk, foot included, from many sides, near
// home and where metres lose their decimals. Then fell trees and trim them.
import assert from 'node:assert/strict'
import {game,cut,frame,draw,wasm,c,restore} from './timber-fixture.mjs'
let seed=1
const dice=()=>(seed=seed*16807%2147483647)/2147483647
function look(t,distance,bearing,height,off=0){
 game.at(t.x+distance*Math.cos(bearing),t.y+distance*Math.sin(bearing))
 const [x,y]=game.local(),dx=t.x-x,dy=t.y-y,d=Math.hypot(dx,dy)
 const eye=wasm.elevation(x,y)+1.72,z=wasm.terrainLevel(t.x,t.y)+height
 game.s.yaw=Math.atan2(dx,dy)+Math.atan2(off,d)
 game.s.tilt=Math.atan2(eye-z,Math.max(.3,d-.03*t.h));frame(.1)
 return game.kit.target
}
function nearby(X,Y,n){
 const list=new Map()
 for(let i=0;i<4000&&list.size<n;i++){
  game.s.yaw=dice()*6.28;game.at(X+(dice()-.5)*300,Y+(dice()-.5)*300);frame(.1)
  const t=game.kit.target
  if(t&&!t.stump&&!t.wood&&!t.brush&&t.h>5)list.set(t.key,{...t})
 }
 assert.equal(list.size,n,'too few trees to test')
 return [...list.values()]
}
for(const [X,Y] of [[-28,36],[1352176,-1659159]])for(const [low,high,least] of [[0,.3,.88],[.4,1.7,.92]]){
 let hits=0,tries=0
 for(const t of nearby(X,Y,24))for(let k=0;k<20;k++){
  const u=look(t,1.2+dice()*1.8,dice()*6.28,low+dice()*(high-low),(dice()*2-1)*.025*t.h)
  hits+=u?.key===t.key&&u.contact>0;tries++
 }
 assert(hits/tries>=least,`only ${hits} of ${tries} aims at ${low} to ${high} m landed near ${X}`)
}
// Every blow counts, however far the aim wanders between two of them.
let felled=0
for(const t of nearby(-28,36,12)){
 const heights=[.3,1.4,.7,1.7,.5,1.1]
 if(!look(t,2.2,.4,.6)?.contact)continue
 const need=game.kit.target.need
 for(let i=0;i<need;i++){
  assert.notEqual(c[188],2,'fell too early')
  look(t,2.2,.4+.5*i,heights[i%6])
  if(game.kit.target?.key!==t.key||!(game.kit.target.contact>0))break
  assert(cut());frame(.25)
  if(i===need-1){assert.equal(c[188],2,'every blow counts, but the tree still stands');felled++}
  frame(.4)
 }
 frame(6)
}
assert(felled>=6,'only '+felled+' trees felled')
// The butt of a felled tree can be worked, and its stump stays reachable.
restore(new Map())
const t=nearby(-28,36,1)[0]
look(t,2.2,.4,.6)
for(let i=game.kit.target.need;i--;){assert(cut());frame(.25);frame(.4)}
frame(6)
const angle=c[189]
// The first picture measures the cut face.
look({x:t.x,y:t.y,h:t.h},2.2,.4,.3);draw()
let butt=0,stump=0
for(let k=0;k<12;k++){
 const a=angle+Math.PI*(.5+k/12)
 for(const step of [0,.8,1.6]){
  const p={x:t.x+step*Math.cos(angle),y:t.y+step*Math.sin(angle),h:t.h}
  const u=look(p,1.9,a,step?.45:.2)
  if(step)butt+=!!u?.wood;else stump+=!!u?.stump
 }
}
assert(butt>=16,'the bare butt was missed: '+butt+' of 24')
assert(stump>=6,'the stump was hidden by its log: '+stump+' of 12')
console.log(`Trunk feet, wandering blows, ${felled} felled trees, butt ${butt}/24 and stump ${stump}/12 passed`)
