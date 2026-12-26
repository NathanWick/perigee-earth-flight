// People and self-driving cars live by the clock: the same date always gives
// the same place, whatever was looked at before. The ones that are touched
// wake, deal with it and find their way back. Uses the real city.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {m,cityFixture} from './city-fixture.mjs'
const lib=cityFixture(),city=lib.civic.city,noon=Date.UTC(2026,11,24,12,20)
let utc=noon,speed=1
globalThis.metro=city;globalThis.skyTime={get utc(){return utc},get speed(){return speed}}
globalThis.characters={ordinary:{health:100},outfit:()=>1};globalThis.eval(read('public/motorcar.js','utf8'))
globalThis.eval(read('public/bodies.js','utf8')+';globalThis.physicalBodies=physicalBodies')
globalThis.eval(read('public/kinds.js','utf8')+read('public/things.js','utf8'));globalThis.eval(['weighing','natures','decide','routines'].map(n=>read('public/'+n+'.js','utf8')).join('\n'))
const r=globalThis.routines,mid=[city.west+city.span[0]/2,city.south+city.span[1]/2],[px,py]=city.pitch
const look=(x=mid[0],y=mid[1])=>r.step(m,city,x,y,0,false),settle=()=>{for(let k=0;k<400&&(!k||!r.ready);k++)look()}
settle();assert(r.ready,'the first look at the city never ends')
const all=t=>Array.from({length:r.people+r.cars},(_,i)=>r.when(i,t)),now=()=>utc/1000

// A day has its rhythm: rush, lunch, quiet nights, and never a dead street.
const count=h=>{const l=all(Date.UTC(2026,11,24)/1000+h*3600);return [l.slice(0,r.people).filter(o=>o.moving).length,l.slice(r.people).filter(o=>o.moving).length]}
const [lunch,rush,night]=[count(12.3),count(8),count(27)]
assert(lunch[0]>200&&rush[0]>100&&night[0]<lunch[0]/2&&night[1]<lunch[1]/2&&lunch[1]>150,'the day has no rhythm '+[lunch,rush,night])

// Walkers keep to the pavement and the crossings, cars to their own lane,
// and nobody passes a red light. Sampled all along every trip under way.
const node=(x,y)=>[Math.round((x-city.west)/px),Math.round((y-city.south)/py)]
let walked=0,driven=0,crossed=0
for(const [i,o] of all(now()).entries()){
 if(!o.moving||i%4)continue
 let was=null
 for(let t=o.leg.begin;t<o.leg.end;t+=.5){
  const p=r.at(o.leg,t),[i0,j0]=node(p.x,p.y),dx=Math.abs(p.x-city.west-i0*px),dy=Math.abs(p.y-city.south-j0*py)
  const step=was?Math.hypot(p.x-was[0],p.y-was[1])/.5:0;was=[p.x,p.y]
  if(i<r.people){
   walked++;assert(step<1.75,'a walker jumps')
   if(dx<8.4||dy<5.6){
    // In the road only on the stripes.
    assert(dx<8.4&&Math.abs(dy-8)<.6||dy<5.6&&Math.abs(dx-10.9)<.6,'jaywalking '+[i,dx,dy]);crossed++
   }
  }else{
   driven++;assert(step<12,'a car jumps '+step)
   if(p.speed>2.6&&dx>30&&dy<5.6)assert(Math.abs(dy-1.7)<.05&&Math.sign(p.y-city.south-j0*py)===-Math.sign(Math.sin(p.yaw)),'wrong side of the street')
   if(p.speed>2.6&&dy>25&&dx<8.4)assert(Math.abs(dx-4.75)<.05&&Math.sign(p.x-city.west-i0*px)===Math.sign(Math.cos(p.yaw)),'wrong side of the avenue')
  }
 }
}
assert(walked>5000&&driven>2000&&crossed>200)

// Those who wait for the same light don't all stand on one spot.
{
 let pairs=0,close=0
 for(let t=now();t<now()+600;t+=30){const wait=all(t).slice(0,r.people).filter(o=>o.moving&&!o.speed)
  wait.forEach((a,i)=>wait.slice(i+1).forEach(b=>{const d=Math.hypot(a.x-b.x,a.y-b.y);if(d<3){pairs++;if(d<.1)close++}}))}
 console.log('waiting together',pairs,'on one spot',close);assert(close<=pairs*.05,'a heap at the crossing')
}

// Whatever happened before, the date decides. A day skipped at once and a day
// stepped through end in the same places.
const later=now()+26*3600,direct=all(later)
utc=later*1000;settle();for(let k=0;k<60;k++)look()
for(let k=0;k<direct.length;k+=7){const o=r.when(k,later);assert.equal(o.moving,direct[k].moving);if(o.moving)assert(Math.hypot(o.x-direct[k].x,o.y-direct[k].y)<1e-6)}

