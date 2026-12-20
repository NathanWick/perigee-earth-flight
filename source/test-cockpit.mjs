// Check both transfer directions and the actual packed ship. Keep the
// camera stationary during the test to catch stale depth and hull caches.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=n=>read('public/'+n+'.js','utf8')
Function('assert',src('physics')+'\n'+src('universe')+`
for(const id of [0,1,2,3,4])for(const side of [-1,1]){
 const q=home()
 board(q);q.body=id;setGeo(q,.44,.45,-.86,0);exitShip(q,false)
 q.lat=q.ship.lat;q.lon=q.ship.lon
 chartMove(q,side*5*Math.cos(q.ship.yaw),-side*5*Math.sin(q.ship.yaw))
 assert(wingTransfer(q,true));assert.equal(q.exitHop.side,side)
 for(const boarding of [true,false]){
  if(!boarding)exitShip(q,true)
  let crosses=0,raised=false,closed=false
  for(let i=0;i<850&&q.exitHop;i++){
   const a=q.exitHop
   if(a.door===1)raised=true
   if(a.seat>0&&a.seat<1){
    crosses++
    assert.equal(a.door,1)
   }
   if(raised&&a.door===0)closed=true
   assert(Number.isFinite(a.facing+q.jump+a.door+a.seat))
   stepExit(q,1/120)
  }
  assert(crosses>36&&closed&&!q.exitHop&&q.walk!==boarding)
 }
}
`)(assert)
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const hull=read('public/hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256),pilot=new Float32Array(m.memory.buffer,m.playerPose(),19)
const parked=new Float32Array(m.memory.buffer,m.parked(),16)
const z=m.landingHeight(0,0,0,0)+m.terrainLevel(0,0)
c.set([0,-5,z,0,0,-1,1.6,1,0,0,0,0,1,0,1,0,1,0,5,0,1,0,0])
c[114]=c[128]=c[131]=c[132]=c[144]=1
for(const mode of [1,2]){
 for(const open of [0,.5,1,.5,0]){
  pilot[16]=open;c[3]+=.03
  m.render(400,300,mode,hull.length/16)
  if(mode===2){
   assert.equal(parked[0]>0,!open,'only one copy of the hull')
   if(!open)continue
  }
  const first=mode===2?m.stillEnd():0
  const mesh=new Float32Array(m.memory.buffer,m.geometry()+16*first,4*(m.triangles()*3-first))
  let peak=-10
  for(let i=0;i<mesh.length;i+=4){
   if(Math.abs(mesh[i])<.57&&Math.abs(mesh[i+2]-5)<1.72)peak=Math.max(peak,mesh[i+1])
  }
  assert(open===1?peak>2.36:open?peak>1.85:peak>1.25&&peak<1.4,[mode,open,peak])
 }
}
console.log('Both boarding sides, five worlds and the hinged cockpit in immediate and streamed geometry passed')
