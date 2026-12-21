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
const tick=t=>{for(let i=0;i<4*t;i++)m.flowStep(.25)}
let edits=[]
const edit=(...op)=>{assert(m.edit(...op));edits.push(op)}
const save=()=>Array.from({length:8},(_,i)=>new Uint8Array(m.memory.buffer,m.waterPort(),m.saveWater(i)*32).slice())
function start(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.seedVillage()
 for(const op of edits)m.edit(...op)
 m.liveFlow(1)
}
function restore(copy){
 start()
 for(const [i,data] of copy.entries()){
  new Uint8Array(m.memory.buffer,m.waterPort(),data.length).set(data)
  assert(m.loadWater(i,data.length/32),i)
 }
 assert(m.loadWater(8,0))
}
start()
const dam=[-18037,13617],gila=[-52052,7957],delta=[-277089,-209046]
for(let u=-59;u<=64;u+=12)for(let k=0;k<4;k++)edit(dam[0],dam[1]+u,0,36)
assert(m.waterWork()&2)
tick(25)
const report=()=>[m.waterWork(),m.riverLoss(...gila),m.riverLoss(...delta),m.waterDepth(-18225,13688),m.waterDepth(-18037,13625)]
const snap=save(),mid=report()
// Sample inside each compact interruption, before the faster refill arrives.
tick(111.25);const later=report()
tick(131.5);const end=report()
console.log('reference',mid,later,end,m.waterTravel())
assert(end[2]>0&&later[2]===0&&later[1]>0)
restore(snap)
const check=a=>{let b=report();console.log('resumed',b);a.forEach((v,i)=>assert(Math.abs(v-b[i])<.01,[a,b]))}
check(mid);tick(111.25);check(later);tick(131.5);check(end)
tick(200)
console.log('rest',report(),m.riverRoutes())
assert.equal(m.waterWork(),0)
assert.equal(m.saveWater(0),0)
edits=[];start()
const X=-131072,Y=157
const natural=m.caveWater(X+.5,Y+.5,32)
assert.equal(new Float32Array(m.memory.buffer,m.lakeGauge(X,Y,34),2)[0],2)
for(let i=37;i>=19;i-=2)edit(X+i,Y+1,3200,34)
tick(.5)
const lake=i=>m.caveWater(X+i+.5,Y+.5,32)
assert(lake(20)>32&&lake(36)<0)
const waves=save()
const centre=lake(0),inventory=m.floodVolume()
tick(10)
const final=lake(36)
restore(waves)
assert(lake(20)>32&&lake(36)<0)
tick(10);assert.equal(lake(36),final)
// A flowing inlet supplies a limited amount. The pool drops even
// while feeding a single two-metre cut, then gradually recovers.
assert(final>32&&lake(0)<natural-.01)
tick(80)
const low=lake(0)
assert(low<natural-.02)
for(let i=0;i<1000&&m.waterWork();i++)tick(1)
assert(lake(0)>low+.01&&lake(0)<=natural)
assert.equal(m.waterWork(),0)
// A pre-v129 spring cell could store water partly in the fixed head.
// Re-encode one wet metre in the older form and load it twice. The
// visible surface and stored volume must both survive the transition.
const rows=waves[5],addresses=new Int32Array(rows.buffer),floats=new Float32Array(rows.buffer)
const cell=addresses.findIndex((v,i)=>i%8===0&&v===X&&addresses[i+1]===Y)
assert(cell>=0&&floats[cell+5]>1)
floats[cell+3]+=1
floats[cell+5]-=1
restore(waves)
assert(Math.abs(lake(0)-centre)<.0001&&Math.abs(m.floodVolume()-inventory)<.001)
restore(save())
assert(Math.abs(lake(0)-centre)<.0001&&Math.abs(m.floodVolume()-inventory)<.001)
console.log('Legacy spring head converted to stored water exactly once')
edits=[];start()
assert(m.pourBelow(X+27,Y,35,120))
assert(m.pourWater(36,138,120));tick(.5)
const both=save(),volume=m.floodVolume()
tick(5)
const after=m.floodVolume()+m.floodOut()
restore(both)
assert(Math.abs(m.floodVolume()-volume)<.001)
tick(5)
assert(Math.abs(m.floodVolume()+m.floodOut()-after)<.01)
console.log('River, delta, sleeping, cave and finite water checkpoints passed')

