// One rule for damage: a blow has an edge and a force, a material lets some of
// it through, and a thing holds for its thickness. Any tool can strike any
// thing, and the numbers players know have not moved.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const {collapse,civic,at,forge}=cityFixture(),{city}=civic,{materials,tools,list}=kinds,edges=new Set(Object.values(tools).map(t=>t.edge))
for(const [n,k] of Object.entries(materials)){assert(k.tough>0,n);for(const [e,v] of Object.entries(k.gives||{}))assert(edges.has(e)&&v>0&&v<=1,n+' '+e)}
const strokes=(tool,material,thick,scale)=>{let n=1;while(!things.wear('test',things.hit(tool,scale),material,thick).broke)n++;return n}
// Blows with the tools that did it before.
for(const [id,n] of Object.entries({lampPost:3,bench:2,stall:3,bin:1,hydrant:2,trafficLight:3,car:4,planter:3,bush:1,rock:1})){
 const k=list[id];assert.equal(strokes(k.tool,k.material,k.thick),n,id)
}
// The wrong tool takes longer, never forever. The count shown is the count needed.
assert.equal(strokes('pick','wood',10),4);assert.equal(strokes('axe','steel',1.2),6);assert(strokes('sword','stone',15)>10)
{
 const {more}=things.wear('count',things.hit('rifle'),'steel',1.2);let n=0,done=false
 while(!done){done=things.wear('count',things.hit('rifle'),'steel',1.2).broke;n++}
 assert.equal(n,more);assert(!things.worn.has('count'))
}
// Every tool lands on a lamp and on a house in the city, through the same two calls.
const lamp=(()=>{for(let j=0;j<city.rows;j++)for(let i=0;i<city.columns;i++)for(const t of city.things(i,j))if(t.what===1&&t.state<0&&m.metroLotAt(t.cx,t.cy-2)<0)return t})()
const foot=new Float32Array(m.memory.buffer,m.metroFoot(lamp.x,lamp.y),2).slice()
at(foot[0],foot[1]-1.8,0,city.grade)
const from=[foot[0],foot[1]-1.8,city.grade+1.2],find=()=>things.reach(from,[0,1,0],4)
for(const [tool,n] of [['axe',6],['pick',3],['rifle',5],['sword',13]]){
 for(let i=0;i<n;i++){const o=find();assert(o&&o.kind==='city'&&o.name==='Street lamp'&&o.material==='steel',tool+' missed');things.land(o,things.hit(tool),true)}
 assert.equal(forge.history().length,1,tool);forge.undo('remove');things.mend()
}
assert.equal(things.worn.size,0)
// Nobody keeps a private scale of damage.
for(const f of ['collapse','trail','buggy','routines','crumple','giants'])assert(!/things\.harm\([^)]*,\s*\d+\s*,\s*\d+\)/.test(read('public/'+f+'.js','utf8')),f)
// Vehicles, Titans, buildings and street things give and get damage by their
// row or a record of kind `change`, and nobody else is touched by it.
{
 Function(read('public/effects.js','utf8'))()
 const force=tool=>things.hit(tool).force,plain=things.hit('vehicle',1,'vehicle').force,wear=kind=>things.wear('w',things.hit('pick'),'steel',1.2,kind)
 const normal=wear('lampPost');things.worn.clear()
 things.alter([{thing:'lampPost',effects:{damage:{gets:0}}},{thing:'vehicle',effects:{damage:{gives:2,gets:.5}}},{thing:'house',effects:{damage:{gets:0}}},{thing:'titan',effects:{damage:{gets:0}}}])
 assert.equal(things.hit('vehicle',1,'vehicle').force,plain*2);assert.equal(force('vehicle'),plain,'a tool that nobody swings has no giver')
 assert.equal(wear('lampPost').more,Infinity);things.worn.clear();assert.deepEqual(wear('bench'),normal,'others stay as they are');things.worn.clear()
 const titan=things.whole('titan'),car=things.whole('vehicle'),other=things.whole('vehicle');assert.equal(things.harm('titan',titan,2,things.hit('rifle'),68).name,'Not hurt');assert.deepEqual(titan,things.whole('titan'))
 things.harm('vehicle',car,1,things.hit('rifle'),100);things.alter(null);things.harm('vehicle',other,1,things.hit('rifle'),100);assert(Math.abs((1-car[1])*2-(1-other[1]))<1e-9||other[1]===0&&car[1]>0)
 // In the city: the lamp and a building stand, whatever comes.
 things.alter([{thing:'lampPost',effects:{damage:{gets:0}}}]);for(let i=0;i<30;i++)things.land(find(),things.hit('pick'),true);assert.equal(forge.history().length,0);assert(find())
 things.alter(null);for(let i=0;i<3;i++)things.land(find(),things.hit('pick'),true);assert.equal(forge.history().length,1,'and as before without the record');forge.undo('remove');things.mend()
}
console.log(Object.keys(tools).length+' tools and '+Object.keys(materials).length+' materials, one rule')
