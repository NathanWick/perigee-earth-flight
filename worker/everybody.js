// The built-in animals as everybody meets them, at /api/casts/everybody: one
// cast of changes that every page reads once when it starts. Only the owner's
// key writes it, the secret ANIMALS_KEY in Cloudflare (docs/cloudflare.md). Every
// version is kept for a while, so one step back is always possible. Saves are
// never touched. docs/casts.md explains how to use it.
import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
import '../public/cast-check.js'
import '../public/built-world.js'
import '../public/animal-kinds.js'
import {reply,no,hash} from './public-games.js'
const {castCheck,animalKinds}=globalThis
export const keeps=30,fresh=30000
// Works the animals out with these changes, as the game will, and says what does
// not fit. It costs a few milliseconds, so it comes after every other check.
export function rehearsal(species,wild,reserves,casts){
 const wildlife=JSON.parse(/^const wildlife=(\[\[.*\]\])$/m.exec(wild)[1])
 const places=[...reserves.matchAll(/^ \['([^']+)'/gm)].map(m=>[m[1]])
 let kinds
 return changes=>{
  if(!kinds){
   const found=new Map()
   for(const text of casts){const cast=JSON.parse(text);for(const t of cast.things)if(t.wild)found.set(t.wild,castCheck.own(cast,t.id))}
   kinds=species.map(n=>found.get(n))
  }
  try{
   const all=animalKinds.edit(kinds,species,changes)
   animalKinds.driven(animalKinds.profilesOf(all,species,wildlife,places),all,species)
   return []
  }catch(e){return ['cast: '+e.message]}
 }
}
let latest=null
export const forgetEverybody=()=>{latest=null}
const newest='SELECT stamp,name,changes,data FROM cast_everybody WHERE stamp=(SELECT max(stamp) FROM cast_everybody)'
const show=r=>({cast:r?.data?JSON.parse(r.data):null,changed:r?new Date(r.stamp).toISOString():null})
// What every page asks for. Each server remembers the answer for half a minute.
export async function standing(db,ready,now){
 if(latest&&now-latest.at<fresh&&now>=latest.at)return reply(latest.said)
 const ask=async()=>(await db.prepare(newest).bind().run()).results[0]
 // The table is only missing the very first time.
 let row;try{row=await ask()}catch{await ready();row=await ask()}
 latest={at:now,said:show(row)}
 return reply(latest.said)
}
export async function everybody({req,env,act,read,refused,now,all,who,within}){
 const secret=String(env.ANIMALS_KEY||'').trim(),method=req.method
 if(secret.length<20)return no(503,'No key has been set for this yet. The owner sets ANIMALS_KEY in Cloudflare, at least 20 characters.')
 const given=/^Bearer\s+(.+)$/i.exec(req.headers.get('authorization')||'')?.[1].trim()||''
 if(await hash(given)!==await hash(secret)){
  if(!await within('animals:wrong:'+who+':'+Math.floor(now/3600000),10))return no(429,'Too many wrong keys. Try again in an hour.')
  return no(403,'Only the owner can change the animals for everybody, with the key as Authorization: Bearer KEY. Anybody can add a cast of changes of their own.')
 }
 const say=async()=>{latest=null;return reply({...show((await all(newest))[0]),reaches:'every page that is opened or reloaded from about half a minute from now'})}
 // Later than the one before, also when two arrive in the same moment.
 const write=async(name,n,data)=>{
  await all('INSERT INTO cast_everybody(stamp,name,changes,data) VALUES(max(?,coalesce((SELECT max(stamp)+1 FROM cast_everybody),0)),?,?,?)',now,name,n,data)
  await all('DELETE FROM cast_everybody WHERE stamp NOT IN (SELECT stamp FROM cast_everybody WHERE stamp>0 ORDER BY stamp DESC LIMIT ?)',keeps)
  return say()
 }
 if(method==='GET'&&act==='versions')return reply({versions:(await all('SELECT stamp,name,changes FROM cast_everybody WHERE stamp>0 ORDER BY stamp DESC')).map(r=>({at:new Date(r.stamp).toISOString(),name:r.name,changes:r.changes}))})
 if(method==='POST'&&act==='undo'){await all('DELETE FROM cast_everybody WHERE stamp=(SELECT max(stamp) FROM cast_everybody)');return say()}
 if(method==='DELETE'&&!act)return write('As they ship',0,'')
 if(method!=='PUT'||act)return no(404,'Use GET, PUT or DELETE here, POST on /undo, or GET on /versions.')
 const {cast,problems}=read()
 if(!problems.length)for(const [i,t] of cast.things.entries())if(t.kind!=='change'||!t.wild)problems.push('cast.things['+i+']: only "change" to a built-in animal can stand here')
 if(problems.length)return refused(problems)
 return write(cast.name,cast.things.length,JSON.stringify(cast))
}
