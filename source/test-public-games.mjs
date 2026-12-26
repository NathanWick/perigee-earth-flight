// The public list of games: what the API takes and refuses, who may change
// what, its limits, the page and the instructions that go with it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {publicGames,limits,wordsIn} from '../worker/public-games.js'
import {inside,gamesPage,guide} from '../worker/games-page.js'
import {species} from '../worker/species.js'
const names=species(read('public/wild.js','utf8')),sample=read('examples/balloon-game.json','utf8'),balloon=JSON.parse(sample)
const tables=read('drizzle/0004_fix_requests.sql','utf8')+'\n--> statement-breakpoint\n'+read('drizzle/0007_public_games.sql','utf8')
const db=new DatabaseSync(':memory:'),DB={prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}}
const copy=o=>JSON.parse(JSON.stringify(o))
let now=Date.UTC(2027,0,1,8)
async function ask(method,path='',body,{key,ip='10.0.0.1',type='application/json',base=DB}={}){
 const r=await publicGames(new Request('https://test.local/api/games'+path,{method,headers:{'cf-connecting-ip':ip,...body!==undefined&&type&&{'content-type':type},...key&&{authorization:'Bearer '+key}},body:body===undefined?undefined:typeof body==='string'?body:JSON.stringify(body)}),{DB:base},tables,names,sample,now)
 assert.equal(r.headers.get('access-control-allow-origin'),'*')
 return [r.status,r.status===204?null:await r.json()]
}

// Checking and learning need no database at all.
const none={base:null}
assert.equal((await publicGames(new Request('https://test.local/api/games',{method:'OPTIONS'}),{},tables,names,sample)).status,204)
assert.deepEqual(await ask('POST','/check',{game:balloon},none),[200,{fits:true}])
assert.deepEqual(await ask('POST','',{game:balloon,trial:true},none),[200,{fits:true}])
{
 const [,{games}]=await ask('GET','/examples',undefined,none);assert.equal(games[0].id,'balloons');assert(games.length>7)
 for(const game of games)assert.deepEqual(await ask('POST','/check',{game},none),[200,{fits:true}],game.id+' can be sent as it is')
 const [,parts]=await ask('GET','/parts',undefined,none);assert(parts.actors.includes('Grey wolf')&&!parts.actors.includes('Orca')&&parts.animals.includes('Orca')&&parts.signals.includes('touch')&&parts.solids.length===5)
}
async function wrong(change,words,extra={}){
 const game=copy(balloon);change(game)
 const [code,got]=await ask('POST','/check',{game,...extra},none)
 assert.equal(code,400);assert(got.problems.some(p=>words.test(p)),words+' not in '+JSON.stringify(got.problems));assert.match(got.guide,/\/games\/guide\.md$/)
}
await wrong(g=>g.code='alert(1)',/unknown field code/)
await wrong(g=>g.intro='Go to https://bad.example',/game\.intro: links/)
await wrong(g=>g.results[1].text='See spam.com now',/results\[1\]\.text: links/)
await wrong(g=>g.name='a\u202eb c',/game\.name: has invisible/)
await wrong(g=>g.name='  x',/at least 3/)
await wrong(()=>{},/author: links/,{author:'www.me'})
await wrong(()=>{},/author: must be/,{author:'x'.repeat(41)})
await wrong(g=>g.scene.models.balloon.parts[0].shape='teapot',/shape.*box, ball, tube, ring/)
await wrong(g=>g.scene.models.balloon.parts[0].color='red',/color: must look like/)
await wrong(g=>g.scene.models.balloon.parts[0].size=[1,2],/size/)
await wrong(g=>g.scene.models.balloon.parts[0].top=.5,/only a tube/)
await wrong(g=>g.scene.models.balloon.parts=Array(25).fill(g.scene.models.balloon.parts[0]),/parts.*1 to 24/)
await wrong(g=>g.scene.models['Grey wolf']=g.scene.models.star,/not a simple name|already taken/)
await wrong(g=>g.scene.models.rock=g.scene.models.star,/already taken/)
await wrong(g=>g.scene.kinds.red.look='constructor',/is not rock/)
await wrong(g=>g.rules[0].sound=[440,5],/sound\[1\]/)
let deep='x';for(let i=0;i<3000;i++)deep=[deep]
assert.equal((await ask('POST','/check',{game:{...balloon,vars:deep}},none))[0],400);assert(wordsIn(deep,'').length===0)
assert.equal((await ask('POST','','{',none))[0],400);assert.equal((await ask('POST','','[]',none))[0],400)
assert.equal((await ask('POST','','{}',{...none,type:'text/plain'}))[0],415)
assert.equal((await ask('POST','','x'.repeat(limits.body+1),none))[0],413)
assert.equal((await ask('POST','',{game:balloon},none))[0],503)

