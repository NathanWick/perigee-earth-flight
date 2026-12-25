// Legs keep their length, on any slope and in any gravity. A boot planned for
// a rock once stayed metres away while the body walked on up a hillside.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const world=+process.env.LEGS_WORLD
if(!process.env.LEGS_WORLD)for(const id of [0,1,2])process.stdout.write(execFileSync(process.execPath,[process.argv[1]],{env:{...process.env,LEGS_WORLD:String(id)}}))
else{
 if(world)globalThis.groundId=world
 const {game:g,wasm:m}=await import('./timber-fixture.mjs'),{s}=g,DT=1/120
 function start(x,y,yaw,third){
  Object.assign(s,{time:0,accumulator:DT,walk:true,third,feet:undefined,jump:0,jv:0,skid:0,falling:false,wings:false,v:0,east:0,north:0,stride:0,walkOrbit:0,orbitReturn:0,ducking:false,crouch:0})
  parkour.stop(s);g.at(x,y);Object.assign(s,{yaw,tilt:.2,feet:undefined,body:world})
 }
 let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647
 // The first is where this was seen, on the wall of a crater on the Moon.
 const [cx,cy]=world?[111077.6,106842.3]:[0,0],spots=[[cx,cy,-1.973]]
 while(spots.length<24){
  const x=cx+(random()-.5)*12000,y=cy+(random()-.5)*12000,yaw=random()*6.283
  // Steeper than this and a walker slides or climbs.
  let steep=0;for(let d=0;d<14;d+=.5)steep=Math.max(steep,Math.abs(m.elevation(x+(d+.5)*Math.sin(yaw),y+(d+.5)*Math.cos(yaw))-m.elevation(x+d*Math.sin(yaw),y+d*Math.cos(yaw)))/.5)
  if(steep<.9)spots.push([x,y,yaw])
 }
 let frames=0,longest=0,highest=-9,open=0,planned=0
 for(const [input,most] of [[{forward:1},1.1],[{forward:1,boost:true},1.2],[{side:1},1.1]])for(const [x,y,yaw] of spots){
  start(x,y,yaw,true);let last
  for(let i=0;i<200;i++){
   g.walkStep(s,input)
   if(s.scramble||s.jump>0||s.swim||s.riding){last=null;continue}
   s.accumulator=DT
   const p=g.walkingView(s),v=g.pose(p),hips=v[26]-.82,where=' at '+[world,x.toFixed(1),y.toFixed(1),yaw.toFixed(2),i]
   for(const j of [27,30]){
    const leg=Math.hypot(v[j]-(j>27?.125:-.125),v[j+1]+.08,hips-v[j+2]),up=v[j+2]-.108-hips
    longest=Math.max(longest,leg);highest=Math.max(highest,up);frames++
    assert(leg<most,'a leg of '+leg.toFixed(2)+' m'+where)
    assert(up<.35,'a boot '+up.toFixed(2)+' m above the hips'+where)
   }
   const z=g.alpine.height(p)+p.h+hips
   if(last!=null)assert(Math.abs(z-last)<.2,'hips jumped '+(z-last)+where)
   last=z
   // A bare hillside has nothing to step over.
   const [u,w]=g.local()
   if(!g.alpine.stones(u,w).some(o=>Math.hypot(o.x-u,o.y-w)<o.r+5)){open++;planned+=!!p.steps}
  }
 }
 assert(planned<=open*.02,'steps planned on open ground: '+planned+' of '+open)
 console.log('World '+world+': '+frames+' legs, longest '+longest.toFixed(2)+' m, highest boot '+highest.toFixed(2)+' m from the hips, '+planned+' of '+open+' open frames planned')
}
