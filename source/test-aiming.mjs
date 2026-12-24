// One rule for what the player is pointing at: the same slip of a thumb stick
// is forgiven for every kind of object, and the choice does not flicker.
import assert from 'node:assert/strict'
import {game,frame,wasm} from './timber-fixture.mjs'
const {aiming}=globalThis
const ray=(yaw=0,tilt=0,mesh)=>aiming.ray(0,0,1.72,yaw,tilt,0,0,mesh)
const post=(x,y,more)=>({key:x+','+y,x,y,z:0,h:3,r:.2,...more})
const pick=(name,list,yaw=0,tilt=0,mesh)=>aiming.pick(name,ray(yaw,tilt,mesh),list)
const {s}=game;s.time=100
let asked=0
const fresh=()=>'q'+asked++

// A hit, a near miss, a clear miss.
const at=deg=>post(3*Math.sin(deg*Math.PI/180),3*Math.cos(deg*Math.PI/180))
assert.equal(aiming.judge(ray(),at(0)).miss,0)
assert(aiming.judge(ray(),at(7)).sure,'three degrees past the edge is a slip')
assert(!aiming.judge(ray(),at(14)),'ten degrees past the edge is not')
// The nearer of two hits, a hit before a nearer miss, a miss before the rest.
assert.equal(pick(fresh(),[post(0,3),post(0,2)]).y,2)
assert.equal(pick(fresh(),[post(0,3.4),post(.4,1.4)]).y,3.4)
assert.equal(pick(fresh(),[post(.45,3),post(-1,.6,{facing:.3})]).y,3)
assert.equal(pick(fresh(),[post(-1.4,1,{facing:.3})]).aim.sure,false)
assert.equal(pick(fresh(),[post(-1.4,1)]),null)
// Low things: the ground just in front of them means them.
const stone={key:'stone',ball:[0,2.2,.1,.12],foot:0}
assert(pick(fresh(),[stone],0,Math.atan2(1.72,1.75)).aim.sure)
assert.equal(pick(fresh(),[{...stone,foot:null}],0,Math.atan2(1.72,1.4)),null)
// Every shape in things.js, and its nearest place.
const box={key:'box',hull:aiming.box(0,4,1,2,0,1.5)}
assert(Math.abs(aiming.judge(ray(0,.2),box).d-2/Math.cos(.2))<.02)
assert(aiming.judge(ray(0,.1),{bone:[-1,3,1,1,3,2,.1,.2]}).sure)
// Whoever was meant a moment ago keeps the choice through a tremble at the
// border, then lets go of it, and never beats a clean hit.
const pair=[post(-.32,3),post(.32,3)],name=fresh()
let last,swaps=0,loose=0,before
for(let i=0;i<80;i++){
 s.time+=.02
 const yaw=.012*Math.sin(i*2.1),now=pick(name,pair,yaw).key,free=pick(fresh(),pair,yaw).key
 swaps+=last!==undefined&&now!==last;loose+=before!==undefined&&free!==before;last=now;before=free
}
assert.equal(swaps,0);assert(loose>20,'without a memory it would flicker')
assert.notEqual(pick(name,pair,last===pair[0].key?.107:-.107).key,last)
s.time+=1;assert.equal(aiming.recall(name),undefined)
// Nothing is picked through a wall.
const wall={torchSolid:(x,y)=>y>1&&y<1.2}
assert.equal(pick(fresh(),[stone],0,.6,wall),null)
assert(pick(fresh(),[{...stone,open:true}],0,.65,wall))

// The same slip in the real game, for what the engine lists itself.
let seed=7
const dice=()=>(seed=seed*16807%2147483647)/2147483647
const slip=()=>{const a=dice()*6.28;return [Math.cos(a)*.055,Math.sin(a)*.055]}
const score={tree:[0,0],rock:[0,0]}
for(let i=0;i<2500&&(score.tree[1]<150||score.rock[1]<150);i++){
 const X=600+(dice()-.5)*300,Y=-180+(dice()-.5)*300
 const v=Array.from(new Float32Array(wasm.memory.buffer,wasm.brushNear(X,Y),513)),stones=[]
 for(let k=0;k<v[0];k++){const q=v.slice(1+8*k,9+8*k);if(q[7]&&q[6]>.3)stones.push(q)}
 const w=Array.from(new Float32Array(wasm.memory.buffer,wasm.woodNear(X,Y,wasm.elevation(X,Y),0),769)),trees=[]
 for(let k=0;k<w[0];k++){const q=w.slice(1+16*k,17+16*k);if(!q[0]&&q[4]>4)trees.push(q)}
 const go=(kind,x,y,z,d,ok)=>{
  if(score[kind][1]>=150)return
  const a=dice()*6.28,[sx,sy]=slip()
  s.time+=2;game.at(x-d*Math.sin(a),y-d*Math.cos(a))
  const [u,t]=game.local()
  s.yaw=Math.atan2(x-u,y-t)+sx
  s.tilt=Math.atan2(wasm.elevation(u,t)+1.72-z,Math.hypot(x-u,y-t))+sy;s.time+=2;frame(.02)
  score[kind][0]+=!!ok();score[kind][1]++
 }
 if(trees[0]){const [,x,y,z]=trees[0];go('tree',x,y,z+1,2.4,()=>game.kit.target?.contact>0&&Math.hypot(game.kit.target.x-x,game.kit.target.y-y)<.1)}
 if(stones[0]){const [i,j,,x,y,z,size]=stones[0];go('rock',x,y,z+.2*size,2.2,()=>game.kit.siteHint?.i===i&&game.kit.siteHint.j===j)}
}
const share=k=>score[k][0]/score[k][1]
assert(score.tree[1]>100&&score.rock[1]>100,JSON.stringify(score))
assert(share('tree')>=.9&&share('rock')>=.85,JSON.stringify(score))
console.log(`One aiming rule: near misses, no flicker, walls, and ${score.tree.join('/')} trees and ${score.rock.join('/')} rocks hit three degrees off passed`)
