// Walking, landing and climbing keep time with each world's gravity.
import assert from 'node:assert/strict'
import {game,wasm as m} from './timber-fixture.mjs'
const s=game.s
// Level open ground, so that only the stride moves the lens.
let X,Y
find:for(X=-300;X<300;X+=20)for(Y=-900;Y<-300;Y+=20){
 let low=1e9,high=-1e9
 for(let d=-2;d<36;d++){const z=m.footing(X,Y+d,1e3);low=Math.min(low,z);high=Math.max(high,z)}
 if(high-low<.12)break find
}
function walk(body,boost){
 game.at(X,Y);parkour.stop(s)
 Object.assign(s,{walk:true,third:false,body,yaw:0,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0,falling:false,wings:false,plantTime:-10})
 const h=[];let from=0
 for(let i=0;i<360;i++){game.walkStep(s,{forward:1,side:0,boost});if(i===240)from=s.stride;if(i>120){s.accumulator=0;h.push(game.walkingView(s).h)}}
 const jumps=h.slice(1).map((v,i)=>Math.abs(v-h[i]))
 return {stride:s.stride-from,v:s.v,sway:Math.max(...h)-Math.min(...h),step:Math.max(...jumps)}
}
for(const boost of [false,true]){
 const [earth,moon,mars]=[0,1,2].map(b=>walk(b,boost))
 assert(Math.abs(moon.stride/earth.stride-.41)<.02,'Moon steps '+moon.stride/earth.stride)
 assert(Math.abs(mars.stride/earth.stride-.62)<.02,'Mars steps '+mars.stride/earth.stride)
 assert(Math.abs(moon.v-earth.v)<.2,'the stick still sets the speed')
 assert(earth.sway<.08&&moon.sway>.09&&moon.sway<.2&&mars.sway>.05&&mars.sway<moon.sway,'float '+[earth.sway,mars.sway,moon.sway])
 assert(moon.step<.012,'the lens floats without a jolt '+moon.step)
}
// A slower walk takes shorter steps, and never more of them than a brisk one.
{
 const gait=forward=>{
  walk(0,false);let from=0,x=0
  for(let i=0;i<360;i++){game.walkStep(s,{forward,side:0});if(i===120)from=s.stride;if(i>120)x+=s.v/120}
  return {length:x*Math.PI/(s.stride-from),beat:(s.stride-from)/Math.PI/(239/120)}
 }
 const all=[.1,.3,.5,.7,.85,1].map(gait)
 all.forEach((g,i)=>i&&assert(g.length>all[i-1].length-.01&&g.beat>all[i-1].beat,'gait '+JSON.stringify(all)))
 assert(all[0].length<.75&&Math.abs(all.at(-1).length-1.41)<.03,'step '+JSON.stringify(all))
}
// The knees take longer to straighten after the same landing.
const dip=body=>{
 game.at(X,Y);Object.assign(s,{body,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0,falling:false})
 for(let i=0;i<60;i++)game.walkStep(s,{})
 s.plantTime=s.time;s.plantForce=.7;let n=0
 for(let i=0;i<240;i++){game.walkStep(s,{});s.accumulator=0;if(game.walkingView(s).h<1.71)n++}
 return n
}
const [a,b]=[dip(0),dip(1)]
assert(a>20&&b/a>2&&b/a<2.8,'landing '+[a,b])
s.body=0
console.log('Steps, float and landings slow down on Mars and more on the Moon, at the same speed')
