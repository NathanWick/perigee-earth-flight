import assert from 'node:assert/strict'
import {game,wasm as m,data,restore,c} from './timber-fixture.mjs'
// Intersect the centre pixel with the emitted triangles independently
// of the picker. A fake wall can cover real air even when picking skips it.
function centreDepth(){
 const v=new Float32Array(m.memory.buffer,m.geometry(),12*m.triangles())
 let depth=Infinity
 for(let i=0;i<v.length;i+=12){
  const a=v[i+4]*v[i+9]-v[i+5]*v[i+8]
  const b=v[i+8]*v[i+1]-v[i+9]*v[i]
  const c=v[i]*v[i+5]-v[i+1]*v[i+4]
  if(Math.min(a,b,c)<0&&Math.max(a,b,c)>0||a+b+c===0)continue
  const z=(a*v[i+2]+b*v[i+6]+c*v[i+10])/(a+b+c)
  if(z>.05)depth=Math.min(depth,z)
 }
 return depth
}
function tunnel(x,y,dx,dy,size){
 m.resetWorld();restore([])
 const feet=-120
 game.at(x,y)
 Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0})
 for(let i=0;i<Math.abs(size);i++)game.forge.laserSize(Math.sign(size))
 // Start in a small sealed chamber. Log it too for the reload check.
 for(let k=-2;k<=4;k+=2)for(let j=-2;j<=4;j+=2)
  assert(game.forge.beamStroke({x:Math.floor(x)+k,y:Math.floor(y)+j,
   z:feet,value:feet*100,op:34,normal:[-dx,-dy,0]}))
 game.at(x,y)
 Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0})
 function draw(){
  c.set([x,y,1.72,42,.42,.3,1.19,dy,-dx,0,0,0,1,dx,dy,0,0])
  c[128]=c[20]=1;c[21]=feet;c[241]=x-c[0];c[242]=y-c[1]
  c[170]=c[174]=1;c[173]=.89;c[178]=.89
  m.prepareFrame(824,480,2,0)
  for(let i=0;i<10;i++)m.visualPass(i)
  m.finishFrame()
 }
 let last=0
 for(let n=0;n<160&&last<145;n++){
  const painted=n%5===0||last>50&&last<63
  if(painted)draw()
  const why=[]
  const t=game.forge.beamTrace('Dig',e=>why.push(e))
  const ray=[x,y,feet+1.72,dx,dy,0,205]
  const hit=p=>p?new Float64Array(m.memory.buffer,p,9)[8]:null
  const a=hit(m.digRay(...ray)),b=hit(m.digFace(...ray))
  assert(t&&t.op===34&&t.d>last,'wall stopped advancing at '+last+' '+why)
  if(painted){
   const z=centreDepth()
   assert(Math.abs(t.d-z)<.01,"laser at "+t.d+" but first rendered surface at "+z)
   assert(b&&Math.abs(a-b)<1,'visible rock at '+b+' disagrees with solid rock at '+a)
   assert(Math.abs(t.d-b)<.01,'laser skipped the rendered wall '+[t.d,a,b,n,game.local()])
  }
  assert(game.forge.beamStroke(t))
  last=t.d
 }
 assert(last>=145)
 draw()
 const end=game.forge.beamTrace('Dig').d
 assert(end>last)
 if(!size){
  const saved=[...data]
  game.forge.undo('beam')
  draw()
  assert(Math.abs(game.forge.beamTrace('Dig').d-last)<.5)
  m.resetWorld();restore(saved)
  game.at(x,y)
  Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0})
  draw()
  assert(Math.abs(game.forge.beamTrace('Dig').d-end)<.01)
 }
}
tunnel(8.5,-203.5,1,0,0)
tunnel(8.5,-203.5,0,1,-2)
tunnel(8.5,-203.5,.6,.8,1)
console.log('Visible tunnel ends track repeated cuts past 53, 60 and 128 m, including undo and reload')
