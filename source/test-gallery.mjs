import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.mythicalEnabled(1);m.seedVillage();m.seedPark()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const p=new Float32Array(m.memory.buffer,m.petBuffer(),16)
const item=new Uint32Array(m.memory.buffer,m.itemBuffer(),2)
const exp=read('public/expedition.js','utf8')
const lib=['physics','universe','alpine','wild','lives','spawn'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('let m,config,nHull','let m=wasm,config=values,nHull')
 +exp.slice(exp.indexOf('function family(i)'),exp.indexOf('// These are the same homes'))
let time=1,replay,notice
const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
const world={now:()=>time,on:(n,f)=>{assert.equal(n,5);replay=f},post:a=>replay(a,{time,age:0})}
const g=Function('wasm','values','localStorage','liveWorld','notify',lib+`
 let s=home(),room='',joined=false,mobileDisplay=false,pad={using:false}
 spawnLife.attach(wasm)
 return {local:alpine.local,lagoon(wet){setGeo(s,HOME_LAT+(wet?28:0)/R,HOME_LON+(wet?7200:0)/(R*Math.cos(HOME_LAT)),0,0)},s,view,fly,skyRules,stormKind,spawnLife,species,setGeo}
`)(m,c,storage,world,text=>notice=text)
const {s,view,fly,skyRules,stormKind,spawnLife,species}=g
const visitor=()=>{
 let o
 spawnLife.populate(...g.local(s),(r,owner)=>{assert.equal(owner,-4);o=r})
 return o
}
assert.equal(species.length,144)
for(let i=0;i<species.length;i++){
 replay(null);s.yaw=0
 const aquatic=i===12||i===24||i>=27&&i<=58||i>=140||i===77
 g.lagoon(aquatic)
 const [x,y]=g.local(s)
 spawnLife.place(i)
 const r=visitor()
 assert.equal(r?.type,i,notice)
 assert(r.y>y&&r.scale>0&&Math.abs(r.x-x)<r.y-y)
 if(aquatic){assert(m.waterDepth(r.x,r.y)>0);assert(m.diveLevel(r.x,r.y,r.scale,0)<0)}
 const v=view(s)
 c[21]=m.terrainLevel(x,y)
 c.set([x,y,v.h,1,0,0,v.fov,...v.basis.flat(),0])
 c[20]=c[128]=c[130]=c[131]=c[132]=1
 p.set([r.id&65535,r.id>>>16,i,r.x,r.y,r.a,r.scale,0,0,0,-4,0,0,r.z,-1,0])
 m.render(320,200,1,0)
 const range=new Uint32Array(m.memory.buffer,m.itemBuffer(),8)
 assert.equal(range[0],r.id)
 const mask=new Uint8Array(m.memory.buffer,m.geometry()+range[6]*16,(range[7]-range[6])*16)
 assert(mask[15]>=80&&mask[15]<=207,'surface material '+species[i])
 if(i%2===0)m.render(320,200,0,0)
 assert.equal(item[0],r.id,'selection '+species[i])
 assert.equal(item[1],i)
 spawnLife.adopt(r.id)
 assert.equal(visitor(),undefined)
}
// A trapped, alarmed deer must hold its bearing until a route opens.
replay(null);g.lagoon(false);spawnLife.place(0)
const deer=visitor(),{x:dx,y:dy,a:yaw}=deer
deer.fright={dir:yaw, end:s.time+5}
m.solidPost(dx,dy,deer.z-.3,3,.85)
for(let i=0;i<75;i++){s.time+=1/60;visitor()}
assert(Math.abs(deer.a-yaw)<.02 && Math.hypot(deer.x-dx,deer.y-dy)<.01)
m.clearSolids()
for(let i=0;i<100;i++){s.time+=1/60;visitor()}
assert(Math.hypot(deer.x-dx,deer.y-dy)>1,'deer did not resume escape')
spawnLife.adopt(deer.id)
spawnLife.place(73);time+=12;assert(visitor());time+=169;assert(!visitor())
assert.equal(data.size,0)
console.log('144 animals spawn in front of player, register as selectable, leave on adoption or time out without changing saves')
g.lagoon(false)
s.yaw=0;s.tilt=.35
spawnLife.hatch(3);spawnLife.hatch(73)
assert.equal(visitor(),undefined)
s.time+=.54
const fox=visitor()
assert.equal(fox.type,3)
spawnLife.adopt(fox.id)
assert(!visitor())
spawnLife.hatch(62);replay(null);s.time+=1
assert(!visitor(),'egg carried into a new session')
spawnLife.hatch(62);s.time+=1
assert.equal(visitor().type,62)
time+=181;assert(!visitor())
spawnLife.hatch(27);s.time+=1;assert(!visitor(),'aquatic egg on dry land')
assert.equal(data.size,0)
console.log('Reusable egg flight, adoption, timeout, water requirement and session isolation passed')
s.climate=6;s.rain=s.charge=1
skyRules.set(s,'dayLock',true);skyRules.set(s,'calm',true)
const start=s.time
for(const lon of [-3,0,1,2.7]){
 g.setGeo(s,s.lat,lon,s.yaw,0)
 fly(s,.5,{})
 assert(view(s).sun[2]>.7)
 assert.deepEqual(view(s).weather,[-1,0,0,0])
 assert.equal(stormKind(s),1)
}
assert(s.time>start)
skyRules.set(s,'calm',false,true);skyRules.set(s,'dayLock',false,true)
assert(!skyRules.dayLock&&!skyRules.calm)
skyRules.reset();assert(skyRules.dayLock&&skyRules.calm)
skyRules.set(s,'calm',false);s.climate=8;fly(s,4,{})
assert.equal(stormKind(s),8);assert(s.rain>.5);assert(skyRules.dayLock)
console.log('Weather off, daylight, crew isolation, preferences and yellow rain passed')
