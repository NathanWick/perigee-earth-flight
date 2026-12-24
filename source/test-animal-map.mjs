// The animals on the maps, with the real engine: the picture of an animal
// stands where that animal is, nobody is counted twice, one kind in one place
// shares a picture, and pictures and names never cover each other.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {m} from './earth-fixture.mjs'
const read=name=>readFileSync('public/'+name+'.js','utf8')
const c=new Float32Array(m.memory.buffer,m.config(),256)
let now=1e4,near=[],camera=null,pens=[]
const s={h:1.7,body:0,at:[0,0]},root={worldVault:{current:{id:'a'}}}
const make=()=>Function('globalThis','s','alpine','trail','earthChart','performance','park',['wild','lives','animal-map'].map(read).join('\n')+';return [globalThis.animalMap,species,lifeProfiles]')(
 root,s,{hydro:()=>m,local:()=>s.at},{nearby:()=>near},{get camera(){return camera}},{now:()=>now},{clock:()=>0,populate:(x,y,t,push)=>pens.forEach(push)})
const [map,species,profiles]=make()
let time=100
function visit(x,y){
 s.at=[x,y]
 for(let i=0;i<20;i++){
  c.set([x,y,1.72,time+=.1,0,0,1.235,1,0,0,0,0,1,0,1,0,0]);c[128]=c[20]=1;c[21]=m.elevation(x,y)
  m.prepareFrame(192,108,1,0);m.visualPass(1)
 }
 const n=m.trailCount(),f=new Float32Array(m.memory.buffer,m.trailTargets(),5*n),u=new Uint32Array(f.buffer,f.byteOffset,5*n)
 near=[];for(let i=0;i<5*n;i+=5)near.push({id:u[i],type:u[i+1],x:f[i+2],y:f[i+3]})
}
const look=()=>{now+=600;return map.read()}
const total=l=>l.reduce((n,o)=>n+o.n,0)
const crawls=t=>profiles[t].family==='Bugs'

for(const [name,x,y] of [['village',0,-4],['savanna',0,-3600],['forest',1500,-2100],['open country',9000,12000]]){
 visit(x,y)
 const list=look()
 assert(map.homes.length>20,name+': the herds around are found at once')
 // Every animal beside the player is on the map, on its own spot.
 for(const o of near)if(!crawls(o.type))assert(list.some(q=>q.type===o.type&&q.x===o.x&&q.y===o.y),name+': '+species[o.type]+' is missing')
 assert(!list.some(o=>crawls(o.type)),'crawlers stay off the maps')
 assert(list.every(o=>o.d<map.large&&o.n>0)&&list.every((o,i)=>!i||o.d>=list[i-1].d),'closest first, within reach')
 assert(list.some(o=>o.d>150),name+': farther herds are there too')
 // The numbers of a herd's members are the engine's own, so that an animal
 // beside the player is not counted again with its herd.
 let shared=0
 for(const g of map.homes){
  const p=g.spot&&m.wildHome(...g.spot);if(!p)continue
  const [type,id,,,,key]=new Float64Array(m.memory.buffer,p,6)
  assert(Array.from({length:48},(_,i)=>map.member(id,i,type)).includes(key),'the first member of a herd is one of its numbers')
  shared++
 }
 assert(shared>10)
 // With everyone nearby known, the total can't pass what lives there.
 const all=new Set(near.filter(o=>!crawls(o.type)).map(o=>o.id));let most=all.size
 for(const g of map.homes){
  const p=g.spot?m.wildHome(...g.spot):m.wildGround(g.type);if(!p)continue
  const [type,id,,,n]=new Float64Array(m.memory.buffer,p,5)
  if(!crawls(type))most+=Math.max(0,n-Array.from({length:48},(_,i)=>map.member(id,i,type)).filter(k=>all.has(k)).length)
 }
 assert(total(list)<=most,name+': counted '+total(list)+' of at most '+most)
 console.log(name+': '+total(list)+' animals in '+list.length+' places')
}

// While a map looks down from elsewhere, the last look beside the player counts.
visit(0,-3600);look();const before=total(look())
camera={};near=[];assert(Math.abs(total(look())-before)<=before*.1,'opening the map keeps the animals')
camera=null

// Penned animals count as well, and another world starts over.
pens=[{type:117,x:30,y:-3600},{type:117,x:33,y:-3600},{type:117,x:35,y:-3600,down:true}]
assert.equal(look().filter(o=>o.type===117).length,2)
root.worldVault.current.id='b';look();assert(map.homes.length>20)
s.h=9000;assert.deepEqual(look(),[],'nobody is looked up from the edge of space');s.h=1.7
s.body=3;assert.deepEqual(look(),[]);s.body=0

// Two of a kind close together share a picture; other kinds never do.
const flat=(x,y)=>[x,y],some=[{type:15,n:3,x:0,y:0,d:5},{type:15,n:4,x:20,y:0,d:25},{type:16,n:1,x:5,y:0,d:7},{type:15,n:2,x:400,y:0,d:400}]
assert.deepEqual(map.groups(some,flat,60).map(g=>[g.type,g.n]),[[15,7],[16,1],[15,2]])

// Draw both maps on a canvas that only measures.
function draw(width,height,span,unit,options){
 const ctx=new Proxy({canvas:{width,height},measureText:t=>({width:String(t).length*7*unit})},{get:(o,k)=>k in o?o[k]:()=>{},set:()=>true})
 const k=width/span,[a,b]=s.at
 return map.marks(ctx,(x,y)=>[width/2+(x-a)*k,height/2-(y-b)*k],unit,options)
}
for(const [x,y] of [[0,-4],[0,-3600],[1500,-2100]]){
 visit(x,y);look()
 for(const [w,h,span,unit,options] of [[360,216,800,1.4,{avoid:[[0,0,42,42]]}],[360,216,120,1.4,{}],[1440,810,2000,1,{names:true,avoid:[[600,300,760,340]]}],[780,1688,900,2,{names:true}]]){
  const seen=draw(w,h,span,unit,options),full=seen.filter(g=>g.full),size=(options.names?17:12)*unit
  if(span>200)assert(full.length>2)
  assert(full.length<=12,'the map stays tidy')
  for(const g of full){
   assert(g.x>size&&g.y>size&&g.x<w-size&&g.y<h-size,'pictures stay on the map')
   for(const q of full)if(q!==g)assert(Math.hypot(q.x-g.x,q.y-g.y)>1.9*size,'pictures do not cover each other')
   for(const [l,t,r,b] of options.avoid||[])assert(g.x+size<=l||g.x-size>=r||g.y+size<=t||g.y-size>=b,'pictures keep out of the way')
  }
  if(options.names){
   assert.equal(new Set(full.map(g=>g.type)).size,full.length,'each kind is named once')
   for(const g of full){
    assert.match(g.text,/ · \d+(\.\d)? k?m$/)
    assert.equal(g.d,Math.min(...seen.filter(q=>q.type===g.type).map(q=>q.d)),'and it is the closest of its kind')
   }
  }
 }
}
console.log('Nearby animals on both maps passed')
