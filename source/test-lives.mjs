// How the built-in animals live comes from their records, and who eats whom
// from broad groups and weight. No species is ever named as prey.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {records,sets} from './records.mjs'
const [species,profiles]=Function(read('public/wild.js','utf8')+read('public/lives.js','utf8')+';return [species,lifeProfiles]')()
const kinds=records(species),at=name=>{const i=species.indexOf(name);assert(i>=0,name);return i},prey=name=>profiles[at(name)].prey.map(i=>species[i])
assert.equal(kinds.length,profiles.length)
let pairs=0
for(const [i,p] of profiles.entries()){
 const k=kinds[i];pairs+=p.prey.length
 for(const n of p.prey){
  const q=kinds[n]
  assert(k.hunts.includes(q.group),species[i]+' hunts '+species[n]+' outside its groups')
  assert(n!==i&&!profiles[n].prey.includes(i),species[i]+' and '+species[n]+' hunt each other')
  assert(profiles[n].predators.includes(i))
 }
 if(k.hunts)assert(p.prey.length,species[i]+' hunts and finds nothing')
 if(!k.group)assert.equal(p.predators.length,0,species[i])
}
// What everybody knows must follow from the groups.
for(const [hunter,yes,no] of [['Grey wolf',['Red deer','Elk','Hare'],['Elephant','Butterfly','Orca']],['Lion',['Zebra'],['Elephant','Seven-spot ladybird']],['Tabby cat',['Starling'],['Red deer','Flamingo']]]){
 const all=prey(hunter);for(const n of yes)assert(all.includes(n),hunter+' leaves '+n+' alone');for(const n of no)assert(!all.includes(n),hunter+' hunts '+n)
}
assert.equal(profiles[at('Unicorn')].predators.length,0)
// Dogs share what is written once in their type.
const mammals=JSON.parse(read('public/casts/mammals.json','utf8')),corgi=mammals.things.find(t=>t.wild==='Corgi')
assert.equal(corgi.is,'dog');assert.equal(corgi.life.diet,undefined);assert.equal(kinds[at('Corgi')].life.diet,'forage')
for(const id of sets)assert(JSON.stringify(JSON.parse(read('public/casts/'+id+'.json','utf8'))).length<castCheck.limits.cast)
// A slip is refused before it reaches the engine.
const say=life=>castCheck.check({name:'Test',things:[{id:'a',name:'Aa',is:'animal',wild:'Corgi',life}]}).join()
assert.equal(say({walk:1,run:4,foot:{shape:'dog',cm:5}}),'')
for(const [life,why] of [[{paws:4},/unknown field paws/],[{form:'gang'},/must be one of solo/],[{party:[5,2]},/fewest, most/],[{run:900},/from 0.02 to 20/],[{quarry:[4,1]},/lightest, heaviest/],[{foot:{shape:'dog'}},/needs cm/],[{horn:['spike',1,1]},/must be \[kind/],[7,/must be an object/]])assert.match(say(life),why)
console.log(species.length+' animals live by their records, with '+pairs+' pairs of hunter and prey')
