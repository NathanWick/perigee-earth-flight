// The river between two dams is one body of water. The upper dam cuts it off,
// its emptying edge goes on downstream, and what is left gathers against the
// lower dam: no water is lost, and none is left standing in a wall.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const X=-4555863,Y=3109109
const run=s=>{for(let i=0;i<s*10;i++)m.flowStep(.1)}
const fresh=()=>{m.resetWorld();m.worldStreams(1);m.liveFlow(1);m.riverView(X,Y,4000)}
const depth=(x,y)=>m.waterDepth(X+x,Y+y)
// The deepest line of this river, which has hardly any slope.
fresh();const middle={}
for(let y=0;y>=-900;y-=20){let best=0;for(let x=-400;x<=400;x+=5)if(depth(x,y)>best){best=depth(x,y);middle[y]=x}}
let edits=[]
const dam=y=>{for(let r=0;r<2;r++)for(let k=-5;k<=5;k++){const e=[X+middle[y]+k*45,Y+y,-45,45];edits.push(e);m.edit(...e)}}
const level=y=>depth(middle[y],y)>.01?m.terrainLevel(X+middle[y],Y+y):null
const between=far=>{const out=[];for(let y=-60;y>=-far+60;y-=20)if(depth(middle[y],y)>.01)out.push(level(y));return out}
const amount=far=>{let sum=0;for(let y=-50;y>-far+50;y-=10)for(let x=-300;x<=300;x+=10)sum+=depth(middle[Math.round(y/20)*20]+x,y);return sum}
const spread=a=>Math.max(...a)-Math.min(...a)
const river=level(-300)

for(const far of [400,600]){
 edits=[];fresh();dam(0);run(20);dam(-far)
 run(.3);const start=amount(far)
 // While the edge is on its way, the water ahead of it is still the river.
 if(far>400){run(5);assert(Math.abs(level(-far+80)-river)<.3,far+': the lower end waits for the edge')}
 run(50);const rest=amount(far),pool=between(far)
 assert(pool.length>far/20-12,far+': the stretch holds water along its whole length')
 assert(spread(pool)<.05,far+' m apart: one level, found '+pool.map(v=>v.toFixed(1)))
 assert(pool[0]<river-.5&&pool[0]>river-3,far+': lower than the river was, not empty')
 assert(Math.abs(rest-start)<start*.08,far+` m apart: ${start.toFixed(0)} before, ${rest.toFixed(0)} after`)
 run(60);assert(Math.abs(amount(far)-rest)<rest*.01,far+': and there it stays')

 // Saved and loaded, as the page does it.
 const seen=between(far),blocks=[]
 for(let k=0;k<8;k++){const n=m.saveWater(k);blocks.push(new Uint8Array(m.memory.buffer,m.waterPort(),n*32).slice())}
 m.resetWorld();m.worldStreams(1);m.liveFlow(0);for(const e of edits)m.edit(...e);m.liveFlow(1)
 for(let k=0;k<8;k++){new Uint8Array(m.memory.buffer,m.waterPort(),blocks[k].length).set(blocks[k]);assert(m.loadWater(k,blocks[k].length/32))}
 m.loadWater(8,0)
 for(const wait of [0,10]){
  run(wait);const now=between(far)
  assert.equal(now.length,seen.length);assert(now.every((v,i)=>Math.abs(v-seen[i])<.05),far+': a saved world keeps it, found '+now.map(v=>v.toFixed(1)))
 }

 // The upper dam spills in the end. Then the stretch fills like any pool.
 run(330);const full=between(far)
 assert(spread(full)<.3,far+': one level while it fills, found '+full.map(v=>v.toFixed(1)))
 assert(full[0]>river+4,far+': up to the top of the lower dam')
}
console.log('Water between two dams gathers against the lower one, and stays there in a saved world')

// A third dam in the middle parts that water and takes none of it.
edits=[];fresh();dam(0);run(20);dam(-800);run(60);const whole=amount(800);dam(-400);run(1)
assert(Math.abs(level(-300)-level(-500))<.6,'both parts stand where they stood')
run(30);assert(amount(400)>whole*.3,'the upper part keeps its water')
console.log('A third dam parts it')

// The other way round: a dam above a full pool takes nothing away from it.
fresh();dam(-400);run(120);const pool=level(-300);assert(pool>river+2)
dam(0);run(40)
assert(Math.abs(level(-300)-pool)<.6,`a pool that is cut off keeps its level: ${pool} then ${level(-300)}`)
console.log('A dam above a pool leaves it standing')
