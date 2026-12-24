// Use the live pet controller, including its previous-frame tracking, and
// the same WebAssembly contact solver used by free-roaming wildlife.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const config=new Float32Array(m.memory.buffer,m.config(),256)
const code=['lives','kinds','things','herd','aiming','companions'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const fixture=Function('mesh','localStorage','spawnLife',`
 function $(){return {style:{setProperty(){}},classList:{toggle(){}},append(){},setAttribute(){}}}
 const document={createElement:$}
 const handlers={},wildlife=[],species=Array(140).fill("animal"),alpine={local:p=>[p.x,p.y]},
  s={body:0,walk:true,x:0,y:-3622,h:1.72,time:0,yaw:0},window={addEventListener(){}}
 `+code+`
 companions.attach(mesh)
 return {s,companions}
`)
const saved=[12123,1,1.16,'Willow',2]
let enabled=false
const storage={getItem:k=>k.includes('nudge')?(enabled===null?null:enabled?'1':'0'):JSON.stringify(k.includes('herd')?{count:0,kind:-1}:{pets:[saved]}),setItem(){assert.fail('Unexpected write')}}
for(enabled of [false,true,null])for(const fps of [15,30,60]){
 const {s,companions}=fixture(m,storage)
 function frame(x,y,h=1.72){
  Object.assign(s,{x,y,h,feet:m.elevation(x,y)})
  config[21]=s.feet
  companions.prepare(s,config,[]);s.time+=1/fps
  const [pet]=companions.packet()
  assert.deepEqual(pet.slice(0,5),saved)
  return pet.slice(5,8)
 }
 const [x,y,a]=frame(s.x,s.y)
 const tx=Math.cos(a),ty=Math.sin(a),nx=-ty,ny=tx
 const at=(d,h)=>frame(x+d*nx,y+d*ny,h)
 // Approach to just outside the flank, then bump gently for 1/6 second.
 for(let i=0;i<=Math.ceil(fps*.33);i++){
  s.yaw+=.5
  assert.deepEqual(at(1.7-1.17*i/Math.ceil(fps*.33)),[x,y,a])
 }
 if(enabled===false){
  // Cross completely through the torso at walking speed, reverse and turn.
  for(let j=0;j<=Math.ceil(fps*.5);j++){
   s.yaw+=.19
   assert.deepEqual(at(.53*Math.cos(4*Math.PI*j/fps)),[x,y,a])
  }
  console.log(fps+' Hz · no pet displacement through contact')
  continue
 }
 let before=0,after
 const count=Math.ceil(fps/6)
 for(let j=1;j<=count;j++){
  after=at(.53-.25*j/count)
  const [u,v,b]=after,shift=(x-u)*nx+(y-v)*ny
  assert(Math.abs((u-x)*tx+(v-y)*ty)<.001,'Unexpected sideways drift')
  assert(Math.abs(a-b)<.0001,'Contact spun the body')
  assert(shift>=before-.0001&&shift-before<=2.51/fps,'Unbounded nudge')
  before=shift
 }
 assert(before>.105&&before<.225,'Expected a gentle nudge')
 for(let i=0;i<Math.ceil(fps/6);i++)assert.deepEqual(at(.28),after,'Force persisted at rest')
 assert.deepEqual(at(.34),after,'Retreat dragged the elk')
 assert.deepEqual(at(.25,2.8),after,'Jumping pushed the elk')
 console.log(fps+' Hz · elk displacement',before.toFixed(3),'m')
}
// The same shape rejects a near miss, standing, tangent and outward motion.
for(const [d,dx,dy] of [[.51,0,-.1],[.41,0,0],[.41,.1,0],[.41,0,.1]]){
 assert.equal(m.brush(0,0,0,1,0,d,dx,dy,1/30),0)
}
// Spawn-egg visitors are real local animals. A bump must move their home
// path as well as the rendered pose, or they snap straight back next frame.
const visitor={id:445,type:0,scale:1,phase:0,motion:0,name:'Visitor',color:0,
 x:0,cx:0,y:-32,cy:-32,z:0,cz:0,a:0}
const {s,companions}=fixture(m,{getItem:()=>null},{populate:(x,y,push)=>push(visitor,-4)})
function walk(y,wings=false){
 Object.assign(s,{x:0,y,time:s.time+1/30,wings})
 config[21]=0
 companions.prepare(s,config,[])
}
walk(-32.55);walk(-32.44)
assert(visitor.y>-32&&visitor.y===visitor.cy)
const fixed=visitor.y
walk(-32.38,true)
assert.equal(visitor.y,fixed)
const animal=companions.timberBodies().find(b=>b.x===visitor.x&&b.y===visitor.y)
assert(animal)
assert.equal(animal.push(0,1,.08,3),.08)
assert(visitor.fright.end>s.time&&visitor.cy>fixed+.07)
console.log('Spawned deer responds to feet and timber, ignoring flight')

// Real wildlife targets carry an index and identity. A stale slot cannot
// redirect a different animal after a camera turn or territory change.
config.set([0,-9,1.72,28,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
config[20]=config[128]=config[147]=config[170]=config[174]=1
config[130]=0;config[144]=2;config[177]=.6;config[178]=.8
m.contactPilot(0,-9,0,1)
m.render(384,216,1,0)
const view=new DataView(m.memory.buffer,m.trailTargets(),20*m.trailCount())
let hit=false
for(let i=0;i<m.trailCount();i++){
 const j=20*i,id=view.getUint32(j,true)
 if(view.getInt32(j+4,true)!==0)continue
 const x=view.getFloat32(j+8,true)
 assert.equal(m.pushWild(i,id+1,1,0,.06,2),0)
 if(!m.pushWild(i,id,1,0,.06,2))continue
 assert(Math.abs(view.getFloat32(j+8,true)-x-.06)<.001)
 hit=true
 break
}
assert(hit,'Expected a physical wildlife target')
console.log('Wild deer moves on impact and rejects stale target IDs')
