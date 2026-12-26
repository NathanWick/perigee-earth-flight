// Doors in the towns and on the farms: the same as Pinecrest's, wherever a
// building was put up with one, facing any way, hinged or sliding.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8')
const s={walk:true,body:0,time:0,yaw:0,tilt:.05,jump:0,x:0,y:0,feet:0}
const posts=[]
Object.assign(globalThis,{s,peers:new Map(),alpine:{local:q=>[q.x??q.lon,q.y??q.lat],hydro:()=>m,elevation:()=>0},
 things:{define(){},swingTime:kg=>.3+kg/200,ease:t=>t},liveWorld:{on(){},post:a=>posts.push(a)}})
const source=['kinds','makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','farmland','townland','characters','townsfolk','tamarack','commons','village-doors'].map(file).join('\n;')
const {civic,villageDoors}=Function('$',source+';return {civic,villageDoors}')(()=>({}))
civic.install(m,[])
const door=i=>{const p=m.doorAt(i);if(!p)return;const [x,y,z,half,tall,state,swing,there,ax,ay,leaves,hang]=new Float32Array(m.memory.buffer,p,12);return {i,x,y,z,half,tall,state,swing,there,ax,ay,leaves,slides:hang>2}}
const all=()=>Array.from({length:m.doorLimit()},(_,i)=>door(i)).filter(Boolean)
const list=all()
assert(list.length>=50,'every house, shop and farmhouse has one '+list.length)
assert(list.every(d=>d.i>=24&&d.there),'the village keeps the first numbers')
assert(list.some(d=>d.slides)&&list.some(d=>d.leaves===1)&&list.some(d=>d.leaves===2)&&new Set(list.map(d=>d.ax)).size>1)
const pass=t=>{for(let i=0;i<t*50;i++){s.time+=.02;villageDoors.tick()}}
// A walker of ordinary height fits between the floor and what is above it.
const open=d=>{for(let v=-1;v<=1;v+=.05){const x=d.x-v*d.ay,y=d.y+v*d.ax;if(m.ceiling(x,y,d.z+.5)<d.z+1.9)return false}return true}
const stand=(d,v)=>{s.x=d.x-v*d.ay;s.y=d.y+v*d.ax;s.yaw=Math.atan2(d.ay*Math.sign(v),-d.ax*Math.sign(v));s.feet=d.z;s.time+=1;villageDoors.tick();return villageDoors.use(s.x,s.y)}
for(const d of list){
 assert(open(d),'it stands open and the way in is clear '+d.i)
 for(const side of [-1,1]){
  let use=stand(d,side*1.3)
  assert.equal(use?.label,'Close door','door '+d.i+' from '+side);assert.equal(use.village,d.i)
  const hand=villageDoors.press(d.i);assert(hand&&!hand.open)
  const [x,y]=hand.at();assert(Math.hypot(x-d.x,y-d.y)<2.6*d.half+1,'the hand reaches a leaf')
  pass(1.6);assert.equal(door(d.i).swing,0);assert(!open(d),'a shut door is in the way '+d.i)
  use=stand(d,side*1.3);assert.equal(use.label,'Open door')
  assert(villageDoors.press(d.i).open);pass(1.6)
  if(!d.slides&&m.doorFits(d.i,-side))assert.equal(door(d.i).state,-side,'away from whoever opens it')
  assert(open(d),'and open again '+d.i)
 }
 assert.equal(stand(d,.1)?.label,'Close door');assert.equal(villageDoors.press(d.i),'blocked')
 assert(!stand(d,3.4))
}
assert.deepEqual(posts[0],[12,24,0])
// It goes with its house.
const home=list.find(d=>!d.slides);assert(m.edit(Math.floor(home.x-home.ay*3),Math.floor(home.y+home.ax*3),0,236))
assert(!door(home.i).there);assert(!stand(home,1.3)?.label)
assert.equal(all().filter(d=>d.there).length,list.length-1)
// Built again, everything has the number it had.
civic.install(m,[]);assert.deepEqual(all().map(d=>[d.i,d.x,d.y]),list.map(d=>[d.i,d.x,d.y]))
console.log('doors: ok')
