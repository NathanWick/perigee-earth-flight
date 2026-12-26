// Rules that run without a game: what the check accepts, what wakes an
// invisible thing that waits, who noticed whom, and named events in the same
// lists as the weather. The last part pours real water on the real engine.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
import {m} from './earth-fixture.mjs'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
for(const n of ['makings','elbow-room','frames','warmth','effects','weighing','game-check'])Function(file(n))()
const list=Function(file('director-list')+';return directorList')(),{gameCheck}=globalThis
const gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')(),createCast=Function(file('game-cast')+'\nreturn createCast')()
const copy=o=>JSON.parse(JSON.stringify(o))

// ---- The check, one for games and for the open world.
for(const d of list){assert.deepEqual(copy(d),d,d.id+' is data');assert.deepEqual(gameCheck.director(d,species),[],d.id)}
const domino={id:'domino',name:'Domino',note:'Water sets a dragon free',vars:{n:0},
 narrator:{watch:[{name:'riverbed',at:[36,138],r:3}],setup:{launch:[{animal:'Dragon',count:1,near:'riverbed',ring:[60,120]}]}},
 rules:[{on:'wet',when:{value:'riverbed'},add:{n:1},do:[{setup:'launch'},{event:'The dragon wakes',what:'Water reached the riverbed.',why:'{depth} m of water',at:'riverbed',seconds:60,tone:'bad'}]},
  {on:'event',when:{name:'The dragon wakes',outcome:'began'},do:[{event:'Alarm in the village',seconds:30}]}]}
assert.deepEqual(gameCheck.director(domino,species),[])
const wrong=(change,word)=>{const d=copy(domino);change(d);const all=gameCheck.director(d,species).join('\n');assert.match(all,word,all||'nothing was refused')}
wrong(d=>d.minutes=3,/unknown field minutes/)
wrong(d=>d.narrator.keep=[],/only for games/)
wrong(d=>d.narrator.setup.launch=[{kind:'player',at:[0,0],near:'riverbed'}],/never moves the player/)
wrong(d=>d.scene={kinds:{},bounds:{radius:9,low:0,high:9}},/scene.bounds: is only for games/)
wrong(d=>d.narrator.setup.launch[0].near='moon',/no place "moon"/)
wrong(d=>d.narrator.watch[0].hour=3,/one of at, near, date or hour/)
wrong(d=>d.rules[0].when.value='river',/nothing in watch is called "river"/)
wrong(d=>d.rules[0].do=[{deal:'sale'}],/only for games/)
wrong(d=>d.rules[0].go='x',/only for games/)
assert(gameCheck.director(null).length&&gameCheck.director({id:'x'},species).length)
console.log('The check of open world rules passed')