// Adding, reading, listing.
assert.deepEqual((await ask('GET'))[1].games,[])
const [made,first]=await ask('POST','',{game:balloon,author:'  Ada   L ',about:'Pop them all'})
assert.equal(made,201);assert.match(first.id,/^[a-z0-9]{8}$/);assert.match(first.key,/^[a-f0-9]{32}$/);assert.equal(first.author,'Ada L');assert.equal(first.play,'https://test.local/games/'+first.id)
assert(!JSON.stringify(db.prepare('SELECT * FROM public_games').all()).includes(first.key),'a key is never stored')
{
 const [,got]=await ask('GET','/'+first.id);assert.equal(got.game.id,'p'+first.id);assert.deepEqual({...got.game,id:'balloons'},balloon);assert(!('secret' in got)&&!('key' in got)&&!('reports' in got))
 assert(!JSON.stringify((await ask('GET'))[1]).includes('secret'))
}
now+=1000
const second=(await ask('POST','',{game:{...copy(balloon),name:'100% <b>odd</b>_'}}))[1];assert.equal(second.author,'Anonymous');assert.equal(second.about,balloon.note)
const list=async q=>(await ask('GET',q))[1].games.map(g=>g.id)
assert.deepEqual(await list('?sort=new'),[second.id,first.id])
assert.deepEqual(await list('?q=ADA'),[first.id]);assert.deepEqual(await list('?q='+encodeURIComponent('0% <b>')),[second.id]);assert.deepEqual(await list('?q=zzz'),[]);assert.deepEqual(await list("?q='"),[])
for(const odd of ['?page=-3','?page=x','?page=1e99','?sort=;drop'])assert.equal((await ask('GET',odd))[0],200)

// Plays count once a day for each player.
await ask('POST','/'+first.id+'/play');assert.deepEqual((await ask('POST','/'+first.id+'/play'))[1],{counted:false});await ask('POST','/'+first.id+'/play',undefined,{ip:'10.0.0.2'})
await ask('POST','/'+first.id+'/play',undefined,{ip:'2001:db8:1:2:3::1'});assert.deepEqual((await ask('POST','/'+first.id+'/play',undefined,{ip:'2001:db8:1:2:9::7'}))[1],{counted:false},'one home network')
assert.deepEqual((await ask('GET'))[1].games.map(g=>g.plays),[3,0])

// Only the key of a game changes or removes it.
const changed={game:{...copy(balloon),name:'Balloon storm'}}
assert.equal((await ask('PUT','/'+first.id,changed))[0],403);assert.equal((await ask('PUT','/'+first.id,changed,{key:second.key}))[0],403)
assert.equal((await ask('DELETE','/'+first.id,undefined,{key:'0'.repeat(32)}))[0],403)
assert.equal((await ask('PUT','/'+first.id,{game:{}},{key:first.key}))[0],400)
{const [code,got]=await ask('PUT','/'+first.id,changed,{key:first.key});assert.equal(code,200);assert.equal(got.name,'Balloon storm');assert.equal(got.author,'Ada L','what is left out stays');assert.equal(got.about,'Pop them all');assert.equal(got.plays,3)}

