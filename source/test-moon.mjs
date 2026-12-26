// Use the game's ephemeris, projected aim and two sky render paths.
// No network, saved world or host clock is needed.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const src=name=>read('public/'+name+'.js','utf8')
const expedition=src('expedition')
const code=['astronomy.min','sky-time','physics','universe','lunar'].map(src).join('\n')+'\n'+
 expedition.slice(expedition.indexOf('function targetDistance('),expedition.indexOf('function skyTargets('))
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
Function('window','self','module','exports','require','Image','assert','m',code+`
const s=home(),W=480,H=270,dpr=1,hidden=true,markers=[]
// This full-moon fixture depends on the date's actual Sun direction.
skyRules.set(s,'dayLock',false,true)
const alpine={weight:p=>smooth(8200,4750,p.h)}
let drawn=0
const ctx={save(){},restore(){},translate(){},drawImage(){drawn++}}
const image={}
function planetGlobe(id,light){
 assert.equal(id,1)
 assert(light[2]>.95)
 return image
}
lunarSky.samples.set(image,new Uint32Array(192*192).fill(0xfff2f2f2))
skyTime.set(Date.UTC(2026,8,26,7),0)
const sight=lunarSky.sight(s,skyTime.utc)
assert(sight.alt>.7)
s.yaw=sight.heading;s.tilt=-sight.alt
const c=new Float32Array(m.memory.buffer,m.config(),256)
const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),W*H)
for(const h of [0,2500,4750,6350,8100,8200,9500,19999,20001,80000]){
 if(h&&s.walk)board(s)
 setGeo(s,s.lat,s.lon,sight.heading,h)
 s.cameraPitch=-sight.alt
 const p=view(s),pose=lunarSky.project(p,W,H)
 assert(pose&&Math.hypot(pose.x-W/2,pose.y-H/2)<.1,'aim drifts at '+h)
 lunarSky.surface(m,p)
 const a=alpine.weight(p)
 if(a>0){
  c.set([0,-36,p.h,0,0,-1,p.fov,...p.basis.flat(),0,0,0,0,1,0])
  c.set([1,...p.sun,0,0,.6,.42,.67],170)
  m.render(W,H,0,0)
  assert((pixels[H/2*W+W/2]&255)>150,'missing native Moon at '+h)
 }
 drawn=0
 lunarSky.draw(p)
 assert(a===1||drawn===1,'no Moon during handover at '+h)
 assert(a+(1-a)*lunarSky.opacity(p)>.95)
}
const range=targetDistance(view(s),1)
assert(range>340e6&&range<410e6)
assert(Math.abs(range-(view(s).solar.ranges[1]-1737400))<.01)
assert.equal(flightEstimate(range,0),'Stationary')
assert.equal(flightEstimate(range,range/180),'3m 0s at current speed')
assert.equal(flightEstimate(range,range/90),'1m 30s at current speed')
assert(targetDistance(view(s),2)>range*100)
s.cameraPitch=undefined
assert(depart(s,1))
for(let i=0;i<1920;i++)travel(s,1/120)
assert.equal(s.trip,null);assert.equal(s.body,1);assert(solid(s.body))
const fromMoon=view(s)
assert(Math.abs(targetDistance(fromMoon,0)-range)<1e7)
assert(fromMoon.sun[2]>.95,'full Moon changes phase on arrival')
assert(fromBasis(fromMoon.basis,toBasis(fromMoon.sky,bodyVector(0,fromMoon.solar)))[2]>.98,'Earth must be overhead on the near side, but for its libration of up to 10 degrees')
`)(globalThis,globalThis,undefined,undefined,undefined,class {},assert,m)
console.log('Earth to Moon position, illumination, projected visibility and lunar arrival passed')

// The landing mesh covers just the near field. Beyond the mesh the
// orbital surface and sky must remain visible, even at full local LOD.
{
 const W=320,H=180,c=new Float32Array(m.memory.buffer,m.config(),256)
 const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),W*H)
 const x=1000,y=1900,z=m.otherFloor(1,0,0,x,y)
 function coverage(h,pitch){
  const u=Math.cos(pitch),v=Math.sin(pitch)
  c.set([x,y,h,0,0,-1,1.17,1,0,0,0,v,u,0,u,-v,0,0,0,0,1,z,h])
  c.set([x,y,0,194,202,214,1,0],112)
  c.set([0,0,1],171)
  m.surfaceCrew(W,H,0,1,1,0,0)
  return pixels[(H/2)*W+W/2]>>>24
 }
 let last=0
 for(let h=8200;h>=1000;h-=100){
  const a=coverage(h,1.57)
  assert(a>=last&&a-last<=8,'abrupt change in lunar coverage at '+h)
  last=a
 }
 assert.equal(last,255)
 assert.equal(coverage(5100,.18),0,'do not cover distant surface with haze')
 assert.equal(coverage(1100,-.35),0,'sky must remain transparent')
 const mid=coverage(5100,1.2)
 assert(mid>75&&mid<200)
 console.log('Lunar descent, distant surface and airless sky passed')
}
