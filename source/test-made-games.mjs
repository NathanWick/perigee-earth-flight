// Games that arrive as data: what is accepted, what is refused, how one
// plays, and its way from the server to the owner's computer.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {fixes} from '../worker/fixes.js'
import {species} from '../worker/species.js'
const file=n=>read('public/'+n+'.js','utf8')
Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))()
const names=species(file('wild'))
assert(names.length>130&&names[4]==='Grey wolf'&&names.includes('Bengal tiger'))
const {check}=globalThis.gameCheck
const gameList=Function(file('game-list')+'\nreturn gameList')(),raid=gameList.find(g=>g.id==='raid')
const copy=o=>JSON.parse(JSON.stringify(o))

// Every game that ships passes, so the check never lags behind the rules.
for(const g of gameList)assert.deepEqual(check(copy(g),names),[],g.id)
// Each mistake is named where it stands.
const wrong=(change,words)=>{const g=copy(raid);change(g);const found=check(g,names);assert(found.some(p=>words.test(p)),words+' not in '+JSON.stringify(found))}
wrong(g=>g.code='alert(1)',/unknown field code/)
wrong(g=>delete g.modes,/modes is missing/)
wrong(g=>g.scene.kinds.wolf.look='Werewolf',/kinds\.wolf\.look.*Werewolf/)
wrong(g=>g.scene.kinds.wolf.look='Orca',/lives in water/)
wrong(g=>g.scene.kinds.wolf.speed=9999,/wolf\.speed.*0 to 60/)
wrong(g=>g.scene.kinds.wolf.mind[0].seek='castle',/nothing in this game is called "castle"/)
wrong(g=>g.scene.rules[0].do=[{explode:'what'}],/exactly one of setup, spawn/)
wrong(g=>g.scene.rules[3].do[0].spawn='constructor',/no kind "constructor"/)
wrong(g=>g.scene.rules[3].do[0].count=500,/count.*0 to 12/)
wrong(g=>g.scene.rules[3].every={seconds:0},/every\.seconds/)
wrong(g=>delete g.scene.rules[3].every,/five times a second/)
wrong(g=>g.rules[0].on='explosion',/rules\[0\]\.on/)
wrong(g=>g.rules[0].when.who='wolfs',/nothing is called "wolfs"/)
wrong(g=>g.rules[0].say='{points2}',/\{points2\}/)
wrong(g=>g.rules[0].add={points:1},/points: not in vars/)
wrong(g=>g.end=[{if:{camp:{min:1}}}],/already true/)
wrong(g=>g.solo=false,/solo:true/)
wrong(g=>g.results.pop(),/last row/)
wrong(g=>{delete g.minutes;delete g.end},/never stops/)
wrong(g=>g.minutes=0,/game\.minutes/)
wrong(g=>g.wild={Yeti:{count:2}},/no animal "Yeti"/)
wrong(g=>g.narrator.setup.start[1].kind='bear',/no kind "bear"/)
wrong(g=>g.narrator.keep=[{animal:'Yeti',count:3,ring:[50,90]}],/no animal "Yeti"/)
wrong(g=>g.narrator.keep=[{kind:'wolf',count:300,ring:[50,90]}],/count.*0 to 40/)
wrong(g=>g.narrator.keep=[{kind:'wolf',count:3,ring:[50,90],after:0}],/after.*3 to 600/)
wrong(g=>g.narrator.keep=[{kind:'wolf',count:3}],/needs ring or near/)
wrong(g=>g.rules.push({on:'ended',do:[{setup:'rack'}]}),/no setup "rack"/)
wrong(g=>g.guide=[{to:'bear cub'}],/nothing is called "bear cub"/)
wrong(g=>g.guide=[{say:'x'}],/guide\[0\].*to is missing/)
wrong(g=>g.chain={seconds:3},/most is missing/)
wrong(g=>g.modes[0].medals=[5,3],/higher than the one before/)
wrong(g=>g.nudge={after:1,say:['x']},/after.*10 to 600/)
wrong(g=>g.rules[0].time='nine',/not a field/)
wrong(g=>g.rules.push({on:'dealt',do:[{deal:'sale'}]}),/no deal "sale"/)
wrong(g=>g.scene.deals={sale:{who:{gives:{coins:-4}}}},/coins.*0 to/)
wrong(g=>g.scene.deals={drain:{what:{gives:{life:1},lost:{life:2}}}},/loses more life/)
wrong(g=>g.scene.deals={drain:{every:0,what:{gives:{life:1}}}},/every.*0.5 to/)
wrong(g=>g.narrator={setup:{start:[{find:'gold',name:'mine'}]}},/must be one of water/)
wrong(g=>g.narrator={setup:{start:[{find:'water'}]}},/name is missing/)
wrong(g=>g.narrator={keep:[{animal:'Elk',count:1,near:'pond',ring:[10,50]}]},/no place "pond"/)
wrong(g=>g.narrator={keep:[{animal:'Elk',count:1,ring:[10,50],otherwise:[20,60]}]},/otherwise needs ring and near/)
wrong(g=>g.scene.deals={sale:{seller:{}}},/unknown field seller/)
wrong(g=>g.scene.mine={score:'gold'},/nobody has "gold"/)
wrong(g=>g.note='x'.repeat(50000),/40,000/)
for(const odd of [null,7,'x',[],{},{modes:7,results:{},scene:[],vars:null},{modes:[null],scene:{kinds:{a:null},place:[null],rules:[null]},results:[null],end:[null]}])assert(check(odd,names).length,'odd data is refused, not run')
const rude=JSON.parse('{"__proto__":{"x":1},"constructor":2}');assert(check({...copy(raid),vars:rude},names).length)

