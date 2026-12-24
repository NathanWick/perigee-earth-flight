// A new river route is worked out in steps, over several frames
// (source/reroute.h). It has to end up exactly where the same edits end up
// when each route is worked out at once.
import assert from 'node:assert/strict'
const load=async k=>(await import('./earth-fixture.mjs?'+k)).m
const whole=await load('whole'),paced=await load('paced'),both=[whole,paced]
paced.routePace(1)
const frame=1/4
let X=0,Y=0
const fresh=(x,y)=>{X=x;Y=y;for(const m of both){m.resetWorld();m.worldStreams(1);m.liveFlow(1);m.riverView(x,y,3000)}}
const route=()=>{let n=0;while(paced.routeStep())assert(++n<1e5,'a route ends');return n}
const edit=([x,y,z,op])=>both.map(m=>m.edit(X+x,Y+y,z,op))
const run=s=>{for(let i=0;i<s/frame;i++)for(const m of both)m.flowStep(frame)}
function same(why,reach=600,step=12){
 for(let y=-reach;y<=reach;y+=step)for(let x=-reach;x<=reach;x+=step)
  for(const f of ['terrainLevel','waterDepth'])
   assert.equal(paced[f](X+x,Y+y),whole[f](X+x,Y+y),why+': '+f+' at '+[x,y])
 for(const f of ['flowTiles','lakeSize','riverRoutes','waterWork'])assert.equal(paced[f](),whole[f](),why+': '+f)
}
const line=(x,y,dx,dy,r)=>[-3,-2,-1,0,1,2,3].map(k=>[x+k*dx,y+k*dy,-r,45])

// A river 140 m wide in the country, closed with wide fills, twice over so
// that the dam grows, and then opened again.
fresh(-4555863,3109109)
let most=0
for(const e of [...line(0,0,50,0,60),...line(0,0,50,0,60)]){
 edit(e);for(const m of both)m.flowStep(0)
 most=Math.max(most,route());run(3)
}
assert.equal(whole.riverStatus(X,Y),3)
assert(most>100,'a big route is cut into many steps, not '+most)
same('one dam');run(60);same('a minute later')
for(let k=0;k<2;k++){edit([0,0,45,44]);for(const m of both)m.flowStep(0);route();run(2)}
same('a breach');run(60);same('a minute after the breach')
console.log('One dam and a breach: the same river, in up to '+most+' steps')

// Two dams on a river 300 m wide. The second closes while the first fills.
fresh(2472976,599801)
for(const e of [...line(-180,25,52,-52,70),...line(200,320,52,-52,70)]){edit(e);for(const m of both)m.flowStep(0);route();run(2)}
same('two dams',700,14);run(60);same('two dams a minute later',700,14)
console.log('Two dams: the same rivers')

// What is seen before the route is done: the wall stands dry at once, and the
// river on both sides of it is still the old one, and stands still.
fresh(-4555863,3109109)
const fills=line(0,0,50,0,60),up=[190,300],down=[-20,-300]
for(const e of fills.slice(0,5)){edit(e);for(const m of both)m.flowStep(0);route();run(1)}
const before=[up,down].map(([x,y])=>paced.terrainLevel(X+x,Y+y))
assert(paced.waterDepth(X+100,Y)>1,'the gap is still open')
paced.edit(X+100,Y,-60,45);paced.flowStep(1/60)
assert.equal(paced.waterDepth(X+100,Y),0,'the fill is dry in the same frame')
for(let i=0;i<30;i++){
 assert.equal(paced.routeStep(),1);assert(paced.flowStep(1/60),'water is still owed')
 ;[up,down].forEach(([x,y],k)=>assert.equal(paced.terrainLevel(X+x,Y+y),before[k]))
}
assert.equal(paced.routePace(-1),1)
// Another fill in the middle of it: one route for both.
paced.edit(X+150,Y,-60,45)
assert.equal(paced.waterDepth(X+150,Y),0)
route()
assert.equal(paced.routePace(-1),0)
assert.equal(paced.riverStatus(X,Y),3,'and the river is closed')
for(let i=0;i<120;i++)paced.flowStep(frame)
whole.edit(X+100,Y,-60,45);whole.edit(X+150,Y,-60,45)
for(let i=0;i<120;i++)whole.flowStep(frame)
assert(Math.abs(paced.terrainLevel(X+up[0],Y+up[1])-whole.terrainLevel(X+up[0],Y+up[1]))<.2)
console.log('A wall is dry at once, and an edit during the work starts it again')

// Whoever needs the answer now gets it: a save, an undo, a tool that only
// ever steps the water.
paced.edit(X,Y,45,44);paced.flowStep(1/60);for(let i=0;i<20;i++)paced.routeStep()
assert(paced.saveWater(0)>=0);assert.equal(paced.routePace(-1),0,'a save finishes the route')
paced.edit(X,Y,45,44);paced.flowStep(1/60);for(let i=0;i<20;i++)paced.routeStep()
const kept=paced.snapshotFlow();assert.equal(paced.routePace(-1),0)
paced.resetWorld();if(kept)paced.restoreFlow(kept)
assert.equal(paced.routePace(-1),0);assert(paced.waterDepth(X,Y)>=0)
fresh(-4555863,3109109)
for(const e of fills){edit(e);for(let i=0;i<20;i++)for(const m of both)m.flowStep(frame)}
assert.equal(paced.riverStatus(X,Y),3,'without routeStep it is done after a few seconds')
paced.edit(X,Y,45,44);paced.flowStep(1/60);for(let i=0;i<20;i++)paced.routeStep()
paced.resetWorld();assert.equal(paced.routePace(-1),0,'a new world owes nothing');assert.equal(paced.routeStep(),0)
console.log('Saves, undo and plain stepping finish a route at once')
