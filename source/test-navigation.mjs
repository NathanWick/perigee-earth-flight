import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,c,draw} from './timber-fixture.mjs'
const scripts=['physics','universe','alpine','reserves'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const env=Function('wasm','c',scripts.split('function listReserves')[0].replace('let m,config,nHull','let m=wasm,config=c,nHull')+`
 let s=home(),joyX,joyY,pendingFlight,firstPerson
 const forge={settle(){}},openPanel=()=>{},displays=()=>{},notify=()=>{}
 return {visitReserve,get state(){return s},deflect:alpine.deflect}
`)(m,c)
const ship={lat:.4,lon:.23,yaw:2}
env.state.ship={...ship}
for(const i of [4,1,0]){env.visitReserve(i);assert.deepEqual(env.state.ship,ship)}

g.at(-3516,0);draw()
const veins=new DataView(m.memory.buffer,m.oreList(),4096)
assert(m.oreCount())
const x=veins.getInt32(0,true)+.5,y=veins.getInt32(4,true)+.5,z=veins.getFloat32(12,true)
assert(m.solidHit(x,y,z,.2,0))
g.at(x-1.6,y);g.s.feet=z
assert(env.deflect(g.s,3.2,0)[0]<1,'crossed a solid outcrop')
m.fieldEdit(Math.floor(x),Math.floor(y),55)
assert(!m.solidHit(x,y,z,.24,0),'mined vein left invisible obstacle')
m.clearField()
for(const stage of [3,4,5]){
 const stem=new Float32Array(m.memory.buffer,m.stemData(),16)
 stem.set([-1,-32,.3,1,-32,.3,.18,0,stage])
 m.stemSize(1,1)
 assert.equal(!!m.solidHit(0,-32,0,.2,0),stage!==5,'felled trunk, placed timber or preview')
 assert(!m.solidHit(0,-32,3,.2,0))
}
m.stemSize(0,1)
m.solidPost(0,-32,0,.09,.12)
assert(m.solidHit(0,-32,0,.23,0))
m.clearSolids()
m.noteRemains(88,1,0,-32,0,1)
assert(m.solidHit(0,-32,0,.23,0))
m.clearRemains()
assert(!m.solidHit(0,-32,0,.23,0))
console.log('Travel, player sweep, mined ore, timber, props and fallen animals passed')

m.seedVillage()
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8
// A stranger comes near. Friends may stand beside a bird, see test-charisma.mjs.
m.charisma(0)
// Birds come and go by the clock, so look for a time when one is at home.
const visit=(t,start)=>{
 m.territory(t);c[173]=.35
 const x=c[150],y=c[151]-4
 let landed=false,startled=false,noticed=false,flight=[]
 if(t===21)assert(c[154]<=9)
 for(let i=0;i<(t===7?20:124);i++){
  c.set([x,y,1.72,start+.15*i,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=1;c[21]=m.elevation(x,y);c[134]=1;c[147]=t+1
  const u=c[148],v=c[149],w=c[156]
  if(t===7&&i===2)m.noteRemains(999,7,u+1.65,v,m.elevation(u,v),1)
  // An eagle sits high, so someone has to climb up to it.
  if(t!==7&&i>60&&i<90)m.contactPilot(u+2+.01*i,v,Math.max(m.elevation(u,v),w-4),1)
  m.prepareFrame(384,216,3,0);m.visualPass(1)
  const height=c[156]-m.elevation(c[148],c[149])
  if(t===7){if(i>2&&c[157]===10)noticed=true;continue}
  // At home it stands on the ground or sits on a branch. In the air it moves.
  const moved=Math.hypot(c[148]-u,c[149]-v,c[156]-w)
  if(i>1&&c[157]===12)assert(moved>.001,'bird froze aloft')
  if(i>1&&i<62&&moved<.001&&c[157]===0)landed=true
  if(c[157]===4&&i>61&&height>2)startled=true
  if(i>=72&&i<=84&&c[157]===4)flight.push([c[148],c[149]])
 }
 return {landed,startled,noticed,flight}
}
for(const t of [21,10,7]){
 let seen
 for(let k=0;k<(t===7?1:24);k++){
  seen=visit(t,100*t+37*k)
  if(process.env.SHOW)console.log(c[157],c[156]-m.elevation(c[148],c[149]),t,k,seen.landed,seen.startled,seen.flight.length)
  if(seen.landed&&seen.startled&&seen.flight.length>8)break
 }
 const {landed,startled,noticed,flight}=seen
 if(t===7)assert(noticed,'horse did not investigate')
 else {
  assert(landed&&startled,'bird did not land and flush '+t)
  assert(flight.length>8)
  const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
  const path=flight.slice(1).reduce((sum,v,i)=>sum+d(flight[i],v),0)
  assert(d(flight[0],flight.at(-1))>.94*path,'bird doubled back during escape')
 }
}
console.log('Ground foraging, approach, continuous flight and investigation passed')