// Plays the raid on flat ground, by nobody and by somebody who shoots.
const {createCast,narration}=Function(file('game-cast')+'\nreturn {createCast,narration}')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
function play(game,mode,shoot,minutes=10){
 const world={floor:()=>0,gravity:()=>9.8,sweep:()=>null,player:()=>({p:[0,0,.95],v:[0,0,0],yaw:0})}
 const scene=copy(game.scene)
 Object.assign(scene.kinds.wolf,{beast:4,hover:.6,r:.62,kg:60,turn:14})
 let run;const said=[]
 const cast=createCast(scene,world,(n,f)=>said.push(...run.hear(n,f)),5,narration(game,game.modes.find(m=>m.id===mode)))
 run=gameRun(game,game.modes.find(m=>m.id===mode),{act:cast.act,count:cast.count,now:()=>cast.clock})
 cast.begin(run);let next=0
 for(let t=0;t<minutes*60&&!run.over;t+=.2){
  for(let i=0;i<12&&!run.over;i++)cast.step()
  if(run.over)break
  for(const o of run.hear('beat',cast.outside({seconds:.2})))said.push(o)
  cast.settle()
  if(shoot&&t>next){const a=cast.actors.find(q=>q.kind==='wolf'&&Math.hypot(...q.p)<40);if(a){cast.shot(a,[0,1,0],700);next=t+shoot}}
  run.pass(.2)
 }
 return {run,cast,said}
}
{
 const idle=play(raid,'dozen',0)
 assert.equal(idle.run.over.title,'The camp is gone');assert(idle.run.elapsed>25&&idle.run.elapsed<150,'an undefended camp lasts '+idle.run.elapsed)
 assert(idle.said.some(o=>/at your camp/.test(o.text)))
 for(const mode of ['dozen','pack']){
  const won=play(raid,mode,1.5)
  assert.equal(won.run.over.title,'The camp is safe');assert.equal(won.run.vars.score,won.run.vars.pack);assert.equal(won.cast.count('wolf'),0,'no wolf is left over')
 }
 // Wolves stop at the camp instead of piling up in the middle.
 const held=play({...raid,scene:{...raid.scene,kinds:{...raid.scene.kinds,camp:{...raid.scene.kinds.camp,hp:1e6}}}},'dozen',0,1)
 for(const a of held.cast.actors.filter(q=>q.kind==='wolf'))assert(Math.hypot(a.p[0],a.p[1]-9)<70)
 assert(held.cast.actors.filter(q=>q.kind==='wolf'&&Math.hypot(q.p[0],q.p[1]-9)<5).length>=9)
}
// A swing reaches what is in front, not behind.
{
 const cast=createCast({kinds:{wolf:{look:'Grey wolf',r:.6,hp:2,fixed:true}},place:[{kind:'wolf',at:[0,2,.6]}]},{floor:()=>0,gravity:()=>9.8,player:()=>({p:[0,0,1],v:[0,0,0],yaw:0})},()=>{})
 cast.begin()
 assert(cast.reach([0,0,1.7],[0,1,0],2.6,.94));assert(!cast.reach([0,0,1.7],[0,-1,0],2.6,.94));assert(!cast.reach([0,-5,1.7],[0,1,0],2.6,.94))
}
console.log('Checks and play of described games passed')

