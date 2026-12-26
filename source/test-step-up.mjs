// Boots go over rocks, not through them: they lift before the edge, land with
// the whole sole on top, and a walk slows as much as the
// step needs. A runner takes it in stride.
import assert from 'node:assert/strict'
import {game as g,wasm as m,c} from './timber-fixture.mjs'
const {s}=g,DT=1/120
const ground=(x,y)=>m.rockTread(x,y,m.elevation(x,y))
function start(x,y,yaw,third){
 Object.assign(s,{time:0,accumulator:DT,walk:true,third,feet:undefined,jump:0,jv:0,skid:0,falling:false,wings:false,v:0,east:0,north:0,stride:0,going:null,hips:0,walkOrbit:0,orbitReturn:0,ducking:false,crouch:0})
 parkour.stop(s);g.at(x,y);Object.assign(s,{yaw,tilt:.2,feet:undefined})
}
// Both soles, the hips and how far each leg reaches, all in the world.
function body(){
 s.accumulator=DT
 const p=g.walkingView(s),v=g.pose(p),[x,y]=g.alpine.local(p),eye=g.alpine.height(p)+p.h,C=Math.cos(s.yaw),S=Math.sin(s.yaw),hips=eye+v[26]-.82
 const boots=[27,30].map(j=>({x:x+v[j]*C+v[j+1]*S,y:y-v[j]*S+v[j+1]*C,z:eye+v[j+2]-.108,leg:Math.hypot(v[j]-(j>27?.125:-.125),v[j+1]+.08,hips-eye-v[j+2])}))
 return {p,v,eye,hips,boots}
}
// Every drawn corner of the walker's legs, and how deep the worst is in stone.
function inside({p,v}){
 const [x,y]=g.alpine.local(p),base=g.alpine.height(p),b=p.basis
 c.set([x+v[1],y+v[2],p.h+v[3],s.time,0,0,p.fov,...b.flat(),0]);c[20]=c[128]=1;c[21]=base
 const first=m.prepareFrame(320,200,1,0),end=m.visualPass(9),q=new Float32Array(m.memory.buffer,m.geometry()+16*first,4*(end-first))
 let worst=0
 for(let i=0;i<q.length;i+=4){
  const [e,n,up]=[0,1,2].map(k=>b[0][k]*q[i]+b[1][k]*q[i+1]+b[2][k]*q[i+2]+v[1+k]),u=x+e,w=y+n,z=base+p.h+up
  const land=m.elevation(u,w),top=m.rockTread(u,w,land)
  if(top<land+.04||z>top-.02)continue
  // Three centimetres into the side counts, a graze does not.
  if([0,1,2,3,4,5,6,7].every(k=>z<ground(u+.03*Math.cos(k*.785),w+.03*Math.sin(k*.785))-.02))worst=Math.max(worst,top-z)
 }
 m.finishFrame()
 return worst
}
// The boulder from the picture, half a metre high with a steep side.
const [X,Y]=[132.03,5.48];g.at(X,Y)
const rock=g.alpine.stones(X,Y).find(o=>o.rock&&Math.hypot(o.x-X,o.y-Y)<.2);assert(rock&&rock.h>.4)
let frames=0,cut=0
for(const [name,input,run,most] of [['walk',{forward:1},420,2.6],['sprint',{forward:1,boost:true},200,99],['back',{forward:-1},420,2.6]])for(const a of [0,3,5]){
 const yaw=a*Math.PI/4+.1,way=input.forward,far=name==='sprint'?6:2.8
 start(X-way*far*Math.sin(yaw),Y-way*far*Math.cos(yaw),yaw,a!==3)
 let last,slowest=99,lead=0,top=0
 for(let i=0;i<run;i++){
  g.walkStep(s,input);assert(!s.scramble,'a step, no climb')
  const now=body(),[x,y]=g.local(),near=Math.hypot(x-X,y-Y)<rock.r+.6
  if(near)slowest=Math.min(slowest,s.v)
  top=Math.max(top,ground(x,y)-m.elevation(x,y))
  for(const [k,b] of now.boots.entries()){
   assert(b.z>ground(b.x,b.y)-(name==='sprint'?.035:.02),name+' '+a+': a sole is '+(ground(b.x,b.y)-b.z)+' m inside the rock')
   assert(b.leg<1.1,name+': a leg of '+b.leg)
   // Up before the body gets there.
   if(top<.01&&b.z>m.elevation(b.x,b.y)+.3)lead++
   if(last&&s.v>.5)assert(Math.hypot(b.x-last.boots[k].x,b.y-last.boots[k].y,b.z-last.boots[k].z)<(name==='sprint'?.42:.22),name+' '+a+': a boot jumped')
  }
  if(last){assert(Math.abs(now.hips-last.hips)<(name==='sprint'?.115:.045),'hips jumped '+(now.hips-last.hips));assert(Math.abs(now.eye-last.eye)<(name==='sprint'?.062:.03),'the lens jumped')}
  last=now
  if(near&&i%6===0){frames++;if(inside(now)>.03){cut++;if(process.env.CUT)console.log('cut',name,a,i,inside(now))}}
 }
 assert(top>.3,'went over the rock '+top);assert(lead>5,name+': no anticipation')
 assert(slowest<most&&(name!=='sprint'||slowest>10.5),name+' at the wrong pace for it: '+slowest);assert(s.v>2.5,'and picks up speed again '+s.v)
 console.log(name,a,'slowest',slowest.toFixed(1),'m/s, boot raised',(lead*DT).toFixed(2),'s ahead')
}
// At a full sprint over it, a few frames may graze the edge.
assert(cut<=frames*.02,cut+' of '+frames+' frames with a leg in the rock')
// Stopping half on the edge: each sole finds a place that carries all of it.
for(let a=0;a<6;a++){
 start(X-2.8*Math.sin(a),Y-2.8*Math.cos(a),a,true)
 for(let i=0;i<500&&ground(...g.local())<m.elevation(...g.local())+.2;i++)g.walkStep(s,{forward:1})
 for(let i=0;i<200;i++)g.walkStep(s,{})
 for(const b of body().boots)assert(Math.abs(b.z-ground(b.x,b.y))<.12&&b.z>ground(b.x,b.y)-.02,'standing on the edge')
 const before=body().boots.map(b=>[b.x,b.y])
 for(let i=0;i<240;i++){g.walkStep(s,{});body().boots.forEach((b,j)=>assert(Math.hypot(b.x-before[j][0],b.y-before[j][1])<.02,'boots stay put while standing'))}
}
// Level ground knows nothing of all this.
g.at(0,-120);start(0,-120,.4,true)
for(let i=0;i<240;i++){g.walkStep(s,{forward:1});assert(!g.walkingView(s).steps,'no plan on level ground')}
assert(Math.abs(s.v-3.2)<.01)
console.log(frames+' frames beside the rock, '+cut+' with a leg in it')
