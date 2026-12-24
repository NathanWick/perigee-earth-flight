// Two adjacent basins and a shovel-width saddle. Use the same flight,
// input tool, journal and WASM simulation as the game.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const storage=new Map(),store={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub()
$('toolTabs').children=[stub(),stub(),stub()]
const code=['physics','universe','alpine','aiming','forge','kinds','makings','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const dig=Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 let audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false},s,msg
 function notify(t){msg=t}
 `+code.replace('let m,config,nHull','let m=wasm,config=c')+`
 s=home();fieldcraft.attach(wasm,c);forge.attach(wasm);wasm.liveFlow(1)
 return (x,y,h=0,mode='hover',pitch=1.16,action='Dig')=>{
  setGeo(s,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  s.wings=mode==='hover';s.swim=mode==='wade'
  s.tilt=pitch;s.feet=wasm.elevation(x,y);s.jump=h
  fieldcraft.useCraft(6,action)
  return msg
 }
 `)(wasm,new Float32Array(wasm.memory.buffer,wasm.config(),256),$,
 {...stub(),body:stub(),createElement:stub},stub(),stub(),store,{})
const x=400,y=138
const step=n=>{for(let i=0;i<n*30;i++)wasm.flowStep(1/30)}
const water=(u,v)=>wasm.floodAt(x+u,y+v)
function downstream(){
 let v=0
 for(let i=-10;i<=10;i++)for(let j=6;j<=18;j++)v+=water(i,j)
 return v
}
const mass=n=>assert(Math.abs(wasm.floodVolume()-n)<.001,[n,wasm.floodVolume()])
for(const [j,h,r] of [[-2,800,31],[6,800,31],[12,800,31],[0,750,30],[10,710,30]])assert(wasm.edit(x,y+j,h,r))
assert(wasm.pourWater(x,y,4))
step(60);mass(4)
assert.equal(downstream(),0)
const lip=()=>wasm.elevation(x,y+4),before=lip()
assert(water(0,0)>.08)
dig(x,y+4,140)
assert.equal(lip(),before,'a distant flyby must not dig')
const message=dig(x,y+4)
assert(Math.abs(before-lip()-.35)<.001,message)
assert.equal(downstream(),0,'no instantaneous transfer')
step(1);const first=downstream()
step(24);const next=downstream()
step(65);const last=downstream()
console.log({first,next,last,left:water(0,0)})
assert(first>0&&first<next&&next>1&&last>next,'flow stopped before pressure equalised')
mass(4)
const old=wasm.elevation(x,y+8)
dig(x,y+8,0,'wade')
assert(wasm.elevation(x,y+8)<old-.3)
step(2);mass(4)
assert.equal(JSON.parse(storage.get('pg10:solo')).length,2)
console.log('Dry rim, out of reach, hover, opening, wading and conservation passed')
// A real generated mountainside, no prepared terrain. Release 100 m³,
// wait for pooling, open one shoulder at the ridge above a second slope.
wasm.clearFlood()
assert(wasm.pourWater(1400,430,100))
step(105)
const region=()=>{let d=0;for(let i=1360;i<=1470;i++)for(let j=479;j<=590;j++)d+=wasm.floodAt(i,j);return d}
const pool=wasm.floodAt(1411,475),top=wasm.terrainLevel(1411,475)
step(20)
const oldRegion=region(),oldTop=wasm.terrainLevel(1411,475)
wasm.clearFlood()
assert(wasm.pourWater(1400,430,100))
step(105)
assert(Math.abs(wasm.terrainLevel(1411,475)-top)<.0001)
const note=dig(1411,476)
step(20)
// The brush lowered the bed too. Compare the actual waterline and volume
// below the breach to an equal-duration control left undisturbed.
console.log('Mountain',note,oldTop,wasm.terrainLevel(1411,475),oldRegion,region())
assert(pool>.2&&wasm.terrainLevel(1411,475)<oldTop-.1)
assert(region()>oldRegion+1)
mass(100)
// Follow another stream beyond the old map boundary, preserve
// its pool when pouring elsewhere, and change map focus without affecting the water.
wasm.clearFlood()
assert(wasm.pourWater(1220,138,100))
step(90)
let beyond=0,farX=0,farY=0,deepest=0
for(let i=-160;i<=160;i++)for(let j=-160;j<=160;j++)if(Math.max(Math.abs(i),Math.abs(j))>80){
 const d=wasm.floodAt(1220+i,138+j)
 beyond+=d
 if(d>deepest){farX=1220+i;farY=138+j;deepest=d}
}
assert(beyond>80)
mass(100)
assert.equal(wasm.floodOut(),0)
assert(wasm.floodNear(farX,farY))
wasm.floodFocus(farX,farY)
const readout=new Uint32Array(wasm.memory.buffer,wasm.floodMap(0,161),161*161)
assert.equal(readout[80*161+80]>>>16&255,252)
assert(wasm.pourWater(-500,100,4))
step(3);mass(104)
assert(wasm.floodAt(farX,farY)>.01)
assert(!wasm.floodLimited())
console.log(beyond,'m³ past the old simulation edge. Map, second pour and earlier pool passed')

const latest=()=>JSON.parse(storage.get('pg10:solo')).at(-1)

dig(500,200,30,'hover',.7)
const [,cx,cy,,op]=latest()
assert.equal(op,25)
assert(cy>220&&cy<270)
assert(wasm.soilChange(cx,cy)<-1.19&&wasm.soilChange(cx+7,cy)<-.1)
assert.equal(wasm.soilChange(cx+11,cy),0)
dig(500,200,30,'hover',.7,'Refill')
assert.equal(latest()[4],37)
assert(wasm.soilChange(cx,cy)>-.25&&wasm.soilChange(cx,cy)<=0)
dig(500,200,30,'hover',.7,'Raise')
assert.equal(latest()[4],22)
assert(wasm.soilChange(cx,cy)>.75)
console.log('Personal flight 30 m above ground, ranged dig, backfill and raise passed')
