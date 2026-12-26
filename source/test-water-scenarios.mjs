// Water QA. Drive the shipped engine and inspect the geometry it sends to WebGL.
// earth-fixture creates a private WASM instance without opening any world saves.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'

m.worldStreams(1)
function reset(){
 m.liveFlow(0)
 m.clearFlood()
 m.resetWorld()
 m.liveFlow(1)
}
function advance(seconds){
 for(let i=0;i<seconds*30;i++)m.flowStep(1/30)
}
function near(actual,expected,tolerance,label){
 assert(Math.abs(actual-expected)<tolerance,label+' expected '+expected+', got '+actual)
}

// Draw from above or from the downstream side looking west. Vertex positions
// are camera-relative. The high byte gives the material for the water pass.
function waterPass(x,y,eye,side=false){
 const config=new Float32Array(m.memory.buffer,m.config(),256)
 const axes=side?[0,1,0, 0,0,1, -1,0,0]:[1,0,0, 0,1,0, 0,0,-1]
 config.set([x,y,eye-20,1,0,-1,1.23,...axes,0])
 config[20]=config[128]=config[131]=1
 config[21]=20
 const start=m.prepareFrame(880,512,2,0)
 const end=m.visualPass(9)
 const data=new Float32Array(m.memory.buffer,m.geometry(),end*4)
 const rgba=new Uint32Array(data.buffer,data.byteOffset,data.length)
 return {start:start*4,data,rgba}
}

function checkSurface(x,y,eye,wet){
 const {start,data,rgba}=waterPass(x,y,eye)
 const level=m.terrainLevel(x,y)
 let samples=0
 for(let i=start;i<data.length;i+=4){
  const material=rgba[i+3]>>>24
  if(material<10||material>50||Math.hypot(data[i],data[i+1])>.02)continue
  samples++
  near(eye-data[i+2],level,.25,'Surface with waves at '+[x,y])
 }
 assert.equal(samples>0,wet,'Water mesh at '+[x,y]+' should be '+(wet?'present':'absent'))
}

function staticLake(){
 reset()
 const x=400,y=138
 function checkVolume(){
  // Independently integrate one-square-metre columns across the pond and cut.
  let total=0
  for(let u=-12;u<=32;u++)for(let v=-12;v<=12;v++)total+=m.floodAt(x+u,y+v)
  near(total,140,.01,'Finite volume in pond and outlet')
  near(m.floodVolume(),total,.01,'Finite water inventory')
 }
 assert(m.edit(x,y,500,31))
 assert(m.pourWater(x,y,140))
 advance(120)
 const full=m.waterDepth(x,y)
 assert(full>1&&m.waterDepth(x+23,y)===0,'Unopened pond')
 checkVolume()
 checkSurface(x,y,22,true)
 checkSurface(x+23,y,22,false)
 // Cut from the dry end back to the lake, sloping from 4.8 m to 2.8 m.
 for(let u=26;u>=6;u-=2)m.edit(x+u,y,480-10*(u-6),29)
 advance(1)
 assert(m.waterDepth(x,y)<full&&m.waterDepth(x+23,y)===0,'Water must travel along the outlet')
 checkVolume()
 advance(15)
 const remaining=m.waterDepth(x,y)
 assert(remaining<full-.1&&m.waterDepth(x+23,y)>.2,'Pond must fall as the outlet fills')
 checkVolume()
 checkSurface(x+23,y,22,true)
 console.log('Finite lake depth',full,'→',remaining,'m, conserved 140 m³')
}

function riverTrench(){
 reset()
 const x=-3600 // Ember Canyon
 const stage=m.terrainLevel(x,0)
 for(let u=38;u>=26;u-=2)m.edit(x+u,0,1450,29)
 advance(5)
 assert.equal(m.waterDepth(x+36,0),0,'Dry trench before connection')
 for(let u=24;u>=18;u-=2)m.edit(x+u,0,1450,29)
 advance(1)
 assert.equal(m.waterDepth(x+36,0),0,'Water should take time to reach the end')
 advance(25)
 const depth=m.waterDepth(x+36,0)
 assert(depth>2,'River should fill its new branch')
 near(m.terrainLevel(x,0),stage,.1,'Renewing river level')
 near(m.terrainLevel(x+36,0),stage,.1,'Connected trench level')
 checkSurface(x+36,0,32,true)
 console.log('River trench filled to',depth,'m')
}

