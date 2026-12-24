// Lamps, benches, bins, hydrants, traffic lights, stalls, planters and parked
// cars in Juniper City: hit, go over, clear away, undo. Solo worlds only.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),{s,at,run,civic,forge,buggy,collapse,local}=lib,city=civic.city,ground=city.grade
const all=()=>{const list=[];for(let j=0;j<city.rows;j++)for(let i=0;i<city.columns;i++)list.push(...city.things(i,j));return list}
const first=all(),names=[,'lamp','bench','stall','bin','hydrant','light','car','planter']
const find=t=>city.things(Math.floor((t.x+.5-city.west)/city.pitch[0]),Math.floor((t.y+.5-city.south)/city.pitch[1])).find(q=>q.x===t.x&&q.y===t.y)
const edits=()=>forge.history().filter(e=>e.op[4]===237)
for(let k=1;k<9;k++)assert(first.some(t=>t.what===k),'no '+names[k])
assert.equal(new Set(first.map(t=>t.x+','+t.y)).size,first.length,'two things share an address')
for(const t of first){assert(t.low>ground-.2&&t.high>t.low&&t.hx>0&&t.hy>0);assert.equal(t.state,-1)}
// Remains lie on the ground, near where the thing stood, whichever way it went.
for(let k=1;k<9;k++)for(let way=0;way<4;way++){
 const t=first.filter(t=>t.what===k)[way+1]
 assert(m.edit(t.x,t.y,way,237))
 const q=find(t);assert.equal(q.state,way)
 assert(q.low>ground-.02&&q.low<ground+.1,names[k]+' floats at '+(q.low-ground))
 assert(q.high<=ground+1.81,names[k]+' still '+(q.high-ground)+' tall')
 assert(Math.hypot(q.cx-t.cx,q.cy-t.cy)<4.5)
 const [dx,dy]=[[1,0],[0,1],[-1,0],[0,-1]][way]
 if(k<7&&k!==3)assert((q.cx-t.x-.5)*dx+(q.cy-t.y-.5)*dy>-.2,names[k]+' fell the wrong way')
 // Only a wreck still blocks the way.
 if(k!==7&&k!==3&&k!==8)assert(m.elevation(q.cx,q.cy)<ground+.3)
 assert(!m.edit(t.x,t.y,way,237),'the same edit twice')
 assert(m.edit(t.x,t.y,4,237));assert(!find(t));assert(!m.edit(t.x,t.y,1,237),'came back')
}
assert.equal(m.edit(9000,9000,1,237),0)
forge.resetExperiment()
assert(find(first[0]).state<0,'replay kept something broken')
// Pickaxe and axe, from the pavement.
const strike=(tool,from,dir)=>{const o=collapse.aim(from,dir,kinds.tools[tool].reach);return !!o&&collapse.strike(o,things.hit(tool))}
const lone=k=>first.find(t=>t.what===k&&m.metroLotAt(t.cx,t.cy-t.hy-1.7)<0&&!first.some(q=>q!==t&&Math.hypot(q.cx-t.cx,q.cy-t.cy)<3.4))
for(const [k,blows,tool] of [[1,3,'pick'],[2,2,'axe'],[4,1,'pick'],[5,2,'pick'],[6,3,'pick'],[7,4,'pick'],[8,3,'pick']]){
 const t=k===7?first.find(t=>t.what===7&&city.mesh.metroLotAt(t.cx,t.cy)<0):lone(k)
 const [x,y]=[t.x,t.y],foot=new Float32Array(m.memory.buffer,m.metroFoot(x,y),2),fx=foot[0],fy=foot[1]
 at(fx,fy-t.hy-1.6,0,ground)
 const from=[fx,fy-t.hy-1.6,ground+Math.min(1.2,(t.high-ground)*.6)],n=edits().length
 for(let i=0;i<blows;i++){assert.equal(edits().length,n,names[k]+' too soon');s.time+=.5;assert(strike(tool,from,[0,1,0]),names[k]+' missed')}
 assert.equal(edits().length,n+1,names[k]+' stands')
 const op=edits().at(-1).op;assert.deepEqual(op.slice(1,3),[x,y]);assert(op[3]>=0&&op[3]<4);assert(JSON.stringify(op).length<70)
 assert(!strike(tool,from,[0,-1,0])||k===7)
}
// Nothing falls into a building.
for(const t of first.filter(t=>t.what===1).slice(0,400)){
 const q={...t},n=edits().length
 if(n>40)break
 assert(collapse.strike({thing:q,point:[t.cx,t.cy,ground+1],dir:[.3,.9]},things.hit('pick',9),true))
 const r=find(t);assert(m.metroLotAt(r.cx+r.hx-.1,r.cy+r.hy-.1)<0&&m.metroLotAt(r.cx-r.hx+.1,r.cy-r.hy+.1)<0,'a lamp in a wall')
}
// A replay gives the same street.
const kept=all().filter(t=>t.state>=0).length;forge.resetExperiment()
assert.equal(all().filter(t=>t.state>=0).length,kept);assert(kept>20)
// A suit dive clears a ring, not the block.
const bench=lone(2);at(bench.cx,bench.cy-1.5,0,ground)
const sum=edits().length;collapse.slam(bench.cx,bench.cy-1.5,ground,240)
assert(edits().length>sum&&edits().length<=sum+14&&!(find(bench)?.state<0),'the bench survived a dive')
// Vehicles: a lamp is a post the body meets, and it goes over with the usual
// edit. Benches go down in front of a truck at speed. Slow bumps do nothing.
const lamp=first.filter(t=>t.what===1).at(-30),footOf=t=>[...new Float32Array(m.memory.buffer,m.metroFoot(t.x,t.y),2)],[lx,ly]=footOf(lamp)
at(lx,ly-4,0,ground)
const stem=q=>collapse.posts(q,lx,ly-3,5).find(o=>Math.hypot(o.x-lx,o.y-ly)<.1)
assert(stem(s).r<.2&&stem(s).h>5&&stem(s).give.force>5e4);assert.equal(stem({}).give,null,'a passenger car of someone else')
assert(stem(s).give.fall(0,1));assert.equal(find(lamp).state>=0,true);assert(!stem(s),'and is out of the way')
const seat=first.filter(t=>t.what===2).at(-30),[bx,by]=footOf(seat)
at(bx,by-4,0,ground)
assert.equal(collapse.plow(s,bx,by-3,0,1,2.8,1.36,0,1,2,3100),0)
assert(collapse.plow(s,bx,by-3,0,1,2.8,1.36,0,1,20,3100)>0);assert.equal(find(seat).state>=0,true)
// A broken lamp's light goes out, at the place where the shader looks for it.
{
 const {columns,rows,pitch:[px,py],west,south}=city,out=new Uint16Array(m.memory.buffer,m.metroLampsOut(),columns*rows),dark=new Set()
 for(const t of first.filter(t=>t.what===1&&!(find(t)?.state<0))){
  const [x,y]=[t.x+.5-west,t.y+.5-south],i=Math.floor(x/px),j=Math.floor(y/py),u=x-i*px,v=y-j*py
  const alongStreet=Math.min(v,py-v)<7,bit=alongStreet?(v>py/2?5:0)+Math.floor(u/px*5):10+(u>px/2?3:0)+Math.floor(v/py*3)
  assert(out[i+j*columns]>>bit&1,'a pool of light stayed on')
  dark.add([i,j,bit].join())
 }
 assert(dark.size>20)
 assert.equal(out.reduce((n,v)=>n+v.toString(2).replaceAll('0','').length,0),dark.size)
}
// The save file takes these entries, and nothing out of range.
const vault=read('public/world-vault.js','utf8');assert(vault.includes('if(m===237)return z>=0&&z<=4&&Number.isInteger(z)'))
// Rooms keep their streets.
assert(read('public/forge.js','utf8').includes("if(!m||shared)return false\n  if(m.metroRoom()<1)"))
console.log(first.length+' street things. Falling, clearing, tools, dives, vehicles and undo checked.')
