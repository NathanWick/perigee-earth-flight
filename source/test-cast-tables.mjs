// The tables of characters: what the API stores, refuses and finds, that every
// lookup uses an index, and that a game can only name a cast that is there.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {casts,limits} from '../worker/casts.js'
import {rehearsal,forgetEverybody,keeps} from '../worker/everybody.js'
import {publicGames} from '../worker/public-games.js'
import {species} from '../worker/species.js'
const names=species(read('public/wild.js','utf8')),text=read('public/casts/dinosaurs.json','utf8'),dinosaurs=JSON.parse(text)
const rehearse=rehearsal(names,read('public/wild.js','utf8'),read('public/reserves.js','utf8'),['mammals','birds','sealife','reptiles','insects'].map(n=>read('public/casts/'+n+'.json','utf8')))
const tables=['0004_fix_requests','0007_public_games','0009_casts','0013_everybody'].map(n=>read('drizzle/'+n+'.sql','utf8')).join('\n--> statement-breakpoint\n')
const db=new DatabaseSync(':memory:'),asked=new Set()
const DB={prepare(q){return {bind(...v){return {q,v,run:async()=>{asked.add(q);return {results:db.prepare(q).all(...v)}}}}}},
 async batch(list){db.exec('BEGIN');try{const out=[];for(const q of list)out.push(await q.run());db.exec('COMMIT');return out}catch(e){db.exec('ROLLBACK');throw e}}}
let now=Date.UTC(2027,0,1,8)
const call=api=>async(method,path='',body,{key,ip='10.0.0.1',base=DB,secret}={})=>{
 const at=api===casts?'/api/casts':'/api/games',r=await api(new Request('https://test.local'+at+path,{method,headers:{'cf-connecting-ip':ip,...body!==undefined&&{'content-type':'application/json'},...key&&{authorization:'Bearer '+key}},body:body===undefined?undefined:JSON.stringify(body)}),{DB:base,ANIMALS_KEY:secret},tables,...api===casts?[{dinosaurs:text},now,names,rehearse]:[names,'{}',now])
 return [r.status,r.status===204?null:await r.json()]
}
const ask=call(casts),game=call(publicGames),copy=o=>structuredClone(o),one=q=>db.prepare(q).get()

// Learning and checking need no database.
assert.deepEqual(await ask('POST','/check',{cast:dinosaurs},{base:null}),[200,{fits:true}])
{const change=wild=>({name:'Kind',things:[{id:'kind',name:'Kind lion',kind:'change',wild,life:{run:4}}]});assert.equal((await ask('POST','/check',{cast:change('Lion')},{base:null}))[0],200);const [status,got]=await ask('POST','/check',{cast:change('Lyon')},{base:null});assert.equal(status,400);assert.match(got.problems[0],/there is no animal "Lyon"/)}
{const [,p]=await ask('GET','/parts',undefined,{base:null});assert(p.abilities.lightning&&p.groups.hunter&&p.body.layer&&p.types.animal)}
{const bad=copy(dinosaurs);bad.things[2].code='x';bad.things[3].is='nobody';bad.things[4].about='see spam.com';const [status,got]=await ask('POST','/check',{cast:bad},{base:null});assert.equal(status,400);assert(got.problems.length>=3);assert.match(got.guide,/casts\/guide\.md$/)}

// The casts of the repository are in the tables, once, and stay the original.
{
 const [,got]=await ask('GET','/dinosaurs');assert.deepEqual(got.cast.things,dinosaurs.things);assert(got.ours)
 assert.equal((await ask('PUT','/dinosaurs',{cast:dinosaurs}))[0],403);assert.equal((await ask('DELETE','/dinosaurs'))[0],403)
 for(let i=0;i<9;i++)await ask('POST','/dinosaurs/report',{},{ip:'10.9.0.'+i})
 assert.equal((await ask('GET','/dinosaurs'))[0],200)
 const r=one("SELECT * FROM cast_things WHERE id='raptor'");assert.deepEqual([r.kind,r.type,r.is_a,r.eco_group,r.abstract],['creature','dinosaur','dinosaur','hunter',0])
 assert.equal(one("SELECT part_of FROM cast_things WHERE id='egg'").part_of,'nest');assert.equal(one("SELECT count(*) AS n FROM cast_uses WHERE part='egg'").n,1)
}
// Changes for everybody: open to read, only the owner's key writes, one step back is always possible.
{
 const secret='a key that only the owner has',K={secret,key:secret},at='/everybody',lions=(run,more)=>({cast:{name:'Lions '+run,things:[{id:'lion',name:'Lion',kind:'change',wild:'Lion',life:{run},...more}]}}),now2=async()=>{forgetEverybody();return (await ask('GET',at))[1].cast?.things[0].life.run}
 assert.deepEqual(await ask('GET',at),[200,{cast:null,changed:null}])
 assert.equal((await ask('PUT',at,lions(9)))[0],503,'off until there is a key');assert.equal((await ask('PUT',at,lions(9),{secret:'short',key:'short'}))[0],503)
 for(const key of [undefined,'f'.repeat(32),secret+'x'])for(const [method,path] of [['PUT',''],['DELETE',''],['POST','/undo'],['GET','/versions'],['POST','/report']])assert.equal((await ask(method,at+path,method==='PUT'?lions(9):undefined,{secret,key,ip:'10.6.0.'+method.length+path.length}))[0],403)
 let last;for(let i=0;i<11;i++)[last]=await ask('PUT',at,lions(9),{secret,key:'wrong',ip:'10.5.0.1'});assert.equal(last,429);assert.equal((await ask('PUT',at,lions(9),{...K,ip:'10.5.0.1'}))[0],200,'guessing never locks the owner out')
 assert.equal(await now2(),9);assert.equal((await ask('PUT',at,lions(11),K))[0],200);assert.equal((await ask('GET',at))[1].cast.things[0].life.run,11,'at once where it was written')
 for(const [bad,why] of [[lions(99),/0.02 to 20/],[lions(9,{hunts:['jelly']}),/Lion needs groups/],[lions(9,{wild:'Lyon'}),/no animal "Lyon"/],[lions(9,{about:'see spam.com'}),/links/],[{cast:dinosaurs},/only "change"/]]){const [status,got]=await ask('PUT',at,bad,K);assert.equal(status,400);assert.match(got.problems.join(),why)}
 assert.equal((await ask('POST',at+'/undo',undefined,K))[1].cast.name,'Lions 9');assert.equal(await now2(),9)
 assert.equal((await ask('DELETE',at,undefined,K))[1].cast,null);assert.equal(await now2(),undefined);await ask('POST',at+'/undo',undefined,K);assert.equal(await now2(),9)
 for(let i=0;i<keeps+3;i++)await ask('PUT',at,lions(5+i/10),K);assert.equal((await ask('GET',at+'/versions',undefined,K))[1].versions.length,keeps)
 while((await ask('POST',at+'/undo',undefined,K))[1].cast);assert.equal(await now2(),undefined);assert.equal((await ask('POST',at+'/undo',undefined,K))[0],200)
 assert(!(await ask('GET'))[1].casts.some(c=>c.id==='everybody'));forgetEverybody()
}
// Lookups by what a thing is.
const ids=async q=>(await ask('GET','/things?'+q))[1].things.map(t=>t.id)
assert.deepEqual(await ids('category=pack'),['raptor']);assert((await ids('type=dinosaur')).includes('plated'));assert.deepEqual((await ids('group=hunter&kind=creature')).sort(),['raptor','tyrannosaur']);assert.deepEqual(await ids('kind=ability'),['tailSweep']);assert.equal((await ask('GET','/things'))[0],400)

