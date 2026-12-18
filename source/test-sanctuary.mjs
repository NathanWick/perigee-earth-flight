import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const config=new Float32Array(wasm.memory.buffer,wasm.config(),256)
const lib=['physics','universe','alpine','wild','forge','reserves','herd','sanctuary','companions'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const exp=read('public/expedition.js','utf8')
const controls=exp.slice(exp.indexOf('function walkInput()'),exp.indexOf('function pointInView'))
const key='perigee.bonds.v1'
const legacy={pets:[[722,73,1.56,'Snap',2],[716,97,.9,'Needle',1]],eggs:[2,3,6]}
const data=new Map([[key,JSON.stringify(legacy)],['perigee.zoo.settled.v1','1']])
function game(){
 const stub=()=>({children:[],style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},append(...e){this.children.push(...e)},replaceChildren(...e){this.children=e},setAttribute(){},addEventListener(){}})
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 return Function('wasm','values','$','document','window','localStorage',`
 let s,handlers={},keys={},panel='',paused=false,audio=false,canvas=window,joyX=0,joyY=0
 let pendingFlight,firstPerson,mobileDisplay=false,pad={using:false}
 function displays(){}
 function notify(){}
 function lineElement(tag,text){return Object.assign(document.createElement(tag),{textContent:text})}
 function openPanel(id){panel=id;if(id==='bonds')companions.menu();if(id==='zooMap')park.render()}
 `+lib+'\n'+controls+`
 s=home();forge.attach(wasm);companions.attach(wasm)
 return {$,park,companions,forge,fly,view,home,board,keys,leap,walkInput,handlers,displace,local:alpine.local,get q(){return s}}
 `)(wasm,config,$,{...stub(),body:stub(),createElement:stub},stub(),{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
}
let g=game()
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
  assert.equal(own>0,park.types[i]>=0)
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
assert(!forge.key('Digit0'))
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
assert.equal(q.jump,175)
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
choices[0].onclick()
assert.equal(park.near(...local(g.q)),5)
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
const migrated=JSON.parse(data.get(key))
assert.deepEqual(migrated.pets,legacy.pets)
assert.equal(new Set(migrated.homes.map(x=>x[1])).size,2)
assert.equal(data.get('perigee.zoo.settled.v1'),'1')
g.companions.menu();g.$('petList').children[0].onclick();g.$('bringPet').onclick()
g=game()
assert.equal(JSON.parse(data.get(key)).homes.length,1)
console.log('Zoo move preserves pets and voluntary recall survives a reload')
