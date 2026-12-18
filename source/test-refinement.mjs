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
const stops=Function('return '+read("public/chart.js","utf8").match(/const stops=(.*)/)[1])()
// Evaluate the actual frame scheduler and GPU source pages against the
// same collision surface. No altitude-dependent reference terrain.
const params=new Float32Array(m.memory.buffer,m.config(),256)
const src=['physics','universe','alpine'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {alpine,R,HOME_LON,HOME_LAT}=Function('wasm','values',
 src.replace('let m,config,nHull','let m=wasm,config=values,nHull')+
 ';return {alpine,R,HOME_LON,HOME_LAT}')(m,params)
const raw=new Float32Array(m.memory.buffer,m.reliefData(),2048**2)
let levels=0
await alpine.reliefPyramid((l,size,data)=>{
 levels++
 const mean=i=>(data[i]*256+data[i+1])/32-256
 for(let j=0;j<size;j+=23)for(let i=0;i<size;i+=17){
  const k=(i+j*size)*4
  assert(mean(k)>=data[k+2]*5-256-.2&&mean(k)<=data[k+3]*5-256+.2)
  if(l===0||size===1){
   let total=0,n=2048/size
   for(let y=j*n;y<(j+1)*n;y++)for(let x=i*n;x<(i+1)*n;x++){
    const z=raw[x+2048*y]
    total+=z;assert(z>=data[k+2]*5-256&&z<=data[k+3]*5-256)
   }
   assert(Math.abs(mean(k)-total/(n*n))<.17)
  }
 }
},()=>{})
assert.equal(levels,10)
const pose=(x,y,h)=>({body:0,walk:false,lon:HOME_LON+x/(R*Math.cos(HOME_LAT)),lat:HOME_LAT+y/R,h})
const settle=(p,n=70)=>{let t;for(let i=0;i<n;i++)t=alpine.survey(p);return t}
const tiles=t=>[t,...t.children]
const meters=(t,i,j)=>t.data[i+128*j]*.125-2048
let checked=0,matched=0,peak=0
for(const name of ['Salt River','South Mountain','Gila overlook','Ridge bend','Lake Mead','Gilbert']){
 const [,x,y]=stops.find(stop=>stop[0]===name)
 const p=pose(x,y,1900)
 const sets=tiles(settle(p))
 assert.deepEqual(sets.map(t=>t.step),[128,32,8])
 for(const t of sets){
  assert.equal(t.weight,1)
  const cx=Math.round(x-t.dx),cy=Math.round(y-t.dy)
  for(let j=0;j<128;j+=5)for(let i=0;i<128;i+=5){
   const z=meters(t,i,j),X=cx+(i-64)*t.step,Y=cy+(j-64)*t.step
   const e=Math.abs(z-m.terrainLevel(X,Y))
   peak=Math.max(peak,e);checked++
   assert(e<=.063,name+' '+e+' '+X+' '+Y)
   if(t===sets[0])continue
   const next=sets[t===sets[1]?0:1]
   const u=(X-Math.round(x-next.dx))/next.step+64,v=(Y-Math.round(y-next.dy))/next.step+64
   if(Number.isInteger(u)&&Number.isInteger(v)){
    assert.equal(z,meters(next,u,v));matched++
   }
  }
 }
}
console.log({levels,checked,matched,peak})
const old=settle(pose(0,0,1900))
assert(m.edit(128,128,0,20))
assert.equal(alpine.survey(pose(0,0,1900)),null)
const fresh=settle(pose(0,0,1900))
for(const t of tiles(fresh)){
 const i=64+128/t.step
 assert(Math.abs(meters(t,i,i)-m.terrainLevel(128,128))<=.063)
 assert.notEqual(meters(t,i,i),meters(tiles(old).find(a=>a.step===t.step),i,i))
}
// Fly an oblique pass in each direction. At every activation there must
// already be a complete page. Check that frame history cannot move detail.
const [,X,Y]=stops.find(stop=>stop[0]==='Ridge bend')
const a=new Map()
let transitions=0
for(const sign of [-1,1]){
 let prev=[0,0,0],prevIDs=[0,0,0]
 const view=h=>pose(X+.23*(h-1500),Y-.18*(h-1500),h)
 settle(view(sign===1?600:24500))
 for(let h=sign===1?600:24500;h>=600&&h<=24500;h+=sign*50){
  const p=view(h),t=alpine.survey(p)
  const all=t?tiles(t):[]
  for(let j=0;j<3;j++){
   const q=all[j],w=q?.weight||0
   if(h<[16800,11500,5800][j]-100)assert(q)
   if(h>1350&&h<24400)assert(Math.abs(w-prev[j])<.03,'weight change '+h+' '+w+' '+prev[j])
   prev[j]=w
   if(q&&q.id!==prevIDs[j]){transitions++;prevIDs[j]=q.id}
   if(!q||w<.001)continue
   const i=Math.round(q.dx/q.step)+64,k=Math.round(q.dy/q.step)+64
   const key=h+':'+j
   if(sign===-1)a.set(key,[meters(q,i,k),w])
   else assert.deepEqual([meters(q,i,k),w],a.get(key))
  }
 }
}
console.log('Bidirectional page matches',a.size,'page changes',transitions)
// The exact same world point should survive ring retirement even on a slope.
function surface(h){
 params.set([419.4,1592.2,h,3,0,-1,1.235,1,0,0,0,1,0,0,0,-1,0,0,0,0])
 m.render(640,400,1,0)
 const out=[]
 for(let i=-25;i<=25;i++)for(let j=-25;j<=25;j++)
  out.push(m.drawHeight(419.4+i*.49*h/170,1592.2+j*.49*h/170))
 return out
}
for(let h=170;h<=2720;h*=2){
 const prev=surface(h-.001),next=surface(h)
 const delta=Math.max(...next.map((z,i)=>Math.abs(z-prev[i])))
 assert(delta<.01,'ring pop '+h+' '+delta)
 console.log('Ring',h,'max delta',delta.toFixed(5))
}
