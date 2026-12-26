// Saturday Corners: the ground, streets, houses, trees, snow, people and
// critters, and the choice of land in worlds that already have builds.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8')
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','farmland','townland','characters','townsfolk','commons'].map(file).join('\n;')
const load=vault=>{globalThis.worldVault=vault;return Function('$',source+';return {civic,farmland,townland,characters,species}')(()=>({}))}
const {civic,townland,characters,species}=load()
m.seedPark()
// The village, the zoo, the farms' hillside and the city's edge.
const elsewhere=[[0,0],[30,40],[280,-76],[-2100,-2300],[-3000,-3300],[-2560,-2410],[-2250,-2690]]
const before=elsewhere.map(p=>m.terrainLevel(...p))
let sections=0
const mesh=Object.create(m,{groundsMember:{value:(...a)=>sections=m.groundsMember(...a)}})
civic.install(mesh,[])
const {lot,towns,half}=townland,at=(u,v)=>[lot.x+v,lot.y+u]
assert.equal(lot,townland.lots[0])
assert(sections<96000,'space for later places '+sections)
elsewhere.forEach((p,i)=>i===4||assert.equal(m.terrainLevel(...p),before[i],'unchanged ground '+p))

// Every street can be walked from end to end, and nothing blocks it.
function walk(a,b,what){
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.5);let last
 for(let i=0;i<=n;i++){
  const [x,y]=at(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n),z=m.terrainLevel(x,y),foot=m.footing(x,y,z+.5)
  assert(Math.abs(foot-z)<.25&&m.ceiling(x,y,z+.3)>z+2,what+' is clear at '+i/2)
  if(last!=null)assert(Math.abs(z-last)<.35,what+' is gentle at '+i/2+' '+(z-last))
  last=z
 }
}
for(const s of [-1,1]){walk([s*18,0],[s*170,0],'avenue');walk([0,s*18],[0,s*170],'avenue');for(const t of [-1,1])walk([s*96,t*4],[s*96,t*166],'street')}

const c=new Float32Array(m.memory.buffer,m.config(),256)
const [butter,north,bay,mesa]=towns
// The harbour holds water, and only the harbour.
let wet=0
for(let u=-half;u<half;u+=3)for(let v=-half;v<half;v+=3)if(m.waterDepth(...at(u,v))>.05){wet++;assert(Math.abs(u-bay.u+46)<24&&Math.abs(v-bay.v+14)<49,'water at '+[u,v])}
assert(wet>150,'harbour '+wet)

// Trees are ordinary: found by the axe, solid, and gone once felled.
const found=new Map()
for(let u=-half;u<half;u+=3)for(let v=-half;v<half;v+=3){
 const [x,y]=at(u,v)
 for(const a of [0,1.6,3.1,4.7])if(m.findTree(x,y,a,m.terrainLevel(x,y),0)&&Math.abs(c[162]-lot.x)<half&&Math.abs(c[163]-lot.y)<half)found.set(Math.floor(c[162])+','+Math.floor(c[163]),[c[162],c[163]])
}
assert(found.size>80,'only '+found.size+' trees')
const solid=(x,y)=>{const z=m.terrainLevel(x,y);return m.footing(x,y,z+2)>z+.7||m.ceiling(x,y,z+.02)<z+1.7}
for(const [x,y] of found.values()){
 const z=m.terrainLevel(x,y),u=y-lot.y,v=x-lot.x
 assert(m.waterDepth(x,y)<.01,'a tree in the water '+[u,v])
 for(const [i,j] of [[.9,0],[-.9,0],[0,.9],[0,-.9]])assert(m.footing(x+i,y+j,z+3)<z+2.4,'a tree through a building '+[u.toFixed(),v.toFixed()])
}
{
 const [x,y]=found.values().next().value
 const near=()=>[0,1.6,3.1,4.7].some(a=>m.findTree(x-Math.sin(a)*1.5,y-Math.cos(a)*1.5,a,m.terrainLevel(x,y),0)&&Math.hypot(c[162]-x,c[163]-y)<.1)
 assert(near());m.fell(Math.floor(x),Math.floor(y));assert(m.treeCut(Math.floor(x),Math.floor(y)))
 assert(!near(),'a felled tree is gone')
}

// People live on dry, open ground beside their own street, and are absent
// from a world without the towns.
const folk=characters.list.filter(p=>towns.some(t=>t.name===p.place))
assert(folk.length>=25)
for(const t of towns){const n=folk.filter(p=>p.place===t.name).length;assert(n>=5&&n<=8,t.name+' '+n)}
for(const p of folk){
 assert.equal(townland.name(p.x,p.y),p.place,p.name)
 assert(p.says.length&&p.there())
 assert(m.waterDepth(p.x,p.y)<.01,p.name+' stands in water')
 for(const [i,j] of [[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]])assert(!solid(p.x+i,p.y+j),p.name+' stands in something')
}
assert.equal(new Set(characters.list.map(p=>p.key)).size,characters.list.length,'one number each')

