// Planets made from settings: the record, the maps, and the engine on them. The
// Earth is the same again afterwards.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
await import('../public/built-world.js')
const P=globalThis.planetMaker

// ---- The record -------------------------------------------------------------
for(const [k,{lo,hi,def,name,note}] of Object.entries(P.dials)){
 assert(lo<=def&&def<=hi&&name&&note,k);assert.equal(P.clean({[k]:-1e9})[k],lo);assert.equal(P.clean({[k]:1e9})[k],hi);assert.equal(P.clean({[k]:'x'})[k],def)
}
assert.deepEqual(P.clean(null),P.plain());assert(!('evil' in P.clean({evil:1})));assert(!P.clean({name:'<b>x'}).name.includes('<'))
for(const o of P.presets){
 assert(o.id&&o.name&&o.about&&o.kind==='world'&&o.is==='earth')
 for(const k in o.world)assert(k in P.plain(),o.id+' has a setting nobody knows: '+k)
 assert.deepEqual(P.unpack(P.pack(o)),P.clean(o),o.id+' survives a link')
}
for(let i=0,n=1;i<200;i++){const v=P.surprise(()=>(n=n*16807%2147483647)/2147483647);assert.deepEqual(P.unpack(P.pack(v)),v)}
assert.deepEqual(P.unpack('%%%'),P.plain())
const guide=read('docs/worlds.md','utf8');for(const k of Object.keys(P.plain()))if(k!=='name')assert(guide.includes('| `'+k+'` |'),k+' is in the guide')

// ---- The maps ---------------------------------------------------------------
const share=q=>{let land=0,all=0;for(let j=0;j<1024;j+=2){const a=Math.cos((.5-(j+.5)/1024)*Math.PI);for(let i=0;i<2048;i+=2){all+=a;if(q.coast[j*2048+i]>130)land+=a}}return land/all}
const isles=P.maps(P.presets.find(o=>o.id==='islands')),forest=P.maps(P.presets.find(o=>o.id==='redwoods'))
for(const q of [isles,forest])assert(Math.abs(share(q)-q.recipe.land)<.06,'as much land as asked for: '+share(q))
const step=(q,i,k)=>{let sum=0;for(let j=60;j<1476;j++)sum+=Math.abs(q.climate[2*(j*2048+i)]-q.climate[2*(j*2048+k)]);return sum/1416}
for(const q of [isles,forest]){ // The east edge meets the west edge like any two neighbours.
 const inside=Math.max(...[100,500,900,1300,1700].map(i=>step(q,i,i+1)));assert(step(q,2047,0)<1.6*inside+1,'no seam: '+step(q,2047,0)+' and '+inside)
}

// ---- The engine on them -----------------------------------------------------
const probe=[[0,0],[2400,-900],[-61000,40500],[208000,144000],[900000,-300000]]
const survey=()=>probe.map(([x,y])=>[m.originalHeight(x,y),m.waterDepth(x,y)]),earth=survey()
const put=(at,a)=>new Uint8Array(m.memory.buffer,at,a.length).set(a),took=(at,n)=>new Uint8Array(m.memory.buffer,at,n).slice()
const kept=[took(m.coast(),isles.coast.length),took(m.climateGrid(),isles.climate.length),took(m.worldFloor(),isles.floor.length)]
const place=(q,[lat,lon])=>{const R=6371000*q.recipe.size,k=Math.PI/180;return [(lon+111.7462)*k*R*Math.cos(33.31*k),(lat-33.31)*k*R]}
for(const q of [isles,forest]){
 const v=q.recipe,spot=P.spot(q)
 put(m.coast(),q.coast);put(m.climateGrid(),q.climate);m.blankLand(6)
 m.worldRecipe(6371000*v.size,P.lifted(v),v.warmth,P.treeOf(v),v.trees,+v.everywhere);put(m.worldFloor(),q.floor)
 const [x,y]=place(q,spot);assert(m.originalHeight(x,y)>0&&m.waterDepth(x,y)===0,v.name+': the landing is dry')
 assert(Math.abs(spot[0])<45,v.name+': the landing is mild')
 // Land and sea stand where the maps, and so the globe, show them.
 let right=0,all=0
 for(let j=200;j<824;j+=39)for(let i=5;i<2048;i+=61){const c=q.coast[j*2048+i];if(c>40&&c<230)continue
  const [a,b]=place(q,[(.5-(j+.5)/1024)*180,((i+.5)/2048-.5)*360]);all++;right+=(c>130)===(m.originalHeight(a,b)>0)}
 assert(all>200&&right/all>.97,v.name+': '+right+' of '+all+' places agree with the globe')
}
{const v=P.plain();m.worldRecipe(6371000,P.lifted(v),v.warmth,P.treeOf(v),v.trees,0)}
m.blankLand(0);[m.coast(),m.climateGrid(),m.worldFloor()].forEach((at,i)=>put(at,kept[i]))
assert.deepEqual(survey(),earth,'the Earth is as it was')
console.log('Built worlds passed')
