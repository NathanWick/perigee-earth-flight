// The level of detail on the event cards: what the engine says it drew, and
// that the cards repeat it instead of guessing from the distance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
c[20]=c[131]=1;c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
let clock=40
function frame(x,y,h=1.72){
 clock+=1/60
 c.set([x,y,h,clock,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[128]=1;c[21]=m.walkHeight(x,y);c[22]=h
 m.prepareFrame(960,540,2,0)
 for(let j=0;j<10;j++)m.visualPass(j)
 m.finishFrame()
}
const grain=(x,y)=>[...new Float32Array(m.memory.buffer,m.groundGrain(x,y),3)]
frame(0,0)
const steps=[10,100,1000,8000].map(d=>grain(d,0)[0])
assert(steps.every((v,i)=>v>0&&(!i||v>steps[i-1])),'the ground is drawn coarser farther away: '+steps)
assert(steps.every(v=>Number.isInteger(Math.log2(v))))
assert.equal(grain(1e5,0)[0],0,'no ground is drawn 100 km away')
// It follows the camera and is no property of the place.
const far=grain(6000,0)[0];frame(6000,0);assert(grain(6000,0)[0]<far)
const low=grain(6000,0)[0];frame(6000,0,3000);assert(grain(6000,0)[0]>low,'from high up the ground below is coarser too')
console.log('Ground detail read from the engine passed',steps.join(' '))

let now=1000,fires=[],at={ground:32,water:32,wait:1.2}
const asked=[]
const page={performance:{now:()=>now},s:{h:1.7,time:0,body:0,climate:0},room:'',stormKind:()=>0,stormTiming:()=>null,
 alpine:{hydro:()=>null,local:()=>[0,0],grain:(x,y)=>{asked.push([x,y]);return at}}}
const pulse={every:2.5,behind:0,at:d=>d>5000?4:1}
const root={atmosphere:{time:()=>0,state:()=>({clouds:[]})},wildfire:{active:true,report:()=>fires,pulse},
 eventWatch:{clock:String,listed:()=>[],held:()=>false}}
const atlas=Function('globalThis','eventWatch','atmosphere','wildfire',...Object.keys(page),readFileSync('public/event-atlas.js','utf8')+';return globalThis.eventAtlas')(
 root,root.eventWatch,root.atmosphere,root.wildfire,...Object.values(page))
fires=[{id:1,name:'Fire',burning:3,x:2000,y:0,r:12,size:8,age:5,left:9,wind:[0,0],cast:0}]
atlas.tick(now)
let d=atlas.detail(atlas.events[0])
assert.equal(d.work,'8 m squares, every 2.5 seconds')
assert.equal(d.drawn,'Out of view, or too small to see')
assert.equal(d.farther,'1 km: every second. 10 km: every 4 seconds. 100 km: every 4 seconds')
// What was drawn is what the picture reported, and it runs out by itself.
atlas.drew('wildfire',{flames:1,puffs:1200});assert.equal(atlas.detail(atlas.events[0]).drawn,'1 flame, 1200 soft puffs')
for(let i=0;i<25;i++)atlas.tick(now)
assert.match(atlas.detail(atlas.events[0]).drawn,/^Out of view/)
// Two bombs add up. One frame of one bomb never counts twice.
const bomb={id:'strikes',kind:'strike 2',x:0,y:0},a={},b={}
for(let i=0;i<3;i++){atlas.drew('strikes',{pixels:900,steps:72},a);atlas.drew('strikes',{pixels:100,steps:72},b)}
assert.equal(atlas.detail(bomb).drawn,'1,000 pixels, 72 steps deep')
const river={id:'rivers',kind:'water 10',x:300,y:40}
assert.equal(atlas.detail(river).drawn,'32 m squares, every 1.2 seconds')
assert(asked.some(([x,y])=>x===300&&y===40))
at={ground:0,water:0,wait:0};assert.equal(atlas.detail(river).drawn,'Not drawn from here')
at=null;assert.equal(atlas.detail(river).drawn,'','an older engine claims nothing')
console.log('Event detail on the cards passed')
