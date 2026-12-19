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
// The channel position stays fixed while its width and its dry shoulders change.
function profile(){
 const p=[]
 for(let x=-259000;x<-256980;x+=3)p.push([m.terrainLevel(x,36700),m.waterDepth(x,36700)])
 return p
}
const count=p=>p.filter(v=>v[1]>.01).length
const start=profile(),version=m.worldRevision()
m.tuneEarth(0,.65,0,0)
const wide=profile()
m.tuneEarth(0,-.55,0,0)
const narrow=profile()
m.tuneEarth(0,0,0,-.5)
const steep=profile()
m.tuneEarth(.50,0,1800,0)
const tall=profile()
m.tuneEarth(0,0,0,0)
assert.equal(m.worldRevision(),version+5)
assert(count(narrow)<count(start)&&count(start)<count(wide))
assert.notDeepEqual(steep,start)
assert.notDeepEqual(tall,start)
assert.deepEqual(profile(),start)
console.log('Colorado wet samples',...[narrow,start,wide].map(count),'full profile restored')
