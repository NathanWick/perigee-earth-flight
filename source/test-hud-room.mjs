// The layout rule behind public/hud-room.js, on made-up screens.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const box=vm.createContext({})
vm.runInContext(readFileSync(new URL('../public/hud-room.js',import.meta.url),'utf8')+';globalThis.plan=hudPlan',box)
const plan=(...a)=>JSON.parse(JSON.stringify(box.plan(...a)))
const at=([l,t,r,b],[x,y])=>[l+x,t+y,r+x,b+y]
const over=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
const menu={rect:[1152,16,1248,56]}

// A free spot is never moved.
assert.deepEqual(plan([menu],[{rect:[948,74,1248,213]}],1280,720).shifts,[[0,0]])
// The less urgent of two moves down past the first, with a gap.
{
 const {shifts}=plan([menu],[{rect:[948,74,1248,213]},{rect:[1036,66,1248,318]}],1280,720)
 assert.deepEqual(shifts,[[0,0],[0,155]])
 // The next pass starts from the same places and settles on the same answer.
 assert.deepEqual(plan([menu],[{rect:[948,74,1248,213],last:[0,0]},{rect:[1036,66,1248,318],last:shifts[1]}],1280,720).shifts,shifts)
}
// With no space left it waits, unless the player asked for it. Then the
// buttons under it wait, and what they opened first stays.
{
 const jump={rect:[250,300,390,390]},full={rect:[0,0,400,290]},clock=[200,200,390,390]
 assert.deepEqual(plan([jump,full],[{rect:clock}],400,400).shifts,[null])
 const asked=plan([jump],[{rect:clock,asked:true,last:null},{rect:[0,0,400,190]}],400,400)
 assert.deepEqual(asked.shifts[0],[-0+asked.shifts[0][0],asked.shifts[0][1]])
 const covered=plan([jump,{rect:[0,0,190,400]},{rect:[191,0,400,190]}],[{rect:clock,asked:true}],400,400)
 assert.deepEqual(covered.shifts,[[0,0]]);assert.equal(covered.still[0],null)
 assert.deepEqual(plan([{...full,firm:true}],[{rect:[0,0,390,280],asked:true}],400,400).shifts,[null])
}
// Notices keep off the open quick wheel.
assert.deepEqual(plan([{rect:[270,0,1010,720],firm:true,cover:true}],[{rect:[900,74,1248,213]},{rect:[1036,300,1248,400]}],1280,720).shifts,[null,[0,0]])
// Whatever is thrown at it, nothing placed covers anything else placed.
let seed=7;const random=()=>(seed=seed*16807%2147483647)/2147483647
let moved=0,waiting=0
for(let k=0;k<3000;k++){
 const w=360+random()*1600,h=360+random()*800
 const any=()=>{const a=40+random()*240,b=24+random()*200,x=random()*(w-a),y=random()*(h-b);return [x,y,x+a,y+b].map(Math.round)}
 const anchors=[];while(anchors.length<4){const rect=any();if(!anchors.some(a=>over(a.rect,rect)))anchors.push({rect,firm:anchors.length===0})}
 const movers=Array.from({length:7},(_,i)=>({rect:any(),asked:i===0}))
 const {still,shifts}=plan(anchors,movers,w,h)
 const all=[...anchors.map((a,i)=>still[i]&&at(a.rect,still[i])),...movers.map((m,i)=>shifts[i]&&at(m.rect,shifts[i]))].filter(Boolean)
 for(let i=0;i<all.length;i++){
  assert(all[i][0]>=-2&&all[i][1]>=-2&&all[i][2]<=w+2&&all[i][3]<=h+2,'left the screen')
  for(let j=0;j<i;j++)assert(!over(all[i],all[j]),'overlap in case '+k)
 }
 for(const v of shifts)if(!v)waiting++;else if(v[0]||v[1])moved++
}
assert(moved>4000)
console.log('HUD room: 3000 crowded screens, '+moved+' panels moved, '+waiting+' waiting, no overlaps')
