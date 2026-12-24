// Prints land under the boots, only where the ground gives, and never cost
// more than their one small texture.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const box={};Function('globalThis',read('public/footprints.js','utf8'))(box)
const f=box.footprints,texels=()=>f.data.filter((v,i)=>i%4===3&&v).length
assert.equal(1024/(f.n*f.cell)%1,0,'the grid repeats with the ground phase')
// A level field with a snowy west, a sandy east, a grass strip and a pond.
let kind=(x,y)=>Math.abs(x)<1?5:x<0?8:7,rise=0,wet=()=>0
const field={elevation:()=>rise,waterDepth:(x,y)=>wet(x,y),surfaceMaterial:(x,y)=>kind(x,y)}
const suit=()=>({walk:true,yaw:Math.PI/2,stride:0,v:3.2,jump:0,third:true,walkOrbit:0,body:0})
const go=(q,x,y,seconds,dt=1/60,world='a',rain=0)=>{
 for(let t=0;t<seconds;t+=dt){const d=q.v*dt;x+=Math.sin(q.yaw)*d;y+=Math.cos(q.yaw)*d;q.stride+=Math.min(14,q.v*2.23)*dt;f.step(field,q,x,y,rise,dt,world,rain)}
 return [x,y]
}
{
 const q=suit();go(q,-20,0,4)
 const marks=f.marks
 assert(marks.length>=8&&marks.length<=10,'one print for each step heard')
 marks.forEach((p,i)=>{
  if(i)assert(p.side===-marks[i-1].side&&p.x>marks[i-1].x,'feet alternate along the way')
  // Facing east, the right boot is to the south.
  // No step is a copy of another, and none strays far from the boot.
  assert(Math.abs(p.y+p.side*.125)<.03);assert(p.deep>.85&&p.deep<=1);assert(Math.sin(p.yaw-q.yaw)*p.side>0,'toes point out')
 })
 assert.equal(texels(),marks.length)
 assert.equal(new Set(marks.map(p=>p.yaw)).size,marks.length)
 // The same walk at 8 frames a second leaves the same trail.
 const fine=marks.map(p=>p.x);f.reset();assert.equal(texels(),0)
 go(suit(),-20,0,4,1/8)
 assert(Math.abs(f.count-fine.length)<=1);f.marks.forEach((p,i)=>fine[i]&&assert(Math.abs(p.x-fine[i])<.12))
}
// However slow the walk, no step is missed.
for(const v of [.05,.2,.29,.5,1]){
 f.reset();const q={...suit(),v};go(q,-20,0,8/v)
 const heard=Math.floor(q.stride/Math.PI);assert(Math.abs(f.count-heard)<=1,v+' m/s: '+f.count+' of '+heard)
 f.marks.forEach((p,i)=>i&&assert.equal(p.side,-f.marks[i-1].side))
}
// Coming to rest sets both boots down, once, and removes no print.
let pairs=0
for(let x=-20;x>-21;x-=.05){
 f.reset();const q=suit(),[a,b]=go(q,x,0,.5),kept=[...f.marks];q.v=0;go(q,a,b,1)
 assert(kept.every(p=>f.marks.includes(p)));assert.equal(texels(),f.count);pairs+=f.count-kept.length===2
 assert(f.marks.some(p=>p.side>0&&Math.abs(p.x-a)<.75)&&f.marks.some(p=>p.side<0&&Math.abs(p.x-a)<.75),'both boots stand')
}
assert(pairs>5)
// Grass keeps no prints, and sand takes a shallower one than snow.
f.reset();go(suit(),-3,0,2);assert(f.marks.length&&f.marks.every(p=>Math.abs(p.x)>=1));assert(f.marks.at(-1).deep<f.marks[0].deep)
// Nothing in the air, in water, while driving or on a floor above the ground.
for(const change of [{jump:1},{swim:true},{rover:{}},{wings:true},{riding:{}}]){f.reset();go({...suit(),...change},-20,0,2);assert.equal(f.count,0)}
f.reset();wet=()=>.3;go(suit(),-20,0,2);assert.equal(f.count,0);wet=()=>0
f.step(field,suit(),0,0,0,.02,'a')
{const q=suit();let x=-20;for(let i=0;i<120;i++){x+=.05;q.stride+=.12;f.step(field,q,x,0,.5,1/60,'a')}assert.equal(f.count,0,'a deck stays clean')}
// A landing plants both boots.
f.reset();{const q=suit();q.v=0;q.jump=1;f.step(field,q,-20,0,0,.02,'a');q.jump=0;f.step(field,q,-20,0,0,.02,'a');assert.equal(f.count,2)}
// Prints wait while the player is away, and return without a second copy.
f.reset();{
 const q=suit();go(q,-20,0,3);const kept=f.count,shown=[...f.data]
 f.step(field,{...q,v:0},400,0,0,.02,'a');assert.equal(texels(),0);assert.equal(f.count,kept)
 f.step(field,{...q,v:0},-12,0,0,.02,'a');assert.equal(texels(),kept)
 for(let i=3;i<shown.length;i+=4)assert.equal(!!shown[i],!!f.data[i])
 // Another world starts clean.
 f.step(field,{...q,v:0},-12,0,0,.02,'b');assert.equal(f.count,0)
}
// Digging, floods and a thaw take them away. So does time, sooner in snowfall.
for(const change of [()=>rise=-.5,()=>wet=()=>.2,()=>kind=()=>5]){
 const was=kind;f.reset();const [x]=go(suit(),-20,0,3,1/60,'b');f.step(field,{...suit(),v:0},x,0,0,.02,'b');assert(f.count);change()
 for(let i=0;i<40;i++)f.step(field,{...suit(),v:0},x,0,rise,.02,'b')
 assert.equal(f.count,0);rise=0;wet=()=>0;kind=was
}
const lasting=rain=>{f.reset();const [x]=go(suit(),-20,0,1,1/60,'b');let t=0;while(f.count&&t<2000){f.step(field,{...suit(),v:0},x,0,0,.5,'b',rain);t+=.5}return t}
{const dry=lasting(0),storm=lasting(1);assert(dry>f.life*.9&&dry<f.life*1.1);assert(storm<dry/3)}
// A long march stays bounded and a crowded patch reuses its cells.
f.reset();go({...suit(),v:6},-9000,0,1500,1/30,'b');assert(f.count<=2400);assert(texels()<200)
// Friends leave a trail too, from the place and heading a room sends.
f.reset();{const q={...suit(),v:0};for(let i=0;i<200;i++)f.step(field,q,-20,0,0,.02,'b',0,[{id:'x',x:-30+i*.06,y:4,yaw:Math.PI/2,v:3,lift:0,foot:true}])
 assert(f.count>6&&f.count<11);assert(f.marks.every(p=>Math.abs(p.y-4)<.16))}
