// Hands, players and co-op crew share one rig. Drawing a friend borrows the
// local player's pose, so check that the pose always comes back.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n)
const c=view(m.config(),256),pose=view(m.playerPose(),47),kit=view(m.crewKit(),5)
const sun=[.46,-.62,.64]
function stage(){
 c.fill(0);pose.fill(0);kit.fill(0)
 c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=c[144]=1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6)
}
// Vertices of one retained pass; 2 holds other people, 9 the local player.
function draw(id){
 const slot=id===9?8:id-1
 m.prepareFrame(480,480,1,0)
 const from=m.visualPass(slot),to=m.visualPass(id)
 const v=view(m.geometry()+from*16,(to-from)*4).slice()
 for(let i=0;i<v.length;i+=4)assert(Number.isFinite(v[i]+v[i+1]+v[i+2]),'finite vertex in pass '+id)
 return v
}
const friend=(distance,style=0)=>{c[25]=1;c.set([0,-3.6+distance,m.elevation(0,-3.6+distance),Math.PI+.6,3.2,1],26);kit[0]=style}

// A close friend is the full character, a distant one stays cheap.
stage();friend(7);const near=draw(2).length/4
stage();friend(60);const far=draw(2).length/4
assert(near>5000&&near<30000,'close friend detail '+near)
assert(far<near*.45,'distant friend stays simple '+far+' of '+near)

// The borrowed pose, settings and first-person view return bit for bit.
stage();pose[0]=1;pose[5]=1.3;pose[6]=2.4;pose[23]=1;pose[40]=4;c[180]=.3;c[182]=1;c[181]=.4;c[249]=.6;c[250]=2
// The engine also reports counters through this table, so compare its inputs.
const inputs=()=>[c.slice(0,25),c.slice(115,119),c.slice(180,183),c.slice(247,251),c.slice(254,255)].flatMap(a=>[...a])
const alone=draw(9),before=[pose.slice(),inputs()]
for(const style of [0,3,8]){
 friend(7,style<<3);draw(2);c.fill(0,25,32);kit.fill(0)
 assert.deepEqual(pose.slice(),before[0],'player pose after drawing friend '+style)
 assert.deepEqual(inputs(),before[1],'settings after drawing friend '+style)
}
assert.equal(draw(9).length,alone.length,'first-person view after drawing friends')

// Every tool keeps a hand on it, and a strike moves the hand.
const tools={empty:()=>{},axe:()=>c[182]=1,sword:()=>c[248]=2,bucket:()=>c[248]=3,rifle:()=>c[248]=5,shovel:()=>c[248]=7,rake:()=>c[248]=8,torch:()=>c[180]=1,phone:()=>c[248]=16}
const seen=new Map()
for(const [name,hold] of Object.entries(tools)){
 stage();pose[0]=pose[23]=c[181]=c[249]=1;hold();const still=draw(9)
 assert(still.length/4>900&&still.length/4<14000,name+' vertex budget '+still.length/4)
 let key=still.length
 for(const v of new Uint32Array(still.buffer))key=Math.imul(key,31)+v|0
 assert(!seen.has(key),name+' looks the same as '+seen.get(key));seen.set(key,name)
}
stage();pose[0]=pose[23]=1;c[182]=1;c[181]=1;const rest=draw(9);c[181]=.3;const swing=draw(9)
let moved=0;for(let i=0;i<Math.min(rest.length,swing.length);i+=4)moved=Math.max(moved,Math.hypot(rest[i]-swing[i],rest[i+1]-swing[i+1]))
assert(moved>.05,'axe strike moves the hands')
console.log('Friend',near,'vertices close,',far,'far; pose restored;',seen.size,'grips')
