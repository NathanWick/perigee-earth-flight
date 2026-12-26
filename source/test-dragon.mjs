// The resident dragon in Clock Square: what is drawn, what can be touched,
// how it reacts to a visitor and where it stands in worlds with old builds.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
globalThis.worldContent={register(){},get:()=>true}
const {civic}=cityFixture()
const place=civic.dragon
assert(m.dragonHere())
const c=new Float32Array(m.memory.buffer,m.config(),256)
let clock=0
// Look at the square from an offset. Returns the drawn vertices with
// camera axes, or the median cost of the pass.
function view(x,y,h,frames=1,dt=.05,yaw=0,pitch=0){
 const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),times=[]
 let list
 for(let i=0;i<frames;i++){
  c.set([place.x+x,place.y+y,h,clock+=dt,0,0,1.235,cy,-sy,0,-sy*sp,-cy*sp,cp,sy*cp,cy*cp,sp,0])
  c[20]=c[128]=c[174]=1;c[21]=place.z;c.set([1,-.46,-.62,.64,1],170)
  m.prepareFrame(960,540,1,0)
  const t=performance.now(),end=m.visualPass(2)
  times.push(performance.now()-t)
  const n=m.dragonRange()
  list=new Float32Array(m.memory.buffer,m.geometry()+(end-n)*16,n*4)
 }
 for(let i=0;i<list.length;i++)if(i%4<3)assert(Number.isFinite(list[i]))
 return {n:list.length/4,list,cost:times.sort((a,b)=>a-b)[frames>>1]}
}
const near=view(0,-30,1.72,60),far=view(0,-420,60,20,.05,0,-.1),gone=view(0,-1700,60)
assert(near.n>9000&&near.n<60000,'near triangles '+near.n/3)
assert(far.n>300&&far.n<near.n/3,'distant detail '+far.n/3)
assert.equal(gone.n,0);assert.equal(view(0,-30,1.72,1,.05,Math.PI).n,0,'behind the camera')
// It keeps moving while it stands: mean shape differs a few seconds later.
const a=Float32Array.from(view(-22,-3,7,1,.05,Math.PI/2).list),b=view(-22,-3,7,1,1.6,Math.PI/2).list
assert(a.some((v,i)=>i%4<3&&Math.abs(v-b[i])>.05),'frozen dragon')
// The head follows a visitor from one side to the other.
function snout(x){
 clock=100*49+20 // folded wings
 const {list}=view(x,-26,1.72,120,.05,0,.2)
 let best=-1e9,at=0
 for(let i=0;i<list.length;i+=4){
  // Undo the .2 rad tilt. The snout is the closest thing above 10 m.
  const up=list[i+1]*Math.cos(.2)+list[i+2]*Math.sin(.2)+1.72,north=list[i+2]*Math.cos(.2)-list[i+1]*Math.sin(.2)
  if(up>9.5&&-north>best){best=-north;at=list[i]+x}
 }
 return at
}
const west=snout(-13),east=snout(13)
assert(west<-.9&&east>.9,'gaze '+[west,east])
// Feet, back and tail are solid. The path to the clocktower stays open.
const z=place.z
for(const [x,y] of [[1.5,-2.5],[-1.5,-2.5],[1.4,2.8],[-1.4,2.8]])assert(m.torchSolid(place.x+x,place.y+y,z+.4),'foot '+[x,y])
assert(m.elevation(place.x,place.y)>z+7,'back');assert(m.torchSolid(place.x,place.y+15.5,z+2.1),'tail')
for(let y=-22;y<9;y+=.25)for(const x of [-.9,0,.9]){
 assert(m.footing(place.x+x,place.y+y,z+.3)<z+.3,'blocked path '+[x,y])
 assert(m.ceiling(place.x+x,place.y+y,z+.3)>z+2.5,'headroom '+[x,y])
}
// The square's stalls, trees, lamps and benches stay clear of the whole body.
for(let x=-18;x<=18;x++)for(let y=-48;y<-9;y++)
 assert(m.ceiling(place.x+x,place.y+y,z+.3)>z+16&&m.footing(place.x+x,place.y+y,z+.3)<z+.3,'room in front '+[x,y])
// A blast removes it with its contacts. Undo restores it.
const hole=[Math.round(place.x),Math.round(place.y),6,44]
assert(m.edit(...hole));assert(!m.dragonHere());assert.equal(view(0,-30,1.72).n,0)
assert(!m.torchSolid(place.x+1.5,place.y-2.5,z+.4))
m.resetWorld();m.seedVillage();m.seedPark()
// While somebody rides it, nothing of it is left behind.
assert(m.dragonHere());m.dragonOut(1)
assert(!m.dragonHere());assert.equal(view(0,-30,1.72).n,0);assert(!m.torchSolid(place.x+1.5,place.y-2.5,z+.4)&&m.elevation(place.x,place.y)<z+1)
m.dragonOut(0)
assert(m.dragonHere()&&view(0,-30,1.72).n>9000)
console.log('Dragon drawn, animated, watching, solid, passable and removable')
// It stands in the city's own square, and goes with the city when a solo
// world gives it the second site. Everyone in a room sees the first.
assert(Math.hypot(place.x-metro.square[0],place.y-metro.square[1])<12&&place.z===metro.grade)
const code=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
function install(log){
 const data=new Map(),worldVault={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
 const q=Function('$','worldVault',code+';return civic')(()=>({}),worldVault);globalThis.worldVault=worldVault;q.install(m,log);return q
}
const first=[place.x,place.y],here=q=>[q.dragon.x,q.dragon.y]
assert.deepEqual(here(install([])),first)
const moved=install([['log',place.x+3,place.y-4,z,10]]),second=here(moved)
assert(second[1]<first[1]-3000);assert(m.dragonHere())
assert.equal(m.elevation(place.x,place.y),m.terrainLevel(place.x,place.y),'old site clear')
assert(m.elevation(...second)>m.terrainLevel(...second)+7,'no back at the second site')
assert(moved.sync(true));assert.deepEqual(here(moved),first);assert(!moved.sync(true))
assert(moved.sync(false));assert.deepEqual(here(moved),second)
install([]);delete globalThis.worldVault
console.log('Old builds and shared rooms respected')
console.log('CPU ms, near '+near.cost.toFixed(2)+' ('+Math.round(near.n/3)+' triangles), 420 m '+far.cost.toFixed(2)+' ('+Math.round(far.n/3)+')')
