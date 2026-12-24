import {aimingCode} from './aiming-fixture.mjs'
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,frame,data,restore} from './timber-fixture.mjs'
const source=n=>read('public/'+n+'.js','utf8')
const geo=Function(source('makings')+source('joinery')+';return createJoinery()')()
const table=geo.recipes.findIndex(r=>r[0]==='trestle')+1
globalThis.lifeProfiles=Function(source('lives')+';return lifeProfiles')()
const storage={setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}
const rows=()=>JSON.parse(data.get('perigee.loose.v1')).items
let notice,eaten=0,savedPatient,props,rigs=[]
function boot(names=['Red deer','Mallard duck']){
 g.at(0,-36)
 Object.assign(g.s,{yaw:0,feet:0,tilt:.94,jump:0,third:true})
 frame()
 const build=Function('s','fieldcraft','$','localStorage','trail','alpine','notify','names',`
 const species=names,lifeProfiles=[{sexes:{horn:'antler'}},{sexes:{horn:'none'}}],room='',panel='',earthBoot={state:{}}
 let paused=false
 const family=t=>t===1?'Birds':'Mammals',menu=v=>paused=v
 const view=p=>p
 `+aimingCode+source('makings')+source('field-items')+';return globalThis.fieldItems')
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
{
 // The table is let go where it is, with its load on it.
 const at=g.kit.counterAnchor(anchor)
 assert(at&&!at.preview&&Math.abs(at.x-origin)>.15,'the worktop stays where it was let go')
 assert(Math.abs(rigs[0].x-at.x)<.02,'and keeps its load')
}
reloadTable();aim(.45,-34,.93)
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

// Every animal in the game can be worked at every kind of table, always at
// its real size: on the table if it fits, otherwise on the ground beside it.
const roster=Function(source('wild')+';return species')()
const natural=Function(source('lives')+';return lifeProfiles')().map(p=>p.scale)
Function(source('rest-shapes'))()
assert.equal(restShapes.length,roster.length)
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
const inside=(c,b,x,y,margin=0)=>{
 const d=Math.cos(b.a),e=Math.sin(b.a),u=(x-c.x)*d+(y-c.y)*e,v=(y-c.y)*d-(x-c.x)*e
 return Math.abs(u)<c.w+margin&&Math.abs(v)<c.h+margin
}
// Look along the animal for a part that the table does not cover.
const look=(c,b,high=1)=>{
 for(const k of [0,-.4,.4,-.8,.8]){
  aim(c.x+k*c.w*Math.cos(b.a),c.y+k*c.w*Math.sin(b.a),Math.min(.3,high/2))
  if(props.label==='Table actions')return
 }
}
const seen={}
for(const [key,w,h] of [['craftTable',.8,.55],['workTable',1.5,.825]]){
 tableWorld(key)
 const on=[],by=[]
 let z
 for(const type of roster.keys())for(const scale of new Set([natural[type],1])){
  bring(type,scale)
  aim(0,-34,.9);tick(.3)
  const [x0,x1,y0,y1]=restShapes[type].map(v=>v/100*scale)
  const fits=(x1-x0)/2<1.2*w&&(y1-y0)/2*(restShapes[type][5]?1:.7)<.93*h
  const label=props.label;use()
  tick(.6)
  const o=rows()[0],b=rigs[0],c=centre(b),what=roster[type]+' '+scale
  assert.equal(o.scale,scale);assert.equal(b.scale,scale,what+' keeps its size')
  if(o.anchor){
   assert.equal(label,'Set on table',what);assert.match(notice,/On table/)
   assert(c.w<=1.22*w&&c.y+c.h<=h-33.99&&c.y-.4*c.h>=-34.01-h,what+' has its body on the boards')
   z??=b.z;assert.equal(b.z,z);assert(b.flat)
   assert(Math.hypot(c.x,c.y+34)<.5&&Math.abs(c.x)+c.w<1.23*w+.01,what+' sits well on the boards')
  }else{
   assert(!fits,what+' should be on the table')
   assert.equal(label,'Set beside table',what);assert.match(notice,/Beside table/)
   assert(!b.flat&&Math.abs(b.z)<.3,what+' is on the ground')
   assert(!inside(c,b,0,-36,.35),what+' is clear of the player')
   for(const x of [-w,0,w])for(const y of [-h,0,h])assert(!inside(c,b,x,y-34),what+' is clear of the table')
   look(c,b,restShapes[type][4]/100*scale)
   assert.equal(props.label,'Table actions',what)
  }
  if(scale===natural[type])(o.anchor?on:by).push(type)
  use();assert(props.options.some(v=>v.name==='Prepare food'&&!v.disabled),what)
  assert(props.take());tick()
  assert.equal(rigs[0].scale,scale,what+' keeps its size in hand')
  aim(.35,-35.1,0);use();tick(.6)
  assert.equal(rigs[0].scale,scale)
  props.save();data.set('perigee.loose.v1','{"items":[]}');boot(roster);tick()
 }
 seen[key]=[on.length,by.length]
}
console.log('Animals worked on the table and beside it, all at real size:',JSON.stringify(seen))

// A deer fills the crafting table. Its parts are laid on the ground, and
// nothing changes size. On a longer table everything shares the top.
const act=label=>{
 for(let i=0;i<6&&!props.options.some(v=>v.name===label);i++)props.controls('ArrowDown')
 choose(label);tick(2);tick(.6)
}
for(const key of ['craftTable','fieldTable']){
 tableWorld(key)
 bring(0,1);aim(0,-34,.9);tick(.3);use();tick(.6)
 assert.equal(rigs[0].scale,1)
 use();act('Skin');if(!props.busy)use();act('Remove horns')
 const parts=rows()
 assert.deepEqual(parts.map(o=>o.kind).sort(),[0,5,6])
 assert.equal(rigs[0].scale,1);assert(parts[0].anchor)
 const c=centre(rigs[0])
 for(const o of parts)if(o.kind){
  assert.equal(!!o.anchor,key==='fieldTable',key)
  assert(o.anchor?!inside({...c,w:.86*c.w,h:.86*c.h},rigs[0],o.x,o.y):Math.hypot(o.x,o.y+36)<2.2,'part '+o.kind+' is in reach')
 }
 const full=new Map(data)
 m.resetWorld();restore(full);boot(roster);tick();tick(.6)
 assert.equal(rigs[0].scale,1);assert(Math.hypot(centre(rigs[0]).x-c.x,centre(rigs[0]).y-c.y)<.05)
}
console.log('Deer, hide and horns at real size before and after reload')

// An elephant is skinned and prepared on the ground. The meal is served on
// the table. A build 224 save that had one on the table lays it beside.
tableWorld('craftTable')
bring(13,natural[13]);aim(0,-34,.9);tick(.3);use();tick(.6)
let c=centre(rigs[0]);look(c,rigs[0])
use();choose('Skin')
props.lean([0,0,0])
const reach=new Float32Array(m.memory.buffer,m.portableCount(0),5)
assert(reach[0]>0&&Math.hypot(...reach.slice(1,4))<.86,'hands stay on the arms')
tick(2);tick(.6);assert.equal(rows().length,2)
assert(rows()[1].anchor,'the hide goes on the table')
act('Prepare food')
assert.deepEqual(rows().map(o=>[o.kind,!!o.anchor]),[[3,true],[5,true]])
const old=rows()[0]
data.set('perigee.loose.v1',JSON.stringify({items:[{...old,kind:0,type:13,scale:natural[13]}]}))
boot(roster);tick();tick(.6)
c=centre(rigs[0])
assert.equal(rigs[0].scale,natural[13]);assert(!rigs[0].flat&&!inside(c,rigs[0],0,-34))
console.log('Large animals worked beside the table, older saves laid out again')

// Hatched visitors carry a string combat key. They can be used too, but
// downed companions still cannot.
tableWorld('craftTable')
bring(0,1,'local/4',{ref:{visitor:true,id:912}})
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
