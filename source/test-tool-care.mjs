// Tools come in grades and wear with the blows that land. Dev mode has the
// standard ones, which never wear. What is saved is one more entry in the pack,
// and packs from before it, or with nonsense in it, still open.
import assert from 'node:assert/strict'
globalThis.testTrials={timber:true}
const {game,data,restore}=await import('./timber-fixture.mjs')
const kit=game.kit,pack=kit.goods,care=globalThis.toolCare,{grades}=makings.care,byGrade=Object.fromEntries(grades.map(g=>[g.key,g]))
const bag=()=>JSON.parse(data.get('perigee.pack.v1')),$=key=>game.$('make'+key),near=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' is '+b)
globalThis.room=''
// The switches of Dev lab, shared with the running game.
const dev=flags=>{for(const k in testTrials)delete testTrials[k];Object.assign(testTrials,{timber:true},flags)}

// Who has the standard tools.
dev({materials:true});assert(care.standard(),'free materials bring the standard tools')
globalThis.room='crew';assert(!care.standard(),'not in a shared world')
data.set('nmc.fix','x');assert(care.standard(),"the owner's computer has them everywhere")
dev({materials:false,tools:false});assert(!care.standard(),'a choice in Dev lab counts first')
dev({materials:false,tools:true});data.delete('nmc.fix');assert(care.standard())
globalThis.room='';pack.kit={pick:{grade:'diamond',worn:8000}}
assert.equal(care.of('pick').grade.key,'standard');assert.equal(care.pace('pick'),1);assert.equal(care.force('pick'),1);assert.equal(care.state('pick'),'');assert.equal(care.look('pick'),null)
care.use('pick');assert.equal(pack.kit.pick.worn,8000,'dev mode wears nothing');assert.match(care.stops({tool:'pick',grade:'iron'}),/Dev mode/)

// Off, the diamond pick is there again, 100% worn, slow and not broken.
dev({materials:false,tools:false})
assert.equal(care.title('pick'),'Diamond pickaxe');assert.equal(care.state('pick'),'100% worn');near(care.pace('pick'),1.5*.55)
care.use('pick');assert.equal(pack.kit.pick.worn,8000)

// Every blow counts one, the last quarter slows it down, a repair costs its share.
delete pack.kit
assert.equal(care.state('pick'),'0% worn');near(care.pace('pick'),1)
for(let i=0;i<450;i++)care.use('pick')
near(care.of('pick').worn,.75);near(care.pace('pick'),1);assert(bag().goods.kit.pick.worn>=440,'saved on the way')
for(let i=0;i<75;i++)care.use('pick')
assert(care.pace('pick')<.8&&care.pace('pick')>.75);assert.deepEqual(care.repair('pick'),{log:2})
for(let i=0;i<500;i++)care.use('pick')
assert.equal(care.state('pick'),'100% worn');near(care.pace('pick'),.55);assert.equal(bag().goods.kit.pick.worn,600)
kit.trade('log',0,true);pack.coins=5000;kit.trade('log',9,true)
const logs=kit.logs;$('pickRepair').onclick();assert.equal(kit.logs,logs-2);assert.equal(care.state('pick'),'0% worn');near(care.pace('pick'),1)
$('pickRepair').onclick();assert.equal(kit.logs,logs-2,'nothing to repair')

// Upgrades are paid once, in ore, gems and coins, and only upwards.
$('pickDiamond').onclick();assert.equal(care.of('pick').grade.key,'standard','no diamonds, no pick')
Object.assign(pack,{iron:4,Diamond:3,coins:200});$('pickDiamond').onclick()
assert.deepEqual([pack.iron,pack.Diamond,pack.coins],[0,0,0]);assert.deepEqual(bag().goods.kit.pick,{grade:'diamond',worn:0})
assert.equal(care.pace('pick'),1.5);assert.equal(care.look('pick').gem,1)
Object.assign(pack,{copper:9,coins:99});$('pickCopper').onclick();assert.equal(care.of('pick').grade.key,'diamond');assert.equal(pack.copper,9)
assert.equal(care.of('axe').grade.key,'standard','each tool has its own')
$('axeCopper').onclick();assert.equal(care.of('axe').grade.key,'copper')
$('swordCopper').onclick();assert.equal(care.of('longsword').grade.key,'standard','coins ran out? '+pack.coins)

// The pack opens again as it was, and nonsense is a new standard tool.
restore([...data]);dev({materials:false,tools:false});assert.equal(care.of('pick').grade.key,'diamond')
for(const kit of [undefined,null,7,{pick:null},{pick:{grade:'cheese',worn:'x'}},{pick:{worn:-4}},{pick:{grade:'iron',worn:1e99}}]){
 game.kit.goods.kit=kit;const o=care.of('pick');assert(o.worn>=0&&o.worn<=1);assert(byGrade[o.grade.key]);care.use('pick')
}
dev()
console.log('Tools have grades, wear and repairs, and dev mode has none of it')
