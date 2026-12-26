// Packages (docs/casts.md): a villager is written once, trades are laid over
// it, and one of them can gain or lose a whole trade while a game runs.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const file=n=>read('public/'+n+'.js','utf8')
for(const n of ['makings','elbow-room','frames','warmth','effects','game-check','cast-body','cast-skills','cast-check','weighing','cast-mind'])Function(file(n))()
const {castCheck,effects}=globalThis,createCast=Function(file('game-cast')+'\nreturn createCast')()
const model={parts:[{shape:'box',size:1,color:'#808080'}]}
const village={name:'Village',things:[
 {id:'medicine',name:'Medicine',kind:'package',about:'Treats wounds',abilities:{mend:{amount:8,range:6}},nature:{social:[.7,1]},effects:{damage:{gives:.5}},habits:[{every:9,if:{hurt:.5},do:[{heal:1}]}]},
 {id:'science',name:'Science',kind:'package',about:'Looks at everything',drives:{look:{base:.4}},nature:{curious:[.8,1]},abilities:{call:true},speed:3},
 {id:'villager',name:'Villager',is:'person',abstract:true,speed:4,abilities:{defend:true},model,effects:{damage:{gets:.8}}},
 {id:'farmer',name:'Farmer',is:'villager'},
 {id:'healer',name:'Healer',is:'villager',with:['medicine'],habits:[{every:5,do:[{voice:true}]}]},
 {id:'scholar',name:'Scholar',is:'healer',with:['science'],nature:{curious:[.1,.2]},abilities:{call:false}},
 {id:'rock',name:'Rock',is:'thing',model,fixed:true}]}
assert.deepEqual(castCheck.check(village),[])
const book=castCheck.complete(village),of=id=>book.things.get(id)

// ---- What each has once it is loaded.
assert.equal(book.things.has('medicine'),false,'a package never stands in a world')
assert.deepEqual(of('farmer').skills.map(k=>k.id),['defend']);assert.equal(of('farmer').packages,undefined)
assert.deepEqual(of('healer').skills.map(k=>k.id),['defend','mend','habit0','habit1'],'its own habit and that of the package')
assert.deepEqual(of('healer').effects,{damage:{gets:.8,gives:.5}});assert.deepEqual(of('healer').nature.social,[.7,1]);assert.equal(of('healer').kind,'creature')
assert.deepEqual(of('scholar').packages,['medicine','science'],'a type hands its packages down')
assert.deepEqual(of('scholar').nature.curious,[.1,.2],'its own word wins');assert(!of('scholar').skills.some(k=>k.id==='call'),'it can refuse a part')
assert.equal(of('scholar').speed,3,'a package comes over the type');assert.equal(of('scholar').drives.look.base,.4);assert.equal(of('scholar').drives.look.hours,1)
{
 const rows=castCheck.rows(village);assert.deepEqual(rows.uses,[{whole:'healer',part:'medicine'},{whole:'scholar',part:'science'}]);assert.equal(rows.things[0].abstract,1)
}
// ---- What is refused.
const refuses=(change,says)=>{const c=structuredClone(village);change(c.things);const out=castCheck.check(c);assert(out.some(p=>says.test(p)),says+' in '+JSON.stringify(out))}
refuses(t=>t[4].with=['magic'],/no package "magic"/);refuses(t=>t[4].with=['farmer'],/no package "farmer"/);refuses(t=>t[4].with=['medicine','medicine'],/different/);refuses(t=>t[4].with='medicine',/list/)
refuses(t=>t[0].model=model,/unknown field model/);refuses(t=>t[0].is='person',/stands alone/);refuses(t=>t[3].is='medicine',/not a type/);refuses(t=>{t[0]={id:'medicine',name:'Medicine',kind:'package'}},/brings nothing/);refuses(t=>t[0].abilities.mend.amount=1e6,/amount/)

// ---- Twenty from one record: alike in kind, different one by one, and the same again with the same seed.
const def=(id,more={})=>{const t=of(id);return {name:t.name,hp:t.hp,speed:t.speed,nature:t.nature,drives:t.drives,skills:t.skills,packages:t.packages,effects:t.effects,group:t.group,fixed:t.fixed,r:.4,hover:.5,kg:60,tags:[...t.packages||[]],team:'home',...more}}
const stage=(kinds,seed=7,secs=0)=>{const heard=[],cast=createCast({kinds,most:60,learn:book.learn},{floor:()=>0,gravity:()=>9.81,player:()=>({p:[900,900,1],v:[0,0,0],yaw:0})},(n,f)=>heard.push([n,f]),seed,{setup:{start:[]}});return {cast,heard,go:s=>{for(let i=0;i<s*60;i++)cast.step()}}}
{
 const people=seed=>{const {cast}=stage({healer:def('healer')},seed);return Array.from({length:20},(_,i)=>JSON.stringify(cast.make('healer',{p:[i*4,0,.5]}).nature))}
 const one=people(3);assert.equal(new Set(one).size,20);assert.deepEqual(people(3),one);assert.notDeepEqual(people(4),one)
}
// ---- One learns a trade. Those beside it, and its record, stay as they were.
{
 const {cast,go}=stage({farmer:def('farmer',{mind:[]}),rock:def('rock',{hp:40})}),a=cast.make('farmer',{p:[0,0,.5]}),b=cast.make('farmer',{p:[3,0,.5]}),rock=cast.make('rock',{p:[0,3,.5]}),id=a.id
 const tell=(who,to)=>cast.act([{change:'who',to}],{actors:{who}})
 b.hp=50;go(4);assert.equal(b.hp,50,'nobody can help yet')
 tell(a,{learn:'medicine'});assert.equal(a.id,id);assert(a.tags.includes('medicine')&&!b.tags.includes('medicine'));assert.equal(a.effects.damage.gives,.5);assert.equal(b.effects.damage.gives,1);assert(a.nature.social>=.7);assert.equal(a.def,b.def)
 go(4);assert(b.hp>55,'the new healer treats the other: '+b.hp);const all=a.skills.length;tell(a,{learn:'medicine'});assert.equal(a.skills.length,all,'once is enough')
 tell(a,{forget:'medicine'});const was=b.hp;go(4);assert.equal(b.hp,was);assert(!a.tags.includes('medicine'));assert.equal(a.effects.damage.gives,1);assert.equal(a.effects.damage.gets,.8);assert.deepEqual(a.skills.map(k=>k.id),['defend'])
 // A rock with a trade is still that rock, where it was.
 assert.equal(rock.wits,undefined);b.hp=50;const at=[...rock.p];tell(rock,{learn:'medicine'});tell(rock,{learn:'science'});tell(rock,{team:'home'});go(4)
 assert(b.hp>55);assert.deepEqual(rock.p,at);assert.equal(rock.kind,'rock');assert.equal(rock.drives.look.base,.4);assert.equal(rock.def.drives,undefined);assert(rock.nature.curious>=.8)
 tell(rock,{forget:'science'});assert.equal(rock.drives.look,undefined)
}
// ---- `forget` never takes what the kind itself has.
{
 const {cast}=stage({healer:def('healer')}),a=cast.make('healer',{p:[0,0,.5]});cast.act([{change:'who',to:{forget:'medicine'}}],{actors:{who:a}});assert(a.tags.includes('medicine'));assert(a.skills.some(k=>k.id==='mend'))
}
console.log('Packages: laid over a type, twenty individuals, learnt and lost by one alone')
