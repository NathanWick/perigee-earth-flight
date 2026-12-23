// Every dug cell in the world is one network. Water that slowly rises over a
// far shaft must not rebuild it on every frame, and it must still end right.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const [bx,by]=[-201179,320400],[hx,hy]=[3900,-3690]
function dig(x,y,n,length){
 const z=m.terrainLevel(x,y)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)for(let k=0;k<4;k++)m.edit(x+i,y+j,Math.round(z*100+60-150*k),34)
 const u=x+n,v=y+2,top=m.terrainLevel(u,v)
 for(let j=0;j<3;j++)for(let i=0;i<length;i++)for(const d of [300,500])m.edit(u+i,v+j,Math.round(top*100-d),34)
 for(let k=0;k<14;k++)for(let j=0;j<3;j++)m.edit(u-1,v+j,-35,32)
}
function world(){
 m.liveFlow(0);m.clearFlood();m.resetWorld();m.seedVillage();m.liveFlow(1);m.riverView(hx,hy,2100)
 for(let k=0;k<2;k++)dig(hx,hy+k*60,20,40)
 m.edit(-201179,320400,5000,44);dig(bx,by,8,12)
 assert(m.edit(-206078,319087,800,44)) // The sea of Lake Mead finds the basin.
 m.waterWork()
}
function play(grant){
 world()
 const first=m.channelBuilds()
 for(let i=0;i<30*70;i++){m.floodPace(grant);m.flowStep(1/30);m.floodPace(-1)}
 const during=m.channelBuilds()-first
 m.floodPace(-2);m.waterWork()
 return {during,cells:m.channelCells(),depth:m.waterDepth(bx+3,by+3),work:m.waterSignals()&4}
}
const exact=play(-2),eased=play(30000)
console.log({exact,eased})
assert(exact.during>300,'the basin does reach the shaft on most ticks')
assert(eased.during<exact.during/20)
assert.equal(eased.cells,exact.cells)
assert(Math.abs(eased.depth-exact.depth)<.02)
// In view the network follows closely, and an edit is never kept waiting.
m.riverView(bx,by,2100)
const before=m.channelBuilds()
m.floodPace(30000);dig(hx+200,hy,3,3);m.flowStep(1/30)
assert(m.channelBuilds()>before)
m.floodPace(-2)
console.log('Rising water beside a far shaft, exact end and immediate digging passed')
