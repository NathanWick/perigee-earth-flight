// Exercise the actual Raise tool and solo journal on Ember Canyon's
// south-flowing river. Coordinates in scene metres, north is positive.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const wasm=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
wasm.prepare();wasm.bake()
const storage=new Map()
const store={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)}
const stub=()=>({children:[],style:{},dataset:{},classList:{add(){},remove(){}},append(b){this.children.push(b)},firstChild:{},setAttribute(){},addEventListener(){}})
const code=['physics','universe','alpine','forge','camp'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const x=-3600
function boot(){
 const el={},$=id=>el[id]??=stub()
 $('toolTabs').children=[stub(),stub(),stub()]
 wasm.liveFlow(0);wasm.resetWorld()
 return Function('wasm','c','$','document','window','canvas','localStorage','handlers',`
 let audio=false,panel='',paused=false,joined=false,festive=true,pad={using:false},s
 function notify(t){}
 `+code.replace('let m,config,nHull','let m=wasm,config=c')+`
 s=home();fieldcraft.attach(wasm,c);forge.attach(wasm);wasm.liveFlow(1)
 return {forge,raise(x){
  setGeo(s,HOME_LAT,HOME_LON+x/(R*Math.cos(HOME_LAT)),0,0)
  s.tilt=1.1;s.feet=undefined;s.jump=0
  fieldcraft.useCraft(6,'Raise')
 },dam(x){
  setGeo(s,HOME_LAT+.25/R,HOME_LON+(x-1.75)/(R*Math.cos(HOME_LAT)),Math.PI/2,0)
  s.tilt=1.1;s.feet=undefined;s.jump=0
  fieldcraft.useCraft(6,'Dam')
 }}
 `)(wasm,new Float32Array(wasm.memory.buffer,wasm.config(),256),$,
 {...stub(),body:stub(),createElement:stub},stub(),stub(),store,{})
}
const step=(seconds,hz=30)=>{
 let count
 for(let i=0;i<seconds*hz;i++)count=wasm.flowStep(1/hz)
 return count
}
const near=(a,b)=>assert(Math.abs(a-b)<.002,[a,b].join(' != '))
const depth=(y,dx=Math.round(62*Math.sin(.007*y)+20*Math.sin(.016*y)))=>wasm.waterDepth(x+dx,y)
const height=y=>wasm.terrainLevel(x,y)
const ref=[depth(-5,0),depth(-20),depth(-60),height(5)]
const wetWidth=y=>Array.from({length:81},(_,k)=>depth(y,k-40)).filter(d=>d>.015).length
const width=wetWidth(5)
assert(wasm.freshWater(x,-5))
let game=boot()
for(let i=-24;i<=24;i+=2)if(i!==0)for(let k=0;k<3;k++)game.raise(x+i)
step(15)
near(depth(-5,0),ref[0]);near(height(5),ref[3])
assert.equal(wasm.riverStatus(x,0),1)
for(let k=0;k<3;k++)game.raise(x)
assert.equal(JSON.parse(storage.get('pg10:solo')).length,75)
assert.equal(wasm.riverStatus(x,0),3) // closed, filling to the first spill
step(2)
assert(depth(-5,0)<ref[0]-.5);near(depth(-60),ref[2])
assert(height(5)>ref[3]+.1)
step(4)
assert(depth(-20)<ref[1]-1);near(depth(-60),ref[2])
step(4)
assert(height(5)>ref[3]+.9&&wetWidth(5)>width)
assert.equal(depth(-5,0),0)
assert(depth(-60)<ref[2]-.8)
near(wasm.footing(x,-5,17.2),height(-5))
near(wasm.elevation(x,-5),height(-5))
near(wasm.flowNorth(x,-5),0)
assert.equal(wasm.freshWater(x,-5),0)
assert(wasm.freshWater(x,5))
// Continued supply must eventually get out, even with a tall wall.
assert.equal(step(40),0)
const pool=height(5)
assert.equal(wasm.riverStatus(x,0),4)
assert(pool>ref[3]+1.8&&depth(-5,0)>.1)
near(depth(-60),ref[2])
console.log('Ember Canyon',ref,'to',depth(-5,0),depth(-20),depth(-60),pool,'wet width',width,wetWidth(5))
game=boot()
near(height(5),pool);assert(depth(-5,0)>.1)
game.forge.undo()
assert.equal(wasm.riverStatus(x,0),4) // Still a sill, now below pool level
game.forge.undo()
assert.equal(wasm.riverStatus(x,0),1)
assert(depth(-5,0)<ref[0])
step(2)
assert(depth(-5,0)>1)
step(28)
near(depth(-5,0),ref[0]);near(depth(-60),ref[2]);near(height(5),ref[3])
assert(wasm.freshWater(x,-5))
// Lowering the main crest as well as opening a separate, lower bypass.
function close(){
 wasm.resetWorld()
 for(let i=-24;i<=24;i+=2)for(let j=0;j<3;j++)wasm.edit(x+i,0,0,20)
}
close();step(45,120)
near(height(5),pool);assert(depth(-5,0)>.1)
close();step(13.5)
assert.equal(depth(-5,0),0)
for(let i=-4;i<=4;i+=2)for(let j=0;j<3;j++)wasm.edit(x+i,0,0,23)
step(2);assert(depth(-5,0)>.5&&depth(-60)<.3)
step(25);near(height(5),ref[3]);near(depth(-60),ref[2])
close();step(25)
for(let j=-8;j<=8;j++)for(let i=16;i<=29;i+=2)wasm.edit(x+i,j,1550,29)
step(22)
assert.equal(wasm.riverStatus(x,0),1)
near(depth(-5,0),ref[0])
assert(depth(0,27)>.05)
// A low wall should only overflow once the pool reaches the crest.
storage.clear()
game=boot()
for(let i=-23;i<=13;i+=12)game.dam(x+i)
step(2)
assert.equal(wasm.riverStatus(x,0),3)
assert.equal(depth(0,0),0)
step(20)
assert.equal(wasm.riverStatus(x,0),4)
assert(depth(0,0)>.01)
// A tall crest can still spill around a low bank. Extend both ends
// into higher ground and check the same reach seals and drains.
for(let i=-23;i<=13;i+=12)game.dam(x+i)
step(20)
assert.equal(wasm.riverStatus(x,0),4)
assert.equal(depth(0,0),0)
assert(depth(0,-24)>.1)
for(const i of [-35,25])game.dam(x+i)
step(5)
assert.equal(wasm.riverStatus(x,0),3)
assert.equal(depth(-5,0),0)
assert(height(5)>ref[3]+.9)
step(25)
assert.equal(wasm.riverStatus(x,0),4)
assert(depth(0,0)>.1&&depth(-5,0)>.1)
console.log('Dam tool, stacking, partial, closed, downstream delay, persistence, undo, 120 Hz, breach, bypass and overtopping passed')
