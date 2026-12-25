// Give two surveyed channels one water level where they meet.
//
// The survey files describe some rivers twice, or stop one short of the river
// it joins. Such a pair crosses on the ground without sharing a survey pin, so
// each kept a level of its own, up to 550 m apart, and the land between them
// became a cliff through the water. This pass finds every place where two wet
// strips overlap and lowers the upper one to the other. From there it climbs
// back no steeper than a rapid, or than it already was.
//
// Only levels change. Courses, widths, reach IDs and the index stay, so dams
// and saves keep their addresses. The home district is left alone.
// Run: node source/confluences.mjs [survey.bin], then source/drain-directions.py
// and source/forge.sh. A second run changes nothing.
import {gunzipSync} from 'node:zlib'
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'

const home=102000,rapid=.016,cell=8192,slack=2
const lake=c=>c===186||c===418||c===835||c===70

export function open(file){
 const raw=gunzipSync(readFileSync(file)),data=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length)
 const head=new Uint32Array(data,0,4),lines=new Int32Array(data,16,5*head[0])
 let count=0;while(count<head[0]&&lines[5*count+4]>0)count++
 const levels=new Int16Array(data,16+20*head[0]+12*head[1]+4*head[2])
 if(levels.length!==2*count)throw Error('Unexpected survey layout')
 return {data,lines,levels,count}
}
const span=(lines,k)=>Math.hypot(lines[5*k+2]-lines[5*k],lines[5*k+3]-lines[5*k+1])
export const metres=k=>k<0?-k/3:k/16

// The course the engine draws, as in survey() in district.h: x, y, share.
export function course(lines,k){
 const o=5*k,x=lines[o],y=lines[o+1],u=lines[o+2]-x,v=lines[o+3]-y,c=lines[o+4],r=c&2047
 if(c<2048)return [[x,y,0],[x+u,y+v,1]]
 const len=Math.hypot(u,v),n=Math.max(8,Math.min(160,Math.ceil(len/60))),path=[]
 const step=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}
 const pins=[0,11,17,23,0].map((s,i)=>s?(((c>>s)&63)-32)*32:0)
 for(let i=0;i<=n;i++){
  const t=i/n,m=t*(1-t);let route
  if(c>>30){
   const f=t*4,j=Math.floor(f+.5),at=q=>q<0?-pins[1]:q>4?-pins[3]:pins[q],g=f-j,b=at(j)
   route=b+.5*((at(j-1)-b)*(.5-g)**2+(at(j+1)-b)*(.5+g)**2)
   if(f<.5)route=pins[1]*f;else if(f>=3.5)route=pins[3]*(4-f)
  }else route=r*m*.016*(((c>>11)&255)*(1-t)+(c>>19)*t-127)
  let wave=Math.sin(.0033*t*len+(x&255)*.061)
  const phase=t*len/Math.max(325,r*5)+(x&255)*.13
  wave+=step(3600,7900,len)*(1-step(600,850,Math.abs(route)))*(2.2*Math.sin(phase+.62*Math.sin(phase*.47))+.56*Math.sin(phase*2.32))
  let d=route+r*4.25*m*m*wave
  if(len>18*r&&r<=165){
   const w=t*len/Math.max(58,2.35*r)+(x&127)*.17
   const f=step(18*r,34*r,len)*step(0,4*r,Math.min(t,1-t)*len)*(1-step(570,795,Math.abs(d)))
   d+=Math.min(92,1.44*r)*f*(Math.sin(w+.68*Math.sin(.37*w))+.21*Math.sin(2.16*w))
  }
  path.push([x+t*u-d*v/len,y+t*v+d*u/len,t])
 }
 return path
}