// ---- A small world to run them in.
const make=(def,world={},seed=5)=>{
 const heard=[],named=[];let run,depth=0
 const me={p:[0,0,1],v:[0,0,0],yaw:def.scene?0:1}
 const cast=createCast(def.scene||{},{floor:()=>0,gravity:()=>9.8,player:()=>me,fits:()=>true,event:o=>named.push(o),...world},(n,f)=>{heard.push([n,f]);run.hear(n,f)},seed,{setup:{},...def.narrator,open:!def.scene})
 run=gameRun({vars:{},results:[],...def},null,{act:cast.act,now:()=>cast.clock});cast.begin(run)
 return {cast,run,heard,named,me,go:s=>{for(let i=0;i<Math.round(s*60);i++)cast.step()},of:n=>heard.filter(h=>h[0]===n).map(h=>h[1])}
}
{
 let depth=.5
 const put=[],w=make(domino,{depth:()=>depth,animals:{able:()=>true,put:(n,f,x,y)=>(put.push([n,x,y]),{id:9,traits:{}}),look:()=>({alive:true,p:[90,138,0]}),leave(){}}})
 const drops=()=>w.of('wet').filter(f=>f.value) // The player gets wet feet too.
 w.me.p=[0,100,1];w.go(1);assert.equal(drops().length,0,'water that was there before is no news')
 depth=0;w.go(1);depth=.06;w.go(1);assert.equal(drops().length,0,'a film of water is not enough')
 depth=.3;w.go(3);assert.equal(drops().length,1,'told once, not on every look');assert.equal(w.run.vars.n,1)
 assert.equal(put.length,1);assert.equal(put[0][0],'Dragon');const d=Math.hypot(put[0][1]-36,put[0][2]-138);assert(d>=59&&d<=125,'around the domino, wherever the player is: '+d)
 assert.equal(w.named[0].name,'The dragon wakes');assert.equal(w.named[0].why,'0 m of water');assert.deepEqual(w.named[0].at.slice(0,2),[36,138])
 w.me.p=[9000,0,1];w.go(1);depth=0;w.go(1);w.me.p=[0,100,1];w.go(1);depth=.4;w.go(1);assert.equal(drops().length,2,'it looks again when the player is back')
}
{
 // Arriving, by the player and by an animal that was brought.
 let at=[50,0,0]
 const w=make({narrator:{watch:[{name:'camp',at:[0,20],r:5}],setup:{x:[{animal:'Elk',near:'camp',ring:[30,40]}]}},rules:[{on:'reached',when:{value:'camp',who:'player'},do:[{setup:'x'}]},{on:'reached',when:{who:'Elk'},do:[{event:'Elk at camp'}]}]},
  {animals:{able:()=>true,put:()=>({id:4,traits:{}}),look:()=>({alive:true,p:at}),leave(){}}})
 w.go(1);w.me.p=[0,18,1];w.go(2);assert.equal(w.of('reached').length,1);assert.equal(w.named.length,0)
 at=[1,20,0];w.go(2);assert.deepEqual(w.named.map(o=>o.name),['Elk at camp'])
}
{
 // A date comes once, an hour every day, also on a fast clock.
 const start=Date.parse('1941-12-07T17:00Z');let utc=start
 const date=()=>({utc,hour:utc/3600000%24})
 const w=make({narrator:{watch:[{name:'planes',date:'1941-12-07T17:48Z',lasts:30},{name:'noon',hour:18}]},rules:[{on:'due'}]},{date})
 const told=()=>w.of('due').map(f=>f.value+' '+f.late)
 w.go(1);assert.deepEqual(told(),[]);utc=start+48*6e4;w.go(3);assert.deepEqual(told(),['planes 0']);utc=start+72*6e4;w.go(1);assert.deepEqual(told(),['planes 0','noon 12'].slice(0,1).concat('noon 12'))
 utc+=864e5;w.go(1);assert.equal(told().length,2,'a jump of a day lands after the hour');utc=start+60*6e4+2*864e5;w.go(1);assert.deepEqual(told()[2],'noon 0')
 const late=make({narrator:{watch:[{name:'planes',date:'1941-12-07T17:48Z',lasts:30}]},rules:[{on:'due'}]},{date:()=>({utc:start+60*6e4,hour:18})});late.go(1);assert.equal(late.of('due')[0].late,12,'whoever comes later finds it going on')
}
{
 // Many to one and one to many: three plates, in any order, open one gate.
 const plates=[[0,20],[20,0],[-20,0]].map((at,i)=>({name:'plate'+i,at,r:4})),on={who:'player'}
 const w=make({vars:{a:0,b:0,c:0,open:0},narrator:{watch:plates},rules:[...['a','b','c'].map((k,i)=>({on:'reached',when:{...on,value:'plate'+i},set:{[k]:1},more:true})),
  {on:'reached',if:{a:1,b:1,c:1,open:0},set:{open:1},do:[{event:'Gate'},{event:'Bell'},{event:'Lamp'}]}]})
 for(const [x,y] of [[-20,0],[0,20],[-20,0]]){w.me.p=[x,y,1];w.go(1)}
 assert.equal(w.named.length,0);w.me.p=[20,0,1];w.go(1);w.me.p=[0,20,1];w.go(1)
 assert.deepEqual(w.named.map(o=>o.name),['Gate','Bell','Lamp'])
}
{
 // Things of a game: who notices whom, once, and what the water reaches.
 let depth=0
 const kinds={guard:{name:'Guard',look:'crate',hover:1,speed:3,mind:[{seek:'digger',within:30}]},digger:{name:'Digger',look:'crate',hover:1,speed:0,tags:['digger'],mind:[{flee:'guard',within:10,speed:1}]},house:{name:'House',look:'crate',fixed:true}}
 const w=make({scene:{kinds},narrator:{setup:{start:[{kind:'guard',at:[0,0]},{kind:'digger',at:[0,45]},{kind:'house',at:[20,0]}]}},rules:[{on:['saw','wet'],more:true}]},{depth:()=>depth})
 w.go(1);assert.equal(w.of('saw').length,0,'too far to see')
 w.cast.actors.find(a=>a.kind==='guard').p=[0,20,1];w.go(8)
 const saw=w.of('saw');assert(saw.length>=1&&saw.length<=2,'told when it begins: '+saw.length);assert(saw[0].who.includes('guard')&&saw[0].what.includes('digger')&&saw[0].outcome==='chases')
 depth=.6;w.go(1);assert.deepEqual(w.of('wet').map(f=>f.who[0]).sort(),['digger','guard','house','player'].filter(k=>k!=='x'))
 const quiet=make({scene:{kinds},narrator:{setup:{start:[{kind:'guard',at:[0,0]},{kind:'digger',at:[0,9]}]}},rules:[{on:'beat',wait:1}]},{depth:()=>assert.fail('nobody asked')});quiet.go(2);assert.equal(quiet.of('saw').length,0,'nothing is told that nobody listens to')
}
console.log('Water, arrival, dates and noticing passed')

