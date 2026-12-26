// Exercise real sword timing, visibility, recoil, AI and projected bodies.
// Only the browser shell and save store are stand-ins. Each test uses a
// genuine member of the procedural population at those coordinates.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
// Wild animals are rare. Fill the land with them, so there is plenty to check.
m.wildCount(-1,200)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map()
const stub=()=>({children:[],setAttribute(){},after(){},append(b){this.children.push(b);els[b.id]=b},querySelector(){return stub()},showModal(){},close(){},style:{},firstChild:{style:{}},lastChild:{}})
const els={},$=id=>els[id]??=stub()
const lib=['effects','physics','universe','wild','lives','weighing','natures','decide','kinds','things','herd','session','characters','jobs','trail'].map(n=>read('public/'+n+'.js','utf8')).join('\n').replace('return {flush:save,attach,frame,draw,key:keyDown','return {flush:save,state,bodies,fall,down,bodyAim,rememberCut,wounds,hurt,traits,bandage,readAnimals,attach,frame,draw,key:keyDown')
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
 const cuts=m.bladeMarks()
 const heavy=t===1&&rate===60
 if(heavy){
  assert(trail.press('pad'))
  for(let j=0;j<26;j++)frame(x,y)
  trail.stopBeam('pad')
  assert.equal(c[250],3)
  assert.equal(trail.wounds.size,0)
 }else assert(trail.action())
 for(let j=0;j<Math.ceil(.175*rate);j++)frame(x,y)
 assert(m.bladeMarks()>cuts,'Sword did not leave a mark on the posed mesh')
 assert.equal(new Uint32Array(m.memory.buffer,m.animalWraps(),1)[0],0,'untreated animal received a wrap')
 const direct=[...trail.wounds.keys()].map(id=>trail.readAnimals(id)[0]).filter(Boolean).at(-1)
 assert(direct,'No sword hit near '+X+', '+Y)
 assert.equal(direct.type,t);assert.equal(trail.wounds.get(direct.id).hp,trail.traits[t].max-(heavy?56:32))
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
 assert(max<1.12*Math.max(10,lifeProfiles[t]?.gait?.run??0)/rate,'Teleport instead of a continuous stride')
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
// Someone who just joined follows the crew before leading any animals.
assert.equal(liveWorld.packet().poses.length,0)
{const now=performance.now.bind(performance);performance.now=()=>now()+1000}
s.time+=.01;liveWorld.animals()
const echoed=liveWorld.packet().poses.find(v=>v[0]===o.id)
assert.equal(echoed.length,row.length)
assert(Math.hypot(echoed[1]-row[1],echoed[2]-row[2])<.001)
console.log('Remote fractional pose survives a crew round trip')
const wraps=new Uint32Array(m.memory.buffer,m.animalWraps(),4097)
trail.bandage(o.id,true)
frame(x,y)
assert.deepEqual(Array.from(wraps.slice(0,2)),[1,o.id])
trail.bandage(o.id,false)
assert.equal(wraps[0],0)
console.log('Blade contact drawn on live geometry, independent of treatment and removal')
// A genuine downed rig, viewed from above the flank. Exercise the regular
// timed swing twice. Neither may award another kill or enter the rescue path.
s.yaw=0;s.tilt=.69;dt=.05
frame(0,-24)
const body=trail.fall({id:710923,type:7,x:0,y:-22.2,z:m.walkHeight(0,-22.2)+.69,k:1,a:0},{x:0,y:-24})
Object.assign(body,{asleep:true,side:1,roll:1.54,glance:1.54,kick:0,vx:0,vy:0,vz:0})
trail.down.set(body.id,99999)
const score=JSON.stringify(trail.state.done)
for(const dx of [0,.25]){
 for(let j=0;j<16;j++)frame(dx,-24)
 const aim=trail.bodyAim(dx,-24)
 assert.equal(aim?.b,body,'blade should intersect prone animal')
 body.kick=0;body.asleep=true
 trail.action()
 for(let j=0;j<5;j++)frame(dx,-24)
 assert(!body.asleep&&body.kick>0)
 assert.equal(trail.down.get(body.id),99999)
 assert.equal(JSON.stringify(trail.state.done),score)
}
assert.equal(trail.state.scars.filter(a=>a[0]===body.id).length,2)
const saved=JSON.parse(localStorage.getItem('perigee.rangers.1'))
assert.equal(JSON.stringify(saved.scars),JSON.stringify(trail.state.scars))
m.clearCuts()
trail.attach(m,c)
for(let i=0;i<64;i++)m.bladeContact(5000+i,0,0,.25,.8,0,1,0,90)
const pet=new Float32Array(m.memory.buffer,m.petBuffer(),16)
const keys=new Uint32Array(m.memory.buffer,m.petKeys(),4096)
keys[0]=body.id
c[3]+=600;c[130]=1
pet.set([body.id&65535,body.id>>>16,7,body.x,body.y,0,1,0,0,0,-5,1,1.54,body.z,-1,0])
const before=m.bladeMarks()
m.prepareFrame(320,180,1,0);m.visualPass(0)
assert.equal(m.bladeMarks()-before,2,'old contacts lost after save, cache turnover or roll')
console.log('Repeated prone swings, no duplicate rewards, two lasting marks on the rolled mesh')
dt=1/60
const ticks=n=>{for(let i=0;i<n;i++)frame(-.17,-24)}
ticks(88)
const countCuts=()=>trail.state.scars.filter(a=>a[0]===body.id).length
const start=countCuts()
for(const [i,src] of ['pointer','key'].entries()){
 assert(trail.press(src));ticks(2);trail.stopBeam(src)
 ticks(12);assert.equal(c[250],i);assert.equal(countCuts(),start+i+1)
 ticks(21)
}
assert(trail.press('pad'));ticks(22)
assert.equal(countCuts(),start+2,'charging is not a free light attack')
ticks(4);assert.equal(c[250],3);trail.stopBeam('pad')
ticks(48);assert.equal(countCuts(),start+3)
trail.press('pointer');ticks(6);trail.stopBeam('pointer',false);ticks(36)
assert.equal(countCuts(),start+3,'cancelled input cannot strike')
console.log('Tap slash, follow-up jab, held sweep and cancellation passed')
// Trigger a real gun alarm. Measure heading through wraparound and check
// both the open herd and one temporarily blocked by newly placed scenery.
{
 s=home();joined=false;s.time+=100;dt=.05;s.yaw=0;s.tilt=.25
 frame(0,0)
 const herd=trail.readAnimals().filter(o=>(o.type===0||o.type===1)&&Math.hypot(o.x,o.y)<50)
 assert(herd.length>=5)
 const deer=herd[0]
 for(let i=0;i<12;i++)m.solidPost(deer.x+.8*Math.cos(i*Math.PI/6),deer.y+.8*Math.sin(i*Math.PI/6),m.terrainLevel(deer.x,deer.y)-1,3,.47)
 trials.sound=true;trail.option('sound',true)
 trail.reportShot(0,0,c[21]+1.72,false)
 let previous=deer.a,rotation=0
 for(let j=0;j<60;j++){
  frame(0,0)
  const current=trail.readAnimals(deer.id)[0]
  const change=current.a-previous
  rotation+=Math.abs(Math.atan2(Math.sin(change),Math.cos(change)))
  previous=current.a
  assert(Math.hypot(current.x-deer.x,current.y-deer.y)<.05)
 }
 assert(rotation<.2,'Trapped deer spun '+rotation+' radians')
 const moved=o=>{const p=trail.readAnimals(o.id)[0];return p&&Math.hypot(p.x-o.x,p.y-o.y)>4}
 assert(herd.filter(moved).length>=herd.length*.6,'No progress away from shot')
 m.clearSolids()
 for(let j=0;j<60;j++)frame(0,0)
 assert(moved(deer),'Escape did not resume when the obstacle was removed')
 console.log('Gunshot, blocked deer, herd escape and recovery passed')
}
// Optional effects can silence witnesses, never the animal itself.
trials.sound=trials.fear=trials.falls=false
test(0,0,1,30)
console.log('Direct sword response with hearing, witnesses and impact physics off')
`)(m,c,$,{createElement:stub,body:stub()},{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},assert)
