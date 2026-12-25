// A straight cut through every column used to be visible where a dark
// terrain square met the sky. Sample the actual far pixels during ascent.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const c=new Float32Array(m.memory.buffer,m.config(),256)
// How far the haze lets one see: horizonRange() in earth.cpp. The air is
// clear above 2,800 m, and the land then ends at twice the distance.
const reach=z=>{const k=Math.min(1,Math.max(0,(z-1200)/1600));return 9000*(1+k*k*(3-2*k))}
const w=480,h=270,fov=1.17
const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),w*h)
for(const [height,pitch,yaw,range,east,night] of [
 [2500,.37,.62,1.1,1,true],
 [4500,.65,.40,1.1,1,true],
 [2700,.37,.82,.7,.6,true],
 [4850,.38,.42,.7,.22,false],
 [4000,.33,.45,1.5,.2,true]
]){
 const a=Math.sin(yaw),b=Math.cos(yaw),t=Math.sin(pitch),u=Math.cos(pitch)
 c.set([0,3350,height,10,0,-1,fov,b,-a,0,a*t,b*t,u,a*u,b*u,-t,0,0,0,0,1,0])
 c.set([1,.6,.42,night?-.67:.67,night?0:1,.45,-.6,-.42,.67],170)
 m.renderRange(range);m.chartScale(east)
 m.render(w,h,0,0)
 const horizon=new Float32Array(m.memory.buffer,m.surfaceHorizon(),4)
 assert(horizon[3]>0&&horizon[3]<1/8000)
 let steps=0,max=0,samples=0,changed=0
 for(let j=2;j<h;j++)for(let i=0;i<w;i++){
  const x=(i+.5-w*.5)*fov/h,y=(h*.5-j-.5)*fov/h
  const dx=b*x+a*t*y+a*u,dy=-a*x+b*t*y+b*u,dz=u*y-t
  if(dz>-.1)continue
  const k=j*w+i
  // Intersect the camera ray with the reference plane. Allow for hills
  // above that plane before checking the horizon against the backdrop.
  const radius=height/-dz*Math.max(Math.hypot(dx,dy)/reach(height),Math.hypot(dx/east,dy)*horizon[3])
  if(radius<.6){
   if(pixels[k]!==pixels[k-w])changed++
   continue
  }
  if(radius<1.27)continue
  let delta=0
  for(const shift of [0,8,16]){
   const channel=n=>pixels[n]>>>shift&255
   delta=Math.max(delta,Math.abs(channel(k)-channel(k-w)))
  }
  max=Math.max(max,delta)
  if(delta>7)steps++
  samples++
 }
 assert(samples>1000)
 assert(steps<5,'visible far seam at '+height+' m, '+steps+' discontinuities')
 if(east===1)assert(changed>100,'near relief must remain visible')
 console.log(height+' m',night?'night':'day',{samples,max,steps})
}
