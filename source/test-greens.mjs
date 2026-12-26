// The crops, garden plants, corals and hedges a graphics card draws must be the
// ones the player picks, tends and swims among. Shapes come from
// public/plants.js, places from source/greens.h.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const plants=Function(read('public/plants.js','utf8')+';return globalThis.plants')()
const names=plants.kinds.map(k=>k.name),{ENGINE}=plants
const FIELD=0,LOOSE=1,SEA=2
const [Rice,Tea,Lily,Coral,SeaGrass,Clipped,Blossom]=['Rice','Tea','Water lily','Staghorn coral','Sea grass','Clipped bush','Flower cushion'].map(n=>names.indexOf(n))

// Every kind has a shape at each of the three distances. It gets lighter with
// distance, fits its height and holds no broken number.
let heaviest=0
for(const [kind,{name,tall}] of plants.kinds.entries()){
 const counts=[0,1,2].map(level=>{
  const {data,index}=plants.grow(kind,level),v=new Float32Array(data.buffer??data,0),corners=v.length/16
  assert(index.length>0&&index.length%3===0,name+' has no shape')
  assert(corners<65536,name+' has too many corners')
  for(const i of index)assert(i<corners,name+' names a missing corner')
  let top=-9
  for(let i=0;i<v.length;i+=16){
   for(let k=0;k<12;k++)assert(Number.isFinite(v[i+k])&&Math.abs(v[i+k])<9,name+' has a broken corner')
   top=Math.max(top,v[i+2]+v[i+5]+v[i+8])
  }
  assert(top>.4*tall&&top<1.9*tall,`${name} is ${top} tall, not ${tall}`)
  return index.length/3
 })
 assert(counts[0]>counts[1]&&counts[1]>counts[2],name+' is no lighter far away: '+counts)
 assert(counts[0]<10000&&counts[2]<1200,name+' is too heavy: '+counts)
 heaviest=Math.max(heaviest,counts[0])
}

const side=[0,1,2].map(l=>m.greensSide(l))
const square=(layer,i,j)=>{
 const n=m.greensFill(layer,i,j),a=new Float32Array(m.memory.buffer,m.greensData(),n*ENGINE).slice()
 return Array.from({length:n},(_,k)=>{const v=a.subarray(k*ENGINE,k*ENGINE+ENGINE);return {x:i*side[layer]+v[0],y:j*side[layer]+v[1],z:v[2],k:v[3],grown:v[5],state:v[6],tint:v[7],kind:v[9],rank:v[10]}})
}
const at=(layer,x,y)=>square(layer,Math.floor(x/side[layer]),Math.floor(y/side[layer]))
const same=(q,x,y)=>Math.hypot(q.x-x,q.y-y)<.02
m.greensOn(1)

