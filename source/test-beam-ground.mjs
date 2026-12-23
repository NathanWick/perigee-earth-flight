import assert from 'node:assert/strict'
import {game,wasm as m,data,restore,c} from './timber-fixture.mjs'
game.at(0,-38)
const g=game.forge
Object.assign(game.s,{feet:0,tilt:.78,yaw:0})
const t=g.beamGround(null,'Dig')
assert.equal(t.op,23)
const {x,y}=t,initial=m.terrainLevel(x,y)
assert(g.beamStroke(t))
const dug=m.terrainLevel(x,y)
assert(Math.abs(dug-initial+1.2)<.002)
const fill=g.beamGround(null,'Raise')
assert.equal(fill.op,20)
assert(g.beamStroke(fill))
assert(m.terrainLevel(x,y)>dug)
const snapshot=[...data]
g.undo('beam')
assert.equal(m.terrainLevel(x,y),dug)
g.undo('beam')
assert.equal(m.terrainLevel(x,y),initial)
restore(snapshot)
assert.equal(game.forge.history().length,2)
assert(m.terrainLevel(x,y)>dug)
for(let i=-12;i<=0;i++)for(let j=-37;j<=-35;j++)m.edit(i,j,-1200,34)
game.at(-11,-36.5)
Object.assign(game.s,{feet:-12,yaw:Math.PI/2,tilt:0})
const rock=game.forge.beamGround(null,'Dig')
assert.equal(rock.op,34)
assert(rock.d>8)
assert.equal(game.forge.beamGround(null,'Raise'),null)
assert(game.forge.beamStroke(rock))
assert(game.forge.beamGround(null,'Dig').d>rock.d)
console.log('Beam lowers, raises, undoes, reloads and cuts a distant cavern wall')

// A high, oblique shot and a long tunnel both exceed the old range.
m.resetWorld();restore(new Map())
game.at(0,-38)
Object.assign(game.s,{feet:0,tilt:1.54,yaw:0,wings:true,jump:175})
for(const angle of [1.54,.19]){
 game.s.tilt=angle
 const hit=game.forge.beamGround(null,'Dig')
 assert(hit?.distance>(angle>1?175:200))
 const z=m.terrainLevel(hit.x,hit.y)
 assert(game.forge.beamStroke(hit))
 assert(m.terrainLevel(hit.x,hit.y)<z)
 game.forge.undo('beam')
 assert.equal(m.terrainLevel(hit.x,hit.y),z)
}
m.resetWorld();restore(new Map())
for(let i=0;i<=110;i++)for(let j=-204;j<=-202;j++)m.edit(i,j,-12000,34)
game.at(8,-203.5)
Object.assign(game.s,{feet:-120,yaw:Math.PI/2,tilt:0})
const far=game.forge.beamGround(null,'Dig')
assert(Math.abs(far.d-103)<.01)
assert(game.forge.beamStroke(far))
assert(game.forge.beamGround(null,'Dig').d>far.d)
console.log('High flight and oblique shots, and a 103 m cave stroke passed')

