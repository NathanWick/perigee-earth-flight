// Characters as data: what the checks refuse, how types combine, how skills
// and minds behave, that work stays bounded, and that the numbers fit the engine.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','warmth','effects','game-check','cast-body','cast-skills','cast-check','weighing','cast-mind'])Function(file(n))()
const {castCheck,castBody,castSkills}=globalThis,createCast=Function(file('game-cast')+'\nreturn createCast')()
const dinosaurs=JSON.parse(read('public/casts/dinosaurs.json','utf8')),copy=o=>structuredClone(o)
assert.deepEqual(castCheck.check(dinosaurs),[])
const body=dinosaurs.things.find(t=>t.id==='raptor').body

// ---- Types: a poodle only says how it differs from a dog.
const dogs={name:'Dogs',things:[
 {id:'dog',name:'Dog',is:'animal',abstract:true,group:'hunter',hunts:['small'],nature:{bold:[.4,.8]},drives:{play:{base:.4}},abilities:{bite:{damage:9},call:true},hp:50},
 {id:'poodle',name:'Poodle',is:'dog',nature:{bold:[.5,.6]},abilities:{bite:{reach:.4},call:false,bark:true},body},
 {id:'bark',name:'Bark',kind:'ability',every:5,if:{near:'anyone',within:20},do:[{voice:true}]}]}
assert.deepEqual(castCheck.check(dogs),[])
{
 const p=castCheck.complete(dogs).things.get('poodle')
 assert.equal(p.kind,'creature');assert.equal(p.hp,50);assert.deepEqual(p.hunts,['small'])
 assert.deepEqual(p.nature.bold,[.5,.6],'its own range');assert.deepEqual(p.nature.curious,[.2,.6],'an animal\'s range')
 assert.equal(p.drives.play.base,.4);assert.equal(p.drives.food.rise,3)
 assert.deepEqual(p.skills.map(k=>k.id),['bite','bark'],'a type\'s ability can be taken away and others added')
 assert.equal(p.skills[0].do[0].harm,9);assert.equal(p.skills[0].if.within,.4)
 assert.equal(castCheck.complete(dogs).things.has('dog'),false,'a type alone never stands in a world')
 const rows=castCheck.rows(dogs);assert.deepEqual(rows.uses,[{whole:'poodle',part:'bark'}]);assert.equal(rows.things[1].is,'dog');assert.equal(rows.things[1].group,'hunter')
}
// A nest is made of parts that others can use.
assert.equal(castCheck.complete(dinosaurs).things.get('nest').model.parts.length,5)

// ---- What is refused, and that it says where.
const refuses=(change,says)=>{const c=copy(dogs);change(c.things,c);const out=castCheck.check(c);assert(out.some(p=>says.test(p)),says+' in '+JSON.stringify(out))}
refuses(t=>t[0].is='poodle',/circle/)
refuses(t=>t[1].is='cat',/no type "cat"/)
refuses(t=>t[1].abilities.fly=true,/nobody has written an ability "fly"/)
refuses(t=>t[1].abilities.bite.damage=1e9,/damage: must be a number/)
refuses(t=>t[1].abilities.bite.sharp=1,/unknown setting sharp/)
refuses(t=>t[2].do=[{eval:'alert(1)'}],/exactly one of/)
refuses(t=>t[2].do=[{harm:'@pain'}],/not a setting/)
refuses(t=>t[2].every=.01,/every/)
refuses(t=>delete t[2].do,/do: is missing, and every ability needs it/)
refuses(t=>delete t[1].body,/needs a body or a model/)
refuses(t=>t.push({id:'waves',name:'Waves',kind:'director'}),/kind: must be one of/)
refuses(t=>{delete t[2].if;t[2].do=[{harm:3}]},/needs somebody/)
refuses(t=>t[1].script='while(1);',/unknown field script/)
refuses(t=>t[1].body.trunk=[[0,NaN,1,1,1]],/trunk/)
refuses(t=>t[1].nature.bold=[.9,.1],/lowest, highest/)
refuses(t=>t[1].group='lions',/group/)
refuses(t=>t.push({id:'poodle',name:'Again',is:'dog',body}),/twice/)
refuses(t=>t.push({id:'constructor',name:'Odd',is:'dog',body,abilities:{toString:true}}),/toString/)
refuses(t=>{for(let i=0;i<7;i++)t.push({id:'t'+i,name:'Type',is:i?'t'+(i-1):'dog',abstract:true})},/more than 5/)
refuses(t=>t.push({id:'box',name:'Box',is:'thing',model:{parts:[{shape:'blob',size:1,color:'#ffffff'}]}}),/shape/)
refuses(t=>t.push({id:'a1',name:'A one',is:'thing',model:{parts:[{part:'b1'}]}},{id:'b1',name:'B one',is:'thing',model:{parts:[{part:'a1'}]}}),/parts/)
for(const odd of [null,[],7,'x',{},{name:'Me',things:[null]},{name:'Me',things:[{id:'a',name:'Ab',is:'__proto__'}]},{name:'Me',things:[{id:'aa',name:'Ab',kind:'ability',settings:7}]}])assert(castCheck.check(odd).length,'refuses '+JSON.stringify(odd))

