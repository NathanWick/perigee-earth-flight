// Vehicles must keep their whole body out of trees, tall stones, block
// walls and the village. Drive the shipping suspension over the real engine and measure
// how far anything solid reaches inside the hull.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {game,wasm} from './timber-fixture.mjs'
const {s,buggy}=game,ground=(x,y)=>wasm.terrainLevel(x,y),wheeled=['truck','roadster','tractor','front']
const upright=(x,y)=>{const v=new Float32Array(wasm.memory.buffer,wasm.contactSites(x,y,1))
 return Array.from({length:v[0]},(_,i)=>{const [type,,,x,y,z,h,r]=v.subarray(1+8*i,9+8*i);return {type,x,y,z,h,r}})}
function go(x,y,yaw,kind,speed=0){
 delete s.rover;game.at(x,y)
 Object.assign(s,{yaw,feet:ground(x,y),jump:0,v:0,east:0,north:0,falling:false,swim:false});game.frame(0)
 buggy.toggle(kind)
 if(!s.rover)return false
 s.east=speed*Math.sin(yaw);s.north=speed*Math.cos(yaw);s.v=speed
 return true
}
const tick=input=>{s.time+=1/120;buggy.drive(s,1/120,input)}
// Depth of the deepest trunk inside the body.
function pierced(){
 const h=buggy.hull(s);let depth=0
 for(const o of upright(...game.local())){
  if(o.type)continue
  const [f,l]=h.local(o.x,o.y),r=o.r
  const a=Math.max(0,Math.abs(f)-h.length),b=Math.max(0,Math.abs(l)-h.width)
  depth=Math.max(depth,a||b?r-Math.hypot(a,b):r+Math.min(h.length-Math.abs(f),h.width-Math.abs(l)))
 }
 return depth
}
// The same for blocks and village joinery, above what a wheel can climb.
function buried(){
 const h=buggy.hull(s),z=s.rover.z;let depth=0
 for(let f=-h.length;f<=h.length;f+=.2)for(let l=-h.width;l<=h.width;l+=.17){
  const u=h.x+f*h.sin+l*h.cos,v=h.y+f*h.cos-l*h.sin
  for(let w=h.bottom(f,l)+.6;w<h.top(f,l)-.1;w+=.2)if(wasm.torchSolid(u,v,w))
   depth=Math.max(depth,Math.min(h.length-Math.abs(f),h.width-Math.abs(l)))
 }
 return depth
}
// How far the top of a natural stone comes up through the floor.
function floored(){
 const h=buggy.hull(s);let depth=0
 for(const o of upright(...game.local()))if(o.type>1){
  const [f,l]=h.local(o.x,o.y)
  if(Math.abs(f)<h.length&&Math.abs(l)<h.width)depth=Math.max(depth,o.z+o.h-h.bottom(f,l))
 }
 return depth
}
// Aim every part of the bumper at a trunk, then drive over the largest stones.
const found={tree:[],stone:[]}
for(let x=-600;x<900&&(found.tree.length<3||found.stone.length<3);x+=20)for(let y=-3800;y<-3100;y+=20)for(const o of upright(x,y)){
 const list=o.type===0&&o.h>6?found.tree:o.type>1&&o.h>.65?found.stone:null
 if(!list||list.length>2||list.some(p=>Math.hypot(p.x-o.x,p.y-o.y)<30))continue
 if(Math.abs(ground(o.x,o.y-9)-o.z)>1||wasm.waterDepth(o.x,o.y-9)>0)continue
 if(upright(o.x,o.y-9).some(p=>(p.type===0||p.h>.4)&&Math.abs(p.x-o.x)<3&&Math.abs(p.y-o.y+9)<5))continue
 list.push(o)
}
assert(found.tree.length&&found.stone.length,'something to hit')
{
 const name='tree',list=found.tree
 for(const o of list)for(const kind of wheeled)for(const [side,speed] of [[0,0],[1,14],[-1.2,30]]){
  // Tractors take trees down. Leave the first one standing for later.
  if(o===list[0]&&(kind==='tractor'||kind==='front'))continue
  if(!go(o.x+side,o.y-9,0,kind,speed))continue
  let worst=0
  for(let i=0;i<260;i++){tick({forward:1});worst=Math.max(worst,pierced())}
  assert(worst<.12,`${kind} at ${speed} m/s, ${side} m off a ${name}: ${worst.toFixed(2)} m inside`)
  // A tractor leans on a trunk until it goes over. Everything else stops.
  if(!side&&!s.rover.tractor)assert(game.local()[1]<o.y-1.5,kind+' is stopped by the '+name)
 }
 // Someone who saved inside one can still back out.
 const [o]=list
 go(o.x,o.y-9,0,'truck');setPlace(o.x,o.y-2.6)
 for(let i=0;i<240;i++)tick({forward:-1})
 assert(game.local()[1]<o.y-4,'reverses out of a '+name)
}
for(const o of found.stone)for(const kind of wheeled)for(const speed of [0,12]){
 if(!go(o.x+.2,o.y-9,0,kind,speed))continue
 let worst=0
 for(let i=0;i<300;i++){
  tick({forward:speed?0:.4});worst=Math.max(worst,floored())
  assert(!s.rover.toppled,kind+' stays upright over a stone')
 }
 assert(worst<.1,`${kind} at ${speed} m/s over a stone: ${worst.toFixed(2)} m through the floor`)
}
function setPlace(x,y){const b=s.rover;game.at(x,y);s.rover=b;b.z=s.feet=ground(x,y);b.near=null;s.east=s.north=s.v=0}

