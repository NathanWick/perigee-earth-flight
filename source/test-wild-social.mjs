// Run the same perception, movement and wildlife draw pass as play.
// No forced action, artificial prey, or permanent wildlife edits.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const c=new Float32Array(m.memory.buffer,m.config(),256)
const signals=new Int32Array(m.memory.buffer,m.wildActivity(),5)
// One private pose follows the 4096 public pet slots. Clear it before
// each observation so a stale frame cannot pass the feeding check.
const remains=new Float32Array(m.memory.buffer,m.petBuffer()+4096*64,16)
function neighbours(){
 const targets=new Float32Array(m.memory.buffer,m.trailTargets(),5*m.trailCount())
 const ids=new Uint32Array(targets.buffer,targets.byteOffset,targets.length)
 const group=new Map()
 for(let j=0;j<targets.length;j+=5)group.set(ids[j],{type:ids[j+1],x:targets[j+2],y:targets[j+3]})
 return group
}
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8
function observe(t,seconds,shared=false){
 m.territory(t)
 c[173]=.35
 c[127]=+shared
 let x=c[150],y=c[151]-4,prior,prey,firstSize=0,consumed=false
 const starts=[0,0,0,0,0],last=[0,0,0,0,0],peak=[0,0,0,0,0]
 for(let i=0;i<seconds/.15;i++){
  const time=2+.15*i
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=1;c[21]=m.elevation(x,y);c[134]=1;c[147]=t+1
  // Use a complete frame for fresh wildlife target IDs when following
  // a hunt. The other observations need only the animal draw pass.
  const follow=t===110&&!shared
  remains.fill(0)
  m.prepareFrame(384,216,follow?1:3,0)
  m.visualPass(1)
  assert.equal(c[220],c.slice(222,235).reduce((a,b)=>a+b,0))
  for(let j=0;j<5;j++){
   if(signals[j]&&!last[j])starts[j]++
   last[j]=signals[j];peak[j]=Math.max(peak[j],signals[j])
  }
  if(signals[4]){
   assert(Number.isFinite(m.wildBearing()))
   assert(m.wildContact()>0)
   assert.equal(m.wildContact(),0)
  }
  if(follow){
   const group=neighbours()
   if(signals[3]&&prior&&!prey){
    for(const [id,p] of prior)if(!group.has(id)&&p.type===15)prey=p
   }
   prior=group
   if(prey&&signals[3]){
    x=prey.x;y=prey.y-4
    if(remains[10]===-5){
     assert.equal(remains[2],prey.type)
     assert(Math.hypot(prey.x-remains[3],prey.y-remains[4])<1.5)
     firstSize||=remains[6]
     // The renderer clears the roll angle only after accepting a fallen rig.
     if(remains[12]===0&&remains[6]<firstSize*.8)consumed=true
    }
    continue
   }
  }
  if(c[158]&&i%30===0){x=c[148];y=c[149]-3}
 }
 console.log({t,starts,peak,last})
 return {starts,peak,last,consumed}
}
const horse=observe(7,12)
assert.equal(horse.starts[0],1)
assert.equal(horse.last[0],0)
const bison=observe(2,25)
assert.equal(bison.starts[1],1)
assert.equal(bison.starts[4],1)
// The precise steering integrator can carry prey around the first
// ambush. Follow multiple natural patrols, including the quiet interval.
const savanna=observe(110,155)
assert.equal(savanna.starts[2],1)
assert(savanna.peak[2]>=2&&savanna.peak[2]<=4)
assert.equal(savanna.peak[3],1)
assert.equal(savanna.starts[3],1)
assert(savanna.consumed,'Prey should fall and shrink at the catch site while the predator feeds')
assert.equal(savanna.last[3],0)
assert.equal(observe(110,56,true).starts[3],0)
