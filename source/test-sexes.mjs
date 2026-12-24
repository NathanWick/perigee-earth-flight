// Males, females, age, horns, group size and rarity, read from the engine
// the way a game reads them.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
const m=new WebAssembly.Instance(new WebAssembly.Module(read('public/earth3d.wasm'))).exports
m.prepare();m.bake()

const names=['physics','universe','wild','lives','kinds','things','wild-traits'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const {species,profiles,wildTraits}=Function('alpine',names+';return {species,profiles:lifeProfiles,wildTraits:globalThis.wildTraits}')({hydro:()=>m})
const type=n=>{const i=species.indexOf(n);assert(i>=0,n);return i}
const id=(i,salt=0)=>(Math.imul(i+1,2654435761)^salt)>>>0
const crowd=(t,age,n=600)=>Array.from({length:n},(_,i)=>wildTraits.of({id:id(i),type:t,scale:m.wildSize(id(i),t,age)}))
const mean=(list,f)=>list.reduce((a,b)=>a+f(b),0)/list.length
const by=(list,sex)=>list.filter(o=>o.sex===sex)

assert.equal(profiles.length,species.length)
for(let t=0;t<species.length;t++){
 const s=profiles[t].sexes,list=crowd(t,1,200)
 assert(s&&s.kg>0&&s.names.length===3,species[t]+' has no sexes')
 assert(list.every(o=>o.stage==='adult'&&o.mass>0&&o.label&&o.trophy>=0&&o.trophy<=100),species[t])
 if(s.males<0){assert(list.every(o=>o.sex==='both'),species[t]);continue}
 // Worker ants and bees are all female.
 if(!s.males){assert(list.every(o=>o.sex==='female'),species[t]);continue}
 assert(by(list,'male').length&&by(list,'female').length,species[t]+' needs both')
 assert(crowd(t,.05,40).every(o=>o.stage==='young'&&!o.antlers),species[t]+' young')
}
// The larger sex is the one that is larger in nature.
for(const [name,sign] of [['Red deer',1],['Lion',1],['Elephant',1],['Walrus',1],['Eagle',-1],['Barn owl',-1]]){
 const list=crowd(type(name),1)
 assert(sign*(mean(by(list,'male'),o=>o.mass)-mean(by(list,'female'),o=>o.mass))>0,name)
}
// Same size young. The hind stops growing, the stag goes on.
{
 const t=type('Red deer'),at=age=>crowd(t,age),size=(age,sex)=>mean(by(at(age),sex),o=>o.mass)
 assert(size(.12,'male')/size(.12,'female')<size(1,'male')/size(1,'female'))
 assert(size(.5,'female')>.97*size(1,'female')&&size(.5,'male')<.97*size(1,'male'))
 assert(by(at(1),'female').every(o=>!o.antlers&&o.trophy===0))
 let last=0
 for(const age of [.26,.36,.46,.6,.8,1]){
  const n=mean(by(at(age),'male'),o=>o.antlers?o.antlers[0]+o.antlers[1]:0)
  assert(n>=last,'points at '+age);last=n
 }
 const heads=by(at(1),'male').map(o=>o.antlers.join('-')),kinds=new Set(heads)
 assert(kinds.size>=5&&heads.some(h=>/^([6-8])-([6-8])$/.test(h))&&heads.some(h=>h[0]!==h[2]),'heads '+[...kinds])
 assert(by(at(1),'male').every(o=>o.antlers.every(n=>n>=1&&n<=8)))
 const best=by(at(1),'male').map(o=>o.trophy)
 assert(Math.max(...best)>90&&Math.min(...best)<85,'trophies vary')
 console.log('Grown stags carry',[...kinds].sort().join(' '))
}
// Both sexes of some kinds carry horns, only one of others.
const carries=(n,sex)=>by(crowd(type(n),1),sex).every(o=>o.horn>0)
assert(carries('Aurora reindeer','female')&&carries('Bison','female')&&carries('Ibex','male'))
assert(!carries('Elk','female'))
// The same animal always reads the same, living, dead or tamed.
{
 const t=type('Red deer'),o={id:id(5),type:t,scale:m.wildSize(id(5),t,.7)},a=JSON.stringify(wildTraits.of(o))
 assert.equal(JSON.stringify(wildTraits.of({id:'local/4',ref:{id:o.id},type:t,k:o.scale})),a)
 assert.equal(JSON.stringify(wildTraits.of({id:'local/4',skinId:o.id,type:t,k:o.scale})),a)
 // Herd and pen animals differ by their place, not by drawing order.
 const herd=Array.from({length:40},(_,index)=>wildTraits.of({id:0,index,group:true,type:t,scale:1}))
 assert(new Set(herd.map(o=>o.sex)).size===2&&herd.every(o=>o.stage==='adult'))
}
// Wild groups are small and rare in open country, and a game can change that.
const c=new Float32Array(m.memory.buffer,m.config(),256);c[20]=c[128]=c[131]=1
let clock=60
function around(x,y){
 clock+=10
 for(let i=0;i<2;i++){
  c.set([x,y,1.72,clock+i*.05,0,-1,1.235,1,0,0,0,0,1,0,1,0,0]);c[21]=m.walkHeight(x,y)
  m.prepareFrame(64,36,1,0);m.visualPass(1)
 }
 const v=new DataView(m.memory.buffer,m.trailTargets(),m.trailCount()*20)
 return Array.from({length:m.trailCount()},(_,i)=>v.getInt32(i*20+4,true))
}
const country=[[9000,14000],[4000,8000],[-9000,2500],[20000,-15000],[14000,9000],[-12000,-9000]]
const count=list=>country.map(([x,y])=>around(x,y).filter(t=>list.includes(t)).length)
const hoofed=['Red deer','Elk','Mountain sheep','Mountain goat','Boar'].map(type)
const usual=count(hoofed),sum=a=>a.reduce((x,y)=>x+y,0)
assert(sum(usual)<8*country.length,'too many at once '+usual)
m.wildCount(-1,200);const crowded=count(hoofed)
assert(sum(crowded)>4*sum(usual)+20,'count setting '+usual+' to '+crowded)
m.wildCount(-2,1);assert.deepEqual(count(hoofed),usual,'reset restores the same animals')
const lion=type('Lion')
assert.equal(sum(count([lion])),0)
m.wildCount(lion,2000);assert(count([lion]).every(n=>n>0),'lions anywhere')
m.wildCount(lion,0);assert.equal(around(0,-3600).filter(t=>t===lion).length,0,'none at home either')
m.wildCount(-2,1);assert(around(0,-3600).filter(t=>t===lion).length>5,'the pride is back')
// Most packs have prey within reach.
{
 const p=new Float32Array(m.memory.buffer,m.fieldPoint(),3),seen=new Set();let fed=0
 for(const t of ['Grey wolf','Snow leopard'].map(type))for(let i=0;i<26;i++)for(let j=0;j<26;j++){
  const x=(i-13)*700,y=(j-13)*700
  if(!m.wildRange(t,x,y)||Math.hypot(p[0]-x,p[1]-y)>360)continue
  const key=t+'/'+p[0];if(seen.has(key))continue
  seen.add(key);fed+=m.preyNear(t,p[0],p[1])
 }
 assert(seen.size>10&&fed>.7*seen.size,'prey near '+fed+' of '+seen.size)
 console.log('Hoofed animals in view per place',usual.join(' '),'· with the count turned up',crowded.join(' '),'· packs near prey',fed+'/'+seen.size)
}
// A game asks for one animal at one place: a grown stag, alone, and real.
{
 const t=type('Red deer'),px=9000,py=14000,here=()=>{around(px,py);const v=new DataView(m.memory.buffer,m.trailTargets(),m.trailCount()*20);return Array.from({length:m.trailCount()},(_,i)=>v.getUint32(i*20,true))}
 const usual=new Set(here()),look=n=>{const [id,scale]=new Float64Array(m.memory.buffer,m.guestLook(t,n),2);return {n,id,...wildTraits.of({id,type:t,scale})}}
 const crowd=Array.from({length:400},(_,i)=>look(i*7919+3)),stag=crowd.find(o=>o.sex==='male'&&o.antlers[0]+o.antlers[1]>=10)
 assert(crowd.every(o=>o.stage!=='young')&&stag,'someone to choose from')
 let spot;for(let a=0;a<40&&!spot;a++){const x=px+45*Math.cos(a),y=py+45*Math.sin(a);if(m.guestFits(t,x,y))spot=[x,y]}
 const slot=m.guestPut(t,stag.n,...spot);assert(slot>=0)
 const seen=here();assert.equal(seen.filter(id=>id===stag.id).length,1,'it is there');assert(seen.filter(id=>!usual.has(id)).length<=2,'and brought no herd')
 const at=()=>{const p=m.guestSpot(slot,stag.id);return p?Array.from(new Float64Array(m.memory.buffer,p,3)):null}
 assert(at()[0]===1&&Math.hypot(at()[1]-px,at()[2]-py)<80)
 m.eraseAnimal(stag.id);assert.equal(at()[0],0,'a lost one is known to be lost');assert(!here().includes(stag.id));m.clearErased()
 m.guestLeave(slot,stag.id);here();around(px+4000,py);assert.equal(at(),null,'it leaves once out of sight');assert(!here().includes(stag.id))
}
console.log('One chosen animal comes, is real and leaves')
