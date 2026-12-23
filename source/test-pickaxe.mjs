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

// A pickaxe keeps working down bare rock. Soil still covers rock under grass.
// Pick every site first, because one edit refines the slopes around it.
{
 const minable=id=>id>=1&&id<=4,rock=[],grass=[],at=(x,y)=>m.surfaceMaterial(x,y,m.elevation(x,y))
 for(let r=60;r<9000&&Math.min(rock.length,grass.length)<20;r+=47)for(let a=0;a<6.28;a+=.37){
  const x=Math.round(r*Math.cos(a)),y=Math.round(r*Math.sin(a))
  if(m.waterDepth(x,y)>0||m.modified(x,y)||m.rockCover(x,y)<=0)continue
  const id=at(x,y),list=minable(id)?rock:id===5?grass:null
  if(list?.length<20)list.push([x,y])
 }
 assert.equal(rock.length,20);assert.equal(grass.length,20)
 for(const [x,y] of rock)for(let hit=1;hit<=4;hit++){
  assert(m.edit(x,y,-50,32))
  assert(minable(at(x,y)),`Bare rock at ${x},${y} became ${at(x,y)} after ${hit} hits`)
 }
 const soil=grass.filter(([x,y])=>m.edit(x,y,-50,32)&&at(x,y)===6).length
 assert(soil>=19,`Only ${soil} of 20 grass digs exposed soil`)
}
console.log('Bare rock stays minable and grass still covers soil')
