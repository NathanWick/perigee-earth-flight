// Boots belong on the floor of the cave the explorer stands in, never on the
// land above it. A cave that nobody has dug has no cut to mark it.
import assert from 'node:assert/strict'
import {game as g,wasm as m} from './timber-fixture.mjs'
const {s,at,step,local}=g
Object.assign(s,{walk:true,third:true})
const boots=()=>{
 const p=g.pose()
 assert.equal(p[23],1,'standing pose')
 return [p[29],p[32],p[26]]
}
function stand(x,y,z,yaw){
 at(x,y)
 Object.assign(s,{feet:z,yaw,wings:false,swim:false,falling:false,jump:0,jv:0,east:0,north:0,v:0,stride:0,walkOrbit:0,skid:0})
}
const natural=(x,y,z)=>!m.tubeZone(x,y)&&!m.shaftAt(x,y)&&!m.modified(Math.floor(x),Math.floor(y))&&
 m.footing(x,y,z+.05)<z+.1&&m.ceiling(x,y,z)<9999

// Level reference on open ground, in a flat spot.
let level
for(let x=40;x<4000&&!level;x+=7){
 const z=m.elevation(x,20)
 if([[1,0],[-1,0],[0,1],[0,-1]].every(([u,v])=>Math.abs(m.elevation(x+u,20+v)-z)<.02)){
  stand(x,20,undefined,0);level=boots()
 }
}
assert(level)

// Uncut caves near the start and thousands of kilometres out.
let caves=0,walls=0
for(const [cx,cy] of [[0,9000],[60000,-24000],[2772308,-686988]]){
 let here=0
 for(let j=-300;j<300;j+=6)for(let i=-300;i<300;i+=6){
  const x=cx+i+.5,y=cy+j+.5,top=m.elevation(x,y),z=m.footing(x,y,-15)
  if(top<z+12||!natural(x,y,z))continue
  const open=[[1,0],[-1,0],[0,1],[0,-1]].every(([u,v])=>natural(x+u,y+v,z)&&m.footing(x+u,y+v,z+.05)===z)
  for(let k=0;k<4;k++){
   stand(x,y,z,k*Math.PI/2)
   const p=boots()
   if(open)p.forEach((v,i)=>assert(Math.abs(v-level[i])<.02,`Boots ${(v-level[i]).toFixed(2)} m off the cave floor at ${[x,y,z]}`))
   // One metre ledges are real treads. The land overhead is not.
   else{walls++;assert(p[0]-level[0]<.79&&p[1]-level[1]<.79,'Boot lifted into a cave wall at '+[x,y,z])}
  }
  here++
 }
 assert(here>20,'No cave found near '+[cx,cy]);caves+=here
}
assert(walls>20)
console.log(caves,'spots in uncut caves keep both boots on the floor')

// In a surveyed gallery, face the wall at arm's length.
let faced=0
for(let y=300;y<900;y+=9.5){
 const x=m.tubePath(-131072,y,0),z=m.tubeBed(x,y)
 if(!(m.rockStep(x,y,z,.53)<1e6))continue
 stand(x,y,m.rockStep(x,y,z,.53),Math.PI/2)
 for(let i=0;i<900;i++)step({forward:1})
 for(let i=0;i<90;i++)step({})
 if(s.jump||s.swim||!s.feet)continue
 const p=boots()
 if(m.rockStep(local()[0]+.5,local()[1],s.feet,1.025)<1e6)continue
 faced++
 assert(p[0]-level[0]<.79&&p[1]-level[1]<.79,'Boot lifted by the wall at '+local())
}
assert(faced>10,'walls faced '+faced)
console.log(faced,'gallery walls faced without lifting off')
