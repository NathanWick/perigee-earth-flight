// The farms: ground, water, fences, herds, buildings and the choice of land.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','farmland','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const load=vault=>{globalThis.worldVault=vault;return Function('$',source+';return {civic,farmland,species}')(()=>({}))}
const {civic,farmland,species}=load()
m.seedPark()
const before=[[0,0],[30,40],[-157,120],[-170,-111],[280,-76]].map(p=>m.terrainLevel(...p))
let sections=0
const mesh=Object.create(m,{groundsMember:{value:(...a)=>sections=m.groundsMember(...a)}})
civic.install(mesh,[])
const {lot}=farmland,at=(u,v)=>[lot.x+v,lot.y+u]
assert.equal(lot,farmland.lots[0])
assert(sections<76000,'space for later districts '+sections)
assert.equal(civic.places.at(-1).id,'farms')

// The village, zoo and race circuit keep their ground.
;[[0,0],[30,40],[-157,120],[-170,-111],[280,-76]].forEach((p,i)=>assert.equal(m.terrainLevel(...p),before[i],'unchanged ground '+p))
m.racewayEnabled(1)
for(let v=-128;v<=128;v+=4)for(let u=0;u<=252;u+=4)assert(!m.raceLane(...at(u,v)),'race lane crosses the farms')

// A person can walk in from the village and along the lane.
const eye=(x,y)=>{const z=m.terrainLevel(x,y);return [z,m.footing(x,y,z+.5),m.ceiling(x,y,z+.3)]}
let last
for(let u=-12;u<248;u+=.5){
 const [z,foot,top]=eye(...at(u,0))
 assert(Math.abs(foot-z)<.12&&top>z+2,'clear lane at '+u)
 if(last!=null)assert(Math.abs(z-last)<.35,'gentle lane at '+u)
 last=z
}
// Flooded terraces step uphill, ankle deep, with dry banks between them.
let wet=0,dry=0
for(let u=100;u<240;u+=1)for(let v=34;v<118;v+=3){
 const d=m.waterDepth(...at(u,v))
 assert(d<.4,'shallow paddy')
 d>.05?wet++:dry++
}
assert(wet>900&&dry>300,'paddies and banks '+[wet,dry])
assert(m.terrainLevel(...at(236,74))-m.terrainLevel(...at(100,74))>4,'terraces climb the hill')
assert(m.waterDepth(...at(24,-21))>.3,'mill pond')

