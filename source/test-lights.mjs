// Test actual scene pixels in the software renderer and the shared light
// vectors that drive WebGL. No player profile or saved world is loaded.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const lights=new Float32Array(m.memory.buffer,m.lightData(),20)
const w=280,h=160,pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),w*h)
c.set([0,-36,16,10,0,-1,1.2,1,0,0,0,1,0,0,0,-1,0,0,0,0,1,0])
c[128]=1
c.set([1,.6,.42,-.67,0,.45,-.6,-.42,.67],170)
function render(){
 m.render(w,h,0,0)
 return Array.from(pixels,n=>(n&255)+(n>>8&255)+(n>>16&255))
}
const middle=w*h/2+w/2
const dark=render()
lights.set([0,0,-12.75,1.84,0,0,-1,0,0,1,0,.04])
lights[18]=1
const lit=render()
for(const sign of [-1,1]){
 const wing=middle+5*w+sign*36
 assert(lit[wing]>dark[wing]+40,'each strip lights the ground beneath the wing')
}
assert.equal(lit[middle],dark[middle],'no spherical landing light across the fuselage')
lights[2]=-17
assert.deepEqual(render(),dark,'landing LEDs do not illuminate anything overhead')
lights[2]=-12.75
lights[3]=0;lights[7]=1
const spot=render()
const front=middle-29*w
assert(spot[front]>dark[front]+30,'beam follows its axis')
assert.equal(spot[middle+70],dark[middle+70],'outside penumbra')
lights[7]=2
const full=render()
assert(full[front]>spot[front],'higher flux reaches the same scene geometry')
lights[6]=1
const away=render()
assert.equal(away[front],dark[front],'objects behind the light must stay dark')
lights.fill(0)
c.set([1,0,-36,0,-2],192)
const torch=render()
assert(torch[middle]>dark[middle]+30,'a placed torch stays lit beyond the previous camera cutoff')
c[192]=0
assert.deepEqual(render(),dark,'switching off should not leave light baked into the terrain')
const src=n=>read('public/'+n+'.js','utf8')
Function('assert',src('physics')+'\n'+src('universe')+`
const q=home();board(q)
q.pitch=.23;q.yaw=.5;q.h=45
const lightFrame=mountView(q,false,1.75)
for(const cockpit of [false,true])for(let i=0;i<9;i++){
 q.orbitYaw=i*Math.PI/4
 const p=mountView(q,cockpit,1.75)
 assert.deepEqual(p.lampPose.forward,lightFrame.lampPose.forward)
 assert.deepEqual(p.lampPose.up,lightFrame.lampPose.up)
 if(!cockpit){
  const axis=fromBasis(p.basis,p.mountPose.body[1])
  assert(length3(add(axis,p.lampPose.forward,-1))<1e-6)
 }
}
`)(assert)
console.log('Night landing, directional projection, light output, placed torches and 360° camera orbit passed')
