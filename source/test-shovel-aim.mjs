import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,frame,data,restore,wasm} from './timber-fixture.mjs'
const code=readFileSync('public/forge.js','utf8')
const basis=Function('m','t',code.slice(code.indexOf(' function brushFrame('),code.indexOf(' function brushPulse('))+'return brushFrame(t)')
const m={terrainLevel:(x,y)=>.5*x+.25*y,footing:(x,y)=>.1*x-.3*y}
for(const [op,n] of [[32,[-.5,-.25,1]],[33,[-.1,.3,1]],[34,[1,0,0]]]){
 const {normal,tangent,across}=basis(m,{op,x:4,y:-7,z:3,normal:op===34?n:null})
 for(const v of [normal,tangent,across])assert(Math.abs(Math.hypot(...v)-1)<1e-6)
 for(const v of [tangent,across])assert(Math.abs(v.reduce((a,b,i)=>a+b*n[i],0))<1e-6)
 assert(normal.every((c,i)=>Math.abs(c-n[i]/Math.hypot(...n))<1e-6))
}
// Sweep through the old aim discontinuity at one radian, on a slope
// whose rendered triangle differs from the coarse underlying elevation.
const target=Function('m','alpine','s','camera',
 code.slice(code.indexOf(' function shovelRay('),code.indexOf(' // Explicit site preparation'))+
 'const shared=null;shovelCamera=camera;return shovelTarget("Dig",false)')
const terrain={
 toolReach:()=>100,terrainLevel:()=>0,drawHeight:(x,y)=>.35*y,footing:(x,y)=>.35*y,
 ceiling:()=>10000,soilAt:()=>1,modified:()=>0,worldRevision:()=>1,
 shaftAt:()=>0,rockCover:()=>10,soilChange:()=>0
}
function aim(tilt,third=false){
 const s={walk:true,wings:false,jump:0,feet:0,tilt,yaw:0,body:0,time:1,third}
 const direction=[0,Math.cos(tilt),-Math.sin(tilt)]
 return target(terrain,{local:()=>[0,0]},s,{actor:s,time:1,
  offset:[.64,-2*direction[1],-2*direction[2]],direction,pitch:tilt,yaw:0,height:1.72,revision:1})
}
for(const third of [false,true]){
 let prev
 for(let i=80;i<=120;i++){
  const tilt=i/100,t=aim(tilt,third)
  assert(!t.error,t.error)
  const {center:[x,y,z],normal}=basis(terrain,t)
  assert(Number.isInteger(t.x)&&Number.isInteger(t.y))
  assert(Math.abs(x-(third?.64:0))<1e-6)
  assert(Math.abs(y-1.72/(Math.tan(tilt)+.35))<.0002)
  assert(Math.abs(z-y*.35)<.0002)
  assert(Math.abs(normal[1]+.35*normal[2])<1e-6)
  if(prev)assert(Math.abs(y-prev)<.025)
  prev=y
 }
}
terrain.drawHeight=terrain.footing=(x,y)=>3.4*y
const cliff=aim(0)
assert(!cliff.error,cliff.error)
assert(Math.abs(cliff.face[1]-1.72/3.4)<.0002)
assert(basis(terrain,cliff).normal[1]<-.95)
terrain.modified=()=>1
terrain.solidAt=()=>1
assert(aim(0).error,'The shovel cannot pass a solid build')
// Identical pitch, two widths. A close wall catches the ray before the
// floor. With more space the floor gets the stroke at the same angle.
let wall=1.2
terrain.modified=()=>0
terrain.ceiling=(x,y)=>y<wall?3:0
terrain.footing=(x,y)=>y<wall?0:5
const passage=aim(.76)
assert.equal(passage.op,34)
assert(Math.abs(passage.face[1]-wall)<.0002)
assert(passage.normal[1]<-.999)
wall=4
const floor=aim(.76)
assert.equal(floor.op,33)
assert(Math.abs(floor.face[1]-1.72/Math.tan(.76))<.0002)
// Verify what the pulse draws, not just the coordinate frame. Opposite
// rim samples average to the ring centre. The halfway dig on a wall
// must travel into that wall, with no vertical drift.
const pulse=Function('m','alpine','t','ctx','pointInView','dpr',
 code.slice(code.indexOf(' function brushFrame('),code.indexOf(' function sound('))+
 'brushPulse({h:1.72},t,"Dig",.5,"orange")')
const rings=[]
const pen={save(){},restore(){},beginPath(){rings.push([])},stroke(){},
 moveTo(){},lineTo(){}}
pulse(terrain,{local:()=>[0,0],height:()=>0},passage,pen,
 (p,...xyz)=>{rings.at(-1).push(xyz);return xyz},1)
