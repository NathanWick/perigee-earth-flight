import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {execFileSync} from 'node:child_process'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.env.WASM||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage();m.seedPark?.()
if(m.gaitEnable){
 const b=read('public/deer-walk.f32');new Uint8Array(m.memory.buffer,m.gaitPtr(),b.length).set(b);assert(m.gaitEnable(1))
}
const c=new Float32Array(m.memory.buffer,m.config(),256)
const data=new Map(),el={}
const $=id=>el[id]??={children:[],append(e){this.children.push(e)},replaceChildren(...e){this.children=e},setAttribute(){},style:{setProperty(){}},classList:{toggle(){}}}
const doc={createElement:()=>({...$('stub')}),body:$('body')}
const code=['physics','universe','alpine','wild','reserves','lives','weighing','natures','decide','kinds','things','urges','herd','wayfinder','sanctuary','aiming','companions'].map(name=>read('public/'+name+'.js','utf8')).join('\n').replace('let m,config,nHull','let m=wasm,config=values,nHull')
const run=()=>Function('wasm','values','$','document','window','localStorage',`
 let handlers={},keys={KeyL:true},panel='',s,canvas={getBoundingClientRect:()=>({left:0,top:0,width:900,height:600})}
 function notify(){}
 function openPanel(p){panel=p;if(p)companions.menu()}
 function lineElement(){return {...$('stub')}}
 `+code+`
 s=home();companions.attach(wasm)
 return {park,herd,companions,local:alpine.local,fly,view,reservePoint,get q(){return s},set q(p){s=p}} `)(m,c,$,doc,{addEventListener(){}},{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)})
