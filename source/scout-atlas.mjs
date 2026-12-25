// The data the server needs to answer questions about the land, in one file:
// public/scout.bin. It holds the unpacked surveys that source/scout.cpp reads
// (so the Worker needs no image decoder), what is known about every river, and
// a list of good places of each kind all over the Earth.
//
// Run after source/forge-scout.sh when the land changes: a few minutes on four
// cores. source/test-scout.mjs notices when it was forgotten.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {availableParallelism} from 'node:os'
import {open as openRivers,course,meetings} from './confluences.mjs'
import {kinds,sizes,bearings,local} from '../public/scout-core.js'

const mono=(name,mode='L')=>execFileSync('python3',['-c','from PIL import Image;import sys;sys.stdout.buffer.write(Image.open("public/"+sys.argv[1]).convert(sys.argv[2]).tobytes())',name,mode],{maxBuffer:12e6})
export function surveys(){
 return {coast:Buffer.concat(['earth-land.png','basin-land.png'].map(n=>mono(n))),islands:mono('islands.png'),
  city:mono('district.png','RGB').filter((v,i)=>i%3===0),climate:mono('watershed.png','RGB').filter((v,i)=>i%3!==0)}
}
export function engine(parts=surveys()){
 const e=new WebAssembly.Instance(new WebAssembly.Module(readFileSync('public/scout.wasm'))).exports
 const net=gunzipSync(readFileSync('public/drainage.bin')),put=(p,b)=>new Uint8Array(e.memory.buffer,p,b.length).set(b)
 put(e.coast(),parts.coast);put(e.islands(),parts.islands);put(e.cityDEM(),parts.city);put(e.climateGrid(),parts.climate);put(e.lineIndex(),net)
 if(!e.open(net.length))throw Error('The survey does not fit')
 return e
}
const isLake=(lines,k)=>[70,186,418,835].includes(lines[5*k+4])&&lines[5*k+1]===lines[5*k+3]
const cell=1.5,home=30000

// ---- One share of the work ------------------------------------------------
function work({share,shares,parts}){
 const e=engine(parts),memory=()=>e.memory.buffer,out=[],{lines,count}=openRivers('public/drainage.bin')
 e.coarse(1)
 const floats=(p,n)=>new Float32Array(memory(),p,n)
 const look=(x,y,step,a,b=a)=>{e.look(x-step*(a-1)/2,y-step*(b-1)/2,step,a,b);return floats(e.spots(),8*a*b)}
 const spot=(x,y)=>{const s=look(x,y,1,1);return {z:s[0],depth:s[1],water:s[2],shore:s[3],trees:s[4],dry:s[5],snow:s[6]}}
 // How high the land stands on the lower side of each river.
 const walls=[]
 for(let k=share;k<count;k+=shares){
  if(isLake(lines,k)){walls.push(0);continue}
  // At three places, so that one steep corner doesn't make a gorge.
  const p=course(lines,k),n=p.length-1;let least=1e9
  for(const t of n<4?[.5]:[.25,.5,.75]){
   const i=Math.max(1,Math.round(t*n)),a=p[i-1],b=p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1
   const q=floats(e.across((a[0]+b[0])/2,(a[1]+b[1])/2,(b[1]-a[1])/L,(a[0]-b[0])/L,600),7)
   least=Math.min(least,q[6]<.5?0:q[4],q[5])
   if(least<40)break
  }
  walls.push(Math.max(0,Math.min(65535,Math.round(least))))
 }
 // Good places in each cell of the globe.
 let r=share+1;const random=()=>(r=r*48271%2147483647)/2147483647
 const add=(kind,x,y,z,score)=>out.push([kinds.indexOf(kind),x,y,z,score])
 const patch=(x,y,step=75)=>{ // 7 by 7 spots, and what they have in common
  const s=look(x,y,step,7);let lo=1e9,hi=-1e9,wet=0,trees=0,dry=0,snow=0
  for(let i=0;i<49;i++){const o=8*i;lo=Math.min(lo,s[o]);hi=Math.max(hi,s[o]);wet+=s[o+2]>0;trees+=s[o+4]/49;dry+=s[o+5]/49;snow+=s[o+6]/49}
  return {z:s[8*24],range:hi-lo,wet,trees,dry,snow}
 }
 let n=0
 for(let lat=-84;lat<83;lat+=cell)for(let lon=-180;lon<180;lon+=cell){
  if(n++%shares!==share)continue
  const lands=[],seas=[],best={}
  const better=(kind,score,x,y,z)=>{if(!best[kind]||score>best[kind][3])best[kind]=[x,y,z,score]}
  for(let i=0;i<130;i++){
   const [x,y]=local(lat+cell*random(),lon+cell*random()),s=spot(x,y)
   if(Math.max(Math.abs(x),Math.abs(y))<home)continue
   if(s.water===3)seas.push([x,y]);else if(!s.water)lands.push({x,y,...s})
   if(i===59&&!lands.length)break
  }
  if(!lands.length)continue
  // Climb from the three highest spots.
  for(const p of [...lands].sort((a,b)=>b.z-a.z).slice(0,3)){
   let {x,y,z}=p
   for(let step=600;step>12;){
    let up=null;for(const [u,v] of bearings){const h=spot(x+u*step,y+v*step).z;if(h>z){z=h;up=[x+u*step,y+v*step]}}
    if(up)[x,y]=up;else step/=2
   }
   const ring=bearings.map(([u,v])=>spot(x+u*2500,y+v*2500).z).reduce((a,b)=>a+b)/8
   if(z-ring>180)better('peak',z-ring,x,y,z)
  }
  // Steep faces: the greatest rise within 60 metres.
  const rise=(x,y)=>{const s=look(x,y,30,3);let lo=1e9,hi=-1e9;for(let i=0;i<9;i++){lo=Math.min(lo,s[8*i]);hi=Math.max(hi,s[8*i])}return hi-lo}
  for(const p of lands.map(p=>({...p,d:rise(p.x,p.y)})).sort((a,b)=>b.d-a.d).slice(0,3)){
   let {x,y,d}=p
   for(let step=240;step>12;){
    let up=null;for(const [u,v] of bearings){const h=rise(x+u*step,y+v*step);if(h>d){d=h;up=[x+u*step,y+v*step]}}
    if(up)[x,y]=up;else step/=2
   }
   if(d>38)better('cliff',d,x,y,spot(x,y).z)
  }
  for(const p of lands){
   const s=patch(p.x,p.y);if(s.wet)continue
   if(s.range<14&&s.snow<.3)better('plain',-s.range,p.x,p.y,s.z)
   if(s.trees>.5&&s.range<120)better('forest',s.trees,p.x,p.y,s.z)
   if(s.dry>.7&&s.trees<.12&&s.snow<.2)better('desert',s.dry-s.range/400,p.x,p.y,s.z)
   if(s.snow>.75&&s.range<120)better('snow',s.snow-s.range/300,p.x,p.y,s.z)
  }
  // Between land and sea lies a shore.
  for(let i=0;i<Math.min(8,lands.length,seas.length);i++){
   let a=[lands[i].x,lands[i].y],b=seas[i]
   while(Math.hypot(a[0]-b[0],a[1]-b[1])>4){const c=[(a[0]+b[0])/2,(a[1]+b[1])/2],s=spot(...c);if(s.water===3)b=c;else a=c}
   const L=Math.hypot(a[0]-b[0],a[1]-b[1])||1,u=(a[0]-b[0])/L,v=(a[1]-b[1])/L,at=d=>spot(a[0]+u*d,a[1]+v*d)
   const near=at(25),far=at(120)
   if(near.water||far.water)continue
   if(near.z<4&&far.z<16)better('beach',-near.z-far.z/4,a[0]+u*12,a[1]+v*12,at(12).z)
   if([3000,7000,15000].some(r=>bearings.every(([p,q])=>spot(a[0]+u*r/3+p*r,a[1]+v*r/3+q*r).water===3)))better('island',far.z,a[0]+u*60,a[1]+v*60,at(60).z)
  }
  for(const [kind,p] of Object.entries(best))add(kind,...p)
 }
 parentPort.postMessage({walls,out})
}

