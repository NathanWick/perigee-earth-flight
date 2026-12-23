import assert from 'node:assert/strict'
import '../public/aim-dock.js'
const {hold,reset}=globalThis.aimDock
const panel=()=>({hidden:true,inert:false,content:'',writes:0})
function show(el,kind,t,immediate=false){
 if(hold(el,kind,immediate,t))return
 if(el.content!==kind)el.writes++
 el.content=kind
 el.hidden=!kind
}
const timber=panel(),prompt=panel()
// Moving the crosshair past several targets should never open the dock.
for(let i=0;i<30;i++)show(timber,['','joined','piece'][i%3],i*40)
assert(timber.hidden&&!timber.writes)
show(timber,'joined',1200)
show(timber,'joined',1310)
assert(!timber.hidden&&timber.writes===1)
// A stale panel occupies the same space but cannot receive any input.
for(let i=0;i<12;i++){
 const t=1350+i*110
 show(timber,i%2?'':'piece',t)
 assert(timber.inert&&!timber.hidden)
 show(timber,'joined',t+65)
 assert(!timber.inert&&!timber.hidden&&timber.writes===1)
}
// Each section settles independently. Losing a target for more than
// the grace period closes its section exactly once.
show(prompt,'mount',2700)
show(timber,'',2700)
show(prompt,'mount',2820)
assert.equal(prompt.content,'mount')
show(timber,'',2919)
assert.equal(timber.content,'joined')
show(timber,'',2920)
assert(timber.hidden&&!timber.inert&&timber.writes===2)
show(prompt,'adopt',2930)
show(prompt,'adopt',3040)
assert.equal(prompt.content,'adopt')
show(prompt,'',3050,true)
show(timber,'place',3050,true)
assert(prompt.hidden&&!timber.hidden&&!timber.inert)
show(timber,'',3060)
reset()
assert(timber.hidden&&!timber.inert)
show(timber,'joined',3061)
assert(timber.hidden)
show(timber,'joined',3180)
for(let i=0;i<10;i++)show(timber,i%2?'piece':'other',3200+i*40)
assert(timber.hidden&&!timber.inert)
console.log('Stable dock across short glances, lost targets, new actions, placement and tool changes')
