import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,frame,data,restore} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
const geo=Function(source('joinery')+';return createJoinery()')()
const table=geo.recipes.findIndex(r=>r[0]==='trestle')+1
const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const rows=()=>JSON.parse(data.get('perigee.loose.v1')).items
let notice,eaten=0,savedPatient,props,rigs=[]
function boot(){
 g.at(0,-36)
 Object.assign(g.s,{yaw:0,feet:0,tilt:.94,jump:0,third:true})
 frame()
 const build=Function('s','fieldcraft','$','localStorage','trail','alpine','notify',`
 const species=['Red deer','Mallard duck'],room='',panel='',earthBoot={state:{}}
 let paused=false
 const family=t=>t===1?'Birds':'Mammals',menu=v=>paused=v
 const view=p=>p
 `+source('field-items')+';return globalThis.fieldItems')
 props=build(g.s,g.kit,g.$,storage,{eat(){eaten++},wake(...args){savedPatient=args}},{local:()=>[0,-36],hydro:()=>m},text=>notice=text)
}
boot()
assert(g.forge.campEdit(0,0,[4,table,300,24,0x70432a,0,-34000,0,0,0,0],234))
const corpses=[{id:37,type:1,scale:.6,x:0,y:-34.85,z:0,age:1}]
function tick(t=.05){
 frame(t);rigs=[]
 props.populate(m,corpses,0,-36,(b,owner)=>{assert.equal(owner,-5);rigs.push(b)})
}
function aim(x,y,z){g.s.yaw=Math.atan2(x,y+36);g.s.tilt=Math.atan2(1.72-z,Math.hypot(x,y+36));tick()}
function use(){tick();assert(g.kit.beamKey('Enter'));tick()}
function choose(label){
 const option=props.options.find(v=>v.name===label)
 assert(option&&!option.disabled,label)
 props.choose(props.options.indexOf(option));tick(.6)
}
tick()
assert.equal(props.label,'Pick up')
use()
assert.equal(corpses.length,0)
aim(0,-34,.935);assert.equal(props.label,'Set on table')
use()
assert.equal(props.label,'Table actions')
assert(Math.abs(rows()[0].z-.935)<.01)
assert(rows()[0].anchor)
use();choose('Collect egg')
assert.equal(props.camera({}).buildThird,false)
assert(g.s.third)
assert.equal(rows().length,1,'no early product')
tick(1.1)
assert.deepEqual(rows().map(v=>v.kind),[0,10])
assert(props.options.some(v=>v.name==='Make egg dish'))
assert(Math.hypot(rows()[1].x,rows()[1].y+34.15)<.15)
assert(Math.hypot(rows()[1].x-rows()[0].x,rows()[1].y-rows()[0].y)>.5)
assert(props.camera({}).workLean[1]>.75)
props.controls('ArrowUp');assert(!props.options.some(v=>v.name==='Collect egg'))
const snapshot=new Map(data)
choose('Prepare food');tick(1.1)
assert.equal(rows()[0].kind,3)
choose('Eat')
assert.equal(eaten,1);assert.deepEqual(rows().map(v=>v.kind),[10])
assert(props.busy&&props.take());tick()
assert(props.priority&&!props.busy)
function reloadTable(){
 m.resetWorld();restore(snapshot);boot()
 const duck=rows()[0]
 aim(duck.x,duck.y,duck.z+.11)
}
reloadTable()
assert.equal(props.label,'Table actions')
assert.equal(rigs.length,1)
const id=rows()[0].anchor[0].split(':').map(Number)
use();choose('Pluck')
assert(g.forge.campEdit(...id,[0],235));tick(1.2)
assert(!g.kit.counterAnchor(rows()[0].anchor))
assert.equal(rows().length,2,'interrupted work must not generate parts')
assert(rigs[0].z<.9,'duck falls to next physical support')
console.log('Lift, tabletop, first-person work, food, egg, reload and broken support passed')

// Exercise a second loose prop on the same assembly, using the actual
// board reference. Check that unbinding recovers both parts.
const saved=JSON.parse(snapshot.get('perigee.loose.v1'))
saved.items[1].kind=1
snapshot.set('perigee.loose.v1',JSON.stringify(saved))
reloadTable()
use();choose('Keep head');tick(1.2)
choose('Attach');tick(1.2)
assert.deepEqual(rows().map(o=>o.kind),[8])
aim(0,-34,1.69)
choose('Unbind');tick(1.2)
assert.deepEqual(rows().map(o=>o.kind),[7,1])
console.log('Joined a trophy staff, then recovered both pieces')
reloadTable()
const {x:origin,anchor}=rows()[0]
aim(.45,-34,.93)
assert(g.kit.moveGroupSize>1)
assert(g.kit.padMove())
g.s.yaw+=.6;tick(.05)
assert(g.kit.counterAnchor(anchor)?.preview,'carrying a loaded table should retain its attachments')
assert(Math.abs(origin-rigs[0].x)>.15)
props.save()
assert.deepEqual(rows()[0].anchor,anchor)
assert.equal(rows()[0].x,origin,'preview must not change the save')
assert(g.kit.beamKey('Backspace'));tick()
assert(Math.abs(rigs[0].x-origin)<.01,'cancel restores the worktop and load')
assert(g.forge.campEdit(...id,[6,450,-34000,882,0,0,0],234))
tick()
const moved=g.kit.counterAnchor(anchor)
assert(Math.abs(moved.x-origin-.45)<.005&&Math.abs(rigs[0].x-moved.x)<.005)
console.log('Moving an intact table carries the duck on its own board')
const empty=new Map(snapshot)
empty.set('perigee.loose.v1','{"items":[]}')
m.resetWorld();restore(empty);boot()
corpses.push({id:77,type:1,scale:.6,x:0,y:-34.85,z:0,vx:0,vy:0,vz:0,age:1,patient:{id:77,kind:0,critical:true,pet:false}})
tick();use();aim(0,-34,.935);use()
assert(rows()[0].anchor&&rows()[0].patient.critical)
aim(.46,-34,.935);assert(props.priority)
assert(props.primary());choose('Apply wrap')
props.controls('Escape');tick(3)
assert(!savedPatient&&rows()[0].patient)
aim(0,-34,.935);use();choose('Apply wrap');tick(2.1)
assert.equal(savedPatient[0].id,77)
assert.equal(rows().length,0)
console.log('Loaded worktop priority, cancel treatment and rescue passed')

m.resetWorld();restore(empty);boot()
function tryLargeBird(){
 corpses.push({id:78,type:1,scale:1.3,x:0,y:-34.85,z:0,age:1})
 tick();use();aim(0,-34,.935);use()
}
tryLargeBird()
assert.match(notice,/bigger table/i)
assert.match(props.label,/bigger table/i)
assert(!rows()[0].anchor)
m.resetWorld();restore(new Map([['perigee.loose.v1','{"items":[]}']]));boot()
const workshop=geo.recipes.findIndex(r=>r[0]==='workTable')+1
assert(g.forge.campEdit(0,0,[4,workshop,300,24,0x70432a,0,-34000,0,0,0,0],234))
tryLargeBird()
const large=rows()[0]
assert(large.anchor,'the wider worktop should support the same bird')
assert(Math.abs(large.x)+.77*1.3<1.5&&Math.abs(large.y+34)+.49*1.3<.825)
console.log('Full footprint enforced on small and large tables')
