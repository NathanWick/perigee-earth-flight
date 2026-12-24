// Thrown and dropped things must fall as hard as the player beside them,
// rise before they fall, go less far when heavy and follow local gravity.
import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,wasm} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
const lib=Function('globalThis',source('physics')+source('universe')+'\nreturn {thrownGravity,dropTime,footGravity,localGravity}')
// A flat floor and one object of a known weight in the hand.
function toss(weight,{tilt=0,world=0,fps=60,drop=false,east=0}={}){
 const env={groundId:world,worldContent:{get:()=>false}},physics=lib(env)
 const s={walk:true,feet:0,jump:0,jv:0,east,north:0,yaw:0,tilt,body:world,third:false}
 const field={id:1,yaw:0};let held=field
 env.fieldItems={get heldItem(){return held},dimensions:()=>({width:.2,depth:.2,height:.1,weight}),
  releaseCargo(o){field.cargo=o;held=null;return true},save(){}}
 const mesh={footing:()=>0,torchSolid:()=>false,terrainLevel:()=>0}
 Function('globalThis','s','alpine','thrownGravity',aimingCode+source('cargo'))(env,s,{local:()=>[0,0],hydro:()=>mesh},physics.thrownGravity)
 assert(env.cargo.throw(drop))
 const o=field.cargo,from={...o},path=[]
 let peak=o.z,time=0,far,impact
 for(let i=0;i<fps*20&&field.cargo;i++){
  const v=o.vz
  env.cargo.step(1/fps,s)
  path.push([o.x,o.y,o.z,o.vz]);peak=Math.max(peak,o.z)
  if(far==null){time+=1/fps;if(o.vz>v||o.place==='ground'){far=Math.hypot(o.x-from.x,o.y-from.y);impact=-v}}
 }
 assert(!field.cargo,'it comes to rest')
 return {rise:peak-from.z,time,far,impact,path,physics,rest:Math.hypot(o.x-from.x,o.y-from.y)}
}
const stick=toss(.32)
assert(Math.abs(stick.physics.dropTime(1)-Math.sqrt(2/23.17))<.002)
const {path,physics}=stick
// Same pull as the walker, both on the way up and on the way down.
const pull=i=>(path[i-1][3]-path[i][3])*60
const up=path.findIndex((p,i)=>i&&p[3]>0),down=path.findIndex(p=>p[3]<-1)+1
assert(Math.abs(pull(up)-physics.footGravity({body:0,jv:1}))<.1,'rising pull '+pull(up))
assert(Math.abs(pull(down)-physics.footGravity({body:0,jv:-1}))<.1,'falling pull '+pull(down))
assert(stick.rise>.25,'a level throw climbs first, '+stick.rise)
assert(stick.far>4&&stick.far<7,'range '+stick.far)
assert(stick.rest-stick.far<1.2,'it does not skid on, '+(stick.rest-stick.far))
// It lands steeply, unlike the old flat glide.
assert(stick.impact*stick.time/stick.far>.6,'steep landing')
console.log('Level throw rises '+stick.rise.toFixed(2)+' m, lands '+stick.far.toFixed(1)+' m away after '+stick.time.toFixed(2)+' s')
const ranges=[.03,.85,2.3,18,46].map(w=>toss(w).far)
assert(ranges.every((r,i)=>!i||r<ranges[i-1]*.95),'heavier goes less far '+ranges)
assert(ranges.at(-1)<1.2)
console.log('Range by weight: '+ranges.map(n=>n.toFixed(1)).join(', ')+' m')
// The frame rate must not turn the fall into slow motion.
for(const fps of [12,30,144]){
 const other=toss(.32,{fps})
 assert(Math.abs(other.time-stick.time)<=1.5/Math.min(fps,60)&&Math.abs(other.rest-stick.rest)<.35,fps+' fps')
}
// Aiming down is a soft toss close by, aiming up reaches further.
assert(toss(.32,{tilt:.6}).far<2.4&&toss(.32,{tilt:-.4}).far>stick.far)
// Lower gravity elsewhere gives longer, slower arcs in the right order.
const moon=toss(.32,{world:1}),mars=toss(.32,{world:2})
assert(moon.time>mars.time*1.3&&mars.time>stick.time*1.3&&moon.far>mars.far&&mars.far>stick.far)
console.log('Air time on Earth, Mars, Moon: '+[stick,mars,moon].map(o=>o.time.toFixed(2)).join(', ')+' s')
// A log that is launched falls just as hard and reaches the ground.
{
 const s=game.s,X=0,Y=-30,ground=wasm.terrainLevel(X,Y),token='77'.padStart(16,'0')+'0'.repeat(16)
 game.at(X,Y-6);Object.assign(s,{feet:wasm.terrainLevel(X,Y-6)})
 assert(game.forge.campEdit(0,0,[4,0,250,18,0x70432a,...[X,Y,ground+3].map(n=>Math.round(n*1000)),0,0,0],234,token))
 game.frame(0)
 const log=game.kit.shop.lookup(game.kit.address(token)),height=()=>(log.pose[2]+log.pose[5])/2
 game.kit.dynamics.launch(log,()=>[0,2,2])
 const z=[height()]
 for(let i=0;i<150;i++){s.time+=1/60;game.frame(0);z.push(height())}
 const top=z.indexOf(Math.max(...z)),fall=n=>z[top]-z[top+n]
 assert(top>4&&top<14,'it rises first '+top)
 assert(fall(20)>.8*23.17/2/9&&fall(20)<1.1*23.17/2/9,'fall in a third of a second '+fall(20))
 assert(z.at(-1)-ground<.5&&Math.abs(z.at(-1)-z.at(-9))<.01,'it lands and lies still')
 // Even a very fast piece must survive a reload in the unchanged format.
 game.kit.dynamics.launch(log,()=>[30,0,20])
 const [row]=game.kit.dynamics.saveMotion()
 assert(row.length===7&&Math.hypot(...row.slice(2,5))<20)
 game.kit.dynamics.clear()
}
console.log('Thrown things fall with the weight of the player beside them')
