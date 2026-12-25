// Run the same perception, movement and wildlife draw pass as play.
// No forced action, artificial prey, or permanent wildlife edits.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
// Someone animals neither like nor trust. test-charisma.mjs has the friend.
m.charisma(0)
const c=new Float32Array(m.memory.buffer,m.config(),256)
const signals=new Int32Array(m.memory.buffer,m.wildActivity(),5)
// One private pose follows the 4096 public pet slots. Clear it before
// each observation so a stale frame cannot pass the feeding check.
const remains=new Float32Array(m.memory.buffer,m.petBuffer()+4096*64,16)
c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8
function observe(t,seconds,shared=false,done=()=>false,shift=0){
 m.territory(t)
 c[173]=.35
 c[127]=+shared
 let lastContest=-Infinity,lastCatch=-Infinity,x=c[150],y=c[151]-4+shift,prey,firstSize=0,consumed=false
 const starts=[0,0,0,0,0],last=[0,0,0,0,0],peak=[0,0,0,0,0]
 for(let i=0;i<seconds/.15;i++){
  const time=2+610*shift+.15*i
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
   if(signals[j]&&!last[j]){
    // Danger may break off a contest for a moment, it is still the same one.
    if(j===2&&time-lastContest<5){last[j]=signals[j];continue}
    starts[j]++
    if(j===2){assert(time-lastContest>=91.8,"territorial cooldown");lastContest=time}
   }
   last[j]=signals[j];peak[j]=Math.max(peak[j],signals[j])
  }
  if(signals[4]){
   assert(Number.isFinite(m.wildBearing()))
   assert(m.wildContact()>0)
   assert.equal(m.wildContact(),0)
  }
  if(follow){
   // Follow the actual victim. A fleeing zebra can leave the visible
   // set while a different member of the herd is caught off camera.
   const ptr=m.wildCatch()
   if(ptr){
    const [id,type,hunter,x,y]=new Float64Array(m.memory.buffer,ptr,8)
    assert(id&&m.dietMatch(hunter,type))
    if(id!==prey?.id){
     assert(time-lastCatch>=8.85,'finish feeding before another catch')
     lastCatch=time;firstSize=0
     prey={id,type,x,y}
    }
   }
   if(prey&&signals[3]){
    x=prey.x;y=prey.y-4
    if(remains[10]===-5){
     assert.equal(remains[2],prey.type)
     assert(Math.hypot(prey.x-remains[3],prey.y-remains[4])<1.5)
     firstSize||=remains[6]
     // Verify the fully prone roll and shrinking body during feeding.
     if(remains[12]>1.4&&remains[6]<firstSize*.9)consumed=true
    }
    continue
   }
  }
  if(done({starts,consumed})&&(t!==110||i*.15>240)){seconds=i*.15;break}
  if(c[158]&&i%30===0){x=c[148];y=c[149]-3}
 }
 console.log({t,starts,peak,last})
 return {starts,peak,last,consumed,seconds}
}
// Horses graze and lie down for minutes before one gets curious.
const horse=observe(7,900,false,o=>o.starts[0]&&!signals[0])
assert(horse.starts[0]>=1)
assert.equal(horse.last[0],0)
const bison=observe(2,400,false,o=>o.starts[4]&&!signals[1])
assert.equal(bison.starts[1],1)
assert.equal(bison.starts[4],1)
// The precise steering integrator can carry prey around the first
// ambush. Follow multiple natural patrols, including the quiet interval.
// Most hunts fail and hunters rest between attempts, so allow ten minutes
// for a catch.
// These two cats start out fed. Give the kind a keener appetite.
m.wildRule(110,6,1)
// About three in four such watches see one, so take up to four.
let savanna
for(let shift=0;shift<4&&!savanna?.consumed;shift++)savanna=observe(110,600,false,o=>o.consumed,shift)
assert(savanna.starts[2]>=1&&savanna.starts[2]<=1+savanna.seconds/92,"contests keep their 92-second cooldown")
assert(savanna.peak[2]>=2&&savanna.peak[2]<=4)
assert(savanna.peak[3]>=1) // Hungry mates eat at the same kill.
assert(savanna.starts[3]>=1)
assert(savanna.consumed,'Prey should fall and shrink at the catch site while the predator feeds')
// Any feeding pose left at the end must expire even if time jumps.
c[3]+=12
m.prepareFrame(384,216,1,0);m.visualPass(1)
assert.equal(signals[3],0)
assert.equal(observe(110,56,true).starts[3],0)
