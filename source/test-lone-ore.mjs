// Ordinary loose rocks sometimes carry one ore. They must stay the same rocks
// at the same addresses, and pay the mineral once.
import assert from 'node:assert/strict'
import {game as g,wasm as m,frame,draw} from './timber-fixture.mjs'
const near=(x,y)=>{
 const v=new Float32Array(m.memory.buffer,m.brushNear(x,y),513)
 return Array.from({length:v[0]},(_,k)=>v.slice(1+8*k,9+8*k))
}
const rocks=new Map()
for(let x=600;x<840;x+=4)for(let y=-300;y<-60;y+=4)for(const q of near(x,y))if(q[7])rocks.set(q.slice(0,3).join(),q)
const ores=[...rocks.values()].filter(q=>q[7]>1),plain=[...rocks.values()].filter(q=>q[7]===1)
assert(ores.length>rocks.size*.03&&ores.length<rocks.size*.16,'some rocks, never most of them')
assert.deepEqual([...new Set(ores.map(q=>q[7]-1))].sort(),[1,2,3])
for(const q of rocks.values())assert.equal(m.rockOre(q[0],q[1],q[2]),q[7]-1)
const names=['stone','copper','iron','quartz'],goods=()=>names.map(n=>g.kit.goods[n])
g.kit.goods.pick=true
function mine([i,j,layer,u,w,z,size,rock]){
 for(let a=0;a<8;a++){
  const here=[u+1.9*Math.cos(a*.785),w+1.9*Math.sin(a*.785)]
  g.at(...here);g.s.yaw=Math.atan2(u-here[0],w-here[1])
  g.s.tilt=Math.atan2(m.elevation(...here)+1.72-z-size*.2,1.9)
  frame(.05)
  const hint=g.kit.siteHint
  if(hint?.i!==i||hint.j!==j||hint.layer!==layer)continue
  assert.equal(hint.ore,rock-1)
  if(hint.ore)assert.equal(g.kit.gatherLoose(hint),false,'a rock with ore is mined, not lifted as plain stone')
  assert(g.forge.campEdit(i,j,[8,layer,0],234));frame(.05);draw()
  return true
 }
}
const want=[1,2,3].map(kind=>ores.filter(q=>q[7]===kind+1)).concat([plain.filter(q=>!q[2]&&q[6]>.6)])
want.forEach((list,n)=>{
 const before=goods(),site=list.find(mine);assert(site,'reach a rock of kind '+n)
 const kind=site[7]-1,after=goods()
 names.forEach((name,k)=>assert.equal(after[k]-before[k],+(k===kind),name))
 assert(!near(site[3],site[4]).some(q=>q[0]===site[0]&&q[1]===site[1]&&q[2]===site[2]),'only that rock is gone')
 // The same edit again, as a replay or a late join sends it, pays nothing.
 g.kit.collectBrush(0,['again',site[0],site[1],[8,site[2],0],234])
 assert.deepEqual(goods(),after)
})
console.log('Lone ores on',ores.length,'of',rocks.size,'loose rocks; one mineral each, paid once')
