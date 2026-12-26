// The forces of nature that a game can call: what the check allows, that a
// call finds its place and its time, that things flee it, get caught in it and
// hear of its end, that nobody's saved world is changed, and that the real
// engine pours, blows and hands one storm over to the next.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {species as listed} from '../worker/species.js'
import '../public/cast-skills.js'
const file=n=>read('public/'+n+'.js','utf8'),species=listed(file('wild'))
Function(file('effects'))();Function(file('game-check'))();Function(file('makings'))();Function(file('elbow-room'))();Function(file('frames'))();Function(file('warmth'))();Function(file('weighing'))();Function(file('cast-mind'))()
const {gameCheck,castSkills}=globalThis
const {createCast,narration}=Function(file('game-cast')+'\nreturn {createCast,narration}')(),gameRun=Function(file('games').split('// The referee')[0]+'return gameRun')()
assert.deepEqual(castSkills.forces,gameCheck.strikes,'characters know the same forces')

// ---- What the check says --------------------------------------------------
const chain={id:'chain',name:'Two storms and a wave',note:'n',icon:'storm',intro:'i',solo:true,minutes:5,vars:{score:0,n:0,p:4},show:[['Score','{score}']],modes:[{id:'m',name:'M',note:''}],results:[{title:'Over',text:''}],
 narrator:{watch:[{name:'gorge',at:[10,300],r:20},{name:'mouth',at:[0,-50],r:5}]},
 scene:{kinds:{cow:{name:'Cow',look:'crate',hover:.5,speed:5,hp:50,mind:[{flee:'hurricane',within:1000}]},hut:{name:'Hut',look:'camp',fixed:true,hp:10}},place:[{kind:'cow',at:[5,20]},{kind:'hut',at:[12,290]}],
  rules:[{on:'act',do:[{strike:'hurricane',name:'first',at:'gorge',toward:'mouth',power:3}]},
   {on:'strike',when:{who:'first'},add:{n:1},do:[{strike:'hurricane',name:'second',at:[0,500],power:'$p',after:30}]},
   {on:'strike',when:{who:'second'},do:[{strike:'tsunami',at:'gorge',power:5,harm:20,after:10}]},
   {on:'strike',when:{value:'tsunami'},set:{score:100}},
   {on:'touch',when:{who:'tsunami',what:'hut'},do:[{harm:'what',by:'damage'}]},
   {on:'ended',when:{who:'first'},add:{n:10}}]}}
const copy=o=>structuredClone(o),problems=(change=()=>{})=>{const g=copy(chain);change(g);return gameCheck.check(g,species).join('\n')}
assert.equal(problems(),'')
const deed=(o,g=()=>{})=>problems(q=>{q.scene.rules[0].do=[o];q.scene.rules.splice(1);q.scene.kinds.cow.mind=[];g(q)})
for(const k of gameCheck.strikes)assert.equal(deed({strike:k}),'',k)
assert.match(deed({strike:'plague'}),/must be one of/);assert.equal(deed({strike:'tsunami',reach:700}),'');assert.match(deed({strike:'rain',reach:700}),/only for tsunami/);assert.match(deed({strike:'meteor',wide:3}),/only for tornado/);assert.match(deed({strike:'tornado',at:'nowhere'}),/no place/)
assert.match(deed({strike:'tornado',toward:'mouth',heading:3}),/either/);assert.match(deed({strike:'fire',name:'cow'}),/already taken/);assert.match(deed({calm:'first'}),/that this game calls/)
assert.match(problems(q=>{q.solo=false}),/solo:true/)
assert(gameCheck.ownWorld(chain));assert(!gameCheck.ownWorld({...chain,scene:{kinds:{}}}));assert(!gameCheck.ownWorld({...chain,event:{}}))
assert(gameCheck.ownWorld({scene:{kinds:{}}},{things:new Map([['wizard',{skills:[{do:[{strike:'fire'}]}]}]])}),'a character that calls one counts')
const director={id:'d',name:'D',note:'n',rules:[{on:'saw',do:[{strike:'tornado'}]}],scene:{kinds:{}}}
assert.deepEqual(gameCheck.director(director,species),[]);director.rules[0].do=[{strike:'meteor'}];assert.match(gameCheck.director(director,species).join(),/changes the land/)
const wrong=[];castSkills.check({every:20,do:[{strike:'tornado',power:3,ring:40},{spawn:'cow',count:2}]},'h',(at,why)=>wrong.push(why));assert.deepEqual(wrong,[]);castSkills.check({every:20,do:[{strike:'cow'}]},'h',(at,why)=>wrong.push(why));assert.equal(wrong.length,1)

