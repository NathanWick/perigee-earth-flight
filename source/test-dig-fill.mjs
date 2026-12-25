// Fill a river, a lake or the sea with a big brush, stand on top and dig down.
// The survey still knows the old water there, but the fill is ordinary soil.
import assert from 'node:assert/strict'
import {game,wasm as m,data,restore} from './timber-fixture.mjs'
let g=game
async function fresh(){m.resetWorld();restore([]);({game:g}=await import('./timber-fixture.mjs'))}
const under=(x,y)=>m.footing(x+.3,y+.3,m.elevation(x+.3,y+.3)+.5)
function stand(x,y,tilt=1.4,yaw=.4){
 g.at(x+.3,y+.3);Object.assign(g.s,{feet:under(x,y),yaw,tilt,jump:0,walk:true});g.s.time+=1
}
function pickaxe(x,y,tilt,yaw){
 stand(x,y,tilt,yaw)
 const t=g.forge.mineTarget()
 return !!t?.stamp&&g.forge.mineFace(t)===true
}
const rivers=[]
for(let r=60;r<4000&&rivers.length<6;r+=31)for(let a=0;a<6.28&&rivers.length<6;a+=.21){
 const x=Math.round(r*Math.cos(a)),y=Math.round(r*Math.sin(a))
 if(m.waterDepth(x,y)>.6&&m.shoreDistance(x,y)<-3&&rivers.every(q=>Math.hypot(q[0]-x,q[1]-y)>250))rivers.push([x,y])
}
assert.equal(rivers.length,6)
let digs=0
// A regional fill lifts the middle by 12% of its radius.
for(const [x,y] of rivers)for(const [radius,deep] of [[50,2],[200,18],[1000,9]]){
 await fresh()
 assert.equal(m.waterBed(x,y),2);assert.equal(m.edit(x,y,-50,32),0,'A hand tool scooped the open river bed')
 assert(g.forge.godEdit(x,y,radius,45));assert.equal(m.waterBed(x,y),1)
 const where=[x,y,radius].join()
 // The river behind the fill may run into the hole, so measure the soil.
 const level=()=>m.soilChange(x,y),start=level()
 for(let k=0;start-level()<deep;k++){
  const before=level()
  assert(k<60&&pickaxe(x,y),'Stopped '+(start-before).toFixed(2)+' m down at '+where)
  assert(level()<before-.2,'A swing did not go deeper at '+where);digs++
 }
 // The same hole after a reload.
 const floor=under(x,y),saved=[...data]
 m.resetWorld();restore(saved);({game:g}=await import('./timber-fixture.mjs'))
 assert(Math.abs(under(x,y)-floor)<.001,'The hole changed after a reload at '+where)
}
// The hole ends at the old bed, and says so.
{
 const [x,y]=rivers[0];await fresh();m.edit(x,y,-50,45)
 let k=0;while(k<40&&pickaxe(x,y))k++
 assert(k<40);assert.equal(m.waterBed(x,y),2);assert.match(g.notice,/River bed/)
}
// The shovel and a pickaxe held at an ordinary downward angle work too.
for(const [x,y] of rivers){
 await fresh();m.edit(x,y,-200,45);let top=m.soilChange(x,y)
 for(let k=0;k<12;k++){stand(x,y);g.forge.workShovel('Dig',true)}
 assert(top-m.soilChange(x,y)>4,'The shovel stopped at '+[x,y])
 await fresh();m.edit(x,y,-200,45)
 for(let k=0;k<12;k++)assert(pickaxe(x,y,.8,k%4*1.57),'Pickaxe stopped at '+[x,y,k])
}
// Dry land under a fill digs exactly as bare land does.
for(const [x,y] of [[300,-220],[900,700]]){
 const run=async fill=>{await fresh();if(fill)m.edit(x,y,-fill,45);const top=under(x,y);for(let k=0;k<12;k++)assert(pickaxe(x,y));return top-under(x,y)}
 const bare=await run(0);assert(Math.abs(await run(200)-bare)<.02)
}
// Land raised from the sea, with the real coastline. The open sea stays shut.
{
 const {m}=await import('./earth-fixture.mjs')
 let sites=0
 for(let r=2e4;r<3e6&&sites<4;r*=1.13)for(let a=0;a<6.28&&sites<4;a+=.4){
  const x=Math.round(r*Math.cos(a)),y=Math.round(r*Math.sin(a))
  if(m.soilAt(x,y)>.05||Math.abs(y)>4e6)continue
  assert.equal(m.edit(x,y,-50,32),0);assert(m.edit(x,y,-1000,45))
  const top=m.elevation(x,y);assert(top>50);assert.equal(m.waterBed(x,y),1)
  for(let k=0;k<30;k++)assert(m.edit(x,y,-50,32),'Stopped on a filled sea at '+[x,y,k])
  assert.equal(m.waterDepth(x,y),0,'The old sea came back on top of the fill at '+[x,y])
  assert(Math.abs(top-m.elevation(x,y)-15)<.1,'Dug '+(top-m.elevation(x,y))+' at '+[x,y]);sites++
 }
 assert.equal(sites,4)
 // A closed pond that was buried stays buried.
 m.resetWorld();m.pondsOn(1)
 let pond
 for(let x=2000;x<9000&&!pond;x+=600)for(let y=-4000;y<4000&&!pond;y+=600){
  const p=m.pondNear(x,y,1200);if(!p)continue
  const [a,b]=new Float32Array(m.memory.buffer,p,5).map(Math.round)
  if(m.waterBed(a,b)===2&&m.waterDepth(a,b)>.5)pond=[a,b]
 }
 assert(pond,'No pond to bury');const [x,y]=pond
 assert(m.edit(x,y,-200,45));assert.equal(m.waterDepth(x,y),0)
 for(let k=0;k<40;k++){
  assert(m.edit(x,y,-50,32),'Stopped on a filled pond after '+k)
  assert.equal(m.waterDepth(x,y)+m.waterDepth(x-5,y),0,'The pond came back on top of the fill')
 }
}
console.log(digs+' swings dug down through fills over '+rivers.length+' rivers, and dry land digs as before')
