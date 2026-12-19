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
tick(120);const later=report()
tick(137);const end=report()
console.log('reference',mid,later,end,m.waterTravel())
assert(end[2]>0&&later[2]===0&&later[1]>0)
restore(snap)
const check=a=>{let b=report();console.log('resumed',b);a.forEach((v,i)=>assert(Math.abs(v-b[i])<.01,[a,b]))}
check(mid);tick(120);check(later);tick(137);check(end)
tick(200)
console.log('rest',report(),m.riverRoutes())
assert.equal(m.waterWork(),0)
assert.equal(m.saveWater(0),0)
edits=[];start()
const X=-131072,Y=157
for(let i=37;i>=19;i-=2)edit(X+i,Y+1,3200,34)
tick(.5)
const lake=i=>m.caveWater(X+i+.5,Y+.5,32)
assert(lake(20)>32&&lake(36)<0)
const waves=save()
tick(10)
const final=lake(36)
restore(waves)
assert(lake(20)>32&&lake(36)<0)
tick(10);assert.equal(lake(36),final);assert.equal(m.waterWork(),0)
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
