// Creatures follow time up to 4 times as fast and still meet the player. Above
// that the player is out of the world, and slowing down pays what is owed.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const make=()=>new Function('assert',`const globalThis={};const skyTime={speed:1};let s={time:100},said=[];const notify=v=>said.push(v)
${read('public/living-clock.js','utf8')}
const c=globalThis.livingClock,run=(speed,seconds,dt=1/60)=>{skyTime.speed=speed;for(let i=0;i<Math.round(seconds/dt);i++){s.time+=dt;c.step(dt,s)}}
return {c,run,said,get s(){return s},set s(v){s=v},skyTime}`)(assert)
const near=(a,b,e=.05)=>assert(Math.abs(a-b)<e,a+' is not '+b)
{
 const g=make(),{c,run}=g
 near(c.now(),100);run(1,10);near(c.now(),110)
 for(const [v,by] of [[2,20],[4,40],[.5,10],[0,10]]){const from=c.now();run(v,10);near(c.now()-from,by);assert(!c.away)}
 // Ten seconds at one minute a second: gone, moving 4 times as fast, and
 // 600 seconds further once back.
 let from=c.now();run(60,10);assert(c.away);near(c.now()-from,40);assert.equal(g.said.length,1)
 run(1,1/60);near(c.now()-from,600,.2);assert(!c.away);assert.equal(g.said.length,2)
 // A week at most, however long somebody travels.
 from=c.now();run(86400,60);run(1,1/60);near(c.now()-from,7*86400+240,1)
 // One hour ahead on the calendar.
 from=c.now();c.skip(3600);near(c.now()-from,3600)
 // Whoever rides somebody stays with them.
 from=c.now();g.s.riding={};run(600,10);run(1,1/60);near(c.now()-from,40,.1);g.s.riding=null
 // A copy of the player used for a forecast does not move the world on.
 from=c.now();c.step(5,{time:0});assert.equal(c.now(),from)
}
{
 // What is drawn moves evenly and never back, at any speed and frame rate.
 const g=make(),{c,run}=g
 let last=-Infinity
 for(const v of [1,4,1,2,60,1,4,.5])for(let i=0;i<30;i++){
  run(v,1/60)
  for(const f of [.2,.6,1]){const t=c.at(g.s.time-(1-f)/60);assert(t>=last-1e-9,'back in time at '+v);last=t}
 }
 run(4,1);const a=c.at(g.s.time-1/120),b=c.at(g.s.time);near(b-a,4/120,1e-6)
}
{
 // A room: the server's lead and speed give everybody the same time.
 const {c}=make();c.share({lead:30,since:1000,speed:4})
 near(c.shared(1010),1070,1e-9);near(c.shared(990),1020,1e-9)
 c.share({lead:30,since:1000,speed:3600});near(c.shared(1010),1070,1e-9)
 assert(!c.away);const from=c.now();c.skip(3600);assert.equal(c.now(),from);c.reset();assert.equal(c.shared(5),5)
}
console.log('Creatures keep pace up to 4 times, a traveler through time comes back to where everybody would be')
