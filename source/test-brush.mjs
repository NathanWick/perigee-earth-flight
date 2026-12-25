// The bushes a graphics card draws must be the very bushes the player walks
// through, cuts and burns, and their looks must follow from the date alone.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const Brush=4,Street=5,Beds=6,Fern=16,Berry=18,Box=19,Sage=20,Juniper=21,Blossom=22
const day=n=>{m.natureDate(n);const a=(n%365.2425)/365.2425*2*Math.PI;m.solarSeason(-23.44*Math.cos(a+.17)*Math.PI/180,-23.44*Math.cos(a-.5)*Math.PI/180)}
const square=(layer,i,j)=>{const n=m.standFill(layer,i,j);return new Float32Array(m.memory.buffer,m.standSites(),n*16).slice()}
const list=(a,west,south)=>Array.from({length:a.length/16},(_,k)=>{const v=a.subarray(k*16,k*16+16);return {x:west+v[0],y:south+v[1],z:v[2],h:v[3],width:v[8],jewel:v[9],kind:v[11],snow:v[12],leafy:v[13]}})
const side=m.standSquare(Brush),wild=(i,j)=>list(square(Brush,i,j),i*side,j*side)
const around=(x,y,r)=>{
 const found=[]
 for(let j=Math.floor((y-r)/side);j<=Math.floor((y+r)/side);j++)for(let i=Math.floor((x-r)/side);i<=Math.floor((x+r)/side);i++)found.push(...wild(i,j))
 return found.filter(q=>Math.hypot(q.x-x,q.y-y)<r)
}
const near=(x,y)=>{const v=new Float32Array(m.memory.buffer,m.brushNear(x,y),513);return Array.from({length:v[0]},(_,k)=>v.slice(1+8*k,9+8*k)).filter(v=>!v[7])}
const same=(q,x,y)=>Math.hypot(q.x-x,q.y-y)<.02
m.standOn(1);day(170)
// Every wild bush within reach of a hand is drawn once, there, on the ground
// and in its size, and nothing else is.
let hands=0
const kinds=new Set
for(let k=0;k<220;k++){
 const x=-900+k%20*93,y=-1100+Math.floor(k/20)*171,drawn=around(x,y,4.9),real=near(x,y).filter(v=>v[6]>=.06)
 for(const v of real){
  if(Math.hypot(v[3]-x,v[4]-y)>4.8)continue
  hands++
  const one=drawn.filter(q=>same(q,v[3],v[4]))
  assert.equal(one.length,1,`a bush at ${v[3]}, ${v[4]} is drawn ${one.length} times`)
  assert(Math.abs(one[0].z-v[5])<.2,'a bush floats or is buried by '+(one[0].z-v[5]))
  assert(one[0].h>.45*v[6]&&one[0].h<1.6*v[6],`a bush of ${v[6]} is drawn ${one[0].h} high`)
  kinds.add(one[0].kind)
 }
 for(const q of drawn)assert(near(q.x,q.y).some(v=>same(q,v[3],v[4])),'a drawn bush cannot be touched')
}
assert(hands>100,'too few bushes to compare: '+hands)
assert(kinds.size>=4,'too few kinds: '+[...kinds])
// Dry land grows sagebrush and juniper, never ferns.
const dry=[];for(let j=-6;j<6;j++)for(let i=-6;i<6;i++)dry.push(...wild(Math.floor(-3600/side)+i,j))
assert(dry.length>50&&dry.filter(q=>q.kind===Sage||q.kind===Juniper).length>dry.length*.8)
// A date gives one look, however it was reached, and the seasons differ.
const place=[-5,-3],looks=n=>{day(n);const all=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++)all.push(...wild(place[0]+i,place[1]+j));return all}
const summer=looks(170),later=looks(170+731)
for(let n=171;n<=170+731;n+=40)looks(n)
assert.deepEqual(looks(170+731),later,'playing the years through changed the bushes')
assert.deepEqual(looks(170),summer,'returning to a date changed the bushes')
assert(summer.length>60)
const share=(a,kind,test)=>{const own=a.filter(q=>q.kind===kind);assert(own.length,'no bush of kind '+kind);return own.filter(test).length/own.length}
// About one bush in ten is dead wood, bare in any season.
const winter=looks(15),spring=looks(130),autumn=looks(250)
assert(share(summer,Berry,q=>q.leafy>.9)>.75&&share(winter,Berry,q=>q.leafy<.3)>.9,'leaves do not follow the seasons')
assert(share(winter,Fern,q=>q.leafy===1)===1&&share(winter,Fern,q=>q.snow>.3)>.5,'ferns lie brown under the snow')
assert(share(spring,Blossom,q=>q.jewel>0)>.75&&!share(winter,Blossom,q=>q.jewel>0),'flowers keep no season')
assert(share(autumn,Berry,q=>q.jewel>0)>.75&&!share(spring,Berry,q=>q.jewel>0),'berries keep no season')
// Cutting or clearing takes the bush off the list, and the list says so.
day(170)
let bush,at
for(let k=0;k<200&&!bush;k++){at=[-900+k%20*93,-1100+Math.floor(k/20)*171];bush=near(...at).find(v=>v[6]>.4)}
const drawn=()=>around(bush[3],bush[4],1).filter(q=>same(q,bush[3],bush[4])).length
let stamp=m.standBrushStamp(Brush)
const changed=(layer,what)=>{const now=m.standBrushStamp(layer);assert.notEqual(now,stamp,what);stamp=now}
assert.equal(drawn(),1)
m.harvestBrush(bush[0],bush[1],bush[2]);changed(Brush,'nothing tells that a bush was cut');assert.equal(drawn(),0,'a cut bush is still drawn')
m.clearBrush();changed(Brush,'nothing tells that a bush is back');assert.equal(drawn(),1)
// The garden beds: cut plants are gone, burnt ones keep bare stems.
m.seedVillage();m.seedPark()
const [west,south]=new Float32Array(m.memory.buffer,m.standBeds(),4),garden=()=>list(square(Beds,0,0),west,south),beds=[]
for(let j=-19;j<0;j++)for(let i=-14;i<14;i++){const [there,x,y]=new Float32Array(m.memory.buffer,m.gardenSpot(i,j),4);if(there)beds.push({i,j,x,y})}
const manor=beds.filter(p=>p.x<100);assert.equal(manor.length,60)
for(const p of manor)assert.equal(garden().filter(q=>same(q,p.x,p.y)).length,1)
stamp=m.standBrushStamp(Beds)
m.harvestBrush(manor[4].i,manor[4].j,0);changed(Beds,'nothing tells that a garden bush was cut');assert(!garden().some(q=>same(q,manor[4].x,manor[4].y)))
m.clearBrush();changed(Beds,'nothing tells that a garden bush is back')
const lone=manor.find(p=>p.x>25);assert(m.edit(Math.round(lone.x),Math.round(lone.y),4,48))
changed(Beds,'nothing tells that a garden bush burnt');assert.equal(garden().find(q=>same(q,lone.x,lone.y)).leafy,-2,'a burnt bush keeps its leaves')
// Every bush along the streets stands where leaves hold a walker back.
const centre=[-3637.6,-4016],pitch=[130.8,79.6];m.metroStart(...centre,62)
let hedges=0
for(let j=0;j<20;j++)for(let i=0;i<18;i++)for(const q of list(square(Street,i,j),centre[0]+(i-9)*pitch[0],centre[1]+(j-10)*pitch[1])){
 assert(q.kind===Box||q.kind===Blossom)
 if(q.kind===Blossom)continue
 hedges++;assert(m.softAt(q.x,q.y,62)>.5,`no leaves to walk through at ${q.x}, ${q.y}`)
}
assert(hedges>13000,'city bushes: '+hedges)
console.log(`${hands} wild bushes of ${kinds.size} kinds, ${manor.length} garden plants and ${hedges} city bushes are drawn where they stand`)
