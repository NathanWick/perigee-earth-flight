// Water that looks like water (public/waves.js): what the engine tells the
// shaders about it, and the marks that hulls and swimmers leave.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const {default:_}=await import('../public/waves.js'),w=globalThis.waves
// -- the ground tells water from land ----------------------------------------
const c=new Float32Array(m.memory.buffer,m.config(),256),R=6371000,RAD=Math.PI/180
m.worldStreams(1);m.resetWorld();m.liveFlow(1)
function codes(x,y,h){
 c.set([x,y,h,0,0,-1,1.19,1,0,0,0,.5,.866,0,.866,-.5,0]);c[20]=c[128]=c[131]=1;c[21]=0;c[22]=h
 m.render(660,382,2,0)
 const at=new Int32Array(m.memory.buffer,m.batches(),12),n=m.last()?m.last()-m.first():at[3],first=m.last()?m.first():at[2]
 const v=new Uint32Array(m.memory.buffer,m.geometry()+16*first,4*n),tally={sea:0,inland:0,shores:new Set}
 for(let k=3;k<v.length;k+=4){
  const a=v[k]>>>24
  if(a>=2&&a<=42){tally.sea++;tally.shores.add(a)}else if(a>=44&&a<=60)tally.inland++
 }
 return {...tally,all:n}
}
const sea=(()=>{for(let x=-2e6;x>-9e6;x-=1e5)if(m.survey?.(x,0)<.01||m.waterDepth(x,0)>9)return x})()
assert(sea,'there is an ocean to the west')
const open=codes(sea,0,120)
assert(open.sea>open.all*.6,'the open sea says that it is sea: '+JSON.stringify(open))
assert.equal(open.inland,0)
const river=codes(-3598,-24,60)
assert(river.inland>20,'a river says that it lies in the land')
assert.equal(river.sea,0)
// A wave under way must not turn the open sea into a beach.
assert.equal(m.startSurge(sea,60,3,1,0,1),1);for(let i=0;i<20;i++)m.flowStep(.25)
const surge=codes(sea,0,120)
assert(surge.sea>surge.all*.6)
assert(!surge.shores.has(2)&&!surge.shores.has(3),'no shore on the open sea in a tsunami')
// -- wakes -------------------------------------------------------------------
const ship={long:45,wide:12,yaw:0,go:[6,0]}
let t=100
for(let i=0;i<100;i++){t+=.1;w.stir('ark',{...ship,x:i*.6,y:0});w.follow(t)}
const ark=w.movers.get('ark')
assert(ark.trail.length>3&&ark.trail.length<=41)
const marks=w.corners(-200,-200,400,t)
assert(marks.length>100&&marks.length%8===0&&marks.every(Number.isFinite))
// Behind the ship and beside it, never far ahead of it.
const xs=marks.filter((_,i)=>i%8===0).map(v=>v*400-200)
assert(Math.max(...xs)<ark.x+45+12&&Math.min(...xs)<ark.x-45)
const kept=JSON.stringify(ark.trail);w.follow(t);assert.equal(JSON.stringify(ark.trail),kept,'a paused game keeps its wakes')
// Once it is gone its wake fades, and then costs nothing.
ark.fresh=false
for(let i=0;i<280;i++)w.follow(t+=.1)
assert.equal(w.movers.size,0)
w.stir('raft',{x:0,y:0,yaw:1,long:2,wide:1,go:[0,0]});w.follow(t+=.1)
assert.equal(w.movers.get('raft').trail.length,0,'a hull that lies still has no wake')
assert(w.corners(-50,-50,100,t).length>0,'but water plays about it')
// -- the parts fit together --------------------------------------------------
const alpine=read('public/alpine.js','utf8'),page=read('source/shell.html','utf8')
assert(page.indexOf('waves.js')>0&&page.indexOf('src="./waves.js')<page.indexOf('src="./water-chip.js'))
for(const word of ['seaAt(','seaLit(','swell.draw('])assert(alpine.includes(word))
console.log('Sea, rivers and a tsunami are told apart; wakes follow, wait and fade')
