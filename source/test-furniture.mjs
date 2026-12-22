// A catalog entry is a paid assembly, not a separate scenery mesh.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game,wasm,frame,stems,data,restore} from './timber-fixture.mjs'
const {geo,shop,beams}=Function(read('public/joinery.js','utf8')+`
 const geo=createJoinery(),beams=new Map(),timberId=ids=>ids.join(':')
 const shop=timberWorkshop(geo,{beams,fallen:new Map(),timberId,address:key=>key==='duplicate'?[7,1]:[0,1],member(ids,pose,cm){
  const part={ids,key:timberId(ids),pose,cm,stage:3,placed:true}
  beams.set(part.key,part)
  return part
 }})
 return {geo,shop,beams}
`)()
const catalog=geo.recipes.slice(7)
assert.equal(new Set(catalog.map(r=>r[0])).size,catalog.length)
assert.equal(catalog[49][0],'wheel')
assert.equal(catalog[55][0],'forage')
assert.equal(catalog.length,71)
const broken=[]
for(const [i,[key,,cost]] of catalog.entries()){
 beams.clear()
 const recipe=i+8
 shop.replay([0,0],[4,recipe,300,24,0x70432a,0,0,0,0,0,0],'new')
 const list=[...beams.values()]
 assert(list.length>1&&list.length<192,key)
 for(const {pose:p,cm} of list){
  assert(cm>0&&p.every(Number.isFinite),key)
  if(p[12])assert(Math.abs(geo.dot(geo.unit(geo.span(p)),p.slice(9,12)))<1e-6,key)
 }
 const n=shop.links(list[0]).length
 if(n!==list.length-1)broken.push([key,n,list.length])
 assert.equal(shop.copyCost(list[0]),cost,key)
}
assert.deepEqual(broken,[],'Every component must have a physical joint')
console.log('All furniture models have finite poses, a connected joint graph and matching copy prices')
const reset=()=>{
 wasm.resetWorld();restore(new Map())
 game.at(0,-36);game.s.feet=0;game.s.tilt=.45
}
const coords=()=>Array.from(stems.slice(0,6))
for(const [i,[key,label,cost,area]] of catalog.entries()){
 reset()
 game.kit.reward(cost-1)
 game.$('area'+area).onclick()
 const card=game.$('make'+key)
 assert(!card.hidden&&card.disabled&&card.innerHTML.includes('<svg'),label)
 card.onclick();assert(!game.kit.goods.beam,label)
 game.kit.reward(1);game.$('area'+area).onclick()
 assert(!card.disabled,label)
 card.onclick();frame()
 assert.equal(game.kit.logs,0,label)
 assert.equal(game.kit.goods.beam.kind,i+8)
 game.kit.padBuild('cancel');frame()
 assert.equal(game.kit.logs,cost,label+' refund')
 card.onclick();frame()
 assert.equal(stems[8],5,label)
 const preview=coords()
 game.kit.padBuild('place');frame()
 assert(!game.kit.goods.beam,label+' '+game.notice)
 const snapshot=new Map(data)
 assert.deepEqual(JSON.parse(data.get('pg10:solo'))[0][3].slice(0,2),[4,i+8],label)
 wasm.resetWorld();restore(snapshot);game.at(0,-36);frame()
 assert.equal(game.kit.logs,0,label)
 assert.deepEqual(coords(),preview,label+' reload')
}
console.log(catalog.length+' recipes checked for affordability, picture cards, cancel, placement and reload')

