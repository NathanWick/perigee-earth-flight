import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake()
const s={walk:true,body:0,x:0,y:-36}
const env=vm.createContext({alpine:{local:q=>[q.x,q.y],hydro:()=>m}})
vm.runInContext(read('public/plumbing-art.js','utf8'),env)
const art=env.plumbingArt,c=new Float32Array(m.memory.buffer,m.config(),256)
const rows=new Float32Array(m.memory.buffer,m.plumbingBatch(),9*14)
const near=(x,y)=>Math.abs(x-y)<.0001
const p=new Float32Array(m.memory.buffer,m.playerPose(),41)
const w={x:0,y:-32.52,z:0,depth:2.4,yaw:Math.PI/2,wet:false,tip:null,pipe:[],pump:false,held:false,flow:0}
function draw(sites,q=s){
 c.set([q.x,q.y,1.72,1,0,0,1.235,1,0,0,0,.34,.941,0,.941,-.34,0])
 c[20]=c[128]=c[170]=c[174]=c[178]=1;c[21]=0
 p[0]=1
 rows.fill(0);art.frame(q,sites)
 m.prepareFrame(360,240,1,0)
 const a=m.triangles(),b=m.visualPass(8),end=m.visualPass(9)
 return [b-a,end-b]
}
const empty=draw([])
const dry=draw([w])
assert(dry[0]>empty[0]+100)
assert.equal(rows[6],1);assert.equal(rows[15],0)
w.wet=true;w.tip=[.24,-31.62,.87];w.target=[.4,-31.62,0]
const closed=draw([w])
assert(closed[0]>dry[0])
assert.equal(rows[15],5);assert.equal(rows[24],6)
assert(near(rows[9],0)&&near(rows[10],-31.62)&&near(rows[11],.82))
assert.equal(rows[25],0)
w.flow=1.4
const open=draw([w])
assert(open[0]>closed[0]);assert(near(rows[25],w.flow))
assert.deepEqual(draw([{...w,flow:0}]),closed)
w.pump=true;w.pipe=[[1,-31,.14],[1,-33,.12]]
w.held=true;w.tip=[.17,-35.45,1.36];w.target=[0,-33.6,0]
const active=draw([w])
assert(active[0]>dry[0])
for(const [i,kind] of [1,4,3,3,5,6].entries())assert.equal(rows[9*i+6],kind)
for(let i=0;i<3;i++){
 assert(near(rows[36+i],w.pipe.at(-1)[i]))
 assert(near(rows[45+i],w.tip[i]))
 assert(near(rows[48+i],w.target[i]))
}
assert.deepEqual(draw([]),empty,'removal clears curved hose, jet and grasp')
const inlet={...w,intake:true,held:false}
draw([inlet])
assert.equal(rows[6],2)
for(const [i,v] of [w.x,w.y,w.z].entries())assert(near(rows[18+i],v))
assert.deepEqual(draw([inlet],{...s,body:1}),empty,'off-world stale props')
console.log('Plumbing models · rotated well, coil, pipes, pump, jet on/off, held hose, intake, removal and body transition passed')
