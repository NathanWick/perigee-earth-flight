// A ruined arm comes off a Titan and is an object of its own: the same outline
// falls, lies down and stays solid, and the engine draws it where it lies.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const stub=()=>({append(){},classList:{toggle(){},remove(){},add(){}},querySelector:()=>stub(),setAttribute(){},addEventListener(){}})
const el={},$=id=>el[id]??=stub(),waves=[]
const code=['physics','universe','mirror','helios','session','kinds','things','bodies','pieces','weighing','natures','decide','titan-kinds','titan-moves','giants'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
 .replace('return {frame,draw,attach,hide,equip','return {actors,actor,shed,fallen,receive,near:()=>near,frame,draw,attach,hide,equip')
globalThis.shockwave={add:w=>waves.push(w)}
Function('m','c','$','document','window','assert','waves','const handlers={};'+code+`
const ambientLoad={level:0}
let flightDeck,firstPerson=true,s=home(),room='',pilotId='test',panel='',paused=false,joined=false,audio=false,forge={enabled:false,active:()=>false},keys,drag,joyX,joyY
const alpine={hydro:()=>m,local:()=>[0,0],height:()=>0,flow:()=>null}
const keygen=()=>'',trail={rifle:true,blast(){}},notify=()=>{},W=680,H=410,waitForMaps=()=>false,openPanel=()=>{}
const [lo,la]=[s.lon,s.lat],skyTime={available:true,frame(){return {sun:[Math.cos(lo),Math.sin(lo),0],days:0,toSky:x=>x}}}
liveWorld.attach(m);giants.attach(m,c)
c[20]=c[128]=c[170]=c[174]=1;c[173]=.44;c[177]=.6;c[178]=.8
function frame(t){
 s.time=t;const p=view(s)
 c.set([0,0,1.72,t,0,0,1.235,...p.basis.flat(),0]);c[21]=m.terrainLevel(0,0)
 giants.frame(p,0,0);m.render(W,H,1,0)
}
const all=()=>giants.solids(0,0,9000),far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
for(const kind of [0,1,2,3]){
 const T=400*kind,id=10+kind,o=giants.actor(id,[-300,1700,1.1,-.44+kind,kind,T]);giants.actors.forEach((v,k)=>{if(k!==id)giants.actors.delete(k)})
 frame(T+20);frame(T+20.02)
 const before=all().filter(b=>b.titan===id&&b.part===2).map(b=>b.bone);assert.equal(before.length,2,'an arm has two bones')
 const legs=all().filter(b=>b.part>3).length
 waves.length=0
 const hit=()=>giants.receive([0,id,3,o.x,o.y+900,o.z+500,.3,2],{time:s.time,age:0,mine:false})
 for(let i=0;i<5;i++)hit()
 assert.equal(o.condition[2],0,'five ship volleys ruin it')
 const q=pieces.list.at(-1);assert.equal(pieces.list.filter(q=>q.bones&&!q.gone).length,1,'one arm, once')
 // Not a hair moves at the moment that it comes off.
 const lies=pieces.solids(0,0,9000).map(o=>o.bone)
 lies.forEach((b,i)=>assert(b.every((v,j)=>Math.abs(v-before[i][j])<.01),'the outline jumps'))
 frame(T+20.04)
 assert(!all().some(b=>b.titan===id&&b.part===2),'it is still on the body');assert.equal(all().filter(b=>b.part>3).length,legs)
 // The engine turns the old body so that its shoulder meets the loose arm.
 const drawn=()=>{
  const n=giants.near().length,row=new Float32Array(m.memory.buffer,m.giantBuffer(),192).subarray(16*n),l=new Float32Array(m.memory.buffer,m.giantLies(),72).subarray(6*n)
  assert.equal(c[252],n+1);assert.equal(l[0],2)
  const p=q.bones[0].slice(0,3).map((v,i)=>v+q.from[i]),d=[p[0],-p[1],p[2]],[x,y,z,w]=l.subarray(1,5)
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],t=cross([x,y,z],d).map((v,i)=>v+w*d[i]),e=cross([x,y,z],t)
  return d.map((v,i)=>row[i]+v+2*e[i])
 }
 const shoulder=()=>pieces.solids(0,0,9000)[0].bone.slice(0,3)
 assert(far(drawn(),shoulder())<.5,'drawn away from its outline')
 let fast=0
 // On a mountainside it may roll for a minute and a half before it settles.
 for(let i=0;i<150*60&&!q.asleep;i++){pieces.tick(1/60);fast=Math.max(fast,Math.hypot(...q.v))}
 assert(fast>12&&q.asleep,'it falls and comes to rest')
 assert(waves.length>0,'the landing pushes the air')
 frame(T+20.06);assert(far(drawn(),shoulder())<.5,'drawn away from where it lies')
 for(const o of pieces.solids(0,0,9000)){
  const [a,b,z,d,e,f,r,t]=o.bone
  assert(z>m.terrainLevel(a,b)-r*.3&&f>m.terrainLevel(d,e)-t*.3,'it sank into the ground');assert.equal(things.around(o.x,o.y,5).filter(p=>p.kind==='limb').length>0,true)
  assert(o.mass>1e9)
 }
 // Legs mend after a long rest. The arm lies over there, so it does not grow back.
 o.condition[4]=.5;frame(T+270);assert.equal(o.condition[4],1);assert.equal(o.condition[2],0)
 q.gone=true
 // With the crown goes all that still hung on it.
 frame(T+272);for(let i=0;i<4;i++)giants.receive([0,id,2,o.x,o.y+900,o.z+500,.3],{time:s.time,age:0,mine:false})
 assert.equal(o.hp,0);assert.equal(pieces.list.filter(q=>q.bones&&!q.gone&&q.part===3).length,1)
 giants.receive(null);frame(T+273);assert.equal(c[252],giants.near().length,'a new world starts clean');pieces.clear()
}
console.log('Limbs: an arm of each Titan comes off without a jump, falls, lies still, blocks the way and is drawn where it lies')
`)(m,c,$,{createElement:stub,addEventListener(){},querySelectorAll:()=>[],body:stub(),head:stub()},{addEventListener(){}},assert,waves)
