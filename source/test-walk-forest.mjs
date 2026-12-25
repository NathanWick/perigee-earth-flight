import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

const c=new Float32Array(m.memory.buffer,m.config(),256)
const groups=m.walkGroups(),nearGroups=groups/2
const length=new Int32Array(m.memory.buffer,m.walkLengths(),groups)
const total=m.enableWalkTrees()
for(let k=0;k<nearGroups;k++){
 assert(length[k+nearGroups]>0&&length[k+nearGroups]<=length[k])
 if(k<4)assert(length[k+nearGroups]<length[k]/2,'expensive middle-distance fir')
}
assert.equal(length.reduce((a,b)=>a+b,0),total)
const models=new Float32Array(m.memory.buffer,m.walkModels(),7*total)
assert(models.every((v,i)=>i%7===3||Number.isFinite(v)))
const counts=new Int32Array(m.memory.buffer,m.walkCounts(),groups)
c[128]=c[131]=c[20]=1
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
const batch=new Int32Array(m.memory.buffer,m.batches(),12)
function walk(x,y,turn=0,h=1.72,pitch=0){
 const a=Math.cos(turn),b=Math.sin(turn),f=Math.cos(pitch),s=Math.sin(pitch)
 c.set([x,y,h,c[3]+1/30,0,0,1.235,a,-b,0,b*s,a*s,f,b*f,a*f,-s,0])
 c[21]=m.walkHeight(x,y)
 c[22]=h
 m.render(960,600,h>=210?4:2,0)
 const n=m.walkVisible()
 const sites=new Float32Array(m.memory.buffer,m.walkSites(),12*n)
 const trees=new Map()
 let i=0
 for(let k=0;k<groups;k++)for(let j=0;j<counts[k];j++,i+=12){
  const dx=sites[i],dy=sites[i+1],key=[(x+dx).toFixed(2),(y+dy).toFixed(2)].join(',')
  trees.set(key,[k,...sites.slice(i+3,i+10)])
 }
 assert.equal(i,n*12)
 return trees
}
// Force repeated rebuilds through the former branch cutoffs, including
// the lowest quality and distance settings. Identify trees by world site.
assert(m.groundsTree(0,75,10,11))
const key='0.00,75.00'
const reference=walk(0,12).get(key)
assert(reference&&length[reference[0]]>3000)
for(const level of [2,0,1]){
 c[144]=level
 m.treeRange(level===2?.7:1)
 for(let y=12;y<=72;y+=3)assert.deepEqual(walk(0,y).get(key),reference,'tree changed at '+y)
}
assert(!walk(0,55,Math.PI).has(key))
assert.deepEqual(walk(0,55).get(key),reference)
m.targetSite(1,0,75)
walk(0,72)
assert(m.walkSelected()>=0)
m.fell(0,75)
assert(!walk(0,72).has(key))
m.clearGrove()
assert.deepEqual(walk(0,72).get(key),reference)
assert(!walk(0,72,0,250,Math.PI/2).has(key))
assert.deepEqual(walk(0,72).get(key),reference)
for(const [x,y] of [[110,195],[3530,3580]]){
 const a=walk(x,y),b=walk(x,y+9)
 let common=0
 for(const [key,shape] of a){
  const [u,v]=key.split(',').map(Number)
  if(Math.hypot(u-x,v-y)>72||v-y<16||Math.abs(u-x)>.75*(v-y-9))continue
  assert.deepEqual(b.get(key),shape,'missing or replaced tree '+key)
  common++
 }
 assert(common>4)
 console.log(common,'unchanged foreground trees through a 9 m walk',x,y)
}

// Personal flight shares the walking flag and adds eye height to the HUD.
// Follow the same near conifers through the former 12 m gate in both
// directions, including a turn away and a return at screenshot height.
m.terrainBands()
c[131]=c[144]=0
const fly=(jump,turn=0)=>walk(0,-412,turn,jump+1.72,.28)
const start=fly(8)
const foreground=[...start].filter(([key,[k]])=>{
 const [x,y]=key.split(',').map(Number),dy=y+412
 return k<4&&dy>30&&Math.abs(x)<dy*.6&&Math.hypot(x,dy)<65
})
console.log(foreground.length,'foreground conifers',start.size,'visible tree models')
assert(foreground.length>5)
assert([...start.values()].some(([k])=>k>=nearGroups))
for(const [key,[k]] of start){
 const [x,y]=key.split(',').map(Number)
 const d=Math.hypot(x,y+412)
 assert(d<165,'unbounded branch instances')
 if(d>101)assert(k>=nearGroups,'full model submitted in the distance')
}
for(const jump of [9,10.27,10.29,11,35,11,10.29,10.27,9,8]){
 if(jump===35)fly(jump,Math.PI)
 const grove=fly(jump)
 for(const [key,shape] of foreground)assert.deepEqual(grove.get(key),shape,'conifer changed at '+jump+' m')
 if(jump===10.27||jump===10.29)assert.equal(batch[8],-1,'whole grove invalidated at 12 m')
}