assert.equal(rings.length,3)
for(const [index,dist] of [0,.45,.225].entries()){
 const points=rings[index]
 const midpoint=points[0].map((c,i)=>(c+points[(points.length-1)/2][i])/2)
 assert(Math.abs(midpoint[1]-passage.face[1]-dist)<1e-6)
 assert(Math.abs(midpoint[2]+1.72-passage.face[2])<1e-6)
}
// A small stroke seen from high up is marked by a ring of fixed size. Close
// by, the true outline is enough. A larger stroke never needs the mark.
const outline=Function('m','alpine','ctx','pointInView','dpr','TAU',
 code.slice(code.indexOf(' function rockWidth('),code.indexOf(' function drawScoop('))+'return footprint')
for(const dpr of [1,2]){
 const arcs=[],page=new Proxy({arc:(...a)=>arcs.push(a)},{get:(o,k)=>o[k]||(()=>{}),set:()=>true})
 const look=(h,radius)=>{
  arcs.length=0
  const show=(p,x,y,z)=>{const k=600*dpr/-z;return [450*dpr+x*k,300*dpr-y*k,k]}
  const said=outline({terrainLevel:()=>0},{local:()=>[0,0],height:()=>0},page,show,dpr,Math.PI*2)({h},{x:0,y:0,radius},'orange')
  assert.equal(said,arcs.length>0)
  for(const [x,y,r] of arcs)assert.deepEqual([x,y,r],[450*dpr,300*dpr,22*dpr])
  return said
 }
 assert(!look(60,3),'close by only the true outline')
 for(const h of [300,1000,9000,90000])assert(look(h,3),'3 m from '+h+' m up')
 assert(!look(9000,800),'a large stroke is plain to see')
}
// On real soil the hit, chips and integer journal must agree.
wasm.resetWorld();restore(new Map())
game.at(0,-36)
Object.assign(game.s,{wings:false,jump:0,feet:0,tilt:1.05,yaw:0})
frame()
game.forge.workShovel('Dig',false)
assert.deepEqual(JSON.parse(data.get('pg10:solo')).at(-1).slice(1),[0,-35,-35,32])
assert.equal(game.forge.fragments(game.s),10)
const chips=new Float64Array(wasm.memory.buffer,wasm.chips(),60)
assert(Math.abs(chips[1]-(-36+1.72/Math.tan(1.05)))<.002)
assert(Math.abs(chips[2]-.04)<.002)
for(const [mode,sign] of [['Dig',-1],['Fill',1]]){
 for(const [i,r] of [3,6,10].entries()){
  wasm.resetWorld();restore(new Map())
  game.at(0,-36)
  const f=game.forge
  Object.assign(game.s,{wings:true,jump:8,feet:0,tilt:1.1,yaw:0})
  frame()
  while(f.sizeOf('brush')!==r)f.resize(r-f.sizeOf('brush'),'brush')
  assert.equal(f.sizeOf('brush'),r)
  const [x,y]=f.airPoint().hit
  f.workShovel(mode,false)
  assert.equal(JSON.parse(data.get('pg10:solo')).at(-1)[4],(sign<0?23:20)+i)
  assert(sign*wasm.soilChange(x,y)>1)
  assert(sign*wasm.soilChange(x+r-1,y)>0)
  assert.equal(wasm.soilChange(x+r,y),0)
  const saved=new Map(data)
  wasm.resetWorld();restore(saved)
  assert(sign*wasm.soilChange(x,y)>1)
 }
}
console.log('Shovel follows slope, cave floor and wall. Flight sizes match the six journal operations and replay.')

// The laser's fine brush inherited a 4.75 m limit. A normal shallow
// downward gaze puts the crosshair beyond that even on a flat lawn.
for(const mode of ['Dig','Fill','Level']){
 wasm.resetWorld();restore(new Map())
 game.at(0,-38)
 Object.assign(game.s,{wings:false,jump:0,feet:0,tilt:.25,yaw:0})
 frame()
 const p=game.forge.beamTrace('Dig')
 assert(p?.d>6&&p.d<8,JSON.stringify([mode,p]))
 if(mode==='Level')assert(wasm.edit(p.x,p.y,-35,32))
 game.forge.workShovel(mode,true)
 const last=JSON.parse(data.get('pg10:solo')||'[]').at(-1)
 assert.deepEqual(last?.slice(1,3),[p.x,p.y],mode+' missed the reticle')
 assert.equal(last[4],{Dig:32,Fill:38,Level:29}[mode])
}
for(const third of [false,true]){
 const flat={...terrain,modified:()=>0,ceiling:()=>10000,drawHeight:()=>0,footing:()=>0}
 const tilt=.24,s={walk:true,body:0,feet:0,tilt,yaw:0,third,time:1}
 const direction=[0,Math.cos(tilt),-Math.sin(tilt)]
 const camera={actor:s,time:1,direction,height:1.72,revision:1,pitch:tilt,yaw:0,
  offset:third?[.64,-4*direction[1],-4*direction[2]]:null}
 const hit=()=>target(flat,{local:()=>[0,0]},s,camera)
 assert(Math.abs(hit().face[1]-1.72/Math.tan(tilt))<.001)
 flat.modified=(x,y)=>y===4
 assert.match(hit().error,/protected/i)
}
console.log('Fine laser dig, fill and level reach the same ground as the beam and stop at builds')
