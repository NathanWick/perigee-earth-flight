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
