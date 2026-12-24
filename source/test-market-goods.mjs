import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import vm from 'node:vm'
const m=new WebAssembly.Instance(new WebAssembly.Module(read(process.argv[2]||'public/earth3d.wasm'))).exports
m.prepare();m.bake();m.seedVillage()
const store=new Map([['perigee.kits.v1',JSON.stringify({base:'trip',imports:[],toggles:{}})]])
const s={walk:true,body:0,third:false,tilt:.3,yaw:Math.PI/2,jump:0,time:0}
const env=vm.createContext({s,worldVault:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},alpine:{hydro:()=>m,local:q=>[q.x,q.y]},Event,notify(){},panel:'',paused:false})
for(const f of ['content-registry','market-place','market','aiming','cargo'])vm.runInContext(read('public/'+f+'.js','utf8'),env)
const {cargo,marketGoods:g,marketPlace:z,worldContent:w}=env
m.groundsStart(0,0,0,0,0,0);z.install(m,true);m.groundsFinish()
const c=new Float32Array(m.memory.buffer,m.config(),256),p=new Float32Array(m.memory.buffer,m.playerPose(),41)
const rows=new Float32Array(m.memory.buffer,m.productBatch(),256*11)
const grip=new Float32Array(m.memory.buffer,m.productCount(0),7)
const frame=()=>{rows.fill(0);g.frame(s)}
const row=predicate=>{
 for(let j=0;j<256&&rows[j*11+4];j++){
  const r=rows.subarray(j*11,j*11+11)
  if(predicate(r))return r
 }
}
const near=(x,y)=>Math.abs(x-y)<.0001
assert.equal(w.list('product').length,80)
assert.equal(new Set(g.items.map(i=>i.name)).size,80)
assert.equal(new Set(z.shelves.map(i=>i.aisle)).size,40)
for(const i of g.items){
 const slot=z.shelves[i.shelf],at=g.display(i.shelf)
 Object.assign(s,{x:slot.x,y:slot.y,feet:slot.z})
 g.aim(i);frame()
 assert(i.price>0&&i.weight>0&&i.height>0&&i.depth>0&&i.width>0)
 const r=row(r=>r[10])
 assert(r&&r[4]===i.model&&r[5]===i.color&&r[9])
 assert(near(r[0],at.x)&&near(r[1],at.y)&&near(r[2],at.z))
 assert(near(r[2]-i.height*.5,slot.display.z-.22+.032))
}
function render(){
 c.set([s.x,s.y,1.72,1,0,0,1.235,0,-1,0,.34,0,.941,.941,0,-.34,0])
 c[20]=c[128]=c[170]=c[174]=c[178]=1;c[21]=s.feet
 p[0]=1;p[4]=+s.third
 m.prepareFrame(360,240,1,0)
 const a=m.triangles(),b=m.visualPass(8),end=m.visualPass(9)
 assert(end>b,'player arm pass')
 return b-a
}
const stocked=render()
assert(stocked>100)
assert(cargo.grab())
cargo.step(.17,s);frame()
assert(!row(r=>r[10]));assert.equal(grip[3],1);assert(grip[6]>.5)
const mid=grip[0]
cargo.step(.5,s);frame()
assert.equal(cargo.holding,79)
assert(grip[0]<mid)
assert(render()>100)
const first=grip.slice()
s.third=true;frame()
assert(!near(first[2],grip[2]))
assert(render()>100)
Object.assign(cargo.cart,{x:s.x+1.03,y:s.y,z:s.feet,yaw:s.yaw,pushed:true})
assert(cargo.stow('cart'))
cargo.step(.1,s);frame()
assert.equal(grip[3],1)
cargo.step(.5,s);frame()
assert.equal(grip[3],3)
assert(row(r=>r[4]===20))
const vase=row(r=>r[5]===g.items[79].color)
assert(vase&&!vase[9]&&near(vase[2],s.feet+.38+g.items[79].height/2))
assert(render()>stocked)
assert(cargo.pull('cart'));cargo.step(.5,s)
assert(cargo.stow('box'));cargo.step(.5,s);cargo.step(.5,s)
assert(cargo.carryBox());frame()
assert.equal(grip[3],2)
assert(row(r=>r[4]===21))
assert.equal(cargo.items('box')[0],79)
w.toggle('market');frame()
assert.equal(grip[3],0);assert(!row(()=>true))
assert(render()<stocked)
console.log('Market models · 80 shelf slots, first and third person reach, hand, cart, box and disabled pack passed')
