// Planets made from settings: the record, the maps, and the engine on them. The
// Earth is the same again afterwards.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
globalThis.naturalLand=true
const {m}=await import('./earth-fixture.mjs')
await import('../public/built-world.js')
const P=globalThis.planetMaker,LAND=[1316964742,-1926870051]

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

// ---- Records in a cast, and games on them ------------------------------------
for(const n of ['effects','weighing','game-check','cast-body','cast-skills','cast-check'])await import('../public/'+n+'.js')
{
 const cast={name:'Far places',things:[{id:'wet',name:'Wet world',kind:'world',is:'earth',world:{rain:2,air:2}},{id:'isles',name:'Wet isles',kind:'world',is:'wet',world:{land:.1,sea:1.2}}]}
 assert.deepEqual(castCheck.check(cast),[]);assert.deepEqual(castCheck.missing(cast),[])
 const worlds=castCheck.complete(cast).worlds,v=worlds.get('isles')
 assert.deepEqual([v.name,v.rain,v.land,v.sea,v.air],['Wet isles',2,.1,1.2,2],'a world inherits the settings it does not name')
 const wrong=(world,word,more)=>assert(castCheck.check({name:'Far places',things:[{id:'odd',name:'Odd one',kind:'world',world,...more}]}).some(p=>p.includes(word)),word)
 wrong({rain:9},'from 0 to 2');wrong({swamps:1},'unknown setting swamps');wrong({tree:'glass'},'must be one of');wrong({seed:.5},'whole number');wrong({},'must be earth',{is:'odd'});wrong({},'must be earth',{is:'mars'});wrong([],'must be an object')
 for(const o of P.presets)assert.deepEqual(castCheck.check({name:'Ready-made',things:[o]}),[],o.id+' is a good record')
 const game={id:'far',name:'Far away',note:'A walk',intro:'Look around.',icon:'camp',minutes:5,solo:true,cast:'far1',vars:{score:0},world:{planet:'isles'},show:[['Score','score']],modes:[{id:'walk',name:'Walk',note:'No goal'}],results:[{title:'Done',text:'Well walked.'}]}
 const found=gameCheck.check(game,[],new Set(),new Set(['isles']));assert.deepEqual(found,[])
 assert(gameCheck.check(game,[],new Set(),new Set(['wet'])).some(p=>p.includes('game.world.planet')));assert(gameCheck.check({...game,world:{planet:'isles',blank:'sand'}},[]).some(p=>p.includes('cannot have blank')))
 assert(gameCheck.ownWorld(game),'such a game never runs in a save')
}

// ---- Keeping them ------------------------------------------------------------
// A small stand-in for the browser's database: enough for world-vault.js.
{
 const {webcrypto}=await import('node:crypto'),disks=new Map()
 const later=(q,f)=>{queueMicrotask(()=>{q.result=f();q.onsuccess?.()});return q}
 const indexedDB={open(name){
  const fresh=!disks.has(name);if(fresh)disks.set(name,{})
  const disk=disks.get(name),db={createObjectStore(s){disk[s]=new Map()},transaction(){
   const tx={abort(){tx.dead=true;tx.onabort?.()},objectStore:s=>({get:id=>later({},()=>structuredClone(disk[s].get(id))),getAll:()=>later({},()=>[...disk[s].values()].map(v=>structuredClone(v))),put:v=>void disk[s].set(v.id,structuredClone(v)),delete:id=>void disk[s].delete(id)})}
   setTimeout(()=>{if(!tx.dead)tx.oncomplete?.()},1);return tx}}
  const q={result:db};queueMicrotask(()=>{if(fresh)q.onupgradeneeded?.();q.onsuccess()});return q}}
 const storage=()=>{const all=new Map();return {getItem:k=>all.get(k)??null,setItem:(k,v)=>void all.set(k,String(v)),removeItem:k=>void all.delete(k),key:i=>[...all.keys()][i],get length(){return all.size}}}
 const {openWorldVault,openPlanets,fieldStorage}=Function(read('public/world-vault.js','utf8')+';return {openWorldVault,openPlanets,fieldStorage}')()
 const page={crypto:webcrypto,indexedDB,localStorage:storage(),sessionStorage:storage(),location:{search:''},title:{},first:{},shelf:{}} // A page has elements by such names.
 // An old world on this device, made before planets were kept.
 let home=openWorldVault(page);await home.open();home.setItem('perigee.pack.v1','{"logs":8}');await home.commit({},'Pinecrest')
 const before=JSON.stringify([...disks.get('Perigee.worlds').data])
 const isle=P.clean(P.presets[0]),other=P.clean(P.presets[1])
 const go=async(world,search='')=>{const v=openWorldVault(fieldStorage({...page,builtWorld:world,devWorld:true,location:{search}}));await v.open();return v}
 let v=await go(isle);assert(v.lasting);assert.equal(v.current.name,isle.name)
 v.setItem('perigee.pack.v1','{"logs":3}');await v.commit({},undefined)
 v=await go(isle);assert.equal(v.getItem('perigee.pack.v1'),'{"logs":3}','it is as it was left')
 v=await go({...isle,name:'Renamed'});assert.equal(v.getItem('perigee.pack.v1'),'{"logs":3}','the same settings are the same planet')
 v=await go(other);assert.equal(v.getItem('perigee.pack.v1'),null,'another planet starts empty')
 v=await go(isle,'?world=own&game=far');assert(!v.lasting,'a game keeps nothing');assert.equal(v.getItem('perigee.pack.v1'),null)
 // Neither the list nor the worlds of the Earth know of any of this.
 assert.equal(JSON.stringify([...disks.get('Perigee.worlds').data]),before,'no save was touched')
 home=openWorldVault(page);await home.open();assert.equal((await home.list()).length,1);assert.equal(home.getItem('perigee.pack.v1'),'{"logs":8}')
 const shelf=await openPlanets(page),list=await shelf.list();assert.equal(list.length,2)
 for(const w of list)assert.equal(P.idOf(P.unpack(w.id)),w.id,'the name on the shelf is enough to go there')
 await shelf.forget(list.find(w=>w.id===P.idOf(isle)));assert.equal((await shelf.list()).length,1)
 v=await go(isle);assert.equal(v.getItem('perigee.pack.v1'),null,'forgotten');assert.equal(JSON.stringify([...disks.get('Perigee.worlds').data]),before)
 // Without a database nothing is kept, and the game still runs.
 v=openWorldVault(fieldStorage({...page,indexedDB:undefined,builtWorld:isle}));await v.open();assert(!v.lasting)
}
// Whatever is built on a planet stands on this land. If one of these changes,
// the land of kept planets has moved: don't release.
{
 const lay=o=>{const q=P.maps(P.clean(o));let n=0;for(let k=0;k<q.coast.length;k+=977)n=(Math.imul(n,31)+(q.coast[k]>>4))|0;return n}
 assert.deepEqual([lay(P.presets[0]),lay(P.presets[1])],LAND)
}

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