// The server keeps a game with its request. Only that request's key can add
// one, and only a linked computer can read them.
{
 const db=new DatabaseSync(':memory:'),tables=read('drizzle/0004_fix_requests.sql','utf8')+'\n--> statement-breakpoint\n'+read('drizzle/0006_made_games.sql','utf8')
 const DB={prepare(q){return {bind(...v){return {run:async()=>({results:db.prepare(q).all(...v)})}}}},async batch(list){const out=[];for(const q of list)out.push(await q.run());return out}}
 const env={DB,CLAUDE_FIRE_TOKEN:'test-token',CLAUDE_FIRE_URL:'https://fire.test/',FIX_PASSWORD:'a long test password'}
 let now=Date.UTC(2027,0,1),fired=''
 globalThis.fetch=async(url,o)=>{fired=JSON.parse(o.body).text;return new Response('{}')}
 const send=async body=>{const r=await fixes(new Request('https://test.local/api/fix',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),env,tables,now,names);return [r.status,await r.json()]}
 const {token}=(await send({action:'link',password:'A long test  password'}))[1]
 const ask='a'.repeat(32)
 assert.equal((await send({action:'send',token,note:ask,text:'make a game where wolves raid my camp',detail:{}}))[0],200)
 const key=/key=([a-f0-9]{32})/.exec(fired)[1],answer=o=>send({action:'answer',id:ask,key,state:'live',text:'Your game is ready',...o})
 const mine={...copy(raid),id:'wolves',name:'Wolves at my camp'}
 const [code,refused]=await answer({game:{...mine,cheat:1}})
 assert.equal(code,400);assert.match(refused.problems[0],/unknown field cheat/)
 let [,row]=await send({action:'list',token})
 assert.equal(row.asks[0].notes.length,1,'a refused game posts no answer');assert.equal(row.games,0)
 assert.deepEqual((await answer({game:mine,trial:true}))[1],{fits:true});assert.equal((await send({action:'list',token}))[1].games,0,'a trial keeps nothing')
 assert.equal((await send({action:'answer',id:ask,key:'b'.repeat(32),state:'live',text:'x',game:mine}))[0],403)
 assert.equal((await answer({game:mine}))[0],200)
 row=(await send({action:'list',token}))[1];assert(row.games>0);assert.equal(row.asks[0].state,'live')
 const stored=(await send({action:'games',token}))[1].games
 assert.equal(stored.length,1);assert.equal(stored[0].ask,ask);assert.deepEqual(stored[0].game,mine)
 assert.equal((await send({action:'games'}))[0],401)
 // A later answer replaces the game of the same request, and changes the mark.
 now+=1000;await answer({game:{...mine,name:'Wolves again'}})
 const later=(await send({action:'list',token}))[1].games;assert(later!==row.games)
 assert.equal((await send({action:'games',token}))[1].games[0].game.name,'Wolves again')
 // An ordinary answer leaves it alone. The reader of the request sees it.
 await answer({});assert.equal((await send({action:'games',token}))[1].games.length,1)
 const seen=await (await fixes(new Request('https://test.local/api/fix?id='+ask+'&key='+key),env,tables,now,names)).json()
 assert.equal(seen.game.name,'Wolves again')
 assert.equal((await send({action:'drop',token,ask}))[0],200);assert.deepEqual((await send({action:'games',token}))[1].games,[]);assert.equal((await send({action:'list',token}))[1].games,0)
}
console.log('Delivery of described games passed')
// Animals walk round a wall, start on open ground and always arrive.
{
 const wall=(x,y)=>Math.abs(y-10)<.4&&Math.abs(x)<8,box=(x,y)=>Math.hypot(x,y-30)>4&&Math.hypot(x,y-30)<4.6
 const world={floor:()=>0,gravity:()=>9.8,player:()=>({p:[0,-300,1],v:[0,0,0],yaw:0}),sweep:()=>null,walk:(from,x,y)=>wall(x,y)||box(x,y)?null:0,fits:(x,y)=>x>0}
 const wolf={look:'Grey wolf',beast:4,hover:.6,r:.6,speed:5,turn:14,mind:[{seek:'camp',stop:2}]}
 const cast=createCast({kinds:{wolf,camp:{look:'camp',fixed:true,solid:false,r:3}},place:[{kind:'camp',at:[0,300]}]},world,()=>{},9)
 cast.begin()
 const outside=cast.make('wolf',{p:[0,20,.6]}),inside=cast.make('wolf',{p:[0,30,.6]})
 for(let i=0;i<60*40;i++){cast.step();for(const a of [outside])assert(!wall(a.p[0],a.p[1]),'nobody walks through a wall')}
 for(const a of [outside,inside])assert(Math.hypot(a.p[0],a.p[1])<4,'every wolf arrives: '+a.p)
 cast.act([{spawn:'wolf',count:12,at:'player',ring:[20,30]}],{})
 assert(cast.actors.slice(3).every(a=>a.p[0]>0),'nobody starts inside something')
}
// One that hunts the player reaches them, and is told as a meeting.
{
 const met=[],cast=createCast({kinds:{tiger:{look:'Bengal tiger',beast:109,hover:.9,r:.9,speed:4.2,turn:14,mind:[{seek:'player',stop:.8}]}},place:[{kind:'tiger',count:2,ring:[60,90]}]},
  {floor:()=>0,gravity:()=>9.8,player:()=>({p:[0,0,.95],v:[0,0,0],yaw:0}),walk:()=>0},(n,f)=>{if(n==='touch'&&[f.who,f.what].some(q=>q.includes('player')))met.push(f)},3)
 cast.begin();for(let i=0;i<60*24;i++)cast.step()
 assert(met.length>=2,'both reach the player');assert(cast.actors.every(a=>Math.hypot(a.p[0],a.p[1])<3))
}
console.log('Animals of described games find their way')
