// Inspect the real underwater mesh, including a large Pacific longitude
// and the clearance needed to travel from each arrival to a wreck's bow.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const {sites}=Function('alpine',read('public/ocean.js','utf8')+';return ocean')({hydro:()=>m})
const place=(site,side,forward,up)=>({
 x:site.x+side*Math.cos(site.yaw)+forward*Math.sin(site.yaw),
 y:site.y-side*Math.sin(site.yaw)+forward*Math.cos(site.yaw),
 z:site.z+up
})
for(const [site,l,side,ahead] of [[sites.titanic,71,50,30],[sites.bismarck,125.5,90,28]]){
 const hits=(u,v,h,r=1.28)=>{
  const p=place(site,u,v,h)
  return m.oceanStructure(p.x,p.y,p.z,r)
 }
 for(let snap=0;snap<=100;snap++){
  let t=snap/100
  assert(!hits(side*t,ahead*t,9+4*t,2.5),site.name+' approach '+snap)
 }
 assert(hits(0,44,6)&&hits(-l*.8,44,4)&&hits(l*.8,44,4))
 assert(hits(-14,44,15))
 assert(!hits(l+4,44,5)&&!hits(-l-5,44,5))
 assert(!hits(0,44,33)&&!hits(0,70,6))
}
const chimney=place(sites.volcano,0,14,0),base=m.oceanFloor(chimney.x,chimney.y)
assert(m.oceanStructure(chimney.x,chimney.y,base+5,1.28))
assert(!m.oceanStructure(chimney.x,chimney.y,base+13,1.28))
assert(!m.oceanStructure(sites.reef.x,sites.reef.y,sites.reef.z+9,1.28))
console.log('Wreck and vent collision and approach clearance passed')
const config=new Float32Array(m.memory.buffer,m.config(),256)
const pilot=new Float32Array(m.memory.buffer,m.playerPose(),40)
m.diveView(1)
function frame(site,offset=0){
 const point=place(site,offset,0,7),a=Math.sin(site.yaw),b=Math.cos(site.yaw)
 const u=Math.sin(.23),v=Math.cos(.23)
 config.set([point.x,point.y,0,12,0,0,1.235,b,-a,0,a*u,b*u,v,a*v,b*v,-u,0])
 config[20]=config[128]=config[131]=1;config[21]=point.z
 config[241]=point.x-config[0];config[242]=point.y-config[1]
 pilot[0]=5;pilot[5]=site.yaw;pilot[10]=pilot[11]=1
 m.render(480,270,2,0)
 const verts=m.triangles()*3
 const data=new Float32Array(m.memory.buffer,m.geometry(),verts*4)
 for(let i=0;i<data.length;i+=4)assert(Number.isFinite(data[i]+data[i+1]+data[i+2]))
 return verts
}
for(const site of Object.values(sites)){
 const a=frame(site),b=frame(site,.03125)
 assert(a>3600&&a<310000,site.name+' vertex budget '+a)
 assert(Math.abs(a-b)<a*.14,site.name+' unstable geometry')
 console.log(site.name,a,b)
}
m.diveView(0)
