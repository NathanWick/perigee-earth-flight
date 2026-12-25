// Sit by one natural pond and write down who comes to drink. Animals come a
// few at a time, stay briefly, leave again, and different kinds take turns.
// To watch longer: node source/test-pond-visits.mjs [minutes] [x y]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const [minutes=6,wantX=0,wantY=-3600]=process.argv.slice(2).map(Number)
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1);m.pondsOn(1)
const species=Function(['wild','lives','kinds'].map(n=>readFileSync('public/'+n+'.js','utf8')).join('\n')+';return species')()
const at=m.pondNear(wantX,wantY,2500)
const [px,py,level,radius]=new Float32Array(m.memory.buffer,at,4)
const x=px+radius+16,y=py
let time=30
const plan=id=>new Float32Array(m.memory.buffer,m.wildPlan(id),14)
const visits=[],open=new Map(),where=new Map()
let crowd=0,moments=0,catches=0,victim=0,flights=0
for(let j=0;j<minutes*600;j++){
 time+=.1
 c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
 c[20]=c[128]=c[131]=c[134]=1;c[144]=2;c[147]=0;c[21]=m.elevation(x,y)
 c.set([1,-.6,-.42,.67,1,.45,-.6,-.42,.67],170)
 m.prepareFrame(64,36,1,0);m.visualPass(1)
 if(j%5)continue
 const n=m.trailCount(),f=new Float32Array(m.memory.buffer,m.trailTargets(),n*5),g=new Uint32Array(f.buffer,f.byteOffset,n*5)
 const kinds=new Set(),here=new Set()
 for(let k=0;k<n*5;k+=5){
  const id=g[k],type=g[k+1],ptr=m.wildCondition(id);if(!ptr)continue
  const action=new Float32Array(m.memory.buffer,ptr,4)[3],d=Math.hypot(f[k+2]-px,f[k+3]-py)-radius
  where.set(id,[species[type],d,action])
  if(action===4&&d<25)flights++
  if(action!==18||d>8)continue
  here.add(id);kinds.add(type)
  if(!open.has(id)){open.set(id,{who:species[type],from:time});visits.push(open.get(id))}
  open.get(id).to=time
 }
 for(const [id,v] of open)if(time-v.to>4)open.delete(id)
 if(here.size){moments++;if(kinds.size>1)crowd++}
 const kill=m.wildCatch(),v=kill&&new Float64Array(m.memory.buffer,kill,3)
 if(v&&v[0]!==victim){victim=v[0];catches++}
}
const stay=visits.map(v=>v.to-v.from).sort((a,b)=>a-b),mid=stay[stay.length>>1]
if(process.argv.length>2){
 for(const v of visits)console.log((v.from/60).toFixed(1)+' min',v.who,(v.to-v.from).toFixed(1)+' s')
 const near=[...where].map(([,w])=>w).sort((a,b)=>a[1]-b[1]).slice(0,12)
 console.log('around',near.map(w=>w[0]+' '+w[1].toFixed(0)+' m a'+w[2]).join(' · '))
 const all=[...where.keys()].filter(id=>m.wildPlan(id)).map(id=>plan(id)[3])
 console.log('know water',all.filter(Boolean).length,'of',all.length)
}
console.log('Pond at',px.toFixed(0),py.toFixed(0),'· visits',visits.length,'· kinds',new Set(visits.map(v=>v.who)).size,'· typical stay',mid?.toFixed(1),'s · moments with more than one kind',Math.round(100*crowd/Math.max(1,moments))+'%','· flights',flights,'· catches',catches)
if(process.argv.length<3){
 assert(visits.length>=10,'animals come to drink '+visits.length)
 assert(new Set(visits.map(v=>v.who)).size>=3,'of several kinds')
 assert(mid>6&&mid<24,'they drink their fill and leave '+mid)
 assert(crowd/moments<.4,'one kind at a time '+crowd/moments)
}