function riverDam(){
 reset()
 const x=-3600
 const upstream=()=>m.waterDepth(x,16)
 const downstream=()=>m.waterDepth(x-10,-15)
 const initial=upstream()
 assert(downstream()>2,'Channel must start wet')
 for(let u=-24;u<=24;u+=8)for(let n=0;n<16;n++)m.edit(x+u,0,0,22)
 advance(26)
 const impounded=upstream()
 assert(impounded>initial+1&&downstream()===0,'Dam must back up water and expose the downstream bed')
 checkSurface(x,16,32,true)
 checkSurface(x-10,-15,32,false)
 for(let u=-8;u<=8;u+=2)m.edit(x+u,0,1350,31)
 advance(30)
 assert(upstream()<impounded-1&&downstream()>2&&m.waterDepth(x,0)>2,'Breach must restore flow')
 checkSurface(x,0,32,true)
 checkSurface(x-10,-15,32,true)
 console.log('River upstream depth',initial,'→',impounded,'→',upstream(),'m after breach')
}

const X=-131072,Y=157
const level=(u=0,z=32)=>m.caveWater(X+u+.5,Y+.5,z)
function excavate(u0,u1,v0,v1,floor){
 // Excavate 2 m cubes, with inclusive horizontal bounds in metre cells.
 for(let u=u0+1;u<=u1;u+=2)for(let v=v0+1;v<=v1;v+=2){
  for(let z=34;z>=floor;z-=2)m.edit(X+u,Y+v,z*100,34)
 }
}
function caveBudget(){
 // Read the in-memory cave water records. Each channel cell covers 1 m².
 const count=m.saveWater(5)
 const cells=new Int32Array(m.memory.buffer,m.waterPort(),count*8)
 const values=new Float32Array(cells.buffer,cells.byteOffset,cells.length)
 let source=0,trench=0,pit=0
 for(let i=0;i<cells.length;i+=8){
  const u=cells[i]-X,v=cells[i+1]-Y,depth=values[i+5]
  assert(Number.isFinite(depth)&&depth>=0,'Invalid depth at '+[u,v])
  if(u>=26&&u<=39&&v>=-5&&v<=6)pit+=depth
  else if(u>=14&&u<=25&&v>=-2&&v<=1)trench+=depth
  else source+=depth
 }
 const total=source+trench+pit
 near(total,m.floodVolume(),.01,'Cave inventory')
 return {source,trench,pit,total}
}

function projectedArea(data,k){
 return Math.abs((data[k+4]-data[k])*(data[k+9]-data[k+1])-
                 (data[k+8]-data[k])*(data[k+5]-data[k+1]))/2
}

function checkPitSurface(height){
 const {start,data,rgba}=waterPass(X+33.5,Y+.5,25)
 // Inspect the square metre directly under the camera. Neighbouring
 // triangles may share its corners without actually covering the pool.
 let area=0
 for(let k=start;k<data.length;k+=12){
  const tag=rgba[k+3]>>>24
  if(tag<210||tag>214)continue
  const vertices=[k,k+4,k+8]
  if(!vertices.every(i=>Math.abs(data[i])<=.5&&Math.abs(data[i+1])<=.5))continue
  for(const i of vertices)near(25-data[i+2],height,.15,'Pit surface height')
  area+=projectedArea(data,k)
 }
 near(area,1,.001,'Pit surface coverage')
}

