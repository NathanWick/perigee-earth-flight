import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png')
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast)
m.enableCoast();m.prepare()
import {gunzipSync} from 'node:zlib'
new Uint8Array(m.memory.buffer,m.islands(),islands.length).set(islands)
const net=gunzipSync(read('public/drainage.bin'))
new Uint8Array(m.memory.buffer,m.lineIndex(),net.length).set(net)
const dem=mono("district.png","RGB").filter((v,i)=>i%3===0)
new Uint8Array(m.memory.buffer,m.cityDEM(),dem.length).set(dem)
const grid=mono('watershed.png','RGB').filter((v,i)=>i%3!==0)
new Uint8Array(m.memory.buffer,m.climateGrid(),grid.length).set(grid)
assert(m.openChart(net.length))
m.bake();m.seedVillage()
const stub=()=>({children:[],dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const data=new Map()
const code=['physics','universe','alpine','forge','ship'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const lib=Function('wasm','$','document','window','canvas','localStorage','handlers',code.replace('let m,config,nHull','let m=wasm,config=new Float32Array(wasm.memory.buffer,wasm.config(),256),nHull')+
`;let s=home(),panel='',paused=false,audio=false;forge.attach(wasm);function notify(text){s.notice=text}
return {run,alpine,takeoff,s,home,forge,board,fly,local:alpine.local,displace,height:alpine.height,liftOff,flightDeck,setGeo,HOME_LAT,HOME_LON,START}`)(
 m,$,{...stub(),body:stub(),createElement:stub},stub(),stub(),{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}, {})
const {s,local,run}=lib
// Walk from actual worldwide travel spawn points. Do not request jump
// or flight until the player is well inside a roofed gallery.
let seed=937
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const find=Function('m','random','const document={addEventListener(){}},handlers={},$=()=>document;'+['physics','universe','chart','reserves'].map(n=>read('public/'+n+'.js','utf8')).join('\n')+';return earthScout(m,random)')(m,rand)
let n=0
for(let k=0;k<24000&&n<12;k++){
 const q=find(n%3?'cave':'lava',[])
 if(!q)continue
 n++;Object.assign(s,q); s.feet=undefined;s.wings=s.swim=s.gliding=s.falling=false;s.jump=s.jv=s.east=s.north=0
 const [a,b]=local(s)
 for(let j=0;j<2800;j++){
  s.time+=1/120;run(s,1/120,{forward:1,side:Math.max(-1,Math.min(1,(m.tubePath(a,local(s)[1]+2,0)-local(s)[0])*.4))})
  if(local(s)[1]>b+33)break
 }
 const [x,y]=local(s)
 assert(y-b>32,'Blocked entrance at '+[a,b])
 assert(m.rockStep(x,y,s.feet+s.jump,.04)<1e6)
 assert(m.rockTop()<9999)
 s.wings=true;s.jv=13
 for(let j=0;j<450;j++){
  const z=s.feet+s.jump
  s.time+=1/120;run(s,1/120,{lift:1,side:1,boost:true})
  const feet=s.feet+s.jump
  assert(feet-z<.4,'Escaped to surface')
  assert(m.rockStep(...local(s),feet,.04)<1e6,'Entered solid rock')
  assert(m.rockTop()-feet>1.89,'Head crossed the roof')
 }
 assert(Math.abs(m.rockTop()-s.feet-s.jump-1.96)<.01)
}
assert.equal(n,12)
console.log(n,'cave entrances walked and boosted flight constrained by rock')

// A legacy position on a rounded grid boundary may leave shoulders in
// solid rock. Resolve the overlap within the gallery, without surfacing.
lib.setGeo(s,lib.HOME_LAT+107/6371000,lib.HOME_LON-131073/(6371000*Math.cos(lib.HOME_LAT)),0,0)
Object.assign(s,{wings:true,feet:37.186355,jump:0,jv:0,east:0,north:0,gliding:false})
for(let j=0;j<120;j++)run(s,1/120,{lift:1})
assert(s.jump>1)
assert(m.rockStep(...local(s),s.feet+s.jump,.04)<1e6)
assert(m.rockTop()<45)
console.log('Saved position against a rounded cave wall can fly within the gallery')

// Approaching in flight, the cave mouth is beyond the local 60 m mesh.
for(const x of [-131072,-98304]){
 const c=new Float32Array(m.memory.buffer,m.config(),256)
 c.fill(0);c.set([x,-72,21.72,90,0,0,1.235,1,0,0,0,.22,.975,0,.975,-.22,0])
 c[128]=c[20]=1;c[21]=m.walkHeight(x,-72)
 m.render(640,400,2,0)
 assert(new Uint8Array(m.memory.buffer,m.maskData(),512**2).some(Boolean),'Missing portal at '+x)
}

// Drive through the normal walking tick, including the shoulder sweep
// and the next tick's support check. Each stamp is two metres wide.
function ledge(rise,high){
 m.resetWorld()
 Object.assign(s,lib.home(),{walk:true,wings:false,third:true,feet:-120,yaw:0,tilt:0,jump:0,jv:0,ledgeTime:undefined})
 lib.setGeo(s,lib.HOME_LAT-203.5/6371000,lib.HOME_LON+8.5/(6371000*Math.cos(lib.HOME_LAT)),0,0)
 for(let y=-204;y<=-198;y+=2){
  assert(m.edit(8,y,-12000+(y>=-202?rise:0),34))
  if(high)assert(m.edit(8,y,-11800+(y>=-202?rise:0),34))
 }
 const walk=forward=>{s.time+=1/120;run(s,1/120,{forward})}
 for(let j=0;j<65;j++)walk(1)
 const y=local(s)[1]
 if(!high||rise>145){
  assert(y< -203&&s.feet===-120,'Walked through ceiling or wall '+[y,s.feet]);return
 }
 assert(y> -202.7&&Math.abs(s.feet+120-rise/100)<.01,'Failed to climb '+[y,s.feet])
 assert(Number.isFinite(s.ledgeTime))
 for(let j=0;j<87;j++)walk(-1)
 assert(local(s)[1]<-203&&Math.abs(s.feet+120)<.01,'Failed to step back down')
}
ledge(125,true);ledge(125,false);ledge(170,true)
console.log('Automatic ledge ascent and descent, ceiling clearance and tall wall passed')

// The east wall opens into a joint here. Check the full walking
// footprint all the way into the recess, then the rock beyond it.
for(const [y,depth] of [[198.5,10],[242.5,10]]){
 const x=Math.floor(m.tubePath(-131072,y,0))+.5,z=m.tubeBed(x,y)
 for(let i=0;i<=depth;i++){
  assert(m.tube(x+i,y))
  assert(Math.abs(m.rockStep(x+i,y,z,.53)-z)<.05)
  assert(m.rockTop()>z+1.96)
 }
 assert(!m.tube(x+depth+1,y))
}
