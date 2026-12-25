// A forest fire seen from far off must look like one steady fire. Its smoke,
// glow and flames may grow, drift and fade, but never jump to another place,
// whether the player stands still or walks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
import '../public/matter.js'
const source=readFileSync(process.env.WILDFIRE||'public/wildfire.js','utf8')
const paint={createRadialGradient:()=>({addColorStop(){}}),fillRect(){}}
const document={createElement:()=>({getContext:()=>paint})}
const W=1920,H=1080,fov=1.235
const project=(p,a,b,c)=>b<1?null:[W/2+a*H/(fov*b),H/2-c*H/(fov*b),H/(fov*b)]
// What the smoke and glow add up to in each patch of the picture, and what the
// flames add up to on each patch of ground.
function picture(puffs,flames){
 const out=new Map(),put=(k,v)=>out.set(k,(out.get(k)||0)+v)
 for(const [,x,y,rx,ry,alpha,,glow] of puffs||[]){
  const x0=Math.max(0,Math.floor((x-rx)*96)),x1=Math.min(95,(x+rx)*96),y0=Math.max(0,Math.floor((y-ry)*54)),y1=Math.min(53,(y+ry)*54)
  for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
   const v=1-Math.hypot((i+.5)/96-x,0)/rx,w=1-Math.abs((j+.5)/54-y)/ry
   if(v>0&&w>0)put((glow?'g':'s')+(j*96+i),alpha*v*w)
  }
 }
 for(let k=0;k<flames[0];k++){const q=flames.subarray(3+6*k);put('f'+q[0].toFixed(1)+'/'+q[1].toFixed(1)+'/'+(q[3]<0),q[4])}
 return out
}
// The largest and the usual change from one frame to the next, as a share of
// everything in the picture.
function watch({away,walk=0,blast=0,rain=0}){
 m.resetWorld()
 const g={atmosphere:{wind:()=>[9,2],rain:()=>rain,emit(){},cancel(){}}}
 const fire=Function('globalThis','alpine','forge','fieldcraft','room','notify','document','pointInView','W','H',source+';return globalThis.wildfire')(
  g,{hydro:()=>m,local:q=>[q.x,q.y],notice:m.noticeWait,height:()=>0},{godEdit:(x,y,r,k)=>m.edit(x,y,r,k)?'e':null},{timberNear:()=>false},'',()=>{},document,project,W,H)
 const p={x:3600,y:-140-away,h:180,anchor:200,basis:[1],walk:true,fov,sun:[0,0,.5]}
 if(blast)fire.blast(3600,-140,blast,3,{});else fire.ignite(3600,-140,{power:4,called:true})
 assert(fire.burning)
 const dt=1/30,sums={s:[0,0,0],g:[0,0,0],f:[0,0,0]}
 let last=null,shown=0
 for(let t=0;t<44&&fire.burning;t+=dt){
  p.x+=walk*dt
  fire.step(p,dt)
  if(t<14)continue
  const puffs=fire.layer(p),flames=new Float32Array(m.memory.buffer,m.flameBuffer(),3+6*260)
  const now=picture(puffs,flames);shown=Math.max(shown,puffs?.length||0)
  if(last)for(const kind of 'sgf'){
   let change=0,all=0
   for(const k of new Set([...last.keys(),...now.keys()]))if(k[0]===kind){change+=Math.abs((now.get(k)||0)-(last.get(k)||0));all+=now.get(k)||0}
   if(all>1){const v=change/all,q=sums[kind];q[0]=Math.max(q[0],v);q[1]+=v;q[2]++}
  }
  last=now
 }
 const round=v=>Math.round(v*1000)/10
 return Object.fromEntries([...Object.entries(sums).map(([k,[most,sum,n]])=>[k,[round(most),round(sum/n)]]),['puffs',shown]])
}
const cases={still:{away:900,blast:260},walking:{away:900,blast:260,walk:6},far:{away:2500,blast:400,walk:6},small:{away:620,walk:6}}
for(const [name,options] of Object.entries(cases)){
 const seen=watch(options)
 console.log(name,'most and usual change in one frame, %',seen)
 if(process.env.WILDFIRE)continue
 for(const k of 'sgf')assert(seen[k][0]<5&&seen[k][1]<2,name+' '+k+' jumps')
}
console.log('Far fires stay where they burn')
