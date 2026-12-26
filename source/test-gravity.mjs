import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const worlds='const {localGravity,gravityHere,thrownGravity}=(()=>{'+['physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+'\nreturn {localGravity,gravityHere,thrownGravity}})()\n'
const lib=worlds+['kinds','makings','joinery','builder','timber-physics'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const simulate=Function('pieces','footing','fps',lib+`
const g=createJoinery(),beams=new Map(),moves=[]
const options={beams,timberId:a=>a.join(':'),fallen:new Map(),settlement:-1}
const make=()=>{
 const list=pieces.map((p,i)=>({pose:p,ids:[i,1],stage:3,placed:true}))
 const group=list.length>1?new Set(list):null
 for(const t of list){t.group=group;beams.set(t.ids.join(':'),t)}
 return list
}
const shop=timberWorkshop(g,options),list=make()
const sim=timberPhysics(g,shop,beams,()=>({footing}),(t,data)=>{moves.push(data);shop.replay(t.ids,data,'physics')})
sim.wake(list[0]);sim.tick(0)
let spin=0,restMin=Infinity,restMax=-Infinity
for(let i=1;i<=fps*7;i++){
 sim.tick(i/fps);spin=Math.max(spin,Math.abs(list[0].spin||0))
 if(i>=fps*5){
  restMin=Math.min(restMin,list[0].pose[2])
  restMax=Math.max(restMax,list[0].pose[2])
 }
}
const sleeping=!sim.moving
sim.flush()
const replay=make()
for(const a of moves)shop.replay([0,1],a,'physics')
return {poses:list.map(t=>t.pose),replay:replay.map(t=>t.pose),moves,spin,sleeping,rock:restMax-restMin}
`)
const hill=(x,y)=>Math.max(0,4-y*.38)
const log=[-1,0,6,1,0,6,.2,0,4]
const a=simulate([log],hill,60)
console.log('hill',a.poses,a.spin)
assert(a.spin>30&&a.poses[0][1]>10&&Math.abs(a.poses[0][2]-.2)<.02)
assert.deepEqual(a.poses,a.replay)
for(const fps of [15,30,120])assert.deepEqual(simulate([log],hill,fps).poses,a.poses)
const post=x=>[x,0,0,x,0,3,.14,0,4]
const beam=[-.2,0,3.24,3,0,3.24,.24,0,4]
const fall=simulate([post(0),beam],()=>0,60)
console.log('tipped',fall.poses)
assert(fall.poses[1][5]<.35)
assert.deepEqual(fall.poses,fall.replay)
const safe=simulate([post(0),beam,post(2.8)],()=>0,60)
assert.equal(safe.moves.length,0)
console.log('Roll, support polygon, tipping and journal replay passed')

// A long falling log can cross the ground with its far tip in one step.
// Inspect every display sample before flush, which would hide a live wobble.
for(const [len,angle,grade] of [[3,.7,0],[5,.47,0],[7,.27,0],[7,-.27,0],[5,.7,.03]]){
 const x=len*.5*Math.cos(angle),z=len*.5*Math.sin(angle),h=1+Math.abs(z)
 let reference
 for(const fps of [120,60,24]){
  const v=simulate([[-x,0,h-z,x,0,h+z,.18,0,4]],x=>x*grade,fps)
  assert(v.rock<.001,'Resting tip oscillated by '+v.rock+' m')
  assert(v.sleeping&&v.moves.length===1,'Expected a single settled transform')
  const [a,,u,b,,w]=v.poses[0]
  assert(Math.abs(u-a*grade-.18)<.025&&Math.abs(w-b*grade-.18)<.025)
  assert.deepEqual(v.poses,v.replay)
  if(reference)assert.deepEqual(v.poses,reference)
  reference=v.poses
 }
}
console.log('Angled falls settle at both ends without a repeating pivot')

// A shallow overlap must never let interior courses take turns raising
// each other. Simulate both update orders and a stack falling onto another.
const piles=Function('reverse','height',lib+`
 const g=createJoinery(),beams=new Map(),options={beams,timberId:a=>a.join(':'),fallen:new Map(),settlement:-1}
 const shop=timberWorkshop(g,options)
 function pile(id,z){
  const group=new Set()
  for(let i=0;i<6;i++){
   const h=z+.18+i*.33,t={stage:3,placed:true,ids:[id,i],group,pose:[-1.5,0,h,1.5,0,h,.18,0,4]}
   group.add(t);beams.set(t.ids.join(':'),t)
  }
  return [...group][0]
 }
 const a=pile(1,0),b=pile(2,height)
 const sim=timberPhysics(g,shop,beams,()=>({footing:()=>0}),(t,data)=>shop.replay(t.ids,data,'settle'))
 for(const t of reverse?[b,a]:[a,b])sim.wake(t)
 let peak=0
 for(let i=0;i<300;i++){
  sim.tick(i/60)
  peak=Math.max(peak,a.pose[2],b.pose[2])
 }
 return [a.pose[2],b.pose[2],peak]
`)
for(const reverse of [true,false]){
 const overlap=piles(reverse,0)
 assert(overlap[2]<.19,'Crossing walls climbed '+overlap)
 const [base,upper]=piles(reverse,4)
 assert(Math.abs(base-.18)<.01&&Math.abs(upper-2.19)<.01,'Vertical stack '+[base,upper])
}
console.log('Overlapping assemblies cannot lift each other. Dropped walls settle on the upper course.')

// Count terrain calls instead of asserting a machine-dependent frame
// time. A square has four bearing runs regardless of how high it gets.
function frame(rows,missing=false){
 const poses=[]
 for(let i=0;i<rows;i++)for(let face=0;face<4;face++){
  if(missing&&i===1&&!face)continue
  const z=.065+.13*i
  const xy=[[1,0],[0,1],[-1,0],[0,-1]],[x,y]=xy[face]
  poses.push([-1.5*x+1.32*y,-1.5*y-1.32*x,z,1.5*x+1.32*y,1.5*y-1.32*x,z,.18,0,4,-y,x,0,.065,58])
 }
 let calls=0
 const result=simulate(poses,()=>{calls++;return 0},60)
 assert(result.sleeping)
 assert.equal(result.moves.length,0)
 return calls
}
const low=frame(2),high=frame(32)
assert.equal(high,low,'Buried courses were tested as additional feet')
assert(frame(32,true)>high,'A gap must break the support run')
console.log('8 and 128 piece frames use the same',low,'terrain probes. Gaps stay distinct.')