// Critters keep to the lawns, move smoothly and wear their coats.
const seen=new Map()
for(let t=1e5;t<1e5+400;t+=.25)townland.populate(lot.x,lot.y,t,(r,owner)=>{
 assert.equal(owner,-3);assert(species[r.type]&&r.coat>=0&&[r.a,r.phase,r.motion,r.z].every(Number.isFinite))
 const s=seen.get(r)
 if(s){
  assert(Math.hypot(r.x-s[0],r.y-s[1])<1.2,'a jump of '+Math.hypot(r.x-s[0],r.y-s[1]))
  assert(Math.abs(Math.atan2(Math.sin(r.a-s[2]),Math.cos(r.a-s[2])))<1.6,'a sudden turn')
 }
 seen.set(r,[r.x,r.y,r.a])
})
assert.equal(seen.size,townland.pals.length)

// Rooms: the public world and new invites have the towns, older rooms don't.
const key='0123456789abcdef8123456789abcdef',marked=civic.invite(key),spots=[[96,96],[-96,96],[96,-96],[-96,-96],[0,0]],z=k=>{if(k!=null)civic.sync(k);return spots.map(p=>m.terrainLevel(...at(...p)))}
const solo=z()
assert.equal(marked.length,32);assert('0123'.includes(marked[16]));assert(/^[a-f0-9]+$/.test(marked))
assert.equal(townland.inRoom(marked),0)
for(const d of '89abf7cde')assert.equal(townland.inRoom(key.slice(0,16)+d+key.slice(17)),2,'room '+d)
assert(z(key).some((h,i)=>Math.abs(h-solo[i])>1),'an older room keeps its ground');assert(folk.every(p=>!p.there()))
assert.deepEqual(z(marked),solo);assert(folk.every(p=>p.there()));assert.deepEqual(z(''),solo)
assert.equal(townland.structures().length,townland.structures().filter(Boolean).length)

// In the public world, builds older than the towns keep their ground.
const open='6e6d63776f72a0000000000000000001',mine=['x',lot.x+96,lot.y+96,90,4]
civic.sync(open);assert.equal(townland.lot,lot)
assert.equal(civic.heed(open,[],[['y',10,150,40,4]]),false,'a build elsewhere')
assert.equal(civic.heed(open,[],[mine]),true);civic.sync(open);assert.equal(townland.lot,townland.lots[1])
assert.equal(civic.heed(open,[],[mine]),false,'said once');civic.sync(open);assert.equal(townland.lot,townland.lots[1])
assert.equal(civic.heed(open,[],[['z',-3400,-2600,90,4]]),true);civic.sync(open);assert.equal(townland.lot,null)
civic.sync('');assert.equal(townland.lot,lot)
assert.equal(civic.heed(marked,[],[mine]),false,'a newer room is settled')

// A world that already has something here keeps it.
const vault=(row={},values={})=>({current:row,getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,values})
const pick=(log,row)=>{const v=vault(row);const r=load(v).townland.choose(log);assert.equal(v.values['perigee.townLot'],String(r));return r}
assert.equal(pick([]),0)
assert.equal(pick([['a',10,150,2,4]]),0,'a build at the farms')
assert.equal(pick([['a',-2560,-2690,2,4]]),1,'a build in the middle')
assert.equal(pick([['a',-2560,-2690+half+70,2,4]]),1,'a build on the slope')
assert.equal(pick([['a',-2560,-2690,2,4],['b',-3400,-2600,2,4]]),2,'both sites in use')
assert.equal(pick([],{runtime:{garden:{plots:[{x:-2500,y:-2700}]}}}),1,'a garden bed')
assert.equal(load(vault({},{'perigee.townLot':'2'})).townland.choose([]),2,'the first choice stays')
// The second site works too, with its own people.
const other=load(vault({},{'perigee.townLot':'1'}))
other.civic.install(Object.create(m),[])
assert.equal(other.townland.lot,other.townland.lots[1])
assert.equal(other.characters.list.filter(p=>p.there?.()).length,folk.length)
for(const p of other.characters.list.filter(p=>p.there?.()))assert(m.waterDepth(p.x,p.y)<.01&&!solid(p.x,p.y),p.name+' on the second site')
console.log('townland: ok',sections,'sections,',found.size,'trees,',folk.length,'people')