// Adding, changing, removing.
const mine=copy(dinosaurs);mine.name='My dinosaurs'
const [status,made]=await ask('POST','',{cast:mine,author:'Test'});assert.equal(status,201)
assert.equal((await ask('GET'))[1].casts.length,2)
assert.equal((await ask('PUT','/'+made.id,{cast:mine}))[0],403)
mine.things=mine.things.filter(t=>!['egg','nest'].includes(t.id));assert.equal((await ask('PUT','/'+made.id,{cast:mine},{key:made.key}))[0],200)
assert.equal(one("SELECT count(*) AS n FROM cast_things WHERE cast_id='"+made.id+"'").n,mine.things.length,'what was taken out is gone from the tables');assert.equal(one("SELECT count(*) AS n FROM cast_uses WHERE cast_id='"+made.id+"' AND part='egg'").n,0)

// A game names a cast. It must be there, and so must whoever it uses.
const play=(cast,look)=>({name:'Raptor run',note:'Keep away',intro:'Run!',cast,minutes:2,solo:true,vars:{score:0},scene:{kinds:{a:{name:'Hunter',look}},place:[{kind:'a',ring:[20,30]}]},show:[['Score','{score}']],modes:[{id:'m',name:'Go',note:'Now'}],results:[{title:'Done',text:'Well run'}]})
const [,ours]=await game('POST','',{game:play(made.id,'raptor')});assert(ours.key,JSON.stringify(ours))
assert.match((await game('POST','',{game:play('nobody','raptor')}))[1].problems[0],/no cast/);assert.match((await game('POST','',{game:play('dinosaurs','unicorn2')}))[1].problems[0],/one of its cast/)
assert.equal((await game('POST','',{game:play('dinosaurs','dinosaur')}))[0],400,'a type is nobody')
assert.deepEqual((await ask('GET','/'+made.id))[1].games,[ours.id])
assert.equal((await game('DELETE','/'+ours.id,undefined,{key:ours.key}))[0],200);assert.deepEqual((await ask('GET','/'+made.id))[1].games,[])
// Four reports hide it, from games too.
for(let i=0;i<4;i++)await ask('POST','/'+made.id+'/report',{},{ip:'10.8.0.'+i})
assert.equal((await ask('GET','/'+made.id))[0],404);assert.match((await game('POST','',{game:play(made.id,'raptor')}))[1].problems[0],/no cast/)
assert.equal((await ask('DELETE','/'+made.id,undefined,{key:made.key}))[0],200)
for(const t of ['cast_things','cast_categories','cast_uses'])assert.equal(one('SELECT count(*) AS n FROM '+t+" WHERE cast_id='"+made.id+"'").n,0)
{let last;for(let i=0;i<=limits.perHour;i++)[last]=await ask('POST','',{cast:mine},{ip:'10.7.0.1'});assert.equal(last,429)}

// No lookup reads a whole table. Counting them all, and the owner's review, may.
for(const q of asked)if(/^SELECT/.test(q)&&/cast/.test(q)&&!/count\(|reports>0/.test(q))
 for(const p of db.prepare('EXPLAIN QUERY PLAN '+q).all(...Array((q.match(/\?/g)||[]).length).fill('x')))assert(!/^SCAN/.test(p.detail),p.detail+' in '+q)
console.log('Casts in tables: storing, refusing, finding by index, games and reports passed')
