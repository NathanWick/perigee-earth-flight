// Draw the explorer without a ground view, as the orbital camera does.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {game as g,wasm as m,c} from './timber-fixture.mjs'
const W=960,H=540
g.at(0,-32)
const pose=()=>new Float32Array(m.memory.buffer,m.playerPose(),43)
function shoot({third,hand=0,torch=0,fly=0,lean=0,jv=0}){
 Object.assign(g.s,{wings:true,jump:3e5,jv,tilt:.2,yaw:0,third})
 const p=g.view(g.s),posed=g.alpine.pilotPose(p),before=c.slice()
 c.set([0,0,1.72+(posed.off?.[2]||0),1,0,-1,p.fov,...p.basis.flat(),0,0,0,0,1,0])
 c[118]=c[181]=c[182]=c[192]=0;c[128]=1;c[180]=torch;c[248]=hand;c[249]=1;c[250]=0
 c.set([1,.3,.2,.9,1,0,.3,.2,.9,0],170)
 pose().fill(0);g.alpine.suitPose(posed,posed.off)
 if(fly)pose().set([fly,0,lean],10)
 const box=Array.from(new Float32Array(m.memory.buffer,m.suitLayer(W,H,900000),6))
 c.set(before)
 const [x,y,w,h,cols,rows]=box
 const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),cols*rows)
 let solid=0
 for(const v of pixels){const a=v>>>24;assert(a===0||a===255,'partly transparent suit');solid+=a===255}
 assert(x>=0&&y>=0&&x+w<=W+1&&y+h<=H+1,'drawn outside the view')
 return {solid:solid*(w*h)/(cols*rows),x,y,w,h}
}
// A retained ground view must survive the extra pass untouched.
c[144]=0
m.prepareFrame(320,180,1,0)
const verts=()=>Buffer.from(new Uint8Array(m.memory.buffer,m.geometry(),m.stillEnd()*16)).toString('base64')
const kept=verts(),triangles=m.triangles()
const empty=shoot({third:true}),sword=shoot({third:true,hand:2})
assert(empty.solid>4000,'third-person suit is missing in space')
assert(sword.solid>empty.solid*.8&&sword.y<empty.y+40,'third-person suit lost its body')
const hand=shoot({third:false,hand:2})
assert(hand.solid>4000,'first-person hand and sword are missing in space')
assert(shoot({third:false,hand:5}).solid>4000,'first-person rifle is missing in space')
// At speed the gloves stretch ahead, but a held tool stays in the hand.
for(const lean of [0,1.4,2.8]){
 const bare=shoot({third:true,fly:1,lean}),held=shoot({third:true,fly:1,lean,hand:2}),lit=shoot({third:true,fly:1,lean,hand:2,torch:1.3})
 assert(Math.abs(held.solid-bare.solid)>60,'sword put away at speed, lean '+lean)
 assert(Math.abs(lit.solid-held.solid)>40,'torch put away at speed, lean '+lean)
}
assert.equal(verts(),kept,'suit pass overwrote retained ground')
assert.equal(m.triangles(),triangles)
// The game draws it above the ground view, and the tool rests in the hand.
const flight=read('public/flight.js','utf8'),trail=read('public/trail.js','utf8')
assert(flight.includes('alpine.suitLayer(fresh,alpha,ctx,W,H)'))
assert(/p\.h>320[^]{0,90}wield\(true\)/.test(trail))
console.log('Suit, hands, tools and torch in space, at speed, in both views passed')
