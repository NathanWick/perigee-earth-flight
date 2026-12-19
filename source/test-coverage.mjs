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
// Use the same presets, metre chart and actual approach textures as Studio.
const sc=Math.PI*6371000/180
const data=execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/ground-cover.webp").convert("RGBA").tobytes())'],{maxBuffer:14e6})
assert.equal(data.length,2048*1536*4)
for(const [lat,lon,kind] of [[36.1371,-102.3404,'tan'],[23.4,12.6,'tan'],[-3.3,-62.5,'green'],[74,-43,'white']]){
 const i=4*(Math.floor((lon+180)*2048/360)+2048*Math.floor((90-lat)*1536/180))
 const [r,g,b,a]=data.slice(i,i+4)
 assert(a>170)
 if(kind==='white')assert(Math.min(r,g,b)>200)
 if(kind==='green')assert(g>r+15&&g>b+5)
 if(kind==='tan')assert(r>g+15&&g>b+15)
 console.log(lat,lon,kind,r,g,b)
}
const src=['physics','universe','alpine'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const alpine=Function('wasm',src.replace('let m,config,nHull','let m=wasm,config,nHull')+';return alpine')(m)
const layers=[]
await alpine.reliefPyramid((level,w,height,materials)=>layers.push({w,height,materials}),async()=>{})
assert.equal(layers.length,10)
const X=(111.7462-96.41830)*sc*Math.cos(33.31*Math.PI/180),Y=(34.93717-33.31)*sc
// Compare a single ridge against its foothills, with the ground pixel
// footprint of the two oblique Studio viewpoints, then up through orbit.
function field(x,y,k){
 const {w,materials}=layers[k],step=8192/w
 const px=(x+2)/step-.5,py=(y+2)/step-.5,i=Math.floor(px),j=Math.floor(py)
 let result=0
 for(let v=0;v<=1;v++)for(let u=0;u<=1;u++){
  const s=materials[4*(((j+v)&(w-1))*w+((i+u)&(w-1)))]
  result+=s*(1-Math.abs(px-i-u))*(1-Math.abs(py-j-v))
 }
 return result/255
}
function exposed(x,y,pixel){
 const lod=Math.min(9,Math.log2(Math.max(1,pixel/16))),k=Math.floor(lod)
 return field(x,y,k)*(1+k-lod)+field(x,y,Math.min(9,k+1))*(lod-k)
}
const angle=48*Math.PI/180
for(const [lat,lon,h] of [[34.93717,-96.41830,1120],[34.92893,-96.41805,3170]]){
 const p={lat:lat*Math.PI/180,lon:lon*Math.PI/180,h,body:0,walk:false}
 const [x,y]=alpine.local(p)
 const range=Y+1300-y,up=h+m.terrainLevel(x,y)-m.terrainLevel(X,Y+1300)
 const depth=range*Math.cos(angle)+up*Math.sin(angle)
 const pixel=depth*1.17/800*depth/up
 assert(Math.abs((range*Math.sin(angle)-up*Math.cos(angle))/depth)<.585)
 assert(exposed(X,Y+1300,pixel)>.96&&exposed(X,Y,pixel)<.08)
 let patch
 for(let i=0;i<80;i++)patch=alpine.survey(p)
 assert(patch&&alpine.surveyReady(p))
 console.log('Camera',lat,lon,h,'ridge range',Math.round(range),'m, footprint',pixel.toFixed(2))
}
const radii=[2,6,12,22,45,100,225,420,900,1300,2000,4400,8192]
const sample=q=>[exposed(X,Y+1300,q),exposed(X,Y,q)]
const scan=radii.map(sample)
console.log('Ridge/foot exposure',scan.map(([a,b])=>[Math.round(a*100),Math.round(b*100)]))
assert.deepEqual(scan,radii.slice().reverse().map(sample).reverse())
assert(scan.slice(0,9).every(([peak,foot])=>peak-foot>.22))
assert(Math.abs(scan.at(-1)[0]-scan.at(-1)[1])<.001)
