// Leave a herd, let time pass, and come back. Animals should have carried
// on: the same individuals, near where they live, with needs that moved
// on from the ones they had, and no jump as the close simulation resumes.
import assert from 'node:assert/strict'
import {m} from './earth-fixture.mjs'
const c=new Float32Array(m.memory.buffer,m.config(),256)
m.worldStreams(1);m.liveFlow(1)
c[131]=1;c[144]=2;c[170]=c[174]=1;c[177]=.6;c[178]=.8;c[173]=.35
let time=2
function frame(x,y,dt=.1,step=.1){
 for(let left=dt;left>1e-6;left-=step){
  time+=Math.min(step,left)
  c.set([x,y,1.72,time,0,0,1.235,1,0,0,0,0,1,0,1,0,0])
  c[20]=c[128]=1;c[21]=m.elevation(x,y);c[134]=1;c[147]=0
  m.prepareFrame(192,108,1,0);m.visualPass(1)
 }
}
function herd(t){
 const f=new Float32Array(m.memory.buffer,m.trailTargets(),m.trailCount()*5)
 const g=new Uint32Array(f.buffer,f.byteOffset,f.length),out=new Map()
 for(let j=0;j<f.length;j+=5)if(t===undefined||g[j+1]===t){
  const p=pose(g[j]);if(p)out.set(g[j],{x:f[j+2],y:f[j+3],type:g[j+1],...p})
 }
 return out
}
function pose(id){
 const p=m.wildCondition(id);if(!p)return
 const [hunger,thirst,ill,action]=new Float32Array(m.memory.buffer,p,4)
 return {hunger,thirst,ill,action}
}
const site=t=>{assert(m.territory(t));return [c[150],c[151],c[153]]}
const legal=(o,why)=>{
 assert(!m.modified(Math.floor(o.x),Math.floor(o.y)),why+' inside a build')
 assert(m.waterDepth(o.x,o.y)<.9,why+' left in deep water')
}
// Land species with different diets and habits, in different reserves.
for(const t of [0,3,7,16]){
 const [x,y,radius]=site(t)
 m.clearErased()
 frame(x,y,8)
 const before=herd(t)
 assert(before.size,'no herd '+t)
 for(const gap of [1.5,45,5000]){
  // Contacts are listed up to 105 m. Follow the ones well inside that.
  const left=new Map([...herd(t)].filter(([,a])=>Math.hypot(a.x-x,a.y-y)<70))
  // Nothing is simulated or drawn here in between.
  time+=gap
  frame(x,y,.05)
  const back=herd(t)
  let same=0,far=0
  for(const [id,a] of left){
   const b=back.get(id);if(!b)continue
   same++;legal(b,'species '+t)
   const d=Math.hypot(b.x-a.x,b.y-a.y)
   far=Math.max(far,d)
   assert(d<=gap*12+1,'teleported '+d)
   assert(d<radius*3+45,'left its territory '+d)
   for(const k of ['hunger','thirst'])assert(b[k]>=0&&b[k]<=Math.max(a[k],.61),t+' '+k+' '+b[k])
   // Too short to eat or drink much. Needs have to follow on.
   if(gap<=1.5)for(const k of ['hunger','thirst'])assert(Math.abs(a[k]-b[k])<.3,'needs reset')
  }
  assert(same>=left.size*.9,'lost animals '+t+' '+same+'/'+left.size)
  const acts=new Set([...back.values()].map(a=>a.action))
  console.log('species',t,'away',gap,'s · back',same+'/'+left.size,'· moved up to',far.toFixed(1),'m · activities',[...acts].join(','))
  frame(x,y,2)
  assert([...herd(t).keys()].filter(id=>left.has(id)).length>=left.size*.9)
 }
}
// A distant herd is the same herd. Walk out past the simulated range and
// back while following individuals, frame by frame.
{
 const [x,y]=site(7)
 frame(x,y,5)
 let last=herd(7),worst=0,checked=0
 for(const at of [60,100,134,150,190,150,134,100,60,0]){
  for(let j=0;j<8;j++){
   frame(x+at,y,.1)
   for(const [id,b] of herd(7)){
    const a=last.get(id)
    if(a?.time){
     worst=Math.max(worst,Math.hypot(b.x-a.x,b.y-a.y)/Math.max(.1,time-a.time));checked++
    }
    last.set(id,{...b,time})
   }
  }
 }
 console.log('walk out and back, fastest apparent movement',worst.toFixed(1),'m/s over',checked)
 assert(checked>100&&worst<12,'an animal jumped between distant and close simulation')
}
// Build over where they stood. Nobody may come back inside a wall.
{
 const [x,y]=site(0)
 frame(x,y,5)
 const deer=[...herd(0).entries()]
 for(const [,a] of deer.slice(0,2)){
  const u=Math.floor(a.x),v=Math.floor(a.y),top=Math.round(m.elevation(a.x,a.y))
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let z=0;z<3;z++)m.edit(u+i,v+j,top+z,3)
 }
 time+=90;frame(x,y,.05)
 const back=herd(0)
 for(const [,a] of back)legal(a,'after building')
 assert(deer.filter(([id])=>back.has(id)).length>=deer.length-2)
 console.log('Built over, returned',back.size)
}
// Birds and swimmers follow the territory clock but keep their needs.
for(const t of [10,20,12]){
 const [x,y]=site(t)
 frame(x,y,10)
 const left=herd(t);if(!left.size)continue
 // A bird high overhead has no needs of its own until it comes near.
 for(const id of [...left.keys()])if(m.animalAssessment(id))m.seasonNeeds(id,.45,.1,0);else left.delete(id)
 time+=6;frame(x,y,.05)
 const back=herd(t)
 for(const [id,a] of back)if(left.has(id))assert(a.hunger>.2&&a.hunger<.51,'needs were reset '+t+' '+a.hunger)
 console.log('species',t,'kept needs',back.size)
}
// Hungry and thirsty animals see to it themselves, whether a distant
// observer draws every frame or nobody looks at all.
// Horses have grass here but no open water. Ducks and boar-sized waders
// at the delta have both.
for(const [t,need] of [[7,'hunger'],[17,'thirst'],[124,'thirst']])for(const watched of [true,false]){
 const [x,y]=site(t)
 frame(x,y,6)
 const ids=[...herd(t).keys()].slice(0,8)
 for(const id of ids)m.seasonNeeds(id,need==='hunger'?.6:.1,need==='thirst'?.6:.1,0)
 if(watched)frame(x+165,y,90,.5);else time+=90
 frame(x,y,.05)
 const met=ids.map(pose).filter(o=>o&&o[need]<.4).length
 console.log('species',t,watched?'watched from afar':'unwatched',met,'of',ids.length,'met their',need)
 assert(ids.length&&met>=ids.length*.6)
}
// A drink lasts about a day, and an hour away costs only a little.
{
 const [x,y]=site(7)
 const ids=[...herd(7).keys()].slice(0,8)
 for(const id of ids)m.seasonNeeds(id,.1,.1,0)
 time+=3600;frame(x,y,.05)
 for(const o of ids.map(pose))if(o)assert(o.hunger<.2&&o.thirst<.2,'drained in an hour')
}
// Older saves hold parched animals on land with no water. They recover.
{
 const [x,y]=site(7)
 const ids=[...herd(7).keys()].slice(0,8)
 frame(x,y,3)
 for(const id of ids)m.seasonNeeds(id,.2,.98,0)
 frame(x,y,6)
 const parched=ids.map(pose).filter(o=>o&&o.thirst>.4).length
 console.log('Parched arrivals on dry land',ids.length,'still thirsty',parched)
 assert(ids.length&&!parched)
}
console.log('Animals carried on while away')