function checkWaterfall(u,v,eye=25){
 const {start,data,rgba}=waterPass(X+u,Y+v,eye,true)
 const top=level(25,28),bottom=level(26,20)
 assert(top>28&&bottom>20&&top-bottom>5,'Fixture must have a tall fall into water')
 // In this 1 m strip, vertices should span the water levels on both sides.
 // Ending at the outlet bed (28 m) leaves a nearly seven-metre strip of air.
 let area=0,low=Infinity,high=-Infinity
 for(let k=start;k<data.length;k+=12){
  const tag=rgba[k+3]>>>24
  if(tag<210||tag>214)continue
  const vertices=[k,k+4,k+8]
  if(!vertices.every(i=>u-data[i+2]===26&&v+data[i]>=0&&v+data[i]<=1))continue
  for(const i of vertices){
   low=Math.min(low,eye+data[i+1])
   high=Math.max(high,eye+data[i+1])
  }
  area+=projectedArea(data,k)
 }
 near(high,top,.001,'Waterfall starts at the lip')
 near(low,bottom,.001,'Waterfall reaches the receiving pool')
 near(area,top-bottom,.001,'Full vertical water coverage')
}

function springLake(){
 reset()
 const gauge=new Float32Array(m.memory.buffer,m.lakeGauge(X,Y,34),2)
 assert.equal(gauge[0],2,'Fixture must be a spring-fed cave lake')
 excavate(26,39,-5,6,20)
 advance(1)
 assert(level(33,20)<20,'Isolated pit must start dry')
 excavate(14,25,-2,1,28)
 m.waterWork()
 const start=caveBudget(),full=level()
 assert(start.source>0&&start.pit===0,'Pit must start empty when the outlet opens')
 advance(10)
 const early=caveBudget(),first=level(33,20)
 assert(early.pit>0&&first>20,'Water must reach the middle of the pit')
 checkPitSurface(first)
 checkWaterfall(35,.5)
 checkWaterfall(33,1.5)
 // Look straight at the falling water from inside the pit. The donor
 // above the ledge is completely out of the camera's field of view.
 checkWaterfall(28,.5,22)
 advance(25)
 const late=caveBudget(),last=level(33,20)
 assert(last>first+.5&&late.pit>early.pit+100,'Pit must keep filling from 10 to 35 seconds')
 checkPitSurface(last)
 checkWaterfall(35,.5)
 assert(level()<full-.1&&late.source<early.source&&early.source<start.source,'Lake must feed the pit')
 // The spring supplies a small additional volume. An unlimited lake would
 // produce most of the downstream water without debiting the source.
 assert(late.total>start.total&&late.total-start.total<10,'Unexpected spring replenishment')
 console.log('Cave pit at 10 and 35 s',early.pit,'→',late.pit,'m³, net spring inflow',late.total-start.total,'m³')
}

staticLake()
riverTrench()
riverDam()
springLake()

// View the same excavated shoreline as the God-mode test at ground scale.
// Render before, during and after the change so stale terrain caches fail.
reset()
// The high byte on distant terrain vertices encodes the opacity of
// the survey overlay (240..255). Keep the natural channel readable,
// then let the live surface cover it as the excavation fills.
function channelOpacity(height){
 const {start,data,rgba}=waterPass(-244160,346496,89+height)
 let sum=0,count=0,open=0
 for(let i=0;i<start;i+=4){
  if(Math.abs(data[i])>180||Math.abs(data[i+1])>180)continue
  const a=rgba[i+3]>>>24
  // 209 to 239 mean the same as 255, with the slope of the land.
  if(a>208){sum+=a<240?15:a-240;count++}
  // Codes 2 to 60 are open water, and nothing of the survey is painted there.
  else if(a>1&&a<61)open++
 }
 assert(count+open>100)
 return count?sum/(15*count):null // all of it open water
}
const heights=[1100,2600,4800]
for(const h of heights)assert((channelOpacity(h)??1)>.99,'Natural river at '+h)
// Align the probe to a shared vertex on the 1 m and 2 m water grids.
const bank=[-237824,357624]
checkSurface(...bank,m.terrainLevel(...bank)+22,false)
assert(m.edit(-239700,355000,12000,44))
assert.equal(m.waterDepth(...bank),0)
checkSurface(...bank,m.terrainLevel(...bank)+22,false)
advance(32)
assert(m.waterDepth(...bank)>100)
checkSurface(...bank,m.terrainLevel(...bank)+22,true)
for(const h of heights)assert((channelOpacity(h)??0)<.01,'Submerged channel at '+h)
console.log('Regional impact has water geometry on the previously dry bank')

