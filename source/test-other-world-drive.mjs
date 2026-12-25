// A vehicle is driven on whichever world is loaded, not only on Earth. The
// walker's step, taken from a seat, drops the height the picture needs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const js=name=>readFileSync('public/'+name+'.js','utf8')
const world=Function('calls','groundId',js('physics')+js('universe')+`
 globalThis.groundId=groundId
 const buggy={drive:(q,dt,input)=>{calls.drive++;calls.forward=input.forward},coast:()=>calls.coast++},s=home()
 return {s,fly}`)
for(const ground of [0,1,2]){
 const calls={drive:0,coast:0},{s,fly}=world(calls,ground)
 s.body=ground;s.walk=true;s.feet=6582.7;s.rover={z:6582.7,heading:0,kind:'buggy'}
 fly(s,.1,{forward:1})
 assert(calls.drive>=5&&calls.forward===1,'nobody drives on world '+ground)
 assert.equal(s.feet,6582.7,'the driver lost their height on world '+ground)
 delete s.rover
 calls.coast=0;fly(s,.1,{});assert(calls.coast>=5,'parked vehicles stand still on world '+ground)
 // The fleet belongs to the ground that is loaded, not to a planet in passing.
 calls.coast=0;s.walk=false;s.body=ground?0:1;fly(s,.02,{});assert.equal(calls.coast,0)
}
// A saved vehicle comes back on the world it was left on.
globalThis.physicalBodies={pull:1,hull:q=>q,bed:(m,x,y,z)=>z,gravity:()=>9.81}
const fleet=Function('groundId',js('buggy')+`
 globalThis.groundId=groundId
 const fieldcraft={},s={body:groundId,walk:true,x:0,y:0,lat:0,lon:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 m={modified:()=>0,elevation:()=>0,terrainLevel:()=>0,waterDepth:()=>0,ceiling:()=>99999,footing:()=>0},
 alpine={local:q=>[q.x||0,q.y||0],height:()=>0,hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=()=>{},surfaceDelta=()=>[0,0,0],aiming={line(){},pick:(id,line,list)=>list[0]},notify=()=>{},setGeo=()=>{}
 return {s,buggy}`)
for(const ground of [0,1]){
 const {s,buggy}=fleet(ground)
 buggy.toggle('buggy');assert(s.rover)
 const rows=JSON.parse(JSON.stringify(buggy.snapshot()))
 buggy.toggle()
 buggy.restore(rows)
 assert.equal(buggy.nearby().body,ground)
}
delete globalThis.physicalBodies;delete globalThis.groundId
console.log('Vehicles drive, coast and come back on Earth, the Moon and Mars')
