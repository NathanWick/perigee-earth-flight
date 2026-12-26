// The farm crops: always grown, picked one by one, grazed, and grown back.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m} from './earth-fixture.mjs'
const source=['makings','wild','lives','weighing','natures','decide','habitat','joinery','metro','aiming','crops','farmland','commons'].map(n=>read('public/'+n+'.js','utf8')).join('\n')
const events={};globalThis.addEventListener=(k,f)=>events[k]=f
const store={},said=[],eaten=[]
const s={walk:true,time:0,yaw:0,tilt:.62,jump:0,crouch:0,x:0,y:0}
Object.assign(globalThis,{s,panel:'',paused:false,room:'',audio:false,skyTime:{utc:Date.UTC(2026,5,1)},
 worldVault:{current:{},getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v},
 alpine:{local:q=>[q.x,q.y]},notify:t=>said.push(t),trail:{eat:()=>eaten.push(1)}})
const {civic,farmland}=Function('$',source+';return {civic,farmland}')(()=>({}))
civic.install(m,[])
const {lot}=farmland,at=(u,v)=>[lot.x+v,lot.y+u],key='perigee.farmCrops'
const tick=(t=.1)=>{s.time+=t;farmland.tick()}
const stand=(u,v,yaw=0,tilt=.62)=>{[s.x,s.y]=at(u,v);s.yaw=yaw;s.tilt=tilt;s.feet=undefined;tick(2)}

// Every crop on the hillside can be reached and picked from between its rows.
const fields={cabbage:[44,24],carrot:[59,24],pumpkin:[74,24],sunflower:[57,52],wheat:[42,94],millet:[134,14],corn:[180,14],rice:[150,50],tea:[150,-96],lavender:[211,-96]}
for(const [name,[u,v]] of Object.entries(fields)){
 let t
 for(let i=0;i<40&&t?.kind!==name;i++){stand(u+(i%8)*.4-1.4,v+Math.floor(i/8)*.5-1,i*.7,.35+.1*(i%5));t=farmland.target}
 assert.equal(t?.kind,name,name+' in reach')
 assert(Math.hypot(t.x-s.x,t.y-s.y)<2.8)
 const n=farmland.gaps
 assert(farmland.use('tap'),name)
 assert.equal(farmland.gaps,n+1);assert.equal(farmland.basket[name],1)
 tick();const after=farmland.target
 assert(!after||after.x!==t.x||after.y!==t.y,name+' is gone once picked')
}
assert.equal(m.farmGaps(),10)

// Looking up, out in the lane or in a vehicle there is nothing to pick.
stand(59,24,0,-.3);assert(!farmland.target)
stand(100,0,0,.62);assert(!farmland.target)
stand(59,24,1.57,.62);assert(farmland.target);s.rover={};tick();assert(!farmland.target);assert(!farmland.use());delete s.rover

// Keep the key down and the row empties, one plant at a time.
stand(59,24,1.57,.62);const before=farmland.basket.carrot
assert(farmland.use('key'));for(let i=0;i<12;i++)tick()
assert(farmland.basket.carrot>=before+3,'holding works along the row '+farmland.basket.carrot)
events.keyup({code:'KeyF'});const picked=farmland.basket.carrot;tick(1);tick(1);assert.equal(farmland.basket.carrot,picked,'letting go stops')

// The save holds the harvest and the gaps, and both survive a reload.
farmland.save();const saved=JSON.parse(store[key]),gaps=farmland.gaps
assert(farmland.valid(saved));assert.equal(saved.picked.length,2*gaps)
const vaultSource=read('public/world-vault.js','utf8')
assert(vaultSource.match(/perigee\.farmCrops/g).length>=2)
farmland.load();tick(2)
assert.equal(farmland.gaps,gaps);assert.equal(m.farmGaps(),gaps);assert.deepEqual(farmland.basket,saved.basket)
for(const bad of [null,[],{basket:{},picked:[1]},{basket:{gold:3},picked:[]},{basket:{rice:-1},picked:[]},{basket:{rice:1},picked:[1,NaN]}])assert(!farmland.valid(bad))
store[key]='{"basket":7';farmland.load();tick(2);assert.equal(farmland.gaps,0,'a damaged entry starts empty')
store[key]=JSON.stringify(saved);farmland.load();tick(2)

// Eating uses the harvest up.
const food=harvest.foods().find(f=>/^Rice/.test(f.name));food.choose()
assert.equal(eaten.length,1);assert.equal(farmland.basket.rice,0);assert(!harvest.foods().some(f=>/^Rice/.test(f.name)))

