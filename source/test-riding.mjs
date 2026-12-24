// Exercise the actual pet buttons, controller-independent simulation,
// interpolated camera, and mounted poses without opening a saved world.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const mount=new Float32Array(m.memory.buffer,m.petBuffer(),16)
const pilot=new Float32Array(m.memory.buffer,m.playerPose(),20)
const store=new Map(),nodes={}
const stub=()=>({children:[],append(child){this.children.push(child)},replaceChildren(...e){this.children=e},setAttribute(){},style:{setProperty(){}},classList:{toggle(){}}})
const $=id=>nodes[id]??=stub()
const code=['physics','universe','alpine','wild','aiming','forge','reserves','lives','kinds','things','herd','spawn','companions'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('let m,config,nHull','let m=wasm,config=values,nHull')
 .replace('exitBlocked,get indoors','pilotPose,suitPose,exitBlocked,get indoors')
const game=Function('wasm','values','$','document','window','localStorage',`
 let s,handlers={},keys={},panel='',joyX=0,joyY=0,fieldcraft={}
 const liveWorld={on(){},now:()=>s.time},room='',family=()=>''
 function notify(){}
 function openPanel(p){panel=p;if(p)companions.menu()}
 function lineElement(){return document.createElement()}
 `+code+`
 s=home();forge.attach(wasm);spawnLife.attach(wasm);companions.attach(wasm)
 return {spawnLife,companions,alpine,species,fly,walkingView,get s(){return s},reset(wet){
  s=home();if(wet)chartMove(s,7200,28)
  s.tilt=.32
 }}`)(m,c,$,{createElement:stub,body:stub()},{addEventListener(){}},{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)})
const {companions,alpine,species,fly,walkingView}=game
assert.equal(species.length,144)
for(const [t,name] of species.entries()){
 const wet=t===12||t===24||t>=27&&t<=58||t>=140||t===77
 game.reset(wet)
 const {s}=game
 companions.adopt(t)
 const saved=store.get('perigee.bonds.v1')
 $('ridePet').onclick()
 assert.equal(s.riding?.animal.type,t,name)
 assert.equal(s.riding.water,wet)
 assert(s.third&&s.riding.jump>0,name+' mount camera and leap')
 const origin=alpine.local(s)
 for(const third of [false,true]){
  s.third=third
  fly(s,.32,{forward:t===139?.1:1,lift:wet?-1:1})
  const p=walkingView(s),[x,y]=alpine.local(p),pose=alpine.pilotPose(p)
  c.set([x,y,p.h,p.time,0,-1,p.fov,...p.basis.flat(),0])
  c[128]=c[20]=c[131]=c[144]=1;c[145]=3;c[21]=alpine.height(p)
  companions.prepare(p,c,[])
  assert.equal(c[130],1,'no duplicate rider '+name)
  assert.equal(mount[10],-6)
  assert.equal(mount[2],t)
  assert(Math.abs(mount[13]+s.riding.back+.98-c[21]-p.h)<.001,name)
  alpine.suitPose(pose,pose.off)
  assert.equal(!!pilot[4],third)
  assert(pilot[19]>0&&pilot[10]===0)
  if(third){c[0]+=pose.off[0];c[1]+=pose.off[1];c[2]+=pose.off[2]}
  m.render(160,120,+third,0)
  const a=third?m.stillEnd():0,n=m.herdEnd()-a
  if(third)assert(n>90,name+' did not render')
  for(const [j,v] of new Float32Array(m.memory.buffer,m.geometry()+16*a,n*4).entries()){
   if(j%4===3)continue
   assert(Number.isFinite(v)&&Math.abs(v)<30,name+' invalid vertex')
   if(!third&&j%4===2)assert(v>.054,name+' behind the first-person near plane')
  }
 }
 if(s.riding.air)assert(s.wings&&s.jump>1,name+' did not climb')
 if(t===139){
  for(let i=0;i<120;i++)fly(s,1/120,{lift:1,boost:true})
  for(let i=0;i<130;i++){
   s.yaw+=.007
   fly(s,1/120,{forward:1,lift:1,boost:true})
  }
  assert(s.jump>12&&s.v>30&&s.riding.bank>.3&&s.riding.bank<=.7,'bank into a right turn')
  companions.prepare(walkingView(s),c,[])
  assert(Math.abs(mount[12]-s.riding.bank)<.0001,'mesh follows the same turn')
  for(let i=0;i<800&&s.wings;i++)fly(s,1/120,{lift:-1,boost:true})
  assert(!s.wings&&!s.jump&&s.riding.bank===0,'touch down without leaving the saddle')
 }
 if(wet)assert(s.swim&&s.dive>0,name+' did not dive')
 const [x,y]=alpine.local(s)
 assert(Math.hypot(origin[0]-x,origin[1]-y)>.15,name+' cannot move')
 companions.dismount()
 assert(!s.riding)
 assert.equal(store.get('perigee.bonds.v1'),saved,name+' changed on disk')
 $('petRelease').onclick()
}
console.log('All 144 species mounted, moved, rendered in both views and dismounted without altering pet saves')

game.reset(false)
const visitor={visitor:true,id:12345678,type:0,scale:1,name:'Red deer',motion:0,phase:0,color:0}
const {s,spawnLife}=game
s.third=false
companions.ride(visitor)
assert(s.third)
const yaw=s.yaw
companions.frontView()
for(let i=0;i<80;i++)fly(s,1/120,{})
assert(s.riding.orbit>2.9&&s.yaw===yaw,'orbit the mounted camera without steering')
s.jv=s.riding.jump
let apex=0
for(let i=0;i<150;i++){
 fly(s,1/120,{forward:1})
 apex=Math.max(apex,s.jump)
}
assert(apex>1.4&&s.riding.orbit<.1,'deer clears low rail height and orbit returns on movement')
companions.dismount()
assert(s.rideExit)
for(let i=0;i<120;i++)fly(s,1/120,{})
assert(!s.third,'restore prior camera on dismount')
s.time+=201
const visible=[]
spawnLife.populate(...alpine.local(s),r=>visible.push(r.id))
assert.deepEqual(visible,[visitor.id],'returned mount stays visible beyond egg lifetime')
console.log('Red deer apex',apex,'m, orbit, exit and wild mount retention passed')
