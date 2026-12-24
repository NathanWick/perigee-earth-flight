// A brook on a ledge in a cave, dug through with the laser. The water used to
// stand in the gap as square pillars and stop at the edge of the cut. It has to
// fall, run on over the cave floor to lower ground and soak away.
import assert from 'node:assert/strict'
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
const X=13074989,Y=-1949196
const width=(w,cm)=>2500000+[1,2,3,6,10,4,5,7,8,9].indexOf(w)*3e6+cm
const cuts=[[-18,0,144.6],[-20,0,142.6],[-22,1,141.2],[-15,0,141],[-19,1,140]]
const dig=()=>{for(const [u,v,z] of cuts)assert(m.edit(X+u,Y+v,width(10,Math.round(z*100)),34))}
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
// Every wet place at one address, from the cave floor to the ledge.
function wet(u,v){
 const out=[]
 for(let z=136;z<151;z+=.5){
  const bed=m.footing(X+u+.5,Y+v+.5,z),line=m.caveWater(X+u+.5,Y+v+.5,bed+.01)
  if(bed<150&&line>bed+.004&&!out.some(a=>Math.abs(a.bed-bed)<.01))out.push({bed,line})
 }
 return out
}
function survey(){
 const all=[]
 for(let v=-60;v<=30;v++)for(let u=-45;u<=30;u++)for(const a of wet(u,v))all.push({u,v,...a})
 return all
}
const low=a=>a.bed<142.5
m.resetWorld();m.liveFlow(0);m.worldStreams(1);m.liveFlow(1)
assert.equal(survey().filter(low).length,0,'the floor starts dry')
const ledge=wet(-25,-3)[0]
assert(ledge.line>146.5,'the brook runs on the ledge')
dig()

// 1. Nothing hangs. A pillar was up to 6.7 m deep half a second after the cut.
m.flowStep(.25);m.flowStep(.25)
let deepest=0
for(let v=-5;v<=5;v++)for(let u=-24;u<=-10;u++)for(const a of wet(u,v))deepest=Math.max(deepest,a.line-a.bed)
assert(deepest<1.4,'a pillar of water '+deepest)

// 2. The stream leaves the cut, always runs to lower ground, and comes to rest.
tick(150)
assert.equal(m.waterWork()&4,0,'the water settles')
assert.equal(m.flowLimited(),0)
assert(Math.abs(wet(-25,-3)[0].line-ledge.line)<.1,'the brook above still runs')
const floor=survey().filter(low),beyond=floor.filter(a=>a.v<-7)
assert(beyond.length>25,'it stops at the cut: '+beyond.length)
assert(floor.length<450,'it floods the hall: '+floor.length)
assert(Math.min(...floor.map(a=>a.bed))<139,'it does not reach lower ground')
const near=new Map(floor.map(a=>[a.u+','+a.v,a]))
const queue=floor.filter(a=>a.v>=-5&&a.v<=5&&a.u<=-18),seen=new Set(queue)
for(const a of queue)for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
 const b=near.get(a.u+i+','+(a.v+j))
 if(b&&!seen.has(b)&&Math.min(a.line,b.line)>Math.max(a.bed,b.bed)-.01||b&&!seen.has(b)&&a.line>b.bed){seen.add(b);queue.push(b)}
}
assert.equal(seen.size,floor.length,'a puddle without a stream to feed it')

// 3. The same water after loading the world again.
const before=floor.map(a=>a.line).join()
m.liveFlow(0);m.clearFlood();m.resetWorld();dig();m.liveFlow(1);tick(1)
assert.equal(survey().filter(low).map(a=>a.line).join(),before,'loading changes the stream')

// 4. Filling the gap gives the ledge its brook back and dries the floor.
m.resetWorld();tick(5)
assert.equal(survey().filter(low).length,0)
console.log('A dug brook falls, runs on and soaks away',{floor:floor.length,beyond:beyond.length,deepest})
