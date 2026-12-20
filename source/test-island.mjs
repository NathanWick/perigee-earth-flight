// A raised centreline is not evidence of a dam. Drive the flight brush
// along a generated reach, then test the chart and both sides of its bed.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const tick=t=>{for(let i=0;i<t*4;i++)m.flowStep(.25)}
m.liveFlow(1)
m.worldStreams(1)
const x=471060,y=898682
const count=m.streamLines(x,y,240,240)
const arc=Array.from({length:count},(_,i)=>new Float32Array(m.memory.buffer,m.streamPort()+96*i,24))
 .find(r=>Math.round(r[8])===x&&Math.round(r[9])===y)
const angle=Math.atan2(arc[11]-arc[7],arc[10]-arc[6])
const u=Math.cos(angle),v=Math.sin(angle)
const pos=(s,r=0)=>[Math.round(x+s*u+r*v),Math.round(y+s*v-r*u)]
const depth=(s,r)=>m.waterDepth(...pos(s,r))
const banks=[-1,1].map(sign=>Array.from({length:24},(_,i)=>depth(0,i*sign)))
const tail=depth(40)
for(let s=-12;s<=12;s+=6)for(let k=0;k<5;k++){
 assert(m.edit(...pos(s),0,22))
 tick(.25)
 assert.equal(m.riverStatus(x,y),1)
 assert.equal(m.riverRoutes(),0)
 assert(depth(40)>=tail-.001)
}
tick(70)
assert.equal(depth(0),0)
assert.equal(m.waterWork(),0)
for(const [side,old] of banks.entries()){
 const sign=side?1:-1
 const increase=depth(0,10*sign)-old[10]
 assert(increase>.03&&increase<.33)
 assert(old.some((d,i)=>d===0&&depth(0,i*sign)>.02),'low bank should wet')
 for(let a=-18;a<=18;a++)assert(depth(a,9*sign)>.05)
}
const chart=Function('document',read('public/chart.js','utf8')
 .replace('return {load,attach,','return {init(m){mesh=m},streamOverlay,flowOverlay,load,attach,')+';return earthChart')({addEventListener(){}})
chart.init(m)
const pixels=new Map()
let segments=0
const g={canvas:{width:240,height:240},save(){},restore(){},beginPath(){},stroke(){},
 moveTo(){},lineTo(){segments++},fillRect(a,b){pixels.set([a,b].join(),this.fillStyle)}}
chart.streamOverlay(g,x,y,240)
assert.equal(segments,count*8,'the dry midpoint must not erase either adjacent reach')
chart.flowOverlay(g,x,y,240)
for(let r of [-10,0,10]){
 const [a,b]=pos(0,r)
 assert.equal(pixels.get([120+a-x,120+y-b].join()),r?'#4fd6ff':'#988262')
}
console.log('Island, two open channels, low banks, chart coverage and idle solver passed')

// Opposing shoulders leave exactly one diagonal shared by the two
// rendered water triangles. Closing that seam must still start a wave.
m.resetWorld();m.liveFlow(1)
const a=-3600
for(let t=0;t<=25;t+=2)for(let j=0;j<8;j++){
 m.edit(a-1-t,1,0,20)
 m.edit(a+2+t,-2,0,20)
}
assert(m.waterDepth(a,-1)>.05&&m.waterDepth(a+1,0)>.05)
assert.equal(m.waterDepth(a,0)+m.waterDepth(a+1,-1),0)
assert.equal(m.riverStatus(a,0),1)
assert(m.riverGap(a,0,2))
tick(25)
assert.equal(m.riverRoutes(),0)
assert(m.waterDepth(a,-6)>1)
for(let i=0;i<8;i++)m.edit(a,-1,0,20)
tick(5)
assert.equal(m.riverStatus(a,0),3)
assert(m.riverRoutes()>0)
assert(m.waterDepth(a,-6)<.05)
console.log('Open diagonal, final plug and real downstream drawdown passed')
