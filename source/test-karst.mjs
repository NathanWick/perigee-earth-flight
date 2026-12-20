import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
const coast=Buffer.concat(['earth-land.png','basin-land.png'].map(name=>mono(name)))
const islands=mono('islands.png'),rivers=mono('waterways.png')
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
const {s,home,board,fly,local,displace,height,liftOff,flightDeck:d,setGeo,HOME_LAT,HOME_LON,START,forge}=lib
const x0=-131072
const stops=Function('return '+read("public/chart.js","utf8").match(/const stops=(.*)/)[1])()
const floor=(x,y,z)=>m.footing(x0+x,y,z)
const wet=(x,y,z)=>m.caveWater(x0+x,y,z)-z
const cells=new Map()
let h=m.terrainLevel(x0,-5),maxWidth=0,maxRoof=0,maxDepth=0,sections=0
for(let j=0;j<=311;j++){
 const path=m.tubePath(x0,j,0)
 h=m.footing(path,j,h+.4)
 let width=0,runs=0,open=false
 for(let i=-100;i<=46;i++){
  const x=i+.5,y=j+.5
  if(!m.tube(x0+x,y)){open=false;continue}
  let z=floor(x,y,h+1.88)
  if(z>h+2||z<h-10||m.ceiling(x0+x,y,z)<z+1.8){open=false;continue}
  if(!open)runs++
  open=true;maxWidth=Math.max(maxWidth,++width)
  let d=wet(x,y,z),clearance=m.ceiling(x0+x,y,z)-z
  if(clearance<100)maxRoof=Math.max(maxRoof,clearance)
  maxDepth=Math.max(maxDepth,d)
  cells.set(j*512+i,{x,y,z,d})
 }
 if(runs>=3)sections++
}
console.log({maxWidth,maxRoof,maxDepth,sections})
// Flood the actual walkable footprint starting at the mouth. A seam
// separating the lake, feeder or outer passages from the player fails.
function flood(first,liquid=false){
 const seen=new Set([first])
 for(const k of seen){
  const p=cells.get(k)
  for(const n of [k-1,k+1,k+512,k-512]){
   const q=cells.get(n)
   if(!q||seen.has(n))continue
   if(liquid?q.d>.01:Math.abs(q.z-p.z)<1.01)seen.add(n)
  }
 }
 return seen
}
const reachable=flood(0)
const river=flood(54*512-11,true)
console.log('visited',reachable.size,'/',cells.size,'wet',river.size,'pool',river.has(157*512))
console.log('branches', [...reachable].filter(k=>cells.get(k).x< -45).length)
for(const [name,x,y,at,yaw] of stops.filter(t=>t.length>3)){
 const z=m.footing(x,y,at)
 console.log(name,z,m.ceiling(x,y,z),reachable.has(y*512+x-x0))
 assert(z<=at&&m.ceiling(x,y,z)-z>2&&m.caveWater(x,y,z)<z)
 assert(reachable.has(y*512+x-x0))
}
const q=home()
setGeo(q,HOME_LAT+156/6371000,HOME_LON+(x0+23)/(6371000*Math.cos(HOME_LAT)),-Math.PI/2,0)
q.feet=m.footing(x0+23,156,36)
console.log('start',local(q),q.feet)
let deepest=0,inWater=0
for(let i=0;i<1850;i++){
 lib.run(q,1/120,{forward:1,lift:i>370&&i<735?-1:i>=735?1:0})
 deepest=Math.max(deepest,q.dive||0)
 if(q.swim)inWater++
 if(i%210===0)console.log('swim',i,local(q)[0]-x0,q.feet,q.dive)
 assert(q.feet<43&&q.feet>25)
}
console.log({deepest,inWater,end:local(q)[0]-x0})
assert(maxDepth>5&&maxRoof>22&&sections>80)
assert([...reachable].some(k=>cells.get(k).x< -50))
assert(reachable.size>12000&&river.has(157*512)&&river.size>1500)
assert(deepest>3.2&&inWater>750&&!q.swim&&local(q)[0]-x0< -20)
let prev=Infinity,widest=0
for(let y=55;y<=157;y++){
 const k=[...river].find(k=>Math.floor(cells.get(k).y)===y)
 assert(k,'connected water at row '+y)
 const p=cells.get(k),line=p.z+p.d
 assert(line<=prev+.002,'downhill spring at row '+y)
 prev=line
}
for(let j=120;j<190;j++){
 let row=0
 for(let i=-90;i<=45;i++){
  row=reachable.has(j*512+i)?row+1:0
  widest=Math.max(row,widest)
 }
}
console.log('widest contiguous traversable transect',widest)
assert(widest>60)
function footprint(x){
 const a=[]
 for(let j=31;j<310;j+=3)for(let i=-99;i<=56;i+=3)
  a.push(!!m.tube(x+i+.5,j+.5))
 return a
}
const quartz=footprint(x0),lava=footprint(-98304)
assert(quartz.filter((t,i)=>t!==lava[i]).length>200)
assert.deepEqual(footprint(x0),quartz)
// Verify the actual WebGL upload, including distinct liquid and rock tags.
const c=new Float32Array(m.memory.buffer,m.config(),256)
const tags=new Uint8Array(m.memory.buffer,m.geometry(),16000000)
for(const [name,x,y,z] of stops.filter(t=>t.length>3)){
 c.set([x,y,1.7,3,0,0,1.2,1,0,0,0,.1,1,0,1,-.1,0])
 c[20]=1;c[21]=m.footing(x,y,z);c[128]=1
 m.render(640,360,2,0)
 const r=new Int32Array(m.memory.buffer,m.batches(),12)
 let water=0,spires=0
 assert(r[4]>=0&&r[5]>0)
 for(let k=r[4];k<r[4]+r[5];k++){
  const tag=tags[k*16+15]
  if(tag>=210&&tag<=214)water++
  if(tag===216)spires++
 }
 console.log(name,'liquid vertices',water,'dripstone',spires)
 assert(water>300&&spires>300&&m.triangles()<300000)
}

