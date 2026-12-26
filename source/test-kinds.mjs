// One list says what things are and what they are made of (public/kinds.js),
// and one table what each animal's body can do (source/ecology.mjs). Names and
// number ranges decide nothing.
import assert from 'node:assert/strict'
import {readdirSync,readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const {civic,collapse,at}=cityFixture(),{city}=civic,{materials,list,street,loose}=globalThis.kinds
// Everything on a street is a kind, and the rows are complete.
const seen=new Map()
for(let j=0;j<city.rows;j++)for(let i=0;i<city.columns;i++)for(const t of city.things(i,j))seen.has(t.what)||seen.set(t.what,t)
assert.deepEqual([...seen.keys()].sort(),street.map((k,n)=>n).filter(Boolean))
for(const k of street.slice(1)){assert(k.thick>0&&['axe','pick'].includes(k.tool)&&materials[k.material].noise,k.id);assert(!k.post||k.breaks==='over',k.id+' is a post that cannot fall')}
for(const k of loose.slice(1))assert(k.high>0&&(k.kg>0||k.heft>0||k.id==='pebble'),k.id)
assert.equal(loose.length,16)
// A row alone changes a thing: a bench of stone that takes five blows of a pickaxe.
{
 const k=list.bench,old={...k},t=seen.get(k.street),hit=()=>({thing:{...t},point:[t.cx,t.cy,t.low+.4],dir:[0,1]}),now=()=>city.things(Math.floor((t.x+.5-city.west)/city.pitch[0]),Math.floor((t.y+.5-city.south)/city.pitch[1])).find(q=>q.x===t.x&&q.y===t.y)
 at(t.cx,t.cy-2,0,city.grade)
 Object.assign(k,{name:'Stone seat',material:'stone',thick:25})
 assert.equal(collapse.title(hit()),'Stone seat')
 for(let i=0;i<5;i++){assert(now().state<0,'gave way early');collapse.strike(hit(),things.hit('pick'),true)}
 assert(now().state>=0);Object.assign(k,old)
}
// Animals. The same body can do the same things, whatever it is called.
const {species,lives}=Function(read('public/wild.js','utf8')+read('public/lives.js','utf8')+';return {species,lives:lifeProfiles}')()
const of=n=>lives[species.indexOf(n)]
const builds=['bird','insect','crawler','shell','dragon','beast','swimmer','bear']
for(const [i,p] of lives.entries()){
 assert(builds.includes(p.build)&&p.hp>0&&p.bite>0&&p.tame>0,species[i]);assert(!p.fly||['free','short'].includes(p.fly),species[i])
 assert.equal(p.build==='bird',p.family==='Birds',species[i]);assert.equal(p.build==='swimmer',p.habitatType==='aquatic'&&p.build!=='shell'&&p.family!=='Amphibians',species[i])
}
assert.deepEqual(species.filter((n,i)=>lives[i].build==='bear'),['Brown bear','Polar bear','Black bear'],'a bearded dragon is no bear')
assert.equal(of('Seven-spot ladybird').build,'insect','a ladybird is no bird');assert(of('Seven-spot ladybird').hp<of('Starling').hp)
for(const n of ['King cobra','Green anaconda','Komodo dragon','Corn snake','Crocodile'])assert.equal(of(n).build,'crawler',n)
assert(!of('Emperor penguin').fly);assert.equal(of('Peacock').fly,'short');assert.equal(of('Blue morpho').fly,'free')
assert.equal(species.filter((n,i)=>lives[i].pet).length,7)
// Nobody goes back to guessing from a name.
for(const f of readdirSync('public').filter(f=>f.endsWith('.js')&&!f.includes('.min.')))assert(!/\/i\.test\((name|species\[)/.test(read('public/'+f,'utf8')),f+' reads an ability from a name')
console.log(street.length-1+' street things, '+(loose.length-1)+' loose ones and '+species.length+' animals come from their rows')
