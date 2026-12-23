import assert from 'node:assert/strict'
import {game,wasm as m,data,restore} from './timber-fixture.mjs'
const close=(a,b)=>assert(Math.abs(a-b)<.011,[a,b])
const widths=[1,2,3,4,5,6,8,10]
for(const width of widths){
 m.resetWorld();restore(new Map())
 const f=game.forge
 while(2*f.sizeOf('trench')!==width)f.resize(width/2-f.sizeOf('trench'),'trench')
 function target(x){
  game.at(x,-38)
  Object.assign(game.s,{feet:0,tilt:1.54,yaw:0,wings:true,jump:15})
  const t=f.beamGround(null,'Trench')
  assert(t&&t.op===43)
  return t
 }
 const t=target(0),floor=t.cm/100
 assert(m.digSurface(t.x,t.y,t.value,t.op))
 assert(f.beamStroke(t))
 close(m.elevation(t.x,t.y),floor)
 assert.equal(m.edit(t.x,t.y,t.value,t.op),0)
 let count=0
 for(let dx=-8;dx<=8;dx++)if(Math.abs(m.elevation(t.x+dx,t.y)-floor)<.011)count++
 assert.equal(count,width)
 for(let x=1;x<=14;x++){
  const next=target(x)
  assert.equal(next.cm,t.cm)
  f.beamStroke(next)
  close(m.elevation(next.x,next.y),floor)
 }
 const saved=[...data]
 f.undo('beam')
 m.resetWorld();restore(saved)
 close(m.elevation(t.x+14,t.y),floor)
 m.liveFlow(1)
 assert(m.pourWater(t.x,t.y,width*8))
 for(let i=0;i<180;i++)m.flowStep(.25)
 assert(m.waterDepth(t.x+12,t.y)>.01)
 assert(Math.abs(m.floodVolume()-width*8)<.01)
 m.liveFlow(0);m.clearFlood()
 console.log('Locked floor, width, save and water passed',width)
}