// ---- Named events, and a circle of them.
let time=0
globalThis.atmosphere={time:()=>time};globalThis.s={time:0};globalThis.alpine={local:()=>[0,0]}
const told=[],circle=new Map([['A','B'],['B','C'],['C','A']])
globalThis.signals={report:(n,f)=>{f=f();told.push(f);if(circle.has(f.name))happenings.add({name:circle.get(f.name),by:'x',over:f.outcome==='ended'&&false})}}
Function(file('happenings'))()
const {happenings}=globalThis
happenings.add({name:'A',by:'x',at:[30,40],seconds:10});assert.deepEqual(happenings.list.map(e=>e.name),['A','B','C'],'a circle ends');assert.equal(told[0].metres,50)
happenings.add({name:'A',by:'x',seconds:40});assert.equal(happenings.list.length,3,'the same event is renewed')
circle.clear();time=25;happenings.tick();assert.deepEqual(happenings.list.map(e=>e.name),['A']);assert.equal(told.filter(f=>f.outcome==='ended').length,2)
happenings.add({name:'A',by:'x',over:true});assert.equal(happenings.list.length,0)
for(let i=0;i<30;i++)happenings.add({name:'n'+i,by:'y'});assert.equal(happenings.list.length,8,'never more than eight');happenings.clear();assert.equal(happenings.list.length,0)
console.log('Named events passed')

// ---- Real water runs down to a domino that lies beside the player.
m.liveFlow(1);m.worldStreams(1)
{
 const real={...copy(domino)},w=make(real,{floor:(x,y,z)=>m.footing(x,y,z),depth:(x,y)=>m.waterDepth(x,y),animals:{able:()=>true,put:()=>({id:1,traits:{}}),look:()=>({alive:true,p:[0,0,0]}),leave(){}}})
 w.me.p=[30,130,m.elevation(30,130)+1];w.go(1);assert.equal(w.of('wet').length,0);assert(m.pourWater(36,138,400))
 for(let i=0;i<40&&!w.of('wet').some(f=>f.value);i++){m.flowStep(.25);w.go(.25)}
 assert.equal(w.of('wet').filter(f=>f.value).length,1,'the flood tripped it');assert.equal(w.named[0].name,'The dragon wakes')
}
console.log('Real water set off the domino')