// Enough different people hide a game. The owner decides.
const owner='c'.repeat(32)
db.prepare('INSERT INTO fix_devices(token,seen) VALUES(?,?)').run(createHash('sha256').update(owner).digest('hex'),now)
for(let i=0;i<9;i++)await ask('POST','/'+second.id+'/report',{})
assert.equal((await list('')).length,2,'one person can’t hide a game')
for(let i=1;i<limits.hideAt;i++)await ask('POST','/'+second.id+'/report',{},{ip:'10.0.1.'+i})
assert.deepEqual(await list(''),[first.id]);assert.equal((await ask('GET','/'+second.id))[0],404);assert.equal((await ask('POST','/'+second.id+'/play'))[0],404)
assert.equal((await ask('PUT','/'+second.id,changed,{key:second.key}))[0],403)
assert.equal((await ask('GET','?review'))[0],403);assert.equal((await ask('GET','?review',undefined,{key:second.key}))[0],403)
assert.equal((await ask('POST','/'+second.id+'/review',{hide:false},{key:second.key}))[0],403)
{const [,got]=await ask('GET','?review',undefined,{key:owner});assert.deepEqual([got.games[0].id,got.games[0].hidden,got.games[0].reports],[second.id,true,limits.hideAt])}
assert.equal((await ask('POST','/'+second.id+'/review',{hide:false},{key:owner}))[0],200);assert.equal((await list('')).length,2)
assert.equal((await ask('PUT','/'+second.id,changed,{key:owner}))[0],403,'the owner removes but never rewrites')
assert.equal((await ask('DELETE','/'+second.id,undefined,{key:owner}))[0],200)
assert.equal((await ask('DELETE','/'+first.id,undefined,{key:first.key}))[0],200);assert.deepEqual(await list(''),[]);assert.equal((await ask('GET','/'+first.id))[0],404)

// Limits: by the hour, by the day, for everyone, even all at once.
now+=86400000
{
 const add=ip=>ask('POST','',{game:balloon},{ip}).then(r=>r[0]),count=a=>a.filter(c=>c===201).length
 assert.equal(count(await Promise.all(Array.from({length:15},()=>add('10.1.0.1')))),limits.perHour)
 for(let h=0;h<4;h++){now+=3600000;for(let i=0;i<limits.perHour;i++)await add('10.1.0.1')}
 assert.equal(db.prepare('SELECT count(*) AS n FROM public_games').get().n,limits.perDay)
 let n=0;for(let i=0;i<limits.everyone+20;i++)if(await add('10.2.'+(i>>8)+'.'+(i&255))===201)n++
 assert.equal(n+limits.perDay,limits.everyone)
 const [,page]=await ask('GET','?page=2');assert.equal(page.games.length,24);assert(page.more)
}
for(const [m,p] of [['GET','/nothere1'],['GET','/a/b/c'],['POST','/nothere1/play'],['GET',"/x'or'1"]])assert.equal((await ask(m,p))[0],404,p)
console.log('The public API of games passed')

// The instructions are complete, and everything in them is true.
{
 const text=guide(read('docs/games-api.md','utf8'),read('docs/games.md','utf8'),sample,names,'https://test.local')
 assert(!/<!--/.test(text),'every placeholder is filled')
 for(const part of ['## The API','### Rules','**Models.**','## The narrator','## Signals','Grey wolf'])assert(text.includes(part),part)
 for(const part of ['Nathan','FIX_','api/fix','signals?.report'])assert(!text.includes(part),'not for the public: '+part)
 // Every part of the reference is either in it or known to be for the engine.
 const all=[...read('docs/games.md','utf8').matchAll(/^## (.+)$/gm)].map(q=>q[1].trim());for(const n of inside)assert(all.includes(n),n)
 for(const n of all)assert.equal(text.includes('\n## '+n+'\n'),!inside.includes(n),n)
 const heads=[...text.matchAll(/^#+ (.+)$/gm)].map(q=>q[1].trim().toLowerCase().replace(/[^\w\- ]/g,'').replace(/ /g,'-'));for(const [,to] of text.matchAll(/\]\(#([^)]+)\)/g))assert(heads.includes(to),'a link that leads nowhere: '+to)
 const json=/```json\n(\{\n "id"[\s\S]*?)\n```/.exec(text)[1]
 assert.deepEqual(JSON.parse(json),balloon)
 const page=gamesPage(read('source/games-page.html','utf8'))
 assert(page.includes('./?game=hunt')&&!page.includes('<!--ours-->'))
 for(const [,id] of page.matchAll(/href="#([^"]+)"/g))assert(page.includes('id="'+id+'"'),id)
}
console.log('The page and the instructions passed')