// Actuators use actual member IDs. Open one, move the whole cabinet,
// close it again and remove one support without affecting the other side.
const itemKind=key=>geo.recipes.findIndex(r=>r[0]===key)+1
function model(key){
 beams.clear()
 shop.replay([0,0],[4,itemKind(key),300,24,0x70432a,0,0,0,0,0,0],'new')
 return [...beams.values()]
}
for(const [key] of geo.recipes){
 const list=model(key),item=list[0].item
 assert.equal(item.key,key)
 if(item.category==='Seats'||['innBench','gallerySeat','cabinBench','picnic'].includes(key))
  assert(list[item.seat],key+' seat board')
 for(const h of item.controls){
  const t=list[h.ids[0]]
  const use=shop.mechanism(t)
  assert(use,key+' '+h.label)
  if(use.pulse)continue
  const poses=list.map(u=>u.pose.slice())
  shop.replay(t.ids,[26,1],'open')
  assert(h.open)
  for(const [i,u] of list.entries()){
   if(h.ids.includes(i))assert.notDeepEqual(u.pose,poses[i])
   else assert.deepEqual(u.pose,poses[i])
  }
  const rot=geo.rotation(28,0,0),offset=[3,2,1]
  shop.change(list,[0,0,0],offset,rot)
  shop.replay(t.ids,[26,0],'close')
  assert(!h.open)
  const expected=geo.transform(poses,[0,0,0],offset,rot)
  for(const [i,u] of list.entries())u.pose.forEach((v,j)=>assert(Math.abs(v-expected[i][j])<1e-6,key))
 }
}
for(const key of ['cupboard','dresser','writing','chest','door','gate','belfry','swingSeat','wheel','rocker','well']){
 const list=model(key),item=list[0].item
 const broken=item.controls.at(-1),index=broken?.ids[0]??2
 const other=broken?.ids[1]??3
 assert(shop.mechanism(list[other]),key)
 shop.remove(list[index].ids,'delete')
 assert(!shop.mechanism(list[other]),key+' lost a necessary board')
 const before=list.map(u=>u.pose.slice())
 shop.replay(list[other].ids,[26,1],'late')
 assert.deepEqual(list.map(u=>u.pose),before)
 if(key==='dresser'||key==='cupboard'){
  const u=list[5]
  assert(shop.mechanism(u))
  shop.replay(u.ids,[26,1],'independent')
  assert(u.control.open)
 }
}
{
 const list=model('dresser')
 shop.replay(list[9].ids,[26,1],'open')
 shop.remove(list[5].ids,'delete')
 shop.replay(list[0].ids,[7,0,0,0,90000,0,0,list.length-1],'duplicate')
 const copy=shop.lookup([7,1]).item.list
 assert(!copy[5]&&!shop.mechanism(copy[6]),'copy cannot resurrect missing drawer')
 assert(copy[9].control.open)
 shop.replay(copy[9].ids,[26,0],'close')
 assert(!copy[9].control.open&&list[9].control.open,'copied controls are independent')
}
console.log('Independent hinges, slide stops, moved frames and missing supports passed')
reset()
game.forge.campEdit(0,0,[4,itemKind('dresser'),300,24,0x70432a,0,-34000,0,0,0,0],234)
game.s.tilt=Math.atan2(1.72-.714,1.67);frame()
const dock=()=>game.$('hud').children.find(el=>el.id==='joinTools')
assert.match(dock().innerHTML,/Open top drawer/)
const y=()=>stems[9*16+1],initial=y()
assert(game.kit.beamKey('Enter'));frame(.16)
assert(y()<initial-.05&&y()>initial-.35,'slide has an intermediate frame')
frame(.3);assert(Math.abs(y()-initial+.39)<.001)
const snapshot=new Map(data)
wasm.resetWorld();restore(snapshot);game.at(0,-36);frame()
assert(Math.abs(y()-initial+.39)<.001,'drawer stays open on reload')
console.log('Aimed top drawer opened gradually and survived reloading')

// Sever the panel mid-stroke. A loose handle is never a proxy for
// another drawer and a late close must not recreate the removed panel.
reset()
game.forge.campEdit(0,0,[4,itemKind('dresser'),300,24,0x70432a,0,-34000,0,0,0,0],234)
game.s.tilt=Math.atan2(1.72-.714,1.67);frame()
const dresser=game.kit.target.wood.item
assert(game.kit.beamKey('Enter'));frame(.13)
const handle=dresser.list[10],panel=dresser.list[9]
assert(handle.motion)
assert(game.forge.campEdit(...panel.ids,[0],235))
frame(.04)
assert(!handle.motion)
game.at(.28,-36);game.s.tilt=Math.atan2(1.72-.47,1.67);frame()
assert.match(dock().innerHTML,/Open middle drawer/)
assert(game.kit.beamKey('Enter'));frame(.4)
assert(dresser.list[7].control.open)
console.log('A destroyed drawer stops mid-stroke and its neighbor remains usable')

