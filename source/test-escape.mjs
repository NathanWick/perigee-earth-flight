// Exercise real sword timing, visibility, recoil, AI and projected bodies.
// Only the browser shell and save store are stand-ins. Each test uses a
// genuine member of the procedural population at those coordinates.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['physics','universe','wild','lives','herd','session','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('return {flush:save,attach,frame,draw,key:keyDown','return {flush:save,wounds,hurt,traits,readAnimals,attach,frame,draw,key:keyDown')
const reserveData=read('public/reserves.js','utf8').split('function reservePoint')[0]
Function('m','c','$','document','localStorage','assert','const trials={fear:true,falls:true};'+reserveData+lib+`
let s=home(),panel='',joined=false,forge={enabled:false},audio=false,paused=false,log=''
const fieldcraft={lit:false,swish(){}}
function notify(v){log=v}
function menu(v){paused=v}
const alpine={local:p=>[(p.lon-HOME_LON)*R*Math.cos(HOME_LAT),(p.lat-HOME_LAT)*R],scout(i,t){m.scout(i,t);return c.slice(150,162)}}
const pilotId='b',peers=new Map(),room=''
liveWorld.attach(m)
trail.attach(m,c);trail.select(1)
let dt=1/30
function frame(x,y){
 s.time+=dt;s.lat=HOME_LAT+y/R;s.lon=HOME_LON+x/(R*Math.cos(HOME_LAT))
 const p=view(s)
 c.set([x,y,1.72,s.time,0,0,p.fov,...p.basis.flat()])
 c[20]=1;c[21]=m.walkHeight(x,y);c[128]=1;c[134]=1;c[144]=2
 c[170]=c[174]=1;c[173]=.28;c[177]=.6;c[178]=.8
 c[241]=x-c[0];c[242]=y-c[1]
 trail.frame(p,x,y)
 m.prepareFrame(320,180,1,0);m.visualPass(1)
}
function test(X,Y,t,rate){
 trail.wounds.clear()
 s.time+=6;dt=1/rate;s.yaw=0;s.tilt=.25
 frame(X,Y)
 const animals=trail.readAnimals().filter(o=>o.type===t).sort((a,b)=>Math.hypot(a.x-X,a.y-Y)-Math.hypot(b.x-X,b.y-Y))
 assert(animals.length,'No '+species[t]+' near '+X+', '+Y)
 const initial=animals.find(v=>[0,.5,1,1.5,2].every(d=>Math.abs(m.walkHeight(v.x,v.y-d)-v.z+v.k*.69)<.75))||animals[0],x=initial.x,y=initial.y-2.2
 frame(x,y)
 log=''
 assert(trail.action())
 for(let j=0;j<Math.ceil(.175*rate);j++)frame(x,y)
 const direct=[...trail.wounds.keys()].map(id=>trail.readAnimals(id)[0]).filter(Boolean).at(-1)
 assert(direct,'No sword hit near '+X+', '+Y)
 assert.equal(direct.type,t);assert.equal(trail.wounds.get(direct.id).hp,trail.traits[t].max-32)
 // A healthy bison now survives two sword hits. Exercise the second
 // swing kill and herd response on a previously wounded animal.
 if(t===2){
  for(const rifle of [true,true,false])trail.hurt(direct,false,4,rifle)
  assert.equal(trail.wounds.get(direct.id).hp,6)
 }
 assert(c[226]>0,'No animal entered flight')
 const friends=trail.readAnimals().filter(o=>o.type===direct.type&&Math.hypot(o.x-direct.x,o.y-direct.y)<8)
 const key=direct.id,dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 let prev=direct,max=0,steps=0,bodies=0
 for(let j=0;j<rate*2;j++){
  if(j===Math.ceil(.4*rate)&&t===2)trail.action()
  frame(x,y)
  const o=trail.readAnimals(key)[0]
  if(!o){assert.equal(t,2,'Wounded animal vanished');continue}
  if(j%4===0)for(let i=0;i<m.itemCount();i++){
   const v=new DataView(m.memory.buffer,m.itemBuffer()+32*i,32)
   if(v.getUint32(0,true)!==key)continue
   const offset=new Float32Array(m.memory.buffer,m.itemOffsets()+8*i,2)
   assert(Math.abs(v.getFloat32(8,true)+offset[0]-o.x)<.001)
   assert(Math.abs(v.getFloat32(12,true)+offset[1]-o.y)<.001)
   bodies++
  }
  const move=dist(o,prev)
  max=Math.max(max,move)
  if(move>.001)steps++
  prev=o
 }
 const rest=trail.readAnimals()
 const moved=friends.filter(a=>{const b=rest.find(v=>v.id===a.id);return b&&dist(a,b)>3}).length
 assert(max<10/rate,'Teleport instead of a continuous stride')
 if(t===2){
  assert(!rest.some(o=>o.id===key),'Second swing should defeat the injured bison')
  assert(moved>=friends.length*.6,'Surviving herd must keep fleeing after a second swing')
 }else{
  assert(bodies>=2,'Expected visible bodies linked to movement')
  assert(steps>rate*.75,'Animation without actual motion')
  assert(dist(prev,direct)>3,'Target pinned near strike position')
  if(friends.length>=4)assert(moved>=friends.length*.5,'Stuck herd')
 }
 console.log(species[t],X,Y,rate+' Hz',t===2?'second hit':dist(prev,direct).toFixed(2)+' m',moved+'/'+friends.length+' scattered')
}
// Green, deer by the village buildings, two swings on the prairie,
// mountain goats, a distant elk herd and a trail blocked by a rock.
for(const row of [[0,0,1,30],[0,0,0,30],[-3600,-3600,2,30],[8000000,-4300000,118,30],[12000000,5500000,1,60],[13000000,7000000,1,30]])test(...row)
// Shared poses must keep that same precision through the JS / WASM
// boundary and the existing millimetre-resolution crew packet.
const [x,y]=alpine.local(s)
const o=trail.readAnimals().find(a=>a.type===1&&Math.hypot(x-a.x,y-a.y)<15)
const row=[o.id,o.x+.031,o.y-.068,o.a,.55,0,.81,0]
peers.set('a',{at:0,from:{},a:{20:[row]}})
joined=true;liveWorld.animals();c[127]=s.time;frame(x,y)
const peer=trail.readAnimals(o.id)[0]
assert(Math.hypot(peer.x-row[1],peer.y-row[2])<1e-5)
const echoed=liveWorld.packet().poses.find(v=>v[0]===o.id)
assert.equal(echoed.length,row.length)
assert(Math.hypot(echoed[1]-row[1],echoed[2]-row[2])<.001)
console.log('Remote fractional pose survives a crew round trip')
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert)
