// Solid to liquid to gas and back: one table in public/matter.js says how fast
// snow thaws, ground dries and fire smokes, and the engine reads the same rows.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const code=['climate','matter','layers','atmosphere'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+'\nreturn globalThis'
const hour=3600,day=24*hour
function world(){
 const sky={utc:Date.UTC(2025,6,1),speed:1},g=Function('globalThis','skyTime','skyRules',code)({localStorage:{getItem(){},setItem(){}}},sky,{calm:false})
 return {air:g.atmosphere,matter:g.matter,step(dt){sky.utc+=dt*1000;g.atmosphere.step(dt,null,m)}}
}
const {water,soils,change}=world().matter
// Snow stays in frost and goes faster with every degree.
assert(change.frozen(0)&&!change.frozen(.1))
assert.equal(change.thaw(-20),water.airs);assert(Math.abs(change.thaw(10)-.03002)<1e-9)
// Warm air dries, cold air is slow, and there is no jump between.
let before=change.slow(-30)
for(let t=-30;t<=50;t+=.5){const s=change.slow(t);assert(s<=before+1e-9&&before-s<.13);before=s}
assert.deepEqual([change.slow(0),change.slow(12),change.slow(32)],[3,1,.35])
// A flood on a day of 20 degrees dries at the pace it always had: 20 minutes.
assert(Math.abs(water.shallow*change.slow(20)-1200)<15)
// A fire's smoke grows with what has burnt, up to the strength of the fire.
assert.equal(change.burn(0,3),.2);assert.equal(change.burn(1e9,3),3)
// The engine's ground holds water as the table says. The fixture has one warmth
// everywhere, so places differ only by what they are made of.
const holds=Object.values(soils).map(o=>o.hold),found=new Set()
for(let i=0;i<600;i++)found.add(m.soilLasts(-40000+133*i,-30000+97*i))
const meadow=[...found].find(l=>[...found].every(k=>holds.some(h=>Math.abs(k/l-h)<1e-3)))
assert(found.size>2&&meadow,'every kind of ground has its own pace: '+[...found])
const slow=meadow/water.soaked;assert(slow>=water.hot&&slow<=water.cold)
// Rain soaks the ground, the ground gives a smaller cloud back to the air, and
// that rains too, until too little is left. Watched or skipped, it is the same.
const runs=[Array(2400).fill(hour/5),Array(480).fill(hour),[20*day]].map(steps=>{
 const w=world(),x=-3500,y=-3500,born=new Map()
 w.step(1);w.air.emit('front',x,y,0,16500,4,null,1)
 const ours=(a,b)=>Math.hypot(a-x,b-y)<60000
 let t=0,last=0
 for(const dt of steps){
  w.step(dt);t+=dt
  for(const c of w.air.state().clouds)if(c.source==='soil'&&ours(c.x0,c.y0)&&!born.has(c.id)){born.set(c.id,{hour:Math.round(c.start/hour),mass:Math.round(c.mass)});last=t}
 }
 const {rain,evaporated}=w.air.state().totals
 return {clouds:[...born.values()],last:last/day,rain,evaporated}
})
console.log('Ground that rain left wet',JSON.stringify(runs[0].clouds),runs.map(r=>Math.round(r.rain)))
assert(runs[0].clouds.length>0,'wet ground gives a cloud')
assert(runs[0].clouds.every(c=>c.hour>=3&&c.mass<=water.cloud*water.gives),'hours later, and smaller than the rain was')
assert(runs[0].last<10,'and it comes to an end')
for(const r of runs)assert(Math.abs(r.rain/runs[0].rain-1)<.001,'watched or skipped '+r.rain)
// Giving: never more than there is or than fits, and nothing unaccounted for.
{
 const {pass}=world().matter
 for(const [a,h,r,k] of [[5,3,99,.6],[5,30,1,.5],[5,30,99,0],[-1,3,9,1],[5,30,0,1]]){
  const q=pass(a,h,r,k);assert(q.given>=0&&q.given<=h&&q.got<=r+1e-9&&Math.abs(q.given-q.got-q.lost)<1e-9)
 }
 assert.deepEqual(pass(5,3),{given:3,got:3,lost:0})
}
console.log('Snow, water, wet ground, vapour and smoke turn into each other by one table')