// The real engine: snow at Pinecrest Green, sand in the dunes, rock-dust far out.
m.resetWorld();m.seedVillage()
for(const [x,y,want] of [[611,278,8],[3501,-3220,7]]){
 assert.equal(m.surfaceMaterial(x,y,m.elevation(x,y)-.055),want)
 f.reset();const q={...suit(),v:0,jump:1},z=m.elevation(x,y);f.step(m,q,x,y,z,.02,'c');q.jump=0;f.step(m,q,x,y,z,.02,'c')
 assert(f.count,'prints at '+[x,y])
}
const shell=read('source/shell.html','utf8'),alpine=read('public/alpine.js','utf8')
assert(shell.indexOf('./footprints.js')>0&&shell.indexOf('./footprints.js')<shell.indexOf('./alpine.js'),'loaded before the ground shader')
assert(/boots\?\.\(p,h,/.test(alpine)&&/bootPrints\(col/.test(alpine))
// Other worlds have no city plan. Drawing them must not need one.
{
 const metro={};Function('globalThis','shadowMaps',read('public/motorcar.js','utf8')+'\nconst motorcar=globalThis.motorcar\n'+read('public/metro.js','utf8'))(metro,{shader:''})
 const gl=new Proxy({},{get:(o,k)=>k==='getProgramParameter'?()=>true:/^[A-Z0-9_]+$/.test(String(k))?1:()=>({})})
 let view=null
 try{view=metro.metro.attach(gl,()=>{},true)}catch(e){assert.fail('city view: '+e.message)}
 view.map()
}
console.log('Footprints: steps, ground, landing, fading, return, friends and other worlds passed')