// ---- Putting it together --------------------------------------------------
async function bake(){
 const parts=surveys(),shares=availableParallelism(),start=performance.now()
 const got=await Promise.all(Array.from({length:shares},(_,share)=>new Promise((yes,no)=>{
  const w=new Worker(new URL(import.meta.url),{workerData:{share,shares,parts}});w.on('message',yes);w.on('error',no)
 })))
 console.log('surveyed in',Math.round((performance.now()-start)/1000),'s')
 const survey=openRivers('public/drainage.bin'),{lines,count}=survey
 const wall=new Uint16Array(count);got.forEach((g,share)=>g.walls.forEach((v,i)=>wall[share+i*shares]=v))
 // Which reach the water of each one enters next, by the same directions the
 // floods of the game use (source/drain-directions.py).
 const bits=readFileSync('source/directions.inc','utf8').match(/reversed\[\]=\{([\s\S]*?)\}/)[1].split(',').map(Number)
 const back=k=>bits[k>>3]>>(k&7)&1,pin=(k,end)=>lines[5*k+2*end]+','+lines[5*k+2*end+1]
 const away=new Map(),next=new Int32Array(count).fill(-1),sea=new Uint16Array(count)
 for(let k=0;k<count;k++){const p=pin(k,back(k)?1:0);away.has(p)?away.get(p).push(k):away.set(p,[k])}
 const wide=k=>lines[5*k+4]&2047
 for(let k=0;k<count;k++)for(const j of away.get(pin(k,back(k)?0:1))||[])if(j!==k&&(next[k]<0||wide(j)>wide(next[k])))next[k]=j
 // Rivers that end inside another one without sharing a pin.
 for(const {a,b,s,t} of meetings(survey))for(const [k,j,at] of [[a,b,s],[b,a,t]])
  if(next[k]<0&&(back(k)?at<.35:at>.65)&&next[j]!==k&&(wide(j)>=wide(k)))next[k]=j
 const e=engine(parts);e.coarse(1)
 const seaNear=(x,y,range)=>{e.look(x-range,y-range,range/2,5,5);const s=new Float32Array(e.memory.buffer,e.spots(),200);for(let q=0;q<25;q++)if(s[8*q+2]===3)return true;return false}
 // Lakes and wide estuaries are rows of strips that share no pin with a river.
 // Rows that overlap are one water. It empties into the sea if it touches it,
 // and otherwise into the river that starts in it at the lowest level.
 const rows=[];for(let k=0;k<count;k++)if(isLake(lines,k)){const o=5*k;rows.push({k,l:Math.min(lines[o],lines[o+2]),r:Math.max(lines[o],lines[o+2]),y:lines[o+1],gap:{186:320,418:720,835:1440,70:128}[lines[o+4]],up:null})}
 rows.sort((a,b)=>a.y-b.y)
 const top=r=>{while(r.up)r=r.up;return r}
 rows.forEach((a,i)=>{for(let j=i+1;j<rows.length&&rows[j].y-a.y<=a.gap*1.5;j++){const b=rows[j];if(b.gap===a.gap&&a.l<=b.r+a.gap&&b.l<=a.r+a.gap){const p=top(a),q=top(b);if(p!==q)q.up=p}}})
 const inside=(x,y)=>rows.find(r=>Math.abs(r.y-y)<=1.6*r.gap&&x>=r.l-r.gap&&x<=r.r+r.gap)
 const height=k=>survey.levels[2*k+(back(k)?1:0)],lakeEnd=new Map()
 const starts=new Set();for(let k=0;k<count;k++)if(next[k]>=0)starts.add(next[k])
 for(let k=0;k<count;k++){
  if(isLake(lines,k)||starts.has(k))continue
  const o=5*k+(back(k)?2:0),r=inside(lines[o],lines[o+1]);if(!r)continue
  const end=5*k+(back(k)?0:2),out=inside(lines[end],lines[end+1]),t=top(r)
  if(out&&top(out)===t)continue
  const old=lakeEnd.get(t);if(old===undefined||height(k)<height(old)||height(k)===height(old)&&wide(k)>wide(old))lakeEnd.set(t,k)
 }
 const open=new Set(rows.filter(r=>seaNear((r.l+r.r)/2,r.y,(r.r-r.l)/2+2*r.gap)||seaNear(r.l,r.y,2*r.gap)||seaNear(r.r,r.y,2*r.gap)).map(top))
 for(const r of rows)next[r.k]=open.has(top(r))?-1:lakeEnd.get(top(r))??-1
 for(let k=0;k<count;k++)if(next[k]<0&&!isLake(lines,k)){const o=5*k+(back(k)?0:2),r=inside(lines[o],lines[o+1]);if(r)next[k]=r.k}
 const openRow=new Set(rows.filter(r=>open.has(top(r))).map(r=>r.k))
 // Kilometres left to the sea, 0 where a river never gets there.
 const state=new Uint8Array(count),km=new Float64Array(count)
 const length=k=>Math.hypot(lines[5*k+2]-lines[5*k],lines[5*k+3]-lines[5*k+1])/1000
 for(let k=0;k<count;k++){
  const path=[];let i=k
  while(i>=0&&!state[i]){state[i]=1;path.push(i);i=next[i]}
  let left=i>=0&&state[i]===2?km[i]:-1
  if(i<0){
   const last=path.at(-1),o=5*last+(back(last)?0:2)
   if(openRow.has(last)||seaNear(lines[o],lines[o+1],600)||seaNear(lines[o],lines[o+1],3000))left=0
  }
  while(path.length){const p=path.pop();if(left>=0&&!isLake(lines,p))left+=length(p);km[p]=left;state[p]=2;sea[p]=left<0?0:Math.max(1,Math.min(65535,Math.round(left)))}
 }
 const sites=got.flatMap(g=>g.out).sort((a,b)=>a[0]-b[0]||b[4]-a[4]),list=new Float32Array(5*sites.length)
 sites.forEach((s,i)=>list.set(s,5*i))
 const flow=new Uint8Array(count);for(let k=0;k<count;k++)flow[k]=back(k)
 const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength)
 const body=[bytes(new Uint32Array([sizes.mark,count,sites.length,0])),parts.coast,parts.islands,parts.city,parts.climate,bytes(next),bytes(sea),bytes(wall),flow,Buffer.alloc((4-count%4)%4),bytes(list)]
 const whole=Buffer.concat(body),file=gzipSync(whole,{level:9})
 writeFileSync('public/scout.bin',file)
 console.log(Math.round(whole.length/1e6),'MB, packed',(file.length/1e6).toFixed(1),'MB ·',sea.filter(Boolean).length,'of',count,'reaches get to the sea ·',next.filter(v=>v<0).length,'ends')
 console.log(kinds.map((k,i)=>k+' '+sites.filter(s=>s[0]===i).length).join(', '),'· gorges over 100 m',wall.filter(v=>v>=100).length)
}
if(!isMainThread&&workerData?.shares)work(workerData)
else if(process.argv[1]===new URL(import.meta.url).pathname)await bake()
