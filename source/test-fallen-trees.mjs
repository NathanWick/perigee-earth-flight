// Trees that a blast, a slide or a Titan knocks over are wood like any other:
// they lie on the ground, and the axe, the arms and the gravity beam take them.
import assert from 'node:assert/strict'
import {game,cut,frame,draw,stems,restore,wasm,data} from './timber-fixture.mjs'
const journal=()=>JSON.parse(data.get('pg10:solo')||'[]')
const strewn=(x,y,r=60)=>{
 const v=new Float32Array(wasm.memory.buffer,wasm.strewnNear(x,y,r),577),list=[]
 for(let k=0;k<v[0];k++){const [a,b,z,h,lo,hi,dx,dy,slope]=v.slice(1+9*k,10+9*k);list.push({x:a,y:b,z,h,lo,hi,dx,dy,slope})}
 return list
}
const X=-678,Y=172
game.at(X,Y);frame(.05)
assert.equal(strewn(X,Y).length,0,'everything stands')
wasm.pressDown(X-10,Y-10,40)
const lying=strewn(X-10,Y-10)
assert(lying.length>8,'a flattened wood: '+lying.length)
// On the ground from foot to crown: never deep in it, never far above.
for(const t of lying){
 assert(Math.abs(Math.hypot(t.dx,t.dy)-1)<.01&&Math.abs(t.slope)<=1.5)
 const run=.9*t.h/Math.hypot(1,t.slope),gaps=[]
 for(let i=0;i<=8;i++){const d=run*i/8;gaps.push(t.z+t.slope*d-wasm.terrainLevel(t.x+t.dx*d,t.y+t.dy*d))}
 assert(Math.min(...gaps)<.35,'floats: '+gaps.map(v=>v.toFixed(2)))
 assert(gaps[0]>-.9&&gaps[0]<1.2,'foot at '+gaps[0])
}
// In a wood too thick for one list the trunks at hand are always in it.
wasm.pressDown(3030,618,60)
const thick=strewn(3030,618,30)
assert.equal(thick.length,64)
const gap=(t,x,y)=>{const d=Math.max(0,Math.min(t.h,(x-t.x)*t.dx+(y-t.y)*t.dy));return Math.hypot(x-t.x-d*t.dx,y-t.y-d*t.dy)}
const edge=Math.max(...thick.map(t=>gap(t,3030,618)))
assert(strewn(3030,618,14).every(t=>gap(t,3030,618)>edge+.01||thick.some(o=>o.x===t.x&&o.y===t.y)),'nearest first')
// Walk up to the middle of one and look at it.
const clear=lying.filter(t=>t.h>6&&t.h<15).sort((a,b)=>a.h-b.h)
function approach(t,f=.45){
 const d=f*t.h/Math.hypot(1,t.slope)
 for(const side of [1,-1]){
  game.at(t.x+t.dx*d+side*1.9*t.dy,t.y+t.dy*d-side*1.9*t.dx)
  game.s.yaw=Math.atan2(-side*t.dy,side*t.dx);game.s.tilt=.54;frame(.4);draw()
  const o=game.kit.target?.wood
  if(o&&Math.hypot(o.x-t.x,o.y-t.y)<.02)return o
 }
}
const reached=clear.filter(t=>approach(t))
assert(reached.length>=.5*clear.length,`axe finds ${reached.length} of ${clear.length}`)
assert.equal(journal().length,0,'looking writes nothing')

// The first blow makes it a felled tree, with the entries that a tree pulled
// up by the roots has always had.
const [one,two]=reached
assert(approach(one));assert(cut(),'a blow lands');frame(.3);frame(.4)
assert(journal().every(e=>[61,53,62].includes(e[4])),'known entries only: '+journal().map(e=>e[4]))
assert.equal(journal().filter(e=>e[4]===61).length,1)
const row=t=>{draw();for(let k=0;k<256;k++){const p=stems.slice(16*k,16*k+16);if(Math.hypot(p[9]-t.x,p[10]-t.y)<.02&&Math.abs(p[11]-t.h)<.02)return Array.from(p)}}
approach(one)
const log=row(one);assert(log,'drawn as a felled tree')
assert(!strewn(X-10,Y-10).some(t=>Math.hypot(t.x-one.x,t.y-one.y)<.02),'and no longer lies there twice')
assert(Math.hypot(log[0]-one.x,log[1]-one.y)<1.2,'it did not jump')

// Arms lift the next one.
assert(approach(two));assert(game.kit.beamKey('KeyF'),'lift');assert(game.kit.hauling)
for(let i=0;i<20;i++)frame(.05)
assert(game.kit.beamKey('Backspace'));for(let i=0;i<30;i++)frame(.05)
assert.equal(journal().filter(e=>e[4]===61).length,2)

// Both are still there after a reload.
const before=journal().length
restore(new Map(data));approach(one);frame(.05)
assert.equal(journal().length,before)
assert(row(one),'the chopped one is back')
console.log(`Fallen trees: ${lying.length} lie flat, ${reached.length} of ${clear.length} within reach of the axe, chopped, lifted and reloaded`)
