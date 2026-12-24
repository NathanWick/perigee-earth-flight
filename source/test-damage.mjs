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
console.log(Object.keys(tools).length+' tools and '+Object.keys(materials).length+' materials, one rule')
