import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

const file=name=>readFileSync(new URL('../public/'+name,import.meta.url))
const camera=runInNewContext(file('cinema.js').toString()+'\ngamoraCamera')
const {instance:{exports:m}}=await WebAssembly.instantiate(file('cinema.wasm'))
const hull=file('hull.bin')
new Uint8Array(m.memory.buffer,m.hull(),hull.byteLength).set(hull)
const w=640,h=280,n=hull.byteLength/16
assert.equal(m.scene(4096,4096,n,1),0)
assert.equal(m.scene(w,h,n,-1),0)
const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),w*h)
const hashes=new Map()
const state=new Float32Array(m.memory.buffer,m.camera(),37)
const frames=[1,3.5,4.13,6.18,8.3,10.95,12.2,13.46,14.6,15.7,17.63,18.6,20.5,21.73,22.6,23.94,25.7,27,29,30.2,32.8,34.8,36.9,38.44,39.4,40.6,42.3,43,43.5,45.5,46.66,47.2,49]
function render(t){
 const {params,project}=camera(t,w,h,m)
 const axis=[7,10,13].map(i=>params.slice(i,i+3))
 for(const a of axis)for(const b of axis){
  const dot=a.reduce((s,x,i)=>s+x*b[i],0)
  assert.ok(Math.abs(dot-Number(a===b))<1e-6,'orthogonal camera at '+t)
 }
 state.set(params)
 const count=m.scene(w,h,n,t)
 const sky=t>=12.65&&t<13.85
 assert.ok(count>0,'no geometry at '+t)
 assert.ok(pixels.filter(v=>v>>>24).length>w*h*(sky?.002:.055),'empty frame at '+t)
 assert.ok(Math.abs(m.floor(2.3,0)-(t<18?0:-4.2))<1e-5,'ground at '+t)
 assert.ok(m.floor(33,0)===0)
 if(t>=18&&t<=21)assert.ok(state[32]>0,'missing native ejecta at '+t)
 assert.equal(state[33],Number(t>43),'pilot outside at '+t)
 if(t>=29&&t<=36.9)assert.ok(Math.abs(state[24]-m.channel(state[25]))<.01,'off river at '+t)
 if(t>=43){
  assert.ok(Math.hypot(state[24]-2.3,state[25])<.01,'land at centre')
  assert.ok(Math.abs(state[26]-m.floor(state[24],state[25])-3.25)<.001,'wheels on crater floor')
 }
 if(t>=47){
  const head=state[36]-m.floor(state[34],state[35])
  assert.ok(head>1.45&&head<1.9,'standing on the ground at '+t)
 }
 if(sky||t===10.95||t===15.7||t===17.63){
  const d=m.approach(t),[x,y]=project(2.3-21*d,14*d,22*d)
  assert.ok(x>0&&x<w&&y>0&&y<h,'meteor in frame at '+t)
  assert.ok(state[32]>0,'missing native fireball')
  const centre=pixels[Math.floor(y)*w+Math.floor(x)]
  assert.ok((centre&255)>200&&((centre>>8)&255)>180,'meteor occluded at '+t)
 }
 return createHash('sha256').update(pixels).digest('hex')
}
for(const t of frames)hashes.set(t,render(t))
assert.equal(new Set(hashes.values()).size,frames.length)
for(const t of frames.reverse())assert.equal(render(t),hashes.get(t),'seek at '+t)
// Compare the staged crater with an actual dry God mode edit on a slope.
render(40.6)
const {m:world}=await import('./earth-fixture.mjs')
const distances=[0,5,14,18,22,26,30,33]
const survey=()=>distances.map(d=>world.terrainLevel(1050+d,0))
const before=survey()
assert.ok(world.edit(1050,0,30,44))
survey().forEach((z,i)=>assert.ok(Math.abs(z-before[i]-m.floor(2.3+distances[i],0))<.001,'brush parity at '+distances[i]))
console.log('Cinema · native impact, terrain parity, river approach, landing, pilot and reverse seek passed')
