// The town of a simulation (scene.town): the ground is levelled for it, rivers
// run where the plan says, a wave brings down what stands near, and the land is
// as it was once the plan is gone. Also what a game built, which stands in the
// light like a house, and people who keep still at a table.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256),parts=new Int32Array(m.memory.buffer,m.casterParts(),21)
const X=4000,Y=-3000
globalThis.alpine={hydro:()=>m};globalThis.s={time:0}
Function(readFileSync(new URL('../public/shockwave.js',import.meta.url),'utf8')+';globalThis.shockwave??=shockwave')()
Function(readFileSync(new URL('../public/townsite.js',import.meta.url),'utf8'))()
let time=1
const frame=(x=X,y=Y,soft=0)=>{
 c.set([x,y,1.72,time+=.2,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[128]=soft?0:1
 c[20]=c[131]=1;c[21]=m.elevation(x,y);c[22]=1.72;c.set([1,-.6,0,.8,1,1,-.6,0,.8,0],170)
 return m.prepareFrame(1280,720,2,0)
}
const spots=[[0,0],[37,-20],[-300,140],[900,60],[1500,-900]].map(([a,b])=>[X+a,Y+b])
const before=spots.map(p=>m.terrainLevel(...p))
const plan={reach:700,blend:300,level:6,turn:10,block:[62,40],lane:4.4,seed:7,grip:21,rivers:[[[-200,-900,20],[-180,900,24]]],roads:[[[-600,0,6],[600,20,6]]],clear:[[0,0,16]]}
const houses=townsite.open(plan,[X,Y])
assert(houses>800&&houses<20000,houses+' houses stand')
for(const [a,b] of [[0,0],[300,90],[420,-300]])assert(Math.abs(m.terrainLevel(X+a,Y+b)-6)<.01,'the streets are level')
assert(m.terrainLevel(X-190,Y+200)<.2&&m.waterDepth(X-190,Y+200)>.5,'the river runs through')
assert.equal(m.quarterBank(X-190,Y+200)<0,true);assert(m.quarterBank(X,Y)>100)
assert(Math.abs(m.terrainLevel(...spots[4])-before[4])<.01,'far away the land stays')
// A wave passes: houses near the burst fall when it gets there, not earlier.
for(let i=0;i<6;i++)frame()
const casters=()=>{for(let i=0;i<8;i++)frame();return parts[4]}
const whole=casters();assert(whole>1000,'houses throw shadows')
shockwave.add({x:X+1500,y:Y,r:200,burst:300});townsite.step();assert(townsite.falls(200,21)>1000)
const near=townsite.live;assert.equal(near.wave.ruin,townsite.falls(200,21))
assert(Math.abs(shockwave.peak(200,near.wave.ruin)-21)<.5,'they stand where the wind is weaker')
townsite.burn(.5,10);s.time=5;townsite.step();assert(Math.abs(near.burnt-.25)<1e-6,'the fire takes its time');s.time=60;townsite.step();assert.equal(near.burnt,.5)
// What a game built casts a shadow, and moving it moves the shadow.
const rows=new Float32Array(m.memory.buffer,m.pieceRows(),1+22*4),z=m.elevation(X,Y)
const wall=x=>rows.set([1,16,x,Y+3,z+1,1,0,0,0,-1,0,1,0x888888,0,1,.1,1,1,.2,0,0,0]);rows[0]=0
for(let i=0;i<4;i++)frame();const empty=parts[16];wall(X+2);for(let i=0;i<4;i++)frame()
assert.equal(parts[16]-empty,36,'a wall of a game stands in the light');let stamp=parts[17]
for(let i=0;i<4;i++)frame();assert.equal(parts[17],stamp,'nothing is collected again while it stands still')
wall(X+2.5);for(let i=0;i<4;i++)frame();assert.notEqual(parts[17],stamp);rows[0]=0
townsite.close();assert.equal(townsite.live,null)
spots.forEach((p,i)=>assert(Math.abs(m.terrainLevel(...p)-before[i])<1e-4,'the land is as it was'))
frame();frame(X,Y,1)
console.log('Town of a simulation passed:',houses,'houses')
