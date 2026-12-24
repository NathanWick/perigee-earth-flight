// Use live placement, sword input, the shared movement solver and the
// rendered guest pose. The test world has an open civic lawn and a wall.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const src=name=>read('public/'+name+'.js','utf8')
const node=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);nodes[b.id]=b},querySelector:node,style:{},firstChild:{style:{}},lastChild:{}})
const nodes={},$=id=>nodes[id]??=node()
const expedition=src('expedition')
const code=['physics','universe','wild','lives','kinds','things','spawn','characters','jobs','trail'].map(src).join('\n')+expedition.slice(expedition.indexOf('function family(i)'),expedition.indexOf('// These are the same homes'))
const hooks={},trials={fear:true,falls:true}
const liveWorld={now:()=>s.time,on:(type,fn)=>hooks[type]=fn}
const {s,trail,spawnLife,view}=Function('m','c','$','document','liveWorld','trials',src('reserves').split('function reservePoint')[0]+code+`
 const s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,room=''
 const fieldcraft={lit:false,swish(){}},alpine={local:()=>[0,-3600]}
 function notify(){}
 trail.attach(m,c);spawnLife.attach(m);trail.select(1)
 return {s,trail,spawnLife,view}
`)(m,c,$,{body:node(),createElement:node},liveWorld,trials)
c[20]=c[128]=c[131]=c[134]=1;c[144]=2
c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
// Change the terrain around an already active wild colony. New
// colonies still avoid buildings, but these animals need a way out.
{
 m.territory(0)
 const x=c[150],y=c[151]-4
 function observe(time){
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[21]=m.elevation(x,y);c[147]=1
  m.prepareFrame(320,180,1,0);m.visualPass(1)
  return trail.nearby().filter(o=>o.type===0&&Math.hypot(o.x-x,o.y-y)<30)
 }
 const wild=observe(50)
 assert(wild.length>=2)
 for(let i=x-9;i<x+9;i++)for(let j=y-4;j<y+12;j++)
  assert(m.edit(i,j,Math.ceil(m.terrainLevel(i,j))+6,3))
 for(const o of wild)assert(m.startle(o.id,x,y,3,1))
 let after
 for(let k=1;k<=20;k++)after=observe(50+k*.1)
 const escaped=wild.filter(o=>after.some(a=>a.id===o.id&&dist(o,a)>2))
 assert(escaped.length>=wild.length*.75,'new roof trapped the active wild herd')
 console.log(escaped.length,'of',wild.length,'wild deer fled under a new roof')
 c[147]=0
 m.resetWorld();m.seedVillage()
}
const y=-3600,z=Math.round(m.walkHeight(0,y))
m.groundsStart(0,y,z,500,500,1)
m.groundsFinish()
Object.assign(s,{yaw:0,tilt:.39,walk:true,time:100})
const pet={id:40005,type:0,x:0,y:y+1.3,visualZ:z,a:0,scale:1}
const place=(id,x,dy,type=0)=>hooks[5]([5,type,x,y+dy,z,Math.PI/2,id],{time:s.time,age:0})
function tick(dt=.1){
 s.time+=dt
 const p=view(s),visitors=[]
 c.set([0,y,1.72,s.time,0,0,p.fov,...p.basis.flat(),0]);c[21]=z
 trail.beginParty()
 trail.listMember(pet,-1)
 spawnLife.populate(0,y,r=>{
  r.visualZ=r.z;trail.listMember(r,-4)
  visitors.push(r)
 })
 trail.frame(p,0,y)
 m.prepareFrame(320,180,1,0);m.visualPass(1)
 return visitors
}
function dist(o,p){return Math.hypot(o.x-p.x,o.y-p.y)}
// No alarms and no player input. Individual rest is fine, a whole
// group with zero displacement despite having room to roam is not.
for(let i=0;i<6;i++)place(50130+i,i%3*2,2.2+Math.floor(i/3)*2)
const calm=tick().map(r=>({...r}))
for(let i=0;i<32;i++)tick()
assert(tick().filter((r,i)=>dist(r,calm[i])>.2).length>=2,'no normal movement on civic ground')
hooks[5](null)
s.time+=6
for(let i=0;i<6;i++)place(50030+i,i%3*2,2.2+Math.floor(i/3)*2)
const initial=tick().map(r=>({...r}))
assert.equal(initial.length,6)
assert(trail.action())
let herd
for(let i=0;i<4;i++)herd=tick(.05)
assert(!pet.injury&&!pet.down,'protected pet caught the swing')
assert(herd[0].injury?.hp>0,'a temporary visitor did not take the sword hit')
for(const o of herd){
 const ptr=m.wildCondition(o.id)
 assert(ptr&&new Float32Array(m.memory.buffer,ptr,4)[3]===4,'hit or visible witness did not flee')
}
for(let i=0;i<26;i++)herd=tick()
assert(herd.every((r,i)=>dist(r,initial[i])>3),'the herd ran in place on open civic ground')
console.log('Six deer scattered after one sword hit. Protected pet unharmed.')

// High blocks above every footprint must allow walking. A solid wall
// along the escape direction must still stop the same animal.
hooks[5](null)
for(let x=-9;x<=9;x++)for(let j=0;j<10;j++){
 assert(m.edit(x,y+j,z+4,3))
 if(j===7)for(let h=0;h<3;h++)assert(m.edit(x,y+j,z+h,3))
}
place(51000,0,2)
const start={...tick()[0]}
assert(m.modified(0,y+2))
assert(m.startle(start.id,0,y,3,1))
let farthest=0
for(let i=0;i<30;i++){
 const [deer]=tick()
 assert(deer.y<y+7||Math.abs(deer.x)>9,'ran through a solid wall')
 farthest=Math.max(farthest,dist(start,deer))
}
assert(farthest>2,'overhead roof stopped movement')
console.log('Open ground under a roof stayed walkable. The wall held.')

// Birds use the other movement path. A completed alarm must restart
// their route at the new location without snapping back to the nest.
hooks[5](null)
place(52000,24,1,10)
const [bird]=tick()
bird.fright={dir:0,end:s.time+2}
const origin={...bird}
for(let i=0;i<22;i++)tick()
const landing={...bird}
assert(!bird.fright&&dist(origin,landing)>1)
for(let i=0;i<35;i++)tick()
assert(dist(bird,landing)>.2&&dist(bird,origin)>1,'bird stopped forever or snapped home')
console.log('Visitor resumed wandering after flight')

// Even the smaller birds that fall on the first swing should be
// removed once, without pet-chase rewards or restoring a duplicate.
hooks[5](null)
place(53000,0,2,10)
tick()
assert(trail.action())
for(let i=0;i<5;i++)tick(.05)
assert.equal(tick().length,0)
assert.match(trail.chaseText(),/^0 pts/)
trail.option('reset',true)
assert.equal(tick().length,0)
console.log('Temporary wildlife takedown left no live duplicate or trial score')
