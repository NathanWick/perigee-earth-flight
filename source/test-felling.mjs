// End-to-end counterpart to test-stumps. Use actual axe input, follow
// the moving tree from several sides, then reload the resulting journal.
import assert from 'node:assert/strict'
import {game,cut,frame,draw,stems,restore,wasm,c,data} from './timber-fixture.mjs'

game.at(-10,5.8)
const {x,y,h,contact,need}=game.kit.target
const ground=wasm.terrainLevel(x,y)
const journal=()=>JSON.parse(data.get('pg10:solo')||'[]')
assert(need>1&&wasm.petTrunk(x,y,.12),'expected a solid, standing tree')
for(let i=0;i<need;i++){
 assert(cut(),'axe missed the stationary trunk')
 frame(.25);frame(.32)
 if(i<need-1){
  assert(wasm.petTrunk(x,y,.12),'trunk lost collision before the final strike')
  assert.equal(journal().length,0,'partial strike produced a whole tree')
 }
}
assert.equal(c[188],2,'missing falling trunk animation')
assert(!wasm.petTrunk(x,y,.12),'standing collision remained after felling')
assert.equal(journal().length,1)
assert.equal(journal()[0][4],61,'expected one felled trunk')
const mark=wasm.cutHeight(x,y)
assert(Math.abs(mark-contact)<.011,'cut height differs from the axe preview')

function checkRoot(yaw,dt,mode){
 const a=x-Math.sin(yaw)*2.4,b=y-Math.cos(yaw)*2.4
 game.at(a,b)
 game.s.yaw=yaw;game.s.tilt=.31
 const p=frame(dt)
 draw(mode)
 assert(game.kit.target?.stump,'selectable stump missing at '+yaw)
 // Only inspect stationary triangles, excluding the animated crown,
 // the axe, the character and the log. Convert view space back to metres.
 const batch=new Int32Array(wasm.memory.buffer,wasm.batches(),12)
 const [start,n]=mode===2?batch.slice(8,10):[0,wasm.stillEnd()]
 assert(start>=0&&n>0,'no stationary mesh on camera change')
 const v=new Float32Array(wasm.memory.buffer,wasm.geometry()+16*start,n*4)
 const [right,up,forward]=p.basis,sectors=new Set()
 const project=(axis,i)=>v[i]*right[axis]+v[i+1]*up[axis]+v[i+2]*forward[axis]
 for(let i=0;i<v.length;i+=4){
  if(Math.abs(project(2,i)+p.h+c[21]-ground-mark)>.03)continue
  const dx=project(0,i)+a-x,dy=project(1,i)+b-y,r=Math.hypot(dx,dy)
  if(r>.18&&r<.35)sectors.add((Math.round(Math.atan2(dx,dy)*6/Math.PI)+12)%12)
 }
 // The axe notch removes about a quarter of the outer rim.
 assert(sectors.size>=8,'missing or flattened cut face at '+yaw)
}
for(let i=0;i<8;i++)checkRoot(i*Math.PI/4,.35,1+i%2)
const length=()=>Math.hypot(stems[3]-stems[0],stems[4]-stems[1],stems[5]-stems[2])
const span=length()
assert(Math.abs(span-(h-mark))<.02,'felled log lost length')
restore(new Map(data))
checkRoot(0,4,1)
checkRoot(Math.PI,0,2)
assert(Math.abs(span-length())<.002,'log shape changed during reload')
assert.equal(journal().length,1,'reload repeated the felling')
console.log('Axe mark, final strike, round stump from eight views and log length after reload passed')
