// One list of crops for gardens and farms: every row is complete, older
// gardens load and save unchanged, and one harvest joins what both hold.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8')
const said=[],eaten=[]
Object.assign(globalThis,{notify:t=>said.push(t),trail:{eat:()=>eaten.push(1)}})
const {gardenModel,checkGarden,cropList,cropGroups,recordedCrops}=Function(file('crops')+file('garden').split('globalThis.garden=')[0]+';return {gardenModel,checkGarden,cropList,cropGroups,recordedCrops}')()
const {harvest}=globalThis

// Every crop is on the seed dial once, and every field of the farms is a crop.
assert.deepEqual(cropGroups.flatMap(g=>g[1]).sort((a,b)=>a-b),cropList.map((_,i)=>i))
assert(cropGroups.every(g=>g[1].length<=8))
const fields=file('farmland').match(/const kinds=\[(.*?)\]/)[1].split(',').map(k=>k.slice(1,-1)).slice(5)
assert.equal(fields.length,10)
for(const f of fields)assert(harvest.byField(f)>=0,f)
cropList.forEach((c,i)=>{
 assert.equal(c.slice(1,7).filter(v=>v!=null).length,6,c[0])
 if(i>=recordedCrops)assert(fields.includes(c[7].field)&&c[7].picture&&c[7].climate&&c[7].icon,c[0]+' needs a plant, a packet and a climate')
})
// Saved gardens know crops by number, so these never move.
assert.equal(cropList.map(c=>c[0]).join(' '),'Radish Tomato Sunflower Carrot Lettuce Corn Beet Onion Garlic Turnip Potato Yam Pepper Eggplant Cucumber Pumpkin Melon Squash Pea Bean Strawberry Blueberry Daisy Poppy Rice Tea Wheat Millet Cabbage Lavender')

// A garden from before loads as it was, and saves with nothing added.
const soil={terrainLevel:()=>0,waterDepth:()=>0,soilAt:()=>1,modified:()=>0,shaftAt:()=>0,rootWetness:()=>.7}
const g=gardenModel(soil)
for(let i=0;i<24;i++)assert(g.plant(i*3,0,i))
g.basket[3]=4;g.basket[5]=1
const old=g.snapshot();checkGarden(old)
assert.equal(old.basket.length,24);assert(!('more' in old));assert.equal(old.plots.length,24)
assert.deepEqual(gardenModel(soil,JSON.parse(JSON.stringify(old))).snapshot(),old)
const first=gardenModel(soil,{days:3,plots:[],basket:[4,5,6]})
assert.deepEqual(first.snapshot().basket.slice(0,4),[4,5,6,0])

// New crops go in a part of their own. What an older page reads is still a
// garden it accepts, with the older crops untouched.
for(let i=24;i<30;i++){const p=g.plant(i*3,0,i);assert(p);p.g=1;assert.equal(g.harvest(p),3);assert(g.plant(i*3,9,i))}
const now=JSON.parse(JSON.stringify(g.snapshot()));checkGarden(now)
assert.deepEqual(now.basket,old.basket);assert.deepEqual(now.plots,old.plots)
assert.deepEqual(now.more.basket,[3,3,3,3,3,3]);assert.equal(now.more.plots.length,12)
const back=gardenModel(soil,now)
assert.equal(back.plots.length,36);assert.deepEqual(back.snapshot(),now)
for(const more of [{},{plots:[],basket:[-1]},{plots:[],basket:Array(7).fill(0)},{plots:[{...now.plots[0]}],basket:[0]},{plots:now.more.plots,basket:[0]}])
 assert.throws(()=>checkGarden({...now,more}),/Invalid garden/)
back.advance(5);assert(back.plots.filter(p=>p.type>=24&&!p.picked).every(p=>p.g>0),'they grow like any other')

// A carrot is a carrot, from a bed or from a field.
const farm={3:2,25:1},bed={3:1}
for(const store of [farm,bed])harvest.join({count:i=>store[i]||0,take:i=>store[i]>0&&!!store[i]--})
assert.equal(harvest.count(3),3)
assert.deepEqual(harvest.foods().map(f=>f.name),['Carrot ×3','Tea ×1'])
for(let i=0;i<3;i++)assert(harvest.use(3))
assert(!harvest.use(3));assert.equal(farm[3]+bed[3],0);assert.equal(eaten.length,3)
harvest.foods()[0].choose()
assert.equal(said.at(-1),'Drank fresh tea · 0 left');assert.equal(harvest.foods().length,0)

// The engine draws a crop without a garden model as the plant of its field,
// smaller when young, and leaves the others alone.
{
 m.resetWorld()
 const c=new Float32Array(m.memory.buffer,m.config(),256),w=320,h=220,z=m.terrainLevel(0,-36)
 c.fill(0);c.set([0,-36,1.72,3,0,0,1.2,1,0,0,0,1,0,0,0,-1])
 const A=Math.cos(.72),B=Math.sin(.72)
 c.set([B,A,0,A,-B],11)
 c[20]=c[128]=c[170]=c[174]=c[144]=1;c[21]=z
 const buffer=new Float32Array(m.memory.buffer,m.cropData(),9)
 const shot=(type,g,issue=0)=>{
  buffer.set(type==null?[0]:[1,0,-34.1,m.terrainLevel(0,-34.1),.6,g,type,issue,1])
  m.render(w,h,0,0)
  return new Uint32Array(m.memory.buffer,m.framebuffer(),w*h).slice()
 }
 const differ=(a,b)=>a.reduce((n,v,i)=>n+(v!==b[i]),0)
 const kinds=['pasture','yard','lane','pond','orchard',...fields]
 for(let i=24;i<30;i++)m.cropForm(i,kinds.indexOf(cropList[i][7].field),cropList[i][7].clump||1,0xffffff)
 const bare=shot()
 for(let i=24;i<30;i++){
  const grown=shot(i,1),young=differ(shot(i,.25),bare),ill=shot(i,1,5)
  assert(differ(grown,bare)>250,cropList[i][0]+' is drawn '+differ(grown,bare))
  assert(young>20&&young<differ(grown,bare),cropList[i][0]+' starts small '+young)
  assert(differ(ill,grown)>100,cropList[i][0]+' shows that it died')
 }
}
console.log('crops: ok')
