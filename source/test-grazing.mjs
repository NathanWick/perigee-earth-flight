// Eaten grass is gone until it has grown back: in the field that is drawn, for
// the next animal that looks for a meal, and only there.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1);m.resetWorld();m.clearErased();m.seedVillage()
let time=0
function frame(x,y,dt=.1){
 time+=dt;c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y);c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
 m.prepareFrame(96,54,1,0);m.visualPass(1)
}
const X=-3600,Y=-3600,DEER=0,tall=(x,y)=>{m.swardRow(Math.floor(x),Math.floor(y),1,1);return (new Uint32Array(m.memory.buffer,m.swardCells(),2)[1]&255)*.005}
frame(X,Y)
// A meadow patch where a deer finds grass.
let at=null;for(let i=0;i<400&&!at;i++){const x=X+1+2*(i%20),y=Y+1+2*Math.floor(i/20);if([0,2,-2].every(d=>m.wildForage(x+d,y,DEER,.3)===1)&&tall(x,y)>.12)at=[x,y]}
assert(at,'a meadow');const [x,y]=at,full=tall(x,y)
assert.equal(m.grassLeft(x,y),1)
assert(Math.abs(m.grassEaten(x,y,.5)-.5)<1e-4);assert(tall(x,y)<.75*full,'half eaten is lower');assert.equal(m.wildForage(x,y,DEER,.3),1,'and still a meal')
const got=m.grassEaten(x,y,5);assert(Math.abs(got-.38)<1e-3,'nobody gets more than there is: '+got);assert.equal(m.grassEaten(x,y,1),0)
const low=tall(x,y);assert(low<.55*full,'short: '+low+' of '+full)
assert.notEqual(m.wildForage(x,y,DEER,.3),1,'it looks elsewhere');assert.equal(m.wildForage(x+4,y,DEER,.3),1,'two steps on there is more')
// It grows back over days, the sooner for what falls on it.
m.grassEaten(x+2,y,5);const [a,b]=[m.grassLeft(x,y),m.grassLeft(x+2,y)];assert(Math.abs(a-b)<.01)
m.grassFed(x,y,.13);assert(m.grassLeft(x,y)>a+.12)
let last=m.grassLeft(x+2,y),day=0
for(;day<60&&last<1;day++){frame(X,Y,86400);const now=m.grassLeft(x+2,y);assert(now>=last-.05);if(day===1)assert(now<.9,'not overnight');last=now}
assert(last===1&&day>3,'back after '+day+' days');assert.equal(m.wildForage(x+2,y,DEER,.3),1)
// The herds of a prairie leave their mark, and there is plenty left for them.
m.clearErased();m.grassClear();let eaten=0,hungry=0,n=0
time=0;for(let j=0;j<6000;j++)frame(X,Y)
for(let i=-60;i<60;i++)for(let j=-60;j<60;j++)eaten+=m.grassLeft(X+2*i,Y+2*j)<.9
const count=m.trailCount(),ids=new Uint32Array(m.memory.buffer,m.trailTargets(),count*5)
for(let k=0;k<count*5;k+=5){const p=m.wildCondition(ids[k]);if(p){n++;hungry+=new Float32Array(m.memory.buffer,p,1)[0]>.7}}
console.log('grown back after',day,'days · in ten minutes',n,'animals grazed',eaten,'of 14400 patches of 2 m ·',hungry,'very hungry')
assert(eaten>5&&eaten<3000,'eaten: '+eaten);assert(hungry<=.15*n)