// A moving front must occupy the same far cut in the fine wave mesh and
// the regional solver. Vary the camera and time step on identical edits.
function throughCuts(views){
 reset()
 const x=-239700,y=355000,end=x+23000
 for(const d of [0,12500,17700,23000])assert(m.edit(x+d,y,d?5000:12000,44))
 const series=[]
 for(let i=0;i<25;i++){
  if(views)m.riverView(end,y,[2100,24600,96000][i%3])
  const steps=views?60:4
  for(let t=0;t<steps;t++)m.flowStep(1/steps)
  series.push([m.waterDepth(x,y),m.waterDepth(end,y)])
  if(views&&[1,4,14,24].includes(i))checkSurface(end,y,m.terrainLevel(end,y)+22,i>1)
 }
 assert(series[1][0]>0&&series[1][1]===0)
 assert(series[4][1]>0&&series[4][1]<series[14][1])
 assert(series[14][1]<series[24][1]&&!m.waterWork())
 return series
}
const untouched=throughCuts(false),zooming=throughCuts(true)
zooming.forEach((row,t)=>row.forEach((v,k)=>near(v,untouched[t][k],.05,'Zoom and time step at '+(t+1)+' s')))
console.log('River breach, brush-first and receiver-first, frame cadence and close water geometry passed')

// The receiving valley has no supply of its own. A smaller strike opens
// a passage to it. The closed end needs kilometres of real water depth,
// not just a shallow sheet drawn over its floor.
reset()
const inlet=-239700,receiver=-160766,north=355000,farNorth=383730
assert(m.edit(receiver,farNorth,75000,44))
const pit=m.terrainLevel(receiver,farNorth)
assert(pit<-2900&&m.waterDepth(receiver,farNorth)===0&&!m.waterWork())
assert(m.edit(inlet,north,12000,44))
assert(m.waterWork())
advance(25)
const rising=m.waterDepth(receiver,farNorth)
assert(rising>1&&rising<89-pit)
advance(35)
near(m.waterDepth(receiver,farNorth),89-pit,.1,'mixed scale storage')
near(m.terrainLevel(receiver,farNorth),89,.1,'closed end')
assert(!m.waterWork()&&!m.flowTiles())
checkSurface(receiver,farNorth,111,true)
for(const [x,y,r,stage,points] of [
 [inlet,north,12000,89,[[-230220,350080]]],
 [inlet,north,75000,89,[[inlet,north],[-228450,284500]]],
 [-515000,0,165000,0,[[-374750,47850]]],
 [-300000,0,1500000,0,[[510000,-1035000],[-90000,1320000]]]
]){
 reset()
 assert(m.edit(x,y,r,44))
 advance(30)
 for(const [a,b] of points){
  assert(m.waterDepth(a,b)>1,'interior gap at '+[a,b])
  near(m.terrainLevel(a,b),stage,.01,'subcell waterline')
  assert.equal(m.mapRegional(a,b)>>>0,0xff966a24)
 }
 assert(!m.waterWork()&&!m.flowTiles())
}
console.log('Mixed-scale valley storage, underwater bank gaps and continental ocean fill passed')

