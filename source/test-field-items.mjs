import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,frame,data,restore} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
const geo=Function(source('joinery')+';return createJoinery()')()
const table=geo.recipes.findIndex(r=>r[0]==='trestle')+1
const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const rows=()=>JSON.parse(data.get('perigee.loose.v1')).items
let notice,eaten=0,savedPatient,props,rigs=[]
function boot(names=['Red deer','Mallard duck']){
 g.at(0,-36)
 Object.assign(g.s,{yaw:0,feet:0,tilt:.94,jump:0,third:true})
 frame()
 const build=Function('s','fieldcraft','$','localStorage','trail','alpine','notify','names',`
 const species=names,room='',panel='',earthBoot={state:{}}
 let paused=false
 const family=t=>t===1?'Birds':'Mammals',menu=v=>paused=v
 const view=p=>p
 `+source('field-items')+';return globalThis.fieldItems')
 props=build(g.s,g.kit,g.$,storage,{eat(){eaten++},wake(...args){savedPatient=args}},{local:()=>[0,-36],hydro:()=>m},text=>notice=text,names)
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
assert(Math.hypot(rows()[0].x,rows()[0].y+34)<.1,'the duck stays where it was put')
assert(rows()[1].y<-33.9,'the egg lands within reach')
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
tick(.5)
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

// Every animal in the game fits every kind of table, at up to real size, and
// keeps its true size in the save. Use the shipping roster and rig bounds.
const roster=Function(source('wild')+';return species')()
Function(source('rest-shapes'))()
assert.equal(restShapes.length,roster.length)
const largest=globalThis.restShapes.map((v,type)=>[type,Math.max(v[1]-v[0],v[3]-v[2])]).sort((a,b)=>b[1]-a[1])[0][0]
function tableWorld(key){
 m.resetWorld();restore(new Map([['perigee.loose.v1','{"items":[]}']]));boot(roster)
 const recipe=geo.recipes.findIndex(r=>r[0]===key)+1
 assert(g.forge.campEdit(0,0,[4,recipe,300,24,0x70432a,0,-34000,0,0,0,0],234))
 tick()
}
function centre(b){
 const [x0,x1,y0,y1]=restShapes[b.type].map(v=>v/100*b.scale),c=Math.cos(b.a),d=Math.sin(b.a)
 const x=(x0+x1)/2,y=(y0+y1)/2
 return {x:b.x+x*c-y*d,y:b.y+x*d+y*c,w:(x1-x0)/2,h:(y1-y0)/2}
}
function bring(type,scale,id=78,extra={}){
 corpses.push({id,type,scale,x:.35,y:-35.1,z:0,a:1,age:1,...extra})
 aim(.35,-35.1,.3);assert.equal(props.label,'Pick up',roster[type]);use()
 assert.equal(corpses.length,0)
}
const top=key=>key==='craftTable'?[.8,.55,.84]:[1.5,.825,.935]
for(const [key,types] of [['craftTable',roster.map((_,i)=>i)],['workTable',[0,5,13,14,largest]]]){
 tableWorld(key)
 const [w,h]=top(key)
 let z
 for(const type of types)for(const scale of [.3,1,2.6]){
  if(scale===.3&&type%9)continue
  bring(type,scale)
  aim(0,-34,.9);tick(.3)
  assert.equal(props.label,'Set on table',roster[type]);use()
  assert.match(notice,/On table/,roster[type])
  tick(.6)
  const o=rows()[0],b=rigs[0],c=centre(b)
  assert(o.anchor);assert.equal(o.scale,scale,'the save keeps the real size')
  assert(b.flat&&b.scale<=scale)
  z??=b.z;assert.equal(b.z,z)
  assert(Math.hypot(c.x,c.y+34)<.12,roster[type]+' is centred where the player aimed')
  assert(c.w<=1.22*w&&c.h<=h,roster[type]+' fits')
  assert(b.scale===scale||c.w>.6*w||c.h>.6*h,roster[type]+' is only as small as it needs to be')
  use();assert(props.options.some(v=>v.name==='Prepare food'&&!v.disabled),roster[type])
  assert(props.take());tick()
  aim(.35,-35.1,0);use();tick(.6)
  assert.equal(rigs[0].scale,scale,'full size on the ground')
  props.save();data.set('perigee.loose.v1','{"items":[]}');boot(roster);tick()
 }
}
console.log(roster.length,'animals lifted, set on a crafting table, worked and returned at full size')

// Products share the table with a large animal. Neither overlaps, and the
// same layout is recovered from a save that knows nothing about fits.
tableWorld('craftTable')
bring(0,1);aim(0,-34,.9);tick(.3);use();tick(.6)
const alone=rigs[0].scale
use()
for(const label of ['Skin','Remove horns']){
 while(!props.options.some(v=>v.name===label))props.controls('ArrowDown')
 choose(label);tick(2);tick(.6)
}
const parts=rows()
assert.deepEqual(parts.map(o=>o.kind).sort(),[0,5,6])
const layout=()=>{
 const b=rigs[0],c=centre(b)
 for(const o of rows())if(o.kind){
  const [w,h]=o.kind===5?[.1,.14]:[.19,.17]
  assert(Math.abs(o.x-c.x)>=w+.86*c.w-.001||Math.abs(o.y-c.y)>=h+.86*c.h-.001,'deer covers '+o.kind)
 }
 return b.scale
}
assert(layout()<=alone)
assert(!JSON.stringify(parts).includes('fit'))
const full=new Map(data)
m.resetWorld();restore(full);boot(roster);tick();tick(.6)
layout()
console.log('Deer, hide and horns share a crafting table before and after reload')

// Hatched visitors carry a string combat key. They can be used too, but
// downed companions still cannot.
tableWorld('craftTable')
bring(13,1.7,'local/4',{ref:{visitor:true,id:912}})
props.save();assert.equal(rows()[0].id,912)
aim(0,-34,.9);tick(.3);use();assert(rows()[0].anchor)
corpses.push({id:'local/5',type:0,scale:1,x:.35,y:-35.1,z:0,a:0,age:1,ref:{id:5}})
aim(.35,-35.1,.3);assert.notEqual(props.label,'Pick up')
corpses.length=0
console.log('Hatched animals accepted, companions protected')

// Put a stick exactly where the player points, without moving the stone.
tableWorld('workTable')
data.set('perigee.loose.v1',JSON.stringify({items:[2,1].map((kind,i)=>({kind,type:0,scale:1,id:0,x:.3*i,y:-35.1,z:0,yaw:0}))}))
boot(roster)
for(const [x,at] of [[0,-.8],[.3,.8]]){
 tick(.1)
 aim(x,-35.1,.05);use();aim(at,-34.1,.935);tick(.3);use();tick(.5)
}
assert(Math.abs(rows()[0].x+.8)<.08&&Math.abs(rows()[1].x-.8)<.08,JSON.stringify(rows()))
console.log('Objects land where the player points')
