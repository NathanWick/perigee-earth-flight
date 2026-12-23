// Blasts, fires and storms stay visible in God mode from the ground to space.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=f=>readFileSync(f,'utf8'),R=6371000
const g={worldEvents:{soft:false,blasts:()=>[]},wildfire:{spots:()=>[]}}
const atmosphere={geographic:(x,y)=>[.6+y/R,-2+x/(R*Math.cos(.6))]}
g.atmosphere=atmosphere
const alpine={hydro:()=>({terrainLevel:()=>200})}
const blastModel={shape:()=>({pulse:1,heat:.5,rise:6000,ball:900,cap:3000,fade:1})}
const haboobPath={spent:()=>0},world={}
const far=Function('globalThis','atmosphere','alpine','blastModel','haboobPath','s','stormKind','stormLevel',read('public/far-effects.js')+';return globalThis.farEffects')(
 g,atmosphere,alpine,blastModel,haboobPath,world,()=>world.kind,()=>3)
// East, north and up stay square to each other near and far.
for(const h of [500,3000,9000,400000])for(const [x,y] of [[0,0],[90000,-40000],[1.2e6,9e5]]){
 const m=far.frame({lat:.6,lon:-2,h},x,y),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(h>6800||Math.hypot(x,y)>7000||x===0)assert(Math.abs(dot(m[i],m[j])-(i===j))<1e-6,`frame at ${h}`)
}
// Who sees the globe version.
const basis=[[1,0,0],[0,1,0],[0,0,-1]]
assert(far.seen({basis,godSurvey:true,mirror:true})&&far.seen({basis}))
assert(!far.seen({basis,mirror:true})&&!far.seen({basis,body:1,godSurvey:true})&&!far.seen({basis,mapPose:true}))
// Fireballs and falling asteroids keep a least size in pixels.
const cast=[{x:0,y:0,z:200,r:300,kind:2,time:20},{x:0,y:0,z:200,r:80,kind:1,time:-3,direction:[0,0,1],range:9000}]
const lights=far.beacons({},cast)
assert.equal(lights.length,2)
assert(lights.every(v=>v.length===8&&v.every(Number.isFinite)&&v[7]>=3))
assert.equal(lights[1][2],9200)
// Fires melt together with distance and never grow brighter than one light.
g.wildfire.spots=()=>Array.from({length:48},(_,i)=>[i%8*70,(i>>3)*70,210,30,1])
const near=far.flames({sun:[0,0,.5]},.5),space=far.flames({sun:[0,0,.5]},2000)
assert(near.length>20&&space.length===1&&space[0][4]<=1)
assert(space[0][0]>0&&space[0][0]<490)
// A dust front and a funnel come as cards where the storm is.
const cards=()=>{const out=[];far.storms((...a)=>out.push(a));return out}
assert.equal(cards().length,0)
world.kind=5;world.eventStorm={kind:5,power:5,u:1000,v:2000,dir:0,wall:-50}
let list=cards()
assert(list.length>30&&list.every(c=>c[0]==='dust'&&Math.abs(c[1]-1000)<2200&&Math.abs(c[2]-2000)<800&&c[5]>0))
world.kind=6;world.eventStorm={power:5,u:-500,v:900}
list=cards()
assert(list.length&&list.every(c=>c[0]==='tornado'&&c[1]===-500&&c[2]===900))
assert(list.at(-1)[3]>list[0][3],'a funnel stands up')
// The real cloud layer: the Clouds button hides weather, never smoke, and an
// event keeps a least size far out.
const text=read('public/atmosphere.js')
assert(/wet&&\(p\.noClouds/.test(text)&&/p\.noClouds&&!god/.test(text))
assert(/Math\.max\(least,r\*k\)/.test(text)&&/wet\?0:speck/.test(text))
// The nearest puff of a sheet decides what the sheet hides behind.
assert(/inverse=Math\.max\(layers/.test(text))
const scene=read('public/scene.js'),shell=read('source/shell.html')
assert(scene.indexOf('farEffects.pass')>scene.indexOf('atmosphere?.layer?.(p,width'),'no cloud deck covers a blast')
assert(shell.indexOf('./puffs.js')<shell.indexOf('./far-effects.js')&&shell.indexOf('./far-effects.js')<shell.indexOf('./alpine.js'))
assert(/volume\?9000:1200\)&&params\[134\]==6/.test(read('source/earth.cpp')),'a funnel does not end at 1200 m')
console.log('Effects stay visible from the ground to space')