// Half an hour later everything stands again, with no water or care.
skyTime.utc+=15*60000;tick(2);assert.equal(m.farmGaps(),gaps)
skyTime.utc+=16*60000;tick(2);assert.equal(m.farmGaps(),0);assert.equal(farmland.gaps,0)
// A clock set back never leaves a plant waiting for years.
stand(59,24,1.57,.62);assert(farmland.use('tap'));skyTime.utc-=9e10;tick(2);skyTime.utc+=31*60000;tick(2);assert.equal(farmland.gaps,0)

// Loose animals eat what is in front of them, but not tea or lavender.
const [cx,cy]=at(59,24)
assert(farmland.graze(cx,cy));tick(2);assert.equal(farmland.gaps,1)
assert(!farmland.graze(...at(100,0)));assert(!farmland.graze(...at(211,-96)))
assert(!m.farmBite(0,0,2),'nothing grows in the village')

// Gaps in a shared field last for the visit. The harvest stays in the pack.
const solo=farmland.gaps
room='f'.repeat(32);tick(2);assert.equal(farmland.gaps,0)
stand(59,24,1.57,.62);const n=farmland.basket.carrot;assert(farmland.use('tap'));assert.equal(farmland.basket.carrot,n+1)
farmland.save();assert.equal(JSON.parse(store[key]).picked.length,2*solo)
room='';tick(2);assert.equal(farmland.gaps,solo)

// Clearing a whole field stays within the limit.
for(let u=6;u<78;u+=.5)for(let v=67;v<121;v+=.5)farmland.graze(...at(u,v)),u%4||tick(.1)
tick(2);assert(farmland.gaps<=2048&&farmland.gaps>1500);assert.equal(m.farmGaps(),farmland.gaps)
farmland.save();assert(store[key].length<60000)
skyTime.utc+=31*60000;tick(2);assert.equal(m.farmGaps(),0)

// Pen herds eat the crop that grows beside them, and it comes back.
const feed=[],mesh=Object.create(m,{farmFeed:{value:(i,x,y,k,g)=>{if(i<0)feed.length=0;else feed[i]={x,y,k,g};m.farmFeed(i,x,y,k,g)}}})
civic.install(mesh,[])
for(const p of farmland.pens){
 const [x,y]=at(p.u,p.v),low=new Map;let near=0,bites=0
 for(let t=0;t<2400;t+=1.5){
  const herd=[];farmland.populate(x,y,t,r=>{if(r.name===p.name)herd.push(r)})
  feed.forEach((f,i)=>{
   if(Math.abs(f.y-y)>p.w||Math.abs(f.x-x)>p.d)return
   const old=low.get(i)??0;low.set(i,f.g)
   if(old===1&&f.g<1){bites++;if(herd.some(r=>r.graze>.3&&Math.hypot(r.x-f.x,r.y-f.y)<.7+.9*r.scale))near++}
  })
 }
 assert(bites>=p.n*8,p.id+' eats '+bites);assert(near/bites>.9,p.id+' is there to eat it '+near+'/'+bites)
}

// A beam pulls a plant out from far away. It leaves the same gap, falls down
// and goes into the backpack of whoever walks up to it.
{
 Object.assign(globalThis,{things:{beside:()=>true},physicalBodies:{gravity:()=>9.8}})
 const [x,y]=at(59,24),z=m.terrainLevel(x,y);[s.x,s.y]=at(59,10)
 const line={x:s.x,y:s.y,z:m.terrainLevel(s.x,s.y)+1.7},d=Math.hypot(x-line.x,y-line.y,z+.2-line.z);Object.assign(line,{u:(x-line.x)/d,v:(y-line.y)/d,w:(z+.2-line.z)/d})
 const rows=farmland.loose(line,26),n=farmland.gaps,had=farmland.basket.carrot||0
 assert(rows.length,'a crop in reach');assert(rows.every(r=>r.kg>0&&r.bone.every(Number.isFinite)))
 const c=rows.find(r=>r.name==='Carrot');assert(c);const body=c.hold();assert(body.alive());assert.equal(farmland.gaps,n+1)
 const from=body.at();for(let i=0;i<30;i++){const v=body.velocity();body.push([-v[0],-v[1],3-v[2]]);tick(1/30)}
 assert(body.at()[2]>from[2]+2);for(let i=0;i<60;i++)tick(1/30)
 assert(Math.abs(body.at()[2]-from[2])<.5&&body.alive(),'lies on the ground')
 ;[s.x,s.y]=body.at();tick(1/30);assert(!body.alive());assert.equal(farmland.basket.carrot||0,had+1,'picked up')
 room='x';assert.equal(farmland.loose(line,26).length,0);room=''
}
console.log('farm crops: ok')