// Laser strokes keep their width and height in one number.
const height=v=>v>=1e6?(v-1e6)%3e6-1.5e6:v
// Build a 10 m cliff in the normal edit journal. A horizontal bore can
// exit through its side without any roof column breaking into the sky.
function ridge(dx,dy,tilt){
 const x=105,y=-38,feet=m.elevation(x,y)
 const edits=[]
 for(let k=7;k<=15;k++)for(let j=-2;j<=2;j++){
  const a=Math.round(x+dx*k+dy*j),b=Math.round(y+dy*k-dx*j)
  edits.push([String(edits.length).padStart(32,'0'),a,b,Math.round((feet+10)*100),43])
 }
 m.resetWorld();restore([['pg10:solo',JSON.stringify(edits)]])
 function stand(){
  game.at(x,y)
  Object.assign(game.s,{feet,tilt,yaw:Math.atan2(dx,dy),jump:0})
  while(game.forge.sizeOf('dig')>1.5)game.forge.resize(-1,'dig')
 }
 stand()
 function look(){
  const sin=Math.sin(tilt),cos=Math.cos(tilt)
  c.set([x,y,1.72,42,.42,.3,1.19,dy,-dx,0,sin*dx,sin*dy,cos,dx*cos,dy*cos,-sin,0])
  c[128]=c[20]=1;c[21]=feet;c[241]=c[242]=0
  c[170]=c[174]=1;c[173]=.89;c[178]=.89
  m.prepareFrame(824,480,2,0)
  for(let i=0;i<10;i++)m.visualPass(i)
  m.finishFrame()
  return game.forge.beamGround(null,'Dig')
 }
 const summit=()=>m.terrainLevel(x+dx*10,y+dy*10)
 const top=summit(),ground=m.terrainLevel(x+dx*4,y+dy*4)
 let prev=0,hits=0
 for(;hits<18;hits++){
  const t=look()
  if(!t||t.d>19)break
  assert.equal(t.op,34,'horizontal laser should remove a volume, not lower the skin')
  assert(t.d>prev,'each cut exposes rock farther down the sightline')
  assert(Math.abs(height(t.value)/100+1.325-(feet+1.72-Math.sin(tilt)*t.d))<.01)
  assert(m.digVolume(t.x,t.y,t.value,t.op)>0)
  assert(game.forge.beamStroke(t))
  assert.equal(summit(),top)
  assert.equal(m.terrainLevel(x+dx*4,y+dy*4),ground)
  prev=t.d
 }
 assert(hits>=5&&hits<18&&prev>14)
 assert(!m.digFace(x,y,feet+1.72,dx*Math.cos(tilt),dy*Math.cos(tilt),-Math.sin(tilt),18),'no mesh blocking the exit')
 if(dx||tilt)return
 const saved=[...data]
 game.forge.undo('beam')
 assert(look()?.d<17,'undo restores the far wall')
 m.resetWorld();restore(saved);stand()
 const reopened=look()
 assert(!reopened||reopened.d>19)
 for(let k=5;k<17;k++){
  const floor=m.footing(x,y+k+.5,feet+.5)
  assert(Math.abs(floor-feet-.395)<.01)
  assert(Math.abs(m.ceiling(x,y+k+.5,floor)-floor-2.65)<.01)
 }
 assert(game.forge.move(game.s,0,20))
 assert(Math.abs(game.local()[1]-y-20)<.01,'walk through both lips of the bore')
}
ridge(0,1,0)
ridge(.6,.8,0)
ridge(0,1,-.2)
console.log('Level, diagonal and rising sightlines, intact roof, open lips, walking, undo and reload passed')

for(const mode of ['Dig','Fill','Trench']){
 m.resetWorld();restore(new Map());game.at(0,-38)
 Object.assign(game.s,{feet:0,tilt:1.56,yaw:0,wings:true,jump:4200})
 while(game.forge.sizeOf('dig')<(mode==='Trench'?1000:2000))game.forge.resize(1,'dig')
 const hit=game.forge.beamTrace(mode)
 assert(hit?.regional&&hit.distance>4100&&hit.radius===2000,mode)
 const before=m.elevation(hit.x,hit.y)
 assert(game.forge.beamStroke(hit))
 const after=m.elevation(hit.x,hit.y)
 console.log('4.2 km flight',mode,before,after)
 assert(mode==='Fill'?after>before:after<before)
 game.forge.undo('beam')
 assert(Math.abs(m.elevation(hit.x,hit.y)-before)<.01)
}
for(const size of [5000,12000]){
 while(game.forge.sizeOf('fill')<size)game.forge.resize(1,'fill')
 const hit=game.forge.beamTrace('Fill')
 assert.equal(hit.radius,size)
 assert(hit.regional&&hit.distance>4100)
}