// Every pen is closed, holds its herd at all hours, and has feed and water.
const inside=(p,r,k)=>Math.abs(r.y-lot.y-p.u)<p.w-k&&Math.abs(r.x-lot.x-p.v)<p.d-k
const solid=(x,y)=>{const z=m.terrainLevel(x,y);return m.footing(x,y,z+2)>z+.7||m.ceiling(x,y,z+.02)<z+1.4}
for(const p of farmland.pens){
 assert(species[p.type],p.id)
 const n=p.type,seen=new Map
 for(let t=0;t<2400;t+=7){
  const herd=[]
  farmland.populate(...at(p.u,p.v),t,(r,owner)=>{assert.equal(owner,-3);if(r.type===n&&r.name===p.name)herd.push(r)})
  assert.equal(herd.length,p.n,p.id+' herd')
  herd.forEach((r,i)=>{
   assert(inside(p,r,.45),`${p.id} ${i} stays inside`)
   assert(Number.isFinite(r.a+r.z+r.phase+r.motion))
   assert(m.waterDepth(r.x,r.y)<.05)
   const s=seen.get(i)||{drink:0,eat:0};seen.set(i,s)
   if(r.sipping)s.drink++;if(r.graze>.5)s.eat++
   if(s.x!=null)assert(Math.hypot(r.x-s.x,r.y-s.y)<14)
   s.x=r.x;s.y=r.y
   for(let j=0;j<i;j++)assert(Math.hypot(r.x-herd[j].x,r.y-herd[j].y)>.35,p.id+' animals apart')
  })
 }
 assert([...seen.values()].every(s=>s.eat>10),p.id+' feeds')
 assert([...seen.values()].some(s=>s.drink>3),p.id+' drinks')
 let gaps=0,total=0
 for(const s of [-1,1])for(let q=-1;q<=1;q+=.02){
  for(const [u,v] of [[p.u+q*p.w,p.v+s*p.d],[p.u+s*p.w,p.v+q*p.d]]){
   total++
   if(![0,.12,-.12].some(k=>solid(...at(u+(Math.abs(v-p.v)<p.d-.2?k:0),v+(Math.abs(v-p.v)<p.d-.2?0:k)))))gaps++
  }
 }
 assert(gaps/total<.02,p.id+' fence gaps '+gaps+'/'+total)
}
// Farmhouses can be entered by their open front bay.
for(const [u,v,d] of [[20,22,7.4],[112,14.5,6.6],[156,14.5,7],[204,14.5,6.6]]){
 let found=false
 for(let x=-6;x<=6&&!found;x+=.2){
  let ok=true,z=m.terrainLevel(...at(u-x,v-d/2-3))
  for(let y=-d/2-3;y<1&&ok;y+=.2){
   const f=m.footing(...at(u-x,v+y),z+.45);ok=f-z<.45&&f-z>-.5&&m.ceiling(...at(u-x,v+y),f+.05)>f+1.75;z=f
  }
  found=ok&&z>m.terrainLevel(...at(u,v))+.3
 }
 assert(found,'doorway at '+u)
}
// Places have names, and the farm ends at its fence.
assert.match(civic.name(...at(-0+70,-19)),/Pig pen/)
assert.match(civic.name(...at(150,80)),/Rice/)
assert.equal(farmland.name(0,0),undefined)

const key='6e6d63776f7240008000000000000099',marked=civic.invite(key)
// Moving between the solo world and rooms swaps the farms with the terrain.
const solo=m.terrainLevel(10,310),z=k=>{civic.sync(k);return m.terrainLevel(10,310)}
assert(solo-z(key)>3,'no farms in an older room')
assert.equal(farmland.lot,null)
assert.equal(z(marked),solo)
assert.equal(civic.sync(marked),false)
assert(solo-z(key)>3&&z('')===solo)
assert.match(read('public/forge.js','utf8'),/civic\?\.sync\(shared\)/,'rooms are chosen by their key')
// A world that already has something here keeps it.
const vault=(row,values={})=>({current:row,getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,values})
const pick=(log,row)=>{const v=vault(row);const r=load(v).farmland.choose(log);assert.equal(v.values['perigee.farmLot'],String(r));return r}
assert.equal(pick([],{}),0)
assert.equal(pick([['a',-300,-300,2,4]],{}),0)
assert.equal(pick([['a',10,150,2,4]],{}),1,'a block on the first hillside')
assert.equal(pick([['a',10,150,2,4],['b',300,200,2,4]],{}),2,'both hillsides in use')
const timber=(x,y)=>['c',498226683,1808549920,[3,x,y,3943,-7859,-47867,90000,1000],234]
assert.equal(pick([timber(-41784,-26823)],{}),0,'timber beside the village')
assert.equal(pick([timber(20000,120000)],{}),1,'timber on the hillside')
assert.equal(pick([],{runtime:{garden:{plots:[{x:40,y:100}]}}}),1,'a garden bed')
const saved=vault({}, {'perigee.farmLot':'2'})
assert.equal(load(saved).farmland.choose([]),2,'the first choice stays with the world')
assert.equal(farmland.inRoom(key),2,'rooms already in use stay as they are')
assert.equal(farmland.inRoom(marked),0)
assert.equal(farmland.inRoom(key.slice(0,16)+'f'+key.slice(17)),0,'rooms from the first farm release')
assert.equal(marked.length,key.length)
console.log('farmland: ok',sections,'sections')
