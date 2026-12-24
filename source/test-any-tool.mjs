// A tree, a stump, a bush, a rock and a built log take a blow from any tool,
// not only from the one made for them, and come down by the same edits.
import assert from 'node:assert/strict'
import {game,frame,wasm,c,restore} from './timber-fixture.mjs'
globalThis.room=null
let seed=7
const dice=()=>(seed=seed*16807%2147483647)/2147483647
const line=(x,y,z,t,h)=>{const d=[t.x-x,t.y-y,h-z],n=Math.hypot(...d);return [[x,y,z],d.map(v=>v/n)]}
// Trees with a clear trunk, from two metres off.
const list=new Map()
for(let i=0;i<4000&&list.size<6;i++){
 game.s.yaw=dice()*6.28;game.at(-28+(dice()-.5)*300,36+(dice()-.5)*300);frame(.1)
 const t=game.kit.target;if(t&&!t.stump&&!t.wood&&!t.brush&&t.h>5)list.set(t.key,{...t})
}
const trees=[...list.values()];let k=0
for(const [tool,force] of [['pick',20],['sword',12.8],['rifle',10.2]]){
 const t=trees[k++],need=wasm.cutResistance(t.x,t.y,t.h);game.at(t.x-2,t.y);frame(.1)
 const ground=wasm.terrainLevel(t.x,t.y),shot=line(t.x-2,t.y,ground+1.6,t,ground+1.1),find=()=>things.reach(...shot,4)
 let n=0
 while(n<99){const o=find();assert(o,tool+' found no tree');if(o.tree?.stump)break;assert.equal(o.kind+o.tree.key,'tree'+t.key);things.land(o,things.hit(tool),true);n++;frame(.1)}
 assert.equal(n,Math.ceil(need*40/force-1e-6),tool+' on a tree of '+need)
 // The stump gives its two logs to anything that gets through.
 frame(6);let m=0
 while(find()?.tree?.key===t.key&&m<60){things.land(find(),things.hit(tool),true);m++;frame(.1)}
 assert.equal(m,2*Math.ceil(40/force-1e-6),tool+' on a stump')
}
// Half cut by one tool, finished by another.
{
 const t=trees[k++],need=wasm.cutResistance(t.x,t.y,t.h);game.at(t.x-2,t.y);frame(.1)
 const ground=wasm.terrainLevel(t.x,t.y),shot=line(t.x-2,t.y,ground+1.6,t,ground+1.1)
 for(let i=0;i<need-1;i++)things.land(things.reach(...shot,4),things.hit('axe'),true)
 assert(!things.reach(...shot,4).tree.stump);things.land(things.reach(...shot,4),things.hit('pick'),true)
 assert(!things.reach(...shot,4).tree.stump);things.land(things.reach(...shot,4),things.hit('pick'),true)
 assert(things.reach(...shot,4).tree.stump)
}
// Bushes and rocks in the ground.
const seen=new Set()
for(let i=0;i<3000&&seen.size<2;i++){
 const X=-28+(dice()-.5)*400,Y=36+(dice()-.5)*400;game.at(X,Y);frame(.1)
 const v=new Float32Array(wasm.memory.buffer,wasm.brushNear(X,Y),513).slice()
 for(let n=0;n<v[0];n++){
  const [,,,x,y,z,size,rock]=v.subarray(1+8*n,9+8*n),name=rock?'rock':'bush'
  if(seen.has(name)||rock>1||size<.2)continue
  const shot=line(x-1.4,y,z+1.3,{x,y},z+size*(rock?.2:.36)),o=things.reach(...shot,3)
  if(o?.kind!=='brush'||o.site.rock!==!!rock)continue
  const key=o.site.key,hits=Math.ceil(40/things.through(things.hit('axe'),o.material))
  for(let j=0;j<hits;j++){const q=things.reach(...shot,3);assert.equal(q.site?.key,key);things.land(q,things.hit('axe'),true)}
  assert.notEqual(things.reach(...shot,3)?.site?.key,key,name+' still there');seen.add(name)
 }
}
assert.equal(seen.size,2,'found '+[...seen])
// A built log goes by the same edit as the Arc beam's, and undo brings it back.
{
 game.at(12,12);frame(.1)
 const z=wasm.elevation(14,14)+.34
 assert(game.forge.campEdit(0,0,[4,0,400,34,0x70432a,14000,14000,Math.round(z*1000),0,0,0],234));frame(.1)
 const shot=line(14,11.5,z,{x:14,y:14},z),o=things.reach(...shot,4);assert.equal(o?.kind,'timber');assert(Math.abs(o.d-2.16)<.05,'met at '+o.d)
 const edits=()=>game.forge.history().length,n=edits();let i=0
 while(things.reach(...shot,4)?.kind==='timber'&&i<99){things.land(o,things.hit('pick'),true);i++;frame(.1)}
 assert.equal(i,Math.ceil(68*8/20-1e-6),'a log 68 cm thick');assert.equal(edits(),n+1)
 game.forge.undo('remove');frame(.1);assert.equal(things.reach(...shot,4)?.kind,'timber')
}
console.log('Trees, stumps, a bush, a rock and a built log gave way to tools never made for them')