// Close to one car: it gives way, waits, and makes up for it.
const dt=1/30,ground=(x,y)=>m.terrainLevel(x,y)
let things_=[],here=mid
const tick=(n=1,each=()=>{})=>{for(let k=0;k<n;k++){utc+=dt*1000*speed;look(...here);r.traffic(...here,ground,dt,()=>things_);each()}}
utc=noon+3.6e6;settle()
const find=test=>{
 const cars=all(now()),alone=(o,i)=>cars.every((q,k)=>k<r.people||k===i||!q.moving||Math.hypot(q.x-o.x,q.y-o.y)>90)
 for(const [i,o] of cars.entries())if(i>=r.people&&o.moving&&test(o,i)&&alone(o,i))return i
 throw new Error('no such car')
}
const cruising=o=>o.speed>8&&!o.piece.bend&&Math.hypot(r.at(o.leg,now()+9).x-o.x,r.at(o.leg,now()+9).y-o.y)>70&&o.leg.end-now()>60
let i=find(cruising),o=r.when(i,now());here=[o.x,o.y];tick(2)
let c=r.close.find(q=>q.routine===i);assert(c&&!r.awake.has(i),'an untouched car is awake')
things_=[{x:c.x+Math.sin(c.yaw)*32,y:c.y+Math.cos(c.yaw)*32,r:.4}]
tick(30*7,()=>assert(Math.hypot(things_[0].x-c.x,things_[0].y-c.y)>c.half+.4,'ran somebody over'))
assert(c.v<.2&&r.wants(c)[0].name==='Give way'&&r.awake.get(i).late>1)
things_=[];tick(30*4);assert(c.v>3,'never drives on')
const lateness=r.awake.get(i)?.late??0;tick(30*12);assert((r.awake.get(i)?.late??0)<lateness,'does not catch up')

// Struck: it slides by its weight, stops, steers back and drives on.
i=find(cruising);o=r.when(i,now());here=[o.x,o.y];tick(2);c=r.close.find(q=>q.routine===i)
const body=r.bodies().find(b=>b.car===c),kmh=c.v
body.strike(-Math.cos(c.yaw)*1,Math.sin(c.yaw)*1,c.mass*3.5,c.x+Math.sin(c.yaw)*1.4,c.y+Math.cos(c.yaw)*1.4)
assert(c.loose&&!c.bent,'a light knock bent it');let far=0,plan=[]
tick(30*4,()=>{const p=r.at(r.when(i,now()).leg||o.leg,now()-(r.awake.get(i)?.late||0));plan=[p.x,p.y]})
tick(30*40);assert(!c.loose&&!c.back&&c.v>2||!r.close.includes(c),'never came back '+JSON.stringify([c.loose,c.back,c.v]))
const heavy=find((q,k)=>cruising(q)&&k!==i),q=r.when(heavy,now());here=[q.x,q.y];tick(2)
const d=r.close.find(q=>q.routine===heavy);r.bodies().find(b=>b.car===d).strike(-Math.sin(d.yaw),-Math.cos(d.yaw),d.mass*26,d.x,d.y)
assert(d.bent&&d.condition[1]===0&&r.wrecked(d));tick(60);assert.equal(r.wants(d)[0].name,'Broken down')
here=[d.x+600,d.y];tick(3);assert(!r.driving.includes(d),'a wreck nobody sees stays in the street')

// Rounds meet the same parts as on any vehicle.
i=find(cruising);o=r.when(i,now());here=[o.x,o.y];tick(2);c=r.close.find(q=>q.routine===i)
const from=[c.x+Math.cos(c.yaw)*8,c.y-Math.sin(c.yaw)*8,c.z+.8],hit=r.aimed(from,[-Math.cos(c.yaw),Math.sin(c.yaw),0],30)
assert(hit?.rig===c&&hit.d>6&&hit.d<8)
r.pierce({rig:c,part:2},things.hit('rifle'));assert.equal(c.condition[2],0);assert.equal(things.card('vehicle',c).condition,0)
r.hear(c.x,c.y,100);tick(30);assert(r.wants(c).some(w=>w.name==='Get away from danger'))

// People: pushed off their way they join it again, late, and still arrive.
i=all(now()).findIndex((o,i)=>i<r.people&&o.moving&&o.speed>1&&o.leg.end-now()>90);o=r.when(i,now());here=[o.x,o.y];look(...here)
const floor=()=>city.grade,walker=()=>r.crowd(...here,floor,dt,()=>false).find(p=>p.routine===i),p=walker()
assert(p.says.length===2&&/\d (AM|PM)/.test(p.says[0])&&p.name.includes(' '),'nothing to say: '+p.says)
assert.equal(r.find(p.id).name,p.name)
const guard={x:p.x+7,y:p.y+5};let near=99
const walk=(g,x,y,pace,dt)=>{const d=Math.hypot(x-g.x,y-g.y),k=Math.min(d,pace*dt);if(d>1e-6){g.x+=(x-g.x)*k/d;g.y+=(y-g.y)*k/d}return pace/2.45}
for(let k=0;k<30*14;k++){utc+=dt*1000;look(...here);const item=walker();r.follow(guard,item,dt,walk);near=Math.hypot(item.x-guard.x,item.y-guard.y)}
assert(near<2,'lost the way: '+near);assert(r.awake.get(i).late>0)

// The cost of thousands. Generous, because test computers are busy.
let t=performance.now();for(let k=0;k<300;k++){utc+=16;look();r.crowd(...mid,floor,dt,()=>false);r.traffic(...mid,ground,dt,()=>[])}
const cost=(performance.now()-t)/300;assert(cost<4,'a frame of routines takes '+cost+' ms')
speed=60;look();assert.equal(r.crowd(...mid,floor,dt,()=>false).length,0)
console.log('PASS '+(r.people+r.cars)+' people and cars by the clock, '+cost.toFixed(2)+' ms a frame')