// Great Salt Lake, near the 41.341 N, 112.396 W recording. The old
// channel is 92 m up and across from the map cursor. Waking a single
// detail tile there used to replace the surge with a 3.5 km column.
function craterDetail(){
 const cx=-60384,cy=893006,x=cx+92,y=cy+92
 const hit=[cx,cy,25000,44],fill=[x,y,0,22]
 const level=()=>m.terrainLevel(x,y),depth=()=>m.waterDepth(x,y)
 function zoom(){
  const z=level(),d=depth(),cfg=new Float32Array(m.memory.buffer,m.config(),256)
  for(const h of [740,4850,20,740]){
   m.riverView(x,y,Math.max(2100,h*6))
   cfg.set([x,y,h,1,0,-1,1.23,1,0,0,0,1,0,0,0,-1,0])
   cfg[20]=cfg[128]=cfg[131]=1;cfg[21]=z
   const n=m.prepareFrame(880,512,2,0)
   const end=h===20?m.visualPass(9):n
   const data=new Float32Array(m.memory.buffer,m.geometry(),end*4)
   let samples=0,peak=-Infinity
   for(let i=h===20?n*4:0;i<data.length;i+=4){
    if(Math.abs(data[i])>24||Math.abs(data[i+1])>24)continue
    peak=Math.max(peak,h-data[i+2]);samples++
   }
   assert(samples>12&&peak<6&&peak>-.5,'Local water and terrain peak at '+h+' m was '+peak)
   near(level(),z,.001,'Zoom changed surface')
   near(depth(),d,.001,'Zoom changed depth')
  }
  assert.equal(m.mapRegional(x,y)>>>0,0xff966a24)
 }
 reset()
 assert(m.edit(...hit))
 advance(1)
 const sheet=level(),initial=depth(),east=m.flowEast(x,y),north=m.flowNorth(x,y)
 assert(Math.hypot(east,north)>1,'Moving front reaches the target')
 assert(sheet< -3200&&initial>4.8&&initial<6&&!m.flowTiles())
 for(let i=1;i<=4;i++){
  assert(m.edit(...fill))
  near(level(),sheet,.01,'No upward impulse from a submerged fill')
  near(depth(),initial-1.2*i,.01,'Soil displaces water')
  if(i===1){
   near(m.flowEast(x,y),east,.01,'Current crosses submerged fill')
   near(m.flowNorth(x,y),north,.01,'Current crosses submerged fill')
   zoom()
  }
 }
 assert(m.edit(...fill))
 assert.equal(depth(),0,'A mound above the sheet must be dry')
 assert(m.waterDepth(x+12,y)>0&&m.waterDepth(x-12,y)>0)
 advance(1.5)
 const rising=depth()
 assert(rising>500&&rising<3000,'Flood overtops mound')
 near(level(),m.terrainLevel(x+16,y),.01,'Common pool across detail boundary')
 zoom()
 const state=Array.from({length:8},(_,k)=>{
  const n=m.saveWater(k)
  return new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice()
 })
 m.liveFlow(0);m.clearFlood();m.resetWorld()
 assert(m.edit(...hit))
 for(let i=0;i<5;i++)assert(m.edit(...fill))
 m.liveFlow(1)
 for(const [k,bytes] of state.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),bytes.length).set(bytes)
  assert(m.loadWater(k,bytes.length/32))
 }
 assert(m.loadWater(8,0))
 near(depth(),rising,.02,'Partial pool restored over fill')
 advance(15)
 const stage=level()
 near(stage,213.9375,.1,'Settled lake datum')
 near(depth(),stage-sheet+initial-6,.02,'Full stored column above added soil')
 assert(m.waterDepth(cx,cy)>3400&&!m.waterWork()&&m.flowTiles()<64)
 assert(m.edit(x,y,0,25))
 near(level(),stage,.01,'Dig into flooded bed')
 near(depth(),stage-sheet+initial-4.8,.02,'Displaced volume after digging')
 zoom()
 // A kilometre-scale brush raises many columns at once. Its top can
 // emerge above the sheet, but must never lift the water along with it.
 for(const r of [16,4000]){
  reset();assert(m.edit(...hit));advance(1)
  assert(m.edit(x,y,r,45))
  near(depth(),Math.max(0,initial-r*.14),.025,'Bulk soil displacement')
  if(r===16)near(level(),sheet,.02,'Submerged regional fill')
  advance(15)
  near(level(),stage,.1,'Bulk mound eventually overtopped')
  near(depth(),stage-sheet+initial-r*.14,.1,'Water stored over regional mound')
  assert(!m.waterWork()&&!m.flowTiles())
 }
 // Reverse edit order. An ocean-connected cut also has to lower the
 // source on already active local tiles. A submerged voxel takes space.
 reset()
 assert(m.edit(...fill));assert(m.waterDepth(x,y)>0)
 assert(m.edit(cx,cy,1500000,44))
 near(level(),0,.01,'Marine datum on existing tile')
 assert(m.edit(x+8,y,-3284,3))
 near(m.terrainLevel(x+8,y),0,.01,'Overtopped solid block')
 near(m.waterDepth(x+8,y),3283,.01,'Wet column starts at block top')
 assert(m.edit(x,y,0,25))
 near(level(),0,.01,'Marine datum after fresh dig')
 assert(depth()>3200)
 zoom()
 console.log('Great Salt Lake crater, soil and block displacement, zoom, resume and ocean connection passed')
}
craterDetail()

