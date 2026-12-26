// Every creature tells players about itself: the built-in animals, those of
// other worlds, and whatever a cast adds. The card shows one after the other.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
import '../public/cast-body.js'
import '../public/cast-skills.js'
import '../public/cast-check.js'
const text=read('public/wild.js','utf8'),{species}=Function(text+';return {species}')(),files=['mammals','birds','sealife','reptiles','insects']
const cast=id=>JSON.parse(read('public/casts/'+id+'.json','utf8')),all=files.flatMap(id=>cast(id).things.filter(t=>!t.abstract))
for(const id of [...files,'dinosaurs']){assert.deepEqual(castCheck.check(cast(id)),[],id);assert.deepEqual(castCheck.missing(cast(id)),[],id)}
// Each animal in the game, by the name the game uses, exactly once.
const elsewhere=[...text.matchAll(/'(Martian [a-z ]+|Aurora runner|Moon tuft)'/g)].map(m=>m[1])
assert.deepEqual(all.map(t=>t.wild).sort(),[...species,...elsewhere].sort(),'an animal without lore, or lore without an animal')
for(const t of all){
 assert.equal(t.name,t.wild);assert.equal(!t.lore.latin,/^(Legend|Alien)/.test(t.lore.group),t.name+' needs a scientific name')
 for(const [k,v] of Object.entries(t.lore)){assert.equal(v,v.trim());assert(!/[—–]/.test(v),t.name+': '+k);if(!['group','latin'].includes(k))assert.match(v,/^[A-Z].*[.]$/s,t.name+': '+k)}
}
assert.equal(new Set(all.map(t=>t.lore.special)).size,all.length,'something special of its own')
// A new creature is refused without it, and a type can give part of it.
const dog={id:'dog',name:'Dog',is:'animal',abstract:true,lore:{group:'Mammal, dog family',eats:'Meat.',lives:'With people.'}},own={id:'poodle',name:'Poodle',is:'dog',wild:'Corgi',lore:{spot:'Curly.',special:'It swims.'}}
const pack=(...things)=>({name:'Dogs',things})
assert.deepEqual(castCheck.missing(pack(dog,own)),[]);assert.equal(castCheck.whole(pack(dog,own),'poodle').lore.eats,'Meat.')
{const {lore:_,...bare}=own;assert.match(castCheck.missing(pack(dog,bare))[0],/lore\.spot: is missing/)}
assert.match(castCheck.check(pack(dog,{...own,lore:{smell:'x'}}))[0],/unknown field smell/);assert.match(castCheck.check(pack(dog,{...own,lore:{spot:'x'.repeat(161)}}))[0],/at most 160/)
assert.match(castCheck.check(pack(dog,{...own,body:{}})).join(),/without a body/)
// The card: read once, in turn, hidden behind a menu, and gone after a while.
const made=[],element=tag=>{const e={tag,children:[],hidden:false,append(...q){this.children.push(...q)},replaceChildren(...q){this.children=q},setAttribute(){},get text(){return (this.textContent||'')+this.children.map(c=>c.text??c).join(' ')}};made.push(e);return e}
let asked=0,heard,at=0
const world={document:{hidden:false,createElement:element,getElementById:()=>element('hud')},signals:{on:(n,f)=>{heard=f}},fetch:async url=>{asked++;return {ok:true,json:async()=>JSON.parse(read('public/'+url.slice(2),'utf8'))}},games:null}
const play=Function('world','globalThis','document','fetch','setInterval','alpine','let started=true,paused=false,panel="",s={};'+read('public/lore.js','utf8')+';return {lore:globalThis.lore,menu:v=>{panel=v}}')(world,world,world.document,world.fetch,()=>0,{local:()=>[0,0]})
const {lore}=play,panel=()=>made.find(e=>e.id==='loreCard'),run=n=>{for(let i=0;i<2*n;i++)lore.step(at+=500)}
assert.equal(lore.get('Corgi'),null);heard({species:'Corgi'});heard({species:'Nobody'});heard({species:'Dragon'});await lore.load();await new Promise(r=>setTimeout(r))
assert.equal(asked,5,'read once');run(1);assert.equal(lore.open.name,'Corgi');assert.match(panel().text,/nipping at their heels/);assert.match(panel().text,/Canis familiaris/)
play.menu('x');run(1);assert(panel().hidden);play.menu('');run(1);assert(!panel().hidden)
run(12);assert.equal(lore.open.name,'Dragon');run(20);assert.equal(lore.open,null);assert(panel().hidden)
// Many at once: those whose turn comes too late are left to the field guide.
for(const species of ['Elk','Eagle','Hare','Bison','Red fox'])heard({species});await new Promise(r=>setTimeout(r))
{const seen=new Set;for(let i=0;i<70;i++){run(1);if(lore.open)seen.add(lore.open.name)};assert.deepEqual([...seen],['Elk','Eagle','Hare']);assert.equal(lore.waiting,0)}
world.games={cast:{actors:[{def:{name:'Stegosaurus',lore:castCheck.whole(cast('dinosaurs'),'plated').lore},p:[3,4,0]},{def:{name:'Far',lore:{group:'x'}},p:[90,0,0]}]}}
run(2);assert.equal(lore.open.name,'Stegosaurus');run(30);assert.equal(lore.open,null,'met once')
assert.match(lore.words('Panther chameleon'),/Madagascar/)
console.log('Lore of '+all.length+' animals, the rule for new ones and the card passed')
