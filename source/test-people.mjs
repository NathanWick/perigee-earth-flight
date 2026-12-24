// Village residents and crew without an outfit share source/people.h. Check
// that everyone is drawn, looks different and stays inside the vertex budget.
import {readFileSync as read} from 'node:fs'
import assert from 'node:assert/strict'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()
const view=(at,n)=>new Float32Array(m.memory.buffer,at,n)
const c=view(m.config(),256),kit=view(m.crewKit(),55),faces=view(m.crewFaces(),11),scene=view(m.trailObjects(),512),pose=view(m.trailGestures(),192)
const sun=[.46,-.62,.64]
function stage(low=false,time=1.4){
 c.fill(0);kit.fill(0);faces.fill(0);scene.fill(0);pose.fill(0)
 c.set([0,-3.6,1.15,time,0,-1,1.235,1,0,0,0,0,1,0,1,0,0],0)
 c[20]=c[128]=c[170]=c[131]=c[132]=c[134]=1;c[144]=low?2:1
 c.set([1,...sun,.7,.45,...sun],170);c[21]=m.elevation(0,-3.6)
}
function draw(){
 m.prepareFrame(960,540,1,0)
 const from=m.visualPass(1),to=m.visualPass(2),v=view(m.geometry()+from*16,(to-from)*4).slice()
 let key=v.length
 for(let i=0;i<v.length;i+=4)assert(Number.isFinite(v[i]+v[i+1]+v[i+2]),'finite vertex')
 for(const n of new Uint32Array(v.buffer))key=Math.imul(key,31)+n|0
 return {count:v.length/4,key,v}
}
const resident=(kind,distance,stride=0)=>{c[247]=1;scene.set([kind,0,-3.6+distance,m.elevation(0,-3.6+distance),-Math.PI/2,stride,0,0])}
const crew=(n,distance,style=0)=>{
 c[25]=n
 for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.9;c.set([x,distance,0,Math.PI,0,1],26+6*i);kit[5*i+1]=style<<3;faces[i]=i}
}
// Four trolls and four people, each cheaper with distance and still drawn far away.
const looks=new Set()
for(const trolls of [1,0])for(const kind of [3,4,5,6]){
 m.villageTrolls(trolls)
 const cost=[2.5,16,80].map(d=>{stage();resident(kind,d);const r=draw();if(d<3)looks.add(r.key);return r.count})
 assert(cost[0]>6000&&cost[0]<(trolls?52000:36000),'resident '+kind+' close '+cost[0])
 assert(cost[1]<cost[0]*.6&&cost[2]<cost[1]*(trolls?.7:.6)&&cost[2]>600,'resident '+kind+' detail '+cost)
}
assert.equal(looks.size,8)
// A wave moves the hand, a stride moves the boots.
for(const trolls of [1,0]){
m.villageTrolls(trolls)
stage();resident(4,3);const still=draw();stage();resident(4,3);pose[1]=1;assert.notEqual(draw().key,still.key)
stage();resident(4,3,1);view(m.trailPhases(),64)[0]=1.2;assert.notEqual(draw().key,still.key)
// Flinching and falling keep every corner finite.
stage();resident(4,3);pose[2]=1;assert.notEqual(draw().key,still.key)
stage();resident(5,3,-1.54);assert(draw().count>6000)
}
// Every crew face is a different person.
const people=new Set()
for(let i=0;i<12;i++){stage();crew(1,2.4);faces[0]=i;people.add(draw().key)}
assert.equal(people.size,12)
// A full room, and the same room on low detail.
stage();crew(11,9);const room=draw().count;stage(true);crew(11,9);const low=draw().count
assert(room<150000,'full room '+room);assert(low<room*.95,'low detail room '+low)
// Outfits and out-of-range faces from the network stay harmless.
stage();crew(1,4,31);faces[0]=9e9;kit[1]=1e9;draw();faces[0]=NaN;draw();faces[0]=-4;draw()
// Names keep their face, and nobody in a room shares one.
const source=read('public/session.js','utf8'),at=source.indexOf(' function faceOf'),end=source.indexOf('\n }\n',at)+3
const peers=new Map(),faceOf=Function('peers','callsign',source.slice(at,end)+';return faceOf')(peers,id=>id)
for(let i=0;i<11;i++)peers.set('Friend '+i,{})
const given=[...peers].map(([n,p])=>faceOf(p,n))
assert.equal(new Set(given).size,11);assert.deepEqual([...peers].map(([n,p])=>faceOf(p,n)),given)
console.log('Residents and crew: 4 trolls, 4 people, 12 crew faces, full room',room,'vertices,',low,'on low detail')
