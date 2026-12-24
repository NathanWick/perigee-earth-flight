// Test the live vehicle adapter and both rendering paths against the
// production Atlantic survey. All modes inspect the same camera and tide.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const code=['physics','universe','ocean','submarine','aiming','buggy'].map(n=>read('public/'+n+'.js','utf8')).join(';\n')
const s={walk:true,body:0,third:false,yaw:0,tilt:.2,ship:{lat:0,lon:0},feet:0}
const local=q=>[(q.lon+111.7462*Math.PI/180)*6371000*Math.cos(33.31*Math.PI/180),(q.lat-33.31*Math.PI/180)*6371000]
const env={},alpine={hydro:()=>m,local}
const buggy=Function('globalThis','alpine','s',code+';const submarine=globalThis.submarine;return buggy')(env,alpine,s)
const {submarine:sub}=env
assert(sub.toggle('titanic'))
assert(s.third&&s.rover.sub&&s.rover.lamps&&!s.rover.god)
const config=new Float32Array(m.memory.buffer,m.config(),256),pose=new Float32Array(m.memory.buffer,m.playerPose(),41)
const width=420,height=240
function view(gpu=false){
 const [x,y]=local(s),yaw=s.yaw,a=Math.sin(yaw),b=Math.cos(yaw),j=Math.sin(s.tilt),k=Math.cos(s.tilt)
 const arm=s.third?7.5:0,off=[-arm*a*k,-arm*b*k,arm*j]
 const u=x+off[0],v=y+off[1]
 config.set([u,v,off[2],3,0,0,1.235,b,-a,0,a*j,b*j,k,a*k,b*k,-j,0])
 config[20]=config[128]=config[131]=1;config[21]=s.feet
 config[241]=u-config[0];config[242]=v-config[1]
 config.set([1,-.52,-.68,.53,1,.3,-.52,-.68,.53,0],170)
 pose.set([0,...off,+s.third]);buggy.pose(pose,s)
 m.diveView(1);m.render(width,height,+gpu,0)
 const count=m.triangles()
 assert(count>3000&&count<300000)
 if(gpu){
  const vertices=new Float32Array(m.memory.buffer,m.geometry(),12*count)
  for(let i=0;i<vertices.length;i+=4)assert(Number.isFinite(vertices[i]+vertices[i+1]+vertices[i+2]))
  return count
 }
 const pixels=new Uint8Array(m.memory.buffer,m.framebuffer(),width*height*4)
 let sum=0
 for(let i=0;i<pixels.length;i+=4)sum+=pixels[i]+pixels[i+1]+pixels[i+2]
 return {count,light:sum/(width*height)}
}
const normal=view()
assert.equal(view(true),normal.count)
sub.lamps()
const dark=view()
assert(normal.light>dark.light+8,'headlamps illuminate the wreck')
sub.flood()
const flood=view()
assert(flood.light>normal.light+15,'daylight mode')
s.third=false
assert(view().count<flood.count,'cabin replaces the exterior')
const prior=buggy.snapshot()
buggy.validate(prior);delete s.rover;buggy.restore(prior,true)
assert(!s.rover.lamps&&s.rover.god&&s.rover.sub)
assert.equal(s.rover.depth,-s.feet)
const [startX,startY]=local(s)
// Tonnes of boat and water: no jump to full speed.
for(let i=0;i<12;i++)buggy.drive(s,1/60,{forward:1,boost:true})
assert(s.v>.2&&s.v<3,'thrusters build up speed '+s.v)
for(let i=0;i<168;i++)buggy.drive(s,1/60,{forward:1,boost:true})
const [x,y]=local(s)
assert(Math.hypot(x-startX,y-startY)<34,'bow stops against the real wreck')
for(let i=0;i<60;i++)buggy.drive(s,1/60,{lift:-1,boost:true})
assert(s.rover.depth<=m.oceanDepth(...local(s))-1)
assert(buggy.toggle());assert(s.swim&&!s.rover)
assert(sub.toggle());assert(s.rover.depth>=1.45)
assert(sub.leave())
m.diveView(0)
console.log('Submarine · lamp shadows, daylight mode, cockpit, GPU vertices, vehicle save, wreck sweep and surface return passed')
