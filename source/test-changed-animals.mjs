// A record that changes a built-in animal while the game runs: the running
// game works out the same numbers as the build, only what may change does, and
// everything is back afterwards. No engine build is needed for any of it.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
import {records} from './records.mjs'
const js=n=>read('public/'+n+'.js','utf8')
Object.assign(globalThis,Function(js('wild')+js('reserves').split('function reservePoint')[0]+js('lives')+';return {species,wildlife,reserves,lifeProfiles}')())
Function(js('natures')+js('decide'))()
const at=n=>species.indexOf(n),kinds=records(species),K=animalKinds,shipped=JSON.stringify(lifeProfiles),drivesThen=JSON.stringify(species.map((_,t)=>natures.of(t)))
// What the page works out is what the build wrote into the engine, to the bit.
{const p=K.profilesOf(kinds,species,wildlife,reserves),d=K.driven(p,kinds,species);assert.equal(K.tell(m,p.map((q,i)=>K.wire(q,d[i]))),0,'the page and the engine disagree about unchanged animals')}
assert.equal(K.give(m),0,'nothing to give before the first change')
const lamb={id:"kindLion",name:"Kind lion",kind:'change',wild:'Lion',life:{run:15,fierce:.1,quarry:[1,20]},hunts:['bird'],nature:{bold:[0,.1]},drives:{rest:{base:.1}}},cast={name:'Kind lions',things:[lamb]}
assert.deepEqual(castCheck.check(cast),[]);assert.deepEqual(castCheck.missing(cast),[]);assert.equal(castCheck.complete(cast).things.size,0,'a change stands nowhere')
assert.equal(castCheck.rows(cast).things[0].kind,'change')
const lion=at('Lion'),zebra=at('Zebra'),calm=decide.nature(lion,5,'bold'),before=lifeProfiles[lion]
assert.deepEqual(K.set(kinds,cast.things),['Lion'])
const t0=performance.now(),told=K.give(m);const took=performance.now()-t0
assert.equal(told,1,'one kind differs in the engine')
assert.equal(lifeProfiles[lion],before,'the same object, others hold on to it')
assert.deepEqual([before.gait.run,before.fierce],[15,.1]);assert(!before.prey.includes(zebra)&&before.prey.includes(at('Flamingo')));assert(!lifeProfiles[zebra].predators.includes(lion))
assert.equal(natures.of(lion).drives.rest[0],.1);assert(decide.nature(lion,5,'bold')<=.1&&calm>.1)
assert.equal(K.give(m),0,'given once')
// In a room with others, and afterwards, all is as it was.
assert.equal(K.give(m,false),1);assert.equal(JSON.stringify(lifeProfiles),shipped);assert.equal(K.give(m),1)
K.set(kinds,[]);assert.equal(K.give(m),1);assert.equal(JSON.stringify(lifeProfiles),shipped);assert.equal(JSON.stringify(species.map((_,t)=>natures.of(t))),drivesThen);assert(decide.nature(lion,5,'bold')===calm)
// A lighter animal changes who can catch it.
K.set(kinds,[{wild:'Elephant',kg:300}]);K.give(m);assert(lifeProfiles[at('Elephant')].sexes.kg===300);K.set(kinds,[]);K.give(m)
assert.throws(()=>K.set(kinds,[{wild:'Lion',hunts:['jelly']}]),/Lion/);assert.throws(()=>K.set(kinds,[{wild:'Lyon'}]),/no animal/);assert.throws(()=>K.changed(kinds[lion],{life:{party:[1,2]}}),/stays/)
K.set(kinds,[]);assert.equal(K.give(m),0)
// What stands for everybody holds in a room too, and a game's own comes on top of it for a while.
K.stand(kinds,[{wild:'Lion',life:{run:14}},{wild:'Zebra',life:{run:9}}]);assert.equal(K.give(m,false),2);assert.equal(before.gait.run,14)
K.set(kinds,[{wild:'Lion',life:{fierce:.1}}]);K.give(m);assert.deepEqual([before.gait.run,before.fierce,lifeProfiles[zebra].gait.run],[14,.1,9]);K.give(m,false);assert(before.gait.run===14&&before.fierce>.1)
K.set(kinds,[]);K.stand(kinds,[]);K.give(m);assert.equal(JSON.stringify(lifeProfiles),shipped)
const say=q=>castCheck.check({name:'Test',things:[{id:'a',name:'Aa',kind:'change',wild:'Lion',...q}]}).join()
assert.equal(say({name:'Lion'}),'')
for(const [q,why] of [[{life:{party:[1,3]}},/cannot change while/],[{life:{run:99}},/from 0.02 to 20/],[{is:'animal'},/stands alone/],[{body:{}},/unknown field body/],[{wild:undefined},/is missing/],[{nature:{bold:false}},/lowest, highest/]])assert.match(say(q),why)
console.log('Animals changed while the game runs, and back again: '+took.toFixed(1)+' ms for all '+species.length)
