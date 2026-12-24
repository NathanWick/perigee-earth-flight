// Weather used to live in one 22 metre box that followed the player, with
// splashes for eight metres. It now thins out evenly in every direction.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
m.resetWorld()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const X=209,Y=-1
const look=(yaw,wet,kind=3,level=0,hw=1,x=X,y=Y)=>{
 const u=Math.cos(yaw),v=Math.sin(yaw)
 c.fill(0);c[20]=c[128]=1
 c.set([x,y,1.72,look.time=(look.time||3)+.31,wet,.4,1.1,u,-v,0,0,0,1,v,u,0,0],0)
 c[21]=m.elevation(x,y);c[134]=kind;c[144]=level;c[244]=4
 m.render(640,360,hw,0)
 return {air:c[141],hits:c[142]}
}
const sum=(...a)=>{let air=0,hits=0;for(let i=0;i<12;i++){const r=look(...a);air+=r.air/12;hits+=r.hits/12}return {air,hits}}
const dry=look(0,0);assert.deepEqual(dry,{air:0,hits:0})
const sides=[0,1,2,3].map(k=>sum(k*Math.PI/2,1))
console.log('Drops and splashes by direction',sides)
for(const s of sides){
 assert(s.air>450,'rain beyond the nearest drops '+s.air)
 assert(s.hits>300,'splashes beyond the nearest drops '+s.hits)
}
const air=sides.map(s=>s.air)
assert(Math.max(...air)<1.8*Math.min(...air),'no direction is left dry')
// Light rain is thinner. Slow computers and the plain renderer draw less.
assert(sum(0,.3).air<.5*sides[0].air)
const slow=sum(0,1,3,2),plain=sum(0,1,3,0,0)
console.log({slow,plain})
assert(slow.air<.75*sides[0].air&&slow.hits<.6*sides[0].hits)
assert(plain.air>100&&plain.air<sides[0].air)
const hail=sum(0,1,7)
assert(hail.air>450&&hail.hits>300)
// The three volumes meet: each begins before the one inside it ends.
import {readFileSync as read} from 'node:fs'
const code=read('source/storms.h','utf8').match(/shells\[\]=\{([\s\S]*?)\n\};/)[1]
const shells=[...code.matchAll(/\{([^{}]+)\}/g)].map(a=>a[1].split(',').map(parseFloat))
assert.equal(shells.length,3)
shells.forEach(([side,tall,from,to],i)=>{
 assert(to<=side/2&&tall<=side,'the rim lies inside the box')
 if(i)assert(from<shells[i-1][3]*.8,'no gap between volumes')
})
assert(shells[2][3]>90)
console.log('Weather reaches',shells[2][3],'metres with no walls')