// Cut a level trench outside the generated lake. The dry gap must
// isolate it until breached. A second tunnel under the trench stays dry.
{
 const X=x0,Y=157
 const water=(i,z=32)=>m.caveWater(X+i+.5,Y+.5,z)
 const step=sec=>{for(let i=0;i<sec*30;i++)m.flowStep(1/30)}
 const trench=(start,end,z=3200)=>{for(let i=start;i>=end;i-=2)assert(m.edit(X+i,Y+1,z,34))}
 m.resetWorld();m.liveFlow(1)
 trench(37,23);step(3)
 assert(water(32)<-1e6)
 trench(21,19)
 assert(m.waterWork()&4)
 const reserve=m.floodVolume()
 step(.5)
 assert(water(20)>32.1&&water(36)<-1e6)
 const wall=mat=>{
  for(let y=Y;y<=Y+1;y++)for(let z=32;z<34;z++)assert(m.edit(X+30,y,z,mat))
  step(6)
 }
 // Close ahead of the wave. A wall must stop it until reopened.
 wall(2);step(10)
 assert(water(24)>33&&water(36)<-1e6)
 wall(0)
 assert(water(36)>32&&water(36)<water(20))
 step(240)
 const line=water(36)
 assert(line>33&&Math.abs(line-water(20))<.02)
 trench(31,31,2300);step(2)
 assert(water(30,23)<-1e6&&water(30)>33)
 assert(m.waterDepth(X+30.5,Y+.5)<.005)
 const token=m.snapshotFlow()
 m.resetWorld();trench(37,19);trench(31,31,2300);m.restoreFlow(token)
 assert(Math.abs(water(36)-line)<.02)
 // Closing a full, blind trench traps the water already downstream.
 // Neither a solid wall nor a soil deposit can delete that volume.
 const mass=m.floodVolume()
 wall(2)
 assert(water(24)>33&&water(30)<-1e6&&water(36)>33)
 wall(0)
 assert(water(36)>33)
 for(let j=0;j<4;j++)assert(m.edit(X+27,Y+1,3250+j*50,35))
 step(6)
 assert(water(24)>33&&water(26)<-1e6&&water(36)>33)
 assert(m.floodVolume()>=mass-.01)
 m.resetWorld()
 assert(m.pourBelow(X+27,Y,35,120))
 step(6)
 // This pour reaches the lake, which brings its original contents
 // into the same volume ledger. Nothing else should be added.
 assert(Math.abs(m.floodVolume()-reserve-120)<.05&&water(27,35)>35)
 m.clearFlood()
 assert(m.floodVolume()>=reserve&&m.floodVolume()<reserve+120)
 // Isolated rock below the trench still holds just the poured dose.
 m.resetWorld();trench(37,23,2300)
 assert(m.pourBelow(X+27,Y,23.1,120))
 step(6)
 assert(Math.abs(m.floodVolume()-120)<.05&&water(27,23)>23)
 m.clearFlood()
 assert.equal(m.floodVolume(),0)
 console.log('Lake breach, isolated layers, replay, dam, removal, refill and conservative pour passed')
}
