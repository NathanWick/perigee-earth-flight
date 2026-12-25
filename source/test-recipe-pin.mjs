// A pinned recipe: what is missing is counted for every recipe there is, and
// every good a recipe can ask for leads somewhere, in the real engine.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
Function(['kinds','makings'].map(f=>read('public/'+f+'.js','utf8')).join('\n'))()
const {goods,recipes,sources,campfire}=makings
// Every good can be come by, or is at least sold, and the list says how.
for(const k in goods)assert(sources(k).length||goods[k].worth,k+' comes from nowhere')
assert.deepEqual(sources('log').map(w=>w.kind),['tree']);assert.deepEqual(sources('kindling').map(w=>w.kind),['bush'])
assert.deepEqual(sources('stone').map(w=>w.kind),['rock']);assert.deepEqual(sources('iron'),[{ore:1}])
assert.deepEqual(sources('soil'),[{ground:['Grass','Soil']}]);assert.equal(sources('torches')[0].recipe.key,'torches')
assert.deepEqual(sources('Ruby'),[{found:['rock','river']}])

const pack={},drops={},saved=new Map(),arrows=[],notes=[]
const stub=()=>({children:[],dataset:{},hidden:true,append(...c){this.children.push(...c)},replaceChildren(...c){this.children=c}})
const env={m,gems:Object.keys(goods).filter(k=>goods[k].found),s:{walk:true,feet:NaN,body:0,h:2},place:[0,0],pack,drops,notes,
 $:stub,document:{createElement:stub,body:{classList:{contains:()=>false}}},
 playerSettings:{get:k=>saved.get(k)??null,set:(k,v)=>saved.set(k,v)},
 kit:{has:k=>goods[k]?.kept?goods[k].kept.count():pack[k]||0,lying:k=>drops[k],open(){},
  recipe:key=>key==='campfire'?{key,name:'Campfire',ways:campfire}:(r=>r&&{key,name:r.name,ways:[r.needs]})(recipes.find(r=>r.key===key))}}
Object.assign(globalThis,{groundId:0,wayArrow:{draw:(p,rows)=>arrows.push(rows[0]),away:d=>Math.round(d)+' m'}})
globalThis.now=0
const run=()=>Function('env',`const {m,s,place,$,document,playerSettings,notes}=env
 let started=true,paused=false,hidden=false,panel='',mobileDisplay=false
 const performance={now:()=>globalThis.now},notify=t=>notes.push(t),fieldcraft={pinning:env.kit,goods:env.pack,guideGem:(i,j)=>env.gems[Math.abs(Math.imul(i,7919)^Math.imul(j,104729))%env.gems.length]}
 const alpine={hydro:()=>m,local:()=>place,belowRock:()=>false},dist=(p,x,y)=>Math.hypot(p.x-x,p.y-y)
 ${read('public/field-guide.js','utf8').split('globalThis.fieldGuide=')[0]}
 const scans=new Map();let turn=0
 ${/ function survey\([\s\S]*?\n \}\n/.exec(read('public/field-guide.js','utf8'))[0]}
 ${/ const underground=[\s\S]*?\n function seek[\s\S]*?\n \}\n/.exec(read('public/field-guide.js','utf8'))[0]}
 globalThis.fieldGuide={seek}
 ${read('public/recipe-pin.js','utf8')}
 return globalThis.recipePin`)(env)
let pin=run()
const card=()=>pin.state
// Look until the search has settled, as it does over a second or two of play.
function settle(){for(let i=0;i<4000;i++){globalThis.now+=160;pin.frame({});if(card().target||!card().rows.some(r=>r.has<r.n))return card();if(i>400&&!card().target&&i>3000)return card()}return card()}

// Nothing pinned costs nothing and shows nothing.
pin.frame({});assert.equal(arrows.length,0)
// What a repair takes depends on the tool in hand (test-tool-care.mjs).
for(const r of [...recipes.filter(r=>!r.care?.mend),{key:'campfire',needs:campfire.at(-1)}]){
 for(const k in pack)delete pack[k]
 assert(pin.toggle(r.key));assert(pin.is(r.key));assert.equal(saved.get('pinnedRecipe'),r.key)
 const {rows,target,arrow}=settle()
 assert(rows.length,r.key+' lists what it needs')
 assert(target&&arrow,r.key+' has an arrow')
 assert.equal(pin.ready,'')
 for(const k in r.needs)pack[k]=r.needs[k]
 globalThis.now+=200;pin.frame({})
 assert.equal(pin.ready,r.key);assert(!card().arrow,'no arrow once all is there')
 pin.made('another');assert(pin.is(r.key));pin.made(r.key);assert.equal(pin.key,'')
}
for(const k in pack)delete pack[k]
// Coins lie nowhere, so with only those missing there is no arrow.
pin.toggle('pickDiamond');Object.assign(pack,{iron:4,Diamond:3,coins:10});globalThis.now+=200;pin.frame({})
assert(!card().arrow);assert.equal(pin.ready,'');pack.coins=200;globalThis.now+=200;pin.frame({});assert.equal(pin.ready,'pickDiamond')
pin.toggle('pickDiamond');for(const k in pack)delete pack[k]
// The arrow leads to a tree that stands there, and to the next one when felled.
pin.toggle('axe');let t=settle().target
assert(m.treeNear(...t.at,.1),'a real tree');assert.equal(card().arrow.at()[2],m.elevation(...t.at))
let nearest=Infinity;for(let r=.5;r<t.d-1.5;r+=1)for(let a=0;a<6.28;a+=.5/r)if(m.treeNear(r*Math.sin(a),r*Math.cos(a),.05))nearest=Math.min(nearest,r)
assert.equal(nearest,Infinity,'nothing nearer than '+t.d)
// Logs on the ground come first when they are closer. The campfire takes the
// price that is nearest to being paid.
drops.log=[t.d/2,0];globalThis.now+=200;pin.frame({});assert.equal(card().target.says,'Pick it up');delete drops.log
pack.log=2;pin.toggle('campfire');settle();assert.deepEqual(card().rows.map(r=>r.k),['log','kindling']);assert.equal(card().target.says,'Clear a bush')
// It is still pinned after a reload, and a recipe that is gone does no harm.
pin=run();assert.equal(pin.key,'campfire')
saved.set('pinnedRecipe','gone');pin=run();pin.frame({});assert.equal(pin.ready,'')

// A game changes its recipes and nothing else: any good works.
const sword=recipes.find(r=>r.key==='sword'),told={}
for(const k in pack)delete pack[k]
saved.clear();pin=run()
for(const k in goods){
 sword.needs={[k]:2};pin.toggle('sword')
 const start=Date.now(),{target}=settle();told[k]=target?target.says+' '+Math.round(target.d)+' m, '+(Date.now()-start)+' ms':'none'
 pin.toggle('sword')
}
console.log(told)
for(const k of ['log','kindling','stone','torches','copper','iron','quartz','soil'])assert.notEqual(told[k],'none',k)
assert(told.torches.startsWith('Fell a tree'),'torches are made of logs')
// A single ore on a loose rock counts too, and is the ore it says.
const near=[];for(let type=2;type<5;type++)for(let start=0;start<4096;start+=128){const p=m.guideScan(3,type,0,0,start,128,200),a=new Float32Array(m.memory.buffer,p,1+4*new Float32Array(m.memory.buffer,p,1)[0]);for(let i=1;i<a.length;i+=4){assert.equal(m.rockOre(a[i+2],a[i+3],0),type-1);near.push(type)}}
assert(new Set(near).size===3);console.log(near.length+' single ores within 100 m')
console.log('Every recipe can be pinned and leads somewhere')
