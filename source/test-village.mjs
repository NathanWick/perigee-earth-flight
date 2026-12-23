import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const params=new Float32Array(m.memory.buffer,m.config(),256)
// Run the movement code against the seeded world with an in-memory save.
const lib=['physics','universe','alpine','forge'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const game=Function('wasm','values','$','document','window','canvas','localStorage',lib.replace('let m,config,nHull','let m=wasm,config=values,nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(){}
return {s,home,forge,fly,local:alpine.local,displace,height:alpine.height}`)(
 m,params,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)})
const {s,home,forge,fly,local,displace,height}=game
const n=m.size()
assert(n>4000&&n<12000+16384)
for(let i=0;i<12;i++){
 const q=home(i)
 for(let j=0;j<2250&&local(q)[1]<61;j++)fly(q,1/60,{forward:1,boost:i%2})
 assert(local(q)[1]>60,'Blocked at '+local(q)+' slot '+i)
 assert(Math.abs(height(q))<.01)
}
function walk(q,dx,dy){
 forge.settle(q)
 const [x,y]=local(q)
 assert(forge.move(q,dx,dy))
 const [a,b]=local(q)
 assert(Math.hypot(x+dx-a,y+dy-b)<.01,'Walk blocked at '+[a,b])
}
for(const sign of [-1,1]){
 const q=home()
 displace(q,.5,32.5)
 q.feet=1
 walk(q,6*sign,0)
 walk(q,0,5)
 assert.equal(q.feet,6)
 const friend={...q,feet:undefined}
 assert(forge.joinFloor(friend,forge.offset(q)))
 assert.equal(friend.feet,6)
 walk(q,5*sign,0)
 assert.equal(q.feet,6)
}
const first=m.stockBase(),ptr=m.stockData(first)
const [ax,ay,az,bx,by,bz]=new Float32Array(m.memory.buffer,ptr,6)
const X=(ax+bx)/2,Y=(ay+by)/2
assert.equal(m.footing(X,Y,1.1),1)
assert(m.unfastenStock(first))
assert.equal(m.stockData(first),0)
assert(m.footing(X,Y,1.1)<1)
m.resetWorld();m.seedVillage();m.seedPark();assert.equal(m.footing(X,Y,1.1),1)
assert(!m.stockData(0))
m.archiveStock()
assert(m.stockData(0))
assert(m.unfastenStock(0))
assert(m.stockData(first))
assert.equal(m.size(),n)
for(let id=9;id<=14;id++)assert(m.edit(52,id,0,id))
m.resetWorld();m.seedVillage();m.seedPark()
data.set('pg10:solo',JSON.stringify([['a'.repeat(32),0,5,0,21]]));forge.world('')
assert(Math.abs(m.terrainLevel(0,5)-1.2)<.01,'single brush must apply once')
forge.undo()
assert.equal(m.size(),n);assert.equal(m.terrainLevel(0,5),0)
function sculpt(){
 assert(m.edit(53,18,0,21))
 const z=m.elevation(53,18)
 assert(z>1&&m.terrainLevel(55.25,18)<z&&m.terrainLevel(55.25,18)>0)
 assert(m.edit(53,18,0,26))
 assert(m.terrainLevel(53,18)<z)
 assert(m.edit(53,18,-210,31))
 assert(Math.abs(m.terrainLevel(53.25,18)+2.1)<.001)
 assert(m.edit(53,18,0,23))
 assert(m.elevation(53,18)<-3)
 assert.equal(m.modified(53,18),0)
 assert(m.edit(0,23,0,22));assert.equal(m.elevation(0,23),.25)
 return m.terrainLevel(53,18)
}
const z=sculpt()
m.resetWorld();m.seedVillage();assert.equal(m.terrainLevel(53,18),0)
assert.equal(sculpt(),z)
console.log('All 12 spawn runs, both galleries, indoor rendezvous, editable manor, continuous brushes, save replay and undo passed')
