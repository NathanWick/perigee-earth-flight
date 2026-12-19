// Run the actual game frame, collision queries, water, save and edit journal.
import assert from 'node:assert/strict'
import {game,frame,stems,restore,wasm,data} from './timber-fixture.mjs'
const pose=i=>Array.from(stems.slice(16*i,16*i+6))
const advance=seconds=>{for(let i=0;i<seconds*30;i++)frame(1/30)}
const journal=()=>JSON.parse(data.get('pg10:solo'))
const address=id=>[parseInt(id.slice(0,8),16)&0x7fffffff,parseInt(id.slice(8,16),16)|0]
function log(x,y,z){
 assert(game.forge.campEdit(0,0,[4,0,300,18,0x925638,x*1000,Math.round(y*1000),Math.round(z*1000),0,0,0],234))
 return address(journal().at(-1)[0])
}
function join(a,b){
 assert(game.forge.campEdit(...a,[0,...b,0,0,0,0,0,0],234))
}
function reset(d=new Map()){wasm.resetWorld();restore(d)}
const y=-32.32
game.at(0,y-3)
const a=log(0,y,6),b=log(0,y+.36,6)
join(a,b)
advance(.3)
assert(pose(0)[2]<5.9&&pose(0)[2]>5)
game.kit.flush()
const saved=new Map(data)
log(4,y,1)
advance(2)
assert(Math.abs(pose(0)[2]-.18)<.005)
reset(saved)
game.at(0,y-3)
assert(pose(0)[2]>5)
advance(2)
assert(Math.abs(pose(0)[2]-.18)<.005)
assert(Math.abs(pose(1)[1]-pose(0)[1]-.36)<.001)
console.log('A suspended pair falls through multiple frames, other edits, save and reload')
reset()
game.at(0,y-3)
const base=log(0,y,.18)
log(0,y,.54);log(0,y,.90);advance(1)
assert(game.forge.campEdit(...base,[0],235))
advance(2)
assert(Math.abs(pose(0)[2]-.18)<.01&&Math.abs(pose(1)[2]-.54)<.01)
console.log('Removing the lowest support wakes the full stack')
for(const count of [2,3]){
 reset()
 const x=-3600
 game.at(x,-3)
 let prev
 for(let i=0;i<count;i++){
  const id=log(x,.36*i,18.2)
  if(prev)join(prev,id)
  prev=id
 }
 advance(2.5)
 assert(journal().some(op=>op[4]===234&&op[3][0]===13),'No floating handoff '+pose(0))
 const drift=n=>{for(let i=0;i<n*120;i++){game.step();if(i%4===0)frame(.03)}}
 drift(1)
 const mid=()=>[(pose(0)[0]+pose(0)[3])/2,pose(0)[1]+(count-1)*.18]
 const [u,v]=mid(),initial=pose(0)[2]
 game.at(u,v);game.s.feet=initial+.18;game.s.swim=true;game.s.dive=0
 drift(3)
 frame(.01)
 const row=pose(0),[e,n]=game.local()
 console.log(count,'logs',initial,'to',row[2],'movement',n-v,'feet',game.s.feet)
 assert(!game.s.swim&&Math.abs(game.s.feet-row[2]-.18)<.04)
 assert(n<v-1&&Math.hypot(e-mid()[0],n-mid()[1])<.2)
 assert(row[2]<initial&&row[2]>16.72)
 assert(Math.abs(pose(count-1)[1]-row[1]-.36*(count-1))<.001)
 game.kit.flush()
 reset(new Map(data));game.at(e,n);frame(.02)
 assert(Math.hypot(...pose(0).map((a,i)=>a-row[i]))<.04)
}
console.log('Bound log rafts float, settle under rider load, drift and reload')
