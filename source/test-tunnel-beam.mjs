import assert from 'node:assert/strict'
import {game,wasm as m,data,restore,c} from './timber-fixture.mjs'
// Intersect the centre pixel with the emitted triangles independently
// of the picker. A fake wall can cover real air even when picking skips it.
function centreDepth(expected=0){
 const v=new Float32Array(m.memory.buffer,m.geometry(),12*m.triangles())
 let depth=Infinity
 for(let i=0;i<v.length;i+=12){
  const a=v[i+4]*v[i+9]-v[i+5]*v[i+8]
  const b=v[i+8]*v[i+1]-v[i+9]*v[i]
  const c=v[i]*v[i+5]-v[i+1]*v[i+4]
  if(Math.min(a,b,c)<0&&Math.max(a,b,c)>0||a+b+c===0)continue
  const z=(a*v[i+2]+b*v[i+6]+c*v[i+10])/(a+b+c)
  if(z>.05&&Math.abs(z-expected)<Math.abs(depth-expected))depth=z
 }
 return depth
}
function resize(width){
 while(game.forge.laserWidth!==width)game.forge.laserSize(Math.sign(width-game.forge.laserWidth))
}
function tunnel(x,y,dx,dy,width,goal=145){
 m.resetWorld();restore([])
 let feet=-120
 game.at(x,y)
 Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0})
 resize(width)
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
 for(let n=0;n<goal+15&&last<goal;n++){
  const painted=n%5===0||last>50&&last<63
  if(painted)draw()
  const why=[]
  const t=game.forge.beamTrace('Dig',e=>why.push(e))
  const ray=[x,y,feet+1.72,dx,dy,0,goal+60]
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
 assert(last>=goal)
 draw()
 const end=game.forge.beamTrace('Dig').d
 assert(end>last)
 if(width===3){
  const saved=[...data]
  game.forge.undo('beam')
  draw()
  assert(Math.abs(game.forge.beamTrace('Dig').d-last)<.5)
  m.resetWorld();restore(saved)
  game.at(x,y)
  Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0})
  draw()
  assert(Math.abs(game.forge.beamTrace('Dig').d-end)<.01)
  // Move the scanner origin through the old boundary and several
  // 128 m cache wraps. Resume drilling from inside the saved bore.
  for(const travel of [49,12,73,128,128,72]){
   assert(game.forge.move(game.s,travel,0))
   x+=travel
   assert(Math.abs(game.local()[0]-x)<.01)
   feet=game.s.feet
   draw()
   const target=game.forge.beamTrace('Dig')
   assert(target&&target.op===34)
   assert(Math.abs(target.d-centreDepth())<.01,'wall after moving to '+x)
   assert(game.forge.beamStroke(target))
   draw()
   assert(game.forge.beamTrace('Dig').d>target.d)
  }
 }
}
tunnel(8.5,-203.5,1,0,3,512)
tunnel(8.5,-203.5,0,1,1)
for(const width of [2,4,5,7,8,10])tunnel(8.5,-203.5,.6,.8,width,60)
// A landscape radius must still cut a bore on a straight rock shot.
tunnel(8.5,-203.5,-1,0,5000)
console.log('Visible tunnel ends track repeated cuts through 512 m, including undo, reload and oversized surface settings')

// A crater crosses the historic riverbank. Drill inside its wall at a
// constant height below the bed, across the channel into another void.
function crossChannel(offset){
 m.resetWorld();restore([]);m.liveFlow(1)
 resize(6)
 const y=.5,feet=4
 game.at(-3634.5+offset,y)
 assert(game.forge.godEdit(-3670+offset,0,81,44))
 assert.equal(m.waterDepth(-3600+offset,0)>0,offset===0)
 for(const x of [-3635+offset,-3575+offset])
  assert(game.forge.beamStroke({x,y:0,z:feet,value:11500400,op:34,normal:[-1,0,0]}))
 function target(x,dx=1,dy=0){
  game.at(x,y)
  Object.assign(game.s,{feet,tilt:0,yaw:Math.atan2(dx,dy),jump:0,wings:true})
  c.set([x,y,1.72,42,.42,.3,1.19,dy,-dx,0,0,0,1,dx,dy,0,0])
  c[128]=c[20]=1;c[21]=feet;c[241]=x-c[0];c[242]=y-c[1]
  m.render(824,480,2,0)
  const ray=[x,y,feet+1.72,dx,dy,0,100]
  const ptr=m.digFace(...ray)
  assert(ptr)
  const face=new Float64Array(m.memory.buffer,ptr,13).slice()
  // Translucent water can precede the solid triangle.
  assert(Math.abs(centreDepth(face[8])-face[8])<.01)
  const solid=new Float64Array(m.memory.buffer,m.digRay(...ray),9)
  assert.equal(face[3],solid[3]);assert.equal(face[4],solid[4])
  const why=[],t=game.forge.beamTrace('Dig',e=>why.push(e))
  assert(t&&t.op===34,'Visible solid wall at '+face.slice(3,5)+' from '+x+' rejected '+why)
  assert(Math.abs(t.d-face[8])<.01)
  return t
 }
 const start=-3634.5+offset,inside=-3621.5+offset
 for(let i=0;i<4;i++)assert(game.forge.beamStroke(target(start)))
 for(const dy of [-1,1])assert(game.forge.beamStroke(target(inside,0,dy)))
 const wall=target(start),near=target(inside)
 assert(Math.abs(start+wall.d-inside-near.d)<.2)
 let last=inside
 for(let i=0;i<22&&last< -3569+offset;i++){
  const t=i?target(inside):near
  assert(inside+t.d>last+1)
  last=inside+t.d
  assert(game.forge.beamStroke(t))
 }
 assert(last>=-3569+offset)
 const end=target(inside).d,saved=[...data]
 m.resetWorld();restore(saved);resize(6)
 assert(Math.abs(target(inside).d-end)<.1)
 assert(game.forge.beamStroke(target(-3575.5+offset)))
 console.log('6 m laser crossed a crater and second opening, then continued after reload',offset?'in dry rock':'under a riverbed')
}
crossChannel(0)
crossChannel(-100)