// Mead's east bank. The physical elevation, shoreline, water column
// and map must agree even inside the former 90–375 m transition.
reset()
{
 const view=new Float32Array(m.memory.buffer,m.config(),256)
 // Isolate the actual basin first. An optional tributary joins the
 // final transects when generated streams are enabled.
 m.worldStreams(0)
 for(const height of [3,170,600,2600,3]){
  view.set([-206300,319010,height,10,0,-1,1.235,1,0,0,0,1,0,0,0,-1,0])
  view[20]=view[128]=view[131]=1;view[21]=89
  m.render(320,200,0,0)
  for(let y=318850;y<=319490;y+=8){
   const x=y<=319170?-206267.9-(y-318850)*65/320:-206332.9-(y-319170)*110/320
   near(m.channelDistance(x,y),0,.05,'linear lake bank at '+y)
   near(m.terrainLevel(x+12,y),90.98,.06,'dry bank slope')
   assert(m.waterDepth(x-12,y)>0&&m.waterDepth(x+12,y)===0,'wet side at '+y)
  }
 }
 let last
 for(let y=318850;y<=319490;y+=16){
  let x=-206800
  for(;x< -205900;x+=4){
   const pixel=m.studioPixel(x,y)>>>0
   if(((pixel>>>16)&255)<=(pixel&255)+47)break
  }
  assert(x> -206800&&x< -205900,'Missing lake edge at '+y)
  if(last!==undefined)assert(x<=last&&last-x<=12,'Scalloped bank at '+y+' from '+last+' to '+x)
  last=x
 }
 assert(last< -206430,'Bank lost its slope')
 // Re-enable the running tributary. A monotonic edge here would erase
 // the mouth. Check that its pixels actually match the new wet column.
 assert.equal(m.waterDepth(-206406,319458),0)
 m.worldStreams(1)
 assert(m.waterDepth(-206406,319458)>0,'preserve tributary connection')
 for(let y=318850;y<=319490;y+=16)for(let x=-206550;x< -206200;x+=4){
  const edge=m.channelDistance(x,y)
  if(Math.abs(edge)<2)continue
  const pixel=m.studioPixel(x,y)>>>0
  assert.equal(((pixel>>>16)&255)>(pixel&255)+47,edge<0,'tributary map at '+[x,y])
 }
 assert(m.waterDepth(-206300,318850)>2)
 assert.equal(m.waterDepth(-206300,319026),0)
 assert(m.channelDistance(-206300,319026)>0)
 console.log('Lake Mead • 405 physical bank samples, tributary connection and 41 map transects')
}

// Lake Victoria, 0.215 S 32.334 E. Read the rendered image itself. A
// vegetation test against the physical mask alone misses this regression.
reset()
{
 const view=new Float32Array(m.memory.buffer,m.config(),256)
 const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),480*300)
 const before=m.worldRevision()
 for(const [h,left,top] of [[1000,326,180],[1750,289,167],[2700,289,162],[400,455,225],[1000,326,180]]){
  view.set([13388924,-3727810,h,10,0,-1,1.235,1,0,0,0,1,0,0,0,-1,0])
  view[20]=view[128]=view[131]=1
  view[21]=187.25
  view.set([1,.46,-.62,.64,1,.45,.46,-.62,.64],170)
  m.render(480,300,0,0)
  for(let j=top;j<top+33;j++)for(let i=left;i<Math.min(480,left+65);i++){
   const v=pixels[j*480+i],r=v&255,g=v>>8&255,b=v>>16&255
   assert(b>g&&b>r+50,'Vegetation or exposed ground in open water at '+[h,i,j])
  }
  const centre=pixels[150*480+240]
  assert((centre>>8&255)>(centre>>16&255),'Island disappeared at '+h)
 }
 assert.equal(m.worldRevision(),before)
 console.log('Lake Victoria • open water and land through both directions of map zoom')
}
