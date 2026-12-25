// What the info says of a tree or a bush is what is drawn, and dead wood stands
// for a time that goes by its height.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),year=365.2425
const kit={}
Function('globalThis',readFileSync('public/kinds.js','utf8'))(kit)
Function('globalThis',readFileSync('public/things.js','utf8'))(kit)
const {things}=kit
const at=p=>p&&[...new Float32Array(m.memory.buffer,p,8)]
const about=(t)=>at(m.standTree(...t))
assert.equal(things.growing(0),null)
const said=(...a)=>things.growing(a).state
assert.equal(said(4,1,90,-1,-1,0,12,0),'Alive, in leaf')
assert.equal(said(4,.03,90,-1,-1,0,12,0),'Alive, bare for the winter')
assert.equal(said(0,1,90,-1,-1,0,12,1),'Alive and green')
assert.equal(said(0,-1,90,14.2,-1,0,12,1),'Dead, standing for 14 years')
assert.equal(said(0,-2,90,.25,-1,0,12,1),'Burnt, standing for 3 months')
assert.equal(said(4,-1,90,.2,70,0,12,0),'Dead, broken by a blast')
assert.equal(said(4,.6,90,.01,4,0,12,0),'Dying, broken by a blast')
// Dead wood over a long time, by the size it grew to.
const ids=Array.from({length:6000},(_,i)=>Math.imul(i+1,2654435761)>>>0),x=515,y=340
const dead=ids.map(i=>m.treeDead(i,x,y)).filter(d=>d>=0),share=dead.length/ids.length
assert(share>.04&&share<.12,'share of dead trees '+share)
assert(Math.max(...dead)>60&&Math.max(...dead)<=200,'the oldest snag '+Math.max(...dead))
assert(dead.filter(d=>d<5).length>.35*dead.length,'most dead wood is young')
for(const i of ids.slice(0,900)){
 const d=m.treeDead(i,x,y),size=m.treeGrowth(i,x,y),years=m.treeAge(i,x,y)
 assert(years<=133.01)
 if(d>=0)assert(size>.79,'dead wood keeps its height: '+size)
}
// Every tree of a wood: the info and the site that is drawn agree.
let trees=0,snags=0
for(const [sx,sy] of [[300,300],[260,1100],[900,-700],[-72,5221]]){
 const found=new Map()
 for(let u=sx-90;u<sx+90;u+=6)for(let v=sy-90;v<sy+90;v+=6)
  if(m.findTree(u,v,0,m.elevation(u,v),0))found.set(c[162]+','+c[163],[c[162],c[163],c[164],c[166]*65536+c[165]])
 for(const t of found.values()){
  const q=about(t),g=things.growing(q),since=m.treeDead(t[3],t[0],t[1])
  trees++;snags+=since>=0
  assert.equal(q[1]<0,since>=0,'a tree without leaves is dead and the other way about')
  assert.equal(g.alive,since<0);assert.equal(g.state.startsWith('Dead'),since>=0)
 }
}
assert(trees>200&&snags>4,trees+' trees, '+snags+' dead')
// Bushes: the same, for every one in reach of a walk.
let bushes=0,sticks=0
for(let u=250;u<900;u+=9)for(let v=250;v<900;v+=9){
 const s=new Float32Array(m.memory.buffer,m.brushNear(u,v),513).slice()
 for(let k=0;k<s[0];k++){
  const [i,j,layer,,,,size,rock]=s.subarray(1+8*k,9+8*k)
  const q=at(m.standBush(i,j,layer))
  if(rock){assert.equal(q,0);continue}
  assert(q,'a bush has info');if(size<.05)continue
  bushes++;const g=things.growing(q);sticks+=!g.alive
  assert.equal(g.alive,q[3]<0);if(q[0]>16&&!g.alive)assert.equal(q[1],0)
 }
}
assert(bushes>300&&sticks>.03*bushes&&sticks<.2*bushes,bushes+' bushes, '+sticks+' dead')
console.log('Plants say what they show',{share:+share.toFixed(3),oldest:Math.round(Math.max(...dead)),trees,snags,bushes,sticks})
