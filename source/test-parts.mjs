// Parts that matter: one rule of damage for a body, a vehicle and a Titan, and
// what a burst tire or a dead engine does to a real vehicle on the road.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m as engine} from './earth-fixture.mjs'
const code=['kinds','things','bodies','pieces','crumple','aiming','buggy'].map(n=>read('public/'+n+'.js','utf8')).join('')
const start=()=>Function(code+`
 const said=[],notify=t=>said.push(t),fieldcraft={},s={body:0,lat:0,lon:0,h:0,feet:0,walk:true,x:0,y:0,yaw:0,tilt:0,ship:{},jump:0,time:0},
 flat=()=>0,m={modified:()=>0,elevation:flat,terrainLevel:flat,waterDepth:()=>0,ceiling:()=>99999,footing:flat},
 alpine={local:q=>[q.x,q.y],height:flat,hydro:()=>m,deflect:(q,x,y)=>[x,y]},
 chartMove=(q,x,y)=>{q.x+=x;q.y+=y},smooth=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},
 surfaceDelta=()=>[0,0,999]
 buggy.toggle('buggy')
 return {s,said,things,buggy,crumple,tick(input={}){s.time+=1/120;buggy.coast(1/120);buggy.drive(s,1/120,input)}}`)()
const {things}=start(),blow=n=>({edge:'cut',force:n})

// The same six numbers for each body, and a heart that is all or nothing.
for(const plan of Object.keys(things.bodies))assert.equal(things.whole(plan).length,6,plan)
{
 const c=things.whole('beast')
 assert.deepEqual(things.able('beast',c),{move:1,work:1,sense:1});assert.deepEqual(things.hurt('beast',c),[])
 const leg=things.harm('beast',c,4,blow(68),60);assert(leg.broke&&!leg.ends&&leg.lost===36);assert.deepEqual(things.hurt('beast',c),['Left hind'])
 assert(things.able('beast',c).move<.5,'lame without a leg');assert(!things.harm('beast',c,4,blow(68),60).broke,'it breaks once')
 assert.equal(things.harm('beast',c,6,blow(68),206).lost,Infinity);assert.equal(things.harm('beast',c,0,blow(10),60).lost,10)
 assert(things.harm('beast',c,1,blow(10),60).lost===27&&things.able('beast',c).sense<1)
 assert.throws(()=>things.harm('beast',c,9,blow(1),1))
}
{
 const c=things.whole('titan');let n=0
 while(!things.harm('titan',c,2,things.hit('rifle'),68).broke)n++
 assert.equal(n,7,'eight rounds ruin an arm');assert.equal(things.able('titan',c).work,.5);assert.equal(things.able('titan',c).move,1)
}
// A line finds the part that it meets first. The truck points along y.
{
 const {s,buggy,crumple}=start(),b=s.rover,go=(from,ray)=>buggy.aimed(from,ray,50)
 const side=y=>go([-20,y,.55],[1,0,0])
 assert.equal(side(1.75).part,2);assert.equal(side(-1.75).part,4);assert.equal(go([20,1.75,.55],[-1,0,0]).part,3)
 assert.equal(go([-20,2.35,1.15],[1,0,0]).part,1,'the engine, through the wing');assert.equal(go([-20,0,1.2],[1,0,0]).part,0)
 assert.equal(go([-20,9,1],[1,0,0]),undefined);assert(Math.abs(side(0).d-18.64)<.05)
 // One round bursts a tire, three stop the engine for good.
 const tire=buggy.pierce(side(1.75),things.hit('rifle'),true);assert(tire.broke&&crumple.flat(b,0)&&!b.wreck.dead)
 assert(Math.abs(crumple.grip(b)-.86)<1e-9);assert.equal(crumple.pull(b),-1);assert.equal(crumple.wheels(b),4)
 crumple.lose(b,'wheel0');assert(Math.abs(crumple.grip(b)-.75)<1e-9,'as much as before for a missing wheel');assert(!crumple.flat(b,0))
 const engine=()=>buggy.pierce(go([-20,2.35,1.15],[1,0,0]),things.hit('rifle'),true)
 engine();engine();assert(!b.wreck.dead);assert(engine().ends&&b.wreck.dead)
}
// On the road a flat pulls to its own side and costs speed. A dead engine rolls to a stop.
{
 const drive=hurt=>{
  const f=start(),{s,crumple}=f;s.v=s.north=20
  for(const [part,points] of hurt)crumple.pierce(s.rover,part,points)
  for(let i=0;i<480;i++)f.tick({forward:.5})
  return {x:s.x,v:s.v,heading:s.rover.heading}
 }
 const whole=drive([]),left=drive([[2,blow(68)]]),right=drive([[3,blow(68)]]),dead=drive([[1,blow(200)]])
 assert(Math.abs(whole.x)<.5);assert(left.x<-3&&right.x>3,`${left.x} ${right.x}`);assert(Math.abs(left.x+right.x)<1)
 assert(left.v<whole.v-1);assert(dead.v<whole.v-6,dead.v+' '+whole.v)
}
assert(engine.giantRuin())
console.log('Heart, legs, tires, engines and Titan limbs follow one rule')
