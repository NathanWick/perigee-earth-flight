// Every change of the land names its place, and only the ground around it is
// worked out again. What is kept must look like ground that is worked out anew.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
m.prepare();m.worldStreams(1);m.enableWalkTrees();m.standOn(1);m.renderRange(1);m.detailRange(1);m.treeRange(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const near=new Int32Array(m.memory.buffer,m.batches(),12),far=new Int32Array(m.memory.buffer,m.terrainBands(),4)
const x=3736,y=652,z=m.elevation(x,y)
let clock=0,ring=new Map()
const frame=(dt=1/60)=>{
 c.fill(0);c.set([x,y,1.72,clock+=dt,0,0,1.235,1,0,0,0,0,1,0,1,0,1]);c[20]=c[114]=c[128]=c[224]=1;c[21]=z;c[22]=1.72;c[141]=8000
 c.set([1,-.421,-.441,.792,1,1.571,-.421,-.441,.792],170);c[209]=-.532;c[210]=-.557;c[243]=c[249]=1;c[244]=2
 m.render(320,180,2,0)
 const land=near[2]>=0?new Uint32Array(m.memory.buffer,m.geometry(),4*(near[2]+near[3])).slice(4*near[2]):null
 const rings=[far[0]>=0&&far[1]>0,far[2]>=0&&far[3]>0]
 for(const l of [near.subarray(2,4),far.subarray(0,2),far.subarray(2,4)]){
  if(l[0]<0||!l[1])continue
  const n=m.weld(l[0],l[1],0)
  if(l.byteOffset!==far.byteOffset)continue
  // Colours of the 8 and 16 m rings by place. The eye looks north.
  const at=m.geometry()+16*l[0],p=new Float32Array(m.memory.buffer,at,4*n),k=new Uint32Array(m.memory.buffer,at,4*n)
  ring=new Map()
  // Two rings meet along an edge, each with a colour of its own.
  for(let i=0;i<n;i++){
   const place=Math.round(p[4*i]*2)+','+Math.round(p[4*i+2]*2),look=k[4*i+3]+'/'+p[4*i+1].toFixed(2)
   ring.has(place)?ring.get(place).add(look):ring.set(place,new Set([look]))
  }
 }
 return {land,rings}
}
// The game prepares ground in the time left after each frame.
const spare=()=>{for(let i=0;i<60&&m.warmBands(0,0,0)>0;i++);}
const settle=n=>{const seen=[0,0];for(let i=0;i<n;i++){const f=frame();f.rings.forEach((v,k)=>seen[k]+=v);spare()}return seen}
settle(300)
const Z=(u,v)=>Math.floor(m.elevation(u,v)),differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0)
function check(name,act){
 frame(0)
 assert(act()!==0,name+' did nothing')
 const f=frame(0)
 assert(f.land,name+': the near ground was not drawn again')
 if(!name.endsWith('far off'))assert.deepEqual(f.rings,[false,false],name+' redrew the ground to the horizon')
 settle(110)
 // A new list of festive pieces has no place, so all ground is worked out again.
 const near=frame(.3).land,far=ring
 m.festiveProps(0);const anew=frame(0)
 assert.deepEqual(anew.rings,[true,true],'nothing was worked out anew')
 assert(near&&near.length===anew.land.length&&!differ(near,anew.land),name+': kept ground differs from new ground')
 // Compare rings that were both made in the time between frames.
 settle(110)
 let shared=0,wrong=0;for(const [k,v] of far)if(ring.has(k)){shared++;wrong+=![...v].some(q=>ring.get(k).has(q))}
 assert(shared>2000,name+': the distant rings were not compared')
 assert.equal(wrong,0,name+': distant ground differs in '+wrong+' of '+shared+' places')
}
const at=(e,n)=>[Math.floor(x+e),Math.floor(y+n)],edit=(e,n,z,op)=>{const [u,v]=at(e,n);return m.edit(u,v,typeof z==='function'?z(u,v):z,op)}
const layer=(port,publish,rows)=>{new Float32Array(m.memory.buffer,port(),4*rows.length).set(rows.flat());publish(rows.length)}
const changes={
 'a block':()=>edit(-5,11,Z,3),
 'a block taken away':()=>edit(-5,11,(u,v)=>Z(u,v)-1,0),
 'a hole':()=>edit(3,9,(u,v)=>Z(u,v)-1,0),
 'a slab':()=>edit(-8,12,Z,100),
 'a blast':()=>edit(6,14,Z,8),
 'an embankment':()=>edit(-20,10,1,36),
 'a hammer blow':()=>{edit(-12,18,Z,3);edit(-12,18,Z,41)},
 'a dig':()=>edit(-2,18,3,24),
 'a crater':()=>edit(20,28,18,44),
 'a crater that joins it':()=>edit(4,34,14,44),
 'a fill':()=>edit(16,30,12,45),
 'a grade':()=>{const [u,v]=at(-24,26);return m.levelRegion(u,v,14,Math.round(100*m.elevation(u,v))+60)},
 'a burn':()=>edit(-20,24,16,48),
 'a cleared wood':()=>{const n=edit(40,60,90,47);m.fireDate(0);return n},
 'a planted tree':()=>m.groundsTree(x-6.5,y+16.5,9,1),
 'a Titan step':()=>{m.giantStep(x+60,y+90,.4,1,0)},
 'snow':()=>layer(m.snowPort,m.publishWeather,[[x+40,y+60,300,.03],[x-900,y+400,250,.02]]),
 'melting snow':()=>layer(m.snowPort,m.publishWeather,[[x+40,y+60,300,.011]]),
 'ash':()=>layer(m.ashPort,m.publishAsh,Array.from({length:20},(_,i)=>[x+30*i,y+20*i,120,.1+.01*i])),
 'a crater far off':()=>edit(-60,190,30,44),
 'a crater that joins it far off':()=>edit(-40,215,22,44),
 'a grade far off':()=>{const [u,v]=at(90,170);return m.levelRegion(u,v,20,Math.round(100*m.elevation(u,v))+90)},
 'a block far off':()=>edit(-30,150,Z,3),
 'the next day':()=>m.solarSeason(.105,.1),
}
// Start from ground that was all worked out from this spot.
m.solarSeason(.1,.1);frame(0);m.festiveProps(0);frame(0);settle(150)
const only=process.argv[2]
for(const [name,act] of Object.entries(changes))if(!only||name===only)check(name,act)
// Many small edits in one spot must not use up the record of what happened,
// and each kind of edit has to say where it was, also when it does nothing.
let ground=Z(...at(-5,11));settle(110)
for(let i=0;i<80;i++){
 edit(-5,11,ground,i%2?0:3)
 assert.deepEqual(frame().rings,[false,false],'building on one spot redrew the ground to the horizon');spare()
}
for(let op=0;op<256;op++){
 edit(10,20,op===38?35:op===36||op===37?0:op>43&&op<49?6:ground,op)
 assert.deepEqual(frame().rings,[false,false],'edit '+op+' redrew the ground to the horizon');spare()
}
// A new way to change the world has to say where it happened. These are
// changes of a whole world, or are made while one opens.
const whole={'ages.h':1,'blocks.h':2,'christmas.h':1,'commons.h':1,'highways.h':1,'metro.h':1,'pinecrest.h':2,'ponds.h':1,'sanctuary.h':1,'earth.cpp':4}
for(const file of readdirSync(new URL('.',import.meta.url)).filter(f=>/\.(h|cpp)$/.test(f))){
 const text=readFileSync(new URL(file,import.meta.url),'utf8').replace(/\/\/.*/g,'')
 const n=(text.match(/(\+\+revision\b|(?<!:)\brevision\+\+)(?![\s\S]{0,60}(brush|footprint)\()/g)||[]).length
 assert(n<=(whole[file]||0),file+' changes the world without saying where: name the place with bedCache::brush')
}
console.log('Changes of the land renew only the ground around them')
