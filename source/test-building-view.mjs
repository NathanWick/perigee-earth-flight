import assert from 'node:assert/strict'
import {wasm as m,game,c,frame} from './timber-fixture.mjs'

// Place an entire door after the previous 256-piece ceiling. All members
// must remain present across turns, detail settings and active physics.
const limit=m.stemCapacity()
assert(limit>=312)
const poses=new Float32Array(m.memory.buffer,m.stemData(),limit*16)
game.at(0,-34)
game.s.feet=game.s.testFloor=0
game.s.tilt=.18
function place(id,kind,x,y,z){
 const token=id.toString(16).padStart(8,'0').repeat(4)
 game.kit.replay([token,0,0,[4,kind,300,18,0x70432a,x,y,z,0,0,0],234])
}
for(let i=0;i<300;i++)place(i+1,0,(Math.floor(i/10)%10-5)*3000,-17200+Math.floor(i/100)*4000,180+i%10*360)
place(301,4,0,-31000,0)
const layers=new Int32Array(m.memory.buffer,m.batches(),12)
function check(){
 frame()
 let door=0,wood=0
 for(let i=0;i<312;i++){
  const p=poses.subarray(i*16,i*16+16)
  assert.equal(p[8],4)
  if(p[1]<-30)door++
  else if(!p[12])wood++
 }
 assert.equal(door,12)
 assert.equal(wood,300)
}
for(const detail of [0,1,2]){
 c[144]=detail
 for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5,0]){
  game.s.yaw=yaw
  check()
  m.prepareFrame(900,540,2,0)
  const before=m.visualPass(7),after=m.visualPass(8)
  if(yaw===0)assert(after-before>3000,'missing foreground timber')
  assert(after<999990,'out of vertex space')
  m.finishFrame()
 }
}
const rev=m.worldRevision()
const before=m.shadowVersion()
for(let i=0;i<8;i++){
 c[3]+=.016
 poses[2]+=.001
 m.stemSize(312,1)
 m.render(900,540,2,0)
 assert.equal(rev,m.worldRevision())
 assert.equal(layers[2],-1,'moving wood regenerated terrain')
 assert.equal(layers[4],-1,'moving wood regenerated masonry')
}
assert(m.shadowVersion()>before,'shadow did not follow the wood')
console.log('300 logs, 12 door parts, 3 profiles and moving shadows passed')
