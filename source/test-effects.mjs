// Giving and getting an effect are two settings, and neither touches anything
// else an object can do (docs/object-architecture.md). Three unrelated things
// show it: a sentinel that hurts and can't be hurt, a harmless jar that breaks,
// and an ordinary crate that says nothing.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','warmth','effects','game-check','cast-body','cast-skills','cast-check','weighing','cast-mind'])Function(file(n))()
const {effects,castCheck,gameCheck}=globalThis,createCast=Function(file('game-cast')+'\nreturn createCast')()
const kinds={
 sentinel:{name:'Sentinel',r:.5,kg:100,hp:50,effects:{damage:{gives:2,gets:false}}},
 jar:{name:'Jar',r:.5,kg:2,hp:10,effects:{damage:{gives:0}}},
 crate:{name:'Crate',r:.5,kg:20,hp:30}}
function stage(scene={}){
 const heard=[],player={p:[500,500,1],v:[0,0,0],yaw:0}
 const cast=createCast({kinds,...scene},{floor:()=>0,gravity:()=>9.81,player:()=>player},(name,f)=>heard.push([name,f]),7,{setup:{start:[]}})
 const meet=(who,what,by=4)=>{cast.act([{harm:'what',by}],{actors:{who,what}});cast.settle()}
 return {cast,heard,meet,make:(k,p=[0,0,1])=>cast.make(k,{p,v:[0,0,0]}),told:n=>heard.filter(h=>h[0]===n).length}
}

// ---- Who loses what, in all nine pairs.
{
 const lost=(a,b)=>{const t=stage(),one=t.make(a),two=t.make(b,[9,0,1]),was=two.hp;t.meet(one,two);return was-two.hp}
 const table=Object.fromEntries(Object.keys(kinds).map(a=>[a,Object.keys(kinds).map(b=>lost(a,b))]))
 assert.deepEqual(table,{sentinel:[0,8,8],jar:[0,0,0],crate:[0,4,4]})
}
{ // Nothing arrives, so nothing is told. The one that is hurt tells it once.
 const t=stage(),a=t.make('sentinel'),b=t.make('crate',[9,0,1]);t.meet(b,a);assert.equal(t.told('hurt'),0);t.meet(a,b);assert.equal(t.told('hurt'),1);assert.equal(t.heard.find(h=>h[0]==='hurt')[1].lost,8)
 // Harm without anybody behind it, such as a fall or the clock, counts as 1.
 t.cast.act([{harm:'who',by:5}],{actors:{who:b}});assert.equal(b.hp,17);t.cast.act([{harm:'who',by:5}],{actors:{who:a}});assert.equal(a.hp,50)
}
{ // A blast is a gift of whoever set it off. It throws what it can't hurt.
 const t=stage(),a=t.make('sentinel',[0,0,1]),b=t.make('crate',[2,0,1]),c=t.make('jar',[-2,0,1])
 t.cast.act([{blast:'who',size:8,harm:4,push:9}],{actors:{who:a}});t.cast.settle()
 assert.equal(a.hp,50);assert(b.hp<30&&c.hp<10);const far=30-b.hp
 const u=stage(),d=u.make('crate',[0,0,1]),e=u.make('crate',[2,0,1]);u.cast.act([{blast:'who',size:8,harm:4,push:9}],{actors:{who:d}});u.cast.settle();assert.equal(far,2*(30-e.hp))
 assert(Math.hypot(...b.v)>1);assert.deepEqual(b.v,e.v,'thrown alike, however much it hurts')
 const w=stage(),g=w.make('sentinel',[2,0,1]);w.cast.act([{blast:'here',size:8,harm:4,push:9}],{at:[0,0,1]});assert(g.v[0]>1,'what gets no damage is still thrown');assert.equal(g.hp,50)
}
{ // Collisions and movement are the same with every setting.
 const path=extra=>{
  const t=stage({kinds:{a:{r:.8,hp:9,kg:9,bounce:.6,weight:1,...extra},b:{r:.8,hp:9,kg:30,bounce:.6,weight:1}}}),a=t.cast.make('a',{p:[0,0,1],v:[9,0,0]}),b=t.cast.make('b',{p:[2.5,.2,1],v:[0,0,0]})
  for(let i=0;i<240;i++)t.cast.step();return [a.p,a.v,b.p,b.v,t.told('touch')]
 }
 const plain=path({});assert(plain[4]>0)
 for(const damage of [{gives:0},{gets:0},{gives:0,gets:0},{gives:100,gets:100}])assert.deepEqual(path({effects:{damage}}),plain)
}