// A block wall four high, head on and at a slant. A single block is a step.
const X=-4000,Y=-165
const pile=(x,y,n)=>{const z=Math.floor(ground(x+.5,y+.5));for(let k=0;k<n;k++)wasm.edit(x,y,z+k,3)}
for(let i=-14;i<=14;i++)pile(X+i,Y+15,4)
for(const kind of wheeled)for(const [yaw,speed] of [[0,0],[0,30],[.6,0],[.6,25]]){
 assert(go(X-(yaw?6:0),Y,yaw,kind,speed),game.notice)
 let worst=0,most=-1e9
 for(let i=0;i<420;i++){tick({forward:1});worst=Math.max(worst,buried());most=Math.max(most,game.local()[1])}
 assert(worst<.36,`${kind} at ${speed} m/s and ${yaw} into a wall: ${worst.toFixed(2)} m inside`)
 assert(game.local()[1]<Y+14||yaw,kind+' stays on its side of the wall')
 if(!yaw)assert(most>Y+11.5&&game.local()[1]>Y+8,kind+' reaches the wall and bounces back a little')
}
for(let i=-6;i<=6;i++)pile(X+100+i,Y+13,1)
go(X+100,Y,0,'truck');for(let i=0;i<480;i++)tick({forward:1})
assert(game.local()[1]>Y+16,'one block is still a step the truck can climb')

// Village walls and veranda posts are finite members, not blocks.
for(const kind of wheeled)for(const [x,speed] of [[-14,0],[-14,25],[-11,12]]){
 if(!go(x,8,0,kind,speed))continue
 let worst=0
 for(let i=0;i<300;i++){tick({forward:1});worst=Math.max(worst,buried())}
 assert(worst<.36,`${kind} into the village at ${speed} m/s: ${worst.toFixed(2)} m inside`)
}
// The chase camera backs up to a trunk and stops in front of it.
{
 const [o]=found.tree,off=[0,-10,1]
 go(o.x,o.y+9.5,0,'truck')
 const k=buggy.sight(o.x,o.y+9.5,ground(o.x,o.y)+1.9,off,1)
 const [x,y]=[o.x+off[0]*k,o.y+9.5+off[1]*k]
 assert(Math.hypot(x-o.x,y-o.y)>o.r+.25&&k>.5,'the camera stays out of the trunk '+k)
}
// Dense woodland is the worst case for the search around a vehicle.
{
 const [o]=found.tree
 const cost=[]
 for(let k=0;k<5;k++){go(o.x+3,o.y-9,k,'truck');const t=performance.now();for(let i=0;i<240;i++)tick({forward:.5,side:1});cost.push((performance.now()-t)/240)}
 const ms=cost.sort((a,b)=>a-b)[2]
 assert(ms<.6,'a physics step in woodland costs '+ms)
 console.log('Trees, stones, block walls, steps, village, camera and cost passed',{driveMs:ms.toFixed(3)})
}
// The concrete rail keeps a truck on a bridge, wrecked or not.
{
 const data=readFileSync('public/interstates.bin');new Uint8Array(wasm.memory.buffer,wasm.highwayData(),data.length).set(data)
 assert(wasm.openHighways(data.length));wasm.worldStreams(1);globalThis.highways={routes:[1]}
 const x=-886684,y=494580,deck=wasm.highwayDeck(x,y),off=(a,b)=>Math.abs(wasm.highwayDeck(a,b)-deck)>30
 for(const [turn,speed] of [[.35,18],[1.2,9],[1.5,24]]){
  delete s.rover;game.at(x,y);Object.assign(s,{yaw:-.0656+turn,feet:deck,jump:0,v:0,east:0,north:0,falling:false,swim:false});game.frame(0)
  buggy.toggle('truck');assert(s.rover&&Math.abs(s.rover.z-deck)<.5,game.notice)
  s.east=speed*Math.sin(s.yaw);s.north=speed*Math.cos(s.yaw);s.v=speed
  for(let i=0;i<600;i++)tick(speed>20?{}:{forward:.3})
  assert(!off(...game.local())&&s.rover.z>deck-1,`over the rail at ${speed} m/s`)
 }
}