// A row of planted firs at similar distances must change independently.
// Cross both handoffs, forcing a fresh batch even for sub-metre movements.
m.clearGroundsTrees()
c[131]=1 // seasonal star tips can share the exact coordinates of a crown apex
// A day on which none of these firs is dead wood, which has no crown.
m.natureDate(51650)
const row=Array.from({length:17},(_,i)=>3*(i-8))
for(const x of row)assert(m.groundsTree(x,75,14,0))
const keys=row.map(x=>x.toFixed(2)+',75.00')
const overhead=h=>walk(0,75,0,h,Math.PI/2)
const rowAt=h=>{
 const trees=overhead(h)
 return keys.map(key=>trees.get(key)?.[0]??-1)
}
const low=rowAt(70)
assert(low.every(k=>k>=0&&k<4))
const mixed=rowAt(100)
assert(mixed.every(k=>k>=0)&&mixed.some(k=>k<4)&&mixed.some(k=>k>=nearGroups))
assert.deepEqual(rowAt(116),low.map(k=>k+nearGroups))
assert.deepEqual(rowAt(70),low)
let flip=0
function rebuild(h){
 m.renderRange(++flip%2?1.001:1)
 const groups=rowAt(h)
 assert(batch[8]>=0)
 return groups
}
for(const [lo,hi,changed] of [[90,116,k=>k>=nearGroups],[116,180,k=>k===-1]]){
 const before=rebuild(lo)
 let h=lo,after,site
 do{
  h+=2
  after=rebuild(h)
  site=after.findIndex(changed)
 }while(site===-1&&h<hi)
 assert(site!==-1&&after.some(k=>!changed(k)),'synchronized handoff')
 for(const dh of [-2,.2,-.2,-2])assert.equal(rebuild(h+dh)[site],after[site],'boundary flicker')
 assert.equal(rebuild(h-12)[site],before[site],'detail did not recover on descent')
}

// Use the game's initial settings. Look up the *same* sites in the
// retained geometry by the centre of each tagged crown's first diagonal
// or the apex of the intervening three-tier fir mesh.
m.renderRange(2)
m.treeRange(2.5)
function crowns(h){
 if(h===209)m.enableWalkTrees() // refresh the geometry immediately before the flight stream
 const groups=rowAt(h)
 assert(batch[8]>=0)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*batch[8],batch[9]*4)
 const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
 const found=new Set(),mesh=new Set()
 function record(set,x,y){
  if(Math.abs(y)<.01&&Math.abs(x-Math.round(x))<.01&&row.includes(Math.round(x)))set.add(Math.round(x))
 }
 let cards=0
 for(let i=0;i<v.length;i+=12){
  const tag=tags[i+3]>>>24
  if(tag<80||tag>=208){
   // Exclude ground contact triangles centred at the base of a fir.
   if(v[i+10]+h>5)record(mesh,v[i+8],v[i+9])
   continue
  }
  if(tag%4||tags[i+7]>>>24!==tag+1||tags[i+11]>>>24!==tag+2)continue
  cards++
  if(tag<112)record(found,(v[i+4]+v[i+8])*.5,(v[i+5]+v[i+9])*.5)
 }
 console.log(h,'m',groups.filter(k=>k!==-1).length,'branch models,',mesh.size,'mesh crowns,',found.size,'images in row,',cards,'distant crowns')
 return {groups,found,mesh,cards}
}
for(const h of [35,90,125,155,185,209,210,500,2100]){
 const {groups,found,mesh,cards}=crowns(h)
 assert(cards>1000,'distant forest missing')
 if(h<=90)assert.deepEqual(groups,low)
 if(h===155)assert.deepEqual(groups,low.map(k=>k+nearGroups))
 if(h===185)assert(found.size>0&&groups.some(k=>k>=nearGroups),'missing mixed canopy')
 if(h>=209)assert.equal(found.size,row.length,'missing planted crown at '+h)
 for(const [i,k] of groups.entries()){
  const x=row[i]
  assert.equal(Number(k>=0)+Number(mesh.has(x))+Number(found.has(x)),1,'missing or doubled fir at '+x+' at height '+h)
 }
}
assert.equal(crowns(4200).cards,0,'forest survived past the terrain fade')
assert.deepEqual(rowAt(35),low,'branches did not recover after descent')

// Festive is the default in play. In a dense stand the cost of strings
// of bulbs used to stop plot traversal short until the first refresh
// above 100 m. Compare the *same* distant crowns with and without lights.
m.clearGroundsTrees()
m.solarSeason(-.409,-.36)
function winterStand(h,festive,yaw=0){
 c[131]=+!festive
 m.enableWalkTrees() // include an actual grove rebuild at each boundary
 walk(14600,2550250,yaw,h,.63)
 assert(batch[8]>=0)
 const v=new Float32Array(m.memory.buffer,m.geometry()+16*batch[8],batch[9]*4)
 const tags=new Uint32Array(v.buffer,v.byteOffset,v.length)
 let lights=0
 const far=new Set()
 for(let i=0;i<v.length;i+=12){
  const tag=tags[i+3]>>>24
  if(tag===64)lights+=3
  if(tag<80||tag>=208||tag%4||tags[i+7]>>>24!==tag+1||tags[i+11]>>>24!==tag+2)continue
  const dx=(v[i+4]+v[i+8])*.5,dy=(v[i+5]+v[i+9])*.5,dz=(v[i+6]+v[i+10])*.5
  const x=dx*c[7]+dy*c[10]+dz*c[13],y=dx*c[8]+dy*c[11]+dz*c[14]
  if(Math.hypot(x,y)>400)far.add(Math.round(x)+','+Math.round(y*4))
 }
 return {far,lights}
}
const plain=winterStand(93,false)
assert(plain.far.size>2000&&!plain.lights)
for(const h of [83,93,99.9,100.1,115,133,115,98,83]){
 const {far,lights}=winterStand(h,true,h===133?1.8:0)
 const common=[...plain.far].filter(k=>far.has(k)).length
 assert(common>.98*plain.far.size,'seasonal geometry displaced distant trees at '+h)
 if(h===83)assert(lights>0,'near winter lighting lost')
 console.log('winter',h,common,'matching crowns beyond 400 m,',lights,'light vertices')
}