// Closest approach of two straight pieces: distance and the share along each.
function approach(a,b,p,q){
 const ux=b[0]-a[0],uy=b[1]-a[1],vx=q[0]-p[0],vy=q[1]-p[1],wx=p[0]-a[0],wy=p[1]-a[1],det=ux*vy-uy*vx
 if(det){const s=(wx*vy-wy*vx)/det,t=(wx*uy-wy*ux)/det;if(s>=0&&s<=1&&t>=0&&t<=1)return [0,s,t]}
 let best=[Infinity,0,0]
 const to=([x,y],a,dx,dy)=>{const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));return [Math.hypot(a[0]+t*dx-x,a[1]+t*dy-y),t]}
 for(const [z,s] of [[a,0],[b,1]]){const [d,t]=to(z,p,vx,vy);if(d<best[0])best=[d,s,t]}
 for(const [z,t] of [[p,0],[q,1]]){const [d,s]=to(z,a,ux,uy);if(d<best[0])best=[d,s,t]}
 return best
}
// Every pair of overlapping wet strips outside the home district, with the
// share along each reach at the closest point, and at every pin of one that
// lies in the water of the other: a brook can run on for a kilometre inside a
// lake. Pairs that share a pin agree already.
export function meetings({lines,count}){
 const grid=new Map()
 for(let k=0;k<count;k++){
  const o=5*k
  if(Math.max(Math.abs(lines[o]),Math.abs(lines[o+1]))<home)continue
  const r=lines[o+4]&2047,path=course(lines,k),seen=new Map()
  for(let i=1;i<path.length;i++){
   const [a,b]=[path[i-1],path[i]]
   for(let u=Math.floor((Math.min(a[0],b[0])-r)/cell);u<=Math.floor((Math.max(a[0],b[0])+r)/cell);u++)
    for(let v=Math.floor((Math.min(a[1],b[1])-r)/cell);v<=Math.floor((Math.max(a[1],b[1])+r)/cell);v++){
     const key=(u+4096)*8192+v+4096;let s=seen.get(key)
     if(!s){s={k,r,parts:[],box:[1e9,1e9,-1e9,-1e9]};seen.set(key,s);grid.has(key)?grid.get(key).push(s):grid.set(key,[s])}
     s.parts.push([a,b]);s.box=[Math.min(s.box[0],a[0],b[0]),Math.min(s.box[1],a[1],b[1]),Math.max(s.box[2],a[0],b[0]),Math.max(s.box[3],a[1],b[1])]
    }
  }
 }
 const found=new Map()
 for(const list of grid.values())for(let i=1;i<list.length;i++)for(let j=0;j<i;j++){
  const a=list[i],b=list[j],r=a.r+b.r
  if(a.box[0]>b.box[2]+r||b.box[0]>a.box[2]+r||a.box[1]>b.box[3]+r||b.box[1]>a.box[3]+r)continue
  const p=5*a.k,q=5*b.k,pin=(m,n)=>lines[p+m]===lines[q+n]&&lines[p+m+1]===lines[q+n+1]
  if(pin(0,0)||pin(0,2)||pin(2,0)||pin(2,2))continue
  let best=[r]
  for(const [s,e] of a.parts)for(const [u,v] of b.parts){
   if(Math.min(s[0],e[0])>Math.max(u[0],v[0])+best[0]||Math.min(u[0],v[0])>Math.max(s[0],e[0])+best[0]||Math.min(s[1],e[1])>Math.max(u[1],v[1])+best[0]||Math.min(u[1],v[1])>Math.max(s[1],e[1])+best[0])continue
   const [d,f,g]=approach(s,e,u,v)
   if(d<best[0])best=[d,s[2]+(e[2]-s[2])*f,u[2]+(v[2]-u[2])*g]
  }
  if(best.length<3)continue
  for(const [c,e] of [[a,b],[b,a]])for(const end of [0,1]){
   const x=lines[5*c.k+2*end],y=lines[5*c.k+2*end+1]
   let near=[e.r]
   for(const [u,v] of e.parts){
    const dx=v[0]-u[0],dy=v[1]-u[1],f=Math.max(0,Math.min(1,((x-u[0])*dx+(y-u[1])*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(u[0]+f*dx-x,u[1]+f*dy-y)
    if(d<near[0])near=[d,u[2]+(v[2]-u[2])*f]
   }
   if(near.length>1)found.set(`${c.k},${e.k},${end}`,{a:c.k,b:e.k,d:0,s:end,t:near[1]})
  }
  const key=Math.min(a.k,b.k)*4e5+Math.max(a.k,b.k),old=found.get(key)
  if(!old||best[0]<old.d)found.set(key,{a:a.k,b:b.k,d:best[0],s:best[1],t:best[2]})
 }
 return [...found.values()]
}

export function level(survey){
 const {lines,levels,count}=survey,met=meetings(survey)
 // One height for every pin, shared by all reaches that end there.
 const pins=new Map(),z=[],arms=[],from=new Int32Array(2*count),length=k=>span(lines,k)
 for(let i=0;i<2*count;i++){
  const o=5*(i>>1)+2*(i&1),key=lines[o]+','+lines[o+1]
  let p=pins.get(key);if(p===undefined){pins.set(key,p=z.length);z.push(metres(levels[i]));arms.push([])}
  from[i]=p;arms[p].push(i)
 }
 const first=z.slice(),at=(k,t)=>z[from[2*k]]*(1-t)+z[from[2*k+1]]*t
 // Lowering a pin lets the reaches beside it climb away from it.
 const climb=new Float64Array(count)
 for(let k=0;k<count;k++)climb[k]=Math.max(rapid*length(k),Math.abs(first[from[2*k]]-first[from[2*k+1]]))
 function lower(p,h){
  if(h>=z[p]-1e-6)return
  z[p]=h;const todo=[p]
  while(todo.length){
   const p=todo.pop()
   for(const i of arms[p]){
    const k=i>>1,q=from[i^1],h=z[p]+climb[k]
    if(lake(lines[5*k+4])&&lines[5*k+1]===lines[5*k+3]){if(z[q]>z[p]){z[q]=z[p];todo.push(q)}}
    else if(z[q]>h+1e-6){z[q]=h;todo.push(q)}
   }
  }
 }
 const steps=[]
 for(let round=0,busy=true;busy&&round<60;round++){
  busy=false
  for(const m of met){
   let {a,b,s,t}=m,gap=at(a,s)-at(b,t)
   if(gap<0){[a,b,s,t]=[b,a,t,s];gap=-gap}
   if(gap<=slack)continue
   // A lake keeps its level: it is made of many rows and must stay flat.
   if(lake(lines[5*a+4])&&lines[5*a+1]===lines[5*a+3])continue
   if(!round)steps.push({a,b,gap})
   const h=at(b,t);let lo=from[2*a],hi=from[2*a+1],f=s
   if(z[lo]>z[hi]){[lo,hi]=[hi,lo];f=1-s}
   if(z[lo]>=h){lower(lo,h);lower(hi,h)}
   else lower(hi,z[lo]+(h-z[lo])/f)
   busy=true
  }
 }
 const changed=new Set()
 for(let p=0;p<z.length;p++){
  if(z[p]>=first[p]-1e-6)continue
  // High pins count in thirds of a metre, others in sixteenths.
  const high=arms[p].some(i=>levels[i]<0),low=arms[p].some(i=>levels[i]>=0)
  const h=high&&low?Math.round(z[p]):high?Math.round(3*z[p])/3:Math.round(16*z[p])/16
  for(const i of arms[p]){levels[i]=levels[i]<0?-Math.round(3*h):Math.round(16*h);changed.add(i>>1)}
 }
 return {met,steps,changed}
}

if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const survey=open(process.argv[2]||'public/drainage.bin'),changed=new Set()
 // Rounding to the file's own steps can leave a gap just over the limit.
 for(let again=true;again;){
  const run=level(survey);again=run.changed.size>0
  if(again)console.log(run.met.length,'meetings without a shared pin,',run.steps.length,'at different levels,',Math.max(...run.steps.map(s=>s.gap)).toFixed(1),'m at most')
  for(const k of run.changed)changed.add(k)
 }
 const km=[...changed].reduce((s,k)=>s+span(survey.lines,k),0)/1000
 console.log(changed.size,'of',survey.count,'reaches lowered,',km.toFixed(),'km,',[...changed].filter(k=>(survey.lines[5*k+4]&2047)>=50).length,'of them wide rivers')
 // Node's own gzip makes this file 14% larger than Python's.
 if(changed.size)writeFileSync(process.argv[3]||'public/drainage.bin',execFileSync('python3',['-c','import sys,gzip;sys.stdout.buffer.write(gzip.compress(sys.stdin.buffer.read(),9,mtime=0))'],{input:new Uint8Array(survey.data),maxBuffer:2e7}))
}
