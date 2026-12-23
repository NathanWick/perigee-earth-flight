// Cut into the side of a trench with the pickaxe, then walk into the hole.
// A trench is part of the height field, so its bank is one steep surface.
import assert from 'node:assert/strict'
import {game,wasm as m,data,restore} from './timber-fixture.mjs'
let g=game
function trench(x,y,depth,width){
 const cm=Math.round((m.elevation(x,y)-depth)*100),index=[1,2,3,6,10].indexOf(width)
 for(let j=-10;j<=10;j++)assert(g.forge.beamStroke({x,y:y+j,z:0,op:43,cm,value:2500000+index*3000000+cm,wide:true,radius:width,face:[x,y+j,cm/100],normal:[0,0,1]}))
 return m.elevation(x+.5,y+.5)
}
function aim(x,y,feet,yaw,tilt){
 g.at(x,y);Object.assign(g.s,{feet,yaw,tilt,jump:0,walk:true});g.s.time+=1
 return g.forge.mineTarget()
}
function volume({x,y,value,op}){
 const n=m.digVolume(x,y,value,op),f=new Float32Array(m.memory.buffer,m.digSlices(),4*n)
 let v=0;for(let k=0;k<n;k++)v+=f[4*k+3]-f[4*k+2]
 return v
}
let swings=0
for(const depth of [3,5,9])for(const width of [3,6])for(const yaw of [Math.PI/2,-Math.PI/2])for(const tilt of [.12,0,-.2]){
 m.resetWorld();restore([]);({game:g}=await import('./timber-fixture.mjs'))
 const X=300,Y=-220,feet=trench(X,Y,depth,width),side=Math.sin(yaw)
 let x=X+.5,last=0
 // Stand where the floor is still level, facing the bank.
 while(Math.abs(m.elevation(x+side*.7,Y+.5)-feet)<.3)x+=side*.1
 for(let k=0;k<4;k++){
  const t=aim(x,Y+.5,feet,yaw,tilt),where=[depth,width,side,tilt,k].join()
  if(!t||t.error){assert(k,'No plan for the first swing at '+where+' '+t?.error);assert(last>2.4,'Stopped short at '+where+' after '+last);break}
  const {stamp}=t,planned=volume(stamp)
  assert(stamp.op!==32,'Scraped the ground above the bank at '+where)
  assert(planned>.2,'Empty plan at '+where)
  const wall=(t.i-x)*side
  assert(wall>last+.2,'The hole did not get deeper at '+where+' '+[last,wall])
  assert(g.forge.mineFace(t));swings++
  assert(volume(stamp)<.001,'The strike left part of its outline at '+where)
  last=wall
 }
 if(tilt===0){
  // Look straight ahead and keep digging while walking into the bank.
  const start=g.local()[0]
  Object.assign(g.s,{tilt:0,yaw})
  for(let k=0;k<6;k++){
   const t=g.forge.mineTarget()
   if(t?.stamp)g.forge.mineFace(t)
   for(let i=0;i<120;i++)g.step({forward:1})
  }
  const [end]=g.local()
  assert((end-start)*side>4,'Could not walk into the hole from '+start+' to '+end+' '+[depth,width,side])
  assert(m.elevation(end,Y+.5)>g.s.feet+1.8,'No roof over the hole')
  assert(Math.abs(g.s.feet-feet)<1.2,'Climbed out instead of walking in')
  const saved=[...data],[a,b]=g.local(),roof=m.ceiling(a,b,g.s.feet)
  const stand=g.s.feet
  m.resetWorld();restore(saved)
  assert(Math.abs(m.ceiling(a,b,stand)-roof)<.001,'The hole changed after a reload')
 }
}
// Open ground keeps its shallow scoop.
m.resetWorld();restore([]);({game:g}=await import('./timber-fixture.mjs'))
for(const [x,y] of [[300.5,-220.5],[320.5,-240.5]]){
 const t=aim(x,y,m.elevation(x,y),.4,.9)
 assert.equal(t.stamp.op,32);assert.equal(t.stamp.value,-50)
 const before=m.elevation(t.stamp.x,t.stamp.y)
 assert(g.forge.mineFace(t));assert(m.elevation(t.stamp.x,t.stamp.y)<before-.3)
}
// The laser opens the same kind of hole, and it can be walked into too.
for(const depth of [3,5,9]){
 m.resetWorld();restore([]);({game:g}=await import('./timber-fixture.mjs'))
 const feet=trench(300,-220,depth,3)
 aim(300.5,-219.5,feet,Math.PI/2,0)
 for(let k=0;k<4;k++){
  const t=g.forge.beamTrace('Dig')
  assert.equal(t.op,34);assert(g.forge.beamStroke(t))
  g.at(300.5,-219.5);Object.assign(g.s,{feet,tilt:0,yaw:Math.PI/2,jump:0})
 }
 for(let i=0;i<500;i++)g.step({forward:1})
 assert(g.local()[0]>304,'Could not walk into the laser hole in a '+depth+' m trench, stopped at '+g.local()[0])
}
console.log(swings+' pickaxe swings cut into trench walls 3 to 9 m deep, and the hole can be walked into')
