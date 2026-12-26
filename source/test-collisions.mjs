// Exercise the shipping fixed-step solver with a repeatable incline, then
// use the actual terrain and edit journal in an isolated game world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,frame,stems,wasm,data,restore} from './timber-fixture.mjs'
const worlds='const {localGravity,gravityHere,thrownGravity}=(()=>{'+['physics','universe'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+'\nreturn {localGravity,gravityHere,thrownGravity}})()\n'
const lib=worlds+['kinds','makings','joinery','builder','timber-physics'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const hill=Function('options',lib+`
 const {side=0,fps=60,kind=0,mass,rail,high=false,clear=false,group=false}=options
 const g=createJoinery(),beams=new Map(),edits=[]
 const shop=timberWorkshop(g,{beams,timberId:a=>a.join(':'),fallen:new Map(),settlement:-1})
 function piece(i,p){
  const t={pose:p,ids:[i,1],stage:3,placed:true}
  beams.set(i+':1',t)
  return t
 }
 const t=piece(0,[-1.5,0,4.2,1.5,0,4.2,.2,0,4])
 if(group){
  const u=piece(1,[-1.5,0,4.6,1.5,0,4.6,.2,0,4])
  t.group=u.group=new Set([t,u])
 }
 if(rail)piece(2,rail)
 const y=5,footing=(x,y)=>Math.max(0,4-.38*y),z=footing(side,y)+(high?3:0)
 const v=new Float32Array([1,kind,0,0,side,y,z,kind===0?6:options.height??.7,.32])
 let queries=0,speed=0,animalY=y
 const m={footing,memory:v,contactSites(){queries++;return 0},contactStamp:()=>v[0]}
 const animals=()=>mass?[{x:0,y:animalY,z:footing(0,animalY),r:.32,h:1,mass,
  push(nx,ny,d,v){speed=Math.max(speed,v);animalY+=ny*d;return d}}]:[]
 if(mass||rail||clear)v[0]=0
 const sim=timberPhysics(g,shop,beams,()=>m,(t,args)=>{edits.push(args);shop.replay(t.ids,args,'gravity')},null,animals)
 sim.wake(t)
 if(options.launch)sim.restoreMotion([[0,1,0,options.launch,0,0,0]])
 if(group)sim.restoreMotion([[0,1,0,5,0,0,0]])
 sim.tick(0)
 let furthest=0,air=0
 for(let i=1;i<=fps*6;i++){
  sim.tick(i/fps)
  const [,dy,dz]=g.mid(t.pose)
  if(dy>=4.5&&dy<7)air=Math.max(air,dz-footing(0,dy)-.2)
  furthest=Math.max(furthest,g.mid(t.pose)[1])
 }
 const stop=!sim.moving
 sim.flush()
 return {air,stop,furthest,queries,center:g.mid(t.pose),axis:g.unit(g.span(t.pose)),animalY,speed,edits}
`)
for(const fps of [15,60,120])for(const kind of [0,1,2,3]){
 const hit=hill({kind,fps})
 assert(hit.stop&&Math.abs(hit.center[1]-4.48)<.003,'A square hit must stop at bark contact')
 assert.equal(hit.edits.length,1)
 assert(hit.queries<=6,'Re-querying the forest every frame')
}
for(const fps of [15,60,120]){
 const slow=hill({kind:2,height:.3,fps})
 const fast=hill({kind:2,height:.3,launch:6,fps})
 assert(slow.furthest<4.5,'a slow log cannot climb the step')
 assert(fast.furthest>7&&fast.air>.33,'fast log must leave the ground and clear a low stone')
 assert(hill({kind:1,height:.3,launch:6,fps}).furthest<4.5,'stumps are not ramps')
}
for(const rail of [[0,5,2,0,5,5,.32,0,4],[-2,5,2.38,2,5,2.38,.32,0,4]]){
 const hit=hill({rail})
 assert(hit.stop&&Math.abs(hit.center[1]-4.48)<.003,'Passed through timber')
}
const wall=hill({group:true})
assert(wall.stop&&Math.abs(wall.furthest-4.48)<.003&&wall.center[1]<=4.48,'Bound timber passed through a tree')
const glance=hill({side:1.24})
assert(Math.abs(glance.axis[1])>.2&&glance.center[1]>5,'An end impact should redirect the log')
assert.deepEqual(hill({high:true}).center,hill({clear:true}).center,'Obstacle on another level')
const light=hill({mass:40}),heavy=hill({mass:700})
assert(light.speed>1&&heavy.animalY>5&&light.animalY>heavy.animalY+.4)
assert(light.center[1]<light.animalY-.5,'Rolled through animal')
console.log('Square and eccentric impacts, post, rail, elevation, mass and cadence passed')

const sites=(x,y)=>{
 const v=new Float32Array(wasm.memory.buffer,wasm.contactSites(x,y,0),6145)
 return Array.from({length:v[0]},(_,i)=>v.slice(1+i*8,9+i*8))
}
const tree=sites(-10,8).find(a=>a[0]===0&&Math.hypot(a[3]+10,a[4]-8)<1)
assert(tree)
const [,i,j,x,y]=tree
const atRoot=()=>sites(x,y).find(a=>a[0]<2&&a[1]===i&&a[2]===j)
wasm.fell(i,j);wasm.setCut(x,y,.8)
assert.equal(atRoot()[0],1)
assert(Math.abs(atRoot()[6]-.8)<.001)
wasm.chipStump(i,j)
assert(Math.abs(atRoot()[6]-.408)<.001)
wasm.removeStump(i,j)
assert(!atRoot())
wasm.clearGrove()
console.log('The live trunk, low stump and removed stump occupy different volumes')

// A real generated rock uphill from an open valley. Its location is only
// a test fixture. The engine derives all sites from terrain and edits.
const rock=()=>sites(-1144,54).find(a=>a[0]===3&&a[1]===-128&&a[2]===6)
const boulder=rock()
assert(boulder)
const advance=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
const center=()=>[(stems[0]+stems[3])/2,(stems[1]+stems[4])/2]
game.at(-1144,47.5)
assert(game.forge.campEdit(0,0,[4,0,220,18,0x70432a,-1143366,50158,96168,170,0,0],234))
advance(4)
const [u,v]=center()
assert(Math.abs(Math.hypot(u-boulder[3],v-boulder[4])-boulder[7]-.18)<.012)
assert.equal(stems[15],0,'Should have stopped rolling')
game.kit.flush()
const save=new Map(data)
wasm.resetWorld();restore(save)
game.at(-1144,47.5);advance(.45)
assert.deepEqual(center(),[u,v],'Save replay restarted motion')
assert(game.forge.campEdit(-128,6,[8,1,0],234))
assert(!rock())
advance(3)
assert(center()[1]>56,'Mining the boulder failed to release the log')
console.log('Generated boulder stopped timber, persisted at rest and released it on mining')

// Incline along the grain, below sliding friction. The first support may
// lie above the centre of mass. Both end rings should seat after replay.
const dropAlong=Function('angle','grade','length','fps','crest',lib+`
 const g=createJoinery(),beams=new Map(),edits=[]
 const shop=timberWorkshop(g,{beams,timberId:a=>a.join(':'),fallen:new Map(),settlement:-1})
 const x=.5*length*Math.cos(angle),z=.5*length*Math.sin(angle)
 const t={pose:[-x,0,5-z,x,0,5+z,.18,0,4],ids:[1,1],stage:3,placed:true}
 beams.set('1:1',t)
 const footing=x=>grade*x+(crest?Math.max(0,.24-Math.abs(x-.5)*.25):0)
 const sim=timberPhysics(g,shop,beams,()=>({footing}),(t,args)=>{edits.push(args);shop.replay(t.ids,args,'gravity')})
 sim.wake(t)
 for(let i=0;i<=6*fps;i++)sim.tick(i/fps)
 const p=t.pose,n=g.unit(g.span(p)),bottom=g.scale(g.unit(g.sub([0,0,1],g.scale(n,n[2]))),-.18)
 const gaps=[0,.5,1].map(f=>{const v=g.add(g.at(p,f),bottom);return v[2]-footing(v[0])})
 return {gaps,awake:sim.moving,commits:edits.length,length:Math.hypot(...g.span(p))}
`)
for(const fps of [24,60,120])for(const grade of [-.3,.2])for(const angle of [0,.35,-.5,1.1,-1.3]){
 const r=dropAlong(angle,grade,4,fps,false)
 assert(!r.awake&&r.commits===1)
 assert(Math.abs(r.length-4)<.001)
 assert(r.gaps.every(d=>Math.abs(d)<.005),JSON.stringify({grade,angle,fps,r}))
}
const ridge=dropAlong(0,.1,4,60,true)
assert(!ridge.awake&&ridge.gaps[2]>.25&&ridge.gaps[1]>0,'Do not bend a log through a ridge')
console.log('Both ends seat on uphill and downhill drops at three frame rates. A ridge remains a support.')

// Repeat on generated ground through the real frame, world journal and
// mesh buffer. Measure from the lower rim, not the axial centre of the cap.
for(const [east,north] of [[-1182,80],[-1098,77],[-1086,62]]){
 wasm.resetWorld();restore(new Map())
 game.at(east,north-3)
 const floor=(u,v)=>wasm.terrainFoot(u,v,1000)
 const h=floor(east,north)+3
 assert(game.forge.campEdit(0,0,[4,0,400,18,0x925638,east*1000,north*1000,Math.round(h*1000),0,0,0],234))
 advance(4)
 const saved=new Map(data)
 wasm.resetWorld();restore(saved);game.at(east,north-3);frame()
 const p=stems,dx=p[3]-p[0],dy=p[4]-p[1],dz=p[5]-p[2]
 const run=Math.hypot(dx,dy),len=Math.hypot(run,dz),r=p[6]
 assert(Math.abs(len-4)<.001)
 for(const i of [0,3]){
  const height=floor(p[i]+r*dx*dz/(run*len),p[i+1]+r*dy*dz/(run*len))
  assert(Math.abs(p[i+2]-r*run/len-height)<.025,'Elevated end on generated hillside '+east)
 }
}
console.log('Both ends of three hillside drops stayed within 2.5 cm of the terrain after reloading')