// ---- One changes, the others of its kind and the definition do not.
{
 const t=stage(),a=t.make('crate'),b=t.make('crate',[9,0,1]),s=t.make('sentinel',[18,0,1])
 assert.equal(a.effects,effects.usual,'who says nothing shares one object');assert.equal(a.effects,b.effects)
 const change=(who,to)=>t.cast.act([{change:'who',to}],{actors:{who}})
 change(a,{effects:{damage:{gets:0}}});t.meet(s,a);t.meet(s,b);assert.equal(a.hp,30);assert.equal(b.hp,22)
 assert.equal(a.effects.damage.gives,1,'the other way stays');assert.deepEqual(effects.usual.damage,{gives:1,gets:1});assert(Object.isFrozen(effects.usual)&&Object.isFrozen(a.effects))
 change(a,{effects:{damage:{gets:true}}});t.meet(s,a);assert.equal(a.hp,22)
 change(s,{effects:{damage:{gives:0}}});t.meet(s,a);assert.equal(a.hp,22);assert.equal(kinds.sentinel.effects.damage.gives,2)
 change(s,{kind:'crate'});assert.equal(s.effects,effects.usual,'its next kind brings its own');change(b,{kind:'sentinel',effects:{damage:{gives:3}}});assert.deepEqual(b.effects.damage,{gives:3,gets:0})
 t.cast.act([{all:'crate',to:{effects:{damage:{gets:.5}}}}],{actors:{}});const was=a.hp;t.meet(null,a);assert.equal(was-a.hp,2)
}
{ // The player is one of them.
 const t=stage({player:{hp:20,effects:{damage:{gives:3,gets:.5}}}}),a=t.make('crate');t.meet(a,t.cast.you);assert.equal(t.cast.you.hp,18);t.meet(t.cast.you,a);assert.equal(a.hp,18)
}
{ // Gravity: one of them falls slower, drifts or rises, and weighs the same.
 const fall=gets=>{const t=stage({kinds:{ball:{name:'Ball',r:.5,kg:9,weight:1}}}),a=t.cast.make('ball',{p:[0,0,50],v:[0,0,0]});if(gets!==undefined)t.cast.act([{change:'who',to:{effects:{gravity:{gets}}}}],{actors:{who:a}});for(let i=0;i<60;i++)t.cast.step();assert.equal(a.kg,9);return a.p[2]-50}
 const plain=fall();assert(plain<-4&&plain>-6);assert.equal(fall(1),plain);assert.equal(fall(0),0);assert(Math.abs(fall(.5)-plain/2)<1e-9);assert(Math.abs(fall(-1)+plain)<1e-9)
 // What lies asleep notices.
 const t=stage({kinds:{ball:{name:'Ball',r:.5,kg:9,weight:1}}}),a=t.cast.make('ball',{p:[0,0,.5],v:[0,0,0]});for(let i=0;i<60;i++)t.cast.step();assert(a.asleep);t.cast.act([{all:'ball',to:{effects:{gravity:{gets:-.1}}}}],{actors:{}});for(let i=0;i<60;i++)t.cast.step();assert(a.p[2]>.8)
}

// ---- Records: types, checks, and what the server lists.
{
 const things=[{id:'guard',name:'Guard',is:'machine',abstract:true,effects:{damage:{gives:2,gets:0}}},{id:'old',name:'Old guard',is:'guard',effects:{damage:{gives:.5}},model:{parts:[{shape:'box',size:1,color:'#808080'}]},lore:{}}]
 const old=castCheck.complete({name:'x',things}).things.get('old');assert.deepEqual(old.effects,{damage:{gives:.5,gets:0}},'inherited one way at a time')
 const said=v=>castCheck.check({name:'Guards',about:'x',things:[{...things[1],is:undefined,kind:'object',type:'guard',about:'x',effects:v}]}).filter(p=>/effects/.test(p))
 for(const good of [{damage:{gives:0}},{damage:{gets:100}},{damage:{gives:true,gets:false}},{}])assert.deepEqual(said(good),[])
 for(const [bad,why] of [[false,/must be an object/],[{magic:{gives:1}},/unknown effect magic\. Known: damage, gravity/],[{damage:false},/must say gives/],[{damage:{gives:-1}},/from 0 to 100/],[{damage:{gets:'x'}},/true, false or a number/],[{damage:{takes:1}},/unknown field takes/],[{gravity:{gives:1}},/unknown field gives\. Known: gets/],[{constructor:{gives:1}},/unknown effect/]])assert(said(bad).some(p=>why.test(p)),JSON.stringify([bad,said(bad)]))
 // A built-in animal too, by a record of kind change.
 const change=v=>castCheck.check({name:'Kind',about:'x',things:[{id:'a',name:'A',about:'x',kind:'change',type:'lion',wild:'Lion',effects:v}]}).filter(p=>/effects/.test(p))
 assert.deepEqual(change({damage:{gets:0}}),[]);assert.equal(change({damage:{gets:-1}}).length,1)
}
{
 const base={id:'g',name:'G',note:'n',intro:'i',solo:true,vars:{},show:[['A','b']],modes:[{id:'a',name:'A',note:'n'}],results:[{title:'E',text:''}],scene:{kinds:{a:{name:'A',look:'crate',effects:{damage:{gets:0}}}},place:[{kind:'a',at:[1,1]}],player:{effects:{damage:{gives:2}}},rules:[{on:'touch',do:[{change:'who',to:{effects:{damage:{gets:1}}}}]}]}}
 const wrong=g=>gameCheck.check(g,[]).filter(p=>/effect/.test(p));assert.deepEqual(wrong(base),[])
 const g=structuredClone(base);g.scene.rules[0].do[0].to.effects.damage.gets=-2;g.scene.kinds.a.effects.damage={gives:101};assert.equal(wrong(g).length,2)
}
// Things that stand or drive in the world are changed by a record of their own.
{
 const say=o=>castCheck.check({name:'City things',about:'x',things:[{id:'lamp',name:'Lamp',about:'x',kind:'change',...o}]}),damage={damage:{gets:0}}
 for(const thing of castCheck.fixtures)assert.deepEqual(say({thing,effects:damage}),[],thing)
 for(const [o,why] of [[{thing:'spaceship',effects:damage},/one of/],[{thing:'car',hp:9,effects:damage},/only effects/],[{thing:'car',effects:{gravity:{gets:0}}},/damage/],[{thing:'car',wild:'Lion',effects:damage},/wild/],[{effects:damage},/wild/]])assert(say(o).some(p=>why.test(p)),why+' '+say(o))
 Function(file('kinds'))()
 assert.deepEqual([...castCheck.fixtures].sort(),['vehicle','titan',...Object.values(globalThis.kinds.list).filter(k=>k.street||k.building).map(k=>k.id)].sort(),'the names in cast-check.js are those of kinds.js')
}
console.log('Giving and getting damage are separate, and nothing else about an object changes')
