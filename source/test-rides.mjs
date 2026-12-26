// Loose things of the open world on a vehicle: a stone, a loaf, a log. They go
// along by the rule in public/frames.js, turn with it, slide when it brakes
// harder than they grip, and leave over the edge.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import './timber-fixture.mjs'
const src=n=>read('public/'+n+'.js','utf8')
const lib='const {localGravity,gravityHere,thrownGravity}=(()=>{'+['physics','universe'].map(src).join('\n')+'\nreturn {localGravity,gravityHere,thrownGravity}})()\n'+['frames','kinds','makings','joinery','builder','bodies','timber-physics'].map(src).join('\n')
const near=(a,b,by,text)=>assert(Math.abs(a-b)<=by,(text||'')+' '+[a,b])
// A truck that drives straight and then keeps to one circle.
const drive=Function(lib+`
 const top=f=>f<-1?1:1.9
 return (V,w,seconds,bumpy=0)=>{
  const c={kind:'vehicle',p:[0,0,0],v:[0,V,0],top,body:{box:{front:2.8,back:-2.8,left:-1.3,right:1.3,keel:.5,top:1.9},spin:0}}
  // It gathers speed at 5 m/s2, holds its way for a second, and then turns.
  const T=V/5,way=t=>t<T?2.5*t*t:2.5*T*T+V*(t-T)
  const at=t=>{const tip=bumpy*Math.sin(2*t),C=Math.cos(tip),S=Math.sin(tip),turning=t>=T+1&&w,yaw=turning?w*(t-T-1):0,r=turning?V/w:0,v=Math.min(V,5*t)
   c.p=turning?[r*(1-Math.cos(yaw)),way(T+1)+r*Math.sin(yaw),0]:[0,way(t),0];c.axes=[[Math.sin(yaw)*C,Math.cos(yaw)*C,S],[Math.cos(yaw),-Math.sin(yaw),0],[-Math.sin(yaw)*S,-Math.cos(yaw)*S,C]]
   c.v=[v*Math.sin(yaw),v*Math.cos(yaw),0];c.body.spin=turning?-w:0;return yaw}
  at(0)
  return {c,at,frames,log(fps=60){
   const g=createJoinery(),beams=new Map(),shop=timberWorkshop(g,{beams,timberId:a=>a.join(':'),fallen:new Map(),settlement:-1})
   const t={pose:[-.3,-2.4,1.2,-.3,-1.2,1.2,.15,0,4],ids:[0,1],stage:3,placed:true};beams.set('0:1',t)
   const m={footing:()=>0,memory:new Float32Array(9),contactSites(){return 0},contactStamp:()=>0}
   const animals=()=>[{rig:c,hull:physicalBodies.hull({x:c.p[0],y:c.p[1],yaw:Math.atan2(c.axes[0][0],c.axes[0][1]),length:2.8,width:1.3,z:0,low:.5,high:1}),x:c.p[0],y:c.p[1],z:0,h:3,r:3,mass:3000,moving:true,velocity:c.v,carrier:c}]
   const sim=timberPhysics(g,shop,beams,()=>m,(t,args)=>shop.replay(t.ids,args,'gravity'),null,animals)
   // Parked first, and asleep.
   sim.wake(t);for(let i=0;i<=120;i++)sim.tick(i/60-2)
   const [o]=animals();sim.unseat(o.hull,c,c);sim.tick(0)
   for(let i=1;i<=fps*seconds;i++){at(i/fps);sim.tick(i/fps)}
   sim.flush();return frames.local(c,g.mid(t.pose))
  }}
 }`)()
for(const [v,w] of [[6,.4],[20,0],[12,.25]])for(const fps of [6,20,60,144]){const p=drive(v,w,8).log(fps);const by=.06;near(p[0],-1.8,by,'the log stays '+[v,w,fps]);near(p[1],-.3,by,'sideways '+[v,w,fps]);near(p[2],1.15,.02)}
for(const fps of [6,60]){const p=drive(12,.25,8,.35).log(fps);near(p[0],-1.8,.1,'up and down a steep road '+fps);near(p[2],1.15,.03)}
assert(drive(20,.6,8).log()[2]<.3,'too fast in the bend: it goes over the side')

const {frames}=drive(0,0,0),up=[0,0,1]
{
 const {c,at}=drive(8,.3,0),o={p:[.4,-2,1],v:[0,0,0],axes:frames.upright},on=frames.under([c],[.4,-2,1.05])
 assert.equal(on.of,c);near(on.z,1,1e-9);assert.equal(frames.under([c],[.4,-2,.5]),null,'the bed is above it');near(frames.under([c],[0,0,5]).z,1.9,1e-9);assert.equal(frames.under([c],[4,0,5]),null)
 frames.lie(o,c);let was=[...c.v]
 for(let i=1;i<=300;i++){at(i/60);assert(frames.lug(o,was,1/60,9.81));was=[...c.v]}
 const p=frames.local(c,o.p);near(p[0],-2,.02);near(p[1],.4,.02);near(Math.atan2(o.axes[0][1],o.axes[0][0]),-.3*(5-8/5-1),.02,'it turned along')
 // An emergency stop: forward as far as the cab. The way off it is a hard start.
 c.v=[0,0,0];for(let i=0;i<120;i++){assert(frames.lug(o,was,1/60,9.81));was=[...c.v]}
 const q=frames.local(c,o.p);assert(q[0]>-1.6&&q[0]<=-1&&q[2]<1.01,'it stops at the cab '+q)
 let off=false;for(let i=0;i<120&&!off;i++){const f=c.axes[0];c.v=f.map(n=>n*(i+1)/60*16);c.p=c.p.map((n,k)=>n+c.v[k]/60);off=!frames.lug(o,was,1/60,9.81);was=[...c.v]}
 assert(off,'a hard start leaves it behind');frames.free(o);assert(!o.rest&&Math.hypot(...o.v)>1,'and it keeps its way')
}
{
 // A slow computer sees the same.
 const run=fps=>{const {c,at}=drive(8,.3,0),o={p:[.4,-2,1],v:[0,0,0],axes:frames.upright};frames.lie(o,c);let was=[...c.v];for(let i=1;i<=4*fps;i++){at(i/fps);frames.lug(o,was,1/fps,9.81);was=[...c.v]};return frames.local(c,o.p)}
 for(const fps of [4,15,120]){const p=run(fps);near(p[0],-2,.05,fps+' pictures a second');near(p[1],.4,.05)}
}
console.log('Stones and logs ride on a truck: straights, bends, an emergency stop and over the edge')