let game=run()
// Run from repo root. All data here are disposable in-memory fixtures.
import {performance as perf} from 'node:perf_hooks'
import {execFileSync as exec} from 'node:child_process'
const coast=exec('python3',['-c',`from PIL import Image
import sys
for n in ['earth-land','basin-land']:sys.stdout.buffer.write(Image.open('public/'+n+'.png').convert('RGB').getchannel('R').tobytes())`],{maxBuffer:5e6})
new Uint8Array(m.memory.buffer,m.coast(),coast.length).set(coast);m.enableCoast()
const hull=read('public/hull.bin');new Uint8Array(m.memory.buffer,m.hull(),hull.length).set(hull)
const fixture=[0,1,3,5,7].map((t,i)=>[12123+i*42371,t,[1,1.16,.75,1.25,1.5][i],'Test'+i,i])
data.set('perigee.bonds.v1',JSON.stringify({pets:fixture,eggs:[5]}))
game=run()
const pct=(a,f)=>a.slice().sort((a,b)=>a-b)[Math.floor(f*a.length)]
const mean=a=>a.reduce((a,b)=>a+b,0)/a.length
const round=n=>+n.toFixed(2)
const motion=process.argv[2]==='motion'
const ground=process.argv[2]==='ground'
const path=ground&&process.env.SOFTWARE?0:ground&&m.batches?2:1
const ranges=path===2?new Int32Array(m.memory.buffer,m.batches(),12):null
const scene=(i,mode,n,frames=60)=>{
 let last=new Map(),total=0,maxStep=0,largestTurn=0,spikes=0
 const seen=new Set()
 game.q=game.reservePoint(i);game.herd.set(n,-1)
 if(process.env.ZOO&&i===0){
  const [x,y]=game.park.center(3)
  game.q.lat+=(y-6.45)/6371000
  game.q.lon+=x/6371000/Math.cos(game.q.lat)
  game.q.feet=15;game.q.tilt=.17
 }
 const q=game.q,ms=[],cpu=[],herd=[],tris=[],upload=[],terrain=[]
 c[134]=i?3:1;c[132]=+!i;c[144]=Number(process.env.QUALITY||0);c[145]=Number(process.env.TEST||0)
 for(let j=-12;j<frames;j++){
  const t=perf.now(),before=process.cpuUsage()
  q.time=42+(j+12)/60
  if(mode==='run'){q.lat+=.0875/6371000;q.yaw+=.012;q.north=q.v=5.25}
  if(mode==='turn'){q.yaw+=.03}
  if(mode==='sprint'){q.lat+=9/6371000;q.north=q.v=540}
  if(mode==='walk'){q.lat+=.045/6371000;q.yaw+=.004;q.north=q.v=2.7}
  const p=game.view(q),[x,y]=game.local(q),[a,b]=game.local(q.ship)
  c.set([x,y,p.h,p.time,i?.92:0,i?.8:0,p.fov,...p.basis.flat(),1,a-x,b-y,q.ship.yaw])
  c[20]=c[128]=1;c[21]=m.elevation(x,y)
  const h=perf.now();game.companions.prepare(p,c,[]);const u=perf.now()
  if(ground){c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170);c[129]=q.v;c[248]=5}
  m.render(path?1280:Number(process.env.WIDTH||640),path?720:Number(process.env.HEIGHT||360),path,hull.length/16)
  let byteCount=(m.triangles()*3-(m.reused?.()||0))*16
  if(ranges){
   byteCount=(m.triangles()*3-m.stillEnd())*16
   for(let i=0;i<12;i+=2){
    if(ranges[i]>=0&&ranges[i+1])byteCount+=m.weld(ranges[i],ranges[i+1],0)*16+ranges[i+1]*4
   }
  }
  const end=perf.now(),diff=process.cpuUsage(before)
  if(motion){
   const current=new Map(),buffer=m.itemBuffer()
   for(let k=0;k<m.itemCount();k++){
    const ptr=buffer+k*32,[id,type]=new Uint32Array(m.memory.buffer,ptr,2)
    if(type>9&&(type<13||type>16))continue // woodland and savanna land animals
    const [u,v,,a]=new Float32Array(m.memory.buffer,ptr+8,4)
    current.set(id,[u,v,a])
    if(j<0||!last.has(id))continue
    const [x0,y0,b]=last.get(id),step=Math.hypot(u-x0,v-y0)
    assert(Number.isFinite(step+a));total++;seen.add(id)
    if(step>.25)spikes++
    maxStep=Math.max(maxStep,step)
    largestTurn=Math.max(largestTurn,Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))))
   }
   last=current
  }
  if(j>=0){ms.push(end-t);cpu.push((diff.user+diff.system)/1000);herd.push(u-h);tris.push(m.triangles());terrain.push(ranges?(ranges[2]<0?0:ranges[3]/3):(m.last()-m.first())/3);upload.push(byteCount)}
 }
 if(motion){
  console.log({animals:seen.size,total,spikes,maxStep,largestTurn})
  if(process.argv.includes('--verify'))assert(total>100&&spikes===0)
 }
 console.log(JSON.stringify({i,mode,n,median:round(pct(ms,.5)),p95:round(pct(ms,.95)),cpu:round(mean(cpu)),herdJS:round(mean(herd)),generatedTris:path?Math.round(mean(tris)):undefined,terrain:path?Math.round(mean(terrain)):undefined,meshMB:path?round(mean(upload)/1e6):undefined,wasmMB:round(m.memory.buffer.byteLength/1e6),heapMB:round(process.memoryUsage().heapUsed/1e6)}))
}
if(ground){
 for(const [i,mode,n] of [[0,'idle',0],[0,'walk',0],[0,'run',0],[3,'run',0],[0,'turn',0],[0,'sprint',0],[0,'walk',300],[3,'walk',500]]){
  if(!path&&(n||!['walk','run'].includes(mode)))continue
  scene(i,mode,n,Number(process.env.N)||180)
 }
}else if(process.argv[2]==='recall'){
 game.q=game.reservePoint(3);game.herd.set(500,-1)
 const q=game.q,ms=[],tris=[],near=[],groups=[]
 const [x,y]=game.local(q)
 c[20]=c[128]=1;c[21]=m.elevation(x,y)
 for(let j=-15;j<210;j++){
  q.time=30+j/30
  const p=game.view(q)
  c.set([x,y,p.h,q.time,.18,.12,p.fov,...p.basis.flat(),0])
  if(j===0)game.companions.call()
  const start=performance.now()
  game.companions.prepare(p,c,[])
  m.render(1280,720,1,hull.length/16)
  const elapsed=performance.now()-start
  if(j<0)continue
  const radii=game.herd.packet().slice(1).map(v=>Math.hypot((v&2047)-1024,((v>>>11)&2047)-1024)/16)
  near.push(radii.filter(d=>d<5).length)
  if(j>=140)groups.push(pct(radii,.1))
  ms.push(elapsed);tris.push(m.triangles())
 }
 console.log('Whistle, 500 followers in Sungrass Plains',JSON.stringify({
  median:round(pct(ms,.5)),p95:round(pct(ms,.95)),tris:Math.round(mean(tris)),
  maxWithinFive:Math.max(...near),settledP10Distance:round(mean(groups))
 }))
 if(process.argv.includes('--verify'))assert(Math.max(...near)<25&&mean(groups)>9)
}else if(motion){scene(0,'walk',300,300);scene(3,'walk',500,300)}else if(process.argv[2]==='pets'){
 game.q=game.reservePoint(0);game.herd.set(0,-1)
 let min=1e9,elk=1e9,pair=1e9,overlap=0
 for(let j=0;j<840;j++){
  const q=game.q
  q.time+=1/60;q.yaw+=j>120?.024:0
  q.v=j<480?5.2:0;q.east=-Math.sin(q.yaw)*q.v;q.north=-Math.cos(q.yaw)*q.v
  // Deliberately walk into the elk at the end, irrespective of its idle
  // destination. Do not depend on accidentally crossing it on the circle.
  if(j>=720){
   const [x,y]=game.local(q),[,,,,,u,v]=game.companions.packet()[1]
   const scale=Math.min(60,5.2/Math.max(.001,Math.hypot(u-x,v-y)))
   q.east=(u-x)*scale;q.north=(v-y)*scale;q.v=Math.hypot(q.east,q.north)
  }
  q.lat+=q.north/60/6371000;q.lon+=q.east/60/6371000/Math.cos(q.lat)
  const p=game.view(q),[x,y]=game.local(p)
  c[21]=m.elevation(x,y)
  game.companions.prepare(p,c,[])
  const pets=game.companions.packet();assert.deepEqual(pets.map(p=>p.slice(0,5)),fixture)
  for(let i=0;i<pets.length;i++){
   let [,,,,,u,w]=pets[i],d=Math.hypot(x-u,y-w)
   min=Math.min(min,d);if(i===1)elk=Math.min(elk,d)
   for(const a of pets.slice(0,i)){let g=Math.hypot(a[5]-u,a[6]-w);pair=Math.min(pair,g);if(g<1.2)overlap++}
  }
 }
 console.log({min,elk,pair,overlap})
 if(process.argv.includes('--verify'))assert(min<.25&&elk<.25&&pair>1.19&&overlap===0)
}else{
 scene(0,'idle',300);scene(3,'idle',500);scene(0,'walk',300);scene(3,'walk',500);scene(3,'walk',0)
}
