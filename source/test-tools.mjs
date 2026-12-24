// Held tools: every model is sound in both cuts, the card and the engine agree
// on what is held, and an axe stroke at a tree slants into the marked spot and
// throws chips that settle.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {instance:{exports:m}}=await WebAssembly.instantiate(readFileSync('public/earth3d.wasm'))
m.prepare();m.bake()
const floats=(at,n)=>new Float32Array(m.memory.buffer,at,n),ints=(at,n)=>new Int32Array(m.memory.buffer,at,n)

const kinds=readFileSync('source/toolkit.h','utf8').match(/enum Tool \{([^}]+)\}/)[1].split(',').map(v=>v.trim()).slice(0,-1)
assert.equal(m.toolModels(),kinds.length)
let points=0
for(const [id,name] of kinds.entries()){
 const [n,corners]=ints(m.toolModel(id),2),list=floats(m.toolPoints(),n*16),faces=new Uint16Array(m.memory.buffer,m.toolFaces(),corners)
 points+=n
 assert(n>0&&n<65536&&corners%3===0,name)
 assert(list.every(Number.isFinite),name+' is finite')
 assert(faces.every(v=>v<n),name+' names real points')
 // The sides agree with the normals, or light falls on the wrong one.
 let wrong=0,all=0
 for(let i=0;i<corners;i+=3){
  const [a,b,c]=[faces[i],faces[i+1],faces[i+2]].map(v=>list.subarray(v*16,v*16+8)),u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k])
  const w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],size=Math.hypot(...w);if(size<1e-9)continue
  const g=[0,1,2].map(k=>a[4+k]+b[4+k]+c[4+k]);all++;if(Math.abs(w[0]*g[0]+w[1]*g[1]+w[2]*g[2])<.05*size)wrong++
 }
 assert(wrong<all*.03,`${name}: ${wrong} of ${all} sides lie across their own normals`)
 const [few,plain,used,total]=ints(m.toolCoarse(id),4)
 assert(few>0&&few<n&&plain>0,name+' has a coarse cut');assert(used<30000&&total<120000,'the coarse cuts fit')
}
assert(points<90000,'the fine models stay a small upload')

const c=floats(m.config(),256),pose=floats(m.playerPose(),64),sun=[.46,-.62,.64]
let clock=10
function hold(set,card){
 c.fill(0);pose.fill(0);c.set([0,-3.6,1.15,1.4,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);for(const i of [20,128,170,131,132,134,144])c[i]=1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6);pose[0]=pose[23]=1;c[181]=c[249]=1;c[3]=clock+=.05
 set(c);m.toolChip(card);m.prepareFrame(640,440,1,0);m.visualPass(8);m.visualPass(9)
 const palms=floats(m.toolPalms(),552)
 const n=m.toolPosed(),poses=floats(m.toolPoses(),n*24).slice()
 assert(poses.every(Number.isFinite)&&palms.every(Number.isFinite))
 return {tools:Array.from({length:n},(_,i)=>poses[i*24+3]),poses,hands:palms[0]+palms[276],triangles:m.triangles()}
}
const held={Axe:c=>c[182]=1,Pickaxe:c=>c[248]=7,Fork:c=>c[248]=8,Staff:c=>c[248]=9,Sword:c=>c[248]=2,Bucket:c=>c[248]=3,Rifle:c=>c[248]=5,Laser:c=>c[248]=10,Sling:c=>c[248]=12,Hoe:c=>{c[248]=15;c[250]=-1}}
for(const [name,set] of Object.entries(held)){
 const engine=hold(set,0),card=hold(set,3)
 assert(!engine.tools.length&&!engine.hands,name+': without the card the engine draws it all')
 assert(card.tools.includes(kinds.indexOf(name)),name+' reaches the card')
 assert(card.hands>=1,name+' sits in a hand')
 if(process.env.SHOW)console.log(name,engine.triangles,card.triangles,card.tools,card.hands)
 assert(card.triangles<engine.triangles,name+' costs the engine less')
}

// A stroke at a standing tree. The middle of the edge meets the mark as the
// blow lands, and the head comes in aslant, from another side each time.
const mark=[.05,1.3,-.12],slants=[]
for(let blow=0;blow<2;blow++){
 let landed=null
 for(let i=0;i<=10;i++){
  const u=i===5?.218:i*.05,r=hold(c=>{c[182]=1;c[181]=u/.502;c.set([...mark,2],115);m.toolBite(u>=.218?1:0)},3)
  assert.equal(r.hands,i<2||i>9?r.hands:2,'both hands hold the axe in a blow')
  if(i===5)landed=r.poses
 }
 // x of the pose is the way of the edge, z runs up the haft, at the grip.
 const edge=[0,1,2].map(k=>landed[12+k]+.522*landed[8+k]+.17*landed[k])
 slants.push(landed.slice(0,3));const off=Math.hypot(edge[0]/edge[2]-mark[0]/mark[1],edge[1]/edge[2]-mark[2]/mark[1])
 assert(off<.12,`the edge lands ${off.toFixed(3)} off the mark`)
}
const turn=slants[0][0]*slants[1][0]+slants[0][1]*slants[1][1]+slants[0][2]*slants[1][2]
assert(turn<.85,'the second blow comes from another side')

// Chips fly, lie still and then are gone.
const count=()=>hold(()=>{},3).triangles,before=count(),z=m.elevation(0,-2)
m.woodChips(0,-2,z+1,1.57,12,3,5)
assert(count()>before+100,'chips fly');clock+=1;assert(count()>before,'chips lie on the ground');clock+=3;assert(count()<before+60,'chips are gone')
console.log(`Held tools: ${kinds.length} models, ${points} points, ${Object.keys(held).length} grips, two slants and chips passed`)
