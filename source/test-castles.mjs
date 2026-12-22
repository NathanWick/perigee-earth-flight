import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const a=Function(read('public/siege.js','utf8')+';return siege')()
const test=Array.from({length:500},(_,i)=>Object.freeze({name:'Pet '+i,type:i%137,scale:1}))
for(const n of [0,5,20,25,500]){
 for(let i=0;i<3;i++){
  const g=a.create(i,test.slice(0,n),3)
  assert.equal(g.units.flatMap(u=>u.group).length,n)
  const u=g.units[0]
  assert.equal(a.move(g,0,1),false)
  assert(a.move(g,2,3));if(!i)assert.equal(a.target(g,u).type,-2)
  if(n>0){
   assert.equal(g.units[1].x,3)
   a.cycle(g);assert.equal(g.selected,1)
   a.cycle(g,-1);assert.equal(g.selected,0)
  }
  while(!g.winner&&g.round<25){
   a.start(g)
   assert(!a.move(g,2,3))
   const count=g.events.length
   a.progress(g,.51);a.progress(g,5)
   assert.equal(g.last.length,count)
   for(const k of [0,1]){
    const team=a.living(g,k);assert.equal(new Set(team.map(u=>u.x+7*u.y)).size,team.length)
   }
  }
  assert(g.winner)
  if(n===500||i===0)assert.equal(g.winner,'won')
  if(i===2&&n===0)assert.equal(g.winner,'lost')
 }
}
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const rows=new Float32Array(m.memory.buffer,m.champions(),420)
const pixels=new Uint32Array(m.memory.buffer,m.framebuffer(),640*400)
let least=1e6,small
for(let i=-5;i<137;i++){
 rows.set([i,0,0,1.22,1,.65,.32,.03,0,0])
 const n=m.hallRender(640,400,1,1)
 const area=pixels.reduce((a,b)=>a+(b>>>24>0),0)
 if(area<least){least=area;small=i}
 assert(n>0&&area>5&&area<1e4&&!pixels[0],'type '+i+' tris '+n+' area '+area)
}
console.log('Castle formations, 0–500 allies, knockouts, 3 garrisons and 142 mesh renders passed. Min pixels',least,small)
// Walk the game's actual gate approaches, including the sprint sweep.
const stub=()=>({style:{},append(){},on(){},getContext(){return {}},addEventListener(){},setAttribute(){}})
const lib=['physics','universe','alpine','siege','fortress'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const controls=Function('wasm','values','document','window','$',lib.replace('let m,config,nHull','let m=wasm,config=values,nHull')
 .replace('enter(i/2);return true','return true')+`
 class Image{};let s=home(),paused=false,panel='',forge={enabled:false,active:()=>false}
 fortress.attach(wasm)
 return {fly,at(x,y){const q=home();setGeo(q,HOME_LAT+y/R,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0);return q},fortress,local:alpine.local}
`)(m,new Float32Array(m.memory.buffer,m.config(),256),{createElement:stub,body:stub()},stub(),stub)
const gates=new Float32Array(m.memory.buffer,m.gates(),6)
for(let i=0;i<6;i+=2){
 const x=gates[i],y=gates[i+1]
 for(const boost of [false,true]){
  const q=controls.at(x,y-44)
  let entered=false
  for(let j=0;j<1300&&!entered;j++){
   controls.fly(q,1/60,{forward:1,boost})
   entered=controls.fortress.approach(q)
  }
  assert(entered,'Gate '+i+' missed at '+controls.local(q))
 }
 assert(controls.fortress.blockedPad(x,y))
 assert(controls.fortress.block(controls.at(x,y-8),x+11,y-8,0,80)[1]<4)
}
console.log('All three gates accessible both walking and sprinting, towers and landing exclusion passed')

for(let i=0;i<6;i+=2){
 const x=gates[i],y=gates[i+1]
 assert(m.edit(x,y,12,44))
 assert(!controls.fortress.blockedPad(x,y))
 assert(!controls.fortress.approach(controls.at(x,y+1)))
 assert.equal(controls.fortress.block(controls.at(x,y-8),x+11,y-8,0,80)[1],80)
}
m.resetWorld()
assert(controls.fortress.blockedPad(gates[0],gates[1]))
console.log('Demolished keep loses walls, gate portal and landing exclusion until undo')
