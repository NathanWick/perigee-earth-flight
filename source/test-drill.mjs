// The laser held on Drill: it sinks smoothly, never stops at what grows, saves
// little, lays the same ground after a reload and comes back with one undo.
import assert from 'node:assert/strict'
import {game,wasm as m,data,restore} from './timber-fixture.mjs'
let g=game
const at=(x,y,o)=>{g.at(x,y);Object.assign(g.s,{feet:m.elevation(x,y),swim:false,wings:false,jump:0,...o})}
const patch=(x,y,r=9)=>{const v=[];for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)v.push(m.regionBed(x+i,y+j));return v}
const stroke=op=>op[0].slice(0,28)
// One press for some seconds at some frame rate.
function hold(seconds,fps,sway=()=>{}){
 let n=0
 for(let k=0;k<seconds*fps;k++){
  g.s.time+=1/fps;sway(k/fps)
  const t=g.forge.beamTrace('Drill')
  if(t&&g.forge.drillStroke(t,1/fps))n++
 }
 return n
}
// Open ground, looking down.
at(0,-38,{tilt:1.2,yaw:0})
const first=g.forge.beamTrace('Drill'),{x,y}=first,old=patch(x,y),count=()=>g.forge.history().length
assert(first.wide)
const steps=[]
let last=m.regionBed(x,y)
for(let k=0;k<60;k++){g.s.time+=1/60;g.forge.drillStroke({...first},1/60);const z=m.regionBed(x,y);steps.push(last-z);last=z}
assert(Math.max(...steps)<.1&&Math.min(...steps)>.04,'it sinks a few centimetres a frame: '+Math.max(...steps))
g.forge.drillEnd()
assert(count()<=6,'a second in one place is a handful of edits, not '+count())
const pit=patch(x,y);assert(pit.every((z,i)=>z<=old[i]+.001),'it only takes away')
const saved=[...data]
g.forge.undo('beam')
assert.equal(count(),0,'one undo for one press');patch(x,y).forEach((z,i)=>assert(Math.abs(z-old[i])<.001))
restore(saved);g=(await import('./timber-fixture.mjs')).game
patch(x,y).forEach((z,i)=>assert(Math.abs(z-pit[i])<.001,'the same ground after a reload'))
g.forge.undo('beam');assert.equal(count(),0,'and one undo also then')
// The same depth on a slow computer.
const depth=fps=>{at(0,-38,{tilt:1.2});const z=m.regionBed(x,y);for(let k=0;k<fps;k++){g.s.time+=1/fps;g.forge.drillStroke({...first},1/fps)}g.forge.drillEnd();const d=z-m.regionBed(x,y);g.forge.undo('beam');return d}
assert(Math.abs(depth(10)-depth(120))<.05)
// A sweep leaves a channel and one undo step.
at(0,-38,{tilt:.9,yaw:0})
const land=patch(0,-34,14)
hold(3,60,t=>{g.s.yaw=.8*Math.sin(t*2)});g.forge.drillEnd()
assert(count()>4);assert.equal(new Set(g.forge.history().map(({op})=>stroke(op))).size,1)
const swept=patch(0,-34,14),snapshot=[...data],edits=count();assert(swept.some((z,i)=>z<land[i]-.5))
restore(snapshot);g=(await import('./timber-fixture.mjs')).game
patch(0,-34,14).forEach((z,i)=>assert(Math.abs(z-swept[i])<.002))
g.forge.undo('beam');assert.equal(count(),0);patch(0,-34,14).forEach((z,i)=>assert(Math.abs(z-land[i])<.002))
// Rock underground, a metre at a time and without a stop.
for(let i=5;i<=12;i++)for(let j=-207;j<=-200;j++)g.forge.campEdit(i,j,-12000,34)
for(const [turns,yaw] of [[0,Math.PI/2],[-2,0],[4,.64],[0,-2.2]]){
 g.at(8.5,-203.5);Object.assign(g.s,{feet:-120,jump:0,swim:false,yaw,tilt:0})
 for(let k=0;k<Math.abs(turns);k++)g.forge.resize(Math.sign(turns),'drill')
 let d=g.forge.beamTrace('Drill').d,far=d
 for(let k=0;k<20;k++){
  g.s.time+=.13
  const t=g.forge.beamTrace('Drill');assert(!t.error&&g.forge.drillStroke(t,.13),'it goes on')
  const why=[],n=g.forge.beamTrace('Drill',e=>why.push(e));assert(n,g.forge.sizeOf('drill')+' m, stroke '+k+': '+why);const next=n.d;assert(next-d>.4&&next-d<2.4,[g.forge.sizeOf('drill'),next-d].join());d=next
 }
 assert(d-far>15);g.forge.drillEnd();g.forge.undo('beam');assert(Math.abs(g.forge.beamTrace('Drill').d-far)<.01)
}
// Sizes stop at 5 m and leave the shared one alone.
for(let k=0;k<40;k++)g.forge.resize(1,'fill')
assert.equal(g.forge.sizeOf('drill'),5);assert(g.forge.sizeOf('fill')>5)
// Below the 60 m that open ground can sink, a shaft goes on.
m.resetWorld();restore(new Map());g=(await import('./timber-fixture.mjs')).game
at(0,-38,{tilt:1.5})
const deep=g.forge.beamTrace('Drill');let bores=0
for(let k=0;k<200;k++){g.s.time+=.1;g.forge.drillStroke({...deep,z:m.regionBed(deep.x,deep.y)},.1)}
g.forge.drillEnd();bores=g.forge.history().filter(({op})=>op[4]===33).length
assert(m.regionBed(deep.x,deep.y)-old[Math.floor(old.length/2)]<-59);assert(bores>0)
console.log('Drill sinks smoothly at any frame rate, bores on, reloads the same and undoes in one step ('+edits+' edits for a 3 s sweep)')
