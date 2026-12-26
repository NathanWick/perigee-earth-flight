// New characters and objects are records in the database (docs/casts.md), not
// code. This fails when one more is written into the engine or its scripts.
// The ones that were there before are listed in known-one-offs.json and leave
// it as they move over. `--write` rewrites the list, and only removes names.
import {readFileSync as read,readdirSync as list,writeFileSync as write} from 'node:fs'
import {species} from '../worker/species.js'
const at=new URL('.',import.meta.url).pathname,where=at+'known-one-offs.json'
const uses=(dir,test,types)=>list(at+dir).filter(f=>types.test(f)&&test.test(read(at+dir+f,'utf8')))
const everyone=Function(read(at+'../public/characters.js','utf8')+'\nreturn characters')().list
const now={
 animalFiles:list(at+'fauna').filter(f=>f.endsWith('.h')).map(f=>f.slice(0,-2)),
 animals:species(read(at+'../public/wild.js','utf8')),
 looks:globalThis.gameCheck.looks,
 people:[...new Set(everyone.map(c=>c.name))],
 bodiesInCode:uses('./',/\bPlan [a-z]\w*(=|\{|;)/,/\.(h|cpp)$/),
 // Health is taken by things.harm, or by harm in game-cast.js, and gravity is
 // asked for (docs/object-architecture.md).
 takesHealth:uses('../public/',/\.hp\s*(-=|=\s*Math\.max\(0)/,/\.js$/),
 ownGravity:uses('../public/',/\b9\.81\b/,/\.js$/),
 scriptedMinds:uses('../public/',/\bmind\s*\(\s*\w+\s*,\s*dt\s*\)\s*\{|\bfunction \w*(brain|think|mind)\w*\(/i,/\.js$/)}
let known;try{known=JSON.parse(read(where,'utf8'))}catch{known=now}
const added=Object.entries(now).flatMap(([k,v])=>v.filter(n=>!known[k]?.includes(n)).map(n=>k+': '+n))
if(added.length){
 console.error('These are written into the code:\n  '+added.join('\n  ')+'\nA new character, object or ability is a record in a cast. It needs no build.\nHealth and gravity have shared functions.\nRead docs/casts.md and docs/object-architecture.md. If this really is a shared system for everybody, add it to source/known-one-offs.json and say why in the pull request.')
 process.exit(1)
}
if(process.argv.includes('--write'))write(where,JSON.stringify(Object.fromEntries(Object.entries(now).map(([k,v])=>[k,[...v].sort()])),null,1)+'\n')
console.log('No new character or object in the code: '+Object.entries(now).map(([k,v])=>v.length+' '+k).join(', '))