// The farms. A plant the player can pick is drawn there once.
const source=['wild','lives','weighing','natures','decide','habitat','makings','joinery','metro','aiming','farmland','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
globalThis.worldVault=undefined
const {civic,farmland}=Function('$',source+';return {civic,farmland}')(()=>({}))
m.seedPark();civic.install(m,[])
const {lot}=farmland,all=[],south=lot.y,west=lot.x-140
for(let j=Math.floor(south/12)-1;j<=(south+270)/12;j++)for(let i=Math.floor(west/12);i<=(west+280)/12;i++)all.push(...square(FIELD,i,j))
assert(all.length>6000,'too few plants in the fields: '+all.length)
for(const q of all)assert(names[q.kind]&&q.kind<Clipped&&q.grown>=0&&q.grown<=1&&q.rank>=0&&q.rank<1&&q.k>.5&&q.k<1.6)
const sorts=new Set(all.map(q=>q.kind));assert(sorts.size>=6,'too few crops: '+[...sorts])
const lilies=all.filter(q=>q.kind===Lily);assert(lilies.length>3)
for(const q of lilies){const deep=m.waterDepth(q.x,q.y);assert(deep>.25&&Math.abs(q.z-m.terrainLevel(q.x,q.y)-deep)<.1,'a lily is not on the water')}
const look=(x,y)=>{
 const X=x,Y=y-1.3,z=m.terrainLevel(X,Y)+1.7,d=[0,1.3,m.terrainLevel(x,y)+.3-z],l=Math.hypot(...d)
 const p=m.farmAim(X,Y,z,...d.map(v=>v/l),3.2,.02,.02,1,0,-1)
 return p?[...new Float64Array(m.memory.buffer,p,7)]:null
}
let picked=0;const crops=all.filter(q=>q.kind!==Lily)
for(let k=0;k<400;k++){
 const q=crops[k*97%crops.length],hit=look(q.x,q.y);if(!hit)continue
 const [key,x,y]=hit,i=Math.floor(x/12),j=Math.floor(y/12),here=()=>square(FIELD,i,j).filter(v=>same(v,x,y))
 assert.equal(here().length,1,`a plant to pick at ${x}, ${y} is drawn ${here().length} times`)
 assert.equal(here()[0].grown,1)
 const stamp=m.greensStamp(i,j)
 assert(m.farmGrown(key,0));assert.notEqual(m.greensStamp(i,j),stamp,'nothing tells that a plant was picked')
 assert.equal(here()[0]?.grown??0,0,'a picked plant still stands')
 m.farmGrown(key,.5);assert(Math.abs(here()[0].grown-.5)<.01,'a plant does not grow back')
 m.farmGrown(key,1);assert.equal(here()[0].grown,1);picked++
}
assert(picked>150,'too few plants picked: '+picked)
// Digging takes the plants with the ground.
const dug=crops.find(q=>q.kind!==Rice&&q.kind!==Tea&&m.edit(Math.floor(q.x),Math.floor(q.y),4,1))
assert(dug);assert(!at(FIELD,dug.x,dug.y).some(q=>same(q,dug.x,dug.y)),'a plant hangs over a hole')

// The garden: one plant for a bed, in its size, and the illness shows.
const beds=new Float32Array(m.memory.buffer,m.cropData(),1+8*48),bed=(n,x,y,g,type,issue)=>beds.set([x,y,m.terrainLevel(x,y),.5,g,type,issue,.2],1+8*n)
const stamps=()=>new Uint32Array(m.memory.buffer,m.greensAround(0,0),256).slice()
const none=stamps()
for(let k=0;k<24;k++){bed(k,40.5+k,33.5,1,k,0);bed(24+k,40.5+k,36.5,.4,k,k%7)}
beds[0]=48
const grown=[];for(let i=2;i<5;i++)grown.push(...square(LOOSE,i,2))
for(let k=0;k<24;k++)for(const [y,g,issue] of [[33.5,1,0],[36.5,.4,k%7]]){
 const own=grown.filter(q=>same(q,40.5+k,y)&&q.kind<24);assert.equal(own.length,1,names[k]+' is not drawn once')
 assert.equal(own[0].kind,k);assert(Math.abs(own[0].grown-g)<.02||issue===5);assert.equal(own[0].state>0,issue>0,names[k]+' hides its illness')
}
// Later crops are the plants of the fields, as many as the bed holds.
m.cropForm(29,14,2);beds[0]=0;bed(0,40.5,40.5,1,29,0);beds[0]=1
const corn=square(LOOSE,2,2).filter(q=>Math.hypot(q.x-40.5,q.y-40.5)<.4);assert.equal(corn.length,2);assert(corn.every(q=>names[q.kind]==='Corn'))
bed(0,40.5,33.5,1,0,0);beds[0]=48
const first=stamps();assert.notDeepEqual(first,none)
assert.deepEqual(stamps(),first,'squares are read again for nothing')
bed(3,43.5,33.5,1,3,4);const sick=stamps();assert.equal(sick.filter((v,k)=>v!==first[k]).length,1,'one bed changes one square')
beds[1+8*3+4]=-1;assert(!square(LOOSE,2,2).some(q=>same(q,43.5,33.5)&&q.kind===3),'a harvested plant still stands')
beds[0]=0

// Hedges of the zoo and the towns: leaves on the green ones, blossom on the rest.
const hedge=[];for(let j=-46;j<-18;j++)for(let i=16;i<48;i++)hedge.push(...square(LOOSE,i,j).filter(q=>q.kind>=Clipped))
assert(hedge.filter(q=>q.kind===Clipped).length>100&&hedge.filter(q=>q.kind===Blossom).length>100,'the zoo has no hedges')

// The reef grows on the sea floor and keeps its place.
const reef=m.oceanSites()+24,[rx,ry]=new Float64Array(m.memory.buffer,reef,2),sea=[]
for(let j=-4;j<4;j++)for(let i=-4;i<4;i++)sea.push(...square(SEA,Math.floor(rx/side[SEA])+i,Math.floor(ry/side[SEA])+j))
const corals=sea.filter(q=>q.kind>=Coral&&q.kind<SeaGrass)
assert(corals.length>150&&new Set(corals.map(q=>q.kind)).size===5,'a poor reef: '+corals.length)
for(const q of sea){const over=q.z-m.oceanFloor(q.x,q.y);assert(over>-1.2&&over<3.2,`a ${names[q.kind]} floats ${over} m over the floor`)}
const again=[];for(let j=-4;j<4;j++)for(let i=-4;i<4;i++)again.push(...square(SEA,Math.floor(rx/side[SEA])+i,Math.floor(ry/side[SEA])+j))
assert.deepEqual(again,sea)
console.log(`${names.length} kinds of plants; ${all.length} plants on the farm, ${picked} picked and grown back; ${hedge.length} hedge plants and ${corals.length} corals stand where the world has them`)