edits=[];start()
assert(m.spillTin(36,138))
assert(Math.abs(m.floodVolume()-.012)<1e-7)
assert(m.scoopTin(36,138))
assert(!m.scoopTin(36,138))
assert(m.spillTinBelow(X+27,Y,35))
assert(m.spillTin(36,138))
const tins=save()
restore(tins)
assert(Math.abs(m.floodVolume()-.024)<1e-6)
tick(4)
assert(Math.abs(m.floodVolume()+m.floodOut()-.024)<.0001)
console.log('Tin pickup, surface and cave pours saved without adding or losing water')

// Raise the natural floor of a flowing cave river. Survey each row rather
// than assuming a straight channel. The basement lake should remain wet.
edits=[];start()
const stream=new Map()
for(const y of [94,100,110,140]){
 const points=[]
 for(let x=X-42;x<X+29;x++){
  const h=m.caveWater(x+.5,y+.5,37)
  if(h>0&&m.footing(x+.5,y+.5,h)<h)points.push(x)
 }
 assert(points.length)
 stream.set(y,points[points.length>>1])
}
const line=y=>m.caveWater(stream.get(y)+.5,y+.5,37)
const base=line(100),above=line(94),below=line(110),basin=line(140)
for(let j=0;j<=8;j++)for(let x=stream.get(100)-8;x<=stream.get(100)+8;x+=2){
 const op=[x,100,Math.round((base-1+j*.5)*100),35]
 if(m.edit(...op))edits.push(op)
}
tick(4)
assert(line(94)>above+.35&&line(110)<0)
assert.equal(line(140),basin)
const wetSave=save(),stage=line(94)
tick(46)
assert.equal(m.waterWork(),0)
assert(Math.abs(line(110)-below)<.01)
restore(wetSave)
assert(Math.abs(line(94)-stage)<.02&&line(110)<0)
tick(44);assert(Math.abs(line(110)-below)<.01)
assert.equal(m.waterWork(),0)
for(let j=0;j<=8;j++)edit(stream.get(100),100,Math.round((base+2.6-j*.5)*100),33)
tick(30)
assert(Math.abs(line(94)-above)<.02&&Math.abs(line(110)-below)<.02)
assert.equal(m.waterWork(),0)
console.log('Natural cave bed, impoundment, drawdown, spill, reload and breach passed')

// Save while the first few metres have settled but the advancing edge
// and a nearby open ditch are still moving. Settled spans have no row
// in a water snapshot. Journal replay must put them back at full depth.
{
 const bank=-3600
 edits=[]
 start()
 for(let i=39;i>=25;i-=2)edit(bank+i,1,1550,34)
 tick(1)
 edit(bank+23,1,1550,34)
 edit(bank+21,1,1550,34)
 for(let i=16;i<=34;i+=3)for(let k=0;k<4;k++)edit(bank+i,82,0,25)
 for(let i=0;i<145;i++)m.flowStep(1/60)
 const profile=()=>Array.from({length:13},(_,i)=>m.caveWater(bank+26.5+i,.5,15.5))
 const levels=profile(),ditch=m.waterDepth(bank+26,82)
 assert(levels[0]>16.5&&levels[4]>15.5&&levels[12]<0&&ditch>0)
 assert.equal(m.waterWork()&5,5)
 const copy=save()
 tick(10)
 const end=profile()
 assert(end[12]>16.5)
 restore(copy)
 assert.deepEqual(profile(),levels)
 assert.equal(m.waterDepth(bank+26,82),ditch)
 tick(10)
 assert.deepEqual(profile(),end)
 assert.equal(m.waterWork(),0)
 console.log('Active surface and cave waves restored with the settled section behind the front')
}
