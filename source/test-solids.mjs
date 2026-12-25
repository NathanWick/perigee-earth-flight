// One list of simple shapes, one question for everybody. The engine asks it
// for whoever walks, bodies.js for vehicles, wheels and logs. Both must agree.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const {physicalBodies,things,world}=Function('m',`const world={vehicle:[],titan:[],item:[]},s={},alpine={local:()=>[0,0],hydro:()=>m},
 buggy={bodies:(x,y,r)=>world.vehicle.filter(o=>Math.hypot(o.x-x,o.y-y)<r),label:()=>''},giants={solids:(x,y,r)=>world.titan.filter(o=>Math.hypot(o.x-x,o.y-y)<r+o.r)}
 globalThis.fieldItems={solids:world.item}
 ${read('public/bodies.js','utf8')+read('public/kinds.js','utf8')+read('public/things.js','utf8').replace('globalThis.things=','const things=')};return {physicalBodies,things,world}`)(m)
// Open ground without a tree or rock.
let X,Y
for(let i=0;i<4000&&X==null;i++){const x=-1500+(i%60)*50,y=-3700+Math.floor(i/60)*50;if(!m.solidHit(x,y,m.terrainLevel(x,y),14,3)&&!m.treeNear(x,y,14))[X,Y]=[x,y]}
assert(X!=null);const Z=m.terrainLevel(X,Y)
const slide=(x,y,z,dx,dy,stride=.62)=>{m.solidSlide(X+x,Y+y,z,1.8,stride,dx,dy);return [c[120],c[121]]}
const near=(a,b,e=.02)=>assert(Math.abs(a-b)<e,a+' not '+b)

world.vehicle.push({x:X,y:Y,z:Z,h:2,r:3,hull:physicalBodies.hull({x:X,y:Y,yaw:.6,length:2.4,width:1.1,z:Z,low:.2,high:2})})
world.item.push({x:X+6,y:Y,z:Z,h:.4,r:.5},{x:X-6,y:Y,z:Z,h:1,r:.5})
const bone=[X,Y+9,Z-1,X+5,Y+9,Z+9,2,1];world.titan.push({x:X+2.5,y:Y+9,z:Z-3,h:14,r:4.6,bone})
things.place(m,X,Y)
// Both sides measure the same distance to every outline.
let asked=0
for(let i=0;i<9000;i++){
 const x=X-9+18*((i*.6180339)%1),y=Y-5+19*((i*.7548777)%1),z=Z+9*((i*.5698403)%1),w=.3
 const list=things.around(x,y,12),hit=m.solidHit(x,y,z,w,2),engine=!!hit
 if(hit===2)continue // A stone up the slope. The page's list has no stones.
 // A walker is 1.55 m tall. Ask for each height with a flat little disc.
 const page=[0,.25,.5,.75,1,1.25,1.55].some(h=>list.some(o=>physicalBodies.point(o,x,y,z+h,.001)?.gap<w-.001))
 const close=list.some(o=>[.06,-.06].some(e=>[0,.4,.8,1.2,1.55].some(h=>{const g=physicalBodies.point(o,x,y,z+h+e,.001);return g&&Math.abs(g.gap-w)<.12||!!g!==!!physicalBodies.point(o,x,y,z+h-e,.001)})))
 if(!close){assert.equal(engine,page,[x-X,y-Y,z-Z]+'');asked+=page}
}
assert(asked>140,'inside something '+asked)
// Walk up to a box, step over what is low, slide off a corner, leave from inside.
near(slide(0,-8,Z,0,6)[1]<6,true);assert(slide(3.5,0,Z,3,0)[0]>2.99,'a low thing is a step')
near(slide(-9,0,Z,4,0)[0],2.19);assert.deepEqual(slide(-6,0,Z,.1,0).map(v=>+v.toFixed(3)),[.1,0])
assert.equal(m.solidStep(X-9,Y,X-6.6,Y,Z,.3),1);assert.equal(m.solidStep(X-6.1,Y,X-6.4,Y,Z,.3),0,'a step out is free')
assert(slide(-9,.3,Z,6,0)[1]>.05,'it slides round')
// A leaning limb: walk below it, not into it.
assert(slide(4,4,Z,0,9)[1]>8.9,'under the high end');assert(slide(1,4,Z,0,3.4)[1]<3.2,'the low end stops')
// A car meets the limb with the same outline, and a ball finds it on its way.
const car=physicalBodies.hull({x:X,y:Y+4.2,yaw:0,length:2.4,width:1,z:Z,low:.2,high:2}),hit=physicalBodies.touch(car,world.titan[0],2)
assert(hit&&hit.ny<-.7&&Math.abs(hit.gap)<1,'touch '+JSON.stringify(hit))
const met=things.sweep([X+1,Y-9,Z+1],[X+1,Y+14,Z+1],.2);assert.equal(met.o.kind,'vehicle');assert(met.at[1]<Y&&met.ny<0)
assert.equal(things.sweep([X+1,Y-9,Z+1],[X+1,Y+14,Z+1],.2,['vehicle']).o.kind,'titan')
assert.equal(things.sweep([X-3,Y-9,Z+1],[X-3,Y+14,Z+1],.2),null)

// A kind that leaves out its weight stays put. NaN in a crash once ended the page.
assert(things.around(X,Y,12).every(o=>o.mass>0))
// The blow lands on the skin of a thick limb, within the hull that met it.
assert(physicalBodies.point(world.titan[0],hit.x,hit.y,hit.z,.05)?.gap<.4,'met at the skin')
// Every guardian is solid from its own joints, at any size, drawn or not.
const body=new Float32Array(m.memory.buffer,m.giantBuffer(),16),feet=new Float32Array(m.memory.buffer,m.footData(),4)
for(const kind of [0,1,2,3])for(const k of [1,.03]){
 body.set([X,Y,Z,k,.7,kind,0,9,-1,0,0,0,1,0,0,0]);feet.set([20,-120,-10,120])
 const v=new Float32Array(m.memory.buffer,m.titanBones(0),1+40*9),rows=Array.from({length:v[0]},(_,i)=>[...v.subarray(1+9*i,10+9*i)])
 assert(rows.length===(kind===1?20:13)&&rows.flat().every(Number.isFinite),'kind '+kind)
 assert.deepEqual([...new Set(rows.map(r=>r[8]))].sort(),[0,1,2,3,4,5],'every part of it can be met')
 const low=Math.min(...rows.map(r=>Math.min(r[2]-r[6],r[5]-r[7])))/k,high=Math.max(...rows.map(r=>Math.max(r[2]+r[6],r[5]+r[7])))/k
 assert(low<5&&low>-80&&high>900&&high<1300,kind+' stands from '+low+' to '+high)
 world.titan.length=0;rows.forEach(r=>{const b=[X+r[0],Y+r[1],Z+r[2],X+r[3],Y+r[4],Z+r[5],r[6],r[7]];world.titan.push({x:(b[0]+b[3])/2,y:(b[1]+b[4])/2,z:0,h:0,r:1000,bone:b})})
 things.place(m,X,Y);const foot=rows.filter(r=>r[8]===4)[2]
 assert(m.solidHit(X+(foot[0]+foot[3])/2,Y+(foot[1]+foot[4])/2,Z+foot[2],.3,2),'its foot is solid')
}
// The speed of a step does not depend on what stands there.
m.clearSolids();const time=n=>{const t=performance.now();for(let i=0;i<n;i++)m.solidStep(X+i%7,Y,X+i%7+.02,Y,Z,.3);return (performance.now()-t)/n*1000}
time(2e4);const empty=time(2e4);things.place(m,X,Y);const full=time(2e4)
console.log('Shapes agree in',asked,'places. A step costs',empty.toFixed(2),'µs in the open and',full.toFixed(2),'under a giant')
assert(full<empty+25)
