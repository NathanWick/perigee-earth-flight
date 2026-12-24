// Whether the two arms of the first-person view stay clear of each other, of
// the tool they hold and of the lens. It bends the fine hands the way
// public/tools.js does and measures them, so what is checked is what is drawn.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'

const packed=readFileSync('public/divine-hand.bin'),bytes=(packed[0]===31?gunzipSync(packed):packed),bin=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length)
const [count]=new Uint32Array(bin,0,2),raw=new Uint8Array(bin,8+540),grid=new Uint8Array(count*28)
for(let k=0;k<28;k++)for(let i=0,v=0;i<count;i++)grid[i*28+k]=v=v+raw[k*count+i]&255
const view=new DataView(grid.buffer),points=[]
for(let i=0;i<count;i++){
 const o=i*28
 points.push({at:[0,1,2].map(k=>view.getInt16(o+2*k,true)*.002),cloth:view.getInt16(o+6,true)!==0,
  bones:[0,1,2,3].map(k=>[grid[o+20+k],grid[o+24+k]/255]).filter(b=>b[1])})
}
const cloth=points.filter(p=>p.cloth),skin=points.filter(p=>!p.cloth),arm=cloth[0].bones[0][0]
// How thick the sleeve is along the forearm, which runs down the first axis
// in which it is longest.
const spread=[0,1,2].map(k=>Math.max(...cloth.map(p=>p.at[k]))-Math.min(...cloth.map(p=>p.at[k])))
const along=spread.indexOf(Math.max(...spread)),[u,v]=[0,1,2].filter(k=>k!==along)
const from=Math.min(...cloth.map(p=>p.at[along])),to=from+spread[along],step=2,rings=[]
for(const p of cloth){
 const r=rings[Math.floor((p.at[along]-from)/step)]??={u:0,v:0,n:0,r:0};r.u+=p.at[u];r.v+=p.at[v];r.n++
}
for(const r of rings)if(r){r.u/=r.n;r.v/=r.n}
for(const p of cloth){const r=rings[Math.floor((p.at[along]-from)/step)];r.r=Math.max(r.r,Math.hypot(p.at[u]-r.u,p.at[v]-r.v))}
export const sleeve={from,to,rings,arm}

const move=(m,o,p)=>[0,1,2].map(r=>m[o+r]*p[0]+m[o+4+r]*p[1]+m[o+8+r]*p[2]+m[o+12+r])
// The way back into the forearm's own space.
function back(m,o){
 const c=[0,1,2].map(k=>[m[o+4*k],m[o+4*k+1],m[o+4*k+2]]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 const rows=[cross(c[1],c[2]),cross(c[2],c[0]),cross(c[0],c[1])],det=c[0][0]*rows[0][0]+c[0][1]*rows[0][1]+c[0][2]*rows[0][2]
 return p=>{const d=[0,1,2].map(k=>p[k]-m[o+12+k]);return rows.map(r=>(r[0]*d[0]+r[1]*d[1]+r[2]*d[2])/det)}
}
// Everything in centimetres. `palms` and `poses` as the engine hands them out,
// `aspect` and `lens` of the view. Positive numbers are how deep something is in.
export function clearance(palms,poses,model,aspect,lens=.6175){
 const sides=[0,276].map(o=>{
  const place=p=>{const q=[0,0,0];for(const [b,w] of p.bones){const a=move(palms,o+4+16*b,p.at);for(let k=0;k<3;k++)q[k]+=w*a[k]}return q}
  return {cloth:cloth.map(place),skin:skin.map(place),into:back(palms,o+4+16*arm)}
 })
 const deep=(side,p)=>{
  const q=side.into(p),r=rings[Math.floor((q[along]-from)/step)]
  return r?r.r-Math.hypot(q[u]-r.u,q[v]-r.v):-99
 }
 const most=(side,list)=>list.reduce((a,p)=>Math.max(a,deep(side,p)),-99)
 const tool=[]
 for(let o=0;o<poses.length;o+=24){
  const list=model(poses[o+3])
  for(let i=0;i<list.length;i+=48){
   const q=[0,1,2].map(k=>poses[o+k]*list[i]+poses[o+4+k]*list[i+1]+poses[o+8+k]*list[i+2]+poses[o+12+k])
   tool.push([q[0]*100,q[1]*100,-q[2]*100])
  }
 }
 // Cloth in the thin sheet where the lens starts to see, inside the view.
 const cut=sides.map(s=>s.cloth.filter(p=>{const z=-p[2];return z>3.5&&z<7.5&&Math.abs(p[0])<z*lens*aspect&&Math.abs(p[1])<z*lens}).length)
 // The open end past the elbow, in view.
 const end=sides.map(s=>s.cloth.filter((p,i)=>{const z=-p[2],c=cloth[i].at[along];return (END==='from'?c-from:to-c)<1&&z>5&&Math.abs(p[0])<z*lens*aspect&&Math.abs(p[1])<z*lens}).length)
 return {arms:Math.max(most(sides[0],sides[1].cloth),most(sides[1],sides[0].cloth)),hands:Math.max(most(sides[0],sides[1].skin),most(sides[1],sides[0].skin)),
  steel:Math.max(...sides.map(s=>most(s,tool))),cut,end}
}
const middle=skin.reduce((a,p)=>a+p.at[along],0)/skin.length,END=middle>(from+to)/2?'from':'to'
