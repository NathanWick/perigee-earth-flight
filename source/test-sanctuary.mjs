import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const config=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const lib=['effects','physics','universe','alpine','wild','aiming','forge','reserves','lives','weighing','natures','decide','kinds','things','urges','herd','wayfinder','sanctuary','companions','characters','jobs','trail'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const exp=read('public/expedition.js','utf8')
const controls=exp.slice(exp.indexOf('function walkInput()'),exp.indexOf('function pointInView'))
const key='perigee.bonds.v1'
const legacy={pets:[[722,73,1.56,'Snap',2],[716,97,.9,'Needle',1]],eggs:[2,3,6]}
const data=new Map([[key,JSON.stringify(legacy)],['perigee.zoo.settled.v1','1']])
function game(){
 const stub=()=>({children:[],querySelector:stub,after(){},style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},setAttribute(){},addEventListener(){}})
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','values','$','document','window','localStorage',`
 let s,handlers={},keys={},panel='',paused=false,audio=false,canvas=window,joyX=0,joyY=0
 const fieldcraft={swish(){}}
 let joined=false,pendingFlight,firstPerson,mobileDisplay=false,pad={using:false}
 function displays(){}
 function notify(){}
 function lineElement(tag,text){return Object.assign(document.createElement(tag),{textContent:text})}
 function openPanel(id){if(id!=='zooMap'&&park.watching)park.stopWatching();panel=id;if(id==='bonds')companions.menu();if(id==='zooMap')park.render()}
 `+lib+'\n'+controls+`
 s=home();forge.attach(wasm);companions.attach(wasm);trail.attach(wasm,values)
 return {$,park,trail,companions,herd,forge,fly,view,home,board,keys,leap,walkInput,handlers,displace,local:alpine.local,get q(){return s}}
 `)(wasm,config,$,{...stub(),body:stub(),createElement:stub},stub(),{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
}
let g=game()
function advance(seconds,dt=.25){
 for(let i=0;i<seconds/dt;i++){g.q.time+=dt;g.companions.step(dt)}
}
function frame(){
 const [x,y]=g.local(g.q),p=g.view(g.q)
 config.set([x,y,p.h,p.time,0,0,p.fov,...p.basis.flat()])
 config[21]=g.q.feet??wasm.elevation(x,y)
 g.companions.prepare(p,config,[])
}
function punch(type){
 const q=g.q
 q.tilt=.51;q.yaw=0
 g.trail.select(0)
 frame()
 const [x,y]=g.local(q)
 const r={id:42,type:4,x,y:y+2,visualZ:config[21],scale:.75}
 g.trail.frame(g.view(q),x,y)
 g.trail.listMember(r,-4)
 assert(!g.trail.action(),'a wolf is not a fox')
 r.type=type;r.y=y+9
 g.trail.listMember(r,-4)
 assert(!g.trail.action(),'too far to punch')
 r.y=y-2
 assert(!g.trail.action(),'cannot punch behind you')
 r.y=y+2
 const before=g.companions.packet()
 assert(g.trail.action())
 q.time+=.09;g.trail.frame(g.view(q),x,y)
 assert.equal(config[248],14,'punch animation')
 assert.deepEqual(g.companions.packet(),before)
 q.time+=.09;g.trail.frame(g.view(q),x,y)
 assert(!r.down)
 assert.deepEqual(g.companions.packet().map(a=>a.slice(0,7)),before.map(a=>a.slice(0,7)),'no warp on dispatch')
}
const {park,forge,local,fly}=g
assert.equal(park.types.length,56)
assert.equal(park.types.filter(t=>t<0).length,16)
assert.match(park.name(2),/Bark scorpion/)
assert.match(park.name(3),/American alligator/)
assert.match(park.name(4),/Emperor scorpion/)
function at(x,y,z){
 const q=g.home()
 g.displace(q,x,y);q.feet=z
 return q
}
let bridges=0
for(let i=0;i<56;i++){
 const [x,y]=park.center(i)
 park.travel(i)
 assert.equal(park.near(...local(g.q)),i)
 assert.equal(g.q.feet,15)
 assert.equal(g.q.jump,0)
 for(const floor of [10,15]){
  assert.equal(wasm.footing(x,y,floor+.03),floor)
  for(const [dx,dy] of [[20,0],[0,20]]){
   if(dx&&i%7===6||dy&&i>=49)continue
   const q=at(x,y,floor)
   assert(forge.move(q,dx,dy))
   const [u,v]=local(q)
   assert(Math.hypot(u-x-dx,v-y-dy)<.02,'bridge '+[i,dx,dy,floor,u,v])
   assert.equal(q.feet,floor)
   bridges++
  }
 }
 for(const t of [1,35,1752338053.2]){
  let own=0
  park.populate(x,y,t,(r,owner)=>{
   assert.equal(owner,-3)
   if(r.house!==i)return
   own++
   assert(Math.abs(x-r.x)<4.7&&Math.abs(y-r.y)<4.7)
   assert.equal(wasm.footing(r.x,r.y,15.06),15)
   assert(Number.isFinite(r.phase)&&Math.abs(r.phase)<630)
  })
  assert.equal(own,park.types[i]>=0?1:0)
 }
}
assert.equal(bridges,194)
const lights=new Float32Array(256)
lights[21]=15;lights[2]=1.72;lights[192]=1;lights[196]=.92
park.lights(280.5,-75.95,lights)
assert(lights[192]===2&&lights[196]>.91&&lights[200]<0)
lights[174]=1;park.lights(280.5,-75.95,lights)
assert.equal(lights[192],2)
park.travel(3)
assert(!forge.key)
g.handlers.Digit0()
const q=g.q
q.yaw=0
assert(q.wings)
g.keys.Space=true;fly(q,2,g.walkInput())
assert(q.jump>15&&g.view(q).h>16)
g.keys.Space=false;fly(q,1,{})
const z=q.feet+q.jump
fly(q,2,{})
assert(Math.abs(z-q.feet-q.jump)<.01)
fly(q,1,{forward:1,boost:true})
assert(local(q)[1]>-32)
fly(q,7,{lift:1,boost:true})
assert(q.jump>175)
q.jump=5998
fly(q,1,{lift:1,boost:true})
assert(q.jump>6100 && q.jv>0,'unobstructed climb past former ceiling')
fly(q,2,{lift:-1,boost:true})
assert(q.jump<5900)
q.jump=175;q.jv=0
g.leap();g.leap()
fly(q,.25,{lift:1})
assert(q.gliding&&q.jump<175)
fly(q,15,{})
assert(!q.wings&&!q.jump)
g.leap();fly(q,.15,{})
assert(q.jump>0&&!q.wings)
fly(q,2,{})
g.leap();g.leap()
assert(q.wings)
fly(q,2,{lift:-1})
assert(!q.wings&&!q.jump)
const room=at(...park.center(3),10)
room.wings=true
fly(room,1,{lift:1,boost:true})
assert(room.jump>2&&room.jump<2.23,'blocked by the roof')
g.board(room);assert(!room.wings&&!room.walk)
g.companions.menu();g.$('housePet').onclick()
const choices=g.$('zooHouses').children
assert.equal(choices.length,16)
const pilot=local(g.q)
choices[0].onclick()
assert.deepEqual(local(g.q),pilot)
assert.equal(g.companions.packet()[0][9],undefined)
advance(300)
frame()
assert.equal(g.companions.packet()[0][9],5)
assert.deepEqual(JSON.parse(data.get(key)),{...legacy,homes:[[722,5]]})
g=game()
assert.equal(g.companions.tenant(5).name,'Snap')
g.companions.menu();g.$('petList').children[1].onclick();g.$('housePet').onclick()
assert.equal(g.$('zooHouses').children.length,15)
g.companions.menu();g.$('petList').children[0].onclick();g.$('bringPet').onclick()
assert.equal(g.companions.tenant(5),undefined)
assert.deepEqual(JSON.parse(data.get(key)),{...legacy,homes:[]})
console.log('All 56 visits, 194 bridge decks, 40 resident habitats, flight and landing, saved pets, housing and recall passed')
data.delete('perigee.zoo.settled.v1')
g=game()
assert.deepEqual(JSON.parse(data.get(key)),{...legacy,homes:[]})
console.log('Older worlds never trigger an unrequested transfer')
// A manual placement is preserved through loading until the explicit fox action.
const zooPets={pets:[...legacy.pets,[808,62,1,'Rattle',4],[809,62,1,'Rustle',5]],eggs:legacy.eggs,homes:[[722,5]]}
data.set(key,JSON.stringify(zooPets))
g=game()
for(let t=0;t<144;t++){
 const i=g.park.homeFor(t)
 assert(i>=0&&i<56&&g.park.habitats[i])
 if(g.park.types[i]>=0)assert.equal(g.park.types[i],t)
}
assert.deepEqual(JSON.parse(data.get(key)),zooPets)
punch(3)
assert.deepEqual(JSON.parse(data.get(key)).homes,[])
assert.equal(JSON.parse(data.get(key)).walks.length,4)
advance(5)
const midway=g.companions.packet()
assert(midway.every(a=>a.length===9&&a[8]>0))
g.companions.flush()
g=game()
frame()
assert.deepEqual(g.companions.packet().map(a=>a.slice(0,7)),midway.map(a=>a.slice(0,7)))
// The player can visit a distant exhibit without dragging any walkers along.
g.park.travel(55)
frame()
assert.deepEqual(g.companions.packet().map(a=>a.slice(0,7)),midway.map(a=>a.slice(0,7)))
let previous=midway,stairs=false,bridge=false
for(let i=0;i<1400;i++){
 advance(.25)
 const now=g.companions.packet()
 for(const [j,row] of now.entries()){
  const a=previous[j]
  if(a[9]!=null)continue
  assert(Math.hypot(row[5]-a[5],row[6]-a[6])<1.1,'jumped en route')
  if(j&&Math.abs(row[5]-220.5)<1.3&&row[6]>-89&&row[6]<-80)stairs=true
  if(j&&Math.abs(row[5]-230.5)<1&&Math.abs(row[6]+69.5)<1.3)bridge=true
 }
 previous=now
 if(now.every(a=>a[9]!=null))break
}
assert(stairs&&bridge)
const sorted={...zooPets,homes:[[722,3],[716,2],[808,13],[809,13]]}
assert.deepEqual(JSON.parse(data.get(key)),sorted)
assert.match(g.park.habitats[13],/terrarium/)
g=game()
assert.equal(g.companions.occupancy(13),2)
assert.equal(g.companions.tenant(3).name,'Snap')
assert.deepEqual(JSON.parse(data.get(key)),sorted)
console.log('Fox sorted every guest, including duplicate reptiles, with collars and painted eggs preserved')
g.herd.set(500,-1)
punch(135)
assert(g.herd.marching&&!g.herd.inZoo)
assert.equal(g.herd.packet().length,501)
advance(10)
g.companions.flush()
g=game()
assert(g.herd.marching&&!g.herd.inZoo)
advance(400)
assert(g.herd.inZoo)
g=game()
assert(g.herd.inZoo)
assert.equal(park.types.reduce((n,_,i)=>n+g.herd.occupancy(i),0),500)
const seen=new Set()
for(let i=0;i<56;i++)g.herd.exhibit(...park.center(i),5,r=>{
 assert.equal(r.house,park.homeFor(r.type))
 seen.add(r.house+'/'+r.penSlot)
})
assert.equal(seen.size,500)
// A survey must carry the saved herd into the renderer without calling
// its followers over to the lens. Move the eye well outside the old
// 37 m pen selection range, zoom past 210 m and come back.
const saved=JSON.stringify(g.herd.packet())
wasm.distanceHaze(2,0)
const surveySlots=new Float32Array(wasm.memory.buffer,wasm.petBuffer(),4096*16)
for(const [h,offset] of [[85,0],[104,0],[115,-80],[209,-105],[215,-105],[310,0],[95,0]]){
 const p=at(280,offset,0)
 Object.assign(p,{h,time:18,walk:false,godSurvey:true,mirror:true})
 g.companions.prepare(p,config,[])
 let housed=0
 for(let i=0;i<config[130];i++){
  const j=i*16
  if(surveySlots[j+10]!==-1||surveySlots[j]||surveySlots[j+1])continue
  assert(Math.abs(surveySlots[j+3]-280)<75&&Math.abs(surveySlots[j+4])<85)
  assert.equal(surveySlots[j+13],15)
  housed++
 }
 assert.equal(housed,500,'missing saved group at '+h)
 assert.equal(JSON.stringify(g.herd.packet()),saved)
}
wasm.distanceHaze(0,0)
g.$('takeHerd').onclick()
assert(!g.herd.inZoo)
assert.deepEqual(JSON.parse(data.get(key)),sorted)
console.log('500 mixed followers matched their own habitats and could come back')

// Reloading old shared addresses must give every individual a separate gate.
// Release the first, not the last, to catch slot compaction and shifted siblings.
g.herd.set(0,-1)
g=game()
const occupants=g.companions.members(13)
const homes=occupants.map(g.park.pen)
assert.equal(occupants.length,2)
assert.notEqual(homes[0].x,homes[1].x)
g.park.travel(13,occupants[0])
frame()
assert.equal(new Uint16Array(wasm.memory.buffer,wasm.zooStalls(),56)[13],2)
g.park.watch(occupants[0])
assert.equal(g.park.watching.name,'Rattle')
g.$('zooRelease').onclick()
assert(!g.park.watching)
assert.equal(g.companions.occupancy(13),1)
assert.equal(g.companions.tenant(13).name,'Rustle')
assert.deepEqual(g.park.pen(g.companions.tenant(13)),homes[1])
const startPos=g.companions.packet().find(row=>row[0]===808)
frame()
assert.deepEqual(g.companions.packet().find(row=>row[0]===808).slice(5,7),startPos.slice(5,7))
for(let i=0;i<140;i++){advance(.03,.03);frame()}
assert.equal(g.companions.squad().length,1)
g=game()
assert.deepEqual(g.park.pen(g.companions.tenant(13)),homes[1])
assert.deepEqual(JSON.parse(data.get(key)).pets,zooPets.pets)
g.park.travel(13)
frame()
g.companions.foxCall()
let walker=g.companions.members(13).find(r=>r.name==='Rattle')
assert(walker.journey&&!walker.house)
assert.deepEqual(g.park.pen(walker),homes[0])
g.park.watch(walker)
assert(g.$('zooRelease').hidden)
let reached=false
for(let i=0;i<400;i++){
 advance(.05,.05)
 if(walker.journey?.atDoor)reached=true
 if(!walker.journey)break
}
assert(reached&&walker.house===13)
assert.deepEqual(g.park.pen(g.companions.tenant(13)),homes[0])
console.log('Individual pens, release in place, stable sibling after reload and walk back via own doorway passed')

// Same-species herd, two named pets and a single released member during a walk.
g.herd.set(100,62)
frame()
g.companions.foxCall()
advance(360)
assert.equal(g.herd.occupancy(13),100)
const guests=g.companions.members(13).concat(g.herd.members(13))
assert.equal(new Set(guests.map(g.park.code)).size,102)
assert.equal(new Set(guests.map(r=>JSON.stringify(g.park.pen(r)))).size,102)
g.park.watch(g.herd.members(13)[24])
g.$('zooRelease').onclick()
frame()
assert.equal(g.herd.following,1)
assert.equal(g.herd.occupancy(13),99)
assert.equal(g.herd.packet().filter(n=>n===1).length,99)
g=game()
assert.equal(g.herd.occupancy(13),99)
assert.equal(g.herd.squad().length,1)
assert(!g.herd.members(13).some(r=>r.index===24))
assert.equal(g.companions.occupancy(13),2)
g.park.travel(13);frame()
g.companions.foxCall()
assert.equal(g.herd.onWay,1)
assert.equal(g.herd.occupancy(13),99)
g.companions.flush()
g=game()
assert.equal(g.herd.onWay,1)
advance(100)
assert.equal(g.herd.occupancy(13),100)
console.log('One matching herd follower released and saved, other 99 and two pets undisturbed, single walk back passed')

// An original display animal can also come along. No clone should reappear.
g.herd.set(0,-1)
let native
g.park.populate(...g.park.center(0),0,r=>{if(r.house===0)native=r})
assert(native)
g.park.watch(native);g.$('zooRelease').onclick()
g=game()
assert.equal(g.companions.squad().length,1)
g.park.populate(...g.park.center(0),0,r=>assert.notEqual(r.house,0))
assert.equal(g.companions.squad()[0].type,native.type)
console.log('Single exhibit resident joins the player and stays out of the enclosure on reload')
