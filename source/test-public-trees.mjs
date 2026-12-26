// Exercise the actual civic planners, axe controller and timber journal
// together. A tree picked in the guide must be the same one we can cut.
import {stumpNear} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,cut,frame,restore,wasm as m,c,data} from './timber-fixture.mjs'
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const plants=[]
const engine=Object.create(m,{groundsTree:{value:(x,y,h,species)=>{
 plants.push({x,y,h,species})
 return m.groundsTree(x,y,h,species)
}}})
function mount(){
 plants.length=0
 const plan=Function('$',source+';return civic')(()=>({}))
 plan.install(engine,[])
 return plan
}
const plan=mount(),[park,city,pine]=plan.places
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
const guide=(p)=>{
 const a=new Float32Array(m.memory.buffer,m.guideScan(2,p.species,p.x,p.y,0,1,1),5)
 return a[0]>0&&Math.hypot(a[1]-p.x,a[2]-p.y)<.01
}
function target(x,y){
 if(!m.findTree(x,y,0,m.terrainLevel(x,y),0))return
 return {x:c[162],y:c[163],h:c[164]}
}
let living=0
for(const p of plants){
 const t=target(p.x,p.y-1.78)
 assert(t&&distance(t,p)<.01,'axe misses planned tree '+JSON.stringify(p))
 assert(m.treeNear(p.x,p.y,.14),'trunk collision missing')
 // Standing deadwood still yields timber, but no longer counts as live flora.
 if(guide(p))living++
}
const addresses=plants.map(p=>[p.x,p.y,p.species])
assert(addresses.length>300&&living>plants.length*.9)
assert.equal(addresses.length,new Set(addresses.map(([x,y])=>Math.floor(x)+','+Math.floor(y))).size)
const nearest=p=>plants.filter(guide).reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)
const old=target(pine.x-43.4,pine.y-13)
assert(old&&distance(old,pine)<65,'missing old zoo approach tree')
const samples=[old,nearest(park),nearest(city)]
const journal=()=>JSON.parse(data.get('pg10:solo')||'[]').filter(op=>op[4]===61)
for(const [i,p] of samples.entries()){
 game.at(p.x,p.y-2.1)
 const tree=game.kit.target
 assert(tree&&distance(p,tree)<.01,'missed axe target '+[i,p.x,p.y])
 assert(tree.need>0)
 for(let j=0;j<tree.need;j++){
  assert(cut(),'chop did not land')
  frame(.25);frame(.32)
 }
 frame(5)
 assert(!m.treeNear(p.x,p.y,.14),'collision survived felling')
 assert.equal(journal().length,i+1)
 if(p.species!==undefined)assert(!guide(p),'guide still targets cut plant')
}
const saved=new Map(data)
m.resetWorld()
restore(saved)
mount()
assert.deepEqual(plants.map(p=>[p.x,p.y,p.species]),addresses)
assert.equal(journal().length,samples.length)
for(const p of samples){
 assert(!m.treeNear(p.x,p.y,.14),'standing tree reappeared on load')
 assert(stumpNear(m,p.x,p.y-2.1,m.terrainLevel(p.x,p.y-2.1)),'missing saved stump')
 if(p.species!==undefined)assert(!guide(p),'guide resurrected saved stump')
}
console.log(plants.length+' trees share collision and axe sites, '+living+' living sites tracked by the guide. Pinecrest Zoo, Wildhaven and Juniper felling journal replay passed.')
