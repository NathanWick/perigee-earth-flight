import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
const code=['physics','universe','mirror','helios','session','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,near:()=>near,rocks,frame,draw,attach,hide,equip')
Function('m','c','$','document','window','assert','performance','const handlers={};'+code+`
let s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,hurt=0,keys,drag,joyX,joyY
const keygen=()=>'',trail={rifle:true,blast(v){hurt+=v}},notify=()=>{},W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
const [lo,la]=[s.lon,s.lat]
const skyTime={available:true,frame(q){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
liveWorld.attach(m)
giants.attach(m,c)
let x=0,y=0
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
function frame(t,hw=1){
 s.time=t;const p=view(s)
 c.set([x,y,1.72,t,0,0,s.scoped?.205:1.235,...p.basis.flat(),0])
 c[21]=m.terrainLevel(x,y)
 giants.frame(p,x,y)
 m.render(W,H,hw,0)
}
function aim(i,t,offset=0,hw=1){
 frame(t,hw)
 const o=giants.actors.get(i),[e,n,h]=o.eye
 s.yaw=Math.atan2(e-x,n-y)
 s.tilt=-Math.atan2(h+offset-c[21]-1.72,Math.hypot(e-x,n-y))
 frame(t,hw)
 return m.scopePick()
}
frame(1);giants.zoom()
for(const hw of [0,1])for(const id of [1,2]){
 const hit=aim(id,2,0,hw)
 assert.equal(giants.near()[hit-1]?.id,id,'pick '+hit+' for '+id)
}
assert(aim(1,3,-280)<0)
giants.fire()
assert.equal(giants.actors.get(1).hp,4)
const rock=giants.rocks[0],site=rock.end.slice()
frame(5);assert(c[253]>0)
x=70;frame(rock.impact+.13);assert.equal(hurt,0);assert.deepEqual(rock.end,site);x=0
for(let i=0;i<4;i++){
 const t=15+9*i
 assert(aim(1,t)>0,'jewel occluded '+i)
 giants.fire();giants.fire()
 assert.equal(giants.actors.get(1).hp,3-i)
 if(!i){frame(giants.rocks.at(-1).impact+.08);assert(hurt>0)}
}
frame(51)
assert(!giants.near().some(o=>o.id===1))
frame(300);assert(giants.near().some(o=>o.id===1&&o.hp===4))
console.log('CPU and GPU mesh picking, armor, cooldown, 4 crown hits, fixed aim, evasion, damage, death and regeneration passed')
const before=s.pos.slice()
helios.open()
const deck=helios.camera(),station=solarMirror.station
assert(Math.abs(deck.h+R-solarMirror.orbit)<1e-6)
assert(Math.abs(MU/solarMirror.orbit**2-solarMirror.orbit*(TAU/86164.09)**2)<1e-10)
helios.select(2)
for(let j=0;j<=180;j++){
 performance.t=j*100
 const p=helios.camera()
 assert(p.basis.flat().every(Number.isFinite)&&p.h>0)
 const target=toBasis(p.basis,toBasis(enu(unit(p.eye)),add(station,p.eye,-1)))
 assert(target[2]>0&&Math.abs(target[1]/target[2])<p.fov*.5)
 if(j===180)assert(length3(add(station,p.eye,-1))<45)
}
helios.close();assert.deepEqual(s.pos,before)
console.log('Geostationary acceleration balance and 181 reflected-ray camera samples down to Pinecrest passed')
for(const id of [0,1,2,3,4,5,6,7,8,9]){
 const q=initial();q.body=id
 q.vel=[0,0,0]
 const [r,gm]=well(id)
 fly(q,1,{})
 assert(Math.abs(q.v-gm/(r+START)**2)<.0001)
 assert(q.h<START)
}
for(const h of [200,5000,100000,1000000]){
 const q=initial();q.vel=[0,0,0];q.h=h;q.pos=mul(unit(q.pos),R+h)
 fly(q,1,{});assert(q.h<h&&q.v>6)
 q.hold=true;fly(q,2,{});const z=q.h;fly(q,1,{});assert.equal(z,q.h)
}
for(const id of [0,1,2,3,4]){
 const q=home();q.body=id;q.jv=5.6
 let high=0
 for(let j=0;j<1000;j++){fly(q,DT,{});high=Math.max(high,q.jump);if(!q.jump)break}
 assert(Math.abs(high-5.6**2/(2*localGravity(id)))<.001)
 assert.equal(q.jump,0)
}
console.log('Unpowered descent, planetary jump arcs, body-specific acceleration and powered hold passed')
`)(m,c,$,{body:stub(),createElement:stub},stub(),assert,{t:0,now(){return this.t}})

