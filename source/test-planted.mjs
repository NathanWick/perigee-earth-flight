// A boot that carries weight stays where it was put down, at every pace, and
// its sole lies on the ground beneath it.
import assert from 'node:assert/strict'
import {game as g,wasm as m} from './timber-fixture.mjs'
const {s,at,step}=g,view=()=>(g.pose(),new Float32Array(m.memory.buffer,m.playerPose(),80))
const flat=[0,-120]
// Where each boot is in the world, and how high above the ground.
function boots(){
 const v=view(),[x,y]=g.local(),c=Math.cos(s.yaw),n=Math.sin(s.yaw)
 const eye=m.elevation(x,y)+g.view(s).h
 return [27,30].map(j=>{const u=x+v[j]*c+v[j+1]*n,w=y-v[j]*n+v[j+1]*c;return {x:u,y:w,z:eye+v[j+2]-m.elevation(u,w)}})
}
for(const third of [false,true])for(const [name,input,most] of [['creep',{forward:.35},.1],['walk',{forward:1},.1],['backwards',{forward:-1},.1],['sideways',{side:1},.1],['run',{forward:1,boost:true},.4]]){
 at(...flat);Object.assign(s,{third,walk:true,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0,yaw:.4})
 for(let i=0;i<240;i++)step(input)
 const track=[]
 for(let i=0;i<240;i++){step(input);track.push([boots(),g.local()])}
 // A sidestep lifts the boots less than half as high.
 const low=Math.min(...track.flatMap(([b])=>b.map(q=>q.z)))+(input.side?.0045:.012)
 let slid=0,gone=0
 for(let i=1;i<track.length;i++)for(const k of [0,1]){
  const [b,p]=track[i],[a,o]=track[i-1]
  if(a[k].z>low||b[k].z>low)continue
  slid+=Math.hypot(b[k].x-a[k].x,b[k].y-a[k].y);gone+=Math.hypot(p[0]-o[0],p[1]-o[1])
 }
 assert(gone>1,name+' never put a boot down')
 console.log(third?'third':'first',name,s.v.toFixed(1)+' m/s','slide',(slid/gone).toFixed(3))
 assert(slid/gone<most,name+': a planted boot slid '+(slid/gone).toFixed(2)+' of the way')
}
// A step is heard as its boot meets the ground, not when the body is over it.
for(const third of [false,true])for(const [name,input] of [['creep',{forward:.35}],['walk',{forward:1}],['run',{forward:1,boost:true}]]){
 at(...flat);Object.assign(s,{third,walk:true,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,stride:0,yaw:.4})
 for(let i=0;i<240;i++)step(input)
 const lands=[],heard=[],rows=[]
 let last=g.bootsDown(s)
 // The runner stops short of the rocks, where nobody keeps an even beat.
 for(let i=0;i<(input.boost?440:720);i++){step(input);rows.push(boots());const n=g.bootsDown(s);if(n!==last)heard.push(i);last=n}
 const low=Math.min(...rows.flat().map(q=>q.z))+.012
 for(let i=1;i<rows.length;i++)for(const k of [0,1])if(rows[i][k].z<=low&&rows[i-1][k].z>low)lands.push(i)
 assert(heard.length>4&&Math.abs(heard.length-lands.length)<2,name+' heard '+heard.length+' of '+lands.length)
 const beat=(heard.at(-1)-heard[0])/(heard.length-1)
 const off=Math.max(...lands.slice(1,-1).map(i=>Math.min(...heard.map(j=>Math.abs(i-j)))))
 console.log(third?'third':'first',name,'heard',off,'ticks off, a step takes',beat.toFixed(0))
 assert(off<.1*beat,name+': a step is heard '+off+' ticks off')
}
// On a hillside each sole takes the slope of its own ground.
let tried=0
for(let u=100;u<1600&&tried<4;u+=7){
 const z=(a,b)=>m.elevation(u+a,20+b),e=(z(.4,0)-z(-.4,0))/.8,n=(z(0,.4)-z(0,-.4))/.8,q=Math.hypot(e,n)
 if(q<.25||q>.55||Math.abs(z(.4,0)+z(-.4,0)-2*z(0,0))>.03||Math.abs(z(0,.4)+z(0,-.4)-2*z(0,0))>.03)continue
 for(const turn of [0,1,2.4]){
  at(u,20);Object.assign(s,{third:true,feet:undefined,jump:0,jv:0,v:0,east:0,north:0,yaw:turn,walkOrbit:0})
  const v=view(),fx=Math.sin(turn),fy=Math.cos(turn)
  if(!v[64]&&!v[65])continue
  tried++
  assert(Math.abs(v[64]-(e*fx+n*fy))<.16&&Math.abs(v[65]-(e*fy-n*fx))<.16,'sole '+[v[64],v[65]]+' on '+[e*fx+n*fy,e*fy-n*fx])
 }
}
assert(tried>3,'no slope found')
at(...flat);assert(Math.abs(view()[64])<.12)
console.log('Planted boots: no sliding at any pace, soles on the slope')