// ---- The chain, on a flat field ---------------------------------------------
function stage(game,{lasts=60,skills}={}){
 const player={p:[0,0,1],v:[0,0,0],yaw:0},calls=[],heard=[];let run
 const scene=copy(game.scene);if(skills)Object.assign(scene.kinds.cow,{skills,nature:{}})
 const world={floor:()=>0,gravity:()=>9.81,player:()=>player,strike(o,p){const t=cast.clock,q={o,p,t,stopped:false,at:[p[0],p[1]],r:40,get begun(){return cast.clock>=t+2},get over(){return q.stopped||cast.clock>=t+lasts},stop(){q.stopped=true}};calls.push(q);return q}}
 const cast=createCast(scene,world,(n,f)=>{heard.push([n,f]);run.hear(n,f)},5,narration(game))
 run=gameRun(game,game.modes[0],{act:cast.act,count:cast.count,owns:cast.owns,now:()=>cast.clock});cast.begin(run)
 return {cast,run,calls,heard,world,player,go(s){for(let i=0;i<s*60;i++)cast.step()}}
}
{
 const t=stage(chain),cow=t.cast.actors.find(a=>a.kind==='cow');t.run.hear('act',{value:'go'});t.go(1)
 assert.equal(t.calls.length,1);assert.deepEqual(t.calls[0].p.slice(0,2),[10,300]);assert(Math.abs(t.calls[0].o.heading-181.64)<.1,'it goes to the mouth')
 assert.equal(t.cast.count('hurricane'),1);assert.equal(t.run.vars.n,0,'it has not begun');const y=cow.p[1];t.go(4);assert(cow.p[1]<y-5,'the cow runs away');assert.equal(t.run.vars.n,1)
 t.calls[0].at=[10,200];t.go(.1);assert.equal(t.cast.whereIs('first')[1],200,'its name is a place that moves along')
 t.go(26);assert.equal(t.calls.length,1);t.go(4);assert.equal(t.calls.length,2);assert.equal(t.calls[1].o.power,4,'numbers of the game are filled in');assert.equal(t.cast.count('second'),1)
 assert(t.cast.actors.some(a=>a.kind==='hut'));t.go(16);assert.equal(t.calls[2].o.strike,'tsunami');assert.equal(t.run.vars.score,100);assert(!t.cast.actors.some(a=>a.kind==='hut'),'the wave took the hut')
 t.go(12);assert.equal(t.run.vars.n,11,'its end is heard');t.cast.act([{calm:'second'}],{});t.go(.1);assert(t.calls[1].stopped&&!t.calls[2].stopped);t.cast.leave();assert(t.calls[2].stopped,'they leave with the game')
}
// A blow from above, and a character that calls one by itself.
{
 const g=copy(chain);g.scene.rules=[{on:'beat',every:{seconds:1000},do:[{strike:'meteor',at:'gorge',harm:500}]}];const t=stage(g);t.cast.act([{strike:'meteor',at:'gorge',harm:500}],{});t.go(3);assert(!t.cast.actors.some(a=>a.kind==='hut'));assert(t.cast.actors.some(a=>a.kind==='cow'))
 const w=stage(chain,{skills:[castSkills.fit({name:'Storm',every:100,do:[{strike:'tornado',power:2},{spawn:'hut'}]})]});w.go(5);assert.equal(w.calls[0].o.strike,'tornado');assert.equal(w.cast.actors.filter(a=>a.kind==='hut').length,2)
}

// ---- forces.js --------------------------------------------------------------
{
 const poured=[],staged=[];Object.assign(globalThis,{s:{walk:true,climate:2},room:'',ownWorld:false,alpine:{hydro:()=>({pourWater:(...a)=>poured.push(a)}),local:()=>[0,0]},worldEvents:{stage:o=>{staged.push(o);return {over:false,stop(){this.over=true}}},options:()=>['Tornado'],glyphs:['<x/>']},gameIcons:{}})
 Function(file('forces'))();const {forces}=globalThis
 assert(gameIcons.tornado);assert.equal(forces.call({strike:'meteor'},0,0),null,'never in a saved world');assert.equal(forces.call({strike:'flood'},0,0),null);assert(forces.call({strike:'tornado',power:2},3.4,5));assert.deepEqual([staged[0].kind,staged[0].x,staged[0].power],['tornado',3,2])
 globalThis.ownWorld=true;const f=forces.call({strike:'flood',power:2,life:10},100,50);for(let i=0;i<700;i++)f.step(1/60);assert(f.over);assert.equal(poured.length,10);assert.deepEqual(poured[0],[100,50,900])
 const r=forces.call({strike:'rain',life:5},0,0);assert.equal(s.climate,3);const h=forces.call({strike:'thunderstorm',life:5},0,0);assert(r.over);assert.equal(s.climate,4);for(let i=0;i<310;i++)h.step(1/60);assert(h.over);assert.equal(s.climate,2,'the old weather is back')
 for(let i=0;i<12;i++)forces.call({strike:'fire'},i,0);assert.equal(forces.running.length,8);forces.calm();assert.equal(forces.running.length,0);globalThis.room='x';assert.equal(forces.call({strike:'fire'},0,0),null)
}
console.log('forces ok')