// ---- The numbers for the engine.
for(const t of dinosaurs.things)if(t.body){
 const f=castBody.encode(t.body),m=castBody.measure(t.body)
 assert.equal(f.length,1088);assert(f.every(Number.isFinite));assert(m.tall>1&&m.tall<6&&m.reach>m.tall,t.id)
}
assert(new RegExp('sizeof\\(Recipe\\)=='+castBody.size+'\\*').test(read('source/recipe.h','utf8')),'both sides agree on the size')

// ---- Living in a game. A flat world, no build, no engine.
const from=(cast,id,own={})=>{const t=castCheck.complete(cast).things.get(id);return {name:t.name,hp:t.hp,speed:t.speed,turn:t.turn,group:t.group,hunts:t.hunts,nature:t.nature,drives:t.drives,skills:t.skills,voice:t.voice,tags:[t.group],mind:[{go:'about'}],beast:1024,hover:.8,r:.6,kg:60,...own}}
function stage(kinds,place,o={}){
 const player={p:o.player||[500,500,1],v:[0,0,0],yaw:0},heard=[],voices=[]
 const cast=createCast({kinds,learn:castCheck.complete(o.cast||dogs).learn,most:120},{floor:()=>0,gravity:()=>9.81,player:()=>player,walk:(f,x,y)=>0,voice:a=>voices.push(a.kind)},(n,f)=>heard.push([n,f]),o.seed??3,{setup:{start:place}})
 cast.begin()
 return {cast,heard,voices,player,go(s){for(let i=0;i<s*60;i++)cast.step()},of:k=>cast.actors.filter(a=>a.kind===k&&!a.gone),count:n=>heard.filter(h=>h[0]===n).length}
}
const hare={name:'Hare',r:.3,kg:4,hp:5,group:'small',speed:0,fixed:true}
{
 // A hungry hunter finds prey, bites it to the end, and is full.
 const t=stage({poodle:from(dogs,'poodle'),hare},[{kind:'poodle',at:[0,0]},{kind:'hare',at:[0,12]}])
 t.of('poodle')[0].needs.food=.95;t.go(20)
 assert.equal(t.of('hare').length,0);assert.equal(t.heard.find(h=>h[0]==='ended')[1].by,'poodle')
 assert(t.of('poodle')[0].needs.food<.4,'it has eaten')
}
{
 // Individuals differ, inside the ranges of their type.
 const t=stage({poodle:from(dogs,'poodle')},[{kind:'poodle',count:12,ring:[2,20]}]),bold=t.of('poodle').map(a=>a.nature.bold)
 assert.equal(new Set(bold).size,12);assert(bold.every(n=>n>=.5&&n<=.6))
}
{
 // Prey runs from a hunter. One that is starving weighs it up differently.
 const deer=from({name:'De',things:[{id:'deer',name:'Deer',is:'animal',group:'small',body}]},'deer'),wolf={name:'Wolf',group:'hunter',hunts:['small'],r:.5,fixed:true}
 const near=need=>{const t=stage({deer,wolf},[{kind:'deer',at:[0,17]},{kind:'wolf',at:[0,0]}]),a=t.of('deer')[0];Object.assign(a.nature,{bold:.5});a.needs.food=need;t.go(1.5);return a.wits.why}
 assert.equal(near(.2),'safety');assert.equal(near(1),'food','a starving one eats beside the wolf')
}
{
 // Lightning: a flash, harm by the one rule, and the wait between two.
 const storm=copy(dogs);storm.things[1].abilities={bite:false,lightning:{damage:3,range:30,every:6}}
 const t=stage({poodle:from(storm,'poodle',{mind:undefined,speed:0}),hare:{...hare,hp:100}},[{kind:'poodle',at:[0,0]},{kind:'hare',at:[0,20]}])
 let flashes=0,lit=false;for(let i=0;i<60*20;i++){t.cast.step();const on=t.cast.beams.length>0;if(on&&!lit)flashes++;lit=on}
 assert(flashes>=3&&flashes<=4,'every six seconds: '+flashes);assert.equal(t.of('hare')[0].hp,100-3*flashes);assert.equal(t.count('struck'),flashes)
}
{
 // An ability learnt while playing, and lost again. A rule can do it.
 const t=stage({poodle:from(dogs,'poodle',{mind:undefined}),hare:{...hare,hp:1e4}},[{kind:'poodle',at:[0,0]},{kind:'hare',at:[0,15]}]),a=t.of('poodle')[0]
 t.cast.act([{change:'who',to:{learn:'lightning'}}],{actors:{who:a}});assert(a.skills.some(k=>k.id==='lightning'))
 t.go(8);assert(t.of('hare')[0].hp<1e4)
 t.cast.act([{change:'who',to:{forget:'lightning'}},{change:'who',to:{learn:'nothing'}}],{actors:{who:a}});assert(!a.skills.some(k=>['lightning','nothing'].includes(k.id)))
}
{
 // A leap goes up and comes down where the ground is.
 const t=stage({raptor:from(dinosaurs,'raptor'),hare:{...hare,hp:1e4}},[{kind:'raptor',at:[0,0]},{kind:'hare',at:[0,10]}],{cast:dinosaurs}),a=t.of('raptor')[0];a.needs.food=1;for(const k of a.skills)k.ready=0
 let top=0;for(let i=0;i<60*8;i++){t.cast.step();top=Math.max(top,a.p[2])}
 assert(top>1.6,'it left the ground: '+top);a.leap=null;a.skills=[];t.go(.2);assert(Math.abs(a.p[2]-.8)<.01)
}
{
 // A blast can end the one who made it, and nothing loops for ever.
 const bomb=copy(dogs);bomb.things[1].habits=[{every:.3,if:{near:'friend',within:60},do:[{blast:20,damage:1000},{gather:60},{scare:60}]}]
 assert.deepEqual(castCheck.check(bomb),[]);const t=stage({poodle:from(bomb,'poodle')},[{kind:'poodle',count:12,ring:[2,20]}]);t.go(5);assert(t.of('poodle').length<=1)
}
{
 // A crowd where everyone has every skill stays within the work limit, and
 // everybody still gets a turn.
 const busy=copy(dogs);busy.things[1].abilities={bite:{every:.3},lightning:{every:1,damage:1},roar:{every:2},ray:{every:.3,damage:1}};busy.things[1].hunts=['hunter','small'];busy.things[1].hp=1e5
 const rats=from(busy,'poodle',{group:'small',hunts:['hunter']}),t=stage({poodle:from(busy,'poodle'),rat:rats},[...Array(5)].flatMap(()=>[{kind:'poodle',count:12,ring:[2,40]},{kind:'rat',count:12,ring:[2,40]}]))
 assert.equal(t.cast.actors.length,120)
 let most=0;const from0=performance.now();for(let i=0;i<60*20;i++){t.cast.step();most=Math.max(most,t.cast.skills.spent)}
 const each=(performance.now()-from0)/1200
 assert(most<=3000+120*10,'work for each look: '+most);assert(t.of('poodle').every(a=>a.skills.some(k=>k.used)),'nobody waits for ever')
 console.log('120 fighting characters: '+each.toFixed(3)+' ms a step, most work in a look '+most);assert(each<4)
}
// The same seed plays the same way.
{const run=()=>{const t=stage({raptor:from(dinosaurs,'raptor'),horned:from(dinosaurs,'horned')},[{kind:'raptor',count:3,ring:[10,20]},{kind:'horned',count:3,ring:[5,20]}],{cast:dinosaurs});t.go(30);return t.cast.actors.map(a=>[a.kind,a.hp,...a.p])};assert.deepEqual(run(),run())}
console.log('Casts: types, checks, skills, minds and the work limit passed')
