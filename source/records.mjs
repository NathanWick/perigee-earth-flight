// The built-in animals as records: public/casts/*.json, the same files the
// database is filled from (docs/casts.md). Everything that is known about a
// kind of animal is written there once. ecology.mjs and natures.mjs work out
// the tables of the engine and the page from it.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
export const sets=['mammals','birds','sealife','reptiles','insects']
const read=path=>readFileSync(new URL('../public/'+path,import.meta.url),'utf8')
for(const [n,made] of [['effects','effects'],['weighing','weighing'],['game-check','gameCheck'],['cast-body','castBody'],['cast-skills','castSkills'],['cast-check','castCheck'],['animal-kinds','animalKinds']])if(!globalThis[made])(0,eval)(read(n+'.js'))
// One record for each name, in the order of the engine's type numbers.
export function records(species){
 const found=new Map()
 for(const id of sets){
  const cast=JSON.parse(read('casts/'+id+'.json')),wrong=castCheck.check(cast)
  assert(!wrong.length,'public/casts/'+id+'.json\n'+wrong.join('\n'))
  for(const t of cast.things)if(t.wild){assert(!found.has(t.wild),t.wild+' has two records');found.set(t.wild,castCheck.own(cast,t.id))}
 }
 return species.map(name=>{
  const t=found.get(name)
  assert(t?.life,name+' needs a record with a life in public/casts/')
  return t
 })
}
