// Walk into the walls of caves, tunnels, block rooms and houses from every side.
// The camera must never come so close that the picture cuts through one.
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {game as g,wasm as m,c} from './timber-fixture.mjs'
const {s,at,step,local}=g
// The near plane is 5 cm ahead and its corners about 8 cm off, see surface shader.
const near=.077,room=.13
const shift=()=>[...new Float32Array(m.memory.buffer,m.lensShift(),3)],len=v=>Math.hypot(...v)
function bake(){g.frame();c[21]=s.feet;c[241]=c[242]=0;m.render(64,40,1,0)}
function dig(x,y,z){
 for(let k=0;k<8;k++)assert(m.edit(x,y+2*k,Math.round(z*100),34))
 for(let k=1;k<5;k++)assert(m.edit(x+2*k,y+6,Math.round(z*100),34))
}
dig(300,-220,m.elevation(300,-220)-20)
m.seedVillage()
{
 const h=Math.round(m.elevation(500.5,500.5))
 for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++)for(let k=0;k<4;k++)if(Math.max(Math.abs(i),Math.abs(j))===3)assert(m.edit(500+i,500+j,h+k,1))
}
const pocket=(x,y,top)=>{for(let z=top-12;z>top-90;z--){const f=m.footing(x,y,z);if(f<z&&m.ceiling(x,y,f)<9999&&m.rockStep(x,y,f,.53)<1e6)return f}}
const places={dug:[300,-216,m.elevation(300,-216)-20],gallery:[-131072,40],far:[33077,-48700],blocks:[500.5,500.5,m.elevation(500.5,500.5)],house:[42,-10,m.elevation(42,-10)]}
for(let x=1000;x<4000&&!places.pocket;x+=9){const z=pocket(x,1143.5,m.elevation(x,1143.5));if(z!=null)places.pocket=[x,1143.5,z]}
const report={},spots=[]
for(const [name,[a,y,z]] of Object.entries(places)){
 const open=name==='blocks'||name==='house',x=z==null?m.tubePath(a,y,0):a,floor=z??m.tubeBed(x,y),r=report[name]={frames:0,close:0,left:0,most:0,step:0}
 for(let d=0;d<12;d++){
  at(x,y);Object.assign(s,{walk:true,third:false,feet:floor,yaw:d*Math.PI/6,tilt:0,wings:false,swim:false,falling:false,jump:0,jv:0,east:0,north:0,v:0})
  bake();let last
  for(let i=0;i<150;i++){
   for(let k=0;k<2;k++)step({forward:1,side:.5*Math.sin(d+i/30),boost:name!=='dug'&&i<90})
   if(i%15===0&&!open)bake()
   const [u,v]=local(s),h=(s.feet??m.elevation(u,v))+s.jump+1.72
   if(!m.lensRoom(u,v,h,near)&&!open)continue
   r.frames++
   const poke=len(shift())>.001
   m.lensRoom(u,v,h,room);const move=shift()
   r.most=Math.max(r.most,len(move));r.close+=poke
   if(poke&&process.env.SPOTS)spots.push({name,x:u,y:v,feet:s.feet,yaw:s.yaw,l:len(move),v:move})
   m.lensRoom(u+move[0],v+move[1],h+move[2],near);if(len(shift())>.004)r.left++
   if(last&&Math.hypot(u-last[0],v-last[1],h-last[2])<.05){const jump=len(move.map((n,k)=>n-last[3][k]));r.step=Math.max(r.step,jump)}
   last=[u,v,h,move]
  }
 }
}
for(const [name,r] of Object.entries(report)){
 console.log(name.padEnd(8),r.frames,'pictures,',r.close,'too close before the lens steps back,',r.left,'after, most',r.most.toFixed(2)+' m')
 assert(r.close>9,'Never reached a wall in '+name)
 assert.equal(r.left,0,'The picture cuts through a wall in '+name)
 assert(r.most<.35,'The lens leaves the player in '+name)
 // A step along the wall moves the picture about as much, never in a leap.
 assert(r.step<.09,'The picture leaps in '+name+' '+r.step)
}
// Nothing near: the picture is exactly the player's own.
m.lensRoom(700.5,-300.5,m.elevation(700.5,-300.5)+1.72,room);assert.equal(len(shift()),0)
if(process.env.SPOTS)writeFileSync(process.env.SPOTS,JSON.stringify(spots))
