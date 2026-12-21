// Pick the actual rock shell. Probe both the previous cell traversal
// and the rendered faces in a great cavern and a surveyed gallery.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
const source=readFileSync('public/forge.js','utf8')
const target=Function('s','alpine','m',source.slice(source.indexOf(' function shovelRay('),
 source.indexOf(' // Explicit site preparation'))+'return (reach)=>rockTarget(s.feet,true,reach)')
function site(x,y,z,angle){
 const s={feet:z,yaw:angle,tilt:0,walk:true},alpine={local:()=>[x,y]}
 const aim=target(s,alpine,m)
 function draw(){
  const a=Math.sin(s.yaw),b=Math.cos(s.yaw)
  c.set([x,y,1.72,42,.42,.3,1.19,b,-a,0,0,0,1,a,b,0,0])
  c[128]=c[20]=1;c[21]=z;c[241]=x-c[0];c[242]=y-c[1]
  c[170]=c[174]=1;c[173]=.89;c[178]=.89
  m.prepareFrame(824,480,2,0)
  for(let i=0;i<10;i++)m.visualPass(i)
  m.finishFrame?.()
  assert(m.rockUsage(1)>0)
 }
 draw()
 function ray(){return [x,y,z+1.72,Math.sin(s.yaw),Math.cos(s.yaw),0,24]}
 const legacy=()=>m.digRay(...ray())
 const mesh=(reach=24)=>m.digFace(...ray().slice(0,6),reach)
 return {aim,draw,s,legacy,mesh}
}
const great=site(18153588,-720151,16.71,457*Math.PI/360)
assert(!great.legacy(),'grazing ray used to miss all rock in range')
const impact=great.aim(24)
assert(impact.d>23&&impact.d<24)
// A torch bolt entering the last few metres of its flight must see
// the same surface as a continuous beam from the eye.
const u=Math.sin(great.s.yaw),v=Math.cos(great.s.yaw)
const last=m.digFace(18153588+21*u,-720151+21*v,16.71+1.72,u,v,0,3)
assert(last,'short ray from a distant bolt')
assert(Math.abs(new Float64Array(m.memory.buffer,last,13)[8]+21-impact.d)<.001)
assert.equal(impact.op,34)
assert.equal(impact.x,18153569)
assert.equal(impact.y,-720167)
assert(great.aim(4.55).error,'explicit short reach still applies to short tools')
let distant=0
for(let i=0;i<360;i++){
 great.s.yaw=i*Math.PI/180
 const face=great.mesh(120)
 if(!face)continue
 const [x,y,z,,,,,,d]=new Float64Array(m.memory.buffer,face,13)
 if(d<=25)continue
 const hit=great.aim(120)
 assert.deepEqual(hit.face,[x,y,z])
 assert(Math.abs(hit.d-d)<.001)
 distant++
}
assert(distant>0,'visible distant walls in a great chamber must be accessible')
const hall=site(-131073,107,37.19,0)
let visible=0,behind=0,close=0
const rev=m.worldRevision()
for(let i=0;i<720;i++){
 hall.s.yaw=i*Math.PI/360
 const p=hall.mesh()
 if(!p)continue
 const [x,y,z,a,b,,,,d]=new Float64Array(m.memory.buffer,p,13)
 const prev=hall.legacy()
 if(prev&&new Float64Array(m.memory.buffer,prev,9)[8]>d+1)behind++
 const t=hall.aim(24)
 assert(!t.error,t.error)
 assert.deepEqual(t.face,[x,y,z])
 assert(Math.hypot(...t.normal)>.999)
 assert(Math.abs(t.d-d)<.001)
 assert([a,a+1].includes(t.x)&&[b,b+1].includes(t.y))
 assert(m.digVolume(t.x,t.y,t.value,t.op)>0)
 if(d<4.54){
  assert.deepEqual(hall.aim(4.55).face,t.face)
  close++
 }
 visible++
}
assert(visible>100&&behind&&close)
assert.equal(m.worldRevision(),rev,'hover never excavates')
hall.s.yaw=171*Math.PI/360
const hit=hall.aim(24)
assert(m.edit(hit.x,hit.y,hit.value,hit.op))
assert(!hall.mesh(),'edits invalidate the old face index before the next frame')
hall.draw()
const next=hall.aim(24)
assert(next.d>hit.d+.5,'first cut exposes the next wall')
console.log('Cave laser and shovel picked',visible,'faces including',behind,'where the old ray reached behind the surface')

// Three close air spans leave two 7 cm rock layers in the same metre
// column. The previous height guess hit the lower layer and reported a
// successful edit without moving the visible face by even a millimetre.
m.resetWorld()
for(let i=-6;i<=6;i++)for(let j=-43;j<=-30;j++){
 if(i>=-1&&i<=0&&j>=-37&&j<=-36)continue
 for(let cm=-1200;cm<=-590;cm+=219)m.edit(i,j,cm,34)
}
for(let k=0;k<3;k++)m.edit(-1,-36,-1030+k*95,33)
const ledge=site(-.5,-39.6,-12,0)
ledge.s.tilt=-.78
const contact=ledge.aim(24)
assert(contact.d>4&&contact.d<4.4)
assert.deepEqual(contact.face,ledge.aim(4.55).face)
assert.equal(contact.value,-764,'cut the original face at -7.52 m')
assert(m.edit(contact.x,contact.y,contact.value,contact.op))
ledge.draw()
assert(ledge.aim(24).d>contact.d+2,'the same cursor must see past the cut')
console.log('Cut a thin carved ledge and exposed the wall behind it')
