// Replay real companion code on level ground. The only signals an animal
// needs from the pilot are proximity, a new location, and an explicit call.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const code=['lives','kinds','things','herd','aiming','companions'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const start=Function('mesh','localStorage',`
 const handlers={},wildlife=[],species=Array(140).fill("animal"),alpine={local:p=>[p.x,p.y]},
  mix=(x,y,t)=>x+(y-x)*t,sat=x=>Math.min(1,Math.max(0,x)),s={body:0,walk:true,x:0,y:0,time:0,yaw:0,east:0,north:0,v:0}
 function notify(){}
 function openPanel(){}
 function $(){return {style:{setProperty(){}},classList:{toggle(){}},append(){},setAttribute(){}}}
 const document={createElement:$},window={addEventListener(){}}
 `+code+`
 companions.attach(mesh)
 return {s,companions,herd}
`)
const pets=[0,1,3,5,7].map((t,i)=>[12123+i*42371,t,[1,1.16,.75,1.25,1.5][i],'Test'+i,i])
function fixture(herds){
 const buffer=new ArrayBuffer(512*1024),memory={buffer}
 const game=start({memory,footing:()=>0,ceiling:()=>9999,modified:()=>false,elevation:()=>0,petBuffer:()=>0,eggBuffer:()=>300000},
  {getItem:k=>JSON.stringify(k.includes('herd')?{count:herds,kind:-1}:{pets}),setItem(){throw Error('Unexpected save write')}})
 const c=[],view=new Float32Array(buffer)
 function tick(x,y,yaw=0,east=0,north=0){
  Object.assign(game.s,{x,y,yaw,east,north,v:Math.hypot(east,north)})
  game.companions.prepare(game.s,c,[]);game.s.time+=1/30
  return Array.from({length:c[130]},(_,i)=>[view[i*16+3],view[i*16+4]])
 }
 tick(0,0)
 return {tick,...game}
}
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v)
const max=a=>Math.max(...a)
const rms=a=>Math.sqrt(a.reduce((u,v)=>u+v*v,0)/a.length)
const out={}
{
 const a=fixture(500),b=fixture(500),c=fixture(500)
 let diff=0,walk=0,herd=0
 for(let j=1;j<=120;j++){
  const t=j/30,angle=t*3.7,y=4.8*t
  const path=a.tick(0,y,0,0,4.8)
  // Identical locations, arbitrary camera yaw, strafe input and velocity.
  const twist=b.tick(0,y,angle,6*Math.sin(angle),6*Math.cos(angle))
  diff=Math.max(diff,...path.map((p,i)=>dist(p,twist[i])))
  const short=c.tick(.25*Math.sin(angle*2),.25*(1-Math.cos(angle*2)),angle,1.85*Math.cos(angle*2),1.85*Math.sin(angle*2))
  if(j===1)c.last=short
  else{
   walk+=rms(short.slice(0,5).map((p,i)=>dist(p,c.last[i])))
   herd+=rms(short.slice(5).map((p,i)=>dist(p,c.last[i+5])))
   c.last=short
  }
 }
 Object.assign(out,{maxDeviation:diff,tightTurnNamedTravel:walk,tightTurnHerdTravel:herd})
}
{
 const a=fixture(0)
 let pos=a.tick(0,0),last=pos,travel=[],top=0
 for(let j=1;j<=480;j++){
  const y=Math.min(40,j/6)
  pos=a.tick(0,y,j*.07,0,j<=240?5:0)
  const steps=pos.map((p,i)=>30*dist(p,last[i]))
  top=Math.max(top,...steps)
  if(j<=240)travel.push(...steps)
  last=pos
  if(j===240)out.endWalk=pos.map(p=>dist(p,[0,y]))
 }
 out.settled=pos.map(p=>dist(p,[0,40]))
 out.peakSpeed=top
 out.pauseSamples=travel.filter(v=>v<.1).length
 out.gallopSamples=travel.filter(v=>v>6).length
 assert.deepEqual(a.companions.packet().map(v=>v.slice(0,5)),pets)
}
console.log(JSON.stringify(out,(k,v)=>typeof v==='number'?Math.round(v*1000)/1000:v))
if(!process.argv.includes('--report')){
 assert(out.maxDeviation<.001,'Facing or pilot velocity changed the animal routes')
 assert(out.tightTurnNamedTravel<5&&out.tightTurnHerdTravel<5,'Orbiting during repeated short turns')
 assert(max(out.endWalk)<16&&max(out.settled)<11,'Fell behind')
 assert(out.pauseSamples>20&&out.gallopSamples>20,'No independent stops and catch-up')
 assert(out.peakSpeed<16,'Movement snapped')
}