function camera(dt=0){
 const p=frame(dt)
 game.kit.buildView(p,16/9)
 return p
}
function aim(key,h=.45){
 reset()
 assert(game.forge.campEdit(0,0,[4,itemKind(key),300,24,0x70432a,0,-34000,0,0,0,0],234))
 game.s.tilt=Math.atan2(1.72-h,key==='dresser'?1.67:2)
 // Let the feet settle and save their rigid transform before taking
 // the baseline. Sitting and standing must not journal another edit.
 for(let i=0;i<30;i++)frame(1/30)
 return game.kit.target.wood
}
const use=()=>game.kit.beamKey('Enter')
for(const [key,,,category] of geo.recipes){
 if(category!=='Seats'&&!['innBench','gallerySeat','cabinBench','picnic'].includes(key))continue
 const t=aim(key),original=key==='armchair',before=game.forge.history().length
 game.s.third=original
 game.setTool({axe:false,pickaxe:true})
 const prompt=game.$('controlDock').children.find(el=>el.id==='objectUse')
 frame()
 assert(!prompt.hidden&&prompt.textContent.includes('Enter'),key)
 assert(use()&&game.kit.seated,key)
 assert.equal(camera().sitting.fold,0)
 const half=camera(.79)
 assert(half.buildThird&&half.sitting.fold>0&&half.sitting.fold<1,key)
 const seated=camera(.5)
 assert.equal(seated.sitting.fold,1)
 assert(seated.h<half.h)
 const board=t.item.list[t.item.seat],p=board.pose
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5,Math.PI*2]){
  game.s.yaw=yaw
  const q=camera(.02)
  const facing=yaw+q.sitting.angle
  assert(Math.abs(Math.sin(facing)+p[9])<.002&&Math.abs(Math.cos(facing)+p[10])<.002,key)
  assert.equal(game.s.third,original)
 }
 if(['rocker','swingSeat'].includes(key))assert.notEqual(seated.h,camera(.12).h)
 if(key==='stool')game.step({forward:1})
 else assert(use())
 const rising=camera(.14)
 assert(rising.sitting.fold>0&&rising.sitting.fold<1,key)
 assert.equal(camera(.85).sitting,undefined)
 assert.equal(game.kit.selectionView(),undefined)
 assert.equal(game.s.third,original)
 assert.equal(game.forge.history().length,before,key)
}
const chair=aim('windsor')
assert(use())
camera(1.2)
assert(game.forge.campEdit(...chair.item.list[chair.item.seat].ids,[0],235))
assert(!camera().sitting)
assert(!game.kit.seated)
console.log('All seat designs animate, stay aligned through a full camera turn, stand and restore the camera')
for(const tool of [{pickaxe:true},{binding:true},{removing:true},{}, {igniting:true}]){
 const t=aim('dresser',.714)
 game.setTool(tool)
 frame()
 assert(use())
 const q=camera(.14)
 assert(q.useReach>.8&&t.control.open)
 assert.equal(camera(.4).useReach,undefined)
}
console.log('Drawer use and reach animation work independently of the selected tool')

// A wheel on the river turns an intact rotor. A still lake and dry
// ground supply no power. A pressure query itself cannot spend the water.
for(const [x,y,moving] of [[-3600,0,true],[3600,-3600,false],[0,-32,false]]){
 reset()
 game.at(x,y-4)
 const z=wasm.terrainLevel(x,y),wet=wasm.waterDepth(x,y)
 assert(game.forge.campEdit(0,0,[4,itemKind('wheel'),300,24,0x70432a,x*1000,y*1000,
  Math.round((z-Math.min(.5,wet))*1000),0,0,0],234))
 for(let i=0;i<25;i++)frame(1/30)
 const drive=game.kit.wheelPower(x,y)
 assert.equal(drive>.01,moving)
 assert.equal(game.kit.wheelPower(x+10,y),0)
 assert.equal(wasm.waterDepth(x,y),wet)
 const paddle=stems[41*16+2]
 for(let i=0;i<8;i++)frame(1/30)
 if(moving)assert(Math.abs(stems[41*16+2]-paddle)>.03)
 assert.equal(wasm.waterDepth(x,y),wet)
}
console.log('A submerged wheel turns under current and drives nearby pumps without withdrawing water')
